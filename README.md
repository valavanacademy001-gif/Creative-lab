# Creative Lab™ by Valavan Academy

**Tagline:** *Train Your Brain. Unlock Your Creativity.*  
**Philosophy:** *Don't teach students to use creative tools before teaching them how to think creatively.*

Creative Lab™ is organized into **two standalone Next.js 15 websites** integrated seamlessly with **Zoho TrainerCentral LMS**:

1. **Student Application Website (`student-application/`)** — [`http://localhost:3000`](http://localhost:3000)
2. **Admin Website (`admin/`)** — [`http://localhost:3001`](http://localhost:3001)

---

## Core Websites & Zoho TrainerCentral LMS Integration

### 1. Student Application Website (`student-application/` · `http://localhost:3000`)
- **Zoho TrainerCentral LMS One-Click Launch (`/lms/launch`):** Students log in via Valavan Academy's **Zoho TrainerCentral LMS** where their profiles & batches reside. Clicking the **Launch Creative Labs** button inside Zoho TrainerCentral opens this Student Application directly (`http://localhost:3000/lms/launch?name=...&email=...&returnUrl=...`) with student profile context & one-click return back to Zoho TrainerCentral LMS.
- **Bento UI Home Dashboard (`/student`):** `#F5F5F5` canvas, sticky `#111113` floating pill navigation rail, `#E7FA8C` Lime / `#F3834E` Coral / `#FCE4D4` Peach highlights, Levels 1–6 progression, verified XP, streaks, daily mission, achievements, and weekly rank preview.
- **13 Interactive Creative & Designer-Craft Games (`/student/games`):**
  - *Fanned Card Deck Showcase:* Scroll with mouse wheel to browse cards smoothly without vertical page scroll.
  - *Core Thinking Games (8):* Shape Master, Word Connect, Visual Detective, Colour Quest, Font Personality, Design Doctor, Story Builder, and Pattern Breaker.
  - *Designer-Craft Games (4):* Kern Master (30 multi-level wordmarks across Beginner / Intermediate / Advanced with drag-to-kern & `Done -> Score` reveal), Foney Font, Can't Unsee UI, and Optical Center & Hex Eye.
  - *Vector Studio (`pen-master`):* **Pen Tool Master** — 60 progressive vector & portrait/object outline stages across Beginner, Intermediate, and Advanced with `Shift`/`Alt`/`Ctrl` Photoshop cursors and 1.5x Auto-Guide Demo walkthroughs.
- **Daily & Weekly Missions (`/student/missions`), Classroom QR (`/student/qr`), Leaderboards (`/student/leaderboard`), Creativity Analytics & Portfolio (`/student/creativity`).**

### 2. Admin Website (`admin/` · `http://localhost:3001`)
- **Ecosystem Control Console (`/admin`):** Manage student cohorts, batches, game catalog, no-code Challenge Builder, 100-mark rubric submission reviews (`/admin/reviews`), classroom QR session generator (`/admin/qr`), append-only XP ledger (`/admin/xp`), AI Challenge Generator approval queue (`/admin/ai-generator`), analytics (`/admin/analytics`), and Zoho TrainerCentral LMS launch link configuration (`/admin/settings`).

---

## Quick Start (Both Localhost Websites)

1. Install dependencies from the workspace root:
   ```bash
   npm install
   ```
2. Start the **Student Application Website** (`http://localhost:3000`):
   ```bash
   npm run dev:student
   # or: cd student-application && npm run dev
   ```
3. Start the **Admin Website** (`http://localhost:3001`) in a second terminal:
   ```bash
   npm run dev:admin
   # or: cd admin && npm run dev
   ```
4. Run typecheck, lint, and tests across both apps:
   ```bash
   npm run typecheck
   npm run lint
   npm test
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
