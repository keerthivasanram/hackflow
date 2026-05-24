const express = require('express');
const c = require('../controllers/submission.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, c.listAll);
router.post('/', protect, c.create);
router.get('/team/:teamId', protect, c.getByTeam);
router.get('/:id', protect, c.getOne);
router.put('/:id', protect, c.update);
router.patch('/:id/finalize', protect, c.finalize);
router.post('/:id/lock', protect, c.setLock);

module.exports = router;
