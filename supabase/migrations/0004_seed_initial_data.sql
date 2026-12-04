-- Creative Lab™ by Valavan Academy
-- Migration 0004: Initial Seed Data (Roles, 8 Initial Games, Levels, Achievements, Worlds, Missions)

-- 1. Roles
INSERT INTO public.roles (name, description, permissions) VALUES
  ('student', 'Creative Mastery Student (Offline or Online)', '["play_games","submit_missions","join_qr","view_own_analytics","view_leaderboards"]'::jsonb),
  ('trainer', 'Academy Creative Trainer', '["manage_assigned_batches","create_activities","generate_qr","evaluate_submissions","award_xp","view_batch_analytics"]'::jsonb),
  ('admin', 'Valavan Academy Super Admin', '["full_access","manage_users","manage_batches","manage_games","manage_xp","manage_achievements","approve_ai","manage_settings"]'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- 2. App Settings
INSERT INTO public.app_settings (key, value, description) VALUES
  ('public_registration_enabled', 'false'::jsonb, 'Controls whether public self-registration is enabled (MVP defaults to academy-controlled)'),
  ('ai_creative_buddy_enabled', 'true'::jsonb, 'Toggles optional AI Creative Buddy for students'),
  ('ai_rate_limit_per_hour', '15'::jsonb, 'Max AI Buddy prompts per student per hour'),
  ('xp_rewards_config', '{
    "mini_game_completion": 20,
    "daily_mission": 100,
    "weekly_challenge": 250,
    "offline_physical_activity": 100,
    "team_competition": 150,
    "final_module_challenge": 500
  }'::jsonb, 'Default XP rewards per activity type')
ON CONFLICT (key) DO NOTHING;

-- 3. Initial 8 Games
INSERT INTO public.games (slug, title, description, category, template_type, skill_mapping, instructions, base_xp, estimated_minutes, evaluation_mode, sort_order, config) VALUES
  (
    'shape-master',
    'Shape Master',
    'Transform random geometric shapes into imaginative objects, characters, or concepts on an interactive canvas.',
    'imagination',
    'shape_master',
    '["imagination","visual_thinking","originality"]'::jsonb,
    'Inspect the generated starter shapes. Draw around, rotate, or combine them on the canvas into a recognizable or surreal concept, then title and explain your creation.',
    20, 5, 'hybrid', 1,
    '{"allow_ai_buddy":true,"canvas_width":640,"canvas_height":420}'::jsonb
  ),
  (
    'word-connect',
    'Word Connect',
    'Bridge two completely unrelated words into one original creative concept or product idea.',
    'lateral_thinking',
    'word_connect',
    '["imagination","problem_solving","originality"]'::jsonb,
    'You are given two unrelated words (e.g., Elephant + Internet). Invent a creative concept, campaign, or product uniting both and explain how it works.',
    20, 4, 'auto', 2,
    '{"min_explanation_chars":40}'::jsonb
  ),
  (
    'visual-detective',
    'Visual Detective',
    'Observe a visual scene under time pressure, then answer sharp memory questions once the image disappears.',
    'observation',
    'visual_detective',
    '["observation","visual_thinking"]'::jsonb,
    'Study the scene carefully before the viewing timer hits zero. When the scene hides, answer all visual detail questions accurately.',
    20, 3, 'auto', 3,
    '{"default_view_seconds":10}'::jsonb
  ),
  (
    'colour-quest',
    'Colour Quest',
    'Master colour harmony, emotion-to-colour psychology, palette creation, and accessible contrast.',
    'colour',
    'colour_quest',
    '["visual_thinking","observation","creative_confidence"]'::jsonb,
    'Complete colour matching, emotion-palette pairing, and contrast challenges to sharpen your visual perception.',
    20, 4, 'auto', 4,
    '{"rounds":4}'::jsonb
  ),
  (
    'font-personality',
    'Font Personality',
    'Match typefaces to brand moods, emotions, and real-world communication scenarios.',
    'typography',
    'font_personality',
    '["visual_thinking","critical_thinking","creative_confidence"]'::jsonb,
    'Compare font specimens side by side and pair the right typography voice with each communication brief.',
    20, 4, 'auto', 5,
    '{"rounds":4}'::jsonb
  ),
  (
    'design-doctor',
    'Design Doctor',
    'Diagnose flawed posters, interfaces, and layouts—identify what fails and prescribe a stronger concept.',
    'critical_thinking',
    'design_doctor',
    '["problem_solving","observation","visual_thinking"]'::jsonb,
    'Examine the flawed design specimen, spot the core layout/hierarchy/contrast issues, explain why it fails, and propose an improved concept.',
    20, 6, 'hybrid', 6,
    '{"min_flaws_selected":2}'::jsonb
  ),
  (
    'story-builder',
    'Story Builder',
    'Arrange three unexpected visual story cards in any order and craft a compelling visual narrative.',
    'storytelling',
    'story_builder',
    '["imagination","originality","creative_confidence"]'::jsonb,
    'Reorder the three visual prompt cards into a narrative sequence, write your connected story, and optionally record a voice pitch.',
    20, 5, 'hybrid', 7,
    '{"allow_audio_note":true}'::jsonb
  ),
  (
    'pattern-breaker',
    'Pattern Breaker',
    'Spot hidden visual and logic rules—then break the pattern with an unexpected yet coherent twist.',
    'pattern',
    'pattern_breaker',
    '["problem_solving","observation","originality"]'::jsonb,
    'Solve the pattern completion stages quickly, then propose an original pattern-breaking continuation.',
    20, 4, 'auto', 8,
    '{"timed":true}'::jsonb
  ),
  (
    'kern-master',
    'Kern Master',
    'Adjust optical letter spacing like a typographer to balance iconic display wordmarks (inspired by Kern Type).',
    'typography',
    'kern_master',
    '["visual_thinking","observation"]'::jsonb,
    'First and last letters are anchored. Select inner letters and shift them until the optical spacing feels balanced.',
    25, 4, 'auto', 9,
    '{"inspired_by":"type.method.ac"}'::jsonb
  ),
  (
    'foney-font',
    'Foney Font',
    'Spot the authentic brand wordmark against subtly altered foney typography imposters.',
    'typography',
    'foney_font',
    '["observation","visual_thinking"]'::jsonb,
    'Compare each pair of studio wordmarks and choose the authentic typeface and proportions.',
    25, 3, 'auto', 10,
    '{"inspired_by":"avark.agency/foney-fonts"}'::jsonb
  ),
  (
    'cant-unsee-ui',
    'Can''t Unsee UI',
    'Compare two interface components side by side and catch subtle padding, radius, and contrast flaws.',
    'critical_thinking',
    'cant_unsee_ui',
    '["observation","problem_solving","visual_thinking"]'::jsonb,
    'Inspect both UI specimens carefully and select the component that follows clean design craft.',
    25, 4, 'auto', 11,
    '{"inspired_by":"uxbundle-design.webflow.io"}'::jsonb
  ),
  (
    'optical-hex-eye',
    'Optical Center & Hex Eye',
    'Test your optical centering instincts and hex colour fluency.',
    'colour',
    'optical_hex_eye',
    '["observation","visual_thinking"]'::jsonb,
    'Judge optical alignment inside geometric containers and match exact hex codes to colour swatches.',
    25, 3, 'auto', 12,
    '{"inspired_by":"uxbundle-design.webflow.io"}'::jsonb
  ),
  (
    'pen-master',
    'Pen Tool Master',
    'Master real-time Bézier curves, anchor handles, and Shift/Alt/Ctrl precision across 60 vector shapes (20 per level).',
    'visual_thinking',
    'pen_master',
    '["visual_thinking","observation","creative_confidence"]'::jsonb,
    'Trace each vector object using the Pen Tool across Beginner, Intermediate, and Advanced levels (20 objects each). Follow the live Shift (angle snap), Alt (split handles), and Ctrl (edit anchor) guides.',
    30, 15, 'auto', 13,
    '{"inspired_by":"bezier.method.ac","objects_per_level":20}'::jsonb
  )
ON CONFLICT (slug) DO NOTHING;

-- 4. Game Levels for each initial game (Beginner, Intermediate, Advanced)
INSERT INTO public.game_levels (game_id, level_number, difficulty, title, time_limit_seconds, xp_reward, passing_score)
SELECT g.id, 1, 'beginner', 'Foundation Warmup', 180, 20, 60 FROM public.games g
ON CONFLICT (game_id, level_number) DO NOTHING;

INSERT INTO public.game_levels (game_id, level_number, difficulty, title, time_limit_seconds, xp_reward, passing_score)
SELECT g.id, 2, 'intermediate', 'Studio Sprint', 120, 30, 70 FROM public.games g
ON CONFLICT (game_id, level_number) DO NOTHING;

INSERT INTO public.game_levels (game_id, level_number, difficulty, title, time_limit_seconds, xp_reward, passing_score)
SELECT g.id, 3, 'advanced', 'Mastery Challenge', 90, 40, 80 FROM public.games g
ON CONFLICT (game_id, level_number) DO NOTHING;

-- 5. Achievements (10 PRD examples)
INSERT INTO public.achievements (code, title, description, badge_icon, badge_color, xp_bonus, unlock_condition) VALUES
  ('first-mission', 'First Mission Completed', 'Complete and earn approval on your very first creative mission.', 'flag', '#10B981', 25, '{"type":"missions_approved","threshold":1}'::jsonb),
  ('observation-expert', 'Observation Expert', 'Complete 3 observation challenges with strong detail recall.', 'eye', '#0EA5E9', 50, '{"type":"category_games","category":"observation","threshold":3}'::jsonb),
  ('idea-machine', 'Idea Machine', 'Complete 5 imagination and lateral-thinking games.', 'lightbulb', '#F59E0B', 50, '{"type":"games_completed","threshold":5}'::jsonb),
  ('seven-day-streak', 'Seven-Day Streak', 'Practice your creative thinking 7 days in a row.', 'flame', '#EF4444', 100, '{"type":"streak_days","threshold":7}'::jsonb),
  ('creative-challenger', 'Creative Challenger', 'Reach 1,000 total verified XP across games and missions.', 'zap', '#8B5CF6', 50, '{"type":"total_xp","threshold":1000}'::jsonb),
  ('colour-explorer', 'Colour Explorer', 'Master Colour Quest challenges.', 'palette', '#EC4899', 40, '{"type":"category_games","category":"colour","threshold":2}'::jsonb),
  ('typography-detective', 'Typography Detective', 'Master Font Personality typography challenges.', 'type', '#6366F1', 40, '{"type":"category_games","category":"typography","threshold":2}'::jsonb),
  ('team-player', 'Team Player', 'Complete 3 approved missions across your batch.', 'users', '#14B8A6', 50, '{"type":"missions_approved","threshold":3}'::jsonb),
  ('weekly-champion', 'Weekly Champion', 'Reach 3,000 XP to become a Creator.', 'trophy', '#F97316', 100, '{"type":"total_xp","threshold":3000}'::jsonb),
  ('creative-master', 'Creative Master', 'Earn 8,000+ XP and reach the highest Creative Lab rank.', 'crown', '#EAB308', 250, '{"type":"total_xp","threshold":8000}'::jsonb)
ON CONFLICT (code) DO NOTHING;

-- 6. Starter Missions (including PRD Monday Observation Day & 30 Uses Challenge)
INSERT INTO public.missions (title, description, instructions, category, difficulty, estimated_minutes, xp_reward, submission_format, evaluation_method, world_number, is_daily, is_published) VALUES
  (
    '30 Uses Challenge',
    'How many different uses can you imagine for an ordinary paper cup?',
    'Brainstorm as many original, unexpected, and practical uses for a plain paper cup. Aim for 30 distinct ideas across utility, art, engineering, and play.',
    'imagination', 'beginner', 15, 100, 'text', 'trainer', 2, TRUE, TRUE
  ),
  (
    'Monday – Observation Day',
    'Photograph five interesting visual designs around you and break down why they work.',
    'Capture 5 real-world visual designs (signage, packaging, posters, architecture, everyday objects). Explain: 1) What caught your attention? 2) What makes the design interesting? 3) What would you improve?',
    'observation', 'beginner', 20, 100, 'mixed', 'trainer', 1, TRUE, TRUE
  ),
  (
    'Weekly Creative Challenge: Reimagine the Classroom Desk',
    'Redesign an everyday learning space object for maximum focus and playful collaboration.',
    'Sketch or photograph a prototype/concept of a smarter creative desk, and explain 3 pain points it solves.',
    'weekly_challenge', 'intermediate', 35, 250, 'mixed', 'trainer', 6, FALSE, TRUE
  )
ON CONFLICT DO NOTHING;

-- 7. Six Creative Quest Map Worlds
INSERT INTO public.learning_resources (world_number, world_title, title, description, resource_type, required_xp, is_published) VALUES
  (1, 'Observation Universe', 'Learning to Notice Details', 'Train your eyes to spot visual hierarchy, lighting, texture, and hidden patterns around you.', 'guide', 0, TRUE),
  (2, 'Imagination Galaxy', 'Divergent Thinking Sprint', 'Break mental autopilot and generate 10x more original concepts before judging them.', 'prompt_pack', 500, TRUE),
  (3, 'Thinking Dimension', 'Lateral Connections Lab', 'Combine unrelated domains to invent fresh products, metaphors, and stories.', 'guide', 1500, TRUE),
  (4, 'Visual Intelligence', 'Colour, Type & Composition', 'Understand how visual contrast, colour psychology, and typography carry emotion.', 'guide', 3000, TRUE),
  (5, 'Creative Experimentation', 'Rapid Concept Prototyping', 'Test bold visual hypotheses through sketches, storyboards, and critiques.', 'prompt_pack', 5000, TRUE),
  (6, 'Innovation Arena', 'Final Boss: Real-World Brief', 'Apply observation, imagination, and visual craft to solve an authentic creative brief.', 'boss_challenge', 8000, TRUE)
ON CONFLICT DO NOTHING;
