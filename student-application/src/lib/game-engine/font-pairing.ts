/**
 * Font Pairing game rules. Pure data + scoring so the server can re-score the student's
 * choices instead of trusting a number from the browser.
 *
 * The ten briefs follow the "10 best Google font pairings" chart:
 * one bold display font for headings + one clean text font for subtext and paragraphs.
 */

export const PAIRING_FONT_IDS = [
  "bebas-neue",
  "montserrat",
  "playfair-display",
  "lato",
  "oswald",
  "open-sans",
  "poppins",
  "inter",
  "dm-serif-display",
  "raleway",
  "anton",
  "roboto",
  "league-spartan",
  "manrope",
  "righteous",
  "nunito",
  "merriweather",
  "source-sans-3",
  "exo-2",
  "work-sans",
] as const;

export type PairingFontId = (typeof PAIRING_FONT_IDS)[number];
export type FontRole = "display" | "text";
export type TextRole = "heading" | "sub" | "para";

export interface PairingFont {
  id: PairingFontId;
  name: string;
  /** What the chart uses it for. */
  role: FontRole;
  /** Weight used when the font sets a heading. */
  headingWeight: number;
  /** Weight used for subtext. */
  subWeight: number;
  /** Bebas Neue and Anton only come in capitals; they read best upper-case. */
  uppercase?: boolean;
}

export const PAIRING_FONTS: Record<PairingFontId, PairingFont> = {
  "bebas-neue": { id: "bebas-neue", name: "Bebas Neue", role: "display", headingWeight: 400, subWeight: 400, uppercase: true },
  montserrat: { id: "montserrat", name: "Montserrat", role: "text", headingWeight: 700, subWeight: 500 },
  "playfair-display": { id: "playfair-display", name: "Playfair Display", role: "display", headingWeight: 600, subWeight: 500 },
  lato: { id: "lato", name: "Lato", role: "text", headingWeight: 700, subWeight: 700 },
  oswald: { id: "oswald", name: "Oswald", role: "display", headingWeight: 600, subWeight: 500 },
  "open-sans": { id: "open-sans", name: "Open Sans", role: "text", headingWeight: 700, subWeight: 600 },
  poppins: { id: "poppins", name: "Poppins ExtraBold", role: "display", headingWeight: 800, subWeight: 600 },
  inter: { id: "inter", name: "Inter", role: "text", headingWeight: 700, subWeight: 500 },
  "dm-serif-display": { id: "dm-serif-display", name: "DM Serif Display", role: "display", headingWeight: 400, subWeight: 400 },
  raleway: { id: "raleway", name: "Raleway", role: "text", headingWeight: 700, subWeight: 500 },
  anton: { id: "anton", name: "Anton", role: "display", headingWeight: 400, subWeight: 400, uppercase: true },
  roboto: { id: "roboto", name: "Roboto", role: "text", headingWeight: 700, subWeight: 500 },
  "league-spartan": { id: "league-spartan", name: "League Spartan", role: "display", headingWeight: 700, subWeight: 600 },
  manrope: { id: "manrope", name: "Manrope", role: "text", headingWeight: 700, subWeight: 600 },
  righteous: { id: "righteous", name: "Righteous", role: "display", headingWeight: 400, subWeight: 400 },
  nunito: { id: "nunito", name: "Nunito", role: "text", headingWeight: 800, subWeight: 600 },
  merriweather: { id: "merriweather", name: "Merriweather", role: "display", headingWeight: 700, subWeight: 600 },
  "source-sans-3": { id: "source-sans-3", name: "Source Sans 3", role: "text", headingWeight: 700, subWeight: 600 },
  "exo-2": { id: "exo-2", name: "Exo 2", role: "display", headingWeight: 700, subWeight: 600 },
  "work-sans": { id: "work-sans", name: "Work Sans", role: "text", headingWeight: 700, subWeight: 500 },
};

export type Range = [number, number];
export type BriefLevel = "Easy" | "Medium" | "Hard";

export interface FontBriefRule {
  slug: string;
  level: BriefLevel;
  /** "Best for" line from the chart: this is the brief the student reads. */
  bestFor: string;
  display: PairingFontId;
  text: PairingFontId;
  headingRange: Range;
}

