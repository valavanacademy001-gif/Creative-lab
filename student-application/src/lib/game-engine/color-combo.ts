/**
 * Color Combo game rules: two-colour (and three-colour) palettes in the style of
 * "colour drop" posters. Pure data + scoring so the server can re-score the student's picks.
 *
 * Easy rounds: a quiz. One colour is given, pick the colour from 4 options that pairs with it.
 * Medium / Hard rounds: an outlined poster. Fill the background, text and elements from a palette.
 */

export type ComboLevel = "Easy" | "Medium" | "Hard";

export interface ColorPair {
  id: string;
  name: string;
  /** Base (background) colour. */
  bg: string;
  /** Foreground (text) colour. */
  fg: string;
}

/**
 * Picked from Pinterest colour references: "Color Drop" posters, a Black/Violet/Lime/White brand
 * board, "Good Days" type poster, "Beyond Sunday" duotones, an asterisk colour board, a mascot
 * colour board, "Cash's Corner" palette, a squiggle palette, a Moroccan palette, a sky/lime card
 * palette and a neon palette. Every pair keeps at least 3:1 contrast (readable for big type).
 * Ordered so neighbouring questions look different: dark, light, bright, pastel...
 */
export const COLOR_PAIRS: ColorPair[] = [
  { id: "teal-pistachio", name: "Deep Teal & Pistachio", bg: "#203D43", fg: "#CDFF9A" },
  { id: "lime-nightsky", name: "Powdered Lime & Night Sky", bg: "#D0FFA4", fg: "#000181" },
  { id: "orange-sun", name: "Orange & Sun Yellow", bg: "#D93A06", fg: "#FFD84D" },
  { id: "plum-blush", name: "Plum & Blush", bg: "#6B2238", fg: "#FFB9B5" },
  { id: "midnight-lime", name: "Midnight & Electric Lime", bg: "#11121C", fg: "#D9FF3A" },
  { id: "pink-flame", name: "Candy Pink & Flame", bg: "#FF99DC", fg: "#B8320B" },
  { id: "violet-cyan", name: "Violet & Cyan", bg: "#4B1FB5", fg: "#3DDCEB" },
  { id: "sky-plum", name: "Sky & Plum", bg: "#BFDDFF", fg: "#6B2238" },
  { id: "espresso-aqua", name: "Espresso & Aqua", bg: "#492716", fg: "#8ADBDE" },
  { id: "orange-cream", name: "Tangerine & Cream", bg: "#E0420A", fg: "#FAF0E6" },
  { id: "periwinkle-pine", name: "Periwinkle & Pine", bg: "#99B7F5", fg: "#12452B" },
  { id: "cherry-mauve", name: "Black Cherry & Rose", bg: "#3C0B16", fg: "#E9B8C4" },
  { id: "red-lime", name: "Red & Pale Lime", bg: "#EB4213", fg: "#D8F382" },
  { id: "ink-pink", name: "Ink & Hot Pink", bg: "#101409", fg: "#ED2161" },
  { id: "olive-plum", name: "Olive & Plum", bg: "#CFC060", fg: "#5A1530" },
  { id: "forest-lime", name: "Forest & Lime", bg: "#1D4D3C", fg: "#A6F05A" },
  { id: "cream-tomato", name: "Cream & Tomato", bg: "#F4EDE1", fg: "#C62F17" },
  { id: "neon-violet", name: "Neon Violet & Acid Green", bg: "#6715FF", fg: "#8AFF00" },
  { id: "navy-aqua", name: "Navy & Sunny Sky", bg: "#0A2A66", fg: "#83E7FF" },
  { id: "red-pink", name: "Red & Bubblegum", bg: "#D90D2B", fg: "#FFC7E3" },
  { id: "charcoal-pastel", name: "Charcoal & Pale Lime", bg: "#1E1E1E", fg: "#E8F7B0" },
  { id: "indigo-candy", name: "Indigo & Candy", bg: "#5B3FD6", fg: "#FFC2EC" },
  { id: "lotus-blush", name: "Lotus & Blush", bg: "#CB114B", fg: "#FFE3EC" },
  { id: "violet-lime", name: "Violet & Lime", bg: "#7D39EB", fg: "#C6FF33" },
];

