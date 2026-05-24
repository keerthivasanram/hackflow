const express = require('express');
const reg = require('../controllers/registration.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

router.post('/bulk-approve', protect, authorize.any('team:approve_registration', 'team:bulk_actions'), reg.bulkApprove);
router.post('/bulk-reject', protect, authorize.any('team:reject_registration', 'team:bulk_actions'), reg.bulkReject);

module.exports = router;
