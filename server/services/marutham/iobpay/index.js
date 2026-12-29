const config = require('./iobpay.config');
const audit = require('./iobpay.audit.service');
const token = require('./iobpay.token.service');
const init = require('./iobpay.init.service');
const status = require('./iobpay.status.service');

module.exports = {
    ...config,
    ...audit,
    ...token,
    ...init,
    ...status,
};
