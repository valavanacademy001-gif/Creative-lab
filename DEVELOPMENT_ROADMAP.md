# Development Roadmap — Creative Lab™

## Version 1 — MVP (Implemented Across Two Separate Web Apps)
- [x] **Phase 0:** Next.js 15 + TypeScript + Tailwind CSS v4 + Framer Motion + Lucide + PWA setup & design system
- [x] **Phase 1:** Supabase SSR Authentication, password recovery, academy-controlled provisioning, RBAC middleware & guards
- [x] **Phase 2:** **Student Application (`student-application/`, `localhost:3000`)** — Bento Home Dashboard (XP, Levels 1–6, streaks, daily mission, leaderboards, achievements, creativity analytics & portfolio)
- [x] **Phase 3:** **Admin Website (`admin/`, `localhost:3001`)** — Super Admin ecosystem console (students, batches, rubric evaluations, QR sessions, game manager, XP ledger, AI drafts, analytics & settings)
- [x] **Zoho TrainerCentral LMS Integration:** Direct `/lms/launch` button handoff from Zoho TrainerCentral LMS into the Student Application Website
- [x] **Phase 4:** Extensible Game Engine + **13 interactive games** (including **30-stage Kern Master** studio with locked post-`Done` evaluation + **60-stage Pen Tool Master** studio + DB-driven custom game renderer)
- [x] **UI Overhaul:** Bento `#F5F5F5` card system, sticky `#111113` floating pill sidebar, dark/light `ThemeToggle`, and fanned Home-palette `<GamesAccordionStack />` deck with mouse-wheel card navigation
- [x] **Phase 5–8:** Dynamic Missions, No-Code Challenge Builder, Append-Only XP Ledger, Classroom QR Check-In, and 6-Axis Creativity Portfolio

## Version 2 — Expansion Foundations & Open GitHub Issues
- [x] **Phase 9:** AI Creative Buddy (`/api/ai/buddy`) and AI Challenge Generator + Admin Approval Queue (`/api/ai/generate-challenge`)
- [x] **Creative Quest Map & Arena:** 6 Worlds seeded in `learning_resources` and competition lifecycle tables implemented
- [ ] **Open Issue #6:** Connect live Supabase project keys & apply migrations `0001`–`0004`
- [ ] **Open Issue #7:** Upgrade Intermediate & Advanced Pen Tool stages with licensed studio vector assets
- [ ] **Open Issue #8:** Add Admin batch XP analytics & CSV submission export
- [ ] **Open Issue #9:** Add Playwright E2E browser tests across both `student-application` & `admin` websites