/** Tempting wrong options: bright colours that blend into the given colour. */
const EXTRA_DISTRACTORS = [
  "#FF4D4D", "#3DDC97", "#7B61FF", "#FF9F1C", "#00A6FB", "#B5179E", "#8D99AE", "#2A9D8F",
  "#E9C46A", "#264653", "#F28482", "#84A59D", "#6D597A", "#B56576", "#FFB4A2", "#4A4E69",
];

// ---------------------------------------------------------------------------
// Colour maths (WCAG 2.1)
// ---------------------------------------------------------------------------

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

const norm = (hex: string) => hex.toUpperCase();
const same = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && norm(a) === norm(b);

/** Small deterministic hash so options don't move around between renders or on the server. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ---------------------------------------------------------------------------
// Easy: quiz questions
// ---------------------------------------------------------------------------

export interface QuizQuestion {
  id: string;
  pairId: string;
  /** "text": the background is given, pick the text colour. "background": the reverse. */
  ask: "text" | "background";
  given: string;
  answer: string;
  /** Four options (answer included), in a fixed order. */
  options: string[];
}

const ALL_COLORS = Array.from(new Set([...COLOR_PAIRS.flatMap((p) => [p.bg, p.fg]), ...EXTRA_DISTRACTORS].map(norm)));

function buildQuestion(index: number): QuizQuestion {
  const pair = COLOR_PAIRS[index % COLOR_PAIRS.length];
  // Mix it up: some questions give the background, some give the text colour
  const ask: QuizQuestion["ask"] = index % 3 === 2 ? "background" : "text";
  const given = norm(ask === "text" ? pair.bg : pair.fg);
  const answer = norm(ask === "text" ? pair.fg : pair.bg);
  const id = `q${index + 1}`;
  // Wrong options: colours that clearly fail next to the given colour (low contrast)
  const wrong = ALL_COLORS.filter((c) => c !== answer && c !== given && contrastRatio(c, given) < 1.7).sort(
    (a, b) => hash(id + a) - hash(id + b),
  );
  const options = [answer, ...wrong.slice(0, 3)].sort((a, b) => hash(`${id}o${a}`) - hash(`${id}o${b}`));
  return { id, pairId: pair.id, ask, given, answer, options };
}

export const QUIZ_QUESTIONS: QuizQuestion[] = Array.from({ length: COLOR_PAIRS.length }, (_, i) => buildQuestion(i));

// ---------------------------------------------------------------------------
// Medium / Hard: posters to fill
// ---------------------------------------------------------------------------

export type RegionId = "bg" | "number" | "title" | "shape" | "swatches" | "footer";
export type RegionRole = "bg" | "fg" | "accent";

export const REGION_LABEL: Record<RegionId, string> = {
  bg: "Background",
  number: "Number badge",
  title: "Headline text",
  shape: "Graphic element",
  swatches: "Colour chips",
  footer: "Footer text",
};

export type PosterShape = "star" | "moon" | "sun" | "bolt" | "flower" | "wave" | "bubble";

/**
 * Seven different poster layouts (each round uses its own):
 * drop     – Color Drop: number, two-line title, swatches, star with orbit, tonal word pattern
 * bubble   – Beyond Sunday: tilted speech bubble (dark) holding stacked type, on the light colour
 * stack    – Good Days: huge stacked words filling the width, body lines, small mark
 * split    – big graphic on top half, title bottom-left, chips top-right
 * badge    – round sticker: ring + title inside, number pill on top
 * vertical – title rotated up the left edge, graphic right
 * corner   – giant number top-left, title bottom-right, accent graphic
 */
export type PosterLayout = "drop" | "bubble" | "stack" | "split" | "badge" | "vertical" | "corner";
export const POSTER_LAYOUTS: PosterLayout[] = ["drop", "bubble", "stack", "split", "badge", "vertical", "corner"];

export interface ComboPosterRule {
  pairId: string;
  layout: PosterLayout;
  /** Third colour for Hard posters (number badge and the element). */
  accent?: string;
  /** Two or three short lines. */
  title: string[];
  shape: PosterShape;
  /** Wrong colours mixed into the palette. */
  distractors: string[];
}

export interface ComboRound {
  slug: string;
  level: ComboLevel;
  /** Easy rounds: ids from QUIZ_QUESTIONS. */
  questions?: string[];
  poster?: ComboPosterRule;
}

const qs = (from: number, n: number) => Array.from({ length: n }, (_, i) => `q${from + i}`);

