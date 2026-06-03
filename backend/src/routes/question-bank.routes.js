const express = require('express');
const c = require('../controllers/question-bank.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();
router.use(protect);

// Curation is platform-team only. Orgs never see the bank surface.
// Curation is gated to platform-team roles. SUPER_ADMIN passes via wildcard.
const canCurate = authorize.any(
  'platform:manage_question_bank',
  'platform:manage_institutions',
);

// Assignment can be done by either platform admins or org admins (during event
// creation) — but the bank itself is never enumerated for org admins.
const canAssign = authorize.any(
  'platform:manage_question_bank',
  'event:create',
  'event:edit_own',
  'event:edit_any',
);

router.get('/stats', canCurate, c.stats);

router.get('/domains', canCurate, c.listDomains);
router.post('/domains', canCurate, c.createDomain);
router.patch('/domains/:id', canCurate, c.updateDomain);
router.delete('/domains/:id', canCurate, c.deleteDomain);

router.get('/subdomains', canCurate, c.listSubdomains);
router.post('/subdomains', canCurate, c.createSubdomain);
router.patch('/subdomains/:id', canCurate, c.updateSubdomain);
router.delete('/subdomains/:id', canCurate, c.deleteSubdomain);

router.get('/challenges', canCurate, c.listChallenges);
router.get('/challenges/:id', canCurate, c.getChallenge);
router.post('/challenges', canCurate, c.createChallenge);
router.patch('/challenges/:id', canCurate, c.updateChallenge);
router.delete('/challenges/:id', canCurate, c.deleteChallenge);

// Suggestions return assignment-friendly summaries; safe for org admins
// because we never expose the templateFlag here.
router.get('/suggest', canAssign, c.suggest);
router.post('/assign', canAssign, c.assign);
router.get('/assignments', canAssign, c.listAssignments);
router.delete('/assignments/:id', canAssign, c.unassign);

module.exports = router;
