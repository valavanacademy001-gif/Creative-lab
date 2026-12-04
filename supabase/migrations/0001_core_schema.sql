-- Creative Lab™ by Valavan Academy
-- Migration 0001: Core Relational Database Schema (All 34 PRD Tables)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================
-- 1. USER AND ORGANISATION
-- ============================================================

-- 2. roles
CREATE TABLE public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (name IN ('student', 'trainer', 'admin')),
  description TEXT NOT NULL DEFAULT '',
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. profiles (linked to auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id UUID REFERENCES public.roles(id) ON DELETE RESTRICT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'trainer', 'admin')),
  full_name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  student_mode TEXT CHECK (student_mode IN ('offline', 'online', 'hybrid')) DEFAULT 'online',
  avatar_url TEXT,
  bio TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'archived')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. batches
CREATE TABLE public.batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  mode TEXT NOT NULL DEFAULT 'hybrid' CHECK (mode IN ('offline', 'online', 'hybrid')),
  schedule JSONB NOT NULL DEFAULT '{}'::jsonb,
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. batch_members
CREATE TABLE public.batch_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  team_name TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (batch_id, student_id)
);

-- 5. trainer_assignments
CREATE TABLE public.trainer_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  trainer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (batch_id, trainer_id)
);

-- ============================================================
-- 2. GAMES
-- ============================================================

-- 6. games
CREATE TABLE public.games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'observation', 'imagination', 'visual_thinking', 'lateral_thinking',
    'problem_solving', 'colour', 'typography', 'storytelling', 'critical_thinking', 'pattern'
  )),
  template_type TEXT NOT NULL DEFAULT 'custom',
  skill_mapping JSONB NOT NULL DEFAULT '[]'::jsonb,
  instructions TEXT NOT NULL,
  base_xp INTEGER NOT NULL DEFAULT 20 CHECK (base_xp >= 0 AND base_xp <= 1000),
  estimated_minutes INTEGER NOT NULL DEFAULT 5 CHECK (estimated_minutes > 0),
  evaluation_mode TEXT NOT NULL DEFAULT 'auto' CHECK (evaluation_mode IN ('auto', 'trainer', 'hybrid')),
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. game_levels
CREATE TABLE public.game_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  level_number INTEGER NOT NULL CHECK (level_number >= 1),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  title TEXT NOT NULL,
  time_limit_seconds INTEGER CHECK (time_limit_seconds IS NULL OR time_limit_seconds > 0),
  xp_reward INTEGER NOT NULL DEFAULT 20 CHECK (xp_reward >= 0),
  passing_score INTEGER NOT NULL DEFAULT 60 CHECK (passing_score >= 0 AND passing_score <= 100),
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (game_id, level_number)
);

-- 9. game_questions (dynamic prompt / challenge items for any game template)
CREATE TABLE public.game_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  game_level_id UUID REFERENCES public.game_levels(id) ON DELETE SET NULL,
  question_type TEXT NOT NULL CHECK (question_type IN (
    'shape_prompt', 'word_pair', 'visual_memory', 'colour_challenge',
    'font_match', 'design_critique', 'story_cards', 'pattern_puzzle',
    'mcq', 'open_text', 'drawing'
  )),
  prompt TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  answer_key JSONB NOT NULL DEFAULT '{}'::jsonb,
  max_score INTEGER NOT NULL DEFAULT 100 CHECK (max_score > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. game_sessions
CREATE TABLE public.game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  game_level_id UUID REFERENCES public.game_levels(id) ON DELETE SET NULL,
  difficulty TEXT NOT NULL DEFAULT 'beginner' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  lifecycle_state TEXT NOT NULL DEFAULT 'in_progress' CHECK (lifecycle_state IN (
    'not_started', 'in_progress', 'submitted', 'evaluated', 'completed'
  )),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. game_attempts
CREATE TABLE public.game_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL UNIQUE REFERENCES public.game_sessions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  response_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  artifact_url TEXT,
  score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 100),
  max_score INTEGER NOT NULL DEFAULT 100 CHECK (max_score > 0),
  xp_awarded INTEGER NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  evaluation_status TEXT NOT NULL DEFAULT 'auto_scored' CHECK (evaluation_status IN (
    'auto_scored', 'pending_review', 'reviewed', 'rejected'
  )),
  feedback TEXT DEFAULT '',
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 3. ACTIVITIES AND MISSIONS
-- ============================================================

