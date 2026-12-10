import type { DifficultyLevel, SkillCategory } from "@/types/database";
import { computeVerifiedGameXp } from "@/lib/gamification/levels";
import { evaluateKernStage, KERN_LEVELS } from "./kern-levels";
import { getBriefRule, parsePairingChoice, scoreFontPairing } from "./font-pairing";
import { scoreComboPayload } from "./color-combo";

export interface VerifiedScoreResult {
  score: number;
  maxScore: number;
  xpAwarded: number;
  evaluationStatus: "auto_scored" | "pending_review";
  feedback: string;
  skillDeltas: Array<{ skill: SkillCategory; score: number }>;
}

// Server-side question keys for deterministic validation
export const VISUAL_DETECTIVE_SCENES = [
  {
    id: "studio-desk",
    title: "The Designer's Studio Desk",
    questions: [
      {
        id: "vd-1",
        prompt: "What colour was the coffee mug on the desk?",
        options: ["Amber Yellow", "Crimson Red", "Mint Green", "Cobalt Blue"],
        correctIndex: 0,
      },
      {
        id: "vd-2",
        prompt: "How many geometric sticky notes were pinned above the monitor?",
        options: ["2", "3", "4", "5"],
        correctIndex: 1,
      },
      {
        id: "vd-3",
        prompt: "Which tool sat to the left of the sketchbook?",
        options: ["Paintbrush", "Compass Divider", "Camera", "Ruler"],
        correctIndex: 3,
      },
      {
        id: "vd-4",
        prompt: "What time did the wall clock show?",
        options: ["3:00", "6:00", "9:00", "12:00"],
        correctIndex: 0,
      },
    ],
  },
];

export const COLOUR_QUEST_CHALLENGES = [
  {
    id: "cq-emotion-1",
    prompt: "Which colour palette best communicates 'Calm Eco-Wellness'?",
    options: ["Sage Green + Warm Sand", "Neon Magenta + Jet Black", "Crimson + Electric Yellow", "Bright Cyan + Hot Pink"],
    correctIndex: 0,
  },
  {
    id: "cq-contrast-1",
    prompt: "Which text + background pair provides the highest accessible contrast?",
    options: ["#0F172A text on #F8FAFC", "#94A3B8 text on #E2E8F0", "#FDE047 text on #FFFFFF", "#6366F1 text on #4338CA"],
    correctIndex: 0,
  },
  {
    id: "cq-harmony-1",
    prompt: "What colour sits directly opposite Blue (#2563EB) as its complement on a standard RYB/digital wheel?",
    options: ["Warm Orange", "Forest Green", "Deep Violet", "Cool Teal"],
    correctIndex: 0,
  },
  {
    id: "cq-emotion-2",
    prompt: "Which accent pair conveys high-energy urgency for a flash sprint timer?",
    options: ["Amber + Coral Red", "Slate Grey + Lavender", "Olive + Cream", "Sky Blue + Ivory"],
    correctIndex: 0,
  },
];

export const FONT_PERSONALITY_CHALLENGES = [
  {
    id: "fp-1",
    prompt: "A heritage luxury watch brand wants timeless prestige and editorial authority. Which typeface family fits best?",
    options: ["High-contrast Classic Serif", "Rounded Bubble Display", "Pixel Arcade Mono", "Brush Marker Script"],
    correctIndex: 0,
  },
  {
    id: "fp-2",
    prompt: "A fintech analytics dashboard needs crystal-clear tabular numbers and neutral UI readability.",
    options: ["Clean Geometric Sans + Monospace Numerals", "Ornate Blackletter", "Handwritten Chalk", "Condensed Poster Woodcut"],
    correctIndex: 0,
  },
  {
    id: "fp-3",
    prompt: "A youth street-art festival poster needs bold, rebellious impact from across the street.",
    options: ["Heavy Expressive Display", "Ultra-Thin Hairline Serif", "Legal Document Times", "Formal Calligraphy"],
    correctIndex: 0,
  },
  {
    id: "fp-4",
    prompt: "A children's creative storytelling app needs warmth, friendliness, and effortless legibility.",
    options: ["Soft Humanist Rounded Sans", "Sharp Industrial Stencil", "Gothic Condensed", "Tiny All-Caps Mono"],
    correctIndex: 0,
  },
];

