const { ManagedRole, RoleOverride, User } = require('../models');
const { SYSTEM_ROLES, ROLE_PERMISSIONS } = require('../rbac/catalog');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

function roleKeyFromId(roleId) {
  return String(roleId || '').replace(/^role-/, '').toUpperCase();
}

// GET /institutions/:institutionId/roles — system roles (with overrides) + custom roles
const list = asyncHandler(async (req, res) => {
  const overrides = await RoleOverride.find({});
  const overrideBy = Object.fromEntries(overrides.map((o) => [o.roleKey, o.permissions]));
  const system = SYSTEM_ROLES
    .filter((r) => r.key !== 'SUPER_ADMIN')
    .map((r) => ({
      id: `role-${r.key.toLowerCase()}`,
      key: r.key, name: r.name, description: r.description, isSystem: true,
      priority: r.priority, permissions: overrideBy[r.key] || ROLE_PERMISSIONS[r.key] || [],
    }));
  const custom = await ManagedRole.find({ institutionId: req.params.institutionId });
  return sendSuccess(res, [...system, ...custom.map((c) => c.toJSON())]);
});

// POST /institutions/:institutionId/roles
const createCustom = asyncHandler(async (req, res) => {
  const { name, description, cloneFromKey } = req.body;
  const basePerms = cloneFromKey ? (ROLE_PERMISSIONS[cloneFromKey] || []) : ['profile:edit_self'];
  const role = await ManagedRole.create({
    key: name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, ''),
    name, description, isSystem: false, institutionId: req.params.institutionId,
    priority: 45, permissions: [...basePerms],
  });
  return sendSuccess(res, role.toJSON(), 'Role created', 201);
});

// PUT /roles/:roleId/permissions  { permissionKeys }
const setPermissions = asyncHandler(async (req, res) => {
  const { permissionKeys } = req.body;
  const custom = await ManagedRole.findById(req.params.roleId);
  if (custom) {
    custom.permissions = permissionKeys || [];
    await custom.save();
    return sendSuccess(res, {});
  }
  // System role → upsert an override keyed by roleKey
  const roleKey = roleKeyFromId(req.params.roleId);
  await RoleOverride.findOneAndUpdate(
    { roleKey },
    { $set: { permissions: permissionKeys || [], institutionId: req.body.institutionId } },
    { upsert: true },
  );
  return sendSuccess(res, {});
});

// PATCH /roles/:roleId  { name, description }
const update = asyncHandler(async (req, res) => {
  const patch = {};
  if (req.body.name) patch.name = req.body.name;
  if (req.body.description !== undefined) patch.description = req.body.description;
  const role = await ManagedRole.findByIdAndUpdate(req.params.roleId, patch, { new: true });
  if (!role) throw new ApiError('Role not found or is a system role', 404);
  return sendSuccess(res, role.toJSON());
});

// DELETE /roles/:roleId
const remove = asyncHandler(async (req, res) => {
  await ManagedRole.findByIdAndDelete(req.params.roleId);
  return sendSuccess(res, {});
});

// PATCH /users/:userId/role  { roleId }
const assignToUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.params.userId, { roleId: req.body.roleId });
  return sendSuccess(res, {});
});

module.exports = { list, createCustom, setPermissions, update, remove, assignToUser };
