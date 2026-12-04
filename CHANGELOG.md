# Changelog — Creative Lab™ by Valavan Academy

## [1.0.0] — 2026-12-03
### Added
- **Project Foundation (Phase 0):** Next.js 15 App Router, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React, PWA manifest & service worker (`/offline` fallback), and reusable design system tokens.
- **PostgreSQL & RLS Schema:** Complete 34+ table relational schema, RLS policies, private `creative-submissions` storage bucket, and server-side PL/pgSQL functions (`award_xp`, `calculate_level_from_xp`, `update_student_streak`, `unlock_eligible_achievements`, `get_leaderboard`, `get_most_improved_leaderboard`).
- **Auth & RBAC (Phase 1):** `/auth/login`, `/auth/reset-password`, `/auth/update-password`, `/auth/callback`, `/api/auth/logout`, and Next.js middleware + server role guards.
- **Student Experience (Phase 2):** Home dashboard, Explore Games, Daily & Weekly Missions with file uploads, Classroom QR scanner/join, Leaderboards (Weekly, Monthly, All-Time, Most Improved), 6-Axis Creativity Analytics + *My Creative Universe* portfolio, Achievements & 6 Quest Worlds, and XP ledger profile.
- **Trainer & Admin Dashboards (Phase 3, 5, 6, 7, 8):** 100-mark rubric submission reviewer, HMAC-signed QR generator, user & batch provisioning, game manager, no-code Challenge Builder, manual XP adjustments, audit logs, and platform settings.
- **Creative Game Engine (Phase 4):** Extensible registry, lifecycle shell, server-side deterministic scoring, anti-replay XP farming protection, and all 8 initial interactive games (`Shape Master`, `Word Connect`, `Visual Detective`, `Colour Quest`, `Font Personality`, `Design Doctor`, `Story Builder`, `Pattern Breaker`).
- **AI Foundations (Phase 9):** Rate-limited AI Creative Buddy (`/api/ai/buddy`) and AI Challenge Generator with mandatory Admin approval (`/api/ai/generate-challenge`).
- **QA & Documentation (Phase 10):** Vitest test suite (15 passing tests), TypeScript typecheck, production build verification, and complete repository documentation.
