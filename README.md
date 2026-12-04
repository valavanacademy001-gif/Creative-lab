# Creative Lab™ by Valavan Academy

**Tagline:** *Train Your Brain. Unlock Your Creativity.*  
**Philosophy:** *Don't teach students to use creative tools before teaching them how to think creatively.*

Creative Lab™ is a responsive, PWA-enabled gamified creative learning platform designed for Valavan Academy's offline classroom and online creative mastery students.

---

## Core Experiences

1. **Student Application (`/student`)**
   - Gamified home dashboard with level progression (Levels 1–6), verified XP, streaks, today's mission, recommended games, achievements, and weekly rank preview.
   - **8 Interactive Thinking Games**: Shape Master, Word Connect, Visual Detective, Colour Quest, Font Personality, Design Doctor, Story Builder, and Pattern Breaker — powered by an extensible Game Engine.
   - **Daily & Weekly Missions**: Real-world creative challenges with file/photo/video uploads and trainer feedback.
   - **Classroom QR Integration (`/student/qr`)**: Camera QR scanning + manual session code check-in for offline classroom activities.
   - **Verified Leaderboards (`/student/leaderboard`)**: Weekly, Monthly, All-Time, and Most Improved rankings computed from verified XP transactions.
   - **Creativity Analytics & Portfolio (`/student/creativity`)**: 6-axis creativity skill breakdown and private-by-default *My Creative Universe* portfolio.

2. **Trainer Studio (`/trainer`)**
   - Assigned batch & student progress views.
   - **100-Mark Rubric Evaluator (`/trainer/submissions`)**: Approve + award XP, request resubmission, or reject.
   - **Signed Classroom QR Generator (`/trainer/qr`)**: Time-limited, HMAC-signed classroom activity QR codes.
   - Activity & challenge creation, Creative Battle Arena view, and batch reports.

3. **Super Admin Dashboard (`/admin`)**
   - Ecosystem metrics overview, academy-controlled student & trainer provisioning, batch management, game configuration, no-code Challenge Builder, append-only XP ledger management, AI Challenge Generator with approval queue, analytics, audit logs, and platform settings.

---

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure your Supabase and QR signing secrets:
   ```bash
   cp .env.example .env.local
   ```
3. Apply SQL migrations in `supabase/migrations/` (`0001_core_schema.sql` through `0004_seed_initial_data.sql`) to your Supabase PostgreSQL database.
4. Run locally:
   ```bash
   npm run dev
   ```
5. Run automated tests and typechecks:
   ```bash
   npm test
   npm run typecheck
   ```

---

## Repository Documentation

- [PROJECT_ANALYSIS.md](./PROJECT_ANALYSIS.md)
- [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [GAME_ENGINE.md](./GAME_ENGINE.md)
- [ROLE_PERMISSIONS.md](./ROLE_PERMISSIONS.md)
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md)
- [TESTING_REPORT.md](./TESTING_REPORT.md)
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- [CHANGELOG.md](./CHANGELOG.md)
