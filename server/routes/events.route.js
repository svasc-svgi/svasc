const express = require('express');
const router = express.Router();
const eventsGridController = require('../controllers/events/grid.controller');
const eventsMarqueeController = require('../controllers/events/marquee.controller');
const upload = require('../middlewares/uploadMiddleware');
const { requireAdmin } = require('../utils/adminAuth');

// Events Grid routes (canonical dynamic Events records)
router.get('/grid/admin/all', requireAdmin, eventsGridController.getAllEventsGridAdmin);
router.patch('/grid/reorder', requireAdmin, eventsGridController.reorderEventsGrid);
router.get('/grid', eventsGridController.getAllEventsGrid);
router.get('/grid/:id', eventsGridController.getEventGridById);
router.post('/grid', requireAdmin, upload.single('image'), eventsGridController.createEventGrid);
router.patch('/grid/:id/publish', requireAdmin, eventsGridController.setEventGridPublishStatus);
router.put('/grid/:id', requireAdmin, upload.single('image'), eventsGridController.updateEventGrid);
router.delete('/grid/:id', requireAdmin, eventsGridController.deleteEventGrid);

// Events Marquee routes
router.get('/marquee', eventsMarqueeController.getAllEventsMarquee);
router.get('/marquee/:id', eventsMarqueeController.getEventMarqueeById);
router.post('/marquee', requireAdmin, upload.single('image'), eventsMarqueeController.createEventMarquee);
router.put('/marquee/:id', requireAdmin, upload.single('image'), eventsMarqueeController.updateEventMarquee);
router.delete('/marquee/:id', requireAdmin, eventsMarqueeController.deleteEventMarquee);

module.exports = router;
