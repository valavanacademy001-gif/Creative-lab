# Role & Permissions Matrix — Creative Lab™

Creative Lab™ enforces Role-Based Access Control (RBAC) across three layers:
1. **Next.js Middleware (`src/middleware.ts`)** — Redirects unauthenticated visitors away from `/student`, `/trainer`, and `/admin`.
2. **Server Component & API Route Guards (`src/lib/auth/rbac.ts` + per-route `profiles.role` checks)** — Verifies authenticated session and active status against `public.profiles`.
3. **PostgreSQL Row Level Security (`supabase/migrations/0002_rls_policies.sql`)** — Enforces row-level data isolation even at the SQL engine layer.

---

## Permissions Summary

| Capability | Student | Trainer | Super Admin |
|---|:---:|:---:|:---:|
| Play games & submit attempts | ✅ | ✅ (via preview) | ✅ |
| View own XP, level, streak & skills | ✅ | — | ✅ |
| Submit daily/weekly missions & upload files | ✅ | — | ✅ |
| Join classroom QR sessions in enrolled batch | ✅ | — | ✅ |
| View leaderboards (public display names only) | ✅ | ✅ | ✅ |
| View assigned batches & student progress | ❌ | ✅ | ✅ |
| Create & assign batch activities | ❌ | ✅ | ✅ |
| Generate time-limited classroom QR sessions | ❌ | ✅ | ✅ |
| Evaluate submissions via 100-mark rubric | ❌ | ✅ | ✅ |
| Provision/suspend students & trainers | ❌ | ❌ | ✅ |
| Create batches & assign trainers | ❌ | ❌ | ✅ |
| Enable/disable games & create DB games | ❌ | ❌ | ✅ |
| Manual XP adjustments & view audit logs | ❌ | ❌ | ✅ |
| Approve & publish AI-generated challenges | ❌ | ❌ | ✅ |
| Modify platform settings | ❌ | ❌ | ✅ |
