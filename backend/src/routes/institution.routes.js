const express = require('express');
const c = require('../controllers/hackathon.controller');
const roles = require('../controllers/roles.controller');
const eventInvite = require('../controllers/event-invite.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

// GET /institutions/:institutionId/hackathons — org event channel
router.get('/:institutionId/hackathons', protect, c.listByInstitution);
router.get('/:institutionId/event-invites', protect, eventInvite.listForOrg);

// Roles within an institution (system + custom)
router.get('/:institutionId/roles', protect, roles.list);
router.post('/:institutionId/roles', protect, authorize('institution:create_custom_role'), roles.createCustom);

module.exports = router;
