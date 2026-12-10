import { describe, expect, it } from "vitest";
import {
  COLOR_PAIRS,
  COMBO_ROUNDS,
  QUIZ_QUESTIONS,
  contrastRatio,
  correctFills,
  getComboRound,
  getPair,
  scoreComboPayload,
  scorePoster,
  scoreQuiz,
} from "@/lib/game-engine/color-combo";
import { scoreGameAttemptServerSide } from "@/lib/game-engine/scoring";

describe("Color Combo rules", () => {
  it("only uses readable colour pairs and accents", () => {
    for (const p of COLOR_PAIRS) expect(contrastRatio(p.bg, p.fg)).toBeGreaterThanOrEqual(3);
    // Variety: no repeated base colours
    expect(new Set(COLOR_PAIRS.map((p) => p.bg)).size).toBe(COLOR_PAIRS.length);
    for (const r of COMBO_ROUNDS) {
      if (r.poster?.accent) expect(contrastRatio(getPair(r.poster.pairId).bg, r.poster.accent)).toBeGreaterThanOrEqual(3);
    }
  });

  it("gives every quiz question 4 different options with exactly one readable answer", () => {
    expect(QUIZ_QUESTIONS).toHaveLength(COLOR_PAIRS.length);
    for (const q of QUIZ_QUESTIONS) {
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
      for (const o of q.options) if (o !== q.answer) expect(contrastRatio(o, q.given)).toBeLessThan(1.7);
    }
  });

  it("scores posters, accepting a swapped background and text colour", () => {
    const round = getComboRound("hard-1")!;
    expect(scorePoster(round, correctFills(round.poster!)).score).toBe(100);
    expect(scorePoster(round, correctFills(round.poster!, true)).score).toBe(100);
    const bad = scorePoster(round, { bg: "#4B5563", title: "#4B5563" });
    expect(bad.score).toBe(0);
    expect(bad.wrong).toEqual(["bg", "title"]);
  });

  it("gives every poster its own layout and a perfect answer", () => {
    const posters = COMBO_ROUNDS.filter((r) => r.poster);
    expect(new Set(posters.map((r) => r.poster!.layout)).size).toBe(posters.length);
    for (const r of posters) expect(scorePoster(r, correctFills(r.poster!)).score).toBe(100);
    // Bubble layout: the light colour is the background, the dark base fills the bubble
    const bubble = posters.find((r) => r.poster!.layout === "bubble")!;
    const f = correctFills(bubble.poster!);
    expect(f.bg).toBe(getPair(bubble.poster!.pairId).fg.toUpperCase());
    expect(f.shape).toBe(getPair(bubble.poster!.pairId).bg.toUpperCase());
  });

  it("scores quiz answers and re-scores payloads on the server", () => {
    const round = getComboRound("easy-1")!;
    const answers = Object.fromEntries(round.questions!.map((id) => [id, QUIZ_QUESTIONS.find((q) => q.id === id)!.answer]));
    expect(scoreQuiz(round, answers).score).toBe(100);
    expect(scoreComboPayload({ round: "easy-1", answers, clientScore: 0 }).score).toBe(100);
    const res = scoreGameAttemptServerSide("color-combo", "advanced", 30, { round: "medium-1", fills: { bg: "javascript:" }, clientScore: 100 });
    expect(res.score).toBe(0);
  });
});
