const express = require('express');
const c = require('../controllers/event-invite.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

// Event invite-link management (HOD/coordinator)
router.get('/:eventId/invite-links', protect, c.listForEvent);
router.post('/:eventId/invite-links', protect, authorize.any('event:create', 'event:edit_any', 'event:publish'), c.create);

module.exports = router;
