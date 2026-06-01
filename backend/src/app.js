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

// ─────────────────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'HackFlow API is running!',
        environment: config.nodeEnv,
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
app.post('/api/hints/:hintId/reveal', require('./middleware/auth').protect, require('./controllers/challenge.controller').revealHint);

// Upload signed URL (stub: returns a local path key)
app.post('/api/upload/signed-url', require('./middleware/auth').protect, require('./controllers/submission.controller').signedUrl);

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
