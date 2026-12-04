# API Documentation — Creative Lab™

All `/api/*` endpoints run server-side, validate inputs using `zod`, authenticate via Supabase SSR session cookies, and enforce role checks against `public.profiles`.

---

## Authentication
- `POST /api/auth/logout` — Signs out the current Supabase session and redirects to `/auth/login`.
- `GET /auth/callback` — Exchanges Supabase auth/recovery codes for sessions.

## Game Engine
- `POST /api/games/sessions` — Starts a `game_sessions` record for the authenticated student (`gameSlug`, `gameId`, `difficulty`).
- `POST /api/games/submit` — Verifies session ownership, scores the attempt server-side via `scoreGameAttemptServerSide()`, enforces anti-duplicate session & daily XP anti-farm limits, records `skill_assessments`, and calls `award_xp` RPC.

## Missions & Uploads
- `POST /api/uploads` — Authenticated upload to private `creative-submissions` Supabase Storage bucket (25 MB limit, strict MIME allowlist).
- `POST /api/missions/submit` — Submits or resubmits `mission_submissions` with anti-duplicate check.
- `POST /api/submissions/review` — *(Trainer/Admin)* Validates 100-mark rubric scores, saves `submission_reviews`, updates submission status, awards XP via `award_xp` RPC, and updates `student_skill_scores`.

## Offline Classroom QR
- `POST /api/qr/generate` — *(Trainer/Admin)* Creates time-limited `qr_activity_sessions` row with HMAC-SHA256 signed token and returns QR data URL.
- `POST /api/qr/join` — *(Student)* Validates HMAC token signature or session code, checks expiry, verifies batch membership, prevents duplicate check-in, and records classroom submission.

## Administration
- `POST /api/admin/users` — *(Admin)* Provisions student/trainer accounts via `auth.admin.createUser` and initializes `profiles`, `student_levels`, and `student_streaks`.
- `PATCH /api/admin/users` — *(Admin)* Updates user `status` (`active`/`suspended`/`archived`), mode, or batch.
- `POST /api/admin/batches` — *(Admin)* Creates batches and optional primary trainer assignment.
- `POST /api/admin/games` / `PATCH /api/admin/games` — *(Admin)* Registers new DB-driven games or toggles enablement/XP.
- `POST /api/admin/challenges` / `PATCH /api/admin/challenges` — *(Admin/Trainer)* Creates no-code activities & missions and toggles publish state.
- `POST /api/admin/xp` — *(Admin)* Records manual `admin_adjustment` XP transactions with audit logging.
- `POST /api/admin/settings` — *(Admin)* Updates `app_settings` keys with audit logging.

## AI Features (Server-Side Key Required)
- `POST /api/ai/buddy` — Rate-limited (15/hr) guiding hint assistant for students. Never reveals answers.
- `POST /api/ai/generate-challenge` / `PATCH /api/ai/generate-challenge` — *(Admin)* Generates challenge drafts in `ai_generated_challenges` and publishes approved drafts to `missions`.
