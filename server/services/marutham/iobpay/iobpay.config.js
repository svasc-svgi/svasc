/**
 * Official Indian Overseas Bank (IOBPAY) Configuration for SVASC MARUTHAM.
 *
 * Strictly uses the new `.bank.in` endpoints announced by IOB (Dec 2025).
 * Deprecated `iobnet.co.in` endpoints are explicitly rejected.
 *
 * SECURITY RULES:
 * - Zero secrets are hardcoded in this file.
 * - `getPublicIobPaySummary()` NEVER returns API keys, secrets, checksum keys,
 *   encryption keys, or runtime access tokens.
 * - `IOBPAY_SPEC_VERIFIED` defaults to `false`: outbound calls to bank servers
 *   fail closed until the official IOBPAY API specification kit (request/response
 *   schemas, HTTP methods, auth headers, checksum/encryption algorithm, and status
 *   code table) is verified and wired into the protocol adapter.
 */

const OFFICIAL_IOBPAY_DEFAULTS = Object.freeze({
    merchantId: '14229',
    merchantName: 'SVSERO',
    organisation: 'SHREE VENKATESHWARA EDUCATIONAL AND CHARITABLE TRUST (1066)',
    tokenUrl:
        'https://netbanking.iob.bank.in/iobpay/iobpayRESTService/apitokenservice/generatenewtoken/',
    txnInitUrl: 'https://netbanking.iob.bank.in/iobpay/apitxninit.do',
    txnStatusUrl:
        'https://netbanking.iob.bank.in/iobpay/iobpayRESTService/apitxnstatusservice/gettxnstatus/',
    bankIpAddresses: Object.freeze(['160.191.144.21', '103.193.79.66']),
    bankIpNotice:
        'Purpose/direction unconfirmed — verify with IOB whether 160.191.144.21 and 103.193.79.66 are bank-originated callback/source IPs or destination IPs to allowlist on hosting infrastructure.',
    supportEmails: Object.freeze(['iobpay@iob.in', 'iobpay@iob.bank.in']),
    supportPhone: '044-28889340',
    currency: 'INR',
});

const DEPRECATED_HOSTS = Object.freeze(['iobnet.co.in']);

const MISSING_BANK_SPEC_ITEMS = Object.freeze([
    'Exact HTTP method and Content-Type for generatenewtoken/, apitxninit.do, and gettxnstatus/',
    'Exact request/response field names, casing, and mandatory parameters for all 3 endpoints',
    'Token authentication format, header name, expiry/TTL semantics, and refresh rules',
    'Encryption/signing/checksum algorithm (e.g., AES/RSA/SHA-256/HMAC), key encoding, and field ordering',
    'UAT vs Production endpoint URLs and test merchant credentials (if separate from MID 14229)',
    'Exact browser return URL and server-to-server callback parameter contract and signature verification rule',
    'Official transaction status code table (Success / Pending / Failed / Cancelled / Refunded)',
    'Confirmation of whether 160.191.144.21 and 103.193.79.66 are inbound callback IPs or outbound destination IPs, plus bank allowlisting of our backend egress IP(s)',
]);

const normalizeEnv = (raw) => {
    const val = String(raw || '').trim().toLowerCase();
    if (val === 'production' || val === 'prod') return 'production';
    if (val === 'uat' || val === 'sandbox' || val === 'test') return 'uat';
    if (val === 'development' || val === 'dev') return 'development';
    return process.env.NODE_ENV === 'production' ? 'production' : 'development';
};

