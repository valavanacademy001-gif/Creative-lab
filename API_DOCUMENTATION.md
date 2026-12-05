# API Documentation — Creative Lab™

All `/api/*` endpoints run server-side inside their respective application (`student-application/` or `admin/`), validate inputs using `zod`, authenticate via Supabase SSR session cookies or signed LMS handoff where applicable, and enforce strict role checks.

---

## Student Application APIs (`student-application/` · `http://localhost:3000`)

### Authentication & Zoho TrainerCentral LMS Handoff
- `GET /lms/launch` — Launches directly from a **Zoho TrainerCentral LMS** button (`?name=...&email=...&course=...&returnUrl=...&target=/student`), stores learner context cookie `cl_lms_learner`, and opens the Student dashboard or target game cleanly.
- `POST /api/lms/launch` — Programmatic/form handoff endpoint from Zoho TrainerCentral LMS.
- `POST /api/auth/logout` — Signs out the current Supabase / LMS session and redirects cleanly.
- `GET /auth/callback` — Exchanges Supabase auth/recovery codes for sessions.

### Game Engine
- `POST /api/games/sessions` — Starts a `game_sessions` record (`gameSlug`, `gameId`, `difficulty`).
- `POST /api/games/submit` — Verifies session ownership, scores attempts server-side via `scoreGameAttemptServerSide()`, enforces anti-duplicate & daily XP caps, records `skill_assessments`, and calls `award_xp` RPC.
- `POST /api/games/preview-score` — Deterministic preview scoring when running without live Supabase credentials.

### Missions, Uploads & Classroom QR Check-In
- `POST /api/uploads` — Authenticated upload to private `creative-submissions` Supabase Storage bucket (25 MB limit).
- `POST /api/missions/submit` — Submits or resubmits `mission_submissions` with anti-duplicate check.
- `POST /api/qr/join` — Validates HMAC token signature or session code, checks expiry, and records classroom check-in.
- `POST /api/ai/buddy` — Rate-limited guiding hint assistant for students.

---

## Admin Website APIs (`admin/` · `http://localhost:3001`)

### Administration, Reviews, QR & AI
- `POST /api/submissions/review` — *(Admin)* Validates 100-mark rubric scores, saves `submission_reviews`, updates submission status, awards XP via `award_xp` RPC, and updates `student_skill_scores`.
- `POST /api/qr/generate` — *(Admin)* Creates time-limited `qr_activity_sessions` row with HMAC-SHA256 signed token and returns QR data URL.
- `POST /api/admin/users` / `PATCH /api/admin/users` — *(Admin)* Provisions student/admin accounts and updates account status (`active`/`suspended`/`archived`), mode, or batch.
- `POST /api/admin/batches` — *(Admin)* Creates cohorts and manages enrollments.
- `POST /api/admin/games` / `PATCH /api/admin/games` — *(Admin)* Registers DB-driven games or toggles enablement/XP.
- `POST /api/admin/challenges` / `PATCH /api/admin/challenges` — *(Admin)* Creates no-code activities & missions and toggles publish state.
- `POST /api/admin/xp` — *(Admin)* Records manual `admin_adjustment` XP transactions with audit logging.
- `POST /api/admin/settings` — *(Admin)* Updates `app_settings` keys (including Zoho TrainerCentral LMS launch configuration) with audit logging.
- `POST /api/ai/generate-challenge` / `PATCH /api/ai/generate-challenge` — *(Admin)* Generates challenge drafts and publishes approved drafts to `missions`.
