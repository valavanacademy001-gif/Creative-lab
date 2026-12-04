# Creative Lab™ by Valavan Academy

**Tagline:** *Train Your Brain. Unlock Your Creativity.*  
**Philosophy:** *Don't teach students to use creative tools before teaching them how to think creatively.*

Creative Lab™ is a responsive, PWA-enabled gamified creative learning platform designed for Valavan Academy's offline classroom and online creative mastery students.

---

## Core Experiences

1. **Student Application (`/student`)**
   - Bento UI home dashboard (`#F5F5F5` canvas, sticky `#111113` floating pill navigation rail, `#E7FA8C` Lime / `#F3834E` Coral / `#FCE4D4` Peach accents, and dark/light theme support) with Levels 1–6, verified XP, streaks, daily mission, achievements, and weekly rank preview.
   - **13 Interactive Creative & Designer-Craft Games**:
     - *Core Thinking Games (8):* Shape Master, Word Connect, Visual Detective, Colour Quest, Font Personality, Design Doctor, Story Builder, and Pattern Breaker.
     - *Designer-Craft Games (4):* Kern Master, Foney Font, Can't Unsee UI, and Optical Center & Hex Eye.
     - *Vector & Masking Studio (`pen-master`):* **Pen Tool Master** — real-time Photoshop-style SVG Bézier & image cut-out trainer featuring **60 progressive stages** (20 Beginner fundamentals, 20 Intermediate object & portrait-bust cut-outs, 20 Advanced multi-curve & full-body person cut-outs), `Shift`/`Alt`/`Ctrl` interactive mechanics, 1.5x Auto-Guide Demo walkthroughs, circular telemetry gauges, and fullscreen mode.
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
