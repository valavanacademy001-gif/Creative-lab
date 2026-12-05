import { describe, expect, it } from "vitest";
import {
  calculateLevelProgress,
  computeVerifiedGameXp,
  validateRubricScores,
} from "@/lib/gamification/levels";

describe("Level progression thresholds", () => {
  it("maps XP accurately across all 6 academy levels", () => {
    expect(calculateLevelProgress(0)).toMatchObject({ level: 1, name: "Observer", nextLevelXp: 500 });
    expect(calculateLevelProgress(499)).toMatchObject({ level: 1, name: "Observer", xpToNext: 1 });
    expect(calculateLevelProgress(500)).toMatchObject({ level: 2, name: "Thinker" });
    expect(calculateLevelProgress(1500)).toMatchObject({ level: 3, name: "Explorer" });
    expect(calculateLevelProgress(3000)).toMatchObject({ level: 4, name: "Creator" });
    expect(calculateLevelProgress(5000)).toMatchObject({ level: 5, name: "Innovator" });
    expect(calculateLevelProgress(8000)).toMatchObject({
      level: 6,
      name: "Creative Master",
      progressPercent: 100,
      nextLevelXp: null,
    });
  });

  it("clamps negative XP to 0", () => {
    expect(calculateLevelProgress(-150).totalXp).toBe(0);
    expect(calculateLevelProgress(-150).level).toBe(1);
  });
});

describe("Assessment rubric validation", () => {
  it("accepts a valid 100-mark rubric evaluation", () => {
    const res = validateRubricScores({
      Observation: 18,
      Originality: 19,
      "Idea generation": 14,
      "Visual understanding": 13,
      "Problem solving": 15,
      Explanation: 12,
    });
    expect(res.valid).toBe(true);
    expect(res.totalScore).toBe(91);
  });

  it("rejects out-of-range criterion scores", () => {
    const res = validateRubricScores({
      Observation: 25,
      Originality: 15,
      "Idea generation": 10,
      "Visual understanding": 10,
      "Problem solving": 10,
      Explanation: 10,
    });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("Observation");
  });
});

describe("Server-side game XP calculation", () => {
  it("scales XP by difficulty and verified score", () => {
    expect(computeVerifiedGameXp(20, "beginner", 100)).toBe(20);
    expect(computeVerifiedGameXp(20, "intermediate", 100)).toBe(25);
    expect(computeVerifiedGameXp(20, "advanced", 100)).toBe(30);
    expect(computeVerifiedGameXp(20, "beginner", 20)).toBe(5);
  });
});
