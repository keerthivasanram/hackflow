const express = require('express');
const { ActivityEntry } = require('../models');
const { protect } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const router = express.Router();

// GET /activity?organizationId=
router.get('/', protect, asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.organizationId) q.organizationId = req.query.organizationId;
  const data = await ActivityEntry.find(q).sort({ createdAt: -1 }).limit(100);
  return sendSuccess(res, data.map((a) => a.toJSON()));
}));

// POST /activity — append a log entry (fire-and-forget from the client)
router.post('/', protect, asyncHandler(async (req, res) => {
  const a = await ActivityEntry.create({
    organizationId: req.body.organizationId,
    actorId: req.body.actorId || req.user.id,
    actorName: req.body.actorName || req.user.name,
    action: req.body.action,
    targetType: req.body.targetType,
    targetId: req.body.targetId,
    metadata: req.body.metadata,
  });
  return sendSuccess(res, a.toJSON(), 'logged', 201);
}));

module.exports = router;
