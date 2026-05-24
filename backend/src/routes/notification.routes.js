const express = require('express');
const { Notification, ActivityEntry } = require('../models');
const { protect } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const router = express.Router();

// GET /notifications — current user's inbox
router.get('/', protect, asyncHandler(async (req, res) => {
  const data = await Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50);
  return sendSuccess(res, data.map((n) => n.toJSON()));
}));

// PATCH /notifications/read-all
router.patch('/read-all', protect, asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user.id, isRead: false }, { isRead: true });
  return sendSuccess(res, {});
}));

// PATCH /notifications/:id/read
router.patch('/:id/read', protect, asyncHandler(async (req, res) => {
  await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
  return sendSuccess(res, {});
}));

module.exports = router;
