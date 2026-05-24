const express = require('express');
const m = require('../controllers/membership.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, m.create);
router.patch('/:id/status', protect, m.setStatus);

module.exports = router;
