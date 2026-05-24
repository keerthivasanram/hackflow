const express = require('express');
const c = require('../controllers/roles.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

router.put('/:roleId/permissions', protect, authorize('institution:assign_roles'), c.setPermissions);
router.patch('/:roleId', protect, authorize.any('institution:create_custom_role', 'institution:assign_roles'), c.update);
router.delete('/:roleId', protect, authorize.any('institution:create_custom_role', 'institution:assign_roles'), c.remove);

module.exports = router;
