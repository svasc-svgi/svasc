/**
 * Sanitizes text and validates visitor/enquiry inputs strictly for SVASC.
 */

const stripSvgMentions = (text) => {
    if (typeof text !== 'string') return '';
    return text
        .replace(/\bSVGI\b/gi, 'SVASC')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
};

const sanitizePlainText = (value, maxLength = 1500) => {
    if (typeof value !== 'string') return '';
    const cleaned = value
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .replace(/[<>]/g, '')
        .trim();
    return cleaned.slice(0, maxLength);
};

/**
 * Validates Indian mobile numbers.
 * Accepts optional +91 / 91 prefix, spaces, hyphens; normalizes to 10 digits starting with 6-9.
 */
const validateIndianMobile = (rawInput) => {
    const raw = String(rawInput || '').trim();
    const digitsOnly = raw.replace(/[^\d]/g, '');

    let national = digitsOnly;
    if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
        national = digitsOnly.slice(2);
    } else if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
        national = digitsOnly.slice(1);
    }

    if (!/^[6-9]\d{9}$/.test(national)) {
        return {
            valid: false,
            error: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.'
        };
    }

    return {
        valid: true,
        digits: national,
        countryCode: '+91',
        e164: `+91${national}`,
        masked: `+91 ******${national.slice(-4)}`
    };
};

module.exports = {
    stripSvgMentions,
    sanitizePlainText,
    validateIndianMobile
};
