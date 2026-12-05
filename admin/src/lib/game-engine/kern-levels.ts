import type { DifficultyLevel } from "@/types/database";

export interface KernStageSpec {
  id: string;
  index: number;
  word: string;
  fontNote: string;
  fontFamily: string;
  letterSpacingClass?: string;
  initialOffsets: number[];
  targetOffsets: number[];
  hint: string;
}

export const KERN_LEVELS: Record<DifficultyLevel, KernStageSpec[]> = {
  beginner: [
    {
      id: "km-wave",
      index: 1,
      word: "WAVE",
      fontNote: "Geometric Display · Optical diagonal kerning (W-A-V-E)",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, -14, 16, 0],
      targetOffsets: [0, -4, -4, 0],
      hint: "Tuck A and V slightly closer toward the diagonal strokes of W and A.",
    },
    {
      id: "km-type",
      index: 2,
      word: "TYPE",
      fontNote: "Editorial Sans · Overhang T-Y compensation",
      fontFamily: "var(--font-sans), sans-serif",
      initialOffsets: [0, 14, -12, 0],
      targetOffsets: [0, -5, 2, 0],
      hint: "Pull Y under T's top bar and give P breathing room before E.",
    },
    {
      id: "km-bold",
      index: 3,
      word: "BOLD",
      fontNote: "Heavy Display · Round-to-vertical rhythm (B-O-L-D)",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, -16, 18, 0],
      targetOffsets: [0, 0, -2, 0],
      hint: "Balance the negative space around rounded O and open L counter.",
    },
    {
      id: "km-avid",
      index: 4,
      word: "AVID",
      fontNote: "Sans Capitals · Opposite diagonal V wedge",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, 15, -15, 0],
      targetOffsets: [0, -4, -1, 0],
      hint: "Bring V toward A so the diagonal wedge doesn't isolate the left half.",
    },
    {
      id: "km-play",
      index: 5,
      word: "PLAY",
      fontNote: "Display Caps · Asymmetric L-A pocket",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, -14, 14, 0],
      targetOffsets: [0, 2, -4, 0],
      hint: "Hold L away from P's bowl while tucking A slightly into L's open space.",
    },
    {
      id: "km-vast",
      index: 6,
      word: "VAST",
      fontNote: "Headline Display · V-A nesting + S tension",
      fontFamily: "var(--font-sans), sans-serif",
      initialOffsets: [0, 18, -14, 0],
      targetOffsets: [0, -5, -1, 0],
      hint: "Nest A snug beside V and center S evenly between A and T.",
    },
    {
      id: "km-work",
      index: 7,
      word: "WORK",
      fontNote: "Geometric Caps · Open W & round O rhythm",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, 16, -16, 0],
      targetOffsets: [0, -3, 1, 0],
      hint: "Slide O slightly toward W to compensate for W's open right bevel.",
    },
    {
      id: "km-font",
      index: 8,
      word: "FONT",
      fontNote: "Editorial Caps · Curved O to straight stems",
      fontFamily: "var(--font-sans), sans-serif",
      initialOffsets: [0, 15, -12, 0],
      targetOffsets: [0, -3, 1, 0],
      hint: "Pull O subtly closer to F's open crossbar without crowding N.",
    },
    {
      id: "km-grid",
      index: 9,
      word: "GRID",
      fontNote: "Swiss Display · Straight R-I-D cadence",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, -14, 16, 0],
      targetOffsets: [0, 1, 0, 0],
      hint: "Give narrow I clean, even air between curved G/R and flat D.",
    },
    {
      id: "km-tone",
      index: 10,
      word: "TONE",
      fontNote: "Poster Caps · Overhang T-O balance",
      fontFamily: "var(--font-sans), sans-serif",
      initialOffsets: [0, 17, -14, 0],
      targetOffsets: [0, -5, 1, 0],
      hint: "Tuck O subtly underneath T's crossbar while keeping N centered.",
    },
  ],

  intermediate: [
    {
      id: "kmi-frame",
      index: 1,
      word: "FRAME",
      fontNote: "Editorial Caps · F overhang + A diagonal symmetry",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, 14, -15, 13, 0],
      targetOffsets: [0, -1, -3, 1, 0],
      hint: "Balance the diagonal air around A relative to sturdy R and M.",
    },
    {
      id: "kmi-vogue",
      index: 2,
      word: "VOGUE",
      fontNote: "High-Contrast Serif · V-O curve + G-U spacing",
      fontFamily: "Georgia, Cambria, serif",
      initialOffsets: [0, 16, -12, 14, 0],
      targetOffsets: [0, -4, 0, 1, 0],
      hint: "Pull O gently toward V's diagonal while keeping U-E evenly spaced.",
    },
    {
      id: "kmi-flair",
      index: 3,
      word: "FLAIR",
      fontNote: "Magazine Serif · L-A pocket + tight I rhythm",
      fontFamily: "Georgia, Cambria, serif",
      initialOffsets: [0, 14, -18, 14, 0],
      targetOffsets: [0, 1, -5, 2, 0],
      hint: "Close the L-A cavern without crashing narrow I into R.",
    },
    {
      id: "kmi-quartz",
      index: 4,
      word: "QUART",
      fontNote: "Geometric Display · Q tail + A-R-T kerning",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, -13, 15, -14, 0],
      targetOffsets: [0, 1, -2, 0, 0],
      hint: "Give Q's tail breathing room before U, then seat A cleanly.",
    },
    {
      id: "kmi-lyric",
      index: 5,
      word: "LYRIC",
      fontNote: "Modern Sans · Open L-Y canopy",
      fontFamily: "var(--font-sans), sans-serif",
      initialOffsets: [0, 16, -15, 13, 0],
      targetOffsets: [0, -5, 1, 1, 0],
      hint: "Nest Y slightly over L's lower arm so L-Y matches R-I-C.",
    },
    {
      id: "kmi-craft",
      index: 6,
      word: "CRAFT",
      fontNote: "Heavy Display · Open C + F-T terminals",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, -14, 16, -15, 0],
      targetOffsets: [0, 0, -3, -2, 0],
      hint: "Balance C-R tension, then pull F gently away from A's base.",
    },
    {
      id: "kmi-prism",
      index: 7,
      word: "PRISM",
      fontNote: "Editorial Display · P bowl + narrow I cadence",
      fontFamily: "var(--font-sans), sans-serif",
      initialOffsets: [0, -15, 14, -13, 0],
      targetOffsets: [0, -1, 1, 1, 0],
      hint: "Center I cleanly between R's leg and curved S.",
    },
    {
      id: "kmi-velvet",
      index: 8,
      word: "VELVET",
      fontNote: "Classic Serif · Double V-E / L-V rhythm",
      fontFamily: "Georgia, Cambria, serif",
      initialOffsets: [0, 15, -14, 16, -13, 0],
      targetOffsets: [0, -3, 0, -2, -2, 0],
      hint: "Keep both V pairs visually equal in white-space volume.",
    },
    {
      id: "kmi-waxed",
      index: 9,
      word: "WAXED",
      fontNote: "Poster Caps · W-A-X triple diagonal",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, 16, -14, 15, 0],
      targetOffsets: [0, -4, -3, 1, 0],
      hint: "Equalize the triangular negative pockets inside W-A-X.",
    },
    {
      id: "kmi-studio",
      index: 10,
      word: "STUDIO",
      fontNote: "Swiss Logotype · S-T overhang + D-I-O closure",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, -14, 14, -15, 15, 0],
      targetOffsets: [0, 0, 1, 0, 1, 0],
      hint: "Avoid bunching I between D and O; distribute optical volume evenly.",
    },
  ],

  advanced: [
    {
      id: "kma-atelier",
      index: 1,
      word: "ATELIER",
      fontNote: "Luxury Serif · A-T overhang + tight L-I-E-R optical mass",
      fontFamily: "Georgia, Cambria, serif",
      initialOffsets: [0, 16, -15, 13, -12, 14, 0],
      targetOffsets: [0, -5, -1, 1, 1, 0, 0],
      hint: "Tuck T over A's right foot first, then distribute I-E evenly.",
    },
    {
      id: "kma-avant",
      index: 2,
      word: "AVANT",
      fontNote: "Avant-Garde Display · Triple diagonal A-V-A + N-T",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, 18, -17, 15, 0],
      targetOffsets: [0, -5, -5, 1, 0],
      hint: "Mirror the A-V and V-A diagonals while letting N breathe before T.",
    },
    {
      id: "kma-today",
      index: 3,
      word: "ToDay",
      fontNote: "Mixed-Case Wordmark · Cap overhang + descender balance",
      fontFamily: "Georgia, Cambria, serif",
      initialOffsets: [0, 15, -13, 14, 0],
      targetOffsets: [0, -5, 1, -2, 0],
      hint: "Pull lowercase o firmly under T's bar so To doesn't drift from Day.",
    },
    {
      id: "kma-monolith",
      index: 4,
      word: "LAYOUT",
      fontNote: "Swiss Display · L-A-Y-O-U-T triple trap",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, 16, -16, 15, -14, 0],
      targetOffsets: [0, -4, -4, 0, 1, 0],
      hint: "Nest A into L, Y beside A, and prevent U-T from colliding.",
    },
    {
      id: "kma-jazz",
      index: 5,
      word: "KINETIC",
      fontNote: "Technical Sans · Repeating stems K-I-N-E-T-I-C",
      fontFamily: "var(--font-sans), sans-serif",
      initialOffsets: [0, 14, -14, 15, -13, 14, 0],
      targetOffsets: [0, -1, 1, 1, 0, 1, 0],
      hint: "Control fence-post rhythm around both narrow I glyphs.",
    },
    {
      id: "kma-2026",
      index: 6,
      word: "2026",
      fontNote: "Tabular Numerals · Proportional optical numeral kerning",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, 15, -16, 0],
      targetOffsets: [0, -2, -2, 0],
      hint: "Prevent round 0 from floating wide between angled 2s.",
    },
    {
      id: "kma-aw",
      index: 7,
      word: "A&W",
      fontNote: "Brand Lockup · Ampersand optical centering",
      fontFamily: "Georgia, Cambria, serif",
      initialOffsets: [0, 18, 0],
      targetOffsets: [0, -2, 0],
      hint: "Optically center & between A's wide base and W's top flare.",
    },
    {
      id: "kma-wip",
      index: 8,
      word: "W.I.P",
      fontNote: "Editorial Punctuation · Period optical gap control",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, 15, -14, 15, 0],
      targetOffsets: [0, -4, 0, -2, 0],
      hint: "Tuck periods gently toward tall capitals while centering I.",
    },
    {
      id: "kma-glyph",
      index: 9,
      word: "GLYPH",
      fontNote: "Poster Caps · Open L-Y diagonal + tight P-H",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, -14, 17, -14, 0],
      targetOffsets: [0, 1, -5, -1, 0],
      hint: "Nest Y over L's foot without letting G-L feel wider than P-H.",
    },
    {
      id: "kma-matrix",
      index: 10,
      word: "MATRIX",
      fontNote: "Display Caps · A-T overhang + R-I-X closeout",
      fontFamily: "var(--font-display), sans-serif",
      initialOffsets: [0, -15, 16, -14, 15, 0],
      targetOffsets: [0, 1, -3, 1, 0, 0],
      hint: "Set M-A cleanly, pull T over A's right slant, and pace I before X.",
    },
  ],
};