const validateEndpointUrl = (urlStr, label, { allowCustomUatHost = false, env = 'development' } = {}) => {
    const raw = String(urlStr || '').trim();
    if (!raw) {
        return { valid: false, label, url: '', reason: `${label} is empty.` };
    }

    let parsed;
    try {
        parsed = new URL(raw);
    } catch {
        return { valid: false, label, url: raw, reason: `${label} is not a valid URL.` };
    }

    if (parsed.protocol !== 'https:') {
        return {
            valid: false,
            label,
            url: raw,
            reason: `${label} must use HTTPS (TLS verification cannot be disabled).`,
        };
    }

    const host = parsed.hostname.toLowerCase();
    if (DEPRECATED_HOSTS.some((bad) => host === bad || host.endsWith(`.${bad}`))) {
        return {
            valid: false,
            label,
            url: raw,
            reason: `${label} uses deprecated domain (${host}). Use the official .bank.in domain instead.`,
        };
    }

    const isOfficialBankDomain = host.endsWith('.bank.in') || host === 'bank.in';
    if (!isOfficialBankDomain && !(env !== 'production' && allowCustomUatHost)) {
        return {
            valid: false,
            label,
            url: raw,
            reason: `${label} hostname (${host}) is not under the official .bank.in domain.`,
        };
    }

    return { valid: true, label, url: parsed.toString(), host };
};

const validateRedirectUrl = (urlStr, label, { env = 'development' } = {}) => {
    const raw = String(urlStr || '').trim();
    if (!raw) return { valid: false, label, reason: `${label} is not configured.` };
    let parsed;
    try {
        parsed = new URL(raw);
    } catch {
        return { valid: false, label, reason: `${label} is not a valid URL.` };
    }
    const isLocal =
        parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (env === 'production' && parsed.protocol !== 'https:') {
        return { valid: false, label, reason: `${label} must use HTTPS in production.` };
    }
    if (parsed.protocol !== 'https:' && !(env !== 'production' && isLocal && parsed.protocol === 'http:')) {
        return { valid: false, label, reason: `${label} must use HTTPS.` };
    }
    return { valid: true, label, url: parsed.toString() };
};

/**
 * Loads full server-side IOBPAY configuration.
 * NEVER return this raw object from HTTP endpoints or log it directly!
 */
const getIobPayConfig = () => {
    const env = normalizeEnv(process.env.IOBPAY_ENV);
    const allowCustomUatHost =
        String(process.env.IOBPAY_ALLOW_CUSTOM_UAT_HOST || '').trim().toLowerCase() === 'true';

    const tokenUrl = (process.env.IOBPAY_TOKEN_URL || OFFICIAL_IOBPAY_DEFAULTS.tokenUrl).trim();
    const txnInitUrl = (process.env.IOBPAY_TXN_INIT_URL || OFFICIAL_IOBPAY_DEFAULTS.txnInitUrl).trim();
    const txnStatusUrl = (process.env.IOBPAY_TXN_STATUS_URL || OFFICIAL_IOBPAY_DEFAULTS.txnStatusUrl).trim();

    const timeoutRaw = parseInt(process.env.IOBPAY_TIMEOUT_MS || '15000', 10);
    const timeoutMs = Number.isFinite(timeoutRaw) ? Math.min(60000, Math.max(3000, timeoutRaw)) : 15000;

    return {
        env,
        merchantId: (process.env.IOBPAY_MERCHANT_ID || OFFICIAL_IOBPAY_DEFAULTS.merchantId).trim(),
        merchantName: (process.env.IOBPAY_MERCHANT_NAME || OFFICIAL_IOBPAY_DEFAULTS.merchantName).trim(),
        organisation: OFFICIAL_IOBPAY_DEFAULTS.organisation,
        currency: OFFICIAL_IOBPAY_DEFAULTS.currency,
        tokenUrl,
        txnInitUrl,
        txnStatusUrl,
        allowCustomUatHost,
        returnUrl: (process.env.IOBPAY_RETURN_URL || '').trim(),
        callbackUrl: (process.env.IOBPAY_CALLBACK_URL || '').trim(),
        clientReceiptBaseUrl: (process.env.CLIENT_URL || 'https://svasc.ac.in').trim().replace(/\/+$/, ''),
        // Server-only secret placeholders (must NEVER leave the backend)
        apiKey: (process.env.IOBPAY_API_KEY || '').trim(),
        apiSecret: (process.env.IOBPAY_API_SECRET || '').trim(),
        checksumKey: (process.env.IOBPAY_CHECKSUM_KEY || '').trim(),
        encryptionKey: (process.env.IOBPAY_ENCRYPTION_KEY || '').trim(),
        specVerified: String(process.env.IOBPAY_SPEC_VERIFIED || '').trim().toLowerCase() === 'true',
        timeoutMs,
        bankIpAddresses: [...OFFICIAL_IOBPAY_DEFAULTS.bankIpAddresses],
        bankIpNotice: OFFICIAL_IOBPAY_DEFAULTS.bankIpNotice,
        supportEmails: [...OFFICIAL_IOBPAY_DEFAULTS.supportEmails],
        supportPhone: OFFICIAL_IOBPAY_DEFAULTS.supportPhone,
    };
};

