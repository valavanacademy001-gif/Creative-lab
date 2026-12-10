"use client";

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, MousePointerClick, PaintBucket, PenLine, Play, Redo2, RotateCcw, Send, Undo2, X } from "lucide-react";
import { useUndoable, useUndoKeys } from "./use-undoable";
import type { GameComponentProps } from "@/lib/game-engine/types";
import type { DifficultyLevel } from "@/types/database";
import { PAIRING_FONT_FAMILY } from "@/lib/fonts/pairing-fonts";
import {
  COMBO_ROUNDS,
  QUIZ_QUESTIONS,
  REGION_IDS,
  REGION_LABEL,
  contrastRatio,
  correctFills,
  getComboRound,
  getPair,
  layoutRoles,
  luminance,
  posterPalette,
  POSTER_LAYOUTS,
  scorePoster,
  scoreQuiz,
  type ComboLevel,
  type ComboRound,
  type ComboScore,
  type Fills,
  type PosterLayout,
  type PosterShape,
  type QuizQuestion,
  type RegionId,
} from "@/lib/game-engine/color-combo";

const PW = 1080;
const PH = 1350;
const RED = "#FF3B30";
const GREEN = "#22C55E";
const OUTLINE = "#A1A1AA";
const HOVER = "#00B7FF";
export const COLOR_COMBO_PASS_MARKS = 75;
const DISPLAY = PAIRING_FONT_FAMILY.poppins;

export const COMBO_DIFFICULTY: Record<ComboLevel, DifficultyLevel> = {
  Easy: "beginner",
  Medium: "intermediate",
  Hard: "advanced",
};

// ============================================================================
// Poster artwork (SVG). Every region can be drawn filled, as an outline, or as a red error ring.
// ============================================================================

type Mode = "fill" | "outline" | "error" | "hover";

/** Props for a filled shape. */
function paint(mode: Mode, color: string | undefined) {
  if (mode === "fill" && color) return { fill: color };
  if (mode === "hover") return { fill: "none", stroke: HOVER, strokeWidth: 9 };
  if (mode === "error") return { fill: "none", stroke: RED, strokeWidth: 7, strokeDasharray: "16 10" };
  return { fill: "none", stroke: OUTLINE, strokeWidth: 3, strokeDasharray: "10 8" };
}

/** Props for a stroked shape (rings, orbits, rays). */
function line(mode: Mode, color: string | undefined, width: number) {
  if (mode === "fill" && color) return { fill: "none", stroke: color, strokeWidth: width };
  if (mode === "hover") return { fill: "none", stroke: HOVER, strokeWidth: width + 8 };
  if (mode === "error") return { fill: "none", stroke: RED, strokeWidth: 7, strokeDasharray: "16 10" };
  return { fill: "none", stroke: OUTLINE, strokeWidth: 3, strokeDasharray: "10 8" };
}

function ShapeArt({ shape, mode, color }: { shape: PosterShape; mode: Mode; color?: string }) {
  const p = paint(mode, color);
  const l = (w: number) => line(mode, color, w);
  switch (shape) {
    case "star":
      return (
        <g>
          <ellipse cx={0} cy={0} rx={190} ry={52} transform="rotate(-28)" {...l(12)} />
          <path d="M0,-170 C14,-46 46,-14 170,0 C46,14 14,46 0,170 C-14,46 -46,14 -170,0 C-46,-14 -14,-46 0,-170Z" {...p} />
        </g>
      );
    case "moon":
      return (
        <g>
          <path d="M40,-160 A160,160 0 1,0 150,60 A125,125 0 1,1 40,-160Z" {...p} />
          <path d="M150,-140 l12,30 30,12 -30,12 -12,30 -12,-30 -30,-12 30,-12Z" {...p} />
        </g>
      );
    case "sun":
      return (
        <g>
          <circle cx={0} cy={0} r={92} {...p} />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * Math.PI) / 6;
            return <line key={i} x1={Math.cos(a) * 125} y1={Math.sin(a) * 125} x2={Math.cos(a) * 175} y2={Math.sin(a) * 175} strokeLinecap="round" {...l(18)} />;
          })}
        </g>
      );
    case "bolt":
      return (
        <g>
          <circle cx={0} cy={0} r={175} {...l(10)} />
          <path d="M30,-150 L-80,20 L-10,20 L-40,150 L85,-30 L15,-30 Z" {...p} />
        </g>
      );
    case "flower":
      return (
        <g>
          {Array.from({ length: 6 }).map((_, i) => (
            <ellipse key={i} cx={0} cy={-95} rx={52} ry={82} transform={`rotate(${i * 60})`} {...p} />
          ))}
          <circle cx={0} cy={0} r={48} {...l(14)} />
        </g>
      );
    case "bubble":
      // Tilted speech bubble (Beyond Sunday reference); drawn behind the headline
      return <path d="M-345,-335 L355,-375 L330,300 L-40,322 L-150,455 L-160,326 L-352,332 Z" strokeLinejoin="round" {...p} />;
    case "wave":
      return (
        <g>
          {[-70, 0, 70].map((y) => (
            <path key={y} d={`M-190,${y} C-130,${y - 50} -70,${y - 50} -10,${y} S110,${y + 50} 190,${y}`} strokeLinecap="round" {...l(26)} />
          ))}
        </g>
      );
  }
}

