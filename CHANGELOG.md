# Changelog — Creative Lab™ by Valavan Academy

## [1.1.0] — 2026-12-04
### Added
- **Bento UI Overhaul & Navigation:** Unified all Student, Trainer, and Admin views around the `#F5F5F5` Bento card system with `#E7FA8C` Lime, `#F3834E` Coral, and `#FCE4D4` Peach highlights, fixed dark/light `ThemeToggle`, sticky floating obsidian sidebar rail (`lg:z-30`) with spring `layoutId` pill animation, and compact dark atmospheric `<BentoGameCard />` tiles.
- **4 Designer-Craft Games:** Added `Kern Master` (`kern-master`), `Foney Font` (`foney-font`), `Can't Unsee UI` (`cant-unsee-ui`), and `Optical Center & Hex Eye` (`optical-hex-eye`) with server-side deterministic scoring.
- **Pen Tool Master (`pen-master`):** Built real-time Photoshop-style SVG Bézier & image cut-out trainer (`PenToolGame`, `PenDemoOverlay`, `PenCutoutLayer`, `bezier-levels.ts`):
  - **60 Organized Stages (20 per level):** 20 Beginner geometry & smooth-curve stages, 20 Intermediate product-object & person-bust cut-outs, and 20 Advanced multi-curve vehicle/object & full-body person action cut-outs.
  - **Live Photoshop Toolset:** Custom Pen Nib, Direct Selection (`Ctrl`), Convert Point (`Alt`), and 45° Angle Snap (`Shift`) cursors, smart angle HUD, edge-to-edge un-clamped canvas tracking, fullscreen toggle, in-canvas circular telemetry rings, live transparency checkerboard cut-out reveal, and isolated 60fps 1.5x Auto-Guide Demo (`Replay Guide` & `Clear Object` auto-replay).
- **Project Issues & QA:** Set up tracked GitHub Issues (`#1`–`#5` closed completed milestones, `#6`–`#9` open roadmap tasks) and expanded Vitest test suite to 16 passing assertions across 4 test files (`typecheck` and `eslint` clean).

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
