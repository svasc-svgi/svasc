const siteStatsService = require('../services/site-stats.service');

const BOT_USER_AGENT_REGEX = /\b(bot|crawl|spider|slurp|mediapartners|bingpreview|facebookexternalhit|whatsapp|telegrambot|slackbot|discordbot|twitterbot|linkedinbot|applebot|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|headlesschrome|phantomjs|selenium|puppeteer|playwright|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|curl|wget|python-requests|python-urllib|go-http-client|java\/|okhttp|libwww-perl|httpunit|scrapy)\b/i;

const RATE_WINDOW_MS = 60 * 1000;
const MAX_VISITS_PER_WINDOW = 40;
const visitRateStore = new Map();

const getClientIp = (req) => {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
        return forwarded.split(',')[0].trim();
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
};

const isRateLimited = (ip) => {
    const now = Date.now();
    if (visitRateStore.size > 5000) {
        for (const [key, entry] of visitRateStore.entries()) {
            if (now - entry.windowStart >= RATE_WINDOW_MS) {
                visitRateStore.delete(key);
            }
        }
    }

    const record = visitRateStore.get(ip);
    if (!record || now - record.windowStart >= RATE_WINDOW_MS) {
        visitRateStore.set(ip, { count: 1, windowStart: now });
        return false;
    }

    record.count += 1;
    return record.count > MAX_VISITS_PER_WINDOW;
};

const setNoStoreHeaders = (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
};

exports.getVisitorStats = async (req, res) => {
    try {
        setNoStoreHeaders(res);
        const stats = await siteStatsService.getStats();
        res.status(200).json({ success: true, data: stats });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.recordHomeVisit = async (req, res) => {
    try {
        setNoStoreHeaders(res);

        const userAgent = (req.get('user-agent') || '').trim();
        if (!userAgent || BOT_USER_AGENT_REGEX.test(userAgent)) {
            const stats = await siteStatsService.getStats();
            return res.status(200).json({ success: true, counted: false, data: stats });
        }

        const pagePath = typeof req.body?.page === 'string' ? req.body.page.trim() : '/';
        if (pagePath && pagePath !== '/') {
            const stats = await siteStatsService.getStats();
            return res.status(400).json({
                success: false,
                counted: false,
                message: 'Visitor counter only tracks Home Page visits.',
                data: stats,
            });
        }

        const clientIp = getClientIp(req);
        if (isRateLimited(clientIp)) {
            const stats = await siteStatsService.getStats();
            return res.status(429).json({
                success: false,
                counted: false,
                message: 'Too many requests. Please try again shortly.',
                data: stats,
            });
        }

        const stats = await siteStatsService.recordHomeVisit();
        return res.status(200).json({ success: true, counted: true, data: stats });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
