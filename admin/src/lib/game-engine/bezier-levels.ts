import type { DifficultyLevel } from "@/types/database";

export type ModifierGuideKey = "shift" | "alt" | "ctrl";

export interface Point2D {
  x: number;
  y: number;
}

export type BezierNodeKind = "corner" | "smooth" | "broken";

export interface BezierNodeSpec {
  x: number;
  y: number;
  /** Absolute canvas coordinates for the incoming control handle (C2 of previous segment). */
  inHandle?: Point2D;
  /** Absolute canvas coordinates for the outgoing control handle (C1 of next segment). */
  outHandle?: Point2D;
  kind: BezierNodeKind;
  /** Contextual modifier key highlighted when placing or adjusting this node. */
  guideKey?: ModifierGuideKey;
  /** Short instructional prompt shown on the canvas for this step. */
  hint?: string;
}

export type CutoutSubjectMode = "person" | "object";

export interface CutoutSceneSpec {
  mode: CutoutSubjectMode;
  categoryLabel: string;
  backdropFrom: string;
  backdropTo: string;
  subjectFrom: string;
  subjectTo: string;
  rimColor: string;
}

export interface BezierStageSpec {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  closed: boolean;
  parNodes: number;
  requiredModifiers: ModifierGuideKey[];
  cutoutScene?: CutoutSceneSpec;
  nodes: BezierNodeSpec[];
}

function objScene(
  categoryLabel: string,
  backdropFrom = "#242B3D",
  backdropTo = "#141821",
  subjectFrom = "#3D465E",
  subjectTo = "#222736",
  rimColor = "#F3834E",
): CutoutSceneSpec {
  return {
    mode: "object",
    categoryLabel,
    backdropFrom,
    backdropTo,
    subjectFrom,
    subjectTo,
    rimColor,
  };
}

function personScene(
  categoryLabel: string,
  backdropFrom = "#2E2538",
  backdropTo = "#17141E",
  subjectFrom = "#4B3B48",
  subjectTo = "#251E28",
  rimColor = "#E7FA8C",
): CutoutSceneSpec {
  return {
    mode: "person",
    categoryLabel,
    backdropFrom,
    backdropTo,
    subjectFrom,
    subjectTo,
    rimColor,
  };
}

export interface DrawnBezierNode {
  x: number;
  y: number;
  inHandle: Point2D | null;
  outHandle: Point2D | null;
  broken: boolean;
}

const CANVAS_CX = 320;
const CANVAS_CY = 210;

/**
 * Helper to create a sharp corner anchor node with no curved handles.
 */
function corner(
  x: number,
  y: number,
  guideKey?: ModifierGuideKey,
  hint?: string,
): BezierNodeSpec {
  return { x, y, kind: "corner", guideKey, hint };
}

/**
 * Helper to create a smooth symmetric anchor where outHandle is offset (dx, dy)
 * and inHandle is mirrored (-dx, -dy).
 */
function smooth(
  x: number,
  y: number,
  dx: number,
  dy: number,
  guideKey?: ModifierGuideKey,
  hint?: string,
): BezierNodeSpec {
  return {
    x,
    y,
    inHandle: { x: x - dx, y: y - dy },
    outHandle: { x: x + dx, y: y + dy },
    kind: "smooth",
    guideKey,
    hint,
  };
}

/**
 * Helper to create an asymmetric cusp node (Alt + Drag breaks handle symmetry).
 */
function broken(
  x: number,
  y: number,
  inDx: number,
  inDy: number,
  outDx: number,
  outDy: number,
  guideKey: ModifierGuideKey = "alt",
  hint = "Hold Alt (Option) while dragging to break handle symmetry for the sharp corner.",
): BezierNodeSpec {
  return {
    x,
    y,
    inHandle: inDx === 0 && inDy === 0 ? undefined : { x: x + inDx, y: y + inDy },
    outHandle: outDx === 0 && outDy === 0 ? undefined : { x: x + outDx, y: y + outDy },
    kind: "broken",
    guideKey,
    hint,
  };
}

/**
 * Generates regular polygon corner nodes centered on the 640x420 workspace.
 */
function polygonNodes(
  sides: number,
  radius: number,
  startDeg = -90,
  cx = CANVAS_CX,
  cy = CANVAS_CY,
  guideFirst: ModifierGuideKey = "shift",
): BezierNodeSpec[] {
  const result: BezierNodeSpec[] = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((startDeg + (360 / sides) * i) * Math.PI) / 180;
    const x = Math.round(cx + Math.cos(rad) * radius);
    const y = Math.round(cy + Math.sin(rad) * radius);
    const usesShift = i === 1 || i === 2;
    result.push(
      corner(
        x,
        y,
        usesShift ? guideFirst : i === sides - 1 ? "ctrl" : undefined,
        usesShift
          ? "Hold Shift to lock horizontal, vertical, or 45-degree alignment."
          : i === sides - 1
            ? "Hold Ctrl to nudge any existing anchor before closing the path."
            : undefined,
      ),
    );
  }
  return result;
}

/**
 * Generates an N-pointed star polygon.
 */
function starNodes(
  points: number,
  outerR: number,
  innerR: number,
  cx = CANVAS_CX,
  cy = CANVAS_CY,
): BezierNodeSpec[] {
  const result: BezierNodeSpec[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const rad = ((-90 + (180 / points) * i) * Math.PI) / 180;
    const x = Math.round(cx + Math.cos(rad) * r);
    const y = Math.round(cy + Math.sin(rad) * r);
    result.push(
      corner(
        x,
        y,
        i % 4 === 1 ? "shift" : i === points * 2 - 1 ? "ctrl" : undefined,
        i % 4 === 1
          ? "Use Shift when aligning symmetric star arms."
          : i === points * 2 - 1
            ? "Hold Ctrl to refine star tip symmetry before closing."
            : undefined,
      ),
    );
  }
  return result;
}

/**
 * Generates an axis-aligned smooth ellipse/circle approximation with 4 cubic nodes.
 */
function ellipseNodes(
  rx: number,
  ry: number,
  cx = CANVAS_CX,
  cy = CANVAS_CY,
): BezierNodeSpec[] {
  const k = 0.5522847498;
  const kx = Math.round(rx * k);
  const ky = Math.round(ry * k);
  return [
    smooth(cx, cy - ry, kx, 0, "shift", "Drag horizontally while holding Shift for a level top tangent."),
    smooth(cx + rx, cy, 0, ky, "shift", "Drag vertically with Shift to keep the right tangent plumb."),
    smooth(cx, cy + ry, -kx, 0, "shift", "Drag left with Shift to mirror the bottom arc."),
    smooth(cx - rx, cy, 0, -ky, "ctrl", "Hold Ctrl to adjust handle length if one quadrant bulges."),
  ];
}

