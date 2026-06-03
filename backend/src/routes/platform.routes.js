const express = require('express');
const p = require('../controllers/platform.controller');
const o = require('../controllers/org.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();
router.use(protect);
const canPlatform = authorize.any('platform:view_telemetry', 'platform:view_analytics', 'platform:view_live', 'platform:manage_institutions', 'platform:review_events');

router.get('/stats', canPlatform, o.platformStats);
router.get('/live-stats', canPlatform, p.liveStats);
router.get('/activity', canPlatform, p.activity);
router.get('/events', canPlatform, p.events);
router.get('/events/review', canPlatform, p.eventsReview);
router.get('/analytics', authorize.any('platform:view_analytics', 'platform:view_telemetry', 'platform:manage_institutions'), p.analytics);
router.post('/events/:id/approve', authorize('platform:review_events'), p.approveEvent);
router.post('/events/:id/reject', authorize('platform:review_events'), p.rejectEvent);

module.exports = router;
