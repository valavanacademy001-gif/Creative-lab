# Creative Lab™ by Valavan Academy — Project Analysis

**Prepared for:** Valavan Academy  
**Tagline:** *Train Your Brain. Unlock Your Creativity.*

---

## 1. Repository & Service Summary

- **Workspace Root:** `c:\Users\sundh\Downloads\Design Gaming app`
- **Two Dedicated Applications:**
  1. `student-application/` — **Student Application Website** (`http://localhost:3000`)
  2. `admin/` — **Admin Website** (`http://localhost:3001`)
- **Available Local Tooling:** Node.js, npm workspaces (`npm.cmd`), TypeScript, Vitest, Git.
- **External LMS Integration:** **Zoho TrainerCentral LMS** already manages Academy instructor logins, student rosters, and core LMS profiles. A single **Launch Creative Labs** button inside Zoho TrainerCentral opens the Student Application (`http://localhost:3000/lms/launch`) directly with learner context.

---

## 2. Core Product & Architectural Requirements

1. **Two Distinct Web Experiences Connected to Zoho TrainerCentral LMS:**
   - **Student Application Website (`student-application/`, `localhost:3000`):** Playful, gaming-inspired Bento UI playground supporting online & classroom QR students with seamless entry from Zoho TrainerCentral LMS.
   - **Admin Website (`admin/`, `localhost:3001`):** High-control studio management console for student cohorts, batch management, no-code Challenge Builder, Game Management, 100-mark rubric evaluations, QR session generation, XP/Achievement configuration, AI Challenge Generator approval workflow, Zoho LMS launch link configuration, and platform settings.

2. **Extensible Game Engine (13 Craft & Creative Thinking Games):**
   - Central `GameRegistry` + reusable `GameEngineShell` handling difficulty levels, timer, lifecycle, verification, server-side score/XP validation, and proper Back navigation across all 13 games (`Shape Master`, `Word Connect`, `Visual Detective`, `Colour Quest`, `Font Personality`, `Design Doctor`, `Story Builder`, `Pattern Breaker`, `Kern Master`, `Foney Font`, `Can't Unsee UI`, `Optical Center & Hex Eye`, `Pen Tool Master`) plus database-driven `DynamicActivityRenderer`.

3. **Server-Side Integrity & Security:**
   - Append-only `xp_transactions` ledger calculated server-side via PostgreSQL RPCs and verified API routes.
   - Anti-duplicate submission guards, HMAC-signed classroom QR activity sessions, Row Level Security (RLS), and strict separation between Student and Admin portals.

---

## 3. Technology Stack Selection

| Layer | Choice | Rationale |
|---|---|---|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript | Two isolated full-stack apps (`student-application` & `admin`) in one repo |
| Styling & Motion | Tailwind CSS v4 + Framer Motion + Lucide React | Consistent Bento design tokens, fanned card-deck transitions, accessible contrast |
| Database & Auth | Supabase (PostgreSQL, Auth, Storage, RLS) | Unified persistence + RLS + SQL RPCs |
| LMS Bridge | Zoho TrainerCentral LMS Launch Handoff (`/lms/launch`) | Zero-friction transition from Zoho TrainerCentral LMS button click |
| Testing | Vitest + TypeScript + ESLint | Deterministic domain & engine verification |