export const DESIGN_DOCTOR_FLAWS = [
  { id: "low-contrast", label: "Low text-to-background contrast reduces readability" },
  { id: "no-hierarchy", label: "Missing visual hierarchy (headline, subhead, CTA same weight)" },
  { id: "cramped-spacing", label: "Insufficient breathing room / cramped margins" },
  { id: "too-many-fonts", label: "Clashing decorative fonts compete for attention" },
  { id: "buried-cta", label: "Primary call-to-action is visually hidden or misaligned" },
];

export const PATTERN_BREAKER_PUZZLES = [
  {
    id: "pb-1",
    sequence: "2, 6, 12, 20, 30, ?",
    options: ["42", "36", "40", "44"],
    correctIndex: 0,
  },
  {
    id: "pb-2",
    sequence: "Circle(1) -> Triangle(3) -> Square(4) -> Pentagon(5) -> ?",
    options: ["Hexagon(6)", "Octagon(8)", "Diamond(4)", "Star(10)"],
    correctIndex: 0,
  },
  {
    id: "pb-3",
    sequence: "A1, C3, F6, J10, ?",
    options: ["O15", "M13", "N14", "P16"],
    correctIndex: 0,
  },
];

export const KERN_MASTER_WORDS = KERN_LEVELS.beginner.slice(0, 3);

export const FONEY_FONT_ROUNDS = [
  {
    id: "ff-1",
    wordmark: "STUDIO NOVA",
    brandBrief: "Which wordmark uses the authentic geometric grotesque logotype?",
    category: "Design Studio",
    correctSide: "A" as const,
    optionA: { className: "font-display font-extrabold tracking-[0.14em] uppercase text-[#18181B] dark:text-white" },
    optionB: { className: "font-serif italic font-normal tracking-tighter uppercase text-[#18181B] dark:text-white" },
  },
  {
    id: "ff-2",
    wordmark: "VOGUE PRESS",
    brandBrief: "Spot the true high-fashion editorial serif masthead:",
    category: "Editorial",
    correctSide: "B" as const,
    optionA: { className: "font-mono font-bold tracking-[0.22em] text-[#18181B] dark:text-white" },
    optionB: { className: "font-serif font-semibold tracking-[0.18em] text-[#18181B] dark:text-white" },
  },
  {
    id: "ff-3",
    wordmark: "HYPERGRID",
    brandBrief: "Identify the genuine minimalist Swiss tech identity:",
    category: "Tech Brand",
    correctSide: "A" as const,
    optionA: { className: "font-sans font-black tracking-tight text-[#18181B] dark:text-white" },
    optionB: { className: "font-serif font-light tracking-[0.28em] text-[#18181B] dark:text-white" },
  },
  {
    id: "ff-4",
    wordmark: "CODE CRAFT",
    brandBrief: "Choose the authentic developer tooling wordmark:",
    category: "Dev Tool",
    correctSide: "B" as const,
    optionA: { className: "font-serif italic font-bold tracking-widest text-[#18181B] dark:text-white" },
    optionB: { className: "font-mono font-bold tracking-tight text-[#18181B] dark:text-white" },
  },
];

export const CANT_UNSEE_ROUNDS = [
  {
    id: "cu-1",
    prompt: "Which Primary CTA Button has proper optical padding & contrast?",
    specimenA: "btn-clean",
    specimenB: "btn-flawed",
    correctSide: "A" as const,
  },
  {
    id: "cu-2",
    prompt: "Which Studio Card uses consistent outer/inner spacing & border radius?",
    specimenA: "card-flawed",
    specimenB: "card-clean",
    correctSide: "B" as const,
  },
  {
    id: "cu-3",
    prompt: "Which Warning Banner passes accessible contrast & icon alignment?",
    specimenA: "alert-clean",
    specimenB: "alert-flawed",
    correctSide: "A" as const,
  },
  {
    id: "cu-4",
    prompt: "Which User Row maintains clean visual hierarchy & vertical alignment?",
    specimenA: "row-flawed",
    specimenB: "row-clean",
    correctSide: "B" as const,
  },
];

