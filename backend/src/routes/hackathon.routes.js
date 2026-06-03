const express = require('express');
const c = require('../controllers/hackathon.controller');
const reg = require('../controllers/registration.controller');
const sub = require('../controllers/submission.controller');
const ch = require('../controllers/challenge.controller');
const cert = require('../controllers/certificate.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

// Public reads
router.get('/', c.list);
router.get('/:id', c.getOne);
router.get('/:id/announcements', c.listAnnouncements);
router.get('/:id/submissions', protect, sub.listByHackathon);
router.get('/:id/challenges', protect, ch.listForHackathon);
router.get('/:id/ctf-leaderboard', protect, ch.ctfLeaderboard);
router.get('/:id/recent-solves', protect, ch.recentSolves);

// Registrations scoped to an event
router.get('/:id/registrations', protect, authorize.any('team:approve_registration', 'team:bulk_actions', 'institution:view_analytics'), reg.list);
router.post('/:id/register', protect, reg.register);
router.post('/:id/promote-waitlist', protect, authorize.any('team:manage_waitlist', 'team:approve_registration'), reg.promoteWaitlist);

// Mutations (auth + permission)
router.post('/', protect, authorize('event:create'), c.create);
router.put('/:id', protect, authorize.any('event:edit_own', 'event:edit_any'), c.update);
router.patch('/:id', protect, authorize.any('event:edit_own', 'event:edit_any', 'event:publish'), c.patch);
router.patch('/:id/publish', protect, authorize('event:publish'), c.publish);
router.patch('/:id/results-published', protect, authorize('event:publish'), c.setResultsPublished);
router.post('/:id/winners', protect, authorize('event:publish'), c.declareWinners);
router.delete('/:id', protect, authorize('event:delete'), c.remove);
router.post('/:id/announcements', protect, authorize.any('announcement:create', 'announcement:broadcast_institution'), c.createAnnouncement);

// Certificates — template + issuance scoped to an event (org admin / organizer)
router.get('/:id/certificate-template', protect, authorize.any('event:edit_own', 'event:edit_any', 'event:publish'), cert.getTemplate);
router.put('/:id/certificate-template', protect, authorize.any('event:edit_own', 'event:edit_any', 'event:publish'), cert.upsertTemplate);
router.get('/:id/certificates/preview', protect, authorize.any('event:edit_own', 'event:edit_any', 'event:publish'), cert.previewEligible);
router.post('/:id/certificates/issue', protect, authorize.any('event:publish', 'event:edit_any'), cert.issue);
router.get('/:id/certificates', protect, authorize.any('event:edit_own', 'event:edit_any', 'event:publish'), cert.listForEvent);

module.exports = router;