export const COMBO_ROUNDS: ComboRound[] = [
  { slug: "easy-1", level: "Easy", questions: qs(1, 6) },
  { slug: "easy-2", level: "Easy", questions: qs(7, 6) },
  { slug: "easy-3", level: "Easy", questions: qs(13, 6) },
  { slug: "easy-4", level: "Easy", questions: qs(19, 6) },
  // Two colours
  { slug: "medium-1", level: "Medium", poster: { pairId: "teal-pistachio", layout: "drop", title: ["COLOR", "DROP"], shape: "star", distractors: ["#3F5F5A", "#FFB199", "#8A8F5C"] } },
  { slug: "medium-2", level: "Medium", poster: { pairId: "forest-lime", layout: "bubble", title: ["BEYOND", "SUN", "DAY"], shape: "bubble", distractors: ["#2A9D8F", "#FFD84D", "#3DDC97"] } },
  { slug: "medium-3", level: "Medium", poster: { pairId: "cream-tomato", layout: "stack", title: ["GOOD", "VIBES"], shape: "sun", distractors: ["#F28482", "#E9C46A", "#1B1F8A"] } },
  { slug: "medium-4", level: "Medium", poster: { pairId: "lime-nightsky", layout: "split", title: ["DREAM", "BIG"], shape: "moon", distractors: ["#83E7FF", "#6715FF", "#99B7F5"] } },
  // Three colours (accent)
  { slug: "hard-1", level: "Hard", poster: { pairId: "midnight-lime", layout: "badge", accent: "#FF5FAE", title: ["NEON", "PULSE"], shape: "bolt", distractors: ["#264653", "#97CDC4", "#2416D8"] } },
  { slug: "hard-2", level: "Hard", poster: { pairId: "violet-lime", layout: "vertical", accent: "#111111", title: ["BOLD", "MOVE"], shape: "wave", distractors: ["#B5179E", "#3DDCEB", "#7B61FF"] } },
  { slug: "hard-3", level: "Hard", poster: { pairId: "espresso-aqua", layout: "corner", accent: "#DF6390", title: ["SWEET", "SPOT"], shape: "flower", distractors: ["#E4BCC4", "#8A6DEE", "#CB5600"] } },
];

export function getComboRound(slug: string): ComboRound | undefined {
  return COMBO_ROUNDS.find((r) => r.slug === slug);
}

