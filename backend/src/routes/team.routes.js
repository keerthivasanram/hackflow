const express = require('express');
const c = require('../controllers/team.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/my', protect, c.getMyTeam);
router.post('/', protect, c.create);
router.get('/:id', protect, c.getTeam);
router.patch('/:id', protect, c.patch);
router.post('/:id/leave', protect, c.leave);
router.delete('/:id/members/:userId', protect, c.removeMember);

module.exports = router;