/** Ordered easy → hard. Condensed display faces (Bebas, Anton, Oswald) need bigger sizes. */
export const FONT_BRIEF_RULES: FontBriefRule[] = [
  { slug: "tech-startup", level: "Easy", bestFor: "Tech brands, startups, apps, presentations", display: "poppins", text: "inter", headingRange: [44, 64] },
  { slug: "luxury-fashion", level: "Easy", bestFor: "Luxury brands, editorial, fashion, elegant designs", display: "playfair-display", text: "lato", headingRange: [48, 68] },
  { slug: "corporate", level: "Easy", bestFor: "Corporate, websites, UI/UX, business", display: "oswald", text: "open-sans", headingRange: [52, 76] },
  { slug: "bold-branding", level: "Medium", bestFor: "Modern branding, posters, headers, social media", display: "bebas-neue", text: "montserrat", headingRange: [60, 88] },
  { slug: "sports-ads", level: "Medium", bestFor: "Bold designs, sports, YouTube thumbnails, ads", display: "anton", text: "roboto", headingRange: [56, 84] },
  { slug: "magazine", level: "Medium", bestFor: "Premium branding, magazines, lifestyle, blogs", display: "dm-serif-display", text: "raleway", headingRange: [48, 68] },
  { slug: "agency", level: "Medium", bestFor: "Modern, minimal, tech, agency, portfolio", display: "league-spartan", text: "manrope", headingRange: [44, 64] },
  { slug: "friendly-brand", level: "Hard", bestFor: "Creative designs, startups, friendly brands", display: "righteous", text: "nunito", headingRange: [44, 64] },
  { slug: "news-blog", level: "Hard", bestFor: "Editorial, blogs, news, content-rich websites", display: "merriweather", text: "source-sans-3", headingRange: [40, 60] },
  { slug: "future-tech", level: "Hard", bestFor: "Futuristic, technology, science, UI design", display: "exo-2", text: "work-sans", headingRange: [44, 64] },
];

export const SUB_RANGE: Range = [20, 28];
export const PARA_RANGE: Range = [15, 18];

export type TextAlign = "left" | "center" | "right";

/** Professional targets for spacing (all in design px, line heights unitless). */
export const LINE_HEIGHT_TARGET: Record<TextRole, Range> = { heading: [1, 1.2], sub: [1.2, 1.5], para: [1.5, 1.7] };
/** Letter spacing: tighten big mixed-case headings, open up all-caps ones, leave body text near 0. */
export const TRACKING_TARGET = {
  heading: [-3, 0] as Range,
  headingCaps: [0, 3] as Range,
  sub: [-0.5, 0.5] as Range,
  para: [-0.3, 0.3] as Range,
};
/** Space above the subtext (after the heading) and above the paragraph (after the subtext). */
export const GAP_TARGET = { sub: [12, 24] as Range, para: [16, 32] as Range };

/** Kept for older imports. */
export const LINE_HEIGHT_RANGE: Range = LINE_HEIGHT_TARGET.para;

/** Slider limits for each control. */
export const SIZE_LIMITS: Record<TextRole, Range> = { heading: [16, 120], sub: [10, 48], para: [10, 32] };
export const LINE_HEIGHT_LIMITS: Range = [0.8, 2.4];
export const TRACKING_LIMITS: Record<TextRole, Range> = { heading: [-8, 12], sub: [-3, 6], para: [-2, 4] };
export const GAP_LIMITS: Range = [0, 80];

export interface TextStyleChoice {
  font: PairingFontId;
  size: number;
  align: TextAlign;
  /** Letter spacing in px. */
  tracking: number;
  lineHeight: number;
  /** Space above the block in px (ignored for the heading). */
  gap: number;
}

export interface PairingChoice {
  heading: TextStyleChoice;
  sub: TextStyleChoice;
  para: TextStyleChoice;
}

export type CheckGroup = "fonts" | "sizes" | "spacing";

/** A one-click fix the UI can apply. */
export interface PairingFix {
  label: string;
  role: TextRole;
  patch: Partial<TextStyleChoice>;
}

export interface PairingCheck {
  id: string;
  group: CheckGroup;
  label: string;
  ok: boolean;
  points: number;
  max: number;
  /** Short reason, shown under the label. */
  detail: string;
  /** Suggestions shown when the check fails. */
  fixes?: PairingFix[];
}

export interface PairingScore {
  score: number;
  checks: PairingCheck[];
  /** Per text role: is its font the right one for this brief? */
  fontOk: Record<TextRole, boolean>;
}

const inRange = (v: number, [lo, hi]: Range) => v >= lo - 1e-9 && v <= hi + 1e-9;
const mid = ([lo, hi]: Range) => (lo + hi) / 2;
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(v * 10 === Math.round(v * 10) ? 1 : 2));
const fmtRange = ([lo, hi]: Range, unit = "px") => `${fmt(lo)} to ${fmt(hi)}${unit}`;

