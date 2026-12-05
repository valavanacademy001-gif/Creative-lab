import type { RubricCriterion } from "@/types/database";

export interface LevelThreshold {
  level: number;
  name: string;
  minXp: number;
  maxXp: number | null;
  badgeColor: string;
}

export const LEVEL_THRESHOLDS: LevelThreshold[] = [
  { level: 1, name: "Observer", minXp: 0, maxXp: 499, badgeColor: "#64748B" },
  { level: 2, name: "Thinker", minXp: 500, maxXp: 1499, badgeColor: "#0EA5E9" },
  { level: 3, name: "Explorer", minXp: 1500, maxXp: 2999, badgeColor: "#10B981" },
  { level: 4, name: "Creator", minXp: 3000, maxXp: 4999, badgeColor: "#6366F1" },
  { level: 5, name: "Innovator", minXp: 5000, maxXp: 7999, badgeColor: "#F59E0B" },
  { level: 6, name: "Creative Master", minXp: 8000, maxXp: null, badgeColor: "#EC4899" },
];

export const DEFAULT_ASSESSMENT_RUBRIC: RubricCriterion[] = [
  { criterion: "Observation", max: 20 },
  { criterion: "Originality", max: 20 },
  { criterion: "Idea generation", max: 15 },
  { criterion: "Visual understanding", max: 15 },
  { criterion: "Problem solving", max: 15 },
  { criterion: "Explanation", max: 15 },
];

export interface LevelProgressInfo {
  level: number;
  name: string;
  totalXp: number;
  nextLevelXp: number | null;
  nextLevelName: string | null;
  progressPercent: number;
  xpToNext: number;
  badgeColor: string;
}

export function calculateLevelProgress(rawXp: number): LevelProgressInfo {
  const totalXp = Math.max(0, Math.floor(rawXp));
  let current = LEVEL_THRESHOLDS[0];
  let next: LevelThreshold | null = LEVEL_THRESHOLDS[1];

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    const tier = LEVEL_THRESHOLDS[i];
    if (totalXp >= tier.minXp && (tier.maxXp === null || totalXp <= tier.maxXp)) {
      current = tier;
      next = LEVEL_THRESHOLDS[i + 1] ?? null;
      break;
    }
  }

  if (!next) {
    return {
      level: current.level,
      name: current.name,
      totalXp,
      nextLevelXp: null,
      nextLevelName: null,
      progressPercent: 100,
      xpToNext: 0,
      badgeColor: current.badgeColor,
    };
  }

  const span = next.minXp - current.minXp;
  const gainedInTier = totalXp - current.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gainedInTier / span) * 100)));

  return {
    level: current.level,
    name: current.name,
    totalXp,
    nextLevelXp: next.minXp,
    nextLevelName: next.name,
    progressPercent,
    xpToNext: Math.max(0, next.minXp - totalXp),
    badgeColor: current.badgeColor,
  };
}

export function validateRubricScores(
  scores: Record<string, number>,
  rubric: RubricCriterion[] = DEFAULT_ASSESSMENT_RUBRIC
): { valid: boolean; totalScore: number; error?: string } {
  let totalScore = 0;
  for (const item of rubric) {
    const val = scores[item.criterion];
    if (typeof val !== "number" || Number.isNaN(val)) {
      return { valid: false, totalScore: 0, error: `Missing score for ${item.criterion}` };
    }
    if (val < 0 || val > item.max) {
      return {
        valid: false,
        totalScore: 0,
        error: `${item.criterion} score must be between 0 and ${item.max}`,
      };
    }
    totalScore += Math.round(val);
  }
  return { valid: true, totalScore: Math.min(100, totalScore) };
}

export function computeVerifiedGameXp(
  baseXp: number,
  difficulty: "beginner" | "intermediate" | "advanced",
  scorePercent: number
): number {
  const clampedScore = Math.max(0, Math.min(100, scorePercent));
  if (clampedScore < 40) return Math.max(5, Math.round(baseXp * 0.25));
  const multiplier = difficulty === "advanced" ? 1.5 : difficulty === "intermediate" ? 1.25 : 1;
  const performanceScale = 0.6 + (clampedScore / 100) * 0.4;
  return Math.round(baseXp * multiplier * performanceScale);
}
