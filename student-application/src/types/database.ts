export type UserRole = "student" | "trainer" | "admin";
export type StudentMode = "offline" | "online" | "hybrid";
export type AccountStatus = "active" | "suspended" | "archived";
export type DifficultyLevel = "beginner" | "intermediate" | "advanced";
export type GameLifecycleState =
  | "not_started"
  | "in_progress"
  | "submitted"
  | "evaluated"
  | "completed";

export type SkillCategory =
  | "observation"
  | "imagination"
  | "visual_thinking"
  | "problem_solving"
  | "originality"
  | "creative_confidence";

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  display_name: string;
  email: string;
  student_mode: StudentMode;
  avatar_url: string | null;
  bio: string;
  status: AccountStatus;
  created_at: string;
  updated_at: string;
}

export interface StudentLevel {
  student_id: string;
  total_xp: number;
  current_level: number;
  level_name: string;
  updated_at: string;
}

export interface StudentStreak {
  student_id: string;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
}

export interface GameRecord {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  template_type: string;
  skill_mapping: SkillCategory[];
  instructions: string;
  base_xp: number;
  estimated_minutes: number;
  evaluation_mode: "auto" | "trainer" | "hybrid";
  is_enabled: boolean;
  config: Record<string, unknown>;
  sort_order: number;
}

export interface MissionRecord {
  id: string;
  activity_id: string | null;
  title: string;
  description: string;
  instructions: string;
  category:
    | "observation"
    | "imagination"
    | "visual_thinking"
    | "problem_solving"
    | "physical_activity"
    | "weekly_challenge";
  difficulty: DifficultyLevel;
  estimated_minutes: number;
  xp_reward: number;
  submission_format: string;
  evaluation_method: "auto" | "trainer";
  deadline: string | null;
  world_number: number | null;
  is_daily: boolean;
  is_published: boolean;
  created_at: string;
}

export interface RubricCriterion {
  criterion: string;
  max: number;
}

export interface LeaderboardEntry {
  rank_position: number;
  student_id: string;
  display_name: string;
  avatar_url: string | null;
  student_mode: StudentMode;
  level_number: number;
  level_name: string;
  period_xp: number;
  total_xp: number;
}
