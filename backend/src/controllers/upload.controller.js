const { Submission } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const lifecycle = require('../services/event-lifecycle.service');
const { toFileRef, deleteFile } = require('../services/upload.service');
const { Hackathon } = require('../models');

// POST /upload/:scope        single-file form-data upload (field name: `file`)
// Multer middleware handles the actual file write; we just record the metadata.
const uploadOne = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError('No file uploaded.', 400);
  const fileRef = toFileRef(req.file, req.params.scope || 'misc');
  return sendSuccess(res, fileRef, 'File uploaded', 201);
});

// POST /submissions/:id/files   attach an uploaded file ref to a submission
// Auth+lifecycle: lockdown gate matches the one on submission edits.
const attachToSubmission = asyncHandler(async (req, res) => {
  const submission = await Submission.findById(req.params.id);
  if (!submission) throw new ApiError('Submission not found', 404);
  if (submission.isLocked) throw new ApiError('Submission is locked and cannot accept new files.', 409);

  if (submission.hackathonId) {
    const event = await Hackathon.findById(submission.hackathonId).lean();
    const eff = event ? lifecycle.effectiveStatus(event) : null;
    if (eff && eff !== 'ACTIVE') {
      throw new ApiError(`Submissions are closed for this event (status: ${eff}).`, 409);
    }
  }

  const ref = req.body?.fileRef;
  if (!ref?.url || !ref?.name) throw new ApiError('Invalid file reference.', 400);

  submission.files = [...(submission.files || []), ref];
  await submission.save();
  return sendSuccess(res, submission.toJSON());
});

// DELETE /submissions/:id/files/:fileId
const detachFromSubmission = asyncHandler(async (req, res) => {
  const submission = await Submission.findById(req.params.id);
  if (!submission) throw new ApiError('Submission not found', 404);
  if (submission.isLocked) throw new ApiError('Submission is locked.', 409);

  const idx = (submission.files || []).findIndex((f) => f.id === req.params.fileId);
  if (idx === -1) throw new ApiError('File not found on this submission.', 404);

  const [removed] = submission.files.splice(idx, 1);
  await submission.save();

  // Best-effort cleanup; if deletion fails, the orphan is harmless on disk.
  deleteFile(removed.scope || 'submission', removed.storedName).catch(() => {});
  return sendSuccess(res, submission.toJSON());
});

module.exports = { uploadOne, attachToSubmission, detachFromSubmission };