// ============================================================================
// 20 BEGINNER OBJECTS (Straight lines, 45/90 snaps, polygons, simple curves)
// ============================================================================
const BEGINNER_STAGES: BezierStageSpec[] = [
  {
    id: "beg-01",
    index: 1,
    title: "Right-Angle Corner",
    subtitle: "Snap straight horizontal and vertical segments cleanly.",
    closed: false,
    parNodes: 3,
    requiredModifiers: ["shift"],
    nodes: [
      corner(200, 130, "shift", "Click start anchor, then hold Shift to draw a dead-level horizontal line."),
      corner(440, 130, "shift", "Hold Shift and move straight down to lock the 90-degree turn."),
      corner(440, 310, "ctrl", "Hold Ctrl to drag any placed anchor into perfect overlap."),
    ],
  },
  {
    id: "beg-02",
    index: 2,
    title: "Isometric Z-Step",
    subtitle: "Master horizontal + 45° diagonal angle locking.",
    closed: false,
    parNodes: 4,
    requiredModifiers: ["shift"],
    nodes: [
      corner(170, 120, "shift", "Place top-left start node."),
      corner(370, 120, "shift", "Hold Shift for exact 0° horizontal stroke."),
      corner(250, 240, "shift", "Hold Shift to snap diagonally at 45° down-left."),
      corner(460, 240, "ctrl", "Hold Shift for final horizontal leg or Ctrl to adjust."),
    ],
  },
  {
    id: "beg-03",
    index: 3,
    title: "Equilateral Triangle",
    subtitle: "Close your first polygonal path at the origin point.",
    closed: true,
    parNodes: 3,
    requiredModifiers: ["shift"],
    nodes: polygonNodes(3, 125, -90),
  },
  {
    id: "beg-04",
    index: 4,
    title: "Precision Square",
    subtitle: "Keep all four edges orthogonal with Shift.",
    closed: true,
    parNodes: 4,
    requiredModifiers: ["shift"],
    nodes: [
      corner(220, 110),
      corner(420, 110, "shift", "Hold Shift to keep top edge flat."),
      corner(420, 310, "shift", "Hold Shift to drop straight vertically."),
      corner(220, 310, "shift", "Hold Shift going left, then click the first node to close."),
    ],
  },
  {
    id: "beg-05",
    index: 5,
    title: "Rotated Diamond",
    subtitle: "Connect 45-degree diagonals cleanly.",
    closed: true,
    parNodes: 4,
    requiredModifiers: ["shift"],
    nodes: [
      corner(320, 80, "shift", "Hold Shift to snap 45° diagonals between diamond vertices."),
      corner(450, 210, "shift", "45° diagonal down-right."),
      corner(320, 340, "shift", "45° diagonal down-left."),
      corner(190, 210, "ctrl", "Use Ctrl if any tip needs finer centering."),
    ],
  },
  {
    id: "beg-06",
    index: 6,
    title: "Right Arrow Chevron",
    subtitle: "Alternate horizontal bars with 45° arrowheads.",
    closed: true,
    parNodes: 7,
    requiredModifiers: ["shift"],
    nodes: [
      corner(160, 175),
      corner(340, 175, "shift", "Hold Shift for horizontal shaft."),
      corner(340, 120, "shift", "Hold Shift to step vertically up."),
      corner(480, 210, "ctrl", "Click tip, use Ctrl if tip needs alignment."),
      corner(340, 300, "shift", "Return to bottom shoulder."),
      corner(340, 245, "shift", "Hold Shift vertically up to bottom shaft."),
      corner(160, 245, "shift", "Hold Shift left to close arrow."),
    ],
  },
  {
    id: "beg-07",
    index: 7,
    title: "Minimalist House",
    subtitle: "Combine orthogonal walls with a pitched gable roof.",
    closed: true,
    parNodes: 5,
    requiredModifiers: ["shift"],
    nodes: [
      corner(210, 180),
      corner(320, 90, "ctrl", "Place roof apex; Ctrl adjusts peak centering."),
      corner(430, 180),
      corner(430, 320, "shift", "Hold Shift for plumb right wall."),
      corner(210, 320, "shift", "Hold Shift for level floor."),
    ],
  },
  {
    id: "beg-08",
    index: 8,
    title: "Regular Hexagon",
    subtitle: "Six balanced vertices with crisp corner angles.",
    closed: true,
    parNodes: 6,
    requiredModifiers: ["shift"],
    nodes: polygonNodes(6, 120, 0),
  },
  {
    id: "beg-09",
    index: 9,
    title: "Stop Octagon",
    subtitle: "Trace an 8-sided traffic sign using 45° snaps.",
    closed: true,
    parNodes: 8,
    requiredModifiers: ["shift"],
    nodes: polygonNodes(8, 120, 22.5),
  },
  {
    id: "beg-10",
    index: 10,
    title: "Lightning Bolt",
    subtitle: "Sharp diagonal zigzags meeting tight inner corners.",
    closed: true,
    parNodes: 6,
    requiredModifiers: ["shift", "ctrl"],
    nodes: [
      corner(350, 75),
      corner(235, 220, "ctrl", "Use Ctrl to fine-tune the inner waist."),
      corner(315, 220, "shift", "Hold Shift for flat middle bridge."),
      corner(275, 345),
      corner(405, 195),
      corner(325, 195, "shift", "Hold Shift for parallel upper bridge."),
    ],
  },
  {
    id: "beg-11",
    index: 11,
    title: "Five-Point Star",
    subtitle: "Maintain steady alternation between outer tips and inner valleys.",
    closed: true,
    parNodes: 10,
    requiredModifiers: ["shift", "ctrl"],
    nodes: starNodes(5, 130, 54),
  },
  {
    id: "beg-12",
    index: 12,
    title: "Cross Plus Badge",
    subtitle: "Twelve orthogonal anchors — pure Shift discipline.",
    closed: true,
    parNodes: 12,
    requiredModifiers: ["shift"],
    nodes: [
      corner(280, 95),
      corner(360, 95, "shift"),
      corner(360, 170, "shift"),
      corner(435, 170, "shift"),
      corner(435, 250, "shift"),
      corner(360, 250, "shift"),
      corner(360, 325, "shift"),
      corner(280, 325, "shift"),
      corner(280, 250, "shift"),
      corner(205, 250, "shift"),
      corner(205, 170, "shift"),
      corner(280, 170, "shift", "Hold Shift through every 90° turn."),
    ],
  },
  {
    id: "beg-13",
    index: 13,
    title: "Staircase Ribbon",
    subtitle: "Repeating rhythmic 90-degree steps.",
    closed: false,
    parNodes: 7,
    requiredModifiers: ["shift"],
    nodes: [
      corner(150, 310),
      corner(235, 310, "shift"),
      corner(235, 240, "shift"),
      corner(320, 240, "shift"),
      corner(320, 170, "shift"),
      corner(405, 170, "shift"),
      corner(405, 100, "ctrl", "Hold Shift on every tread; Ctrl to balance step widths."),
    ],
  },
  {
    id: "beg-14",
    index: 14,
    title: "Hourglass Frame",
    subtitle: "Crisp crossed diagonals with parallel horizontal caps.",
    closed: true,
    parNodes: 6,
    requiredModifiers: ["shift"],
    nodes: [
      corner(215, 95),
      corner(425, 95, "shift", "Hold Shift for horizontal cap."),
      corner(345, 210),
      corner(425, 325),
      corner(215, 325, "shift", "Hold Shift for horizontal base."),
      corner(295, 210, "ctrl", "Hold Ctrl to center the pinched neck."),
    ],
  },
  {
    id: "beg-15",
    index: 15,
    title: "Single Arch Bridge",
    subtitle: "Pull your first symmetric Bézier tangent handle!",
    closed: false,
    parNodes: 3,
    requiredModifiers: ["shift", "ctrl"],
    nodes: [
      corner(150, 280),
      smooth(320, 120, 115, 0, "shift", "Click peak & drag RIGHT while holding Shift to pull horizontal handles."),
      corner(490, 280, "ctrl", "Hold Ctrl if you want to pull the peak handles wider."),
    ],
  },
  {
    id: "beg-16",
    index: 16,
    title: "Smooth S-Wave",
    subtitle: "Click & drag handles to flow seamlessly between two inflection curves.",
    closed: false,
    parNodes: 3,
    requiredModifiers: ["shift", "ctrl"],
    nodes: [
      smooth(150, 260, 0, -90, "shift", "Click start & drag UP with Shift to aim the initial upward tangent."),
      smooth(320, 210, 60, -60, "ctrl", "Drag down-right at center; use Ctrl later to balance S-curve tension."),
      smooth(490, 160, 0, -90, "shift", "Drag UP with Shift at end node to complete the S-curve."),
    ],
  },
  {
    id: "beg-17",
    index: 17,
    title: "True Vector Circle",
    subtitle: "Construct a clean 4-node circle using Shift-locked tangent handles.",
    closed: true,
    parNodes: 4,
    requiredModifiers: ["shift", "ctrl"],
    nodes: ellipseNodes(115, 115),
  },
  {
    id: "beg-18",
    index: 18,
    title: "Horizontal Ellipse",
    subtitle: "Stretch handles horizontally wider than vertically.",
    closed: true,
    parNodes: 4,
    requiredModifiers: ["shift", "ctrl"],
    nodes: ellipseNodes(165, 95),
  },
  {
    id: "beg-19",
    index: 19,
    title: "Stadium Pill Button",
    subtitle: "Straight Shift segments meeting semicircular end-caps.",
    closed: true,
    parNodes: 4,
    requiredModifiers: ["shift", "alt"],
    nodes: [
      broken(220, 145, -55, 0, 0, 0, "alt", "Hold Alt to retract outgoing handle to 0 for a flat top line."),
      broken(420, 145, 0, 0, 55, 0, "alt", "Hold Alt and drag RIGHT to start the right semicircle curve."),
      broken(420, 275, 55, 0, 0, 0, "shift", "Straight bottom leg after rounded end."),
      broken(220, 275, 0, 0, -55, 0, "alt", "Hold Alt to curve around the left end-cap."),
    ],
  },
  {
    id: "beg-20",
    index: 20,
    title: "Bookmark Shield Tab",
    subtitle: "Straight ribbon sides flowing into an angled V-notch base.",
    closed: true,
    parNodes: 5,
    requiredModifiers: ["shift", "ctrl"],
    nodes: [
      corner(225, 90),
      corner(415, 90, "shift", "Hold Shift across top edge."),
      corner(415, 325, "shift", "Hold Shift down right side."),
      corner(320, 260, "ctrl", "Place center notch vertex; Ctrl ensures exact center."),
      corner(225, 325, "shift", "Hold Shift to finish cleanly back at start."),
    ],
  },
];