export const OPTICAL_HEX_CHALLENGES = [
  {
    id: "oh-1",
    kind: "optical_center" as const,
    visual: "circle_off" as const,
    prompt: "Is the orange dot optically centered inside the square frame?",
    options: [
      { label: "Off-Center (Shifted top-right)", swatchHex: null },
      { label: "Perfectly Centered", swatchHex: null },
    ],
    correctIndex: 0,
  },
  {
    id: "oh-2",
    kind: "optical_center" as const,
    visual: "play_optical" as const,
    prompt: "This Play icon is nudged +3px right so its triangle weight looks balanced. Is it optically centered?",
    options: [
      { label: "Yes — Optically Centered", swatchHex: null },
      { label: "No — Looks Broken", swatchHex: null },
    ],
    correctIndex: 0,
  },
  {
    id: "oh-3",
    kind: "hex_match" as const,
    targetHex: "#F47A42",
    prompt: "Match the Studio Vermilion Orange hex code (#F47A42):",
    options: [
      { label: "Swatch A", swatchHex: "#F47A42" },
      { label: "Swatch B", swatchHex: "#DCF966" },
      { label: "Swatch C", swatchHex: "#EC4899" },
      { label: "Swatch D", swatchHex: "#3B82F6" },
    ],
    correctIndex: 0,
  },
  {
    id: "oh-4",
    kind: "hex_match" as const,
    targetHex: "#FCE4D4",
    prompt: "Match the Studio Ice Blue hex code (#FCE4D4):",
    options: [
      { label: "Swatch A", swatchHex: "#FEF08A" },
      { label: "Swatch B", swatchHex: "#FCE4D4" },
      { label: "Swatch C", swatchHex: "#D1FAE5" },
      { label: "Swatch D", swatchHex: "#E9D5FF" },
    ],
    correctIndex: 1,
  },
];

