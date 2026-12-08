import React from "react";
import { POSTER_H, POSTER_MARGIN, POSTER_W } from "@/lib/game-engine/layout-scoring";

/**
 * Original practice posters for Layout Fixer. Every element is draggable; the targets
 * describe one clean solution (used for the hint overlay and the reading order).
 */

const W = POSTER_W;
const H = POSTER_H;
const M = POSTER_MARGIN;

// Typefaces matched to the reference posters (loaded in lib/fonts/poster-fonts.ts)
const POPPINS = "var(--font-poster-poppins), Poppins, system-ui, sans-serif";
const INTER = "var(--font-poster-inter), Inter, system-ui, sans-serif";
const PLAYFAIR = "var(--font-poster-playfair), 'Playfair Display', Georgia, serif";
const SATOSHI = "var(--font-poster-satoshi), Satoshi, system-ui, sans-serif";

/**
 * Optical alignment: big display type has built-in side bearing, so its ink starts a few px
 * inside the box. Shifting the glyphs (not the box) makes the ink line up with the margin.
 */
const OPTICAL = (px: number) => px;

export type PosterLevel = "Easy" | "Medium" | "Hard";

export interface PosterElement {
  id: string;
  label: string;
  /** Target anchor point: left edge, centre or right edge depending on `anchor`. */
  x: number;
  y: number;
  anchor?: "left" | "center" | "right";
  /** Corner labels are excluded from the column-consistency check. */
  corner?: boolean;
  node: React.ReactNode;
}

export interface LayoutPoster {
  slug: string;
  title: string;
  level: PosterLevel;
  tip: string;
  /** Guide colour that reads well on this background. */
  guide: string;
  background: React.ReactNode;
  elements: PosterElement[];
}

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

function Pill({
  children,
  border,
  color,
  bg = "transparent",
  size = 32,
  font,
}: {
  children: React.ReactNode;
  border: string;
  color: string;
  bg?: string;
  size?: number;
  font: string;
}) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        padding: `${size * 0.45}px ${size * 1.05}px`,
        border: `2px solid ${border}`,
        borderRadius: 999,
        color,
        background: bg,
        fontFamily: font,
        fontSize: size,
        fontWeight: 500,
        whiteSpace: "nowrap",
        lineHeight: 1,
      }}
    >
      {children}
    </div>
  );
}

function Dot({ color, size = 10 }: { color: string; size?: number }) {
  return <span style={{ width: size, height: size, borderRadius: 99, background: color, display: "inline-block" }} />;
}

// ---------------------------------------------------------------------------
// 1. Light / green — "Now Enrolling" (Easy, left aligned)
// ---------------------------------------------------------------------------

const GREEN = "#14805A";

