# Project Architecture — Creative Lab™

## 1. Two-Website Architecture + Zoho TrainerCentral LMS Integration

Creative Lab™ separates the **Student Application** and **Admin Website** into two standalone Next.js 15 App Router projects backed by shared Supabase PostgreSQL + Auth + Storage and linked from **Zoho TrainerCentral LMS**.

```
Zoho TrainerCentral LMS (Existing Student/Instructor Portal & Profiles)
  └── [Launch Creative Labs] Button ──▶ Opens Student Website (/lms/launch)

Workspace Root (npm workspaces)
  ├── student-application/  (Next.js 15 on http://localhost:3000)
  │     ├── /                   -> Student Creative Lab™ gateway & quick launch
  │     ├── /lms/launch         -> Zoho TrainerCentral LMS SSO/handoff route -> /student
  │     ├── /student/*          -> Bento dashboard, 13 games, missions, QR, portfolio
  │     ├── /auth/*             -> Student login & password recovery
  │     └── /api/*              -> Games, missions, uploads, QR check-in, LMS launch
  │
  ├── admin/                (Next.js 15 on http://localhost:3001)
  │     ├── / & /admin/*        -> Admin studio console (reviews, QR, batches, XP, settings)
  │     ├── /auth/*             -> Admin authentication
  │     └── /api/*              -> Admin management, rubric reviews, QR gen, AI challenge gen
  │
  └── supabase/migrations/  (Shared PostgreSQL Schema, RLS Policies & Gamification RPCs)
```

## 2. Folder Breakdown

- `student-application/` — Complete Student UI, `GameEngineShell`, 13 interactive games (`KernMasterGame`, `PenToolGame`, etc.), Zoho TrainerCentral LMS handoff (`/lms/launch`, `/api/lms/launch`), Vitest test suite, and PWA assets.
- `admin/` — Complete Admin Studio Console (`students`, `batches`, `games`, `challenges`, `reviews`, `qr`, `xp`, `ai-generator`, `analytics`, `settings`), LMS embed snippet tools, and admin API handlers.
- `supabase/migrations/` — Idempotent PostgreSQL schema, Row Level Security, and RPC functions.

## 3. Key Architectural Decisions

1. **Zero Duplicate LMS Login Friction:** Zoho TrainerCentral holds instructor/trainer logins and core LMS student profiles. Clicking the **Launch Creative Labs** button inside Zoho TrainerCentral lands students directly inside the Creative Lab™ Student Website (`http://localhost:3000`).
2. **Append-Only XP Ledger:** XP awards execute server-side via `public.award_xp(...)` with `idempotency_key` enforcement.
3. **Anti-Replay Abuse Protection:** Practice replays record attempts while capping daily leaderboard XP payouts per game per day.
4. **Honest Configuration Boundaries:** Missing Supabase or LLM credentials surface explicit diagnostics rather than simulating fake database records.
