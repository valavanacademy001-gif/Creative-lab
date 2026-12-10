import type { GameRegistryItem } from "./types";

/**
 * Every game definition, including games that are parked while they are rebuilt.
 * Parked games keep their code and scoring but are hidden from the app.
 */
export const ALL_GAME_DEFINITIONS: GameRegistryItem[] = [
  {
    slug: "shape-master",
    title: "Shape Master",
    description:
      "Transform random geometric shapes into imaginative objects, characters, or concepts on an interactive canvas.",
    category: "imagination",
    templateType: "shape_master",
    skillMapping: ["imagination", "visual_thinking", "originality"],
    instructions:
      "Generate random shapes, draw around and combine them on the canvas into a creative object or character, then name and explain your concept.",
    baseXp: 20,
    evaluationMode: "hybrid",
    timeLimitsSeconds: { beginner: 180, intermediate: 120, advanced: 90 },
  },
  {
    slug: "word-connect",
    title: "Word Connect",
    description:
      "Bridge two unrelated words (e.g., Elephant + Internet) into one original creative concept.",
    category: "lateral_thinking",
    templateType: "word_connect",
    skillMapping: ["imagination", "problem_solving", "originality"],
    instructions:
      "Inspect the two unrelated anchor words, invent an original product, campaign, or story connecting them, and explain the idea clearly.",
    baseXp: 20,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 180, intermediate: 120, advanced: 75 },
  },
  {
    slug: "visual-detective",
    title: "Visual Detective",
    description:
      "Study a visual scene for a limited viewing window, then recall exact details from memory.",
    category: "observation",
    templateType: "visual_detective",
    skillMapping: ["observation", "visual_thinking"],
    instructions:
      "Observe the scene carefully before the viewing timer ends. Once hidden, answer every detail question accurately.",
    baseXp: 20,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 120, intermediate: 90, advanced: 60 },
  },
  {
    slug: "colour-quest",
    title: "Colour Quest",
    description:
      "Master colour harmony, emotion-to-colour psychology, custom palettes, and accessible contrast.",
    category: "colour",
    templateType: "colour_quest",
    skillMapping: ["visual_thinking", "observation", "creative_confidence"],
    instructions:
      "Solve the colour emotion, contrast, and complement challenges, and compose your own 3-colour mood palette.",
    baseXp: 20,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 150, intermediate: 105, advanced: 75 },
  },
  {
    slug: "font-personality",
    title: "Font Personality",
    description:
      "Compare typography specimens side by side and match type voices to emotions and real briefs.",
    category: "typography",
    templateType: "font_personality",
    skillMapping: ["visual_thinking", "problem_solving", "creative_confidence"],
    instructions:
      "Inspect the live typography specimens and match the right typeface personality to each communication scenario.",
    baseXp: 20,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 150, intermediate: 105, advanced: 75 },
  },
  {
    slug: "design-doctor",
    title: "Design Doctor",
    description:
      "Diagnose a badly designed poster or interface, explain why it fails, and prescribe a better concept.",
    category: "critical_thinking",
    templateType: "design_doctor",
    skillMapping: ["problem_solving", "observation", "visual_thinking"],
    instructions:
      "Inspect the flawed poster specimen, check all design problems present, explain why it fails, and describe your improved redesign.",
    baseXp: 20,
    evaluationMode: "hybrid",
    timeLimitsSeconds: { beginner: 210, intermediate: 150, advanced: 105 },
  },
  {
    slug: "story-builder",
    title: "Story Builder",
    description:
      "Arrange three unexpected visual story cards and weave them into a connected narrative.",
    category: "storytelling",
    templateType: "story_builder",
    skillMapping: ["imagination", "originality", "creative_confidence"],
    instructions:
      "Order the three random visual cards into a narrative sequence, write your connected story, and optionally record a short voice pitch.",
    baseXp: 20,
    evaluationMode: "hybrid",
    timeLimitsSeconds: { beginner: 240, intermediate: 180, advanced: 120 },
  },
  {
    slug: "pattern-breaker",
    title: "Pattern Breaker",
    description:
      "Recognize visual and numerical patterns under time pressure, then break the rule creatively.",
    category: "pattern",
    templateType: "pattern_breaker",
    skillMapping: ["problem_solving", "observation", "originality"],
    instructions:
      "Complete each pattern sequence accurately, then invent an unexpected pattern-breaking twist that still feels clever.",
    baseXp: 20,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 150, intermediate: 105, advanced: 75 },
  },
  {
    slug: "kern-master",
    title: "Kern Master",
    description:
      "Adjust optical letter spacing like a typographer across 30 iconic wordmarks (10 per level: Beginner, Intermediate, Advanced).",
    category: "typography",
    templateType: "kern_master",
    skillMapping: ["visual_thinking", "observation"],
    instructions:
      "First & last anchor letters are locked. Drag inner letters directly or use Left/Right arrows to balance optical rhythm, then verify to unlock the next wordmark and level.",
    baseXp: 25,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 300, intermediate: 240, advanced: 180 },
  },
  {
    slug: "foney-font",
    title: "Foney Font",
    description:
      "Spot the authentic brand wordmark against subtly altered 'foney' typography imposters (inspired by Foney Fonts).",
    category: "typography",
    templateType: "foney_font",
    skillMapping: ["observation", "visual_thinking"],
    instructions:
      "Compare each pair of studio wordmarks closely and identify which specimen uses the authentic font voice and proportions.",
    baseXp: 25,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 120, intermediate: 90, advanced: 60 },
  },
  {
    slug: "cant-unsee-ui",
    title: "Can't Unsee UI",
    description:
      "Compare two interface components side by side and catch subtle padding, radius, hierarchy, and contrast flaws.",
    category: "critical_thinking",
    templateType: "cant_unsee_ui",
    skillMapping: ["observation", "problem_solving", "visual_thinking"],
    instructions:
      "Inspect both UI specimens carefully—check padding balance, corner radii, alignment, and contrast—and choose the cleaner interface.",
    baseXp: 25,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 150, intermediate: 105, advanced: 75 },
  },
  {
    slug: "optical-hex-eye",
    title: "Optical Center & Hex Eye",
    description:
      "Test your optical centering instincts and hex colour fluency (inspired by It's Centred That & Hex Invaders).",
    category: "colour",
    templateType: "optical_hex_eye",
    skillMapping: ["observation", "visual_thinking"],
    instructions:
      "Judge whether geometric icons are optically centered and match exact hexadecimal codes to their visual swatches.",
    baseXp: 25,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 120, intermediate: 90, advanced: 60 },
  },
  {
    slug: "layout-fixer",
    title: "Layout Fixer",
    description:
      "Rebuild scrambled social posts: drag every text and element back onto clean left, centre or right alignment with smart guides.",
    category: "visual_thinking",
    templateType: "layout_fixer",
    skillMapping: ["visual_thinking", "observation", "creative_confidence"],
    instructions:
      "Every element of the poster is scattered. Drag them into a neat layout: snap to the margins or centre, keep one alignment, follow reading order, avoid overlaps. Red numbers show the gaps in pixels.",
    baseXp: 30,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 900, intermediate: 720, advanced: 600 },
  },
  {
    slug: "font-pairing",
    title: "Font Pairing Studio",
    description:
      "Pick the right Google font pair for real client briefs, then set heading, subtext and paragraph sizes like a pro.",
    category: "visual_thinking",
    templateType: "font_pairing",
    skillMapping: ["visual_thinking", "observation", "creative_confidence"],
    instructions:
      "Read the brief, then choose 1 bold display font for the heading and 1 clean text font for the subtext and paragraph. Set each size inside the green target band. Wrong fonts turn red; live marks update on the right.",
    baseXp: 30,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 600, intermediate: 480, advanced: 360 },
  },
  {
    slug: "color-combo",
    title: "Color Combo",
    description:
      "Spot the colour that pairs best, then fill outlined posters with the right background, text and accent colours.",
    category: "visual_thinking",
    templateType: "color_combo",
    skillMapping: ["visual_thinking", "observation", "creative_confidence"],
    instructions:
      "Easy quizzes: one colour is given, pick the option that pairs with it. Posters: choose a colour from the palette and click the background, text and elements to fill them. Wrong colours turn red; live marks update on the right.",
    baseXp: 30,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 480, intermediate: 600, advanced: 600 },
  },
  {
    slug: "pen-master",
    title: "Pen Tool Master",
    description:
      "Master real-time Bézier curves, anchor handles, and Shift/Alt/Ctrl precision across 60 vector shapes (20 per level).",
    category: "visual_thinking",
    templateType: "pen_master",
    skillMapping: ["visual_thinking", "observation", "creative_confidence"],
    instructions:
      "Trace each vector object using the Pen Tool across Beginner, Intermediate, and Advanced levels (20 objects each). Follow the live Shift (angle snap), Alt (split handles), and Ctrl (edit anchor) guides.",
    baseXp: 30,
    evaluationMode: "auto",
    timeLimitsSeconds: { beginner: 900, intermediate: 1200, advanced: 1500 },
  },
];

/**
 * Games live in the app, in display order (first = shown first).
 * To bring a parked game back, add its slug here.
 */
export const ACTIVE_GAME_SLUGS = ["pen-master", "kern-master", "font-pairing", "color-combo", "layout-fixer"] as const;

/** Games shown to students. */
export const GAME_REGISTRY: GameRegistryItem[] = ACTIVE_GAME_SLUGS.map((slug) => {
  const game = ALL_GAME_DEFINITIONS.find((g) => g.slug === slug);
  if (!game) throw new Error(`ACTIVE_GAME_SLUGS lists unknown game "${slug}"`);
  return game;
});

/** True for a built-in game that is currently parked (hidden while being rebuilt). */
export function isParkedGameSlug(slug: string): boolean {
  return (
    ALL_GAME_DEFINITIONS.some((g) => g.slug === slug) &&
    !(ACTIVE_GAME_SLUGS as readonly string[]).includes(slug)
  );
}

export function getRegisteredGameBySlug(slug: string): GameRegistryItem | undefined {
  return GAME_REGISTRY.find((g) => g.slug === slug);
}