// ============================================================================
// 20 INTERMEDIATE CUT-OUTS (01–12 Product Objects · 13–20 Person Portrait Busts)
// ============================================================================
const INTERMEDIATE_STAGES: BezierStageSpec[] = [
  {
    id: "int-01",
    index: 1,
    title: "Glass Teardrop Flacon",
    subtitle: "Object Cut-Out · Trace smooth glass belly and Alt-split neck tip.",
    closed: true,
    parNodes: 4,
    requiredModifiers: ["alt", "shift"],
    cutoutScene: objScene("Product Cut-Out · Glass"),
    nodes: [
      broken(320, 85, -35, 60, 35, 60, "alt", "Hold Alt at bottle apex to split left and right shoulders."),
      smooth(415, 250, 0, 62, "shift", "Hold Shift straight down for right glass contour."),
      smooth(320, 335, -55, 0, "shift", "Hold Shift horizontally left along base."),
      smooth(225, 250, 0, -62, "shift", "Hold Shift straight up back toward top apex."),
    ],
  },
  {
    id: "int-02",
    index: 2,
    title: "Sculpted Heart Perfume Box",
    subtitle: "Object Cut-Out · Cut out double-cusp luxury packaging silhouette.",
    closed: true,
    parNodes: 4,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: objScene("Product Cut-Out · Luxury", "#34222B", "#1A1217", "#593040", "#2C1822", "#F3834E"),
    nodes: [
      broken(320, 150, -35, -60, 35, -60, "alt", "Center cleft: drag up-left, then hold Alt to swing right handle up-right."),
      smooth(445, 165, 0, 65, "shift", "Drag straight down with Shift for full right curve."),
      broken(320, 335, 65, -45, -65, -45, "alt", "Base tip: hold Alt while dragging to form crisp lower point."),
      smooth(195, 165, 0, -65, "ctrl", "Hold Ctrl to adjust left contour balance."),
    ],
  },
  {
    id: "int-03",
    index: 3,
    title: "Ceramic Espresso Cup",
    subtitle: "Object Cut-Out · Clean flat rim into tapered ceramic body.",
    closed: true,
    parNodes: 4,
    requiredModifiers: ["shift", "alt"],
    cutoutScene: objScene("Product Cut-Out · Studio", "#28221D", "#151210", "#54463B", "#2C241E", "#E7FA8C"),
    nodes: [
      broken(205, 130, 0, 0, 18, 95, "alt", "Rim left: flat lip top, hold Alt to sweep down cup wall."),
      broken(255, 305, -25, -25, 45, 18, "alt", "Foot left: hold Alt to flatten into cup base curve."),
      broken(385, 305, -45, 18, 25, -25, "alt", "Foot right: mirror cleanly with Alt."),
      broken(435, 130, -18, 95, 0, 0, "shift", "Hold Shift horizontally back across top rim."),
    ],
  },
  {
    id: "int-04",
    index: 4,
    title: "Botanical Leaf Pendant",
    subtitle: "Object Cut-Out · Mirrored organic jewelry cutout with razor tips.",
    closed: true,
    parNodes: 4,
    requiredModifiers: ["alt", "shift"],
    cutoutScene: objScene("Jewelry Cut-Out", "#1B2E29", "#0F1917", "#2F574A", "#192F28", "#E7FA8C"),
    nodes: [
      broken(320, 80, -70, 50, 70, 50, "alt", "Leaf tip: break symmetry with Alt so both edges meet cleanly."),
      smooth(420, 210, 0, 75, "shift", "Hold Shift vertically down outer edge."),
      broken(320, 340, 70, -50, -70, -50, "alt", "Stem base: hold Alt again to form the lower cusp point."),
      smooth(220, 210, 0, -75, "ctrl", "Use Ctrl afterward to balance pendant symmetry."),
    ],
  },
  {
    id: "int-05",
    index: 5,
    title: "Studio Perfume Bottle",
    subtitle: "Object Cut-Out · Straight spray atomizer cap meeting rounded shoulders.",
    closed: true,
    parNodes: 8,
    requiredModifiers: ["shift", "alt"],
    cutoutScene: objScene("Product Cut-Out · Bottle"),
    nodes: [
      corner(285, 95),
      corner(355, 95, "shift"),
      corner(355, 145, "shift"),
      broken(425, 175, -35, 0, 12, 35, "alt", "Right glass shoulder: break downward along side wall."),
      smooth(420, 315, 0, 20),
      smooth(220, 315, -12, 0, "shift"),
      broken(215, 175, -12, 35, 35, 0, "alt", "Left glass shoulder into flat collar."),
      corner(285, 145, "shift"),
    ],
  },
  {
    id: "int-06",
    index: 6,
    title: "Over-Ear Studio Headphones",
    subtitle: "Tech Cut-Out · Mask the wide headband arch and twin padded earcups.",
    closed: true,
    parNodes: 8,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: objScene("Tech Cut-Out · Audio", "#1F2638", "#12151F", "#38425E", "#1F2536", "#F3834E"),
    nodes: [
      smooth(320, 90, 95, 0, "shift", "Top headband crown: pull horizontal Shift handles."),
      broken(455, 220, 15, -75, 25, 15, "alt", "Hinge into right earcup pad."),
      smooth(450, 305, -20, 30),
      corner(405, 310),
      broken(395, 220, 0, 25, -25, -55, "alt", "Inner earcup up under padded bridge."),
      broken(245, 220, 25, -55, 0, 25, "alt"),
      corner(235, 310),
      smooth(190, 305, -20, -30, "ctrl", "Left outer pad back up to headband."),
    ],
  },
  {
    id: "int-07",
    index: 7,
    title: "Studio Lightbulb Cut-Out",
    subtitle: "Object Cut-Out · Smooth frosted dome tapering into threaded base.",
    closed: true,
    parNodes: 6,
    requiredModifiers: ["shift", "alt"],
    cutoutScene: objScene("Product Cut-Out · Lighting", "#2E2A1E", "#171510", "#595035", "#2B2619", "#E7FA8C"),
    nodes: [
      smooth(320, 80, 72, 0, "shift"),
      smooth(415, 175, 0, 55),
      broken(355, 275, 22, -35, 0, 0, "alt", "Neck taper into straight threaded screw collar."),
      corner(355, 335, "shift"),
      corner(285, 335, "shift"),
      broken(285, 275, 0, 0, -22, -35, "alt", "Mirror left neck upward into glass dome."),
    ],
  },
  {
    id: "int-08",
    index: 8,
    title: "Minimalist Desk Lamp",
    subtitle: "Object Cut-Out · Angled shade hood + curved stem + flat weighted base.",
    closed: true,
    parNodes: 7,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: objScene("Product Cut-Out · Decor"),
    nodes: [
      corner(205, 120),
      broken(305, 95, -45, -12, 45, 55, "alt", "Lamp shade apex into angled arm."),
      corner(395, 295),
      corner(425, 325, "shift"),
      corner(255, 325, "shift"),
      broken(335, 295, -35, 0, 15, -55, "alt", "Inner arm back up under tilted shade."),
      corner(235, 185, "ctrl"),
    ],
  },
  {
    id: "int-09",
    index: 9,
    title: "Smartphone & Camera Bump",
    subtitle: "Tech Cut-Out · Precision rounded corners with straight bezel walls.",
    closed: true,
    parNodes: 8,
    requiredModifiers: ["shift", "alt"],
    cutoutScene: objScene("Tech Cut-Out · Mobile"),
    nodes: [
      broken(255, 85, -18, 0, 0, 0, "alt", "Top bezel edge: retract handle cleanly with Alt."),
      broken(385, 85, 0, 0, 18, 0, "alt"),
      broken(405, 105, 0, -18, 0, 0, "shift"),
      broken(405, 315, 0, 0, 0, 18, "alt"),
      broken(385, 335, 18, 0, 0, 0, "shift"),
      broken(255, 335, 0, 0, -18, 0, "alt"),
      broken(235, 315, 0, 18, 0, 0, "shift"),
      broken(235, 105, 0, -18, 0, 0, "alt"),
    ],
  },
  {
    id: "int-10",
    index: 10,
    title: "Sneaker Side Profile",
    subtitle: "Footwear Cut-Out · Trace curved toe box, tongue collar, and crisp sole.",
    closed: true,
    parNodes: 7,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: objScene("Footwear Cut-Out", "#2B2029", "#161116", "#59394F", "#2D1D29", "#F3834E"),
    nodes: [
      corner(165, 180),
      broken(235, 200, -25, 25, 35, -35, "alt", "Ankle collar valley rising onto sneaker tongue."),
      broken(285, 155, -15, 12, 35, 45, "alt", "Tongue peak down curved lace vamp."),
      broken(445, 235, -35, -20, 45, 10, "alt", "Front toe box sweep."),
      broken(495, 275, 0, -18, 0, 0, "shift", "Toe bumper onto flat midsole."),
      corner(160, 275, "shift", "Hold Shift horizontally along rubber sole."),
      corner(165, 180, "ctrl", "Heel counter back to collar top."),
    ],
  },
  {
    id: "int-11",
    index: 11,
    title: "Podcast Studio Microphone",
    subtitle: "Tech Cut-Out · Pill capsule grille mounted on an angled U-yoke stand.",
    closed: true,
    parNodes: 8,
    requiredModifiers: ["shift", "alt"],
    cutoutScene: objScene("Tech Cut-Out · Mic"),
    nodes: [
      smooth(320, 85, 45, 0, "shift"),
      broken(375, 145, 0, -35, 0, 0, "alt"),
      corner(375, 235, "shift"),
      corner(340, 270),
      corner(340, 330, "shift"),
      corner(300, 330, "shift"),
      corner(300, 270),
      broken(265, 235, 0, 0, 0, -55, "alt", "Left grille edge curving up back to top cap."),
    ],
  },
  {
    id: "int-12",
    index: 12,
    title: "Retro Instant Camera",
    subtitle: "Tech Cut-Out · Iconic boxy viewfinder + flash tab silhouette.",
    closed: true,
    parNodes: 8,
    requiredModifiers: ["shift", "ctrl"],
    cutoutScene: objScene("Tech Cut-Out · Camera"),
    nodes: [
      corner(185, 130),
      corner(245, 130, "shift"),
      corner(265, 95),
      corner(375, 95, "shift", "Top viewfinder prism roof."),
      corner(395, 130),
      corner(455, 130, "shift"),
      corner(455, 315, "shift"),
      corner(185, 315, "shift"),
    ],
  },
  // --- Stages 13-20: Person Head & Shoulder Portrait Cut-Outs ---
  {
    id: "int-13",
    index: 13,
    title: "Studio Portrait Bust",
    subtitle: "Person Cut-Out · Clip smooth head crown, neck taper, and broad shoulders.",
    closed: true,
    parNodes: 8,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: personScene("Person Bust · Clean"),
    nodes: [
      smooth(320, 75, 55, 0, "shift", "Crown of head: pull flat horizontal Shift handles."),
      smooth(378, 145, 0, 48, "shift", "Right temple & jaw contour."),
      broken(350, 215, 18, -18, 22, 18, "alt", "Neck-to-collar notch: hold Alt to break cleanly onto shoulder."),
      broken(455, 275, -35, -22, 10, 45, "alt", "Right shoulder curve dropping down torso side."),
      corner(455, 345, "shift"),
      corner(185, 345, "shift", "Hold Shift horizontally across bottom portrait crop."),
      broken(185, 275, -10, 45, 35, -22, "alt", "Left shoulder rising smoothly toward neck."),
      broken(290, 215, -22, 18, -18, -18, "alt", "Left neck crease curving up jaw back to crown."),
    ],
  },
  {
    id: "int-14",
    index: 14,
    title: "Bob Haircut Portrait",
    subtitle: "Person Cut-Out · Trace flared bob-cut hair ends tucking under the chin.",
    closed: true,
    parNodes: 8,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: personScene("Person Bust · Portrait", "#322230", "#171117", "#5C3855", "#291A27", "#F3834E"),
    nodes: [
      smooth(320, 72, 68, 0, "shift"),
      smooth(405, 165, 8, 55),
      broken(365, 225, 25, -10, 28, 16, "alt", "Bob curl flip: break sharply at hair end onto collar."),
      broken(450, 285, -30, -25, 5, 35, "alt"),
      corner(450, 345, "shift"),
      corner(190, 345, "shift"),
      broken(190, 285, -5, 35, 30, -25, "alt"),
      broken(275, 225, -28, 16, -25, -10, "alt", "Mirror left bob flip curving upward."),
    ],
  },
  {
    id: "int-15",
    index: 15,
    title: "Streetwear Hoodie Bust",
    subtitle: "Person Cut-Out · Raised sweatshirt hood silhouette meeting relaxed shoulders.",
    closed: true,
    parNodes: 8,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: personScene("Person Bust · Streetwear"),
    nodes: [
      smooth(320, 68, 78, 0, "shift"),
      smooth(405, 155, 0, 58, "shift"),
      broken(390, 225, 18, -12, 35, 18, "alt", "Hood fold crease: hold Alt to sweep across right shoulder."),
      smooth(460, 290, 0, 35),
      corner(460, 345, "shift"),
      corner(180, 345, "shift"),
      smooth(180, 290, 0, -35),
      broken(250, 225, -35, 18, -18, -12, "alt"),
    ],
  },
  {
    id: "int-16",
    index: 16,
    title: "Baseball Cap Side Profile",
    subtitle: "Person Cut-Out · Trace sharp cap visor bill, nose ridge, and jawline.",
    closed: true,
    parNodes: 9,
    requiredModifiers: ["alt", "shift", "ctrl"],
    cutoutScene: personScene("Person Profile · Cap", "#1E2B38", "#10161D", "#354B61", "#1B2530", "#E7FA8C"),
    nodes: [
      smooth(290, 80, 65, 0, "shift", "Cap crown top."),
      broken(375, 125, -5, -35, 45, 5, "alt", "Cap bill junction: hold Alt to extend visor forward."),
      broken(455, 145, -25, -10, -45, 5, "alt", "Tip of cap visor returning toward brow."),
      broken(370, 165, 15, -5, 15, 25, "alt", "Forehead down into nose bridge."),
      corner(390, 195),
      broken(365, 235, 12, -12, -25, 18, "alt", "Chin tuck back along neck."),
      corner(345, 285),
      corner(410, 345, "shift"),
      corner(205, 345, "shift"),
    ],
  },
  {
    id: "int-17",
    index: 17,
    title: "DJ Headphones Portrait",
    subtitle: "Person Cut-Out · Double-earcup protrusions around a studio portrait bust.",
    closed: true,
    parNodes: 10,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: personScene("Person Bust · DJ Studio"),
    nodes: [
      smooth(320, 70, 62, 0, "shift"),
      broken(395, 130, 0, -35, 22, 10, "alt", "Right temple into protruding headphone earcup."),
      smooth(410, 185, 0, 25),
      broken(360, 230, 15, 5, 35, 20, "alt"),
      corner(450, 285),
      corner(450, 345, "shift"),
      corner(190, 345, "shift"),
      corner(190, 285),
      broken(280, 230, -35, 20, -15, 5, "alt"),
      broken(230, 185, 0, 25, 0, -35, "ctrl", "Balance left earcup symmetry with Ctrl."),
    ],
  },
  {
    id: "int-18",
    index: 18,
    title: "Ponytail Athlete Bust",
    subtitle: "Person Cut-Out · Smooth head curve breaking into a flowing back ponytail.",
    closed: true,
    parNodes: 9,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: personScene("Person Bust · Sport", "#24302C", "#121816", "#3B524A", "#1E2925", "#E7FA8C"),
    nodes: [
      smooth(335, 80, 52, 0, "shift"),
      smooth(385, 165, 0, 42),
      broken(355, 225, 18, -12, 35, 20, "alt"),
      corner(440, 285),
      corner(440, 345, "shift"),
      corner(195, 345, "shift"),
      broken(255, 240, -30, 20, -35, -15, "alt", "Left shoulder up to hair tail tip."),
      broken(205, 210, 10, 35, 15, -55, "alt", "Swooping ponytail tip rising back into hair tie."),
      broken(265, 135, -18, -10, 12, -45, "alt"),
    ],
  },
  {
    id: "int-19",
    index: 19,
    title: "Tailored Blazer Portrait",
    subtitle: "Person Cut-Out · Structured jawline, crisp shirt collar, and padded blazer.",
    closed: true,
    parNodes: 9,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: personScene("Person Bust · Editorial"),
    nodes: [
      smooth(320, 72, 52, 0, "shift"),
      broken(372, 165, 0, -45, -12, 42, "alt", "Temple down sharp jawline corner."),
      broken(348, 225, 12, -15, 20, 8, "alt"),
      corner(455, 270, "shift", "Tailored blazer shoulder pad line."),
      corner(465, 345, "shift"),
      corner(175, 345, "shift"),
      corner(185, 270, "shift"),
      broken(292, 225, -20, 8, -12, -15, "alt"),
      broken(268, 165, 12, 42, 0, -45, "alt"),
    ],
  },
  {
    id: "int-20",
    index: 20,
    title: "Wide Sun Hat Portrait",
    subtitle: "Person Cut-Out · Wide curved hat brim slicing sharply into the shoulder crop.",
    closed: true,
    parNodes: 7,
    requiredModifiers: ["alt", "shift", "ctrl"],
    cutoutScene: personScene("Person Bust · Sun Hat", "#332920", "#1A1410", "#5E4B39", "#2E241C", "#F3834E"),
    nodes: [
      smooth(320, 75, 65, 0, "shift"),
      broken(455, 185, -35, -45, -45, 25, "alt", "Right hat brim curl tucking under brim shadow."),
      broken(375, 235, 25, -12, 45, 18, "alt"),
      corner(445, 345, "shift"),
      corner(195, 345, "shift"),
      broken(265, 235, -45, 18, -25, -12, "alt"),
      broken(185, 185, 45, 25, 35, -45, "ctrl", "Left hat brim arch — balance sweep with Ctrl."),
    ],
  },
];

