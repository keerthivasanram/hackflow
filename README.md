# HackFlow

A platform for running hackathons, from event approval and team registration to judging, leaderboards and certificates.

## The problem

Organisers need one place for registration, teams, submissions, judging and results, and entries must not change once judging starts.

## Features

- Lets organisations create events, which reviewers approve before they are published.
- Handles registration, teams, invitations and project submissions with drafts.
- Runs capture-the-flag challenges with hints and a question bank.
- Lets judges score five criteria: innovation, technical complexity, UI/UX, scalability and presentation.
- Publishes leaderboards and issues certificates that have their own verification page.
- Gives platform staff approval, moderation, audit and analytics pages.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS, Radix UI |
| Forms and state | React Hook Form, Zod, Zustand |
| Backend | Node.js, Express 5, Helmet, Multer, Nodemailer |
| Database | MongoDB with Mongoose |
| Login | JWT with bcrypt-hashed passwords |

## How it works

An event moves through published, upcoming, active, judging, completed and archived. The stage is calculated from the event dates. A background job saves it regularly, and submission requests calculate it again. A late edit is therefore refused even if the participant's page is still open.

## Design decisions

- **Permissions are separate from roles.** There are 12 system roles, and each is a set of permissions such as `event:publish` or `judge:evaluate`.
- **Challenge flags are never stored as plain text.** They are hashed with a secret value and compared in constant time.

## Run locally

You need Node.js and MongoDB.

**Backend**

```sh
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

For local work, set `NODE_ENV=development` and `CLIENT_URL=http://localhost:3000` in `.env`, and use your own values for `JWT_SECRET` and `FLAG_PEPPER`. **`npm run seed` deletes existing records** and loads sample data, so use it only on a test database. It prints sample logins when it finishes. `npm run seed:bank` adds the challenge question bank.

**Frontend**, in a second terminal

```sh
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. Requests to `/backend/*` are forwarded to the API on port 5000.

## Settings

| Setting | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Login tokens |
| `FLAG_PEPPER` | Secret used to hash challenge flags. Do not change it later |
| `CLIENT_URL` | Frontend address |
| `UPLOAD_ROOT`, `MAX_FILE_SIZE_MB` | File uploads |
| `SMTP_*`, `EMAIL_FROM` | Password reset and invitation emails |

Never commit real keys or passwords.

## Folder structure

| Path | Contents |
|---|---|
| `backend/src/routes/` | API routes |
| `backend/src/controllers/` | Request handling |
| `backend/src/services/` | Event stages, flags, certificates and analytics |
| `backend/src/rbac/` | Roles and permissions |
| `backend/src/models/` | MongoDB models |
| `frontend/src/app/` | Next.js pages |

## Data model

Main collections: `User`, `Organization`, `Hackathon`, `Registration`, `Team`, `Submission`, `Judge`, `Score`, `Challenge`, `Solve`, `IssuedCertificate`, `ActivityEntry`.

## Main API routes

| Route | Purpose |
|---|---|
| `/api/auth` | Login and registration |
| `/api/hackathons` | Events |
| `/api/registrations, /api/teams` | Participants and teams |
| `/api/submissions` | Project submissions |
| `/api/judge` | Judging and scores |
| `/api/leaderboard` | Results |
| `/api/challenges, /api/question-bank` | Challenges |
| `/api/certificates` | Certificates |
| `/api/platform` | Platform administration |

## Current limits

There are no automated tests yet. A Prisma/PostgreSQL schema from an earlier design remains in the repository but the application does not use it.

## More information

- [PROJECT_REPORT.md](PROJECT_REPORT.md)
