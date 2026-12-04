-- Creative Lab™ by Valavan Academy
-- Migration 0003: Server-Side Gamification Ledger, Streaks, Achievements & Leaderboards

-- 1. Level calculation matching PRD exact thresholds
CREATE OR REPLACE FUNCTION public.calculate_level_from_xp(p_total_xp INTEGER)
RETURNS TABLE(level_number INTEGER, level_name TEXT)
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF p_total_xp >= 8000 THEN
    RETURN QUERY SELECT 6, 'Creative Master'::TEXT;
  ELSIF p_total_xp >= 5000 THEN
    RETURN QUERY SELECT 5, 'Innovator'::TEXT;
  ELSIF p_total_xp >= 3000 THEN
    RETURN QUERY SELECT 4, 'Creator'::TEXT;
  ELSIF p_total_xp >= 1500 THEN
    RETURN QUERY SELECT 3, 'Explorer'::TEXT;
  ELSIF p_total_xp >= 500 THEN
    RETURN QUERY SELECT 2, 'Thinker'::TEXT;
  ELSE
    RETURN QUERY SELECT 1, 'Observer'::TEXT;
  END IF;
END;
$$;

-- 2. Update student streak on verified activity
CREATE OR REPLACE FUNCTION public.update_student_streak(p_student_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := (NOW() AT TIME ZONE 'UTC')::DATE;
  v_last_date DATE;
  v_curr INTEGER := 0;
  v_longest INTEGER := 0;
BEGIN
  SELECT last_activity_date, current_streak, longest_streak
  INTO v_last_date, v_curr, v_longest
  FROM public.student_streaks
  WHERE student_id = p_student_id
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.student_streaks (student_id, current_streak, longest_streak, last_activity_date)
    VALUES (p_student_id, 1, 1, v_today);
    RETURN 1;
  END IF;

  IF v_last_date = v_today THEN
    RETURN v_curr;
  ELSIF v_last_date = v_today - INTERVAL '1 day' THEN
    v_curr := v_curr + 1;
  ELSE
    v_curr := 1;
  END IF;

  IF v_curr > v_longest THEN
    v_longest := v_curr;
  END IF;

  UPDATE public.student_streaks
  SET current_streak = v_curr,
      longest_streak = v_longest,
      last_activity_date = v_today,
      updated_at = NOW()
  WHERE student_id = p_student_id;

  RETURN v_curr;
END;
$$;

-- 3. Unlock eligible achievements based on verified state
CREATE OR REPLACE FUNCTION public.unlock_eligible_achievements(p_student_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unlocked_count INTEGER := 0;
  v_total_xp INTEGER := 0;
  v_streak INTEGER := 0;
  v_missions_done INTEGER := 0;
  v_games_done INTEGER := 0;
  v_ach RECORD;
  v_cond_type TEXT;
  v_threshold INTEGER;
  v_category TEXT;
  v_qualifies BOOLEAN;
BEGIN
  SELECT COALESCE(total_xp, 0) INTO v_total_xp FROM public.student_levels WHERE student_id = p_student_id;
  SELECT COALESCE(current_streak, 0) INTO v_streak FROM public.student_streaks WHERE student_id = p_student_id;
  SELECT COUNT(*) INTO v_missions_done FROM public.mission_submissions WHERE student_id = p_student_id AND status = 'approved';
  SELECT COUNT(*) INTO v_games_done FROM public.game_attempts WHERE student_id = p_student_id AND evaluation_status IN ('auto_scored', 'reviewed');

  FOR v_ach IN
    SELECT * FROM public.achievements WHERE is_active = TRUE
  LOOP
    IF EXISTS (
      SELECT 1 FROM public.student_achievements
      WHERE student_id = p_student_id AND achievement_id = v_ach.id
    ) THEN
      CONTINUE;
    END IF;

    v_cond_type := v_ach.unlock_condition->>'type';
    v_threshold := COALESCE((v_ach.unlock_condition->>'threshold')::INTEGER, 1);
    v_category := v_ach.unlock_condition->>'category';
    v_qualifies := FALSE;

    IF v_cond_type = 'missions_approved' AND v_missions_done >= v_threshold THEN
      v_qualifies := TRUE;
    ELSIF v_cond_type = 'streak_days' AND v_streak >= v_threshold THEN
      v_qualifies := TRUE;
    ELSIF v_cond_type = 'total_xp' AND v_total_xp >= v_threshold THEN
      v_qualifies := TRUE;
    ELSIF v_cond_type = 'games_completed' AND v_games_done >= v_threshold THEN
      v_qualifies := TRUE;
    ELSIF v_cond_type = 'category_games' AND v_category IS NOT NULL THEN
      SELECT (COUNT(*) >= v_threshold) INTO v_qualifies
      FROM public.game_attempts ga
      JOIN public.games g ON g.id = ga.game_id
      WHERE ga.student_id = p_student_id
        AND g.category = v_category
        AND ga.evaluation_status IN ('auto_scored', 'reviewed');
    END IF;

    IF v_qualifies THEN
      INSERT INTO public.student_achievements (student_id, achievement_id)
      VALUES (p_student_id, v_ach.id)
      ON CONFLICT DO NOTHING;

      INSERT INTO public.notifications (user_id, title, message, category, action_url)
      VALUES (
        p_student_id,
        'Achievement Unlocked: ' || v_ach.title,
        v_ach.description,
        'achievement',
        '/student/achievements'
      );

      v_unlocked_count := v_unlocked_count + 1;
    END IF;
  END LOOP;

  RETURN v_unlocked_count;
END;
$$;

-- 4. Append-only award_xp RPC (idempotent, atomic, server-verified)
CREATE OR REPLACE FUNCTION public.award_xp(
  p_student_id UUID,
  p_amount INTEGER,
  p_source_type TEXT,
  p_source_id UUID,
  p_description TEXT,
  p_idempotency_key TEXT,
  p_awarded_by UUID DEFAULT NULL
)
RETURNS TABLE(
  transaction_id UUID,
  new_total_xp INTEGER,
  new_level INTEGER,
  new_level_name TEXT,
  current_streak INTEGER,
  duplicate_prevented BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_tx UUID;
  v_tx_id UUID;
  v_total_xp INTEGER;
  v_lvl INTEGER;
  v_lvl_name TEXT;
  v_streak INTEGER;
BEGIN
  IF p_amount = 0 THEN
    RAISE EXCEPTION 'XP transaction amount cannot be zero';
  END IF;

  -- Idempotency check to prevent duplicate rewards
  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_existing_tx FROM public.xp_transactions WHERE idempotency_key = p_idempotency_key;
    IF v_existing_tx IS NOT NULL THEN
      SELECT sl.total_xp, sl.current_level, sl.level_name
      INTO v_total_xp, v_lvl, v_lvl_name
      FROM public.student_levels sl WHERE sl.student_id = p_student_id;

      SELECT COALESCE(ss.current_streak, 0) INTO v_streak
      FROM public.student_streaks ss WHERE ss.student_id = p_student_id;

      RETURN QUERY SELECT v_existing_tx, COALESCE(v_total_xp, 0), COALESCE(v_lvl, 1), COALESCE(v_lvl_name, 'Observer'), COALESCE(v_streak, 0), TRUE;
      RETURN;
    END IF;
  END IF;

  INSERT INTO public.xp_transactions (
    student_id, amount, source_type, source_id, description, idempotency_key, awarded_by
  ) VALUES (
    p_student_id, p_amount, p_source_type, p_source_id, p_description, p_idempotency_key, p_awarded_by
  ) RETURNING id INTO v_tx_id;

  SELECT GREATEST(0, COALESCE(SUM(amount), 0))
  INTO v_total_xp
  FROM public.xp_transactions
  WHERE student_id = p_student_id;

  SELECT cl.level_number, cl.level_name
  INTO v_lvl, v_lvl_name
  FROM public.calculate_level_from_xp(v_total_xp) cl;

  INSERT INTO public.student_levels (student_id, total_xp, current_level, level_name, updated_at)
  VALUES (p_student_id, v_total_xp, v_lvl, v_lvl_name, NOW())
  ON CONFLICT (student_id) DO UPDATE
  SET total_xp = EXCLUDED.total_xp,
      current_level = EXCLUDED.current_level,
      level_name = EXCLUDED.level_name,
      updated_at = NOW();

  v_streak := public.update_student_streak(p_student_id);
  PERFORM public.unlock_eligible_achievements(p_student_id);

  INSERT INTO public.notifications (user_id, title, message, category, action_url)
  VALUES (
    p_student_id,
    '+' || p_amount || ' XP Earned!',
    p_description,
    'xp',
    '/student'
  );

  RETURN QUERY SELECT v_tx_id, v_total_xp, v_lvl, v_lvl_name, v_streak, FALSE;
END;
$$;

-- 5. Safe leaderboard RPC (no private fields like email exposed)
CREATE OR REPLACE FUNCTION public.get_leaderboard(
  p_period TEXT DEFAULT 'weekly',
  p_batch_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE(
  rank_position BIGINT,
  student_id UUID,
  display_name TEXT,
  avatar_url TEXT,
  student_mode TEXT,
  level_number INTEGER,
  level_name TEXT,
  period_xp BIGINT,
  total_xp INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH period_start AS (
    SELECT CASE
      WHEN p_period = 'weekly' THEN date_trunc('week', NOW())
      WHEN p_period = 'monthly' THEN date_trunc('month', NOW())
      ELSE '1970-01-01'::TIMESTAMPTZ
    END AS since_ts
  ),
  xp_agg AS (
    SELECT
      xt.student_id,
      COALESCE(SUM(xt.amount) FILTER (WHERE xt.created_at >= (SELECT since_ts FROM period_start)), 0)::BIGINT AS period_xp
    FROM public.xp_transactions xt
    GROUP BY xt.student_id
  )
  SELECT
    ROW_NUMBER() OVER (ORDER BY COALESCE(xa.period_xp, 0) DESC, COALESCE(sl.total_xp, 0) DESC, p.display_name ASC) AS rank_position,
    p.id AS student_id,
    p.display_name,
    p.avatar_url,
    p.student_mode,
    COALESCE(sl.current_level, 1) AS level_number,
    COALESCE(sl.level_name, 'Observer') AS level_name,
    COALESCE(xa.period_xp, 0) AS period_xp,
    COALESCE(sl.total_xp, 0) AS total_xp
  FROM public.profiles p
  LEFT JOIN xp_agg xa ON xa.student_id = p.id
  LEFT JOIN public.student_levels sl ON sl.student_id = p.id
  WHERE p.role = 'student'
    AND p.status = 'active'
    AND (
      p_batch_id IS NULL OR EXISTS (
        SELECT 1 FROM public.batch_members bm
        WHERE bm.batch_id = p_batch_id AND bm.student_id = p.id AND bm.is_active = TRUE
      )
    )
  ORDER BY period_xp DESC, total_xp DESC, p.display_name ASC
  LIMIT p_limit;
$$;

-- 6. Most Improved leaderboard (current 7d vs previous 7d verified XP)
CREATE OR REPLACE FUNCTION public.get_most_improved_leaderboard(
  p_batch_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 25
)
RETURNS TABLE(
  rank_position BIGINT,
  student_id UUID,
  display_name TEXT,
  avatar_url TEXT,
  current_week_xp BIGINT,
  previous_week_xp BIGINT,
  improvement_delta BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH windows AS (
    SELECT
      xt.student_id,
      COALESCE(SUM(xt.amount) FILTER (WHERE xt.created_at >= NOW() - INTERVAL '7 days'), 0)::BIGINT AS curr_xp,
      COALESCE(SUM(xt.amount) FILTER (WHERE xt.created_at >= NOW() - INTERVAL '14 days' AND xt.created_at < NOW() - INTERVAL '7 days'), 0)::BIGINT AS prev_xp
    FROM public.xp_transactions xt
    GROUP BY xt.student_id
  )
  SELECT
    ROW_NUMBER() OVER (ORDER BY (COALESCE(w.curr_xp, 0) - COALESCE(w.prev_xp, 0)) DESC, COALESCE(w.curr_xp, 0) DESC) AS rank_position,
    p.id AS student_id,
    p.display_name,
    p.avatar_url,
    COALESCE(w.curr_xp, 0) AS current_week_xp,
    COALESCE(w.prev_xp, 0) AS previous_week_xp,
    (COALESCE(w.curr_xp, 0) - COALESCE(w.prev_xp, 0)) AS improvement_delta
  FROM public.profiles p
  LEFT JOIN windows w ON w.student_id = p.id
  WHERE p.role = 'student'
    AND p.status = 'active'
    AND (
      p_batch_id IS NULL OR EXISTS (
        SELECT 1 FROM public.batch_members bm
        WHERE bm.batch_id = p_batch_id AND bm.student_id = p.id AND bm.is_active = TRUE
      )
    )
  ORDER BY improvement_delta DESC, current_week_xp DESC
  LIMIT p_limit;
$$;

-- 7. Supabase Storage bucket for student submissions
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'creative-submissions',
  'creative-submissions',
  FALSE,
  26214400, -- 25 MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'audio/webm', 'audio/mpeg', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Students upload own submission files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'creative-submissions'
  AND (storage.foldername(name))[1] = auth.uid()::TEXT
);

CREATE POLICY "Students read own submission files"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'creative-submissions'
  AND (
    (storage.foldername(name))[1] = auth.uid()::TEXT
    OR public.current_user_role() IN ('trainer', 'admin')
  )
);