// ============================================================================
// 20 ADVANCED CUT-OUTS (01–08 Intricate Objects · 09–20 Full-Body People)
// ============================================================================
const ADVANCED_STAGES: BezierStageSpec[] = [
  {
    id: "adv-01",
    index: 1,
    title: "Classic Sports Car Cut-Out",
    subtitle: "Vehicle Cut-Out · Sweeping fenders, tight glass pillar, and wheel arch cusps.",
    closed: true,
    parNodes: 9,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: objScene("Vehicle Cut-Out · Auto", "#232B3A", "#12161E", "#41516E", "#1F2636", "#F3834E"),
    nodes: [
      broken(125, 260, 0, 0, 5, -55, "alt", "Rear bumper: hold Alt to sweep up across the tail deck."),
      broken(205, 195, -35, 5, 35, -55, "alt", "Rear deck to fastback roof — split corner with Alt."),
      smooth(315, 130, -55, 0, "shift", "Roofline crown — drag horizontally with Shift."),
      broken(410, 190, -25, -40, 65, 5, "alt", "Base of windshield — break steeply into long hood."),
      broken(515, 240, -15, -35, 0, 35, "alt", "Front nose tip."),
      broken(460, 275, 25, 0, -25, -45, "alt", "Front wheel arch cusp."),
      broken(395, 275, 25, -45, 0, 0, "alt", "Hold Shift along flat rocker panel."),
      broken(235, 275, 0, 0, -25, -45, "shift"),
      broken(170, 275, 25, -45, -25, 0, "ctrl", "Rear wheel arch — nudge spacing with Ctrl."),
    ],
  },
  {
    id: "adv-02",
    index: 2,
    title: "Electric Guitar Cut-Out",
    subtitle: "Instrument Cut-Out · Double-cutaway asymmetrical horns and waist curves.",
    closed: true,
    parNodes: 8,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: objScene("Instrument Cut-Out", "#311E22", "#170F11", "#5E323B", "#2C181C", "#F3834E"),
    nodes: [
      broken(275, 95, 20, 35, 35, 10, "alt", "Upper bass horn tip."),
      broken(325, 130, -15, 0, 15, 0, "alt", "Neck pocket notch."),
      broken(375, 115, -25, 10, 15, 40, "alt", "Lower treble horn tip."),
      smooth(395, 205, -25, 30),
      smooth(440, 290, 0, 55, "shift"),
      smooth(320, 350, -75, 0, "shift"),
      smooth(200, 285, 0, -55, "shift"),
      smooth(240, 195, 25, -45, "ctrl", "Sculpt waist curves with Ctrl."),
    ],
  },
  {
    id: "adv-03",
    index: 3,
    title: "Pro DSLR Camera Body",
    subtitle: "Gear Cut-Out · Rounded right handgrip, prism hump, and sharp dial shoulder.",
    closed: true,
    parNodes: 9,
    requiredModifiers: ["shift", "alt"],
    cutoutScene: objScene("Camera Cut-Out · DSLR"),
    nodes: [
      corner(165, 155),
      corner(245, 155, "shift"),
      corner(270, 110),
      corner(370, 110, "shift", "Hold Shift across pentaprism roof."),
      corner(395, 155),
      broken(475, 155, -25, 0, 22, 0, "alt", "Hold Alt at shoulder to round off right grip corner."),
      smooth(495, 235, 0, 55, "shift"),
      broken(165, 315, 25, 0, -25, 0, "shift"),
      smooth(145, 235, 0, -55, "shift"),
    ],
  },
  {
    id: "adv-04",
    index: 4,
    title: "Vintage Skeleton Key",
    subtitle: "Object Cut-Out · Curved trefoil bow welded into crisp notched key teeth.",
    closed: true,
    parNodes: 10,
    requiredModifiers: ["shift", "alt"],
    cutoutScene: objScene("Object Cut-Out · Antique", "#2E291F", "#16140F", "#574B36", "#2B251B", "#E7FA8C"),
    nodes: [
      smooth(165, 210, 0, -55, "shift"),
      broken(235, 155, -40, -15, 25, 30, "alt", "Bow shoulder into collar."),
      corner(275, 185, "shift"),
      corner(465, 185, "shift", "Hold Shift along straight key shaft."),
      corner(465, 275, "shift"),
      corner(435, 275, "shift"),
      corner(435, 245, "shift"),
      corner(405, 245, "shift"),
      corner(405, 275, "shift"),
      broken(275, 235, 35, 0, -35, 30, "alt", "Lower collar back into curved key bow."),
    ],
  },
  {
    id: "adv-05",
    index: 5,
    title: "Acoustic Violin Cut-Out",
    subtitle: "Instrument Cut-Out · Pinching C-bout waist cuts with slim scroll neck.",
    closed: true,
    parNodes: 10,
    requiredModifiers: ["alt", "shift", "ctrl"],
    cutoutScene: objScene("Instrument Cut-Out · Violin", "#362218", "#180F0B", "#633B27", "#301D13", "#F3834E"),
    nodes: [
      corner(308, 70),
      corner(332, 70, "shift"),
      broken(335, 145, 0, 0, 35, 12, "alt", "Neck heel into upper right bout curve."),
      broken(375, 190, 5, -25, -22, 18, "alt"),
      broken(365, 235, -18, -15, 35, 15, "alt", "C-bout waist into wide lower bout."),
      smooth(385, 315, 0, 38),
      smooth(255, 315, 0, -38),
      broken(275, 235, -35, 15, 18, -15, "alt"),
      broken(265, 190, 22, 18, -5, -25, "alt"),
      broken(305, 145, -35, 12, 0, 0, "ctrl"),
    ],
  },
  {
    id: "adv-06",
    index: 6,
    title: "Butterfly Wing Specimen",
    subtitle: "Nature Cut-Out · Forewing and hindwing scallops clipped cleanly out.",
    closed: true,
    parNodes: 7,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: objScene("Nature Cut-Out · Wing", "#1E2B35", "#10161B", "#35536B", "#1A2936", "#E7FA8C"),
    nodes: [
      broken(385, 210, -45, -85, -105, -110, "alt", "Thorax root: pull sweeping upper forewing edge."),
      smooth(160, 110, -35, 55),
      smooth(200, 225, 55, 15, "ctrl", "Tune forewing outer margin curvature with Ctrl."),
      broken(285, 245, -25, 0, -55, 35, "alt", "Wing waist notch: break downward into hindwing."),
      smooth(205, 335, 35, 35),
      smooth(340, 320, 35, -35),
      broken(385, 210, -15, 55, 0, 0, "alt"),
    ],
  },
  {
    id: "adv-07",
    index: 7,
    title: "Retro Racing Rocket",
    subtitle: "Object Cut-Out · Curved ogive fuselage meeting razor-sharp delta fins.",
    closed: true,
    parNodes: 9,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: objScene("Object Cut-Out · Aero"),
    nodes: [
      broken(320, 70, -45, 65, 45, 65, "alt", "Nose cone apex: symmetric split with Alt."),
      broken(375, 245, 15, -75, 45, 35, "alt", "Right hull to fin flare."),
      corner(425, 320),
      corner(355, 295, "shift"),
      corner(345, 330),
      corner(295, 330, "shift", "Hold Shift horizontally across thruster nozzle."),
      corner(285, 295),
      corner(215, 320),
      broken(265, 245, -45, 35, -15, -75, "ctrl", "Mirror left fin cleanly using Ctrl."),
    ],
  },
  {
    id: "adv-08",
    index: 8,
    title: "Soaring Swallow Bird",
    subtitle: "Nature Cut-Out · Wing camber, razor beak tip, and forked tail feathers.",
    closed: true,
    parNodes: 9,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: objScene("Wildlife Cut-Out"),
    nodes: [
      broken(490, 150, -65, -25, -40, 25, "alt", "Beak tip: sharp upper/lower mandible split via Alt."),
      smooth(415, 185, -35, 15),
      broken(365, 285, 35, -35, -45, 20, "alt", "Belly curve into tail."),
      corner(165, 320),
      broken(255, 235, -30, 25, -40, -35, "alt", "Tail notch cusp."),
      corner(145, 220),
      broken(275, 180, -55, 20, -75, -55, "alt", "Sweep high up toward left wingtip."),
      broken(205, 85, 45, 25, 85, 35, "ctrl", "Wing apex: refine graceful camber with Ctrl."),
      smooth(380, 145, 45, -15),
    ],
  },
  // --- Stages 09-20: Full-Body Action & Editorial Person Cut-Outs ---
  {
    id: "adv-09",
    index: 9,
    title: "Fashion Model Coat Pose",
    subtitle: "Full-Body Person Cut-Out · Head contour, flared trench hem, and tall boots.",
    closed: true,
    parNodes: 11,
    requiredModifiers: ["alt", "shift", "ctrl"],
    cutoutScene: personScene("Full-Body Person · Fashion", "#2D2336", "#16111B", "#523B61", "#261B2E", "#E7FA8C"),
    nodes: [
      smooth(320, 62, 24, 0, "shift"),
      broken(342, 118, 5, -15, 22, 12, "alt", "Jaw into padded trench shoulder."),
      corner(378, 165),
      broken(395, 255, -8, -35, -18, 12, "alt", "Flared coat hem corner cutting inward to knee."),
      corner(352, 265),
      corner(365, 355, "shift"),
      corner(332, 355, "shift"),
      corner(320, 275, "ctrl", "Inner stance arch."),
      corner(298, 355, "shift"),
      corner(265, 355, "shift"),
      broken(248, 255, 18, 12, 8, -35, "alt", "Left coat flare rising up left arm & neck."),
    ],
  },
  {
    id: "adv-10",
    index: 10,
    title: "Sprinter Running Stride",
    subtitle: "Action Person Cut-Out · Leaning torso, bent pumping arms, and kicking leg.",
    closed: true,
    parNodes: 11,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: personScene("Action Person · Sprint", "#212D38", "#10161C", "#3A5268", "#1A2530", "#F3834E"),
    nodes: [
      smooth(360, 68, 22, 4),
      broken(375, 120, 6, -12, 32, 10, "alt", "Chin out toward leading bent elbow & fist."),
      corner(425, 155),
      broken(365, 185, 20, -5, 18, 35, "alt", "Chest leaning down into raised forward knee."),
      corner(435, 245),
      corner(405, 330),
      corner(375, 320),
      broken(335, 235, 18, 20, -35, 25, "alt", "Waist into trailing extended back kick leg."),
      corner(215, 315),
      corner(205, 285),
      broken(295, 165, -28, 35, 18, -32, "alt", "Trailing back shoulder up toward head."),
    ],
  },
  {
    id: "adv-11",
    index: 11,
    title: "Yoga Warrior Pose",
    subtitle: "Action Person Cut-Out · Overhead reaching arms meeting deep lunge stance.",
    closed: true,
    parNodes: 11,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: personScene("Action Person · Yoga", "#22312A", "#101814", "#3B5749", "#1B2922", "#E7FA8C"),
    nodes: [
      corner(338, 65),
      corner(350, 130),
      broken(350, 175, 0, 0, 45, 25, "alt", "Hip out into bent forward warrior knee."),
      corner(420, 265),
      corner(420, 350, "shift"),
      corner(390, 350, "shift"),
      corner(335, 240, "ctrl", "Center stance pelvis bridge."),
      corner(220, 345),
      corner(195, 330),
      broken(285, 175, -35, 35, 0, -45, "alt", "Waist up straight along raised left arm."),
      corner(302, 65, "shift"),
    ],
  },
  {
    id: "adv-12",
    index: 12,
    title: "Skateboarder Kickflip Jump",
    subtitle: "Action Person Cut-Out · Crouched mid-air rider with balance arms & deck.",
    closed: true,
    parNodes: 11,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: personScene("Action Person · Skate"),
    nodes: [
      smooth(325, 70, 22, 0),
      broken(355, 125, 0, -10, 48, -18, "alt", "Right shoulder out to raised trailing balance arm."),
      corner(440, 115),
      broken(370, 185, 25, -15, 25, 35, "alt", "Ribcage curving into tucked right knee."),
      corner(440, 285),
      corner(455, 315),
      corner(205, 345, "ctrl", "Underside of tilted skateboard deck."),
      corner(220, 310),
      broken(265, 200, -15, 35, -35, -15, "alt", "Left thigh curving to outstretched front arm."),
      corner(195, 155),
      broken(295, 115, -30, 12, 0, -25, "alt"),
    ],
  },
  {
    id: "adv-13",
    index: 13,
    title: "Stage Guitarist Silhouette",
    subtitle: "Musician Cut-Out · Wide stage stance holding a slung guitar body & neck.",
    closed: true,
    parNodes: 12,
    requiredModifiers: ["alt", "shift", "ctrl"],
    cutoutScene: personScene("Musician Cut-Out · Stage", "#361D28", "#180C12", "#613146", "#2D1620", "#F3834E"),
    nodes: [
      smooth(295, 68, 22, 0, "shift"),
      broken(320, 130, 0, -12, 45, 22, "alt", "Neck into protruding angled guitar headstock."),
      corner(445, 165),
      corner(435, 188),
      broken(360, 215, 25, -5, 18, 25, "alt", "Guitar body belly into strumming hip."),
      corner(385, 350),
      corner(350, 350, "shift"),
      corner(305, 265, "ctrl"),
      corner(255, 350),
      corner(220, 350, "shift"),
      broken(235, 210, -25, 25, 0, -45, "alt", "Lower guitar bout curving up strumming shoulder."),
      broken(270, 118, -22, 12, 0, -25, "alt"),
    ],
  },
  {
    id: "adv-14",
    index: 14,
    title: "Contemporary Dancer Leap",
    subtitle: "Dancer Cut-Out · Sweeping arched torso & extended ballet pointe split.",
    closed: true,
    parNodes: 10,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: personScene("Dancer Cut-Out · Leap", "#252138", "#12101D", "#443B68", "#201B33", "#E7FA8C"),
    nodes: [
      smooth(360, 75, 20, -12),
      broken(385, 125, -5, -10, 45, -30, "alt", "Swept overhead reaching fingers."),
      corner(465, 95),
      broken(370, 180, 35, -18, 45, 35, "alt", "Ribcage curving into extended high front kick."),
      corner(505, 245),
      corner(345, 235, "ctrl"),
      corner(145, 325),
      broken(285, 195, -45, 40, -35, -10, "alt", "Trailing leg sweeping into back balance arm."),
      corner(165, 170),
      broken(325, 110, -45, 25, 10, -22, "alt"),
    ],
  },
  {
    id: "adv-15",
    index: 15,
    title: "Photographer Crouching Shot",
    subtitle: "Person + Gear Cut-Out · Cap profile, camera raised to eye, and bent knee.",
    closed: true,
    parNodes: 10,
    requiredModifiers: ["shift", "alt"],
    cutoutScene: personScene("Person + Gear · Camera"),
    nodes: [
      smooth(290, 82, 28, -5),
      broken(345, 115, 0, -15, 55, 0, "alt", "Cap visor onto raised telephoto lens barrel."),
      corner(455, 130, "shift"),
      corner(455, 175, "shift"),
      broken(375, 215, 25, 12, 35, 35, "alt", "Supporting elbow bending over crouched knee."),
      corner(425, 270),
      corner(405, 350),
      corner(245, 350, "shift"),
      broken(220, 245, -15, 45, -10, -55, "alt", "Curved photographer back spine."),
      broken(255, 120, -25, 35, 10, -25, "alt"),
    ],
  },
  {
    id: "adv-16",
    index: 16,
    title: "Basketball Jump Dunk",
    subtitle: "Sports Person Cut-Out · Airborne silhouette reaching high with tucked legs.",
    closed: true,
    parNodes: 10,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: personScene("Sports Person · Dunk", "#2E211B", "#16100D", "#5E3F31", "#2B1D16", "#F3834E"),
    nodes: [
      smooth(410, 62, 16, 12),
      corner(370, 125),
      broken(365, 195, 15, -25, 15, 35, "alt", "Torso tightening into tucked airborne forward thigh."),
      corner(405, 265),
      corner(365, 345),
      corner(315, 260, "ctrl"),
      corner(235, 340),
      broken(260, 215, -25, 35, -35, -25, "alt", "Back arch curving down trailing balance hand."),
      corner(175, 200),
      broken(370, 68, -45, 35, 22, -18, "alt", "Head rising into skyward dunking arm."),
    ],
  },
  {
    id: "adv-17",
    index: 17,
    title: "Aero Racing Cyclist Tuck",
    subtitle: "Person + Bike Cut-Out · Aero helmet dome, hunched back, and crisp frame.",
    closed: true,
    parNodes: 10,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: personScene("Person + Bike · Race"),
    nodes: [
      smooth(385, 95, 32, 0, "shift", "Aero helmet teardrop crown."),
      corner(435, 145),
      corner(470, 255),
      corner(425, 305, "ctrl"),
      corner(245, 305, "shift"),
      corner(175, 275),
      broken(215, 165, -25, 25, 35, -45, "alt", "Tucked lower back arching cleanly along jersey."),
      broken(330, 105, -45, 5, 20, -10, "alt"),
      corner(385, 95),
      corner(385, 95),
    ],
  },
  {
    id: "adv-18",
    index: 18,
    title: "Flowing Hair Fashion Close-Up",
    subtitle: "Editorial Portrait Cut-Out · Deep S-waves of windswept hair and jawline.",
    closed: true,
    parNodes: 9,
    requiredModifiers: ["alt", "ctrl"],
    cutoutScene: personScene("Editorial Portrait · Hair", "#35212E", "#170E14", "#633A54", "#2E1B27", "#E7FA8C"),
    nodes: [
      smooth(340, 65, 65, 0, "shift"),
      broken(415, 175, 5, -55, -18, 45, "alt", "Jaw curve breaking sharply across shoulder collarbone."),
      corner(470, 290),
      corner(470, 350, "shift"),
      corner(215, 350, "shift"),
      broken(175, 275, -15, 45, -35, -35, "alt", "Windblown outer hair tip cresting upward."),
      smooth(155, 195, -25, -35, "ctrl", "Sculpt S-curve hair wave using Ctrl."),
      smooth(225, 120, 25, -45),
      smooth(340, 65, 65, 0),
    ],
  },
  {
    id: "adv-19",
    index: 19,
    title: "Concert Violinist Performance",
    subtitle: "Musician Cut-Out · Tilted head, protruding violin neck, and poised bow arm.",
    closed: true,
    parNodes: 11,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: personScene("Musician Cut-Out · Concert"),
    nodes: [
      smooth(305, 68, 22, 5),
      broken(335, 130, -5, -10, 55, 25, "alt", "Shoulder out toward raised violin scroll tip."),
      corner(475, 175),
      corner(465, 200),
      broken(385, 195, 25, -5, 15, 35, "alt", "Violin bout down along elbow holding instrument."),
      corner(395, 345, "shift"),
      corner(235, 345, "shift"),
      broken(210, 235, -15, 35, -25, -20, "alt", "Bow arm elbow cutting sharply inward."),
      corner(165, 165),
      corner(265, 135),
      broken(280, 100, -10, 15, 5, -25, "alt"),
    ],
  },
  {
    id: "adv-20",
    index: 20,
    title: "Heroic Caped Figure Finale",
    subtitle: "Master Cut-Out · Ultimate masking challenge with sculpted stance & flowing cape.",
    closed: true,
    parNodes: 11,
    requiredModifiers: ["shift", "alt", "ctrl"],
    cutoutScene: personScene("Master Cut-Out · Finale", "#2E1F2B", "#120D12", "#613C56", "#261822", "#E7FA8C"),
    nodes: [
      smooth(330, 62, 22, 0, "shift"),
      broken(358, 118, 5, -12, 35, 10, "alt", "Chin out to commanding broad shoulder."),
      corner(405, 170),
      broken(375, 255, 12, -25, 0, 35, "alt", "Torso stepping down into planted right boot."),
      corner(385, 352, "shift"),
      corner(345, 352, "shift"),
      corner(325, 272, "ctrl", "Center stance arch."),
      corner(290, 352, "shift"),
      corner(250, 352, "shift"),
      broken(145, 285, 45, 25, 15, -65, "alt", "Sweeping bottom corner of wind-billowed cape!"),
      broken(295, 115, -65, 25, 0, -25, "ctrl", "Cape shoulder arch back to neck — inspect all handles with Ctrl!"),
    ],
  },
];

