const express = require('express');
const router = express.Router();
const activitiesController = require('../controllers/activities.controller');
const upload = require('../middlewares/uploadMiddleware');
const { requireAdmin } = require('../utils/adminAuth');

// Admin read (must appear before '/:id')
router.get('/admin/all', requireAdmin, activitiesController.getAllActivitiesAdmin);

// Public read (published only unless authenticated preview)
router.get('/', activitiesController.getAllActivities);
router.get('/:id', activitiesController.getActivityById);

// Category-level admin mutations
router.post('/', requireAdmin, upload.any(), activitiesController.createActivity);
router.put('/:id', requireAdmin, upload.any(), activitiesController.updateActivity);
router.delete('/:id', requireAdmin, activitiesController.deleteActivity);

// Card-level admin mutations
router.patch('/:categoryId/cards/reorder', requireAdmin, activitiesController.reorderCards);
router.post('/:categoryId/cards', requireAdmin, upload.any(), activitiesController.createCard);
router.patch('/:categoryId/cards/:cardIdOrSlug/publish', requireAdmin, activitiesController.setCardPublishStatus);
router.put('/:categoryId/cards/:cardIdOrSlug', requireAdmin, upload.any(), activitiesController.updateCard);
router.delete('/:categoryId/cards/:cardIdOrSlug', requireAdmin, activitiesController.deleteCard);

module.exports = router;
