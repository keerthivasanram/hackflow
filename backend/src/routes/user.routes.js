const express = require('express');
const { User } = require('../models');
const m = require('../controllers/membership.controller');
const roles = require('../controllers/roles.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { ApiError } = require('../middleware/errorHandler');

const router = express.Router();

// GET /users/:id — public-ish profile
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) throw new ApiError('User not found', 404);
  return sendSuccess(res, u.toJSON());
}));

// GET /users/:id/memberships
router.get('/:id/memberships', protect, m.listByUser);

// PATCH /users/:userId/role  { roleId } — assign a managed role
router.patch('/:userId/role', protect, authorize('institution:assign_roles'), roles.assignToUser);

module.exports = router;
