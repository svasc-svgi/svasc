const express = require('express');
const router = express.Router();
const alumniRoutes = require('./alumni.route');
const homeRoutes = require('./home.route');
const activitiesRoutes = require('./activities.route');
const blogsRoutes = require('./blogs.route');
const eventsRoutes = require('./events.route');

const programsRoutes = require('./programs.route');
const aboutRoutes = require('./about.route');
const examRoutes = require('./exam.route');
const awardsGalleryRoutes = require('./awards-gallery.route');
const newsletterRoutes = require('./newsletter.route');
const latestBlogRoutes = require('./latest-blog.route');
const sportsRoutes = require('./sports.route');
const campusLifeRoutes = require('./campus-life.route');
const pageHeroRoutes = require('./page-hero.route');
const libraryActivityRoutes = require('./library-activity.route');
const libraryAwardRoutes = require('./library-award.route');
const uploadRoutes = require('./upload.route');
const staffRoutes = require('./staff.route');
const testimonialRoutes = require('./testimonial.route');
const admissionRoutes = require('./admission.route');
const chatbotRoutes = require('./chatbot.route');
const adminChatbotRoutes = require('./adminChatbot.route');
const siteStatsRoutes = require('./site-stats.route');
const maruthamRoutes = require('./marutham.route');
const siteStatsService = require('../services/site-stats.service');
const { apiCacheMiddleware, invalidateApiCache } = require('../middlewares/apiCache');

const NON_CONTENT_MUTATION_PREFIXES = ['/visitors', '/upload'];

router.use((req, res, next) => {
    const method = (req.method || '').toUpperCase();
    const isMutation = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
    if (!isMutation) return next();

    const reqPath = req.path || '';
    const isIgnoredPrefix = NON_CONTENT_MUTATION_PREFIXES.some((prefix) => reqPath.startsWith(prefix));
    const isPublicAdmissionSubmission = method === 'POST' && reqPath.startsWith('/admissions');

    res.on('finish', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
            if (!reqPath.startsWith('/visitors') && !reqPath.startsWith('/chat')) {
                invalidateApiCache();
            }
            if (!isIgnoredPrefix && !isPublicAdmissionSubmission) {
                siteStatsService.touchLastUpdated().catch(() => {});
            }
        }
    });
    next();
});

router.use(apiCacheMiddleware(60 * 1000));

router.use('/visitors', siteStatsRoutes);
router.use('/upload', uploadRoutes);
router.use('/admissions', admissionRoutes);
router.use('/staff', staffRoutes);
router.use('/why-svasc', testimonialRoutes);
router.use('/testimonials', testimonialRoutes);
router.use('/alumni', alumniRoutes);
router.use('/home', homeRoutes);
router.use('/activities', activitiesRoutes);
router.use('/blogs', blogsRoutes);
router.use('/events', eventsRoutes);
router.use('/programs', programsRoutes);
router.use('/about', aboutRoutes);
router.use('/exam', examRoutes);
router.use('/awards-gallery', awardsGalleryRoutes);
router.use('/newsletter', newsletterRoutes);
router.use('/latest-blog', latestBlogRoutes);
router.use('/sports', sportsRoutes);
router.use('/campus-life', campusLifeRoutes);
router.use('/page-heros', pageHeroRoutes);
router.use('/library-activities', libraryActivityRoutes);
router.use('/library-awards', libraryAwardRoutes);
router.use('/chat', chatbotRoutes);
router.use('/admin', adminChatbotRoutes);
router.use('/marutham', maruthamRoutes);

module.exports = router;