interface PosterSpec {
  number: string;
  title: string[];
  shape: PosterShape;
  layout: PosterLayout;
}

/** Draw order: the graphic goes first so a bubble or ring sits behind the type. */
const DRAW_ORDER: RegionId[] = ["shape", "number", "title", "swatches", "footer"];

/** Squeeze a headline line into maxW if Poppins ExtraBold would run wider. */
function fit(text: string, size: number, maxW: number) {
  const est = text.length * size * 0.7;
  return est > maxW ? { textLength: maxW, lengthAdjust: "spacingAndGlyphs" as const } : {};
}

function PosterArt({
  spec,
  fills,
  errors = [],
  onRegion,
  onDropColor,
  hovered = null,
  onHover,
  activeColor,
}: {
  spec: PosterSpec;
  fills: Fills;
  /** Regions drawn with a red dashed ring. */
  errors?: RegionId[];
  onRegion?: (id: RegionId) => void;
  /** A palette swatch was dropped on a region. */
  onDropColor?: (id: RegionId, color: string) => void;
  /** Region under the pointer (or under a dragged swatch): drawn with a blue outline. */
  hovered?: RegionId | null;
  onHover?: (id: RegionId | null) => void;
  activeColor?: string | null;
}) {
  const bgFill = fills.bg;
  const darkBg = bgFill ? luminance(bgFill) < 0.25 : false;
  const L = spec.layout;
  const [t1 = "", t2 = "", t3 = ""] = spec.title;

  const region = (id: RegionId, mode: Mode): React.ReactNode => {
    const color = fills[id];
    const m: Mode = mode === "error" || mode === "hover" ? mode : color ? "fill" : "outline";
    const P = paint(m, color);
    const Ln = (w: number) => line(m, color, w);
    const head = { fontFamily: DISPLAY, fontWeight: 800 } as const;
    const small = { fontFamily: DISPLAY, fontWeight: 600 } as const;
    /** Two colour chips: one solid, one ring, with tiny labels. */
    const chips = (x: number, y: number, gap: number, r = 34) => (
      <g {...small}>
        <circle cx={x} cy={y} r={r} {...P} />
        <text x={x + r + 18} y={y + 11} fontSize={30} {...P}>
          01
        </text>
        <circle cx={x + gap} cy={y} r={r - 5} {...Ln(11)} />
        <text x={x + gap + r + 18} y={y + 11} fontSize={30} {...P}>
          02
        </text>
      </g>
    );
    const shapeAt = (x: number, y: number, k = 1, rot = 0) => (
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>
        <ShapeArt shape={spec.shape} mode={m} color={color} />
      </g>
    );

    switch (L) {
      // ---- Color Drop reference ----------------------------------------------------
      case "drop":
        switch (id) {
          case "number":
            return (
              <text x={PW / 2} y={300} textAnchor="middle" {...head} fontSize={150} letterSpacing={-4} {...P}>
                {spec.number}
              </text>
            );
          case "title":
            return (
              <g {...head} fontSize={200} letterSpacing={-8} textAnchor="middle">
                <text x={PW / 2} y={540} {...fit(t1, 200, 900)} {...P}>{t1}</text>
                <text x={PW / 2} y={730} {...fit(t2, 200, 900)} {...P}>{t2}</text>
              </g>
            );
          case "swatches":
            return (
              <g {...small}>
                <circle cx={330} cy={850} r={40} {...P} />
                <text x={390} y={838} fontSize={28} {...P}>Colour</text>
                <text x={390} y={874} fontSize={34} {...P}>01</text>
                <circle cx={620} cy={850} r={34} {...Ln(12)} />
                <text x={680} y={838} fontSize={28} {...P}>Colour</text>
                <text x={680} y={874} fontSize={34} {...P}>02</text>
              </g>
            );
          case "shape":
            return shapeAt(PW / 2, 1085);
          case "footer":
            return (
              <text x={PW / 2} y={1290} textAnchor="middle" {...small} fontSize={30} letterSpacing={6} {...P}>
                @yourstudio · colour drop
              </text>
            );
        }
        break;

      // ---- Beyond Sunday reference: tilted bubble -----------------------------------
      case "bubble":
        switch (id) {
          case "shape":
            return <g transform="rotate(-7 540 620)">{shapeAt(540, 610)}</g>;
          case "title":
            return (
              <g transform="rotate(-7 540 620)" {...head} fontSize={190} letterSpacing={-6} textAnchor="middle">
                <text x={540} y={445} {...fit(t1, 190, 590)} {...P}>{t1}</text>
                <text x={540} y={630} {...fit(t2, 190, 590)} {...P}>{t2}</text>
                <text x={540} y={815} {...fit(t3, 190, 590)} {...P}>{t3}</text>
              </g>
            );
          case "number":
            return (
              <text x={90} y={150} {...head} fontSize={78} letterSpacing={-2} {...P}>
                {spec.number}
              </text>
            );
          case "swatches":
            return chips(130, 1160, 220);
          case "footer":
            return (
              <text x={990} y={1285} textAnchor="end" {...small} fontSize={28} letterSpacing={4} {...P}>
                real talk · real colour
              </text>
            );
        }
        break;

      // ---- Good Days reference: huge stacked words -----------------------------------
      case "stack":
        switch (id) {
          case "number":
            return (
              <text x={80} y={175} {...head} fontSize={52} letterSpacing={2} {...P}>
                IT&apos;S {spec.number}
              </text>
            );
          case "shape":
            return shapeAt(940, 160, 0.42, 12);
          case "title":
            return (
              <g {...head} fontSize={330} letterSpacing={-12}>
                <text x={70} y={580} {...fit(t1, 330, 940)} {...P}>{t1}</text>
                <text x={70} y={900} {...fit(t2, 330, 940)} {...P}>{t2}</text>
              </g>
            );
          case "swatches":
            return chips(120, 1150, 230);
          case "footer":
            return (
              <g {...small}>
                <rect x={80} y={985} width={920} height={14} rx={7} {...P} />
                <rect x={80} y={1025} width={860} height={14} rx={7} {...P} />
                <rect x={80} y={1065} width={560} height={14} rx={7} {...P} />
                <text x={1000} y={1285} textAnchor="end" fontSize={28} letterSpacing={4} {...P}>
                  archived by @yourstudio
                </text>
              </g>
            );
        }
        break;

      // ---- Big graphic on top, title bottom-left -----------------------------------
      case "split":
        switch (id) {
          case "shape":
            return shapeAt(540, 470, 1.3);
          case "number":
            return (
              <text x={80} y={150} {...head} fontSize={96} letterSpacing={-3} {...P}>
                {spec.number}
              </text>
            );
          case "swatches":
            return chips(780, 118, 150, 30);
          case "title":
            return (
              <g {...head} fontSize={200} letterSpacing={-8}>
                <text x={74} y={980} {...fit(t1, 200, 930)} {...P}>{t1}</text>
                <text x={74} y={1170} {...fit(t2, 200, 930)} {...P}>{t2}</text>
              </g>
            );
          case "footer":
            return (
              <g {...small}>
                <rect x={80} y={1235} width={920} height={5} {...P} />
                <text x={80} y={1295} fontSize={28} letterSpacing={4} {...P}>
                  @yourstudio
                </text>
                <text x={1000} y={1295} textAnchor="end" fontSize={28} letterSpacing={4} {...P}>
                  VOL. {spec.number.replace("#", "")}
                </text>
              </g>
            );
        }
        break;

      // ---- Round sticker ------------------------------------------------------------
      case "badge":
        switch (id) {
          case "shape":
            return (
              <g>
                <circle cx={540} cy={640} r={380} {...Ln(22)} />
                {shapeAt(540, 380, 0.42)}
              </g>
            );
          case "title":
            return (
              <g {...head} fontSize={180} letterSpacing={-6} textAnchor="middle">
                <text x={540} y={660} {...fit(t1, 180, 600)} {...P}>{t1}</text>
                <text x={540} y={830} {...fit(t2, 180, 600)} {...P}>{t2}</text>
              </g>
            );
          case "number":
            return (
              <text x={540} y={175} textAnchor="middle" {...head} fontSize={96} letterSpacing={-2} {...P}>
                {spec.number}
              </text>
            );
          case "swatches":
            return chips(400, 1140, 230);
          case "footer":
            return (
              <text x={540} y={1285} textAnchor="middle" {...small} fontSize={28} letterSpacing={6} {...P}>
                @yourstudio · sticker series
              </text>
            );
        }
        break;

      // ---- Title running up the left edge -------------------------------------------
      case "vertical":
        switch (id) {
          case "title":
            return (
              <g {...head} fontSize={290} letterSpacing={-10}>
                <text transform="translate(300 1270) rotate(-90)" {...fit(t1, 290, 1180)} {...P}>{t1}</text>
                <text transform="translate(570 1270) rotate(-90)" {...fit(t2, 290, 1180)} {...P}>{t2}</text>
              </g>
            );
          case "shape":
            return shapeAt(830, 640, 0.6);
          case "number":
            return (
              <text x={1000} y={170} textAnchor="end" {...head} fontSize={120} letterSpacing={-4} {...P}>
                {spec.number}
              </text>
            );
          case "swatches":
            return chips(690, 1080, 170, 32);
          case "footer":
            return (
              <text x={1000} y={1285} textAnchor="end" {...small} fontSize={26} letterSpacing={4} {...P}>
                @yourstudio
              </text>
            );
        }
        break;

      // ---- Giant number top-left ----------------------------------------------------
      case "corner":
        switch (id) {
          case "number":
            return (
              <text x={50} y={420} {...head} fontSize={440} letterSpacing={-24} {...P}>
                {spec.number.replace("#", "")}
              </text>
            );
          case "shape":
            return shapeAt(820, 600, 0.75);
          case "swatches":
            return chips(120, 690, 210);
          case "title":
            return (
              <g {...head} fontSize={200} letterSpacing={-8} textAnchor="end">
                <text x={1010} y={1000} {...fit(t1, 200, 920)} {...P}>{t1}</text>
                <text x={1010} y={1190} {...fit(t2, 200, 920)} {...P}>{t2}</text>
              </g>
            );
          case "footer":
            return (
              <text x={80} y={1285} {...small} fontSize={26} letterSpacing={4} {...P}>
                @yourstudio · spring drop
              </text>
            );
        }
        break;
    }
    return null;
  };

  /** Tone-on-tone decoration on the background (not a region): only once the background is filled. */
  const deco = bgFill ? (
    <g pointerEvents="none" fill={darkBg ? "#FFFFFF" : "#000000"} opacity={L === "bubble" ? 0.1 : 0.05}>
      {L === "drop" &&
        [0, 1, 2, 3, 4].map((i) => (
          <text key={i} x={i % 2 ? -160 : -40} y={250 + i * 280} fontFamily={DISPLAY} fontWeight={800} fontSize={300} letterSpacing={-10}>
            COLOR DROP
          </text>
        ))}
      {L === "bubble" && (
        <>
          <polygon points="0,250 1080,80 1080,330 0,500" />
          <polygon points="0,830 1080,660 1080,900 0,1070" />
        </>
      )}
      {L === "split" && <circle cx={540} cy={470} r={330} />}
      {L === "corner" && <rect x={0} y={860} width={PW} height={490} />}
    </g>
  ) : null;

  // Pointer + drag-and-drop handlers shared by every region
  const handlers = (id: RegionId) =>
    onRegion
      ? {
          onClick: (e: React.MouseEvent) => (e.stopPropagation(), onRegion(id)),
          onMouseEnter: () => onHover?.(id),
          onMouseLeave: () => onHover?.(null),
          onDragEnter: (e: React.DragEvent) => (e.preventDefault(), e.stopPropagation(), onHover?.(id)),
          onDragOver: (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = "copy";
            if (hovered !== id) onHover?.(id);
          },
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            const c = e.dataTransfer.getData("text/plain");
            if (/^#[0-9a-fA-F]{6}$/.test(c)) onDropColor?.(id, c);
          },
          style: { cursor: activeColor ? "copy" : "pointer" } as React.CSSProperties,
        }
      : {};

  const clickable = (id: RegionId, node: React.ReactNode) => (
    <g key={id} {...handlers(id)} pointerEvents={onRegion ? "all" : undefined}>
      {node}
    </g>
  );

  return (
    <svg viewBox={`0 0 ${PW} ${PH}`} width={PW} height={PH}>
      <rect
        width={PW}
        height={PH}
        fill={bgFill ?? "#FFFFFF"}
        {...handlers("bg")}
      />
      {!bgFill && <rect x={14} y={14} width={PW - 28} height={PH - 28} fill="none" stroke={OUTLINE} strokeWidth={3} strokeDasharray="12 10" pointerEvents="none" />}
      {deco}
      {DRAW_ORDER.map((id) => clickable(id, region(id, "fill")))}
      {/* Error rings and the hover outline on top */}
      <g pointerEvents="none">
        {hovered === "bg" && <rect x={8} y={8} width={PW - 16} height={PH - 16} fill="none" stroke={HOVER} strokeWidth={14} />}
        {hovered && hovered !== "bg" && <g>{region(hovered, "hover")}</g>}
        {errors.includes("bg") && <rect x={10} y={10} width={PW - 20} height={PH - 20} {...paint("error", undefined)} />}
        {errors.filter((id) => id !== "bg").map((id) => (
          <g key={`err-${id}`}>{region(id, "error")}</g>
        ))}
      </g>
    </svg>
  );
}

