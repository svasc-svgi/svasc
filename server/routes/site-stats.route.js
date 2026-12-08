const express = require('express');
const router = express.Router();
const siteStatsController = require('../controllers/site-stats.controller');

router.get('/', siteStatsController.getVisitorStats);
router.post('/visit', siteStatsController.recordHomeVisit);

module.exports = router;