export const BEZIER_LEVELS: Record<DifficultyLevel, BezierStageSpec[]> = {
  beginner: BEGINNER_STAGES,
  intermediate: INTERMEDIATE_STAGES,
  advanced: ADVANCED_STAGES,
};

/**
 * Converts a sequence of BezierNodeSpec anchors into an SVG path `d` attribute.
 */
export function buildTargetSvgPath(nodes: BezierNodeSpec[], closed: boolean): string {
  if (nodes.length === 0) return "";
  const parts: string[] = [`M ${nodes[0].x} ${nodes[0].y}`];
  const segmentCount = closed ? nodes.length : nodes.length - 1;
  for (let i = 0; i < segmentCount; i++) {
    const curr = nodes[i];
    const next = nodes[(i + 1) % nodes.length];
    const c1 = curr.outHandle ?? { x: curr.x, y: curr.y };
    const c2 = next.inHandle ?? { x: next.x, y: next.y };
    if (
      c1.x === curr.x &&
      c1.y === curr.y &&
      c2.x === next.x &&
      c2.y === next.y
    ) {
      parts.push(`L ${next.x} ${next.y}`);
    } else {
      parts.push(`C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${next.x} ${next.y}`);
    }
  }
  if (closed) parts.push("Z");
  return parts.join(" ");
}

