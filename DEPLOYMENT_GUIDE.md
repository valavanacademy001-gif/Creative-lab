# Deployment & LMS Integration Guide — Creative Lab™

## 1. Local & Production Architecture

Creative Lab™ deploys as **two independent Next.js 15 web apps**:
- **Student Application Website** (`student-application/`) — Localhost [`http://localhost:3000`](http://localhost:3000)
- **Admin Website** (`admin/`) — Localhost [`http://localhost:3001`](http://localhost:3001)

Configure environment variables in `.env.local` inside `student-application/` and `admin/`:

| Variable | Visibility | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL (`https://xxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Privileged key for `/api/*` RPCs and Admin actions |
| `QR_SIGNING_SECRET` | **Server-Only** | Random 32+ char HMAC secret for classroom QR tokens |
| `LMS_SSO_SECRET` | **Server-Only (Optional)** | Shared HMAC secret for signed Zoho TrainerCentral LMS handoff URLs |
| `NEXT_PUBLIC_ZOHO_LMS_URL` | Public (Optional) | Zoho TrainerCentral portal URL used by the "Back to LMS" header shortcut |
| `NEXT_PUBLIC_ENABLE_PUBLIC_SIGNUP` | Public | `"false"` (default academy-controlled) |
| `NEXT_PUBLIC_APP_URL` | Public | Deployed Student App origin URL |
| `AI_PROVIDER_API_KEY` | **Server-Only (Optional)** | LLM API key for AI Creative Buddy & Challenge Generator |

---

## 2. Zoho TrainerCentral LMS Button Setup

Because students and instructors already sign in on **Zoho TrainerCentral LMS**, place a **Launch Creative Labs** button inside your Zoho TrainerCentral course/lesson or top portal link pointing to the Student Website:

```text
http://localhost:3000/lms/launch?name=Aarav&email=aarav@valavan.academy&returnUrl=https://your-academy.trainercentral.com
```
*(In production, replace `http://localhost:3000` with your deployed Student App domain.)*

Clicking that button inside Zoho TrainerCentral LMS opens Creative Lab™ Student Application directly with the student's display details loaded and a quick return shortcut back to Zoho TrainerCentral LMS. You can copy this URL directly from **Admin Website (`http://localhost:3001/admin/settings`)**.

---

## 3. Database Migration & First Super Admin

1. Run SQL files in `supabase/migrations/` (`0001` through `0004`) in order.
2. Create an initial Admin user in Supabase Auth and insert their row in `public.profiles` with `role = 'admin'`.
3. Sign in on the **Admin Website** (`http://localhost:3001/auth/login`), which opens `/admin`.

---

## 4. Deploy to Vercel

Deploy two Vercel projects from the same repository:
1. Project A (**Student App**): Root Directory = `student-application`
2. Project B (**Admin Website**): Root Directory = `admin`
