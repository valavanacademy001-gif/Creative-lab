# Project Architecture — Creative Lab™

## 1. System Overview

Creative Lab™ uses a unified Next.js 15 App Router full-stack architecture backed by Supabase (PostgreSQL, Auth, Storage, and Row Level Security).

```
Browser / PWA (Mobile-First)
  ├── /student/*     -> Playful gaming UI (Student Role)
  ├── /trainer/*     -> Productivity evaluation & QR UI (Trainer Role)
  ├── /admin/*       -> Restrained ecosystem control UI (Admin Role)
  ├── /auth/*        -> Supabase SSR authentication & password recovery
  └── /api/*         -> Server-side validated Route Handlers (never trusts client XP/scores)
         │
         ▼
Supabase PostgreSQL + Auth + Storage
  ├── Row Level Security (RLS) on all 35 tables
  ├── Security-Definer RPCs (award_xp, calculate_level_from_xp, get_leaderboard)
  └── Private Storage Bucket (creative-submissions, 25 MB limit)
```

## 2. Folder Structure

- `src/app/` — App Router pages, layouts, and API route handlers
- `src/components/ui/` — Shared design system tokens (`Button`, `Card`, `Badge`, `ProgressBar`, `Modal`, `EmptyState`, `AlertBanner`, `SetupBanner`)
- `src/components/layout/` — `AppShell` (role-tailored navigation + student mobile bottom bar) and `ThemeToggle`
- `src/components/games/` — Reusable `GameEngineShell` and all 8 interactive games + `DynamicActivityRenderer`
- `src/components/student/` — Student mission submission & QR scanner client components
- `src/components/trainer/` — Trainer rubric evaluator & QR session generator
- `src/components/admin/` — Admin user, batch, game, XP, AI generator, and settings managers
- `src/lib/` — Supabase SSR/admin clients, RBAC guards, gamification math, QR HMAC signing, game scoring
- `supabase/migrations/` — Idempotent SQL schema, RLS, RPCs, and initial seed data
- `tests/` — Vitest unit and domain integration test suite
- `public/` — PWA `manifest.webmanifest`, `sw.js`, and app icon

## 3. Key Architectural Decisions

1. **Append-Only XP Ledger:** XP is never mutated directly by clients. Every award goes through `public.award_xp(...)` with an `idempotency_key` to prevent duplicate payouts.
2. **Anti-Replay Abuse Protection:** Replaying the same game on the same UTC day records practice attempts and skill assessments, while capping leaderboard XP claims per game per day.
3. **Academy-Controlled Access:** Public registration is disabled by default (`NEXT_PUBLIC_ENABLE_PUBLIC_SIGNUP=false`) and enforced via Admin provisioning (`/api/admin/users`), while remaining toggle-ready for Version 3.
4. **Honest Configuration Boundaries:** Missing Supabase or LLM credentials surface explicit diagnostics rather than simulating fake database records.
