import { describe, expect, it } from "vitest";
import { POSTER_MARGIN, POSTER_W, alignmentOf, scoreLayout, type LayoutBox } from "@/lib/game-engine/layout-scoring";

const M = POSTER_MARGIN;

function box(id: string, x: number, y: number, w = 400, h = 100, extra: Partial<LayoutBox> = {}): LayoutBox {
  return { id, x, y, w, h, targetY: y, ...extra };
}

describe("Layout Fixer scoring", () => {
  it("detects left, right and centre alignment within tolerance", () => {
    expect(alignmentOf({ x: M + 2, w: 300 }, 3)).toBe("left");
    expect(alignmentOf({ x: POSTER_W - M - 300, w: 300 }, 3)).toBe("right");
    expect(alignmentOf({ x: POSTER_W / 2 - 150, w: 300 }, 3)).toBe("center");
    expect(alignmentOf({ x: 137, w: 300 }, 3)).toBeNull();
  });

  it("gives full marks to a clean left-aligned layout", () => {
    const boxes = [box("logo", M, 80), box("title", M, 300), box("body", M, 500), box("cta", M, 700)];
    const res = scoreLayout(boxes);
    expect(res.score).toBe(100);
    expect(res.alignedPct).toBe(100);
  });

  it("penalises floating, overlapping and out-of-order elements", () => {
    const placed = [
      box("logo", M, 80, 400, 100, { targetY: 80 }),
      box("title", 151, 500, 400, 100, { targetY: 300 }),
      box("body", 190, 300, 400, 100, { targetY: 500 }),
      box("cta", 200, 330, 400, 100, { targetY: 700 }),
    ];
    const res = scoreLayout(placed);
    expect(res.score).toBeLessThan(60);
    expect(res.overlaps).toBeGreaterThan(0);
    expect(res.orderPct).toBeLessThan(100);
  });

  it("does not require corner labels to follow the main column", () => {
    const boxes = [
      box("title", M, 300),
      box("body", M, 500),
      box("footer-right", POSTER_W - M - 200, 1200, 200, 40, { corner: true }),
    ];
    expect(scoreLayout(boxes).consistencyPct).toBe(100);
  });
});
