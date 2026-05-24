const express = require('express');
const m = require('../controllers/membership.controller');
const o = require('../controllers/org.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();
const canManageOrgs = authorize.any('platform:manage_institutions', 'platform:view_analytics');

// Platform org management
router.get('/', protect, canManageOrgs, o.listOrgs);
router.patch('/:id/status', protect, authorize('platform:manage_institutions'), o.setStatus);
router.patch('/:id/verify', protect, authorize('platform:manage_institutions'), o.verify);
router.patch('/:id/trust', protect, authorize('platform:manage_institutions'), o.setTrust);

// Memberships scoped to an organization
router.get('/:id/memberships', protect, m.listByOrg);
router.get('/:id/roles/:roleKey/members', protect, m.roleMembers);

module.exports = router;
