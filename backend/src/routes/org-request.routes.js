const express = require('express');
const c = require('../controllers/org.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();
const canReview = authorize.any('platform:review_org_requests', 'platform:manage_institutions');

router.post('/', c.submitRequest); // public — request an organization
router.get('/', protect, canReview, c.listRequests);
router.post('/:id/approve', protect, canReview, c.approveRequest);
router.post('/:id/reject', protect, canReview, c.rejectRequest);

module.exports = router;