/**
 * Converts user-drawn nodes into an SVG path `d` attribute.
 */
export function buildDrawnSvgPath(nodes: DrawnBezierNode[], closed: boolean): string {
  if (nodes.length === 0) return "";
  const parts: string[] = [`M ${nodes[0].x.toFixed(1)} ${nodes[0].y.toFixed(1)}`];
  const segmentCount = closed && nodes.length > 1 ? nodes.length : nodes.length - 1;
  for (let i = 0; i < segmentCount; i++) {
    const curr = nodes[i];
    const next = nodes[(i + 1) % nodes.length];
    const c1 = curr.outHandle ?? { x: curr.x, y: curr.y };
    const c2 = next.inHandle ?? { x: next.x, y: next.y };
    parts.push(
      `C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`,
    );
  }
  if (closed && nodes.length > 2) parts.push("Z");
  return parts.join(" ");
}

function sampleCubicSegment(
  p0: Point2D,
  c1: Point2D,
  c2: Point2D,
  p1: Point2D,
  samplesPerSeg = 18,
): Point2D[] {
  const pts: Point2D[] = [];
  for (let s = 0; s <= samplesPerSeg; s++) {
    const t = s / samplesPerSeg;
    const mt = 1 - t;
    const x =
      mt * mt * mt * p0.x +
      3 * mt * mt * t * c1.x +
      3 * mt * t * t * c2.x +
      t * t * t * p1.x;
    const y =
      mt * mt * mt * p0.y +
      3 * mt * mt * t * c1.y +
      3 * mt * t * t * c2.y +
      t * t * t * p1.y;
    pts.push({ x, y });
  }
  return pts;
}

