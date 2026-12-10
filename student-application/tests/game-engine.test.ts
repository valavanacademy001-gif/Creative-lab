import { describe, expect, it } from "vitest";
import {
  ALL_GAME_DEFINITIONS,
  GAME_REGISTRY,
  getRegisteredGameBySlug,
  isParkedGameSlug,
} from "@/lib/game-engine/registry";
import {
  BEZIER_LEVELS,
  computeBezierDemoFrame,
  evaluateBezierDrawing,
} from "@/lib/game-engine/bezier-levels";
import { KERN_LEVELS, evaluateKernStage } from "@/lib/game-engine/kern-levels";
import { scoreGameAttemptServerSide } from "@/lib/game-engine/scoring";

describe("Creative Game Engine registry & server scoring", () => {
  it("scores Layout Fixer from the average poster marks", () => {
    const res = scoreGameAttemptServerSide("layout-fixer", "beginner", 30, {
      averageScore: 82,
      postersDone: 2,
      totalPosters: 4,
    });
    expect(res.score).toBe(82);
  });

  it("scores the Pen Tool photo cut-out directly from its marks", () => {
    const res = scoreGameAttemptServerSide("pen-master", "advanced", 30, {
      mode: "photo-cutout",
      photoMarks: 87,
    });
    expect(res.score).toBe(87);
    const clamped = scoreGameAttemptServerSide("pen-master", "advanced", 30, {
      mode: "photo-cutout",
      photoMarks: 250,
    });
    expect(clamped.score).toBe(100);
  });

  it("shows only the active games, Pen Tool first, and keeps the rest parked", () => {
    expect(GAME_REGISTRY.map((g) => g.slug)).toEqual(["pen-master", "kern-master", "font-pairing", "color-combo", "layout-fixer"]);
    expect(getRegisteredGameBySlug("pen-master")?.title).toBe("Pen Tool Master");
    expect(getRegisteredGameBySlug("kern-master")?.title).toBe("Kern Master");
    // Parked games are hidden from students but their definitions are kept
    expect(getRegisteredGameBySlug("shape-master")).toBeUndefined();
    expect(isParkedGameSlug("shape-master")).toBe(true);
    expect(isParkedGameSlug("kern-master")).toBe(false);
  });

  it("keeps all 16 game definitions with unique slugs", () => {
    expect(ALL_GAME_DEFINITIONS).toHaveLength(16);
    expect(new Set(ALL_GAME_DEFINITIONS.map((g) => g.slug)).size).toBe(16);
  });

  it("scores Visual Detective answers deterministically server-side", () => {
    const perfect = scoreGameAttemptServerSide("visual-detective", "beginner", 20, {
      answers: { "vd-1": 0, "vd-2": 1, "vd-3": 3, "vd-4": 0 },
    });
    expect(perfect.score).toBe(100);
    expect(perfect.xpAwarded).toBe(20);
    expect(perfect.evaluationStatus).toBe("auto_scored");

    const half = scoreGameAttemptServerSide("visual-detective", "beginner", 20, {
      answers: { "vd-1": 0, "vd-2": 0, "vd-3": 3, "vd-4": 2 },
    });
    expect(half.score).toBe(50);
  });

  it("scores Word Connect lateral connections and boosts for using both anchor words", () => {
    const result = scoreGameAttemptServerSide("word-connect", "intermediate", 20, {
      wordA: "Elephant",
      wordB: "Internet",
      angle: "Product Invention",
      conceptTitle: "Elephant Internet Mesh",
      explanation:
        "An elephant-inspired low-frequency mesh internet relay network helping wildlife reserves stay connected.",
    });
    expect(result.score).toBe(100);
    expect(result.xpAwarded).toBe(25);
  });

  it("scores all remaining games including Kern Master, Foney Font, Can't Unsee UI & Optical Hex Eye", () => {
    const shapeRes = scoreGameAttemptServerSide("shape-master", "beginner", 20, {
      conceptTitle: "Rocket Owl",
      explanation: "Combines a triangle beak and circle body into a night explorer.",
      shapeCount: 3,
      drawingDataUrl: "data:image/png;base64,abc",
    });
    expect(shapeRes.score).toBe(100);

    const colourRes = scoreGameAttemptServerSide("colour-quest", "beginner", 20, {
      answers: { "cq-emotion-1": 0, "cq-contrast-1": 0, "cq-harmony-1": 0, "cq-emotion-2": 0 },
      customPalette: ["#111111", "#222222", "#333333"],
    });
    expect(colourRes.score).toBe(100);

    const fontRes = scoreGameAttemptServerSide("font-personality", "beginner", 20, {
      answers: { "fp-1": 0, "fp-2": 0, "fp-3": 0, "fp-4": 0 },
    });
    expect(fontRes.score).toBe(100);

    const docRes = scoreGameAttemptServerSide("design-doctor", "beginner", 20, {
      selectedFlaws: ["low-contrast", "no-hierarchy", "cramped-spacing", "too-many-fonts"],
      diagnosis: "Low yellow-on-yellow contrast and zero hierarchy hide key event details.",
      redesignConcept: "Use a dark slate canvas with high-contrast headline and clear CTA button.",
    });
    expect(docRes.score).toBe(98);

    const storyRes = scoreGameAttemptServerSide("story-builder", "beginner", 20, {
      orderedCards: ["c1", "c2", "c3"],
      storyText:
        "Finding the brass key inside the puddle led Maya up to the rooftop observatory just in time to catch the midnight paper lantern train across the city skyline.",
      hasAudioNote: true,
    });
    expect(storyRes.score).toBe(100);

    const patternRes = scoreGameAttemptServerSide("pattern-breaker", "advanced", 20, {
      answers: { "pb-1": 0, "pb-2": 0, "pb-3": 0 },
      creativeTwist: "A dotted balloon popping into confetti triangles.",
    });
    expect(patternRes.score).toBe(100);

    const kernRes = scoreGameAttemptServerSide("kern-master", "beginner", 25, {
      offsets: {
        "km-wave": [0, -4, -4, 0],
        "km-type": [0, -5, 2, 0],
        "km-bold": [0, 0, -2, 0],
      },
    });
    expect(kernRes.score).toBe(100);
    expect(kernRes.xpAwarded).toBe(25);

    const foneyRes = scoreGameAttemptServerSide("foney-font", "beginner", 25, {
      answers: { "ff-1": "A", "ff-2": "B", "ff-3": "A", "ff-4": "B" },
    });
    expect(foneyRes.score).toBe(100);

    const cantUnseeRes = scoreGameAttemptServerSide("cant-unsee-ui", "beginner", 25, {
      answers: { "cu-1": "A", "cu-2": "B", "cu-3": "A", "cu-4": "B" },
    });
    expect(cantUnseeRes.score).toBe(100);

    const opticalHexRes = scoreGameAttemptServerSide("optical-hex-eye", "beginner", 25, {
      answers: { "oh-1": 0, "oh-2": 0, "oh-3": 0, "oh-4": 1 },
    });
    expect(opticalHexRes.score).toBe(100);

    const penRes = scoreGameAttemptServerSide("pen-master", "advanced", 30, {
      completedCount: 20,
      totalObjects: 20,
      averageAccuracy: 95,
    });
    expect(penRes.score).toBe(98);
    expect(penRes.xpAwarded).toBeGreaterThan(30);
  });

  it("provides 20 progressive vector shapes per difficulty level in Pen Tool Master", () => {
    expect(BEZIER_LEVELS.beginner).toHaveLength(20);
    expect(BEZIER_LEVELS.intermediate).toHaveLength(20);
    expect(BEZIER_LEVELS.advanced).toHaveLength(20);

    const firstStage = BEZIER_LEVELS.beginner[0];
    const exactMatch = evaluateBezierDrawing(
      firstStage,
      firstStage.nodes.map((n) => ({
        x: n.x,
        y: n.y,
        inHandle: n.inHandle ?? null,
        outHandle: n.outHandle ?? null,
        broken: n.kind === "broken",
      })),
      firstStage.closed,
    );
    expect(exactMatch.accuracy).toBe(100);
    expect(exactMatch.completed).toBe(true);

    const heartStage = BEZIER_LEVELS.intermediate[1];
    const startFrame = computeBezierDemoFrame(heartStage, 120);
    expect(startFrame.done).toBe(false);
    expect(startFrame.badgeText).toBe("START HERE");

    const altSplitFrame = computeBezierDemoFrame(heartStage, 950);
    expect(altSplitFrame.done).toBe(false);
    expect(altSplitFrame.activeModifier).toBe("alt");

    const finishedFrame = computeBezierDemoFrame(heartStage, 99999);
    expect(finishedFrame.done).toBe(true);
  });

  it("provides 10 progressive wordmarks per level and stage evaluation in Kern Master", () => {
    expect(KERN_LEVELS.beginner).toHaveLength(10);
    expect(KERN_LEVELS.intermediate).toHaveLength(10);
    expect(KERN_LEVELS.advanced).toHaveLength(10);

    const wave = KERN_LEVELS.beginner[0];
    const perfect = evaluateKernStage(wave, wave.targetOffsets);
    expect(perfect.accuracy).toBe(100);
    expect(perfect.passed).toBe(true);

    const off = evaluateKernStage(wave, wave.initialOffsets);
    expect(off.passed).toBe(false);

    const studioBeginnerOffsets = Object.fromEntries(
      KERN_LEVELS.beginner.map((s) => [s.id, s.targetOffsets])
    );
    const fullBeginner = scoreGameAttemptServerSide("kern-master", "beginner", 25, {
      completedCount: 10,
      totalWords: 10,
      offsets: studioBeginnerOffsets,
    });
    expect(fullBeginner.score).toBe(100);
    expect(fullBeginner.xpAwarded).toBe(25);
  });
});
