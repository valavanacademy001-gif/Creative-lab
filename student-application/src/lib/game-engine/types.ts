import type { DifficultyLevel, GameLifecycleState, SkillCategory } from "@/types/database";

export interface GameComponentProps {
  gameSlug: string;
  difficulty: DifficultyLevel;
  timeRemainingSeconds: number | null;
  onSubmitAttempt: (payload: Record<string, unknown>) => Promise<void>;
  submitting: boolean;
  /** Optional sub-level picked before the session starts (e.g. one Layout Fixer poster). */
  variant?: string;
  /** The attempt has been graded (the game may keep showing its result view). */
  finished?: boolean;
}

export interface GameRegistryItem {
  slug: string;
  title: string;
  description: string;
  category: string;
  templateType: string;
  skillMapping: SkillCategory[];
  instructions: string;
  baseXp: number;
  evaluationMode: "auto" | "trainer" | "hybrid";
  timeLimitsSeconds: Record<DifficultyLevel, number>;
}

export interface GameLifecycleInfo {
  sessionId: string | null;
  state: GameLifecycleState;
  difficulty: DifficultyLevel;
  score: number | null;
  xpAwarded: number | null;
  feedback: string | null;
  duplicatePrevented?: boolean;
}
