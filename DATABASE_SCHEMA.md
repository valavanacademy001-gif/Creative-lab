# Database Schema — Creative Lab™

All migrations reside in `supabase/migrations/`:
- `0001_core_schema.sql`
- `0002_rls_policies.sql`
- `0003_gamification_functions.sql`
- `0004_seed_initial_data.sql`

## Table Groups (All PRD Tables Implemented)

### User & Organisation
1. `roles` — Role definitions (`student`, `trainer`, `admin`) and permission arrays
2. `profiles` — Linked 1:1 to `auth.users` (`role`, `student_mode`, `status`, `display_name`)
3. `batches` — Cohorts (`offline`, `online`, `hybrid`, schedule JSON)
4. `batch_members` — Unique `(batch_id, student_id)` enrollment
5. `trainer_assignments` — Unique `(batch_id, trainer_id)` assignment

### Games
6. `games` — Extensible game catalog (`slug`, `template_type`, `skill_mapping`, `base_xp`, `is_enabled`)
7. `game_levels` — Difficulty tiers (`beginner`, `intermediate`, `advanced`)
8. `game_sessions` — Lifecycle tracking (`not_started` -> `in_progress` -> `submitted` -> `evaluated` -> `completed`)
9. `game_questions` — Dynamic prompt payloads for custom games
10. `game_attempts` — Verified scores, XP awarded, response payloads, and trainer feedback

### Activities & Missions
11. `activities` — Reusable database-driven activity templates (15 template types, configurable rubric)
12. `missions` — Daily, weekly, and world missions
13. `mission_assignments` — Batch or individual student mission assignments
14. `mission_submissions` — Unique `(mission_id, student_id)` anti-duplicate constraint, `is_public_in_portfolio` privacy flag
15. `submission_reviews` — Trainer 100-mark rubric scores, decision, feedback, and XP award

### Gamification
16. `xp_transactions` — Append-only XP ledger with unique `idempotency_key`
17. `student_levels` — Cached total XP and level (`1 Observer` through `6 Creative Master`)
18. `achievements` — Admin-configurable unlock rules (`jsonb`)
19. `student_achievements` — Unique `(student_id, achievement_id)` unlocks
20. `student_streaks` — Daily activity streak & longest streak

### Competitions (Creative Battle Arena)
21. `competitions` — Lifecycle (`draft` -> `published` -> `registration` -> `active` -> `submission_closed` -> `judging` -> `results_published`)
22. `competition_participants`
23. `competition_submissions`
24. `competition_results`

### Analytics
25. `student_skill_scores` — Rolling averages across the 6 creativity skills
26. `skill_assessments` — Historical assessment log (game & trainer rubric sources)
27. `progress_snapshots` — Daily snapshot support

### Content & AI
28. `learning_resources` — 6 Creative Quest Map worlds
29. `ai_generated_challenges` — Draft queue requiring explicit Admin approval before publishing
30. `ai_usage_logs` — Rate-limiting and audit trail for AI Creative Buddy & Generator

### System
31. `notifications` — In-app XP, achievement, and review alerts
32. `qr_activity_sessions` & `qr_session_checkins` — Signed, time-limited classroom QR sessions
33. `audit_logs` — Administrative action trail
34. `app_settings` — Runtime configuration flags