-- 11. activities (database-driven reusable activity templates)
CREATE TABLE public.activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  instructions TEXT NOT NULL,
  template_type TEXT NOT NULL CHECK (template_type IN (
    'observation', 'drawing', 'visual_puzzle', 'imagination',
    'word_association', 'colour_matching', 'typography',
    'storytelling', 'problem_solving', 'physical_activity',
    'text_question', 'mcq', 'image_question', 'file_submission', 'video_submission'
  )),
  skill_category TEXT NOT NULL CHECK (skill_category IN (
    'observation', 'imagination', 'visual_thinking',
    'problem_solving', 'originality', 'creative_confidence'
  )),
  difficulty TEXT NOT NULL DEFAULT 'beginner' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  estimated_minutes INTEGER NOT NULL DEFAULT 15 CHECK (estimated_minutes > 0),
  xp_reward INTEGER NOT NULL DEFAULT 100 CHECK (xp_reward >= 0 AND xp_reward <= 2000),
  submission_format TEXT NOT NULL DEFAULT 'text' CHECK (submission_format IN (
    'text', 'mcq', 'photo', 'video', 'drawing', 'file', 'mixed'
  )),
  evaluation_method TEXT NOT NULL DEFAULT 'trainer' CHECK (evaluation_method IN ('auto', 'trainer', 'hybrid')),
  is_timed BOOLEAN NOT NULL DEFAULT FALSE,
  time_limit_seconds INTEGER,
  is_team_challenge BOOLEAN NOT NULL DEFAULT FALSE,
  rubric_config JSONB NOT NULL DEFAULT '[
    {"criterion":"Observation","max":20},
    {"criterion":"Originality","max":20},
    {"criterion":"Idea generation","max":15},
    {"criterion":"Visual understanding","max":15},
    {"criterion":"Problem solving","max":15},
    {"criterion":"Explanation","max":15}
  ]'::jsonb,
  content_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. missions
CREATE TABLE public.missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID REFERENCES public.activities(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  instructions TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'observation', 'imagination', 'visual_thinking',
    'problem_solving', 'physical_activity', 'weekly_challenge'
  )),
  difficulty TEXT NOT NULL DEFAULT 'beginner' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  estimated_minutes INTEGER NOT NULL DEFAULT 15 CHECK (estimated_minutes > 0),
  xp_reward INTEGER NOT NULL DEFAULT 100 CHECK (xp_reward >= 0),
  submission_format TEXT NOT NULL DEFAULT 'mixed' CHECK (submission_format IN (
    'text', 'mcq', 'photo', 'video', 'drawing', 'file', 'mixed'
  )),
  evaluation_method TEXT NOT NULL DEFAULT 'trainer' CHECK (evaluation_method IN ('auto', 'trainer')),
  deadline TIMESTAMPTZ,
  world_number INTEGER CHECK (world_number IS NULL OR (world_number >= 1 AND world_number <= 6)),
  is_daily BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. mission_assignments
CREATE TABLE public.mission_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id UUID NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  due_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (batch_id IS NOT NULL OR student_id IS NOT NULL)
);

-- 14. mission_submissions
CREATE TABLE public.mission_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id UUID NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL,
  submission_type TEXT NOT NULL DEFAULT 'online' CHECK (submission_type IN ('online', 'offline_qr', 'group')),
  text_response TEXT DEFAULT '',
  answers_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  file_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_public_in_portfolio BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN (
    'draft', 'submitted', 'under_review', 'approved', 'resubmission_requested', 'rejected'
  )),
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Anti-duplicate submission protection per non-draft mission unless resubmitting existing row
  UNIQUE (mission_id, student_id)
);

-- 15. submission_reviews
CREATE TABLE public.submission_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.mission_submissions(id) ON DELETE CASCADE,
  trainer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rubric_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_score INTEGER NOT NULL CHECK (total_score >= 0 AND total_score <= 100),
  xp_awarded INTEGER NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'resubmission_requested', 'rejected')),
  feedback TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 4. GAMIFICATION
-- ============================================================

-- 16. xp_transactions (append-only ledger)
CREATE TABLE public.xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount <> 0),
  source_type TEXT NOT NULL CHECK (source_type IN (
    'game_completion', 'daily_mission', 'weekly_challenge',
    'offline_activity', 'team_competition', 'module_challenge',
    'achievement_bonus', 'admin_adjustment'
  )),
  source_id UUID,
  description TEXT NOT NULL,
  idempotency_key TEXT UNIQUE,
  awarded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. student_levels
CREATE TABLE public.student_levels (
  student_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  current_level INTEGER NOT NULL DEFAULT 1 CHECK (current_level >= 1 AND current_level <= 6),
  level_name TEXT NOT NULL DEFAULT 'Observer',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. achievements
CREATE TABLE public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  badge_icon TEXT NOT NULL DEFAULT 'award',
  badge_color TEXT NOT NULL DEFAULT '#4F46E5',
  xp_bonus INTEGER NOT NULL DEFAULT 0 CHECK (xp_bonus >= 0),
  unlock_condition JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. student_achievements
CREATE TABLE public.student_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, achievement_id)
);

-- 20. student_streaks
CREATE TABLE public.student_streaks (
  student_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_activity_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 5. COMPETITIONS (Creative Battle Arena)
-- ============================================================

-- 21. competitions
CREATE TABLE public.competitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  competition_type TEXT NOT NULL CHECK (competition_type IN (
    'one_vs_one', 'team', 'timed', 'batch', 'weekly_tournament'
  )),
  lifecycle_state TEXT NOT NULL DEFAULT 'draft' CHECK (lifecycle_state IN (
    'draft', 'published', 'registration', 'active', 'submission_closed', 'judging', 'results_published'
  )),
  batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL,
  xp_prize_first INTEGER NOT NULL DEFAULT 250,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. competition_participants
CREATE TABLE public.competition_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  team_name TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (competition_id, student_id)
);

