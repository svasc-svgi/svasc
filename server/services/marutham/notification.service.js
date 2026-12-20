/**
 * Email & SMS Confirmation Integration Hooks for Marutham – Vibrance 27.
 * Connect SMTP/SendGrid/SES or an SMS provider once credentials are provided.
 * Currently logs structured hooks without faking external delivery.
 */
const sendRegistrationConfirmationEmail = async ({ registration, receiptUrl }) => {
    // INTEGRATION POINT: plug in nodemailer / Resend / SES here using process.env.SMTP_*
    console.info('[Marutham Notification Hook] Email queued (provider pending):', {
        registrationId: registration?.registrationId,
        to: registration?.email,
        paymentStatus: registration?.paymentStatus,
        receiptUrl,
    });
    return { queued: false, reason: 'email_provider_not_configured' };
};

const sendRegistrationConfirmationSms = async ({ registration }) => {
    // INTEGRATION POINT: plug in MSG91 / Twilio / college SMS gateway here
    console.info('[Marutham Notification Hook] SMS queued (provider pending):', {
        registrationId: registration?.registrationId,
        to: registration?.mobile,
        paymentStatus: registration?.paymentStatus,
    });
    return { queued: false, reason: 'sms_provider_not_configured' };
};

module.exports = {
    sendRegistrationConfirmationEmail,
    sendRegistrationConfirmationSms,
};
