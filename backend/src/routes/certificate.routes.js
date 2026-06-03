const express = require('express');
const c = require('../controllers/certificate.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

// PUBLIC — share a certificate by code (recipient links go to /certificate/CODE).
router.get('/verify/:code', c.verify);

// AUTHED — recipient's own certificates.
router.get('/mine', protect, c.listMine);

// ORG ADMIN — revoke (audit / cleanup).
router.post('/:id/revoke', protect, authorize.any('event:publish', 'event:edit_any', 'platform:manage_institutions'), c.revoke);

module.exports = router;
