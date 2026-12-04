# Deployment Guide — Creative Lab™ by Valavan Academy

## 1. Required External Services & Environment Variables

Creative Lab™ requires a Supabase project (PostgreSQL + Auth + Storage) and Vercel (or any Node.js host).

Configure the following environment variables in `.env.local` (for local dev) and Vercel Project Settings (for production):

| Variable | Visibility | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Your Supabase project URL (`https://xxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Your Supabase project anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Privileged key used by `/api/*` for verified XP RPCs and admin provisioning |
| `QR_SIGNING_SECRET` | **Server-Only** | Random 32+ character HMAC secret for signing classroom QR tokens |
| `NEXT_PUBLIC_ENABLE_PUBLIC_SIGNUP` | Public | `"false"` (default academy-controlled) |
| `NEXT_PUBLIC_APP_URL` | Public | Deployed origin URL (e.g., `https://creativelab.valavan.academy`) |
| `AI_PROVIDER_API_KEY` | **Server-Only (Optional)** | LLM API key for Phase 9 AI Creative Buddy & AI Challenge Generator |
| `AI_PROVIDER_BASE_URL` | **Server-Only (Optional)** | OpenAI-compatible base URL (defaults to Gemini endpoint) |
| `AI_MODEL` | **Server-Only (Optional)** | Model identifier (defaults to `gemini-2.5-flash`) |

---

## 2. Database Migration Steps

Run the SQL files in `supabase/migrations/` in exact numerical order via the Supabase SQL Editor or Supabase CLI:
1. `supabase/migrations/0001_core_schema.sql`
2. `supabase/migrations/0002_rls_policies.sql`
3. `supabase/migrations/0003_gamification_functions.sql`
4. `supabase/migrations/0004_seed_initial_data.sql`

---

## 3. Bootstrap the First Super Admin

1. In Supabase Dashboard -> Authentication -> Users, create your initial Admin user (email + password).
2. Copy the new user's UUID and insert their profile row in SQL Editor:
   ```sql
   INSERT INTO public.profiles (id, role, full_name, display_name, email, status)
   VALUES ('<AUTH_USER_UUID>', 'admin', 'Valavan Super Admin', 'Admin', 'admin@valavan.academy', 'active');
   ```
3. Sign in at `/auth/login` with that email/password. You will be routed to `/admin`, where you can create batches, trainers, and students cleanly from the UI.

---

## 4. Deploy to Vercel

1. Push the repository to GitHub.
2. Import the GitHub repository in Vercel.
3. Add all environment variables above in Vercel -> Settings -> Environment Variables.
4. Deploy (`next build` and `next start`).
