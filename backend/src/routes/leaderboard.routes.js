const express = require('express');
const c = require('../controllers/leaderboard.controller');

const router = express.Router();

router.get('/:hackathonId', c.get);
router.get('/:hackathonId/winners', c.winners);

module.exports = router;