const enrollPoster: LayoutPoster = {
  slug: "enroll",
  title: "Bootcamp Poster",
  level: "Easy",
  tip: "Line everything up on the left margin. Keep the email button on the right.",
  guide: "#FF2E93",
  background: (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <defs>
        <pattern id="enroll-grid" width={54} height={54} patternUnits="userSpaceOnUse">
          <path d="M54 0H0V54" fill="none" stroke="#000" strokeOpacity={0.045} strokeWidth={2} />
        </pattern>
        <linearGradient id="enroll-wave" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7BE0A6" />
          <stop offset="1" stopColor="#1E9E66" />
        </linearGradient>
        <radialGradient id="enroll-glow" cx="0.8" cy="0.3" r="0.4">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="#F2F1E7" />
      <rect width={W} height={H} fill="url(#enroll-grid)" />
      <rect width={W} height={H} fill="url(#enroll-glow)" />
      <circle cx={880} cy={520} r={190} fill="#FFFFFF" fillOpacity={0.55} />
      <path d="M0 1350 L0 1180 C 180 1120 420 1260 560 1160 C 640 1100 700 1180 640 1350 Z" fill="url(#enroll-wave)" opacity={0.9} />
      <path d="M0 1350 L0 1260 C 220 1210 380 1320 520 1250 L 470 1350 Z" fill="#C9F2D8" opacity={0.7} />
    </svg>
  ),
  elements: [
    {
      id: "logo",
      label: "Logo",
      x: M,
      y: M,
      node: (
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width={92} height={92} viewBox="0 0 92 92">
            <rect width={92} height={92} rx={26} fill={GREEN} />
            <path d="M26 30 L46 58 L66 30" fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={46} cy={70} r={6} fill="#C9F2D8" />
          </svg>
          <div style={{ fontFamily: POPPINS, fontSize: 42, fontWeight: 700, color: GREEN, lineHeight: 1 }}>
            Your Logo
          </div>
        </div>
      ),
    },
    {
      id: "tag",
      label: "Tag pill",
      x: M,
      y: 280,
      node: (
        <Pill font={POPPINS} border="#B9B7A8" color="#222">
          <Dot color="#E08A2C" /> Batch 07 now open
        </Pill>
      ),
    },
    {
      id: "h1",
      label: "Headline line 1",
      x: M,
      y: 385,
      node: (
        <div style={{ position: "relative", left: OPTICAL(-10), fontFamily: POPPINS, fontSize: 150, fontWeight: 500, color: "#141414", lineHeight: 1, whiteSpace: "nowrap" }}>
          Learn
        </div>
      ),
    },
    {
      id: "h2",
      label: "Headline line 2",
      x: M,
      y: 545,
      node: (
        <div style={{ position: "relative", left: OPTICAL(-8), fontFamily: POPPINS, fontSize: 168, fontWeight: 800, color: GREEN, lineHeight: 1, whiteSpace: "nowrap", letterSpacing: -4 }}>
          UI Design
        </div>
      ),
    },
    {
      id: "sub",
      label: "Course name",
      x: M,
      y: 761,
      node: (
        <div style={{ position: "relative", left: OPTICAL(-2), fontFamily: POPPINS, color: "#141414", whiteSpace: "nowrap" }}>
          <div style={{ fontSize: 66, fontWeight: 500, lineHeight: 1.05 }}>Creative Bootcamp</div>
          <div style={{ fontSize: 30, fontWeight: 500, marginTop: 6, color: "#444" }}>Chennai · Hybrid classes</div>
        </div>
      ),
    },
    {
      id: "pills",
      label: "Info pills",
      x: M,
      y: 921,
      node: (
        <div style={{ display: "flex", gap: 18 }}>
          <Pill font={POPPINS} border="#B9B7A8" color="#222">
            <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#222" strokeWidth={2}>
              <circle cx={12} cy={12} r={9} />
              <path d="M12 7v5l3 2" strokeLinecap="round" />
            </svg>
            12 Weeks
          </Pill>
          <Pill font={POPPINS} border="#B9B7A8" color="#222">
            <Dot color="#222" size={8} /> Weekends
          </Pill>
        </div>
      ),
    },
    {
      id: "body",
      label: "Body text",
      x: M,
      y: 1026,
      node: (
        <div style={{ fontFamily: POPPINS, fontSize: 29, color: "#333", whiteSpace: "nowrap" }}>
          New to design? <b>Join anyway</b> — build a real portfolio by week 12.
        </div>
      ),
    },
    {
      id: "phone",
      label: "Phone number",
      x: M,
      y: 1190,
      corner: true,
      node: (
        <div style={{ fontFamily: POPPINS, fontSize: 46, fontWeight: 800, color: "#111", whiteSpace: "nowrap", letterSpacing: 1 }}>
          +91 98765 43210
        </div>
      ),
    },
    {
      id: "email",
      label: "Email button",
      x: W - M,
      y: 1179,
      anchor: "right",
      corner: true,
      node: (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            padding: "20px 40px",
            borderRadius: 999,
            background: GREEN,
            color: "#fff",
            fontFamily: POPPINS,
            fontSize: 30,
            fontWeight: 500,
            whiteSpace: "nowrap",
          }}
        >
          <span style={{ fontSize: 34 }}>↗</span> hello@yourbrand.com
        </div>
      ),
    },
  ],
};

// ---------------------------------------------------------------------------
// 2. Blue grid — "Rules Every Layout Follows" (Easy)
// ---------------------------------------------------------------------------

function PixelCursor() {
  // 13 x 19 pixel arrow, drawn from a bitmap so it stays crisp at any zoom
  const rows = [
    "B............",
    "BB...........",
    "BWB..........",
    "BWWB.........",
    "BWWWB........",
    "BWWWWB.......",
    "BWWWWWB......",
    "BWWWWWWB.....",
    "BWWWWWWWB....",
    "BWWWWWWWWB...",
    "BWWWWWWWWWB..",
    "BWWWWWWBBBBB.",
    "BWWWBWWB.....",
    "BWWB.BWWB....",
    "BWB..BWWB....",
    "BB....BWWB...",
    "B.....BWWB...",
    ".......BWB...",
    ".......BB....",
  ];
  const px = 17;
  return (
    <svg width={13 * px + px} height={19 * px + px} viewBox={`0 0 ${14 * px} ${20 * px}`}>
      {rows.flatMap((row, y) =>
        row.split("").map((c, x) =>
          c === "." ? null : (
            <rect key={`${x}-${y}`} x={x * px} y={y * px} width={px} height={px} fill={c === "B" ? "#0A0A0A" : "#FFFFFF"} />
          ),
        ),
      )}
    </svg>
  );
}