function Scaled({ w, h, scale, title, accent, children }: { w: number; h: number; scale: number; title?: string; accent?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      {title && (
        <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: accent ?? "#fff" }}>
          {title}
        </div>
      )}
      <div className="relative overflow-hidden rounded-xl shadow-2xl" style={{ width: w * scale, height: h * scale }}>
        <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function useStageSize(deps: unknown[]) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 700, h: 500 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      setSize((s) => (s.w === r.width && s.h === r.height ? s : { w: r.width, h: r.height }));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return [ref, size] as const;
}

// ============================================================================
// Shared frame pieces
// ============================================================================

const STAGE_HEIGHT = "clamp(480px, calc(100dvh - 190px), 860px)";
const toolBtn = "inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:bg-white/20";
const gridBg: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
  backgroundSize: "32px 32px",
};

function MarksPanel({ result, final, children }: { result: ComboScore; final: boolean; children?: React.ReactNode }) {
  const pass = result.score >= COLOR_COMBO_PASS_MARKS;
  return (
    <div className="w-full shrink-0 border-t border-white/10 p-4 text-white xl:w-[260px] xl:overflow-y-auto xl:border-l xl:border-t-0">
      {children}
      <div className="flex items-center justify-between">
        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{final ? "Final marks" : "Live marks"}</div>
        {!final && <span className="h-2 w-2 animate-pulse rounded-full bg-[#22C55E]" />}
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className={`font-mono text-4xl font-black ${pass ? "text-[#E7FA8C]" : "text-[#F3834E]"}`}>{result.score}</span>
        <span className="text-sm font-bold text-zinc-500">/100</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${result.score}%`, background: pass ? "#E7FA8C" : "#F3834E" }} />
      </div>
      <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2 xl:grid-cols-1">
        {result.checks.map((c) => (
          <li key={c.id} className="flex gap-2 text-[11px]">
            <span
              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                c.ok ? "bg-[#22C55E] text-black" : c.detail.startsWith("Not ") ? "bg-white/15 text-zinc-300" : "bg-[#FF3B30] text-white"
              }`}
            >
              {c.ok ? "✓" : c.detail.startsWith("Not ") ? "·" : "✗"}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-zinc-100">{c.label}</span>
                <span className="font-mono text-[10px] text-zinc-500">
                  {Math.round(c.points)}/{Math.round(c.max)}
                </span>
              </div>
              <div className={`leading-snug ${c.ok ? "text-zinc-400" : c.detail.startsWith("Not ") ? "text-zinc-500" : "text-[#FF8A80]"}`}>{c.detail}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Frame({
  title,
  subtitle,
  actions,
  children,
  footer,
}: {
  title: string;
  subtitle: React.ReactNode;
  actions: React.ReactNode;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-[28px] border-4 border-white bg-[#111113] shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:border-zinc-800">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <div className="mr-auto min-w-0 text-[11px] text-zinc-300">
          <span className="font-bold text-white">{title}</span>
          <span className="mx-1.5 text-zinc-600">·</span>
          {subtitle}
        </div>
        {actions}
      </div>
      <div className="flex flex-col xl:flex-row">{children}</div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 px-4 py-2 text-[10.5px] text-zinc-400">{footer}</div>
    </div>
  );
}

function SubmitBtn({ onClick, submitting }: { onClick: () => void; submitting: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={submitting}
      className="inline-flex items-center gap-1.5 rounded-full bg-[#F3834E] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:brightness-110 disabled:opacity-40"
    >
      <Send className="h-3.5 w-3.5" /> {submitting ? "Grading..." : "Submit"}
    </button>
  );
}

// ============================================================================
// Easy: quiz
// ============================================================================

/** Each quiz question shows one of the seven poster layouts, so no two in a row look the same. */
const QUIZ_LOOK: Record<PosterLayout, { title: string[]; shape: PosterShape }> = {
  drop: { title: ["COLOR", "DROP"], shape: "star" },
  bubble: { title: ["SAY", "IT", "LOUD"], shape: "bubble" },
  stack: { title: ["GOOD", "DAYS"], shape: "sun" },
  split: { title: ["NEW", "WAVE"], shape: "moon" },
  badge: { title: ["TRUE", "TONE"], shape: "bolt" },
  vertical: { title: ["BOLD", "DUO"], shape: "wave" },
  corner: { title: ["NICE", "MIX"], shape: "flower" },
};

function quizSpec(i: number): PosterSpec {
  const layout = POSTER_LAYOUTS[i % POSTER_LAYOUTS.length];
  return { number: `#${String(i + 1).padStart(2, "0")}`, layout, ...QUIZ_LOOK[layout] };
}

function quizFills(q: QuizQuestion, pick: string | null, layout: PosterLayout): Fills {
  const base = q.ask === "text" ? q.given : pick ?? undefined;
  const top = q.ask === "text" ? pick ?? undefined : q.given;
  const roles = layoutRoles(layout, false);
  const out: Fills = {};
  for (const id of REGION_IDS) out[id] = roles[id] === "bg" ? base : top;
  return out;
}

function QuizBoard({
  round,
  roundNo,
  onSubmit,
  submitting,
  finished,
}: {
  round: ComboRound;
  roundNo: number;
  onSubmit: (answers: Record<string, string>, result: ComboScore) => void;
  submitting: boolean;
  finished: boolean;
}) {
  const questions = (round.questions ?? []).map((id) => QUIZ_QUESTIONS.find((q) => q.id === id)!);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState(false);
  const [stageRef, stage] = useStageSize([done]);
  const live = useMemo(() => scoreQuiz(round, answers), [round, answers]);
  const q = questions[idx];
  const pick = answers[q.id] ?? null;
  const answered = pick !== null;
  const ok = answered && pick === q.answer;
  const scale = Math.max(0.15, Math.min((stage.w - 40) / PW, (stage.h - 200) / PH));
  // Review grid: 6 columns (3 on small screens) inside max-w-3xl with 12px gaps
  const reviewCols = stage.w >= 720 ? 6 : 3;
  const reviewScale = Math.min(0.16, (Math.min(stage.w - 32, 768) - 12 * (reviewCols - 1)) / reviewCols / PW);

  const submitNow = () => {
    setDone(true);
    onSubmit(answers, live);
  };

  return (
    <Frame
      title={`Easy · Quiz ${roundNo} · Colour match`}
      subtitle={done ? "Review: the right colour for every question." : q.ask === "text" ? "The background is set. Which text colour matches it?" : "The text colour is set. Which background matches it?"}
      actions={
        !done && (
          <>
            <button type="button" onClick={() => (setAnswers({}), setIdx(0))} className={toolBtn}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <SubmitBtn onClick={submitNow} submitting={submitting} />
          </>
        )
      }
      footer={
        <>
          <span>
            <b className="text-zinc-200">Pick</b> the colour that pairs best: strong contrast, easy to read
          </span>
          <span>
            Clear contrast (<b className="text-zinc-200">3:1+</b> for big type) = readable pair
          </span>
          <span>
            <b style={{ color: RED }}>Red</b> = wrong pick
          </span>
        </>
      }
    >
      <div ref={stageRef} className="relative flex min-w-0 shrink-0 flex-col items-center justify-center gap-4 overflow-hidden p-4 xl:flex-1" style={{ ...gridBg, height: STAGE_HEIGHT }}>
        {done ? (
          <div className="grid w-full max-w-3xl gap-3" style={{ gridTemplateColumns: `repeat(${reviewCols}, minmax(0, 1fr))` }}>
            {questions.map((qq, i) => {
              const mine = answers[qq.id];
              const right = mine === qq.answer;
              return (
                <div key={qq.id} className="flex flex-col items-center gap-1.5">
                  <Scaled w={PW} h={PH} scale={reviewScale}>
                    <PosterArt spec={quizSpec(i)} fills={quizFills(qq, qq.answer, quizSpec(i).layout)} />
                  </Scaled>
                  <div className="flex items-center gap-1 text-[10px]">
                    <span className="h-3.5 w-3.5 rounded-full border border-white/30" style={{ background: mine ?? "transparent" }} />
                    <span className={right ? "font-bold text-[#22C55E]" : "font-bold text-[#FF6B60]"}>{mine ? (right ? "Correct" : "Wrong") : "Skipped"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              {questions.map((qq, i) => {
                const a = answers[qq.id];
                return (
                  <button
                    key={qq.id}
                    type="button"
                    onClick={() => setIdx(i)}
                    className={`h-2.5 rounded-full transition-all ${i === idx ? "w-8" : "w-2.5"}`}
                    style={{ background: a ? (a === qq.answer ? GREEN : RED) : i === idx ? "#E7FA8C" : "rgba(255,255,255,0.2)" }}
                    aria-label={`Question ${i + 1}`}
                  />
                );
              })}
            </div>
            <Scaled w={PW} h={PH} scale={scale}>
              <PosterArt
                spec={quizSpec(idx)}
                fills={quizFills(q, pick, quizSpec(idx).layout)}
              />
            </Scaled>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {q.options.map((c) => {
                const chosen = pick === c;
                const isAnswer = c === q.answer;
                const ring = answered ? (isAnswer ? GREEN : chosen ? RED : "transparent") : "transparent";
                return (
                  <button
                    key={c}
                    type="button"
                    disabled={answered}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: c }))}
                    className="group flex flex-col items-center gap-1 disabled:cursor-default"
                  >
                    <span
                      className="relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/20 shadow-lg transition group-enabled:group-hover:scale-110"
                      style={{ background: c, outline: `3px solid ${ring}`, outlineOffset: 3 }}
                    >
                      {answered && isAnswer && <Check className="h-5 w-5" style={{ color: luminance(c) > 0.4 ? "#111" : "#fff" }} />}
                      {answered && chosen && !isAnswer && <X className="h-5 w-5" style={{ color: luminance(c) > 0.4 ? "#111" : "#fff" }} />}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">{c}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex h-8 items-center gap-3 text-xs">
              {answered && (
                <>
                  <span className={ok ? "font-bold text-[#22C55E]" : "font-bold text-[#FF6B60]"}>
                    {ok
                      ? `Perfect pair! Contrast ${contrastRatio(pick!, q.given).toFixed(1)}:1`
                      : `Only ${contrastRatio(pick!, q.given).toFixed(1)}:1 contrast. The match is ${q.answer} (${contrastRatio(q.answer, q.given).toFixed(1)}:1)`}
                  </span>
                  {idx < questions.length - 1 && (
                    <button type="button" onClick={() => setIdx(idx + 1)} className="inline-flex items-center gap-1 rounded-full bg-[#E7FA8C] px-3 py-1 text-[11px] font-bold text-[#111113]">
                      Next <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
      <MarksPanel result={live} final={done || finished} />
    </Frame>
  );
}

// ============================================================================
// Medium / Hard: fill the outlined poster
// ============================================================================

function FillBoard({
  round,
  roundNo,
  onSubmit,
  submitting,
  finished,
}: {
  round: ComboRound;
  roundNo: number;
  onSubmit: (fills: Fills, result: ComboScore) => void;
  submitting: boolean;
  finished: boolean;
}) {
  const rule = round.poster!;
  const palette = useMemo(() => posterPalette(round), [round]);
  const { value: fills, set: setFills, undo, redo, canUndo, canRedo } = useUndoable<Fills>({});
  const [active, setActive] = useState<string | null>(palette[0]);
  const [hovered, setHovered] = useState<RegionId | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [compare, setCompare] = useState(false);
  const [stageRef, stage] = useStageSize([compare]);
  const live = useMemo(() => scorePoster(round, fills), [round, fills]);
  const spec: PosterSpec = { number: `#${String(roundNo).padStart(2, "0")}`, title: rule.title, shape: rule.shape, layout: rule.layout };
  const pair = getPair(rule.pairId);
  const swapped = fills.bg?.toUpperCase() === pair.fg.toUpperCase();
  const scale = Math.max(0.15, Math.min((stage.w - 40) / PW, (stage.h - 40) / PH));
  const compareScale = Math.max(0.12, Math.min((stage.w - 72) / 2 / PW, (stage.h - 60) / PH));

  useUndoKeys(!compare, undo, redo);
  const paintRegion = (id: RegionId, color: string) => {
    setFills((f) => (f[id] === color ? f : { ...f, [id]: color }));
    // Once filled, drop the selection outline so the poster looks normal
    setHovered(null);
  };
  const fillRegion = (id: RegionId) => {
    if (active) paintRegion(id, active);
  };
  const submitNow = useCallback(() => {
    setCompare(true);
    onSubmit(fills, live);
  }, [fills, live, onSubmit]);

  return (
    <Frame
      title={`Advanced · Poster ${roundNo - 4} · ${rule.accent ? "3 colours" : "2 colours"}`}
      subtitle={
        compare ? (
          "Correct colours (left) vs your poster (right)."
        ) : (
          <>
            Pick a colour, then click the <b className="text-white">background</b>, <b className="text-white">text</b> and <b className="text-white">elements</b> to fill them.
          </>
        )
      }
      actions={
        compare ? (
          !finished &&
          !submitting && (
            <button type="button" onClick={() => setCompare(false)} className={toolBtn}>
              <PenLine className="h-3.5 w-3.5" /> Keep editing
            </button>
          )
        ) : (
          <>
            <button type="button" onClick={undo} disabled={!canUndo} className={`${toolBtn} disabled:opacity-35`} title="Undo (Ctrl+Z)">
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
            <button type="button" onClick={redo} disabled={!canRedo} className={`${toolBtn} disabled:opacity-35`} title="Redo (Ctrl+Shift+Z)">
              <Redo2 className="h-3.5 w-3.5" /> Redo
            </button>
            <button type="button" onClick={() => setFills({})} className={toolBtn}>
              <RotateCcw className="h-3.5 w-3.5" /> Clear
            </button>
            <SubmitBtn onClick={submitNow} submitting={submitting} />
          </>
        )
      }
      footer={
        <>
          <span>
            <b className="text-zinc-200">Click</b> a colour then a part, or <b className="text-zinc-200">drag</b> a colour onto the poster · <b className="text-zinc-200">Ctrl+Z</b> undo
          </span>
          <span>
            Base colour for the background, high-contrast colour for text{rule.accent ? ", accent for the badge and element" : ""}
          </span>
          <span>
            <b style={{ color: RED }}>Red dashed</b> = wrong colour
          </span>
        </>
      }
    >
      <div ref={stageRef} className="relative flex min-w-0 shrink-0 items-center justify-center gap-8 overflow-hidden xl:flex-1" style={{ ...gridBg, height: STAGE_HEIGHT }}>
        {compare ? (
          <>
            <Scaled w={PW} h={PH} scale={compareScale} title="Correct colours" accent="#E7FA8C">
              <PosterArt spec={spec} fills={correctFills(rule, swapped)} />
            </Scaled>
            <Scaled w={PW} h={PH} scale={compareScale} title="Your poster" accent="#F3834E">
              <PosterArt spec={spec} fills={fills} errors={live.wrong as RegionId[]} />
            </Scaled>
          </>
        ) : (
          <>
            <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold shadow-lg transition ${
                  hovered ? "bg-[#00B7FF] text-[#04121A]" : "bg-white/10 text-zinc-300"
                }`}
              >
                <MousePointerClick className="h-3.5 w-3.5" />
                {hovered
                  ? `${REGION_LABEL[hovered]} · ${dragging ? "drop to fill" : active ? "click to fill" : "pick a colour first"}`
                  : dragging
                    ? "Drop the colour on a part of the poster"
                    : "Point at a part of the poster"}
                {(dragging ?? active) && <span className="h-3 w-3 rounded-full border border-black/20" style={{ background: dragging ?? active ?? undefined }} />}
              </span>
            </div>
            <Scaled w={PW} h={PH} scale={scale}>
              <PosterArt
                spec={spec}
                fills={fills}
                errors={live.wrong as RegionId[]}
                onRegion={fillRegion}
                onDropColor={paintRegion}
                hovered={hovered}
                onHover={setHovered}
                activeColor={active}
              />
            </Scaled>
          </>
        )}
      </div>
      <MarksPanel result={live} final={compare}>
        {!compare && (
          <div className="mb-5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              <PaintBucket className="h-3.5 w-3.5" /> Palette
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {palette.map((c) => (
                <button
                  key={c}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", c);
                    e.dataTransfer.effectAllowed = "copy";
                    setActive(c);
                    setDragging(c);
                  }}
                  onDragEnd={() => (setDragging(null), setHovered(null))}
                  onClick={() => setActive(c)}
                  title="Click to pick, or drag onto the poster"
                  className="flex cursor-grab flex-col items-center gap-1 active:cursor-grabbing"
                >
                  <span
                    className="h-11 w-11 rounded-full border-2 border-white/20 shadow-lg transition hover:scale-110"
                    style={{ background: c, outline: active === c ? "3px solid #E7FA8C" : "none", outlineOffset: 3 }}
                  />
                  <span className={`font-mono text-[10px] ${active === c ? "text-[#E7FA8C]" : "text-zinc-400"}`}>{c}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 text-[10px] font-bold uppercase tracking-wider text-zinc-500">Parts to fill</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {REGION_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => fillRegion(id)}
                  title={`Fill ${REGION_LABEL[id]} with the selected colour`}
                  className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300 hover:bg-white/15"
                >
                  <span className="h-2.5 w-2.5 rounded-full border border-white/30" style={{ background: fills[id] ?? "transparent" }} />
                  {REGION_LABEL[id]}
                </button>
              ))}
            </div>
          </div>
        )}
      </MarksPanel>
    </Frame>
  );
}

// ============================================================================
// Start screen cards
// ============================================================================

export function ColorRoundPicker({ onPick, scores }: { onPick: (slug: string, difficulty: DifficultyLevel) => void; scores: Record<string, number> }) {
  const sections = [
    { key: "easy", title: "Easy · Colour match", text: "One colour is given: pick the colour that pairs with it.", tone: "text-lime-600", rounds: COMBO_ROUNDS.filter((r) => !r.poster) },
    {
      key: "advanced",
      title: "Advanced · Colour the poster",
      text: "Outlined posters: fill the background, text and elements with the right colours.",
      tone: "text-[#F3834E]",
      rounds: COMBO_ROUNDS.filter((r) => r.poster),
    },
  ];
  return (
    <div className="space-y-6">
      {sections.map((sec) => (
        <section key={sec.key}>
          <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
            <h3 className={`text-sm font-black ${sec.tone}`}>{sec.title}</h3>
            <span className="text-xs text-zinc-500">{sec.text}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {sec.rounds.map((r, idx) => {
              const score = scores[r.slug];
              const quiz = !r.poster;
              const pair = r.poster ? getPair(r.poster.pairId) : null;
              return (
                <button
                  key={r.slug}
                  type="button"
                  onClick={() => onPick(r.slug, COMBO_DIFFICULTY[r.level])}
                  className="group flex flex-col gap-2 rounded-2xl border-2 border-zinc-200 bg-white p-2.5 text-left transition hover:-translate-y-0.5 hover:border-[#F47A42] hover:shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
                >
                  <div className="relative flex aspect-[4/3] w-full flex-col justify-between overflow-hidden rounded-xl bg-[#111113] p-3">
                    <span className="font-display text-4xl font-black text-white/90">{String(idx + 1).padStart(2, "0")}</span>
                    {quiz ? (
                      <div className="flex gap-1.5">
                        {["#F3834E", "#10EB9B", "#5211F5", "#FFFFFF"].map((d) => (
                          <span key={d} className="h-4 w-4 rounded-full border border-white/20" style={{ background: d }} />
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        {/* Outline dots: the colours stay hidden until you play */}
                        {[0, 1, ...(r.poster!.accent ? [2] : [])].map((i) => (
                          <span key={i} className="h-4 w-4 rounded-full border-2 border-dashed border-zinc-500" />
                        ))}
                        <span className="ml-1 text-[10px] font-medium text-zinc-400">{r.poster!.accent ? "3 colours" : "2 colours"}</span>
                      </div>
                    )}
                    <span className="absolute inset-x-0 bottom-2 flex justify-center opacity-0 transition group-hover:opacity-100">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7FA8C] px-3 py-1 text-xs font-bold text-[#111113]">
                        <Play className="h-3.5 w-3.5" /> Play
                      </span>
                    </span>
                    {score !== undefined && (
                      <span className="absolute right-2 top-2 rounded-full bg-[#E7FA8C] px-2 py-0.5 text-[10px] font-bold text-[#111113]">{score}/100 ✓</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-sm font-bold text-zinc-900 dark:text-white">{quiz ? `Quiz ${idx + 1}` : `Poster ${idx + 1}`}</span>
                    <span className={`text-[11px] font-semibold ${quiz ? "text-lime-600" : pair && r.poster!.accent ? "text-[#F3834E]" : "text-amber-500"}`}>
                      {quiz ? "Easy" : "Advanced"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

// ============================================================================
// Game
// ============================================================================

export function ColorComboGame({ difficulty, onSubmitAttempt, submitting, variant, finished = false }: GameComponentProps) {
  const round = getComboRound(variant ?? "") ?? COMBO_ROUNDS[0];
  const roundNo = COMBO_ROUNDS.indexOf(round) + 1;

  const submit = useCallback(
    (data: { answers?: Record<string, string>; fills?: Fills }, result: ComboScore) => {
      void onSubmitAttempt({ difficulty, round: round.slug, roundTitle: round.poster ? `Poster ${roundNo - 4}` : `Quiz ${roundNo}`, ...data, clientScore: result.score });
    },
    [difficulty, onSubmitAttempt, round.slug, roundNo],
  );

  return round.poster ? (
    <FillBoard key={round.slug} round={round} roundNo={roundNo} onSubmit={(fills, r) => submit({ fills }, r)} submitting={submitting} finished={finished} />
  ) : (
    <QuizBoard key={round.slug} round={round} roundNo={roundNo} onSubmit={(answers, r) => submit({ answers }, r)} submitting={submitting} finished={finished} />
  );
}
