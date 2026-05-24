const express = require('express');
const c = require('../controllers/invitation.controller');
const m = require('../controllers/membership.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

// Public accept flow
router.get('/:token', c.getByToken);
router.post('/:token/accept', c.accept);

// Authed management
router.get('/', protect, c.list);
router.post('/', protect, authorize.any('institution:assign_roles', 'institution:manage_users'), c.create);
router.delete('/:id', protect, authorize.any('institution:assign_roles', 'institution:manage_users'), c.revoke);
router.post('/:id/activate-membership', protect, m.activateByInvitation);

module.exports = router;
