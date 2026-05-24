const express = require('express');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const c = require('../controllers/admin.controller');

const router = express.Router();
router.use(protect);

router.post('/invite-role', authorize.any('institution:assign_roles', 'institution:manage_users'), c.inviteRole);

router.get('/stats', authorize.any('institution:view_analytics', 'platform:view_telemetry'), c.getStats);

router.get('/users', authorize('institution:manage_users'), c.getUsers);
router.patch('/users/:userId/role', authorize('institution:assign_roles'), c.changeUserRole);
router.delete('/users/:userId', authorize('institution:manage_users'), c.deleteUser);

router.get('/hackathons', authorize.any('event:edit_any', 'event:view_drafts', 'institution:view_analytics'), c.getAllHackathons);
router.patch('/hackathons/:id/status', authorize.any('event:publish', 'event:edit_any'), c.setHackathonStatus);
router.get('/hackathons/:id/submissions', authorize.any('submission:lock', 'event:edit_any', 'institution:view_analytics'), c.getSubmissionsAdmin);
router.get('/hackathons/:id/judges', authorize.any('judge:assign_others', 'institution:view_analytics'), c.getHackathonJudges);
router.post('/hackathons/:id/judges', authorize('judge:assign_others'), c.assignJudge);

router.delete('/judges/:id', authorize('judge:assign_others'), c.removeJudge);

router.post('/submissions/:id/lock', authorize('submission:lock'), c.lockSubmission);
router.post('/submissions/:id/unlock', authorize.any('submission:unlock', 'submission:lock'), c.unlockSubmission);

router.get('/teams', authorize.any('team:approve_registration', 'institution:view_analytics'), c.getAdminTeams);
router.get('/teams/:teamId', authorize.any('team:approve_registration', 'institution:view_analytics'), c.getAdminTeamDetail);

module.exports = router;
