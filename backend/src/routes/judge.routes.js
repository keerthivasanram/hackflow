const express = require('express');
const c = require('../controllers/judge.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();
const canJudge = authorize.any('judge:evaluate', 'judge:self_assign', 'judge:assign_others', 'judge:view_all_scores');

router.get('/events', protect, canJudge, c.events);
router.get('/projects', protect, canJudge, c.projects);
router.get('/assignments', protect, c.assignments);
router.get('/submissions/:id', protect, canJudge, c.getForJudge);
router.post('/submissions/:id/score', protect, canJudge, c.upsertScore);
router.put('/submissions/:id/score', protect, canJudge, c.upsertScore);
router.post('/submissions/:id/feedback', protect, canJudge, c.upsertFeedback);

module.exports = router;
