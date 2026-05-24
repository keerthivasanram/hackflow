const express = require('express');
const c = require('../controllers/event-invite.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Public accept flow
router.get('/:token', c.getByToken);
router.post('/:token/accept', c.accept);

// Authed management
router.patch('/:id/revoke', protect, c.revoke);

module.exports = router;
