# Database Schema — Creative Lab™

All migrations reside in `supabase/migrations/` at the repository root and are shared by both `student-application/` and `admin/`:
- `0001_core_schema.sql`
- `0002_rls_policies.sql`
- `0003_gamification_functions.sql`
- `0004_seed_initial_data.sql`

## Table Groups

### User & Organisation
1. `roles` — Role definitions (`student`, `admin`) and permission arrays
2. `profiles` — Linked 1:1 to `auth.users` (`role`, `student_mode`, `status`, `display_name`)
3. `batches` — Cohorts synced alongside Zoho TrainerCentral LMS (`offline`, `online`, `hybrid`, schedule JSON)
4. `batch_members` — Unique `(batch_id, student_id)` enrollment

### Games
5. `games` — Extensible game catalog (`slug`, `template_type`, `skill_mapping`, `base_xp`, `is_enabled`)
6. `game_levels` — Difficulty tiers (`beginner`, `intermediate`, `advanced`)
7. `game_sessions` — Lifecycle tracking (`not_started` -> `in_progress` -> `submitted` -> `evaluated` -> `completed`)
8. `game_questions` — Dynamic prompt payloads for custom games
9. `game_attempts` — Verified scores, XP awarded, response payloads, and feedback

### Activities & Missions
10. `activities` — Reusable database-driven activity templates (15 template types, configurable rubric)
11. `missions` — Daily, weekly, and world missions
12. `mission_assignments` — Batch or individual student mission assignments
13. `mission_submissions` — Unique `(mission_id, student_id)` anti-duplicate constraint, `is_public_in_portfolio` privacy flag
14. `submission_reviews` — Admin 100-mark rubric scores, decision, feedback, and XP award

### Gamification & Analytics
15. `xp_transactions` — Append-only XP ledger with unique `idempotency_key`
16. `student_levels` — Cached total XP and level (`1 Observer` through `6 Creative Master`)
17. `achievements` & `student_achievements`
18. `student_streaks` — Daily activity streak & longest streak
19. `competitions`, `competition_participants`, `competition_submissions`, `competition_results`
20. `student_skill_scores`, `skill_assessments`, `progress_snapshots`
21. `learning_resources`, `ai_generated_challenges`, `ai_usage_logs`
22. `notifications`, `qr_activity_sessions`, `qr_session_checkins`, `audit_logs`, `app_settings`
