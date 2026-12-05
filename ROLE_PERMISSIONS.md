# Role & Permissions Matrix — Creative Lab™

Creative Lab™ enforces Role-Based Access Control (RBAC) across three layers across the two dedicated applications (`student-application/` and `admin/`):
1. **Next.js Middleware (`src/middleware.ts`)** — Protects `/student` (in `student-application/`) and `/admin` (in `admin/`).
2. **Server Component & API Route Guards (`src/lib/auth/rbac.ts`)** — Verifies authenticated session (or Zoho TrainerCentral LMS launch context in preview/handoff mode) against `public.profiles`.
3. **PostgreSQL Row Level Security (`supabase/migrations/0002_rls_policies.sql`)** — Enforces strict row-level isolation at the SQL layer.

> Note: Instructor/trainer workflows, core student roster onboarding, and LMS authentication are managed externally in **Zoho TrainerCentral LMS**, which launches Creative Lab™ via a direct portal button. Creative Lab™ exposes only the **Student Application Website** and the **Admin Website**.

---

## Permissions Summary

| Capability | Student App (`localhost:3000`) | Admin Website (`localhost:3001`) |
|---|:---:|:---:|
| Launch directly from Zoho TrainerCentral LMS button | ✅ | ✅ |
| Play 13 interactive games & submit attempts | ✅ | — |
| View own XP, level, streak, skills & achievements | ✅ | ✅ |
| Submit daily/weekly missions & upload files | ✅ | — |
| Join classroom QR sessions in enrolled batch | ✅ | — |
| View leaderboards (public display names only) | ✅ | ✅ |
| Create batches, challenges, & configure LMS launch links | ❌ | ✅ |
| Generate time-limited classroom QR sessions | ❌ | ✅ |
| Evaluate submissions via 100-mark rubric | ❌ | ✅ |
| Provision/suspend students & manage XP ledger | ❌ | ✅ |
| Enable/disable games & approve AI challenge drafts | ❌ | ✅ |