const getIobPayReadiness = (overrideCfg = null) => {
    const cfg = overrideCfg || getIobPayConfig();
    const endpointChecks = {
        tokenUrl: validateEndpointUrl(cfg.tokenUrl, 'IOBPAY_TOKEN_URL', {
            allowCustomUatHost: cfg.allowCustomUatHost,
            env: cfg.env,
        }),
        txnInitUrl: validateEndpointUrl(cfg.txnInitUrl, 'IOBPAY_TXN_INIT_URL', {
            allowCustomUatHost: cfg.allowCustomUatHost,
            env: cfg.env,
        }),
        txnStatusUrl: validateEndpointUrl(cfg.txnStatusUrl, 'IOBPAY_TXN_STATUS_URL', {
            allowCustomUatHost: cfg.allowCustomUatHost,
            env: cfg.env,
        }),
    };

    const invalidEndpoints = Object.values(endpointChecks).filter((c) => !c.valid);
    const endpointsValid = invalidEndpoints.length === 0;

    const hasApiKey = Boolean(cfg.apiKey);
    const hasApiSecret = Boolean(cfg.apiSecret);
    const hasSigningOrEncKey = Boolean(cfg.checksumKey || cfg.encryptionKey);
    const credentialsPresent = hasApiKey && hasApiSecret && hasSigningOrEncKey;

    const returnUrlCheck = validateRedirectUrl(cfg.returnUrl, 'IOBPAY_RETURN_URL', { env: cfg.env });
    const callbackUrlCheck = validateRedirectUrl(cfg.callbackUrl, 'IOBPAY_CALLBACK_URL', { env: cfg.env });
    const redirectUrlsValid = returnUrlCheck.valid && callbackUrlCheck.valid;

    const missingEnvVars = [];
    if (!cfg.merchantId) missingEnvVars.push('IOBPAY_MERCHANT_ID');
    if (!cfg.merchantName) missingEnvVars.push('IOBPAY_MERCHANT_NAME');
    if (!hasApiKey) missingEnvVars.push('IOBPAY_API_KEY');
    if (!hasApiSecret) missingEnvVars.push('IOBPAY_API_SECRET');
    if (!hasSigningOrEncKey) missingEnvVars.push('IOBPAY_CHECKSUM_KEY or IOBPAY_ENCRYPTION_KEY');
    if (!returnUrlCheck.valid) missingEnvVars.push('IOBPAY_RETURN_URL');
    if (!callbackUrlCheck.valid) missingEnvVars.push('IOBPAY_CALLBACK_URL');
    if (!cfg.specVerified) missingEnvVars.push('IOBPAY_SPEC_VERIFIED=true (after integrating official IOB API kit)');

    let code = 'IOBPAY_READY';
    let mode = cfg.env === 'production' ? 'iobpay_production' : 'iobpay_uat';
    let message = `IOBPAY configured for ${cfg.env} environment.`;

    if (!endpointsValid) {
        code = 'IOBPAY_INVALID_ENDPOINT';
        mode = 'iobpay_invalid_endpoint';
        message = invalidEndpoints.map((e) => e.reason).join(' ');
    } else if (!cfg.specVerified && !credentialsPresent) {
        code = 'IOBPAY_SPEC_AND_CREDENTIALS_PENDING';
        mode = 'iobpay_pending_spec_and_credentials';
        message =
            'IOBPAY integration is awaiting the official IOB API specification kit (request/response schemas, auth/signing/encryption rules) and server-side merchant credentials.';
    } else if (!cfg.specVerified) {
        code = 'IOBPAY_SPEC_REQUIRED';
        mode = 'iobpay_pending_spec';
        message =
            'IOBPAY credentials appear present, but IOBPAY_SPEC_VERIFIED is false. Complete and verify the official IOB API protocol adapter before enabling outbound bank calls.';
    } else if (!credentialsPresent) {
        code = 'IOBPAY_CREDENTIALS_MISSING';
        mode = 'iobpay_pending_credentials';
        message =
            'IOBPAY merchant API credentials are not configured on the server. Set them in server environment variables.';
    } else if (!redirectUrlsValid) {
        code = 'IOBPAY_CALLBACK_URLS_INVALID';
        mode = 'iobpay_pending_configuration';
        message = [returnUrlCheck, callbackUrlCheck]
            .filter((c) => !c.valid)
            .map((c) => c.reason)
            .join(' ');
    }

    const ready =
        endpointsValid && cfg.specVerified && credentialsPresent && redirectUrlsValid;

    return {
        ready,
        code,
        mode,
        env: cfg.env,
        message,
        endpointsValid,
        endpointChecks,
        specVerified: cfg.specVerified,
        credentialsPresent,
        redirectUrlsValid,
        missingEnvVars,
        missingBankSpecItems: [...MISSING_BANK_SPEC_ITEMS],
    };
};

