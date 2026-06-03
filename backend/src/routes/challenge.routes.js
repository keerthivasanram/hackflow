const express = require('express');
const c = require('../controllers/challenge.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/:id', protect, c.getOne);
router.post('/:id/submit', protect, c.submitFlag);

module.exports = router;