export function scoreGameAttemptServerSide(
  slug: string,
  difficulty: DifficultyLevel,
  baseXp: number,
  payload: Record<string, unknown>
): VerifiedScoreResult {
  switch (slug) {
    case "shape-master": {
      const title = String(payload.conceptTitle ?? "").trim();
      const explanation = String(payload.explanation ?? "").trim();
      const hasDrawing = typeof payload.drawingDataUrl === "string" && payload.drawingDataUrl.startsWith("data:image/");
      const shapeCount = Number(payload.shapeCount ?? 0);
      let score = 30;
      if (hasDrawing) score += 30;
      if (shapeCount >= 2) score += 10;
      if (title.length >= 3) score += 15;
      if (explanation.length >= 25) score += 15;
      score = Math.min(100, score);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "pending_review",
        feedback: "Artwork & concept saved! Base completion XP credited; trainer can award bonus rubric points.",
        skillDeltas: [
          { skill: "imagination", score },
          { skill: "visual_thinking", score },
          { skill: "originality", score: Math.max(50, score - 5) },
        ],
      };
    }

    case "word-connect": {
      const conceptTitle = String(payload.conceptTitle ?? "").trim();
      const explanation = String(payload.explanation ?? "").trim();
      const angle = String(payload.angle ?? "").trim();
      const wordA = String(payload.wordA ?? "").toLowerCase();
      const wordB = String(payload.wordB ?? "").toLowerCase();
      const combinedLower = `${conceptTitle} ${explanation}`.toLowerCase();
      let score = 20;
      if (conceptTitle.length >= 4) score += 20;
      if (explanation.length >= 40) score += 25;
      if (explanation.length >= 90) score += 10;
      if (wordA && combinedLower.includes(wordA)) score += 10;
      if (wordB && combinedLower.includes(wordB)) score += 10;
      if (angle.length >= 3) score += 5;
      score = Math.min(100, score);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback:
          score >= 80
            ? "Strong lateral synthesis connecting both unrelated concepts!"
            : "Good start! Push your explanation further to clearly link both anchor words.",
        skillDeltas: [
          { skill: "imagination", score },
          { skill: "problem_solving", score: Math.max(50, score - 5) },
          { skill: "originality", score },
        ],
      };
    }

    case "visual-detective": {
      const answers = (payload.answers ?? {}) as Record<string, number>;
      const qs = VISUAL_DETECTIVE_SCENES[0].questions;
      let correct = 0;
      for (const q of qs) {
        if (answers[q.id] === q.correctIndex) correct++;
      }
      const score = Math.round((correct / qs.length) * 100);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: `You recalled ${correct} of ${qs.length} visual scene details accurately.`,
        skillDeltas: [
          { skill: "observation", score },
          { skill: "visual_thinking", score },
        ],
      };
    }

    case "colour-quest": {
      const answers = (payload.answers ?? {}) as Record<string, number>;
      let correct = 0;
      for (const q of COLOUR_QUEST_CHALLENGES) {
        if (answers[q.id] === q.correctIndex) correct++;
      }
      const customPalette = Array.isArray(payload.customPalette) ? payload.customPalette : [];
      const paletteBonus = customPalette.length >= 3 ? 10 : 0;
      const score = Math.min(100, Math.round((correct / COLOUR_QUEST_CHALLENGES.length) * 90) + paletteBonus);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: `Matched ${correct}/${COLOUR_QUEST_CHALLENGES.length} colour perception challenges + custom palette.`,
        skillDeltas: [
          { skill: "visual_thinking", score },
          { skill: "observation", score },
        ],
      };
    }

    case "font-personality": {
      const answers = (payload.answers ?? {}) as Record<string, number>;
      let correct = 0;
      for (const q of FONT_PERSONALITY_CHALLENGES) {
        if (answers[q.id] === q.correctIndex) correct++;
      }
      const score = Math.round((correct / FONT_PERSONALITY_CHALLENGES.length) * 100);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: `Paired ${correct}/${FONT_PERSONALITY_CHALLENGES.length} typography voices with their communication briefs.`,
        skillDeltas: [
          { skill: "visual_thinking", score },
          { skill: "creative_confidence", score },
        ],
      };
    }

    case "design-doctor": {
      const selectedFlaws = Array.isArray(payload.selectedFlaws)
        ? payload.selectedFlaws.map(String)
        : [];
      const diagnosis = String(payload.diagnosis ?? "").trim();
      const redesignConcept = String(payload.redesignConcept ?? "").trim();
      const validIds = new Set(DESIGN_DOCTOR_FLAWS.map((f) => f.id));
      const matched = selectedFlaws.filter((id) => validIds.has(id)).length;
      let score = Math.min(50, matched * 12);
      if (diagnosis.length >= 30) score += 25;
      if (redesignConcept.length >= 30) score += 25;
      score = Math.min(100, score);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "pending_review",
        feedback: `Diagnosed ${matched} critical design flaws and proposed a redesign prescription.`,
        skillDeltas: [
          { skill: "problem_solving", score },
          { skill: "observation", score },
          { skill: "visual_thinking", score },
        ],
      };
    }

    case "story-builder": {
      const storyText = String(payload.storyText ?? "").trim();
      const orderedCards = Array.isArray(payload.orderedCards) ? payload.orderedCards : [];
      let score = 20;
      if (orderedCards.length === 3) score += 20;
      if (storyText.length >= 60) score += 35;
      if (storyText.length >= 140) score += 15;
      if (payload.hasAudioNote) score += 10;
      score = Math.min(100, score);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "pending_review",
        feedback: "Narrative sequence submitted! Trainers can review your storytelling arc in detail.",
        skillDeltas: [
          { skill: "imagination", score },
          { skill: "originality", score },
          { skill: "creative_confidence", score },
        ],
      };
    }

    case "pattern-breaker": {
      const answers = (payload.answers ?? {}) as Record<string, number>;
      const creativeTwist = String(payload.creativeTwist ?? "").trim();
      let correct = 0;
      for (const p of PATTERN_BREAKER_PUZZLES) {
        if (answers[p.id] === p.correctIndex) correct++;
      }
      const puzzlePart = Math.round((correct / PATTERN_BREAKER_PUZZLES.length) * 70);
      const twistPart = creativeTwist.length >= 20 ? 30 : creativeTwist.length >= 5 ? 15 : 0;
      const score = Math.min(100, puzzlePart + twistPart);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: `Solved ${correct}/${PATTERN_BREAKER_PUZZLES.length} pattern sequences + pattern-breaking twist.`,
        skillDeltas: [
          { skill: "problem_solving", score },
          { skill: "observation", score },
          { skill: "originality", score },
        ],
      };
    }

    case "kern-master": {
      const offsets = (payload.offsets ?? {}) as Record<string, number[]>;
      const levelStages = KERN_LEVELS[difficulty] ?? KERN_LEVELS.beginner;
      const submittedIds = Object.keys(offsets);
      const isStudioSession = payload.totalWords !== undefined;
      const matched = isStudioSession
        ? levelStages
        : levelStages.filter((s) => submittedIds.includes(s.id));
      const stagesToScore = matched.length > 0 ? matched : KERN_MASTER_WORDS;

      let totalErr = 0;
      let innerCount = 0;
      let passedCount = 0;
      for (const item of stagesToScore) {
        const submitted = offsets[item.id] ?? item.initialOffsets;
        const evalStage = evaluateKernStage(item, submitted);
        if (evalStage.passed) passedCount++;
        for (let i = 1; i < item.targetOffsets.length - 1; i++) {
          totalErr += Math.abs(Number(submitted[i] ?? 0) - item.targetOffsets[i]);
          innerCount++;
        }
      }
      const avgErr = innerCount > 0 ? totalErr / innerCount : 20;
      const precisionScore = Math.max(20, Math.min(100, Math.round(100 - avgErr * 3)));
      const score = isStudioSession
        ? Math.max(
            20,
            Math.min(100, Math.round((passedCount / stagesToScore.length) * 50 + precisionScore * 0.5))
          )
        : precisionScore;
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: isStudioSession
          ? `Kern Master (${difficulty}): cleared ${passedCount}/${stagesToScore.length} wordmarks (${precisionScore}% optical accuracy, avg ${avgErr.toFixed(1)}px deviation).`
          : `Optical kerning precision: ${score}/100 (average deviation ${avgErr.toFixed(1)}px from typographer target).`,
        skillDeltas: [
          { skill: "visual_thinking", score },
          { skill: "observation", score },
        ],
      };
    }

    case "foney-font": {
      const answers = (payload.answers ?? {}) as Record<string, string>;
      let correct = 0;
      for (const r of FONEY_FONT_ROUNDS) {
        if (answers[r.id] === r.correctSide) correct++;
      }
      const score = Math.round((correct / FONEY_FONT_ROUNDS.length) * 100);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: `Spotted ${correct}/${FONEY_FONT_ROUNDS.length} authentic studio wordmarks vs foney imposters.`,
        skillDeltas: [
          { skill: "observation", score },
          { skill: "visual_thinking", score },
        ],
      };
    }

    case "cant-unsee-ui": {
      const answers = (payload.answers ?? {}) as Record<string, string>;
      let correct = 0;
      for (const r of CANT_UNSEE_ROUNDS) {
        if (answers[r.id] === r.correctSide) correct++;
      }
      const score = Math.round((correct / CANT_UNSEE_ROUNDS.length) * 100);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: `UI Craft Eye: ${correct}/${CANT_UNSEE_ROUNDS.length} clean interface decisions.`,
        skillDeltas: [
          { skill: "observation", score },
          { skill: "problem_solving", score },
          { skill: "visual_thinking", score },
        ],
      };
    }

    case "optical-hex-eye": {
      const answers = (payload.answers ?? {}) as Record<string, number>;
      let correct = 0;
      for (const c of OPTICAL_HEX_CHALLENGES) {
        if (answers[c.id] === c.correctIndex) correct++;
      }
      const score = Math.round((correct / OPTICAL_HEX_CHALLENGES.length) * 100);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: `Optical & Hex precision: ${correct}/${OPTICAL_HEX_CHALLENGES.length} exact matches.`,
        skillDeltas: [
          { skill: "observation", score },
          { skill: "visual_thinking", score },
        ],
      };
    }

    case "color-combo": {
      // Re-score from the student's picks; never trust a score sent by the browser
      const { round, score } = scoreComboPayload(payload);
      const title = typeof payload.roundTitle === "string" ? payload.roundTitle.slice(0, 30) : "Round";
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: round ? `Color Combo · ${title}: ${score}/100 colour marks.` : "Color Combo: the submission could not be read.",
        skillDeltas: [
          { skill: "visual_thinking", score },
          { skill: "observation", score },
          { skill: "creative_confidence", score },
        ],
      };
    }

    case "font-pairing": {
      // Re-score from the student's actual choices; never trust a score sent by the browser
      const rule = getBriefRule(String(payload.brief ?? ""));
      const choice = parsePairingChoice(payload.choice);
      // Basic sessions (beginner) grade the font pair only; every other level grades everything
      const mode = difficulty === "beginner" ? "basic" : "advanced";
      const score = rule && choice ? scoreFontPairing(rule, choice, mode).score : 0;
      const title = typeof payload.briefTitle === "string" ? payload.briefTitle.slice(0, 30) : "Brief";
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: rule && choice ? `Font Pairing · ${title}: ${score}/100 typography marks.` : "Font Pairing: the submission could not be read.",
        skillDeltas: [
          { skill: "visual_thinking", score },
          { skill: "observation", score },
          { skill: "creative_confidence", score },
        ],
      };
    }

    case "layout-fixer": {
      const score = Math.round(Math.max(0, Math.min(100, Number(payload.averageScore ?? 0))));
      const done = Math.max(0, Number(payload.postersDone ?? 0));
      const total = Math.max(1, Number(payload.totalPosters ?? 4));
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback:
          typeof payload.posterTitle === "string"
            ? `Layout Fixer · ${payload.posterTitle.slice(0, 40)}: ${score}/100 layout marks.`
            : `Layout Fixer (${difficulty}): ${done}/${total} posters fixed at ${score}/100 average layout marks.`,
        skillDeltas: [
          { skill: "visual_thinking", score },
          { skill: "observation", score },
          { skill: "creative_confidence", score },
        ],
      };
    }

    case "pen-master": {
      if (payload.mode === "photo-cutout") {
        const score = Math.round(Math.max(0, Math.min(100, Number(payload.photoMarks ?? 0))));
        return {
          score,
          maxScore: 100,
          xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
          evaluationStatus: "auto_scored",
          feedback: `Pen Tool Master photo cut-out (${difficulty}): ${score}/100 marks for edge precision.`,
          skillDeltas: [
            { skill: "visual_thinking", score },
            { skill: "observation", score },
            { skill: "creative_confidence", score },
          ],
        };
      }
      const completedCount = Math.max(0, Math.min(20, Number(payload.completedCount ?? 0)));
      const totalObjects = Math.max(1, Math.min(20, Number(payload.totalObjects ?? 20)));
      const averageAccuracy = Math.max(0, Math.min(100, Number(payload.averageAccuracy ?? 0)));
      const completionScore = (completedCount / totalObjects) * 100;
      const score = Math.round(completionScore * 0.6 + averageAccuracy * 0.4);
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: `Pen Tool Master (${difficulty}): cleared ${completedCount}/${totalObjects} shapes at ${Math.round(averageAccuracy)}% avg contour precision.`,
        skillDeltas: [
          { skill: "visual_thinking", score },
          { skill: "observation", score },
          { skill: "creative_confidence", score },
        ],
      };
    }

    default: {
      // Dynamic DB-driven custom games/activities
      const responseText = String(payload.responseText ?? "").trim();
      const score = responseText.length >= 40 ? 85 : responseText.length >= 10 ? 65 : 40;
      return {
        score,
        maxScore: 100,
        xpAwarded: computeVerifiedGameXp(baseXp, difficulty, score),
        evaluationStatus: "auto_scored",
        feedback: "Custom activity response verified and recorded.",
        skillDeltas: [{ skill: "imagination", score }],
      };
    }
  }
}