const isIobPayReady = () => getIobPayReadiness().ready;

/**
 * Returns strictly non-secret configuration metadata safe for Admin UI & diagnostics.
 */
const getPublicIobPaySummary = () => {
    const cfg = getIobPayConfig();
    const readiness = getIobPayReadiness(cfg);
    return {
        provider: 'iobpay',
        merchantId: cfg.merchantId,
        merchantName: cfg.merchantName,
        organisation: cfg.organisation,
        currency: cfg.currency,
        environment: cfg.env,
        ready: readiness.ready,
        code: readiness.code,
        mode: readiness.mode,
        message: readiness.message,
        specVerified: readiness.specVerified,
        credentialsConfigured: readiness.credentialsPresent,
        endpointsValid: readiness.endpointsValid,
        redirectUrlsConfigured: readiness.redirectUrlsValid,
        endpoints: {
            tokenUrl: cfg.tokenUrl,
            txnInitUrl: cfg.txnInitUrl,
            txnStatusUrl: cfg.txnStatusUrl,
        },
        bankIpAddresses: cfg.bankIpAddresses,
        bankIpPurpose: 'UNCONFIRMED_WITH_BANK',
        bankIpNotice: cfg.bankIpNotice,
        supportEmails: cfg.supportEmails,
        supportPhone: cfg.supportPhone,
        missingEnvVars: readiness.missingEnvVars,
        missingBankSpecItems: readiness.missingBankSpecItems,
        egressIpReminder:
            'Confirm your hosting provider outbound egress IP(s) with IOB for allowlisting before UAT/Production activation.',
    };
};

module.exports = {
    OFFICIAL_IOBPAY_DEFAULTS,
    DEPRECATED_HOSTS,
    MISSING_BANK_SPEC_ITEMS,
    validateEndpointUrl,
    validateRedirectUrl,
    getIobPayConfig,
    getIobPayReadiness,
    isIobPayReady,
    getPublicIobPaySummary,
};