-- 23. competition_submissions
CREATE TABLE public.competition_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.competition_participants(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content_text TEXT DEFAULT '',
  file_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (competition_id, student_id)
);

-- 24. competition_results
CREATE TABLE public.competition_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rank_position INTEGER NOT NULL CHECK (rank_position >= 1),
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
  xp_awarded INTEGER NOT NULL DEFAULT 0,
  judged_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  remarks TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (competition_id, student_id)
);

-- ============================================================
-- 6. ANALYTICS
-- ============================================================

-- 25. student_skill_scores
CREATE TABLE public.student_skill_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL CHECK (skill_name IN (
    'observation', 'imagination', 'visual_thinking',
    'problem_solving', 'originality', 'creative_confidence'
  )),
  score NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 100),
  assessments_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, skill_name)
);

-- 26. skill_assessments
CREATE TABLE public.skill_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL CHECK (skill_name IN (
    'observation', 'imagination', 'visual_thinking',
    'problem_solving', 'originality', 'creative_confidence'
  )),
  score NUMERIC(5,2) NOT NULL CHECK (score >= 0 AND score <= 100),
  source_type TEXT NOT NULL CHECK (source_type IN ('game', 'mission_review', 'trainer_rubric')),
  source_id UUID,
  assessor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 27. progress_snapshots
CREATE TABLE public.progress_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_xp INTEGER NOT NULL DEFAULT 0,
  level_number INTEGER NOT NULL DEFAULT 1,
  skill_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, snapshot_date)
);

-- ============================================================
-- 7. CONTENT AND AI
-- ============================================================

-- 28. learning_resources (Creative Quest Map worlds & materials)
CREATE TABLE public.learning_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  world_number INTEGER NOT NULL CHECK (world_number >= 1 AND world_number <= 6),
  world_title TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('guide', 'video', 'prompt_pack', 'boss_challenge')),
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  required_xp INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 29. ai_generated_challenges
CREATE TABLE public.ai_generated_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requested_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_category TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  student_level INTEGER NOT NULL DEFAULT 1,
  activity_type TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 15,
  learning_outcome TEXT NOT NULL,
  generated_payload JSONB NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (approval_status IN (
    'pending_approval', 'approved', 'rejected', 'published'
  )),
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  published_mission_id UUID REFERENCES public.missions(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 30. ai_usage_logs
CREATE TABLE public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  feature TEXT NOT NULL CHECK (feature IN ('creative_buddy', 'challenge_generator', 'hint')),
  prompt_summary TEXT NOT NULL,
  tokens_used INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 8. SYSTEM
-- ============================================================

-- 31. notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN (
    'xp', 'achievement', 'mission', 'review', 'competition', 'qr', 'general'
  )),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 32. qr_activity_sessions
CREATE TABLE public.qr_activity_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id UUID REFERENCES public.missions(id) ON DELETE SET NULL,
  activity_id UUID REFERENCES public.activities(id) ON DELETE SET NULL,
  batch_id UUID NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  trainer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  session_code TEXT NOT NULL UNIQUE,
  signed_token TEXT NOT NULL,
  xp_reward INTEGER NOT NULL DEFAULT 100 CHECK (xp_reward >= 0),
  expires_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- QR session check-ins (tracks unique student join per QR session)
CREATE TABLE public.qr_session_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_session_id UUID NOT NULL REFERENCES public.qr_activity_sessions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  submission_id UUID REFERENCES public.mission_submissions(id) ON DELETE SET NULL,
  checked_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (qr_session_id, student_id)
);

-- 33. audit_logs
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 34. app_settings
CREATE TABLE public.app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES & UPDATED_AT TRIGGERS
-- ============================================================

CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_status ON public.profiles(status);
CREATE INDEX idx_batch_members_student ON public.batch_members(student_id);
CREATE INDEX idx_batch_members_batch ON public.batch_members(batch_id);
CREATE INDEX idx_trainer_assignments_trainer ON public.trainer_assignments(trainer_id);
CREATE INDEX idx_game_sessions_student ON public.game_sessions(student_id);
CREATE INDEX idx_game_attempts_student ON public.game_attempts(student_id, game_id);
CREATE INDEX idx_missions_published ON public.missions(is_published, is_daily);
CREATE INDEX idx_mission_submissions_student ON public.mission_submissions(student_id, status);
CREATE INDEX idx_xp_transactions_student_created ON public.xp_transactions(student_id, created_at DESC);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_qr_sessions_code_expiry ON public.qr_activity_sessions(session_code, expires_at);
CREATE INDEX idx_skill_assessments_student ON public.skill_assessments(student_id, skill_name, created_at DESC);

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'roles', 'profiles', 'batches', 'batch_members', 'trainer_assignments',
    'games', 'game_levels', 'game_questions', 'game_sessions', 'game_attempts',
    'activities', 'missions', 'mission_assignments', 'mission_submissions',
    'submission_reviews', 'achievements', 'competitions', 'learning_resources',
    'ai_generated_challenges', 'qr_activity_sessions'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      t, t
    );
  END LOOP;
END;
$$;
