const env = require('../config/env');
const { withTransaction, getSnapshot } = require('../models/registrationStore');
const { nextEventId } = require('../services/eventId.service');
const {
  PAYMENT_STATUSES,
  buildPaymentOrder,
  verifyWebhookSignature,
  verifyWithBankServer,
} = require('../services/paymentGateway.service');
const { appendTransactionLog } = require('../services/transactionLog.service');

const normalizeStatus = (raw) => {
  const up = String(raw || '').trim().toUpperCase();
  if (up === 'PAID' || up === 'CAPTURED' || up === 'SUCCESS') return 'SUCCESS';
  if (PAYMENT_STATUSES.includes(up)) return up;
  return '';
};

/**
 * POST /api/payments/orders (Triggered by "Pay Now")
 * Strictly uses backend registration amount — ignores any frontend amount.
 * Idempotent per X-Idempotency-Key / active PENDING order.
 */
const createPaymentOrder = async (req, res, next) => {
  try {
    const registrationId = String(req.body?.registrationId || '').trim().toUpperCase();
    const idempotencyKey = String(req.headers['x-idempotency-key'] || req.body?.idempotencyKey || '').trim();

    if (!registrationId) {
      return res.status(400).json({ success: false, message: 'registrationId is required.' });
    }

    const result = await withTransaction(async (state) => {
      const reg = state.registrations.find((r) => r.registrationId === registrationId);
      if (!reg) {
        return { status: 404, error: 'Registration not found.' };
      }

      if (reg.paymentStatus === 'SUCCESS' || reg.registrationStatus === 'CONFIRMED') {
        return {
          status: 409,
          error: `Registration ${registrationId} is already paid and confirmed (Event ID: ${reg.eventId}).`,
        };
      }

      // Reuse matching idempotency order or active pending order to prevent duplicate Pay Now clicks
      if (idempotencyKey) {
        const byKey = state.orders.find((o) => o.idempotencyKey === idempotencyKey);
        if (byKey) return { status: 200, replay: true, order: byKey, registration: reg };
      }
      const existingPending = state.orders.find(
        (o) => o.registrationId === registrationId && o.status === 'PENDING'
      );
      if (existingPending) {
        return { status: 200, replay: true, order: existingPending, registration: reg };
      }

      const order = await buildPaymentOrder({ registration: reg, idempotencyKey });
      state.orders.unshift(order);

      const prevPay = reg.paymentStatus;
      reg.paymentStatus = 'PENDING';
      reg.orderId = order.orderId;
      reg.updatedAt = new Date().toISOString();

      appendTransactionLog(state, {
        registrationId,
        orderId: order.orderId,
        action: 'PAYMENT_ORDER_CREATED',
        previousStatus: prevPay,
        newStatus: 'PENDING',
        actor: 'payment_controller',
        message: `Created payment order for ${order.currency} ${order.totalPayable} (mode: ${order.gatewayMode}).`,
      });

      return { status: 201, replay: false, order, registration: reg };
    });

    if (result.error) {
      return res.status(result.status).json({ success: false, message: result.error });
    }

    return res.status(result.status).json({
      success: true,
      idempotentReplay: result.replay,
      message:
        result.order.gatewayMode === 'pending_credentials'
          ? 'Payment order created in PENDING state. Live bank checkout is awaiting bank credentials.'
          : 'Payment order created.',
      data: {
        order: result.order,
        registrationId: result.registration.registrationId,
        registrationStatus: result.registration.registrationStatus,
        paymentStatus: result.registration.paymentStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/payments/callback (Untrusted browser redirect landing)
 * NEVER marks payment SUCCESS purely from redirect parameters!
 */
const handleBrowserCallback = async (req, res, next) => {
  try {
    const orderId = String(req.body?.orderId || req.query?.orderId || '').trim();
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'orderId is required.' });
    }

    const bankCheck = await verifyWithBankServer({ orderId });
    const state = getSnapshot();
    const order = state.orders.find((o) => o.orderId === orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Payment order not found.' });
    }
    const reg = state.registrations.find((r) => r.registrationId === order.registrationId);

    return res.status(200).json({
      success: true,
      serverVerified: bankCheck.verified,
      message:
        'Browser redirect received. Final status is determined strictly by trusted server-side webhook or bank status verification.',
      data: {
        orderId: order.orderId,
        registrationId: order.registrationId,
        eventId: reg?.eventId || null,
        paymentStatus: reg?.paymentStatus || order.status,
        registrationStatus: reg?.registrationStatus || 'PENDING_PAYMENT',
        bankCheckNote: bankCheck.reason,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/payments/webhook (Trusted server-to-server bank notification)
 * - Verifies HMAC-SHA256 signature against req.rawBody (fails closed)
 * - Verifies orderId, registrationId, exact amount, and unique transactionId
 * - Idempotent duplicate callback handling
 * - Generates permanent unique Event ID ONLY upon verified SUCCESS
 */
const handleBankWebhook = async (req, res, next) => {
  try {
    const sig =
      req.headers['x-gateway-signature'] ||
      req.headers['x-bank-signature'] ||
      req.headers['x-razorpay-signature'] ||
      '';
    const check = verifyWebhookSignature(req.rawBody || req.body, sig);
    if (!check.valid) {
      return res.status(401).json({ success: false, message: check.reason });
    }

    const {
      orderId,
      registrationId,
      amount,
      status: rawStatus,
      transactionId,
      gatewayReferenceId,
    } = req.body || {};

    const nextStatus = normalizeStatus(rawStatus);
    if (!orderId || !['SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED'].includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid webhook payload: orderId and valid status are required.',
      });
    }

    const cleanTxnId = String(transactionId || '').trim();

    const outcome = await withTransaction(async (state) => {
      const order = state.orders.find((o) => o.orderId === orderId);
      if (!order) {
        return { status: 404, error: 'Payment order not found.' };
      }

      if (registrationId && registrationId !== order.registrationId) {
        appendTransactionLog(state, {
          registrationId: order.registrationId,
          orderId,
          action: 'WEBHOOK_REF_MISMATCH',
          actor: 'bank_webhook',
          message: `Rejected webhook: registrationId mismatch (${registrationId} !== ${order.registrationId}).`,
        });
        return { status: 400, error: 'Registration reference mismatch.' };
      }

      const reg = state.registrations.find((r) => r.registrationId === order.registrationId);
      if (!reg) {
        return { status: 404, error: 'Linked registration not found.' };
      }

      // Exact payment amount verification
      if (amount !== undefined && Number(amount) !== Number(order.totalPayable)) {
        appendTransactionLog(state, {
          registrationId: reg.registrationId,
          orderId,
          action: 'WEBHOOK_AMOUNT_MISMATCH',
          actor: 'bank_webhook',
          message: `Rejected webhook: expected ${order.totalPayable}, received ${amount}.`,
        });
        return { status: 400, error: 'Payment amount does not match backend order amount.' };
      }

      // Unique transaction ID across orders
      if (cleanTxnId) {
        const collision = state.orders.find(
          (o) => o.transactionId === cleanTxnId && o.orderId !== orderId
        );
        if (collision) {
          return {
            status: 409,
            error: 'Transaction ID is already assigned to another order.',
          };
        }
      }

      // Duplicate SUCCESS callback -> idempotent no-op, NEVER regenerates Event ID
      if (order.status === 'SUCCESS' && nextStatus === 'SUCCESS') {
        appendTransactionLog(state, {
          registrationId: reg.registrationId,
          eventId: reg.eventId || '',
          orderId,
          action: 'DUPLICATE_CALLBACK_IGNORED',
          previousStatus: 'SUCCESS',
          newStatus: 'SUCCESS',
          actor: 'bank_webhook',
          message: 'Duplicate SUCCESS webhook ignored (idempotent).',
          meta: { transactionId: cleanTxnId },
        });
        return {
          status: 200,
          idempotent: true,
          eventId: reg.eventId,
          paymentStatus: 'SUCCESS',
          registrationStatus: reg.registrationStatus,
        };
      }

      // Never downgrade already-verified SUCCESS to FAILED / CANCELLED
      if (order.status === 'SUCCESS' && (nextStatus === 'FAILED' || nextStatus === 'CANCELLED')) {
        appendTransactionLog(state, {
          registrationId: reg.registrationId,
          eventId: reg.eventId || '',
          orderId,
          action: 'WEBHOOK_DOWNGRADE_IGNORED',
          previousStatus: 'SUCCESS',
          newStatus: nextStatus,
          actor: 'bank_webhook',
          message: `Ignored attempt to downgrade verified SUCCESS payment to ${nextStatus}.`,
        });
        return {
          status: 200,
          ignored: true,
          eventId: reg.eventId,
          paymentStatus: 'SUCCESS',
          registrationStatus: reg.registrationStatus,
        };
      }

      const prevOrderStatus = order.status;
      const now = new Date().toISOString();
      order.status = nextStatus;
      order.transactionId = cleanTxnId || order.transactionId;
      order.gatewayReferenceId = String(gatewayReferenceId || order.gatewayReferenceId || '').trim();
      order.webhookVerified = true;
      order.verifiedAt = now;
      order.updatedAt = now;

      reg.paymentStatus = nextStatus;
      reg.transactionId = order.transactionId;
      reg.gatewayReferenceId = order.gatewayReferenceId;
      reg.updatedAt = now;

      if (nextStatus === 'SUCCESS') {
        if (!reg.eventId) {
          reg.eventId = nextEventId(state);
          appendTransactionLog(state, {
            registrationId: reg.registrationId,
            eventId: reg.eventId,
            orderId,
            action: 'EVENT_ID_GENERATED',
            newStatus: reg.eventId,
            actor: 'backend_counter',
            message: `Generated permanent unique Event ID ${reg.eventId}.`,
          });
        }
        reg.registrationStatus = 'CONFIRMED';
        reg.confirmedAt = reg.confirmedAt || now;
        appendTransactionLog(state, {
          registrationId: reg.registrationId,
          eventId: reg.eventId,
          orderId,
          action: 'PAYMENT_VERIFIED_SUCCESS',
          previousStatus: prevOrderStatus,
          newStatus: 'SUCCESS',
          actor: 'bank_webhook',
          message: `Verified HMAC webhook payment (${env.currency} ${order.totalPayable}).`,
          meta: { transactionId: order.transactionId },
        });
      } else {
        reg.registrationStatus = nextStatus === 'FAILED' ? 'FAILED' : 'CANCELLED';
        appendTransactionLog(state, {
          registrationId: reg.registrationId,
          eventId: reg.eventId || '',
          orderId,
          action: `PAYMENT_${nextStatus}`,
          previousStatus: prevOrderStatus,
          newStatus: nextStatus,
          actor: 'bank_webhook',
          message: `Payment transitioned to ${nextStatus} via verified webhook.`,
          meta: { transactionId: order.transactionId },
        });
      }

      return {
        status: 200,
        idempotent: false,
        eventId: reg.eventId || null,
        paymentStatus: reg.paymentStatus,
        registrationStatus: reg.registrationStatus,
      };
    });

    if (outcome.error) {
      return res.status(outcome.status).json({ success: false, message: outcome.error });
    }

    return res.status(200).json({
      success: true,
      idempotent: Boolean(outcome.idempotent),
      ignored: Boolean(outcome.ignored),
      data: {
        eventId: outcome.eventId,
        paymentStatus: outcome.paymentStatus,
        registrationStatus: outcome.registrationStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
};

const getPaymentStatus = (req, res) => {
  const ref = String(req.params.ref || '').trim().toUpperCase();
  const state = getSnapshot();
  const order = state.orders.find((o) => o.orderId === ref);
  if (order) {
    const reg = state.registrations.find((r) => r.registrationId === order.registrationId);
    return res.status(200).json({
      success: true,
      data: {
        orderId: order.orderId,
        registrationId: order.registrationId,
        eventId: reg?.eventId || null,
        amount: order.totalPayable,
        currency: order.currency,
        paymentStatus: order.status,
        registrationStatus: reg?.registrationStatus || 'PENDING_PAYMENT',
        gatewayMode: order.gatewayMode,
        transactionId: order.transactionId || '',
        verified: order.webhookVerified,
      },
    });
  }
  const reg = state.registrations.find(
    (r) => r.registrationId === ref || (r.eventId && r.eventId === ref)
  );
  if (!reg) {
    return res.status(404).json({ success: false, message: 'Order or registration not found.' });
  }
  return res.status(200).json({
    success: true,
    data: {
      orderId: reg.orderId || '',
      registrationId: reg.registrationId,
      eventId: reg.eventId || null,
      amount: reg.totalPayable,
      currency: reg.currency,
      paymentStatus: reg.paymentStatus,
      registrationStatus: reg.registrationStatus,
      transactionId: reg.transactionId || '',
      verified: reg.paymentStatus === 'SUCCESS',
    },
  });
};

module.exports = {
  createPaymentOrder,
  handleBrowserCallback,
  handleBankWebhook,
  getPaymentStatus,
};
