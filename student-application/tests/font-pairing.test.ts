import { describe, expect, it } from "vitest";
import {
  FONT_BRIEF_RULES,
  PAIRING_FONTS,
  getBriefRule,
  idealChoice,
  parsePairingChoice,
  scoreFontPairing,
} from "@/lib/game-engine/font-pairing";
import { scoreGameAttemptServerSide } from "@/lib/game-engine/scoring";

describe("Font Pairing scoring", () => {
  it("has 10 briefs, each one display font + one text font", () => {
    expect(FONT_BRIEF_RULES).toHaveLength(10);
    for (const b of FONT_BRIEF_RULES) {
      expect(PAIRING_FONTS[b.display].role).toBe("display");
      expect(PAIRING_FONTS[b.text].role).toBe("text");
    }
  });

  it("gives 100 to the ideal pairing and sizes for every brief", () => {
    for (const b of FONT_BRIEF_RULES) {
      expect(scoreFontPairing(b, idealChoice(b)).score).toBe(100);
    }
  });

  it("marks wrong fonts red and loses size points", () => {
    const rule = getBriefRule("luxury-fashion")!;
    const res = scoreFontPairing(rule, {
      heading: { font: "roboto", size: 30, align: "center", tracking: 6, lineHeight: 1.6, gap: 0 },
      sub: { font: "anton", size: 14, align: "right", tracking: 2, lineHeight: 1, gap: 2 },
      para: { font: "bebas-neue", size: 24, align: "center", tracking: 2, lineHeight: 1.1, gap: 60 },
    });
    expect(res.fontOk).toEqual({ heading: false, sub: false, para: false });
    expect(res.score).toBe(0);
    // Every failed check offers a suggestion, and font ideas include the right font
    for (const c of res.checks) expect(c.fixes?.length).toBeGreaterThan(0);
    const headingIdeas = res.checks.find((c) => c.id === "font-heading")!.fixes!.map((f) => f.patch.font);
    expect(headingIdeas).toContain(rule.display);
    expect(headingIdeas).toHaveLength(3);
  });

  it("re-scores server-side from the choice, ignoring any score the browser sends", () => {
    const rule = getBriefRule("tech-startup")!;
    const res = scoreGameAttemptServerSide("font-pairing", "beginner", 30, {
      brief: rule.slug,
      choice: idealChoice(rule),
      clientScore: 3,
    });
    expect(res.score).toBe(100);
    const bad = scoreGameAttemptServerSide("font-pairing", "beginner", 30, { brief: rule.slug, choice: { heading: "x" }, clientScore: 100 });
    expect(bad.score).toBe(0);
    expect(parsePairingChoice({ heading: { font: "comic-sans", size: 40 } })).toBeNull();
  });
});

describe("font pairing basic mode", () => {
  it("grades only the font pair in basic, everything in advanced", async () => {
    const { FONT_BRIEF_RULES, idealChoice, scoreFontPairing } = await import("@/lib/game-engine/font-pairing");
    const { scoreGameAttemptServerSide } = await import("@/lib/game-engine/scoring");
    const rule = FONT_BRIEF_RULES[0];
    const ideal = idealChoice(rule);
    // Right fonts, messy sizes: full marks in Basic, not in Advanced
    const messy = { ...ideal, heading: { ...ideal.heading, size: 20, align: "center" as const } };
    const basic = scoreFontPairing(rule, messy, "basic");
    expect(basic.score).toBe(100);
    expect(basic.checks.every((c) => c.group === "fonts")).toBe(true);
    expect(scoreFontPairing(rule, messy, "advanced").score).toBeLessThan(100);
    expect(scoreGameAttemptServerSide("font-pairing", "beginner", 30, { brief: rule.slug, choice: messy }).score).toBe(100);
    expect(scoreGameAttemptServerSide("font-pairing", "advanced", 30, { brief: rule.slug, choice: messy }).score).toBeLessThan(100);
  });
});
