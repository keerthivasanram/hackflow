/**
 * Permission service — resolves effective permissions for a user.
 *
 * MongoDB build: maps the user's legacy `role` enum to a system role via the
 * shared RBAC catalog (the single source of truth, mirrored from the frontend).
 * If the user carries an explicit `roleKey`, that wins.
 */
const { ROLE_PERMISSIONS, getPermissionsForLegacyRole } = require('../rbac/catalog');

async function getEffectivePermissions(user) {
  if (!user) return [];
  if (user.roleKey && ROLE_PERMISSIONS[user.roleKey]) return ROLE_PERMISSIONS[user.roleKey];
  return getPermissionsForLegacyRole(user.role);
}

function clearCache() { /* no-op */ }

module.exports = { getEffectivePermissions, clearCache, ROLE_PERMISSIONS };