export function getPair(id: string): ColorPair {
  const p = COLOR_PAIRS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown colour pair ${id}`);
  return p;
}

/**
 * Which colour each region takes in a layout. Usually the base colour fills the background.
 * In the bubble layout the light colour is the background and the dark base fills the bubble.
 * With an accent, the number badge and the graphic take the accent.
 */
export function layoutRoles(layout: PosterLayout, hasAccent: boolean): Record<RegionId, RegionRole> {
  if (layout === "bubble") return { bg: "fg", shape: "bg", title: "fg", number: "bg", swatches: "bg", footer: "bg" };
  const accent: RegionRole = hasAccent ? "accent" : "fg";
  return { bg: "bg", number: accent, title: "fg", shape: accent, swatches: "fg", footer: "fg" };
}

export function regionRoles(rule: ComboPosterRule): Record<RegionId, RegionRole> {
  return layoutRoles(rule.layout, !!rule.accent);
}

export const REGION_IDS: RegionId[] = ["bg", "number", "title", "shape", "swatches", "footer"];

/** The palette shown to the student (correct colours + distractors), in a fixed order. */
export function posterPalette(round: ComboRound): string[] {
  const rule = round.poster!;
  const pair = getPair(rule.pairId);
  const colors = [pair.bg, pair.fg, ...(rule.accent ? [rule.accent] : []), ...rule.distractors].map(norm);
  return colors.sort((a, b) => hash(round.slug + a) - hash(round.slug + b));
}

export type Fills = Partial<Record<RegionId, string>>;

/** The intended fills. Swapping background and text colour is also accepted when scoring. */
export function correctFills(rule: ComboPosterRule, swapped = false): Record<RegionId, string> {
  const pair = getPair(rule.pairId);
  const roles = regionRoles(rule);
  const color: Record<RegionRole, string> = {
    bg: norm(swapped ? pair.fg : pair.bg),
    fg: norm(swapped ? pair.bg : pair.fg),
    accent: norm(rule.accent ?? pair.fg),
  };
  const out = {} as Record<RegionId, string>;
  for (const id of REGION_IDS) out[id] = color[roles[id]];
  return out;
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

export interface ComboCheck {
  id: string;
  label: string;
  ok: boolean;
  points: number;
  max: number;
  detail: string;
}

export interface ComboScore {
  score: number;
  checks: ComboCheck[];
  /** Regions (or question ids) that are filled/answered but wrong. */
  wrong: string[];
}

const REGION_POINTS: Record<RegionId, number> = { bg: 25, title: 25, number: 12, shape: 14, swatches: 12, footer: 12 };

export function scorePoster(round: ComboRound, fills: Fills): ComboScore {
  const rule = round.poster!;
  const pair = getPair(rule.pairId);
  const palette = posterPalette(round);
  // Swapping the two main colours is also a valid design
  const swapped = same(fills.bg, correctFills(rule, true).bg);
  const target = correctFills(rule, swapped);
  const roles = regionRoles(rule);
  const bg = fills.bg ? norm(fills.bg) : null;

  const checks: ComboCheck[] = [];
  const wrong: string[] = [];
  for (const id of REGION_IDS) {
    const got = fills[id] ? norm(fills[id]!) : null;
    const max = REGION_POINTS[id];
    const ok = same(got, target[id]);
    let detail: string;
    if (!got) detail = "Not filled yet";
    else if (ok) {
      detail = id === "bg" ? `${got}: strong base colour` : `${got} · contrast ${contrastRatio(got, bg ?? target.bg).toFixed(1)}:1`;
    } else {
      wrong.push(id);
      if (!palette.includes(got) || (!same(got, pair.bg) && !same(got, pair.fg) && !same(got, rule.accent))) {
        detail = `${got} doesn't belong to this colour combo`;
      } else if (id !== "bg" && bg && same(got, bg)) {
        detail = "Same as the background: it disappears";
      } else if (id === "bg") {
        detail = rule.layout === "bubble" && same(got, pair.bg) ? "Keep the dark colour for the bubble; the background is the light one" : rule.accent && same(got, rule.accent) ? "The accent is too loud for a background" : "Pick the base colour for the background";
      } else if (roles[id] === "accent") {
        detail = "Use the accent colour for this element";
      } else if (rule.accent && same(got, rule.accent)) {
        detail = "Save the accent for the badge and the element";
      } else {
        detail = "Use the main text colour here";
      }
    }
    checks.push({ id, label: REGION_LABEL[id], ok, points: ok ? max : 0, max, detail });
  }
  const score = checks.reduce((s, c) => s + c.points, 0);
  return { score, checks, wrong };
}

export function scoreQuiz(round: ComboRound, answers: Record<string, string>): ComboScore {
  const ids = round.questions ?? [];
  const per = ids.length > 0 ? 100 / ids.length : 0;
  const checks: ComboCheck[] = [];
  const wrong: string[] = [];
  ids.forEach((qid, i) => {
    const q = QUIZ_QUESTIONS.find((x) => x.id === qid)!;
    const got = answers[qid] ? norm(answers[qid]) : null;
    const ok = same(got, q.answer);
    if (got && !ok) wrong.push(qid);
    checks.push({
      id: qid,
      label: `Question ${i + 1}`,
      ok,
      points: ok ? per : 0,
      max: per,
      detail: !got
        ? "Not answered yet"
        : ok
          ? `${got} · contrast ${contrastRatio(got, q.given).toFixed(1)}:1`
          : `${got} · only ${contrastRatio(got, q.given).toFixed(1)}:1 contrast, hard to read`,
    });
  });
  const score = Math.round(checks.reduce((s, c) => s + c.points, 0));
  return { score, checks, wrong };
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Score an untrusted payload on the server. */
export function scoreComboPayload(payload: Record<string, unknown>): { round: ComboRound | undefined; score: number } {
  const round = getComboRound(String(payload.round ?? ""));
  if (!round) return { round, score: 0 };
  const pick = (raw: unknown, keys: readonly string[]) => {
    const out: Record<string, string> = {};
    if (raw && typeof raw === "object") {
      for (const k of keys) {
        const v = (raw as Record<string, unknown>)[k];
        if (typeof v === "string" && HEX.test(v)) out[k] = v;
      }
    }
    return out;
  };
  if (round.poster) return { round, score: scorePoster(round, pick(payload.fills, REGION_IDS)).score };
  return { round, score: scoreQuiz(round, pick(payload.answers, round.questions ?? [])).score };
}
