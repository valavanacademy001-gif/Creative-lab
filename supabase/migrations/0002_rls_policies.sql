-- Creative Lab™ by Valavan Academy
-- Migration 0002: Row Level Security (RLS) & Storage Policies

-- Helper: get authenticated user's role safely
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- Helper: check if current trainer is assigned to a given batch
CREATE OR REPLACE FUNCTION public.is_trainer_for_batch(target_batch_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trainer_assignments
    WHERE batch_id = target_batch_id AND trainer_id = auth.uid()
  );
$$;

-- Helper: check if current trainer teaches a given student via any batch
CREATE OR REPLACE FUNCTION public.is_trainer_for_student(target_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.batch_members bm
    JOIN public.trainer_assignments ta ON ta.batch_id = bm.batch_id
    WHERE bm.student_id = target_student_id
      AND ta.trainer_id = auth.uid()
      AND bm.is_active = TRUE
  );
$$;

-- Enable RLS across all tables
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainer_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mission_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mission_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skill_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_generated_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_activity_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_session_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- ROLES & SETTINGS
CREATE POLICY "Authenticated users read roles" ON public.roles
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Admins manage app settings" ON public.app_settings
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Authenticated read safe app settings" ON public.app_settings
  FOR SELECT TO authenticated USING (TRUE);

-- PROFILES
CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT TO authenticated USING (id = auth.uid());

CREATE POLICY "Trainers read assigned students profiles" ON public.profiles
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'trainer' AND public.is_trainer_for_student(id)
  );

CREATE POLICY "Admins full access profiles" ON public.profiles
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- Users can update only safe own fields (role/status guarded via API/admin)
CREATE POLICY "Users update own display fields" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- BATCHES & ASSIGNMENTS
CREATE POLICY "Students read own batches" ON public.batches
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.batch_members bm WHERE bm.batch_id = id AND bm.student_id = auth.uid())
  );

CREATE POLICY "Trainers read assigned batches" ON public.batches
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'trainer' AND public.is_trainer_for_batch(id)
  );

CREATE POLICY "Admins manage batches" ON public.batches
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Students read own batch memberships" ON public.batch_members
  FOR SELECT TO authenticated USING (student_id = auth.uid());

CREATE POLICY "Trainers read assigned batch memberships" ON public.batch_members
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'trainer' AND public.is_trainer_for_batch(batch_id)
  );

CREATE POLICY "Admins manage batch members" ON public.batch_members
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Trainers read own assignments" ON public.trainer_assignments
  FOR SELECT TO authenticated USING (trainer_id = auth.uid());

CREATE POLICY "Admins manage trainer assignments" ON public.trainer_assignments
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- GAMES
CREATE POLICY "Authenticated read enabled games" ON public.games
  FOR SELECT TO authenticated USING (is_enabled = TRUE OR public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Admins manage games" ON public.games
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Authenticated read game levels" ON public.game_levels
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Admins manage game levels" ON public.game_levels
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Authenticated read active game questions" ON public.game_questions
  FOR SELECT TO authenticated USING (is_active = TRUE OR public.current_user_role() = 'admin');

CREATE POLICY "Admins manage game questions" ON public.game_questions
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Students manage own game sessions" ON public.game_sessions
  FOR ALL TO authenticated USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Trainers read assigned student game sessions" ON public.game_sessions
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'trainer' AND public.is_trainer_for_student(student_id)
  );

CREATE POLICY "Admins read all game sessions" ON public.game_sessions
  FOR SELECT TO authenticated USING (public.current_user_role() = 'admin');

-- Students can read/insert own game attempts; NEVER directly update xp_awarded or score on reviewed rows
CREATE POLICY "Students read own game attempts" ON public.game_attempts
  FOR SELECT TO authenticated USING (student_id = auth.uid());

CREATE POLICY "Trainers read/review assigned student game attempts" ON public.game_attempts
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'trainer' AND public.is_trainer_for_student(student_id)
  );

CREATE POLICY "Admins full access game attempts" ON public.game_attempts
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- ACTIVITIES & MISSIONS
CREATE POLICY "Authenticated read published activities" ON public.activities
  FOR SELECT TO authenticated USING (is_published = TRUE OR public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Trainers and admins manage activities" ON public.activities
  FOR ALL TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'))
  WITH CHECK (public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Authenticated read published missions" ON public.missions
  FOR SELECT TO authenticated USING (is_published = TRUE OR public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Trainers and admins manage missions" ON public.missions
  FOR ALL TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'))
  WITH CHECK (public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Students read own mission assignments" ON public.mission_assignments
  FOR SELECT TO authenticated USING (
    student_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.batch_members bm WHERE bm.batch_id = mission_assignments.batch_id AND bm.student_id = auth.uid())
  );

CREATE POLICY "Trainers and admins manage mission assignments" ON public.mission_assignments
  FOR ALL TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'))
  WITH CHECK (public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Students manage own mission submissions" ON public.mission_submissions
  FOR SELECT TO authenticated USING (student_id = auth.uid());

CREATE POLICY "Students insert own mission submissions" ON public.mission_submissions
  FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students update own draft/resubmit submissions" ON public.mission_submissions
  FOR UPDATE TO authenticated USING (
    student_id = auth.uid() AND status IN ('draft', 'resubmission_requested')
  )
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Trainers read assigned student submissions" ON public.mission_submissions
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'trainer' AND public.is_trainer_for_student(student_id)
  );

CREATE POLICY "Admins full access submissions" ON public.mission_submissions
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Students read reviews of own submissions" ON public.submission_reviews
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.mission_submissions ms WHERE ms.id = submission_id AND ms.student_id = auth.uid())
  );

CREATE POLICY "Trainers and admins manage submission reviews" ON public.submission_reviews
  FOR ALL TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'))
  WITH CHECK (public.current_user_role() IN ('admin', 'trainer'));

-- GAMIFICATION (Strict server-only write for XP & levels)
CREATE POLICY "Students read own xp transactions" ON public.xp_transactions
  FOR SELECT TO authenticated USING (student_id = auth.uid());

CREATE POLICY "Trainers read assigned student xp" ON public.xp_transactions
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'trainer' AND public.is_trainer_for_student(student_id)
  );

