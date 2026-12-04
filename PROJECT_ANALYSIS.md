# Creative Lab™ by Valavan Academy — Project Analysis

**Date:** 2026-12-03  
**Prepared for:** Valavan Academy  
**Tagline:** *Train Your Brain. Unlock Your Creativity.*

---

## 1. Repository Inspection Summary

- **Workspace Path:** `c:\Users\sundh\Downloads\Design Gaming app`
- **Initial State:** Empty greenfield repository (no pre-existing source code, `package.json`, `.env`, or Supabase files).
- **Available Local Tooling:**
  - Node.js `v24.19.0`
  - npm `11.17.0` (invoked via `npm.cmd` on Windows PowerShell)
  - Git `2.47.1`
- **External Service Status:**
  - No pre-configured Supabase project credentials, PostgreSQL instance, Docker daemon, or LLM API keys exist in the environment.
  - All external service integrations (Supabase Auth, PostgreSQL, Storage, RLS, and optional LLM APIs) are architected with strict server-side boundaries and `.env.example` documentation so real credentials can be dropped in without code rewrites.

---

## 2. Core Product & Architectural Requirements

1. **Three Distinct Role Experiences on One Unified Ecosystem:**
   - **Student Application (`/student`)**: Playful, gaming-inspired, mobile-first creative playground supporting both offline classroom students (QR check-ins, physical activity photo/video uploads) and online students.
   - **Trainer Dashboard (`/trainer`)**: Practical, productivity-oriented workspace for batch management, QR session generation, rubric-based submission evaluation (100-mark rubric across 6 criteria), and student analytics.
   - **Super Admin Dashboard (`/admin`)**: Restrained, high-control management interface for academy-controlled user onboarding, batch/trainer assignment, no-code Challenge Builder, Game Management, XP/Achievement configuration, AI Challenge Generator approval workflow, and platform settings.

2. **Extensible Game Engine (Not Hardcoded Pages):**
   - Central `GameRegistry` + reusable `GameEngineShell` handling instructions, difficulty levels, timer, lifecycle (`Not Started -> In Progress -> Submitted -> Evaluated -> Completed`), submission, server-side score/XP validation, and replay.
   - 8 initial interactive games (`Shape Master`, `Word Connect`, `Visual Detective`, `Colour Quest`, `Font Personality`, `Design Doctor`, `Story Builder`, `Pattern Breaker`) plus a dynamic DB-driven Activity Template renderer so new games/activities can be created from `/admin` without modifying source code.

3. **Server-Side Integrity & Security:**
   - Append-only `xp_transactions` ledger; XP and levels (1–6: *Observer*, *Thinker*, *Explorer*, *Creator*, *Innovator*, *Creative Master*) calculated strictly server-side via PostgreSQL functions and validated API routes.
   - Anti-duplicate submission protection via unique constraints and idempotency checks.
   - Time-limited, token-signed QR activity sessions (`qr_activity_sessions`).
   - Row Level Security (RLS) on all tables + server-side role verification on every protected route and API handler.
   - Strict privacy: student personal data is never leaked on public leaderboards; *My Creative Universe* portfolio items are private by default unless explicitly shared.

4. **MVP Scope vs. Expansion Architecture:**
   - **MVP (Version 1)** is implemented in full end-to-end detail with real Supabase queries, API routes, migrations, and RLS.
   - **Version 2** foundations (AI Creative Buddy, AI Challenge Generator with Admin approval, Creative Quest Map 6 worlds, Creative Battle Arena lifecycle, Personal Creative Portfolio) are structurally integrated into the database schema and guarded server endpoints (returning graceful configuration prompts if an LLM key is not yet supplied).

---

## 3. Technology Stack Selection

| Layer | Choice | Rationale |
|---|---|---|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript | Full-stack SSR, Server Components, Server Actions & API routes in one Vercel-ready repo |
| Styling & Motion | Tailwind CSS v4 + Framer Motion + Lucide React | Consistent design tokens, smooth micro-interactions, accessible contrast |
| Database & Auth | Supabase (PostgreSQL, Auth, Storage, RLS) via `@supabase/ssr` & `@supabase/supabase-js` | Unified auth + RLS + storage + SQL RPCs |
| QR Codes | `qrcode` (server/client generation) + `jsqr` / camera + manual fallback scanner | Reliable classroom QR generation & mobile scanning |
| PWA | Web App Manifest + Service Worker (`/sw.js`) + offline fallback page (`/offline`) | Mobile-first installable experience with honest offline status handling |
| Testing | Vitest + Testing Library | Fast, deterministic unit & integration verification of domain logic, RBAC, XP integrity, and game scoring |

---

## 4. Environment Variables Required

See `.env.example` for the exact keys required to connect live external services:
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase public anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only privileged key (never exposed to browser)
- `QR_SIGNING_SECRET` — HMAC secret for signing classroom QR session tokens
- `AI_PROVIDER_API_KEY` (optional, Phase 9) — Server-only LLM key for AI Creative Buddy & AI Challenge Generator
- `NEXT_PUBLIC_ENABLE_PUBLIC_SIGNUP` — Defaults to `"false"` (academy-controlled access)