const rulesPoster: LayoutPoster = {
  slug: "rules",
  title: "Blue Grid Post",
  level: "Easy",
  tip: "Big headline left, cursor on the right margin, footers in the corners.",
  guide: "#FFE600",
  background: (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <defs>
        <pattern id="rules-dots" width={36} height={36} patternUnits="userSpaceOnUse">
          <circle cx={18} cy={18} r={2} fill="#FFFFFF" fillOpacity={0.22} />
        </pattern>
        <linearGradient id="rules-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2342FF" />
          <stop offset="1" stopColor="#1029D8" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#rules-bg)" />
      <rect width={W} height={H} fill="url(#rules-dots)" />
    </svg>
  ),
  elements: [
    {
      id: "top-left",
      label: "Top label",
      x: M,
      y: M,
      corner: true,
      node: <div style={{ fontFamily: INTER, fontSize: 28, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>design notes</div>,
    },
    {
      id: "top-right",
      label: "Top right label",
      x: W - M,
      y: M,
      anchor: "right",
      corner: true,
      node: <div style={{ fontFamily: INTER, fontSize: 28, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>vol. 03</div>,
    },
    {
      id: "headline",
      label: "Headline",
      x: M,
      y: 300,
      node: (
        <div style={{ position: "relative", left: OPTICAL(-8), fontFamily: INTER, fontSize: 148, fontWeight: 800, color: "#fff", lineHeight: 0.92, letterSpacing: -5 }}>
          Rules
          <br />
          Every
          <br />
          Layout
          <br />
          Follows
        </div>
      ),
    },
    {
      id: "cursor",
      label: "Cursor icon",
      x: W - M,
      y: 300,
      anchor: "right",
      node: <PixelCursor />,
    },
    {
      id: "subhead",
      label: "Sub headline",
      x: M,
      y: 910,
      node: (
        <div style={{ position: "relative", left: OPTICAL(-3), fontFamily: INTER, fontSize: 64, fontWeight: 300, color: "#fff", lineHeight: 1.1, letterSpacing: -1.5, whiteSpace: "nowrap" }}>
          Spacing, grids &amp;
          <br />
          alignment basics
        </div>
      ),
    },
    {
      id: "footer-left",
      label: "Footer left",
      x: M,
      y: 1228,
      corner: true,
      node: <div style={{ fontFamily: INTER, fontSize: 28, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>swipe to learn →</div>,
    },
    {
      id: "footer-right",
      label: "Footer right",
      x: W - M,
      y: 1228,
      anchor: "right",
      corner: true,
      node: <div style={{ fontFamily: INTER, fontSize: 28, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>@yourhandle</div>,
    },
  ],
};

// ---------------------------------------------------------------------------
// 3. Purple glow — "Ideas Need Structure" (Medium)
// ---------------------------------------------------------------------------

const studioPoster: LayoutPoster = {
  slug: "studio",
  title: "Agency Post",
  level: "Medium",
  tip: "Two headline lines, body and button share one left edge. Footers sit on the margins.",
  guide: "#00E5FF",
  background: (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <defs>
        <radialGradient id="studio-glow" cx="0.2" cy="0.12" r="0.75">
          <stop offset="0" stopColor="#7B6CF6" />
          <stop offset="0.45" stopColor="#3A2A8C" />
          <stop offset="1" stopColor="#050507" />
        </radialGradient>
        <filter id="studio-noise">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.09 0" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="#050507" />
      <rect width={W} height={H} fill="url(#studio-glow)" />
      <rect width={W} height={H} filter="url(#studio-noise)" />
    </svg>
  ),
  elements: [
    {
      id: "logo",
      label: "Logo",
      x: M,
      y: M,
      node: (
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width={84} height={84} viewBox="0 0 84 84">
            <path d="M12 70 L42 14 L72 70 Z" fill="none" stroke="#fff" strokeWidth={9} strokeLinejoin="round" />
            <circle cx={42} cy={52} r={9} fill="#fff" />
          </svg>
          <div style={{ fontFamily: INTER, color: "#fff", lineHeight: 1.05 }}>
            <div style={{ fontSize: 46, fontWeight: 600 }}>Your Studio</div>
            <div style={{ fontSize: 22, fontWeight: 500, opacity: 0.85 }}>Creative Agency</div>
          </div>
        </div>
      ),
    },
    {
      id: "pill",
      label: "Process pill",
      x: M,
      y: 344,
      node: (
        <Pill font={INTER} border="rgba(255,255,255,0.28)" color="#fff" bg="rgba(255,255,255,0.08)" size={30}>
          Research <span style={{ opacity: 0.7 }}>→</span> Layout <span style={{ opacity: 0.7 }}>→</span> Launch
        </Pill>
      ),
    },
    {
      id: "h1",
      label: "Headline line 1",
      x: M,
      y: 453,
      node: (
        <div style={{ position: "relative", left: OPTICAL(-9), fontFamily: INTER, fontSize: 132, fontWeight: 600, color: "#fff", lineHeight: 1, whiteSpace: "nowrap", letterSpacing: -3 }}>
          Ideas Need
        </div>
      ),
    },
    {
      id: "h2",
      label: "Headline line 2",
      x: M,
      y: 593,
      node: (
        <div style={{ position: "relative", left: OPTICAL(3), fontFamily: PLAYFAIR, fontStyle: "italic", fontSize: 140, color: "#F2EE1C", lineHeight: 1, whiteSpace: "nowrap" }}>
          Structure
        </div>
      ),
    },
    {
      id: "body",
      label: "Body text",
      x: M,
      y: 781,
      node: (
        <div style={{ fontFamily: INTER, fontSize: 34, color: "rgba(255,255,255,0.92)", lineHeight: 1.35, width: 720 }}>
          Every great layout starts with a plan. Grids, hierarchy and spacing turn ideas into designs people trust.
        </div>
      ),
    },
    {
      id: "button",
      label: "Button",
      x: M,
      y: 967,
      node: (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 22,
            padding: "18px 18px 18px 30px",
            borderRadius: 18,
            background: "#F4F4F4",
            color: "#111",
            fontFamily: INTER,
            fontSize: 30,
            fontWeight: 500,
            whiteSpace: "nowrap",
          }}
        >
          Start a project
          <span
            style={{
              width: 50,
              height: 50,
              borderRadius: 10,
              background: "linear-gradient(135deg,#5AA2FF,#1F5BFF)",
              color: "#fff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 30,
            }}
          >
            ↘
          </span>
        </div>
      ),
    },
    {
      id: "footer-left",
      label: "Footer email",
      x: M,
      y: 1234,
      corner: true,
      node: <div style={{ fontFamily: INTER, fontSize: 24, color: "#fff", whiteSpace: "nowrap" }}>Email: hello@yourstudio.com</div>,
    },
    {
      id: "footer-right",
      label: "Footer website",
      x: W - M,
      y: 1234,
      anchor: "right",
      corner: true,
      node: <div style={{ fontFamily: INTER, fontSize: 24, color: "#fff", whiteSpace: "nowrap" }}>Web: www.yourstudio.com</div>,
    },
  ],
};

// ---------------------------------------------------------------------------
// 4. Dark red — centred quote post (Hard)
// ---------------------------------------------------------------------------

const quotePoster: LayoutPoster = {
  slug: "quote",
  title: "Centred Quote Post",
  level: "Hard",
  tip: "Everything is centred. Use the centre guide and keep even gaps between blocks.",
  guide: "#3DF5FF",
  background: (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <defs>
        <radialGradient id="quote-a" cx="0.85" cy="0.78" r="0.7">
          <stop offset="0" stopColor="#E0502A" />
          <stop offset="0.5" stopColor="#6A1E1A" />
          <stop offset="1" stopColor="#151214" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="quote-b" cx="0.05" cy="0.05" r="0.6">
          <stop offset="0" stopColor="#5A1830" />
          <stop offset="1" stopColor="#151214" stopOpacity={0} />
        </radialGradient>
        <pattern id="quote-grid" width={60} height={60} patternUnits="userSpaceOnUse">
          <path d="M60 0H0V60" fill="none" stroke="#fff" strokeOpacity={0.06} strokeWidth={2} />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="#151214" />
      <rect width={W} height={H} fill="url(#quote-b)" />
      <rect width={W} height={H} fill="url(#quote-a)" />
      <rect x={260} y={380} width={560} height={560} fill="url(#quote-grid)" transform="rotate(45 540 660)" />
      <rect x={300} y={300} width={760} height={760} fill="none" stroke="#fff" strokeOpacity={0.07} strokeWidth={3} transform="rotate(45 680 680)" />
      <rect x={560} y={900} width={600} height={600} fill="#000" fillOpacity={0.18} transform="rotate(45 860 1200)" />
    </svg>
  ),
  elements: [
    {
      id: "profile",
      label: "Profile",
      x: W / 2,
      y: M,
      anchor: "center",
      node: (
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 92,
              height: 92,
              borderRadius: 99,
              background: "linear-gradient(135deg,#FF5A3C,#B3122E)",
              border: "4px solid #fff",
              color: "#fff",
              fontFamily: SATOSHI,
              fontWeight: 700,
              fontSize: 34,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            YH
          </div>
          <div style={{ fontFamily: SATOSHI, color: "#fff", whiteSpace: "nowrap" }}>
            <div style={{ fontSize: 30, fontWeight: 600 }}>@your.handle</div>
            <div style={{ fontSize: 22, opacity: 0.8, marginTop: 4 }}>Learner | Maker | Designer</div>
          </div>
        </div>
      ),
    },
    {
      id: "h1",
      label: "Headline line 1",
      x: W / 2,
      y: 312,
      anchor: "center",
      node: (
        <div style={{ fontFamily: SATOSHI, fontSize: 104, fontWeight: 400, color: "#fff", lineHeight: 1, whiteSpace: "nowrap", letterSpacing: -2 }}>
          White space is
        </div>
      ),
    },
    {
      id: "h2",
      label: "Headline line 2",
      x: W / 2,
      y: 432,
      anchor: "center",
      node: (
        <div style={{ position: "relative", fontFamily: SATOSHI, fontSize: 104, fontWeight: 800, color: "#fff", lineHeight: 1, whiteSpace: "nowrap", letterSpacing: -2, paddingBottom: 26 }}>
          not empty space.
          <svg width="100%" height={26} viewBox="0 0 600 26" preserveAspectRatio="none" style={{ position: "absolute", left: 0, bottom: 0 }}>
            <path d="M6 18 C 160 4, 420 4, 594 14" fill="none" stroke="#FF6A2B" strokeWidth={7} strokeLinecap="round" />
          </svg>
        </div>
      ),
    },
    {
      id: "question",
      label: "Question",
      x: W / 2,
      y: 702,
      anchor: "center",
      node: (
        <div style={{ fontFamily: SATOSHI, fontSize: 50, color: "#fff", lineHeight: 1.2, textAlign: "center", whiteSpace: "nowrap" }}>
          Which layout rule do you
          <br />
          break most often?
        </div>
      ),
    },
    {
      id: "small",
      label: "Small note",
      x: W / 2,
      y: 842,
      anchor: "center",
      node: (
        <div style={{ fontFamily: SATOSHI, fontSize: 32, color: "rgba(255,255,255,0.85)", whiteSpace: "nowrap" }}>
          ( tell us in the comments )
        </div>
      ),
    },
    {
      id: "buttons",
      label: "Buttons",
      x: W / 2,
      y: 1030,
      anchor: "center",
      node: (
        <div style={{ display: "flex", gap: 30 }}>
          {["follow for more", "save for later"].map((t) => (
            <div
              key={t}
              style={{
                padding: "20px 44px",
                borderRadius: 999,
                border: "2px solid rgba(255,255,255,0.45)",
                background: "rgba(255,255,255,0.06)",
                color: "#fff",
                fontFamily: SATOSHI,
                fontStyle: "italic",
                fontSize: 30,
                whiteSpace: "nowrap",
              }}
            >
              {t}
            </div>
          ))}
        </div>
      ),
    },
    {
      id: "mark",
      label: "Corner logo",
      x: W - M,
      y: 1200,
      anchor: "right",
      corner: true,
      node: (
        <svg width={84} height={70} viewBox="0 0 84 70">
          <path d="M4 50 L42 12 L80 50 L66 64 L42 40 L18 64 Z" fill="#fff" />
        </svg>
      ),
    },
  ],
};

/** Ordered easy → hard. */
export const LAYOUT_POSTERS: LayoutPoster[] = [enrollPoster, rulesPoster, studioPoster, quotePoster];

export { W as POSTER_WIDTH, H as POSTER_HEIGHT };