export function getBriefRule(slug: string): FontBriefRule | undefined {
  return FONT_BRIEF_RULES.find((b) => b.slug === slug);
}

export function trackingTarget(role: TextRole, font: PairingFontId): Range {
  if (role === "heading") return PAIRING_FONTS[font].uppercase ? TRACKING_TARGET.headingCaps : TRACKING_TARGET.heading;
  return TRACKING_TARGET[role];
}

/** The ideal choice for a brief (used for the "correct" comparison). */
export function idealChoice(rule: FontBriefRule): PairingChoice {
  const caps = PAIRING_FONTS[rule.display].uppercase;
  return {
    heading: { font: rule.display, size: Math.round(mid(rule.headingRange)), align: "left", tracking: caps ? 1 : -1, lineHeight: 1.1, gap: 0 },
    sub: { font: rule.text, size: 22, align: "left", tracking: 0, lineHeight: 1.35, gap: 16 },
    para: { font: rule.text, size: 16, align: "left", tracking: 0, lineHeight: 1.6, gap: 20 },
  };
}

function isFontId(v: unknown): v is PairingFontId {
  return typeof v === "string" && (PAIRING_FONT_IDS as readonly string[]).includes(v);
}

const clampTo = (v: number, [lo, hi]: Range) => Math.min(hi, Math.max(lo, v));

/** Read a choice from an untrusted payload; returns null if it is malformed. */
export function parsePairingChoice(raw: unknown): PairingChoice | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const style = (v: unknown, role: TextRole): TextStyleChoice | null => {
    if (!v || typeof v !== "object") return null;
    const s = v as Record<string, unknown>;
    const nums = [s.size, s.tracking, s.lineHeight, s.gap].map(Number);
    if (!isFontId(s.font) || nums.some((n) => !Number.isFinite(n))) return null;
    const align: TextAlign = s.align === "center" || s.align === "right" ? s.align : "left";
    return {
      font: s.font,
      size: clampTo(nums[0], SIZE_LIMITS[role]),
      align,
      tracking: clampTo(nums[1], TRACKING_LIMITS[role]),
      lineHeight: clampTo(nums[2], LINE_HEIGHT_LIMITS),
      gap: clampTo(nums[3], GAP_LIMITS),
    };
  };
  const heading = style(r.heading, "heading");
  const sub = style(r.sub, "sub");
  const para = style(r.para, "para");
  if (!heading || !sub || !para) return null;
  return { heading, sub, para };
}

/** Three font ideas for a role, always including the right one, in a fixed order. */
function fontIdeas(rule: FontBriefRule, want: FontRole): PairingFontId[] {
  const right = want === "display" ? rule.display : rule.text;
  const others = PAIRING_FONT_IDS.filter((id) => PAIRING_FONTS[id].role === want && id !== right);
  const seed = rule.slug.length;
  const pickA = others[seed % others.length];
  const pickB = others[(seed * 3 + 2) % others.length] === pickA ? others[(seed + 1) % others.length] : others[(seed * 3 + 2) % others.length];
  const ideas = [right, pickA, pickB];
  // Rotate so the right one is not always first
  const r = seed % 3;
  return [...ideas.slice(r), ...ideas.slice(0, r)];
}

/** Basic = choose the font pair only; Advanced = fonts + sizes + alignment + spacing. */
export type PairingMode = "basic" | "advanced";

/** Points per check in Basic mode (fonts only, out of 100). */
const BASIC_MAX: Record<string, number> = { "font-heading": 40, "font-sub": 25, "font-para": 25, "two-fonts": 10 };

/** Start-screen entries: every brief in Basic, then every brief in Advanced. */
export interface FontVariant {
  slug: string;
  brief: string;
  mode: PairingMode;
  /** Shell level: Basic is always Easy (beginner); Advanced is Medium/Hard. */
  level: BriefLevel;
  label: string;
}
export const FONT_VARIANTS: FontVariant[] = (["basic", "advanced"] as PairingMode[]).flatMap((mode) =>
  FONT_BRIEF_RULES.map((b, i) => ({
    slug: `${mode}:${b.slug}`,
    brief: b.slug,
    mode,
    level: mode === "basic" ? ("Easy" as BriefLevel) : b.level === "Hard" ? ("Hard" as BriefLevel) : ("Medium" as BriefLevel),
    label: `${mode === "basic" ? "Basic" : "Advanced"} ${i + 1}`,
  })),
);
export function getFontVariant(slug: string): FontVariant | undefined {
  return FONT_VARIANTS.find((v) => v.slug === slug);
}