function samplePolylinePoints(
  nodes: Array<{
    x: number;
    y: number;
    inHandle?: Point2D | null;
    outHandle?: Point2D | null;
  }>,
  closed: boolean,
): Point2D[] {
  if (nodes.length === 0) return [];
  if (nodes.length === 1) return [{ x: nodes[0].x, y: nodes[0].y }];
  const pts: Point2D[] = [];
  const segs = closed ? nodes.length : nodes.length - 1;
  for (let i = 0; i < segs; i++) {
    const a = nodes[i];
    const b = nodes[(i + 1) % nodes.length];
    const c1 = a.outHandle ?? { x: a.x, y: a.y };
    const c2 = b.inHandle ?? { x: b.x, y: b.y };
    pts.push(...sampleCubicSegment({ x: a.x, y: a.y }, c1, c2, { x: b.x, y: b.y }, 16));
  }
  return pts;
}

function nearestDistance(pt: Point2D, cloud: Point2D[]): number {
  let bestSq = Infinity;
  for (const other of cloud) {
    const dx = pt.x - other.x;
    const dy = pt.y - other.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestSq) bestSq = dSq;
  }
  return Math.sqrt(bestSq);
}

/**
 * Evaluates a user's drawn Bézier path against a target stage spec.
 * Combines contour precision (how closely drawn strokes adhere to the target curve),
 * coverage (how much of the target shape is traced), and closure status.
 */
export function evaluateBezierDrawing(
  stage: BezierStageSpec,
  drawnNodes: DrawnBezierNode[],
  isClosedByUser: boolean,
): {
  accuracy: number;
  coveragePct: number;
  completed: boolean;
  withinPar: boolean;
} {
  if (drawnNodes.length < 2) {
    return { accuracy: 0, coveragePct: 0, completed: false, withinPar: true };
  }

  const targetPts = samplePolylinePoints(stage.nodes, stage.closed);
  const effectiveClosed = stage.closed && isClosedByUser;
  const userPts = samplePolylinePoints(drawnNodes, effectiveClosed);

  if (targetPts.length === 0 || userPts.length === 0) {
    return { accuracy: 0, coveragePct: 0, completed: false, withinPar: true };
  }

  // Coverage: % of target sample points within 26px of any drawn stroke point
  let coveredCount = 0;
  let sumTargetErr = 0;
  for (const tp of targetPts) {
    const dist = nearestDistance(tp, userPts);
    sumTargetErr += dist;
    if (dist <= 26) coveredCount++;
  }

  // Precision: how closely user points hug the target curve
  let sumUserErr = 0;
  for (const up of userPts) {
    sumUserErr += nearestDistance(up, targetPts);
  }

  const coverageRatio = coveredCount / targetPts.length;
  const meanTargetDist = sumTargetErr / targetPts.length;
  const meanUserDist = sumUserErr / userPts.length;
  const avgDist = (meanTargetDist + meanUserDist) / 2;

  // Score maps 0px error -> 100%, ~38px error -> ~0%
  const rawPrecision = Math.max(0, 100 - avgDist * 2.55);
  const accuracy = Math.round(rawPrecision * Math.min(1, coverageRatio * 1.08));
  const coveragePct = Math.round(coverageRatio * 100);

  const closureSatisfied = !stage.closed || isClosedByUser;
  const completed = closureSatisfied && coveragePct >= 82 && accuracy >= 70;
  const withinPar = drawnNodes.length <= stage.parNodes + 1;

  return { accuracy, coveragePct, completed, withinPar };
}

