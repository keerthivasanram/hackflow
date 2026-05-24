const { ApiError } = require('./errorHandler');
const { getEffectivePermissions } = require('../services/permission.service');

/**
 * authorize('event:create')
 * authorize('event:edit_any', 'event:edit_own')   // requires ALL listed
 * authorize.any('judge:evaluate', 'judge:override_score')  // requires ANY
 *
 * Must be called after `protect` so req.user is populated.
 */
function authorize(...requiredKeys) {
    return async (req, _res, next) => {
        try {
            if (!req.user) return next(new ApiError('Not authenticated', 401));
            const perms = await getEffectivePermissions(req.user);
            const ok = requiredKeys.every((key) => perms.includes(key));
            if (!ok) {
                return next(
                    new ApiError(
                        `Forbidden: missing permission(s): ${requiredKeys.join(', ')}`,
                        403,
                    ),
                );
            }
            req.permissions = perms;
            next();
        } catch (err) {
            next(err);
        }
    };
}

authorize.any = function authorizeAny(...keys) {
    return async (req, _res, next) => {
        try {
            if (!req.user) return next(new ApiError('Not authenticated', 401));
            const perms = await getEffectivePermissions(req.user);
            const ok = keys.some((key) => perms.includes(key));
            if (!ok) {
                return next(
                    new ApiError(
                        `Forbidden: requires one of [${keys.join(', ')}]`,
                        403,
                    ),
                );
            }
            req.permissions = perms;
            next();
        } catch (err) {
            next(err);
        }
    };
};

/**
 * scopeToInstitution — apply institution filter to req.institutionFilter
 *
 * Controllers spread `...req.institutionFilter` into Prisma where clauses
 * so users only see their own institution's data. SUPER_ADMIN bypasses.
 */
function scopeToInstitution(req, _res, next) {
    if (!req.user) return next();
    // SUPER_ADMIN sees all institutions
    if (req.permissions && req.permissions.includes('platform:manage_institutions')) {
        req.institutionFilter = {};
    } else if (req.user.institutionId) {
        req.institutionFilter = { institutionId: req.user.institutionId };
    } else {
        req.institutionFilter = {};
    }
    next();
}

module.exports = { authorize, scopeToInstitution };