export function scoreFontPairing(rule: FontBriefRule, c: PairingChoice, mode: PairingMode = "advanced"): PairingScore {
  const full = scoreAll(rule, c);
  if (mode === "advanced") return full;
  const checks = full.checks
    .filter((ch) => ch.group === "fonts")
    .map((ch) => ({ ...ch, max: BASIC_MAX[ch.id], points: ch.ok ? BASIC_MAX[ch.id] : 0 }));
  return { score: checks.reduce((sum, ch) => sum + ch.points, 0), checks, fontOk: full.fontOk };
}

function scoreAll(rule: FontBriefRule, c: PairingChoice): PairingScore {
  const name = (id: PairingFontId) => PAIRING_FONTS[id].name;
  const checks: PairingCheck[] = [];
  const add = (id: string, group: CheckGroup, label: string, ok: boolean, max: number, detail: string, fixes?: PairingFix[]) =>
    checks.push({ id, group, label, ok, points: ok ? max : 0, max, detail, fixes: ok ? undefined : fixes });

  // ---- Fonts (46) ----
  const fontOk: Record<TextRole, boolean> = {
    heading: c.heading.font === rule.display,
    sub: c.sub.font === rule.text,
    para: c.para.font === rule.text,
  };
  const roleHint = (id: PairingFontId, want: FontRole) =>
    PAIRING_FONTS[id].role === want
      ? `not the best match for "${rule.bestFor.split(",")[0]}"`
      : want === "display"
        ? "this is a text font, headings need a display font"
        : "this is a display font, keep it for headings";
  const fontFixes = (role: TextRole, want: FontRole): PairingFix[] =>
    fontIdeas(rule, want).map((f) => ({ label: name(f).replace(" ExtraBold", ""), role, patch: { font: f } }));
  add("font-heading", "fonts", "Heading font", fontOk.heading, 18,
    fontOk.heading ? `${name(c.heading.font)}: bold display font` : `${name(c.heading.font)}: ${roleHint(c.heading.font, "display")}`,
    fontFixes("heading", "display"));
  add("font-sub", "fonts", "Subtext font", fontOk.sub, 10,
    fontOk.sub ? `${name(c.sub.font)}: clean text font` : `${name(c.sub.font)}: ${roleHint(c.sub.font, "text")}`,
    fontFixes("sub", "text"));
  add("font-para", "fonts", "Paragraph font", fontOk.para, 14,
    fontOk.para ? `${name(c.para.font)}: easy to read` : `${name(c.para.font)}: ${roleHint(c.para.font, "text")}`,
    fontFixes("para", "text"));
  const distinct = new Set([c.heading.font, c.sub.font, c.para.font]).size;
  add("two-fonts", "fonts", "Max 2 fonts", distinct <= 2, 4,
    distinct <= 2 ? `${distinct} font${distinct > 1 ? "s" : ""} used` : `${distinct} fonts used: subtext and paragraph should share one font`,
    [{ label: `Paragraph → ${name(c.sub.font)}`, role: "para", patch: { font: c.sub.font } }]);

  // ---- Sizes & hierarchy (31) ----
  const sizeFix = (role: TextRole, range: Range): PairingFix[] => [{ label: `Set ${Math.round(mid(range))}px`, role, patch: { size: Math.round(mid(range)) } }];
  add("size-heading", "sizes", "Heading size", inRange(c.heading.size, rule.headingRange), 10,
    `${Math.round(c.heading.size)}px · target ${fmtRange(rule.headingRange)}`, sizeFix("heading", rule.headingRange));
  add("size-sub", "sizes", "Subtext size", inRange(c.sub.size, SUB_RANGE), 6,
    `${Math.round(c.sub.size)}px · target ${fmtRange(SUB_RANGE)}`, sizeFix("sub", SUB_RANGE));
  add("size-para", "sizes", "Paragraph size", inRange(c.para.size, PARA_RANGE), 8,
    `${Math.round(c.para.size)}px · target ${fmtRange(PARA_RANGE)}`, sizeFix("para", PARA_RANGE));
  const hp = c.heading.size / c.para.size;
  const sp = c.sub.size / c.para.size;
  add("contrast", "sizes", "Heading vs paragraph", hp >= 2.5, 4, `${hp.toFixed(1)}× bigger · target 2.5× or more`,
    [{ label: `Heading ${Math.max(Math.ceil(c.para.size * 2.5), rule.headingRange[0])}px`, role: "heading", patch: { size: Math.max(Math.ceil(c.para.size * 2.5), rule.headingRange[0]) } }]);
  add("sub-step", "sizes", "Subtext between", sp >= 1.2 && c.sub.size < c.heading.size, 3, `${sp.toFixed(2)}× paragraph · target 1.2× or more`,
    [{ label: `Subtext ${Math.max(Math.ceil(c.para.size * 1.25), SUB_RANGE[0])}px`, role: "sub", patch: { size: Math.max(Math.ceil(c.para.size * 1.25), SUB_RANGE[0]) } }]);

  // ---- Alignment & spacing (23) ----
  const roles: TextRole[] = ["heading", "sub", "para"];
  const notLeft = roles.filter((r) => c[r].align !== "left");
  add("align", "spacing", "Text alignment", notLeft.length === 0, 6,
    notLeft.length === 0
      ? "All left-aligned with the label and buttons"
      : `${notLeft.map((r) => ROLE_NAME[r]).join(", ")} ${notLeft.length > 1 ? "are" : "is"} ${c[notLeft[0]].align}-aligned: line it up on the left edge`,
    notLeft.map((r) => ({ label: `${ROLE_NAME[r]} → Left`, role: r, patch: { align: "left" as TextAlign } })));

  const hT = trackingTarget("heading", c.heading.font);
  add("track-heading", "spacing", "Heading letter spacing", inRange(c.heading.tracking, hT), 4,
    `${fmt(c.heading.tracking)}px · target ${fmtRange(hT)}${PAIRING_FONTS[c.heading.font].uppercase ? " (all caps need a little air)" : " (big type looks better slightly tight)"}`,
    [{ label: `Set ${fmt(mid(hT))}px`, role: "heading", patch: { tracking: mid(hT) } }]);
  const subT = inRange(c.sub.tracking, TRACKING_TARGET.sub);
  const paraT = inRange(c.para.tracking, TRACKING_TARGET.para);
  add("track-body", "spacing", "Body letter spacing", subT && paraT, 3,
    `subtext ${fmt(c.sub.tracking)}px, paragraph ${fmt(c.para.tracking)}px · keep close to 0`,
    [
      ...(subT ? [] : [{ label: "Subtext 0px", role: "sub" as TextRole, patch: { tracking: 0 } }]),
      ...(paraT ? [] : [{ label: "Paragraph 0px", role: "para" as TextRole, patch: { tracking: 0 } }]),
    ]);

  add("lh-heading", "spacing", "Heading line height", inRange(c.heading.lineHeight, LINE_HEIGHT_TARGET.heading), 3,
    `${c.heading.lineHeight.toFixed(2)} · target ${fmtRange(LINE_HEIGHT_TARGET.heading, "")}`,
    [{ label: "Set 1.10", role: "heading", patch: { lineHeight: 1.1 } }]);
  const subLh = inRange(c.sub.lineHeight, LINE_HEIGHT_TARGET.sub);
  const paraLh = inRange(c.para.lineHeight, LINE_HEIGHT_TARGET.para);
  add("lh-body", "spacing", "Body line height", subLh && paraLh, 4,
    `subtext ${c.sub.lineHeight.toFixed(2)} (1.2 to 1.5), paragraph ${c.para.lineHeight.toFixed(2)} (1.5 to 1.7)`,
    [
      ...(subLh ? [] : [{ label: "Subtext 1.35", role: "sub" as TextRole, patch: { lineHeight: 1.35 } }]),
      ...(paraLh ? [] : [{ label: "Paragraph 1.60", role: "para" as TextRole, patch: { lineHeight: 1.6 } }]),
    ]);

  const gSub = inRange(c.sub.gap, GAP_TARGET.sub);
  const gPara = inRange(c.para.gap, GAP_TARGET.para);
  add("gaps", "spacing", "Space between blocks", gSub && gPara, 3,
    `heading→subtext ${Math.round(c.sub.gap)}px (12 to 24), subtext→paragraph ${Math.round(c.para.gap)}px (16 to 32)`,
    [
      ...(gSub ? [] : [{ label: "Heading gap 16px", role: "sub" as TextRole, patch: { gap: 16 } }]),
      ...(gPara ? [] : [{ label: "Paragraph gap 20px", role: "para" as TextRole, patch: { gap: 20 } }]),
    ]);

  const score = checks.reduce((sum, ch) => sum + ch.points, 0);
  return { score, checks, fontOk };
}

const ROLE_NAME: Record<TextRole, string> = { heading: "Heading", sub: "Subtext", para: "Paragraph" };
