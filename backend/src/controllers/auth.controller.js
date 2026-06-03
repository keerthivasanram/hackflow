const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User } = require('../models');
const config = require('../config/env');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { getEffectivePermissions } = require('../services/permission.service');
const { SYSTEM_ROLES, LEGACY_ROLE_MAP } = require('../rbac/catalog');

const signToken = (id) => jwt.sign({ id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });

/** Build a roleRef ({id,key,name,isSystem,priority}) from a user's explicit roleKey or legacy role. */
function roleRefFor(userObj) {
  const explicit = userObj.roleKey && SYSTEM_ROLES.find((r) => r.key === userObj.roleKey) ? userObj.roleKey : null;
  const key = explicit || LEGACY_ROLE_MAP[userObj.role] || 'PARTICIPANT';
  const sys = SYSTEM_ROLES.find((r) => r.key === key);
  return { id: `role-${key.toLowerCase()}`, key, name: sys ? sys.name : 'Member', isSystem: true, priority: sys ? sys.priority : 40 };
}

// Dev user — only active in development, bypasses the DB for quick local login.
const DEV_USER = process.env.NODE_ENV === 'development' && process.env.DEV_USER_EMAIL
  ? {
      id: 'dev-user-001',
      name: process.env.DEV_USER_NAME || 'Dev Admin',
      email: process.env.DEV_USER_EMAIL.toLowerCase(),
      password: process.env.DEV_USER_PASSWORD || 'dev123456',
      role: process.env.DEV_USER_ROLE || 'ADMIN',
      isVerified: true,
      institutionId: 'inst-default',
      institutionName: 'Default College',
    }
  : null;

async function withPerms(userObj) {
  const permissions = await getEffectivePermissions(userObj);
  const institution = userObj.institutionId
    ? { id: userObj.institutionId, name: userObj.institutionName || 'Organization', slug: '', type: 'COLLEGE' }
    : undefined;

  let roleRef;
  if (userObj.roleId) {
    const { ManagedRole } = require('../models');
    const customRole = await ManagedRole.findById(userObj.roleId);
    if (customRole) {
      roleRef = {
        id: customRole.id || customRole._id,
        key: customRole.key,
        name: customRole.name,
        isSystem: false,
        priority: customRole.priority || 45
      };
    }
  }

  if (!roleRef) {
    roleRef = roleRefFor(userObj);
  }

  return { ...userObj, permissions, roleRef, institution };
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, bio, skills, college, company } = req.body;
  if (!name || !email || !password) throw new ApiError('Please provide name, email, and password', 400);

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new ApiError('Email is already registered', 409);

  const hashed = await bcrypt.hash(password, 12);
  const userRole = role && ['PARTICIPANT', 'ORGANIZER', 'JUDGE', 'ADMIN'].includes(String(role).toUpperCase())
    ? String(role).toUpperCase()
    : 'PARTICIPANT';

  const user = await User.create({
    name, email: email.toLowerCase(), password: hashed, role: userRole,
    bio, skills: Array.isArray(skills) ? skills : [], college, company,
    // New users join the default org so the sidebar, org events, and /team work.
    institutionId: 'inst-default', institutionName: 'Default College', isVerified: true,
  });
  const token = signToken(user.id);
  return sendSuccess(res, { user: await withPerms(user.toJSON()), token }, 'User registered successfully', 201);
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError('Please provide email and password', 400);

  if (DEV_USER && email.toLowerCase() === DEV_USER.email && password === DEV_USER.password) {
    const { password: _pw, ...rest } = DEV_USER;
    return sendSuccess(res, { user: await withPerms(rest), token: signToken(DEV_USER.id) }, 'Login successful (dev user)');
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new ApiError('Invalid email or password', 401);
  }
  const token = signToken(user.id);
  return sendSuccess(res, { user: await withPerms(user.toJSON()), token }, 'Login successful');
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: await withPerms(req.user) }, 'User profile retrieved successfully');
});

const logout = asyncHandler(async (_req, res) => sendSuccess(res, {}, 'Logged out successfully'));

const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  const user = token ? await User.findOne({ verifyToken: token }) : null;
  if (user) { user.isVerified = true; user.verifyToken = undefined; await user.save(); }
  return sendSuccess(res, {}, 'Email verified successfully');
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = email ? await User.findOne({ email: email.toLowerCase() }) : null;
  let devToken;
  if (user) {
    devToken = crypto.randomBytes(24).toString('hex');
    user.resetToken = devToken;
    user.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    // TODO (Phase F): email the reset link. Returned here for dev convenience.
  }
  return sendSuccess(res, config.nodeEnv === 'development' ? { resetToken: devToken } : {}, 'If that email exists, a reset link was sent');
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) throw new ApiError('Token and new password required', 400);
  const user = await User.findOne({ resetToken: token, resetTokenExpires: { $gt: new Date() } });
  if (!user) throw new ApiError('Reset token is invalid or expired', 400);
  user.password = await bcrypt.hash(password, 12);
  user.resetToken = undefined;
  user.resetTokenExpires = undefined;
  await user.save();
  return sendSuccess(res, {}, 'Password reset successfully');
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'bio', 'skills', 'college', 'company', 'githubUrl', 'linkedinUrl', 'avatarUrl'];
  const patch = {};
  for (const k of allowed) if (k in req.body) patch[k] = req.body[k];
  const user = await User.findByIdAndUpdate(req.user.id, patch, { new: true });
  if (!user) throw new ApiError('User not found', 404);
  return sendSuccess(res, await withPerms(user.toJSON()), 'Profile updated successfully');
});

const RESERVED_USERNAMES = ['admin', 'root', 'system', 'hackflow', 'test', 'user', 'support', 'staff', 'superadmin'];
const checkUsername = asyncHandler(async (req, res) => {
  const username = String(req.query.username || '').toLowerCase();
  const taken = RESERVED_USERNAMES.includes(username) || !!(await User.findOne({ username }));
  return sendSuccess(res, { available: !taken });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.id);
  if (!user || !(await bcrypt.compare(currentPassword || '', user.password))) {
    throw new ApiError('Current password is incorrect', 400);
  }
  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();
  return sendSuccess(res, {}, 'Password updated successfully');
});

module.exports = {
  register, login, getMe, logout,
  verifyEmail, forgotPassword, resetPassword, updateProfile, changePassword, checkUsername,
};
