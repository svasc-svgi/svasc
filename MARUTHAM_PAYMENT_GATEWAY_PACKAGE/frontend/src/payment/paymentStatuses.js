export const PAYMENT_STATUSES = {
  NOT_INITIATED: 'NOT_INITIATED',
  PENDING: 'PENDING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
  REFUNDED: 'REFUNDED',
};

export const PAYMENT_STATUS_META = {
  NOT_INITIATED: {
    label: 'Not Initiated',
    tone: 'neutral',
    description: 'Registration details saved. Click Pay Now to create a bank payment order.',
  },
  PENDING: {
    label: 'Pending Verification',
    tone: 'warn',
    description:
      'Payment order created and awaiting completion/verification from the bank payment gateway.',
  },
  SUCCESS: {
    label: 'Paid & Confirmed',
    tone: 'success',
    description: 'Payment verified securely by backend. Permanent unique Event ID assigned.',
  },
  FAILED: {
    label: 'Payment Failed',
    tone: 'danger',
    description:
      'Payment could not be completed. You may retry Pay Now or contact the event coordinators.',
  },
  CANCELLED: {
    label: 'Cancelled',
    tone: 'danger',
    description: 'Payment was cancelled before completion. No confirmation ID was issued.',
  },
  REFUNDED: {
    label: 'Refunded',
    tone: 'neutral',
    description: 'Payment was refunded as reported by the bank gateway.',
  },
};
