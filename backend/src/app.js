require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const config = require('./config/env');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

// ─────────────────────────────────────────────────
// CORE MIDDLEWARE
// ─────────────────────────────────────────────────
app.use(helmet());

// Dynamic CORS — allows localhost dev + any ngrok tunnel URL.
// CLIENT_URL in .env is auto-updated by start-ngrok.ps1.
const ALLOWED_ORIGINS = [
    config.clientUrl,           // e.g. https://xxxx.ngrok-free.dev (updated by script)
    'http://localhost:3000',     // always allow local dev
    'http://127.0.0.1:3000',
];
const NGROK_PATTERN = /^https:\/\/[a-zA-Z0-9-]+\.(ngrok-free\.app|ngrok-free\.dev|ngrok\.io|ngrok\.app)$/;

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (curl, Postman, mobile apps)
        if (!origin) return callback(null, true);
        // Allow any ngrok URL (changes every restart)
        if (NGROK_PATTERN.test(origin)) return callback(null, true);
        // Allow explicitly listed origins
        if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
        callback(new Error(`CORS: origin '${origin}' not allowed`));
    },
    credentials: true,
}));
app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files from /uploads (static disk storage; swap to S3 later).
const path = require('path');
const { UPLOAD_ROOT } = require('./services/upload.service');
app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '1d', index: false }));

// ─────────────────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
    const mongoose = require('mongoose');
    const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const dbState = dbStates[mongoose.connection.readyState] || 'unknown';
    res.status(dbState === 'connected' ? 200 : 503).json({
        status: dbState === 'connected' ? 'success' : 'degraded',
        message: 'HackFlow API is running!',
        environment: config.nodeEnv,
        db: dbState,
        uptimeSec: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
    });
});

// ─────────────────────────────────────────────────
// API ROUTES  (will be added phase by phase)
// ─────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth.routes'));
app.use('/api/admin',         require('./routes/admin.routes'));
app.use('/api/hackathons',    require('./routes/hackathon.routes'));
app.use('/api/institutions',  require('./routes/institution.routes'));
app.use('/api/registrations', require('./routes/registration.routes'));
app.use('/api/teams',         require('./routes/team.routes'));
app.use('/api/submissions',   require('./routes/submission.routes'));
app.use('/api/judge',         require('./routes/judge.routes'));
app.use('/api/leaderboard',   require('./routes/leaderboard.routes'));

app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/activity',      require('./routes/activity.routes'));
app.use('/api/organizations', require('./routes/organization.routes'));
app.use('/api/memberships',   require('./routes/membership.routes'));
app.use('/api/users',         require('./routes/user.routes'));
app.use('/api/roles',         require('./routes/role.routes'));
app.use('/api/invitations',   require('./routes/invitation.routes'));
app.use('/api/event-invites', require('./routes/event-invite.routes'));
app.use('/api/events',        require('./routes/event.routes'));
app.use('/api/organization-requests', require('./routes/org-request.routes'));
app.use('/api/platform',      require('./routes/platform.routes'));
app.use('/api/challenges',    require('./routes/challenge.routes'));
app.use('/api/question-bank', require('./routes/question-bank.routes'));
app.use('/api/certificates', require('./routes/certificate.routes'));
app.post('/api/hints/:hintId/reveal', require('./middleware/auth').protect, require('./controllers/challenge.controller').revealHint);

// File uploads — multipart/form-data, local-disk backend.
// Field name in form must be `file`. Path is `/api/upload/:scope`.
const { upload } = require('./services/upload.service');
const uploadController = require('./controllers/upload.controller');
const { protect: protectFiles } = require('./middleware/auth');
app.post('/api/upload/:scope', protectFiles, upload.single('file'), uploadController.uploadOne);
app.post('/api/submissions/:id/files', protectFiles, uploadController.attachToSubmission);
app.delete('/api/submissions/:id/files/:fileId', protectFiles, uploadController.detachFromSubmission);

// Legacy signed-url stub — kept for backward compat if any client still calls it.
app.post('/api/upload/signed-url', protectFiles, require('./controllers/submission.controller').signedUrl);

// ─────────────────────────────────────────────────
// 404 HANDLER
// ─────────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ status: 'error', message: `Route ${req.originalUrl} not found` });
});

// ─────────────────────────────────────────────────
// GLOBAL ERROR HANDLER
// ─────────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