/**
 * Snaps point `(x, y)` to the nearest 45-degree increment relative to `origin`.
 */
export function snapAngle45(origin: Point2D, target: Point2D): Point2D {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return target;
  const angle = Math.atan2(dy, dx);
  const step = Math.PI / 4;
  const snapped = Math.round(angle / step) * step;
  return {
    x: origin.x + Math.cos(snapped) * len,
    y: origin.y + Math.sin(snapped) * len,
  };
}

export interface BezierDemoFrame {
  done: boolean;
  demoNodes: DrawnBezierNode[];
  demoClosed: boolean;
  nibPos: Point2D;
  rubberBandTarget: Point2D | null;
  clickRipplePt: Point2D | null;
  clickRippleProgress: number;
  activeModifier: ModifierGuideKey | null;
  badgeText: string | null;
}

function lerpPt(a: Point2D, b: Point2D, t: number): Point2D {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function easeInOut(t: number): number {
  return 0.5 * (1 - Math.cos(Math.PI * t));
}

/**
 * Computes an animated ghost Pen Tool walkthrough frame for `stage` at `elapsedMs`,
 * paced at a clear 1.5x speed showing where to start, pull handles, and hold Shift / Alt / Ctrl.
 */
export function computeBezierDemoFrame(
  stage: BezierStageSpec,
  elapsedMs: number,
): BezierDemoFrame {
  const nodes = stage.nodes;
  const totalSteps = stage.closed ? nodes.length + 1 : nodes.length;
  const stepMs = 1180;
  const holdMs = 750;
  const totalMs = totalSteps * stepMs + holdMs;

  if (nodes.length === 0 || elapsedMs >= totalMs) {
    return {
      done: true,
      demoNodes: [],
      demoClosed: false,
      nibPos: { x: nodes[0]?.x ?? 320, y: nodes[0]?.y ?? 210 },
      rubberBandTarget: null,
      clickRipplePt: null,
      clickRippleProgress: 0,
      activeModifier: null,
      badgeText: null,
    };
  }

  const clampedMs = Math.max(0, elapsedMs);
  const activeStep = Math.min(totalSteps - 1, Math.floor(clampedMs / stepMs));
  const inHold = clampedMs >= totalSteps * stepMs;
  const u = inHold ? 1 : (clampedMs - activeStep * stepMs) / stepMs;

  const demoNodes: DrawnBezierNode[] = [];
  let prevEndPos: Point2D = { x: nodes[0].x - 36, y: nodes[0].y - 32 };

  // Build finalized nodes strictly before `activeStep`
  const completedLimit = inHold ? nodes.length : Math.min(activeStep, nodes.length);
  for (let i = 0; i < completedLimit; i++) {
    const spec = nodes[i];
    demoNodes.push({
      x: spec.x,
      y: spec.y,
      inHandle: spec.inHandle ? { ...spec.inHandle } : null,
      outHandle: spec.outHandle ? { ...spec.outHandle } : null,
      broken: spec.kind === "broken",
    });
    prevEndPos = spec.outHandle ?? spec.inHandle ?? { x: spec.x, y: spec.y };
  }

  if (inHold) {
    return {
      done: false,
      demoNodes,
      demoClosed: stage.closed,
      nibPos: prevEndPos,
      rubberBandTarget: null,
      clickRipplePt: null,
      clickRippleProgress: 0,
      activeModifier: null,
      badgeText: stage.closed ? "PATH CLOSED" : "YOUR TURN",
    };
  }

  // Closing step back onto origin node 0
  if (stage.closed && activeStep === nodes.length) {
    const origin = nodes[0];
    const approachT = Math.min(1, u / 0.55);
    const nibPos = lerpPt(prevEndPos, { x: origin.x, y: origin.y }, easeInOut(approachT));
    const closingRipple = u >= 0.52 && u <= 0.85 ? (u - 0.52) / 0.33 : 0;
    return {
      done: false,
      demoNodes,
      demoClosed: u >= 0.55,
      nibPos,
      rubberBandTarget: u < 0.55 ? nibPos : null,
      clickRipplePt: closingRipple > 0 ? { x: origin.x, y: origin.y } : null,
      clickRippleProgress: closingRipple,
      activeModifier: origin.guideKey ?? null,
      badgeText: u >= 0.55 ? "CLOSE SHAPE" : origin.guideKey ? `HOLD ${origin.guideKey.toUpperCase()}` : "CLOSE PATH",
    };
  }

  const spec = nodes[activeStep];
  const anchor: Point2D = { x: spec.x, y: spec.y };
  let nibPos: Point2D = anchor;
  let rubberBandTarget: Point2D | null = null;
  let clickRipplePt: Point2D | null = null;
  let clickRippleProgress = 0;
  let activeModifier: ModifierGuideKey | null = spec.guideKey ?? null;
  let badgeText: string | null =
    activeStep === 0
      ? "START HERE"
      : spec.guideKey
        ? `HOLD ${spec.guideKey.toUpperCase()}`
        : null;

  if (u <= 0.32) {
    const moveT = easeInOut(u / 0.32);
    nibPos = lerpPt(prevEndPos, anchor, moveT);
    if (activeStep > 0) {
      rubberBandTarget = nibPos;
    }
  } else {
    if (u <= 0.56) {
      clickRipplePt = anchor;
      clickRippleProgress = (u - 0.32) / 0.24;
    }
    const dragT = easeInOut((u - 0.32) / 0.68);
    let curIn: Point2D | null = null;
    let curOut: Point2D | null = null;

    if (spec.kind === "smooth" && spec.outHandle) {
      curOut = lerpPt(anchor, spec.outHandle, dragT);
      curIn = { x: 2 * anchor.x - curOut.x, y: 2 * anchor.y - curOut.y };
      nibPos = curOut;
      if (spec.guideKey === "shift") badgeText = "HOLD SHIFT";
    } else if (spec.kind === "broken") {
      if (spec.inHandle && spec.outHandle) {
        if (dragT < 0.42) {
          const p = dragT / 0.42;
          curIn = lerpPt(anchor, spec.inHandle, p);
          curOut = { x: 2 * anchor.x - curIn.x, y: 2 * anchor.y - curIn.y };
          nibPos = curOut;
        } else if (dragT < 0.5) {
          // Subtle instructional micro-beat so Alt split is unmistakable
          curIn = { ...spec.inHandle };
          curOut = { x: 2 * anchor.x - spec.inHandle.x, y: 2 * anchor.y - spec.inHandle.y };
          nibPos = curOut;
          activeModifier = "alt";
          badgeText = "HOLD ALT (SPLIT)";
        } else {
          const splitP = easeInOut((dragT - 0.5) / 0.5);
          curIn = { ...spec.inHandle };
          const symmetricOpp = { x: 2 * anchor.x - spec.inHandle.x, y: 2 * anchor.y - spec.inHandle.y };
          curOut = lerpPt(symmetricOpp, spec.outHandle, splitP);
          nibPos = curOut;
          activeModifier = "alt";
          badgeText = "HOLD ALT (SPLIT)";
        }
      } else if (spec.outHandle) {
        curOut = lerpPt(anchor, spec.outHandle, dragT);
        nibPos = curOut;
        activeModifier = "alt";
        badgeText = "HOLD ALT";
      } else if (spec.inHandle) {
        curIn = lerpPt(anchor, spec.inHandle, dragT);
        nibPos = curIn;
        activeModifier = "alt";
        badgeText = "HOLD ALT";
      }
    } else if (spec.guideKey === "shift") {
      activeModifier = "shift";
      badgeText = "HOLD SHIFT";
    } else if (spec.guideKey === "ctrl") {
      activeModifier = "ctrl";
      badgeText = "HOLD CTRL";
    }

    demoNodes.push({
      x: anchor.x,
      y: anchor.y,
      inHandle: curIn,
      outHandle: curOut,
      broken: spec.kind === "broken",
    });
  }

  return {
    done: false,
    demoNodes,
    demoClosed: false,
    nibPos,
    rubberBandTarget,
    clickRipplePt,
    clickRippleProgress,
    activeModifier,
    badgeText,
  };
}
