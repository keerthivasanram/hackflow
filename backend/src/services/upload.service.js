// Upload service — local-disk implementation with an S3-shaped interface so
// swapping to S3/Cloudinary later means changing this one file only.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_ROOT || './uploads');
const MAX_FILE_SIZE_MB = Number(process.env.MAX_FILE_SIZE_MB || 25);
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

// Whitelist of mimetypes participants can actually upload to a submission.
// Anything else is a 400 — be conservative; loosen if real-world friction shows up.
const ALLOWED_MIME = new Set([
  // Documents
  'application/pdf',
  'application/zip', 'application/x-zip-compressed',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain', 'text/markdown',
  // Images
  'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml',
  // Video (preview/demo clips)
  'video/mp4', 'video/webm',
]);

// Sub-bucket per scope keeps the disk easy to audit + GC.
//   scope = 'submission' | 'profile' | 'event-banner' | 'certificate-logo'
function bucketDir(scope) {
  const dir = path.join(UPLOAD_ROOT, scope || 'misc');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const storage = multer.diskStorage({
  destination(req, _file, cb) {
    cb(null, bucketDir(req.params.scope || req.body.scope || 'misc'));
  },
  filename(_req, file, cb) {
    // Hash + short random suffix preserves extension but kills collisions + path traversal.
    const ext = path.extname(file.originalname).slice(0, 16).toLowerCase();
    const id = crypto.randomBytes(8).toString('hex');
    cb(null, `${Date.now()}-${id}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME.has(file.mimetype)) {
    return cb(Object.assign(new Error(`Mimetype not allowed: ${file.mimetype}`), { status: 400 }));
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
});

// Convert an absolute disk path → a URL clients can fetch.
function urlForFile(scope, filename) {
  return `/uploads/${scope}/${filename}`;
}

// Map a multer file → the FileRef shape we store in Mongo.
function toFileRef(file, scope) {
  return {
    id: crypto.randomBytes(6).toString('hex'),
    name: file.originalname,
    storedName: file.filename,
    scope,
    size: file.size,
    mimeType: file.mimetype,
    url: urlForFile(scope, file.filename),
    uploadedAt: new Date(),
  };
}

// Delete a previously-stored file. Safe — silently ignores missing.
async function deleteFile(scope, storedName) {
  if (!storedName) return;
  const fullPath = path.join(bucketDir(scope), storedName);
  try {
    await fs.promises.unlink(fullPath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

module.exports = {
  upload,
  toFileRef,
  deleteFile,
  urlForFile,
  UPLOAD_ROOT,
  MAX_FILE_SIZE_MB,
  ALLOWED_MIME,
};