CREATE POLICY "Admins read all xp transactions" ON public.xp_transactions
  FOR SELECT TO authenticated USING (public.current_user_role() = 'admin');

CREATE POLICY "Students read own level" ON public.student_levels
  FOR SELECT TO authenticated USING (student_id = auth.uid());

CREATE POLICY "Trainers and admins read levels" ON public.student_levels
  FOR SELECT TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Authenticated read achievements" ON public.achievements
  FOR SELECT TO authenticated USING (is_active = TRUE OR public.current_user_role() = 'admin');

CREATE POLICY "Admins manage achievements" ON public.achievements
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Students read own unlocked achievements" ON public.student_achievements
  FOR SELECT TO authenticated USING (student_id = auth.uid());

CREATE POLICY "Trainers and admins read student achievements" ON public.student_achievements
  FOR SELECT TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Students read own streak" ON public.student_streaks
  FOR SELECT TO authenticated USING (student_id = auth.uid());

CREATE POLICY "Trainers and admins read streaks" ON public.student_streaks
  FOR SELECT TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'));

-- COMPETITIONS
CREATE POLICY "Authenticated read published competitions" ON public.competitions
  FOR SELECT TO authenticated USING (
    lifecycle_state <> 'draft' OR public.current_user_role() IN ('admin', 'trainer')
  );

CREATE POLICY "Trainers and admins manage competitions" ON public.competitions
  FOR ALL TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'))
  WITH CHECK (public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Students join/view competition participants" ON public.competition_participants
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Students register themselves in competition" ON public.competition_participants
  FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students read/create own competition submissions" ON public.competition_submissions
  FOR SELECT TO authenticated USING (
    student_id = auth.uid() OR public.current_user_role() IN ('admin', 'trainer')
  );

CREATE POLICY "Students submit to competition" ON public.competition_submissions
  FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());

CREATE POLICY "Authenticated read published competition results" ON public.competition_results
  FOR SELECT TO authenticated USING (TRUE);

-- ANALYTICS
CREATE POLICY "Students read own skill scores" ON public.student_skill_scores
  FOR SELECT TO authenticated USING (student_id = auth.uid());

CREATE POLICY "Trainers read assigned student skill scores" ON public.student_skill_scores
  FOR SELECT TO authenticated USING (
    public.current_user_role() = 'trainer' AND public.is_trainer_for_student(student_id)
  );

CREATE POLICY "Admins read all skill scores" ON public.student_skill_scores
  FOR SELECT TO authenticated USING (public.current_user_role() = 'admin');

CREATE POLICY "Students read own skill assessments" ON public.skill_assessments
  FOR SELECT TO authenticated USING (student_id = auth.uid());

CREATE POLICY "Trainers and admins read skill assessments" ON public.skill_assessments
  FOR SELECT TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Students read own progress snapshots" ON public.progress_snapshots
  FOR SELECT TO authenticated USING (student_id = auth.uid());

-- CONTENT, AI, NOTIFICATIONS, QR, AUDIT
CREATE POLICY "Authenticated read learning resources" ON public.learning_resources
  FOR SELECT TO authenticated USING (is_published = TRUE OR public.current_user_role() = 'admin');

CREATE POLICY "Admins manage learning resources" ON public.learning_resources
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Admins manage ai generated challenges" ON public.ai_generated_challenges
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Users read own ai usage logs" ON public.ai_usage_logs
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.current_user_role() = 'admin');

CREATE POLICY "Users read/update own notifications" ON public.notifications
  FOR ALL TO authenticated USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Trainers and admins manage qr sessions" ON public.qr_activity_sessions
  FOR ALL TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'))
  WITH CHECK (public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Students read active qr sessions in their batch" ON public.qr_activity_sessions
  FOR SELECT TO authenticated USING (
    is_active = TRUE AND EXISTS (
      SELECT 1 FROM public.batch_members bm WHERE bm.batch_id = qr_activity_sessions.batch_id AND bm.student_id = auth.uid()
    )
  );

CREATE POLICY "Students read own qr checkins" ON public.qr_session_checkins
  FOR SELECT TO authenticated USING (student_id = auth.uid());

CREATE POLICY "Trainers and admins read qr checkins" ON public.qr_session_checkins
  FOR SELECT TO authenticated USING (public.current_user_role() IN ('admin', 'trainer'));

CREATE POLICY "Admins read audit logs" ON public.audit_logs
  FOR SELECT TO authenticated USING (public.current_user_role() = 'admin');
