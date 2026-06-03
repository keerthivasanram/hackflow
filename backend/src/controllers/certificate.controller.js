const cert = require('../services/certificate.service');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// GET /hackathons/:id/certificate-template
const getTemplate = asyncHandler(async (req, res) => {
  const t = await cert.getTemplate(req.params.id);
  return sendSuccess(res, t);
});

// PUT /hackathons/:id/certificate-template
const upsertTemplate = asyncHandler(async (req, res) => {
  const t = await cert.upsertTemplate(req.params.id, req.body || {});
  return sendSuccess(res, t);
});

// GET /hackathons/:id/certificates/preview
const previewEligible = asyncHandler(async (req, res) => {
  const list = await cert.previewEligible(req.params.id);
  return sendSuccess(res, list);
});

// POST /hackathons/:id/certificates/issue   { dryRun? }
const issue = asyncHandler(async (req, res) => {
  try {
    const result = await cert.issueAll(req.params.id, {
      issuedById: req.user?.id,
      dryRun: !!req.body?.dryRun,
    });
    return sendSuccess(res, result);
  } catch (err) {
    if (err.status) throw new ApiError(err.message, err.status);
    throw err;
  }
});

// GET /hackathons/:id/certificates
const listForEvent = asyncHandler(async (req, res) => {
  return sendSuccess(res, await cert.listForEvent(req.params.id));
});

// GET /certificates/mine
const listMine = asyncHandler(async (req, res) => {
  return sendSuccess(res, await cert.listForUser(req.user.id));
});

// GET /certificates/verify/:code — PUBLIC
const verify = asyncHandler(async (req, res) => {
  const data = await cert.verifyByCode(req.params.code);
  if (!data) throw new ApiError('Certificate not found or has been revoked.', 404);
  return sendSuccess(res, data);
});

// POST /certificates/:id/revoke
const revoke = asyncHandler(async (req, res) => {
  await cert.revoke(req.params.id, req.body?.reason);
  return sendSuccess(res, { ok: true });
});

module.exports = { getTemplate, upsertTemplate, previewEligible, issue, listForEvent, listMine, verify, revoke };