export interface KernTypographyMeta {
  fontName: string;
  familyCategory: string;
}

export function getKernTypographyMeta(stage: KernStageSpec): KernTypographyMeta {
  if (stage.fontFamily.includes("Georgia") || stage.fontFamily.includes("serif")) {
    return {
      fontName: "Georgia",
      familyCategory: "Serif",
    };
  }
  if (stage.fontFamily.includes("--font-sans")) {
    return {
      fontName: "Plus Jakarta Sans",
      familyCategory: "Sans-Serif",
    };
  }
  return {
    fontName: "Space Grotesk",
    familyCategory: "Sans-Serif",
  };
}

export interface KernEvaluationResult {
  accuracy: number;
  avgErrorPx: number;
  passed: boolean;
  perLetterErrors: number[];
}

export function evaluateKernStage(
  stage: KernStageSpec,
  submittedOffsets: number[]
): KernEvaluationResult {
  let totalErr = 0;
  let innerCount = 0;
  const perLetterErrors = stage.targetOffsets.map((target, idx) => {
    if (idx === 0 || idx === stage.targetOffsets.length - 1) return 0;
    const val = Number(submittedOffsets[idx] ?? stage.initialOffsets[idx] ?? 0);
    const err = Math.abs(val - target);
    totalErr += err;
    innerCount++;
    return err;
  });

  const avgErrorPx = innerCount > 0 ? totalErr / innerCount : 0;
  const accuracy = Math.max(0, Math.min(100, Math.round(100 - avgErrorPx * 3.5)));
  return {
    accuracy,
    avgErrorPx,
    passed: accuracy >= 75,
    perLetterErrors,
  };
}
