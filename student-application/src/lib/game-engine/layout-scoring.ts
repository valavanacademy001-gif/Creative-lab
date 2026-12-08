/**
 * Layout Fixer scoring: judges a poster layout on design principles
 * (alignment, consistency, reading order, overlap, safe margins), not on exact positions.
 */

export const POSTER_W = 1080;
export const POSTER_H = 1350;
/** Safe margin on every side of the poster. */
export const POSTER_MARGIN = 80;

export type AlignMode = "left" | "center" | "right";

export interface LayoutBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Intended top of the element; only used to compare reading order. */
  targetY: number;
  /** Corner labels (footers, top tags) are excluded from the column-consistency check. */
  corner?: boolean;
}

export interface LayoutScore {
  score: number;
  alignedPct: number;
  consistencyPct: number;
  orderPct: number;
  overlaps: number;
  outside: number;
  /** Which alignment line each element sits on, or null if it floats. */
  alignment: Record<string, AlignMode | null>;
}

export function alignmentOf(box: Pick<LayoutBox, "x" | "w">, tol: number): AlignMode | null {
  const left = box.x;
  const right = box.x + box.w;
  const center = box.x + box.w / 2;
  if (Math.abs(left - POSTER_MARGIN) <= tol) return "left";
  if (Math.abs(right - (POSTER_W - POSTER_MARGIN)) <= tol) return "right";
  if (Math.abs(center - POSTER_W / 2) <= tol) return "center";
  return null;
}

function intersects(a: LayoutBox, b: LayoutBox, pad = 2): boolean {
  return (
    a.x + pad < b.x + b.w &&
    b.x + pad < a.x + a.w &&
    a.y + pad < b.y + b.h &&
    b.y + pad < a.y + a.h
  );
}

export function scoreLayout(boxes: LayoutBox[], tol = 3): LayoutScore {
  const n = boxes.length;
  if (n === 0) {
    return { score: 0, alignedPct: 0, consistencyPct: 0, orderPct: 0, overlaps: 0, outside: 0, alignment: {} };
  }

  // 1. Alignment: every element should sit on the left margin, the right margin or the centre line
  const alignment: Record<string, AlignMode | null> = {};
  let aligned = 0;
  for (const b of boxes) {
    const mode = alignmentOf(b, tol);
    alignment[b.id] = mode;
    if (mode) aligned++;
  }
  const alignedRatio = aligned / n;

  // 2. Consistency: main-column elements should share one alignment
  const column = boxes.filter((b) => !b.corner);
  const counts: Record<AlignMode, number> = { left: 0, center: 0, right: 0 };
  for (const b of column) {
    const mode = alignment[b.id];
    if (mode) counts[mode]++;
  }
  const dominant = Math.max(counts.left, counts.center, counts.right);
  const consistencyRatio = column.length > 0 ? dominant / column.length : 1;

  // 3. Reading order: elements meant to be higher must stay higher
  let pairs = 0;
  let correct = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = boxes[i];
      const b = boxes[j];
      if (Math.abs(a.targetY - b.targetY) < 30) continue;
      pairs++;
      const [upper, lower] = a.targetY < b.targetY ? [a, b] : [b, a];
      if (upper.y + upper.h / 2 < lower.y + lower.h / 2) correct++;
    }
  }
  const orderRatio = pairs > 0 ? correct / pairs : 1;

  // 4. Overlaps
  let overlaps = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (intersects(boxes[i], boxes[j])) overlaps++;
    }
  }
  const overlapRatio = Math.max(0, 1 - overlaps / Math.max(1, n / 2));

  // 5. Safe area: keep everything at least half a margin from the poster edge
  const inset = POSTER_MARGIN / 2;
  let outside = 0;
  for (const b of boxes) {
    if (b.x < inset || b.y < inset || b.x + b.w > POSTER_W - inset || b.y + b.h > POSTER_H - inset) {
      outside++;
    }
  }
  const insideRatio = 1 - outside / n;

  const score = Math.round(
    alignedRatio * 40 + consistencyRatio * 15 + orderRatio * 20 + overlapRatio * 15 + insideRatio * 10,
  );

  return {
    score,
    alignedPct: Math.round(alignedRatio * 100),
    consistencyPct: Math.round(consistencyRatio * 100),
    orderPct: Math.round(orderRatio * 100),
    overlaps,
    outside,
    alignment,
  };
}

/** Alignment tolerance in poster pixels per difficulty. */
export const LAYOUT_TOLERANCE = { beginner: 4, intermediate: 3, advanced: 2 } as const;
