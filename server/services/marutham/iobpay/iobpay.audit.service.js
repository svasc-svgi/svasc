const { logMaruthamAudit } = require('../settings.service');

/**
 * Sensitive key matcher ensuring no secrets, tokens, card details, OTPs,
 * or encryption/checksum keys ever reach MongoDB audit logs or console logs.
 */
const SENSITIVE_KEY_RE =
    /(token|secret|password|passwd|apikey|api_key|checksum|encryption|signature|authorization|authheader|cookie|set-cookie|cardnumber|card_no|cardno|pan|cvv|cvc|otp|pin|accountnumber|acctno|privatekey)/i;

const BEARER_RE = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi;
const LONG_DIGIT_RUN_RE = /\b\d{12,19}\b/g;

const redactString = (value) => {
    let out = String(value);
    out = out.replace(BEARER_RE, '$1 [REDACTED]');
    out = out.replace(LONG_DIGIT_RUN_RE, '[REDACTED_NUMBER]');
    if (out.length > 500) {
        out = `${out.slice(0, 500)}...[truncated]`;
    }
    return out;
};

const redactSensitiveData = (input, depth = 0) => {
    if (depth > 5) return '[MAX_DEPTH]';
    if (input === null || input === undefined) return input;
    if (typeof input === 'string') return redactString(input);
    if (typeof input === 'number' || typeof input === 'boolean') return input;
    if (input instanceof Date) return input.toISOString();
    if (Array.isArray(input)) {
        return input.slice(0, 50).map((item) => redactSensitiveData(item, depth + 1));
    }
    if (typeof input === 'object') {
        const clean = {};
        for (const [k, v] of Object.entries(input)) {
            if (SENSITIVE_KEY_RE.test(k)) {
                clean[k] = '[REDACTED]';
            } else {
                clean[k] = redactSensitiveData(v, depth + 1);
            }
        }
        return clean;
    }
    return String(input);
};

const safeLogInfo = (message, meta = null) => {
    if (meta) {
        console.info(`[IOBPAY] ${redactString(message)}`, redactSensitiveData(meta));
    } else {
        console.info(`[IOBPAY] ${redactString(message)}`);
    }
};

const safeLogError = (message, meta = null) => {
    if (meta) {
        console.error(`[IOBPAY] ${redactString(message)}`, redactSensitiveData(meta));
    } else {
        console.error(`[IOBPAY] ${redactString(message)}`);
    }
};

const recordIobPayAudit = async ({
    registrationId = '',
    eventId = '',
    orderId = '',
    action,
    previousStatus = '',
    newStatus = '',
    actor = 'iobpay_service',
    message = '',
    meta = null,
}) => {
    return logMaruthamAudit({
        registrationId,
        eventId,
        orderId,
        action,
        previousStatus,
        newStatus,
        actor,
        message: redactString(message),
        meta: meta ? redactSensitiveData(meta) : null,
    });
};

module.exports = {
    redactSensitiveData,
    safeLogInfo,
    safeLogError,
    recordIobPayAudit,
};
