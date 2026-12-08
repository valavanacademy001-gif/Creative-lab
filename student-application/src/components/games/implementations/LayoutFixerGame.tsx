"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BoxSelect, CheckCircle2, Eye, EyeOff, Grid3x3, PenLine, Play, Redo2, Send, Shuffle, Undo2 } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import type { DifficultyLevel } from "@/types/database";
import {
  LAYOUT_TOLERANCE,
  POSTER_H,
  POSTER_MARGIN,
  POSTER_W,
  alignmentOf,
  scoreLayout,
  type LayoutScore,
} from "@/lib/game-engine/layout-scoring";
import { POSTER_FONT_VARIABLES } from "@/lib/fonts/poster-fonts";
import { LAYOUT_POSTERS, type LayoutPoster, type PosterElement } from "./layout-posters";

const W = POSTER_W;
const H = POSTER_H;
const M = POSTER_MARGIN;
/** Snap distance in screen pixels. */
const SNAP_PX = 8;
const DIST_COLOR = "#FF3B30";
const SELECT_COLOR = "#3B82F6";
export const LAYOUT_PASS_MARKS = 75;

type Size = { w: number; h: number };
type Pos = { x: number; y: number };
type PosMap = Record<string, Pos>;
type Rect = { x: number; y: number; w: number; h: number };

interface Drag {
  ids: string[];
  startPointer: Pos;
  start: PosMap;
  moved: boolean;
}

interface Marquee {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  additive: boolean;
  base: string[];
}

function targetLeft(el: PosterElement, size: Size): number {
  if (el.anchor === "right") return el.x - size.w;
  if (el.anchor === "center") return el.x - size.w / 2;
  return el.x;
}

function targetPositions(poster: LayoutPoster, sizes: Record<string, Size>): PosMap {
  const out: PosMap = {};
  for (const el of poster.elements) out[el.id] = { x: Math.round(targetLeft(el, sizes[el.id])), y: el.y };
  return out;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function unionRect(rects: Rect[]): Rect {
  const x0 = Math.min(...rects.map((r) => r.x));
  const y0 = Math.min(...rects.map((r) => r.y));
  const x1 = Math.max(...rects.map((r) => r.x + r.w));
  const y1 = Math.max(...rects.map((r) => r.y + r.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Scatter elements off their alignment lines, and swap two of them out of reading order. */
function scramble(poster: LayoutPoster, sizes: Record<string, Size>): PosMap {
  const out: PosMap = {};
  for (const el of poster.elements) {
    const s = sizes[el.id];
    const sign = () => (Math.random() < 0.5 ? -1 : 1);
    let x = targetLeft(el, s) + sign() * (50 + Math.random() * 130);
    let y = el.y + sign() * (15 + Math.random() * 55);
    x = clamp(x, 24, W - s.w - 24);
    y = clamp(y, 24, H - s.h - 24);
    if (alignmentOf({ x, w: s.w }, 8)) x = clamp(x + 47, 24, W - s.w - 24);
    if (alignmentOf({ x, w: s.w }, 8)) x = clamp(x - 94, 24, W - s.w - 24);
    out[el.id] = { x: Math.round(x), y: Math.round(y) };
  }
  const column = poster.elements.filter((e) => !e.corner);
  if (column.length >= 4) {
    const i = 1 + Math.floor(Math.random() * (column.length - 2));
    const a = column[i].id;
    const b = column[i + 1].id;
    const ya = out[a].y;
    out[a] = { ...out[a], y: clamp(out[b].y, 24, H - sizes[a].h - 24) };
    out[b] = { ...out[b], y: clamp(ya, 24, H - sizes[b].h - 24) };
  }
  return out;
}

// ============================================================================
// Read-only preview (used for the side-by-side comparison)
// ============================================================================

function PosterPreview({
  poster,
  positions,
  scale,
  title,
  verdicts,
}: {
  poster: LayoutPoster;
  positions: PosMap;
  scale: number;
  title: string;
  verdicts?: LayoutScore["alignment"];
}) {
  const u = 1 / scale;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">{title}</div>
      <div style={{ width: W * scale, height: H * scale }} className="relative shadow-2xl">
        <div
          className="pointer-events-none absolute left-0 top-0 origin-top-left overflow-hidden"
          style={{ width: W, height: H, transform: `scale(${scale})` }}
        >
          <div className="absolute inset-0">{poster.background}</div>
          {poster.elements.map((el) => {
            const v = verdicts?.[el.id];
            return (
              <div
                key={el.id}
                className="absolute"
                style={{
                  left: positions[el.id].x,
                  top: positions[el.id].y,
                  outline:
                    v === null ? `${2 * u}px dashed ${DIST_COLOR}` : v ? `${2 * u}px solid #22C55E` : undefined,
                  outlineOffset: 2 * u,
                }}
              >
                {el.node}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Board: one poster
// ============================================================================

interface BoardProps {
  poster: LayoutPoster;
  tolerance: number;
  onResult: (score: LayoutScore) => void;
  onSubmit: (score: LayoutScore) => void;
  submitting: boolean;
}

function LayoutBoard({ poster, tolerance, onResult, onSubmit, submitting }: BoardProps) {
  const [sizes, setSizes] = useState<Record<string, Size> | null>(null);
  const [pos, setPos] = useState<PosMap | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [marquee, setMarquee] = useState<Marquee | null>(null);
  const [guides, setGuides] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] });
  const [showGrid, setShowGrid] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [checked, setChecked] = useState<LayoutScore | null>(null);
  const [compare, setCompare] = useState(false);
  const [stage, setStage] = useState({ w: 800, h: 600 });
  const [, setHistoryVersion] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const elRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pastRef = useRef<PosMap[]>([]);
  const futureRef = useRef<PosMap[]>([]);
  const posRef = useRef(pos);
  posRef.current = pos;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  const scale = Math.max(0.15, Math.min((stage.w - 24) / W, (stage.h - 24) / H));
  const compareScale = Math.max(0.08, Math.min((stage.w - 80) / 2 / W, (stage.h - 60) / H));

  // ---- Track the stage size --------------------------------------------------------
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      setStage({ w: r.width, h: r.height });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The result panel opening/closing resizes the stage: measure again before paint
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setStage((s) => (s.w === r.width && s.h === r.height ? s : { w: r.width, h: r.height }));
  }, [compare, checked]);

  // ---- Measure every element at its natural size (after the fonts load) ------------
  const measure = useCallback(() => {
    const next: Record<string, Size> = {};
    for (const el of poster.elements) {
      const node = elRefs.current[el.id];
      if (!node) return;
      next[el.id] = { w: node.offsetWidth, h: node.offsetHeight };
    }
    setSizes((prev) => {
      if (prev && poster.elements.every((e) => prev[e.id]?.w === next[e.id].w && prev[e.id]?.h === next[e.id].h)) {
        return prev;
      }
      return next;
    });
    setPos((prev) => prev ?? scramble(poster, next));
  }, [poster]);

  useEffect(() => {
    let cancelled = false;
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    const run = () => {
      if (!cancelled) measure();
    };
    if (fonts?.ready) void fonts.ready.then(run);
    else run();
    // Re-measure if a late font swap changes an element's size
    const ro = new ResizeObserver(run);
    for (const el of poster.elements) {
      const node = elRefs.current[el.id];
      if (node) ro.observe(node);
    }
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [poster, measure, compare]);

  const boxes = useMemo(() => {
    if (!sizes || !pos) return [];
    return poster.elements.map((el) => ({
      id: el.id,
      x: pos[el.id].x,
      y: pos[el.id].y,
      w: sizes[el.id].w,
      h: sizes[el.id].h,
      targetY: el.y,
      corner: el.corner,
    }));
  }, [poster, sizes, pos]);

  // ---- History -------------------------------------------------------------------
  const commit = useCallback((before: PosMap) => {
    pastRef.current.push(before);
    futureRef.current = [];
    setHistoryVersion((v) => v + 1);
    setChecked(null);
  }, []);

  const undo = useCallback(() => {
    const prev = pastRef.current.pop();
    if (!prev || !posRef.current) return;
    futureRef.current.push(posRef.current);
    setPos(prev);
    setChecked(null);
    setHistoryVersion((v) => v + 1);
  }, []);

  const redo = useCallback(() => {
    const next = futureRef.current.pop();
    if (!next || !posRef.current) return;
    pastRef.current.push(posRef.current);
    setPos(next);
    setChecked(null);
    setHistoryVersion((v) => v + 1);
  }, []);

  const reshuffle = useCallback(() => {
    if (!sizes) return;
    pastRef.current = [];
    futureRef.current = [];
    setPos(scramble(poster, sizes));
    setChecked(null);
    setCompare(false);
    setSelected([]);
    setHistoryVersion((v) => v + 1);
  }, [poster, sizes]);

  const selectAll = useCallback(() => setSelected(poster.elements.map((e) => e.id)), [poster]);

  const runCheck = useCallback(() => {
    if (boxes.length === 0) return;
    const res = scoreLayout(boxes, tolerance);
    setChecked(res);
    setSelected([]);
    setCompare(true);
    onResult(res);
  }, [boxes, tolerance, onResult]);

  /** Score the layout as it is right now and hand it in (no separate Check needed). */
  const submitNow = useCallback(() => {
    if (boxes.length === 0) return;
    const res = scoreLayout(boxes, tolerance);
    setChecked(res);
    setSelected([]);
    onResult(res);
    onSubmit(res);
  }, [boxes, tolerance, onResult, onSubmit]);

  // ---- Pointer helpers ----------------------------------------------------------------
  const toBoard = (clientX: number, clientY: number): Pos => {
    const r = boardRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: (clientX - r.left) / scale, y: (clientY - r.top) / scale };
  };

  // ---- Element drag (moves the whole selection, snapping its bounding box) -----------
  const onElementDown = (id: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pos) return;
    e.preventDefault();
    e.stopPropagation();
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    let nextSel: string[];
    if (additive) {
      nextSel = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id];
      setSelected(nextSel);
      if (!nextSel.includes(id)) return;
    } else {
      nextSel = selected.includes(id) ? selected : [id];
      setSelected(nextSel);
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ ids: nextSel, startPointer: toBoard(e.clientX, e.clientY), start: pos, moved: false });
  };

  const onElementMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag || !sizes || !pos) return;
    const p = toBoard(e.clientX, e.clientY);
    let dx = p.x - drag.startPointer.x;
    let dy = p.y - drag.startPointer.y;
    const group = unionRect(drag.ids.map((id) => ({ ...drag.start[id], w: sizes[id].w, h: sizes[id].h })));
    const thr = SNAP_PX / scale;

    const xLines = [M, W / 2, W - M];
    const yLines = [M, H / 2, H - M];
    for (const b of boxes) {
      if (drag.ids.includes(b.id)) continue;
      xLines.push(b.x, b.x + b.w / 2, b.x + b.w);
      yLines.push(b.y, b.y + b.h / 2, b.y + b.h);
    }

    const snapAxis = (start: number, len: number, lines: number[]) => {
      let best: number | null = null;
      for (const edge of [start, start + len / 2, start + len]) {
        for (const line of lines) {
          const d = line - edge;
          if (Math.abs(d) <= thr && (best === null || Math.abs(d) < Math.abs(best))) best = d;
        }
      }
      return best ?? 0;
    };

    dx += snapAxis(group.x + dx, group.w, xLines);
    dy += snapAxis(group.y + dy, group.h, yLines);
    dx = Math.round(dx);
    dy = Math.round(dy);

    const gx = group.x + dx;
    const gy = group.y + dy;
    const touching = (start: number, len: number, lines: number[]) =>
      Array.from(new Set(lines.filter((l) => [start, start + len / 2, start + len].some((edge) => Math.abs(edge - l) < 0.5))));
    setGuides({ x: touching(gx, group.w, xLines), y: touching(gy, group.h, yLines) });

    const next: PosMap = { ...pos };
    for (const id of drag.ids) next[id] = { x: drag.start[id].x + dx, y: drag.start[id].y + dy };
    const changed = drag.ids.some((id) => next[id].x !== pos[id].x || next[id].y !== pos[id].y);
    if (changed) {
      setPos(next);
      if (!drag.moved) setDrag({ ...drag, moved: true });
    }
  };

  const onElementUp = () => {
    if (drag?.moved) commit(drag.start);
    setDrag(null);
    setGuides({ x: [], y: [] });
  };

  // ---- Marquee selection on empty poster space --------------------------------------
  const onBackgroundDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toBoard(e.clientX, e.clientY);
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    if (!additive) setSelected([]);
    setMarquee({ x0: p.x, y0: p.y, x1: p.x, y1: p.y, additive, base: additive ? selected : [] });
  };

  const onBackgroundMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!marquee) return;
    const p = toBoard(e.clientX, e.clientY);
    const m = { ...marquee, x1: p.x, y1: p.y };
    setMarquee(m);
    const rx0 = Math.min(m.x0, m.x1);
    const rx1 = Math.max(m.x0, m.x1);
    const ry0 = Math.min(m.y0, m.y1);
    const ry1 = Math.max(m.y0, m.y1);
    if (rx1 - rx0 < 3 && ry1 - ry0 < 3) return;
    const hit = boxes.filter((b) => b.x < rx1 && b.x + b.w > rx0 && b.y < ry1 && b.y + b.h > ry0).map((b) => b.id);
    setSelected(Array.from(new Set([...m.base, ...hit])));
  };

  const onBackgroundUp = () => setMarquee(null);

  // ---- Keyboard: nudge, select all, undo/redo ---------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if ((mod && e.shiftKey && k === "z") || (mod && k === "y")) {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && k === "z") {
        e.preventDefault();
        undo();
        return;
      }
      if (mod && k === "a") {
        e.preventDefault();
        selectAll();
        return;
      }
      if (e.key === "Escape") setSelected([]);
      const cur = posRef.current;
      const sel = selectedRef.current;
      if (sel.length === 0 || !cur) return;
      const step = e.shiftKey ? 10 : 1;
      const d: Record<string, Pos> = {
        ArrowLeft: { x: -step, y: 0 },
        ArrowRight: { x: step, y: 0 },
        ArrowUp: { x: 0, y: -step },
        ArrowDown: { x: 0, y: step },
      };
      const delta = d[e.key];
      if (!delta) return;
      e.preventDefault();
      commit(cur);
      const next = { ...cur };
      for (const id of sel) next[id] = { x: cur[id].x + delta.x, y: cur[id].y + delta.y };
      setPos(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, commit, selectAll]);

  // ---- Selection box + distance measurements (Figma style) ---------------------------
  const activeIds = drag?.ids ?? selected;
  const selBox = useMemo(() => {
    const rects = boxes.filter((b) => activeIds.includes(b.id));
    return rects.length > 0 ? unionRect(rects) : null;
  }, [boxes, activeIds]);

  const distances = useMemo(() => {
    if (!selBox) return [];
    const me = selBox;
    const others = boxes.filter((b) => !activeIds.includes(b.id));
    const vOverlap = (b: Rect) => b.y < me.y + me.h && me.y < b.y + b.h;
    const hOverlap = (b: Rect) => b.x < me.x + me.w && me.x < b.x + b.w;
    const midY = me.y + me.h / 2;
    const midX = me.x + me.w / 2;
    const leftEdge = Math.max(0, ...others.filter((b) => vOverlap(b) && b.x + b.w <= me.x).map((b) => b.x + b.w));
    const rightEdge = Math.min(W, ...others.filter((b) => vOverlap(b) && b.x >= me.x + me.w).map((b) => b.x));
    const topEdge = Math.max(0, ...others.filter((b) => hOverlap(b) && b.y + b.h <= me.y).map((b) => b.y + b.h));
    const bottomEdge = Math.min(H, ...others.filter((b) => hOverlap(b) && b.y >= me.y + me.h).map((b) => b.y));
    return [
      { x1: leftEdge, y1: midY, x2: me.x, y2: midY, v: Math.round(me.x - leftEdge) },
      { x1: me.x + me.w, y1: midY, x2: rightEdge, y2: midY, v: Math.round(rightEdge - me.x - me.w) },
      { x1: midX, y1: topEdge, x2: midX, y2: me.y, v: Math.round(me.y - topEdge) },
      { x1: midX, y1: me.y + me.h, x2: midX, y2: bottomEdge, v: Math.round(bottomEdge - me.y - me.h) },
    ].filter((d) => d.v > 0);
  }, [boxes, activeIds, selBox]);

  const u = 1 / scale; // one screen pixel in poster units
  const gridVisible = showGrid || !!drag;
  const ready = !!pos && !!sizes;
  const selLabel =
    activeIds.length === 1
      ? poster.elements.find((e) => e.id === activeIds[0])?.label ?? ""
      : `${activeIds.length} selected`;

  const toolBtn = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
      active ? "bg-[#E7FA8C] text-[#111113]" : "bg-white/10 text-zinc-200 hover:bg-white/20"
    }`;

  return (
    <div className="relative overflow-hidden rounded-[28px] border-4 border-white bg-[#111113] shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:border-zinc-800">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <div className="mr-auto min-w-0 text-[11px] text-zinc-300">
          <span className="font-bold text-white">{poster.title}</span>
          <span className="mx-1.5 text-zinc-600">·</span>
          {compare ? "Your layout (left) vs a clean reference layout (right)." : poster.tip}
        </div>
        {compare ? (
          <button type="button" onClick={() => setCompare(false)} className={toolBtn(false)}>
            <PenLine className="h-3.5 w-3.5" /> Keep editing
          </button>
        ) : (
          <>
            <button type="button" onClick={undo} disabled={pastRef.current.length === 0} className={`${toolBtn(false)} disabled:opacity-40`} title="Undo (Ctrl+Z)">
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
            <button type="button" onClick={redo} disabled={futureRef.current.length === 0} className={`${toolBtn(false)} disabled:opacity-40`} title="Redo (Ctrl+Shift+Z / Ctrl+Y)">
              <Redo2 className="h-3.5 w-3.5" /> Redo
            </button>
            <button type="button" onClick={selectAll} className={toolBtn(false)} title="Select everything (Ctrl+A)">
              <BoxSelect className="h-3.5 w-3.5" /> Select all
            </button>
            <button type="button" onClick={() => setShowGrid((g) => !g)} className={toolBtn(showGrid)} title="Show layout grid">
              <Grid3x3 className="h-3.5 w-3.5" /> Grid
            </button>
            <button type="button" onClick={() => setShowHint((h) => !h)} className={toolBtn(showHint)} title="Ghost outline of one clean layout">
              {showHint ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} Hint
            </button>
          </>
        )}
        <button type="button" onClick={reshuffle} className={toolBtn(false)} title="Scatter everything again">
          <Shuffle className="h-3.5 w-3.5" /> Shuffle
        </button>
        {!compare && (
          <button
            type="button"
            onClick={runCheck}
            disabled={!ready}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#E7FA8C] px-3.5 py-1.5 text-[11px] font-bold text-[#111113] disabled:opacity-40"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Check layout
          </button>
        )}
        <button
          type="button"
          onClick={submitNow}
          disabled={!ready || submitting}
          title="Hand in this layout and earn XP"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#F3834E] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:brightness-110 disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" /> {submitting ? "Grading..." : "Submit"}
        </button>
      </div>

      <div className="flex">
        {/* Stage */}
        <div
          ref={stageRef}
          className="relative flex h-[clamp(460px,calc(100dvh-200px),900px)] min-w-0 flex-1 items-center justify-center gap-10 overflow-hidden"
          onPointerDown={() => setSelected([])}
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        >
          {compare && pos && sizes ? (
            <>
              <PosterPreview poster={poster} positions={pos} scale={compareScale} title="Your layout" verdicts={checked?.alignment} />
              <PosterPreview poster={poster} positions={targetPositions(poster, sizes)} scale={compareScale} title="Reference layout" />
            </>
          ) : (
            <div style={{ width: W * scale, height: H * scale }} className="relative shadow-2xl">
              <div
                ref={boardRef}
                className="absolute left-0 top-0 origin-top-left overflow-hidden"
                style={{ width: W, height: H, transform: `scale(${scale})` }}
              >
                <div className="pointer-events-none absolute inset-0">{poster.background}</div>

                {/* Empty-space layer: click to deselect, drag for marquee selection */}
                <div
                  className="absolute inset-0"
                  style={{ touchAction: "none" }}
                  onPointerDown={onBackgroundDown}
                  onPointerMove={onBackgroundMove}
                  onPointerUp={onBackgroundUp}
                  onPointerCancel={onBackgroundUp}
                />

                {/* Layout grid: margins, centre and 12 columns */}
                {gridVisible && (
                  <svg className="pointer-events-none absolute inset-0" width={W} height={H}>
                    {Array.from({ length: 12 }).map((_, i) => {
                      const gutter = 24;
                      const colW = (W - 2 * M - 11 * gutter) / 12;
                      return (
                        <rect key={i} x={M + i * (colW + gutter)} y={0} width={colW} height={H} fill={poster.guide} fillOpacity={0.06} />
                      );
                    })}
                    <rect x={M} y={M} width={W - 2 * M} height={H - 2 * M} fill="none" stroke={poster.guide} strokeOpacity={0.7} strokeWidth={1.5 * u} strokeDasharray={`${6 * u} ${5 * u}`} />
                    <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke={poster.guide} strokeOpacity={0.45} strokeWidth={1 * u} strokeDasharray={`${3 * u} ${4 * u}`} />
                  </svg>
                )}

                {/* Hint ghosts */}
                {showHint &&
                  sizes &&
                  poster.elements.map((el) => (
                    <div
                      key={`hint-${el.id}`}
                      className="pointer-events-none absolute"
                      style={{
                        left: targetLeft(el, sizes[el.id]),
                        top: el.y,
                        width: sizes[el.id].w,
                        height: sizes[el.id].h,
                        border: `${2 * u}px dashed ${poster.guide}`,
                        background: "rgba(255,255,255,0.05)",
                      }}
                    />
                  ))}

                {/* Draggable elements */}
                {poster.elements.map((el) => {
                  const p = pos?.[el.id] ?? { x: 0, y: 0 };
                  const isSel = activeIds.includes(el.id);
                  return (
                    <div
                      key={el.id}
                      ref={(node) => {
                        elRefs.current[el.id] = node;
                      }}
                      onPointerDown={onElementDown(el.id)}
                      onPointerMove={onElementMove}
                      onPointerUp={onElementUp}
                      onPointerCancel={onElementUp}
                      className="absolute select-none"
                      style={{
                        left: p.x,
                        top: p.y,
                        visibility: ready ? "visible" : "hidden",
                        cursor: drag ? "grabbing" : "move",
                        touchAction: "none",
                        outline: isSel ? `${2 * u}px solid ${SELECT_COLOR}` : undefined,
                        outlineOffset: 2 * u,
                      }}
                    >
                      {el.node}
                    </div>
                  );
                })}

                {/* Overlay: guides, marquee, group box, distances, label */}
                <svg className="pointer-events-none absolute inset-0 overflow-visible" width={W} height={H}>
                  {guides.x.map((x) => (
                    <line key={`gx-${x}`} x1={x} y1={0} x2={x} y2={H} stroke={poster.guide} strokeWidth={1.5 * u} />
                  ))}
                  {guides.y.map((y) => (
                    <line key={`gy-${y}`} x1={0} y1={y} x2={W} y2={y} stroke={poster.guide} strokeWidth={1.5 * u} />
                  ))}
                  {marquee && (
                    <rect
                      x={Math.min(marquee.x0, marquee.x1)}
                      y={Math.min(marquee.y0, marquee.y1)}
                      width={Math.abs(marquee.x1 - marquee.x0)}
                      height={Math.abs(marquee.y1 - marquee.y0)}
                      fill={SELECT_COLOR}
                      fillOpacity={0.12}
                      stroke={SELECT_COLOR}
                      strokeWidth={1.25 * u}
                    />
                  )}
                  {selBox && activeIds.length > 1 && (
                    <rect
                      x={selBox.x - 6 * u}
                      y={selBox.y - 6 * u}
                      width={selBox.w + 12 * u}
                      height={selBox.h + 12 * u}
                      fill="none"
                      stroke={SELECT_COLOR}
                      strokeWidth={1.5 * u}
                      strokeDasharray={`${5 * u} ${4 * u}`}
                    />
                  )}
                  {distances.map((d, i) => {
                    const mx = (d.x1 + d.x2) / 2;
                    const my = (d.y1 + d.y2) / 2;
                    const horizontal = d.y1 === d.y2;
                    const cap = 5 * u;
                    return (
                      <g key={`d-${i}`}>
                        <line x1={d.x1} y1={d.y1} x2={d.x2} y2={d.y2} stroke={DIST_COLOR} strokeWidth={1.25 * u} />
                        {horizontal ? (
                          <>
                            <line x1={d.x1} y1={d.y1 - cap} x2={d.x1} y2={d.y1 + cap} stroke={DIST_COLOR} strokeWidth={1.25 * u} />
                            <line x1={d.x2} y1={d.y2 - cap} x2={d.x2} y2={d.y2 + cap} stroke={DIST_COLOR} strokeWidth={1.25 * u} />
                          </>
                        ) : (
                          <>
                            <line x1={d.x1 - cap} y1={d.y1} x2={d.x1 + cap} y2={d.y1} stroke={DIST_COLOR} strokeWidth={1.25 * u} />
                            <line x1={d.x2 - cap} y1={d.y2} x2={d.x2 + cap} y2={d.y2} stroke={DIST_COLOR} strokeWidth={1.25 * u} />
                          </>
                        )}
                        <g transform={`translate(${mx} ${my}) scale(${u})`}>
                          <rect x={-19} y={-10} width={38} height={20} rx={4} fill={DIST_COLOR} />
                          <text x={0} y={4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff" fontFamily="ui-monospace, monospace">
                            {d.v}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                  {selBox && (
                    <g transform={`translate(${selBox.x} ${selBox.y}) scale(${u})`}>
                      <rect x={0} y={-28} width={selLabel.length * 7 + 80} height={20} rx={4} fill={SELECT_COLOR} />
                      <text x={6} y={-14} fontSize={11} fontWeight={700} fill="#fff" fontFamily="ui-sans-serif, system-ui">
                        {selLabel} · {Math.round(selBox.x)}, {Math.round(selBox.y)}
                      </text>
                    </g>
                  )}
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Result panel */}
        {checked && (
          <div className="w-[230px] shrink-0 border-l border-white/10 p-4 text-white">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Layout marks</div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className={`font-mono text-4xl font-black ${checked.score >= LAYOUT_PASS_MARKS ? "text-[#E7FA8C]" : "text-[#F3834E]"}`}>
                {checked.score}
              </span>
              <span className="text-sm font-bold text-zinc-500">/100</span>
            </div>
            <div className="mt-0.5 text-xs font-semibold text-zinc-200">
              {checked.score >= 90 ? "Pixel-perfect layout!" : checked.score >= LAYOUT_PASS_MARKS ? "Clean and aligned" : "Keep tidying"}
            </div>
            <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-2 gap-y-1.5 text-[11px]">
              <dt className="text-zinc-400">On a margin / centre</dt>
              <dd className="text-right font-mono font-bold">{checked.alignedPct}%</dd>
              <dt className="text-zinc-400">Same alignment</dt>
              <dd className="text-right font-mono font-bold">{checked.consistencyPct}%</dd>
              <dt className="text-zinc-400">Reading order</dt>
              <dd className="text-right font-mono font-bold">{checked.orderPct}%</dd>
              <dt className="text-zinc-400">Overlaps</dt>
              <dd className="text-right font-mono font-bold">{checked.overlaps}</dd>
              <dt className="text-zinc-400">Outside safe area</dt>
              <dd className="text-right font-mono font-bold">{checked.outside}</dd>
            </dl>
            <p className="mt-3 text-[10.5px] leading-snug text-zinc-400">
              <span className="font-bold text-[#22C55E]">Green</span> = on the left margin, centre or right margin.{" "}
              <span className="font-bold text-[#FF3B30]">Red dashed</span> = floating. Compare with the reference, then
              press <b className="text-zinc-200">Keep editing</b> to fix it.
            </p>
            {!compare && (
              <button type="button" onClick={() => setCompare(true)} className="mt-3 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold hover:bg-white/20">
                Show comparison
              </button>
            )}
          </div>
        )}
      </div>

      {/* Shortcut strip */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 px-4 py-2 text-[10.5px] text-zinc-400">
        <span><b className="text-zinc-200">Drag</b> = move (snaps to guides)</span>
        <span><b className="text-zinc-200">Shift+Click</b> or <b className="text-zinc-200">drag on empty space</b> = select many · <b className="text-zinc-200">Ctrl+A</b> = all</span>
        <span><b className="text-zinc-200">Arrows</b> = nudge 1px · <b className="text-zinc-200">Shift+Arrows</b> = 10px</span>
        <span><b className="text-zinc-200">Ctrl+Z</b> / <b className="text-zinc-200">Ctrl+Y</b> = undo / redo</span>
        <span><b style={{ color: DIST_COLOR }}>Red numbers</b> = gap in px</span>
      </div>
    </div>
  );
}

// ============================================================================
// Poster thumbnail (static, anchors resolved with CSS so no measuring is needed)
// ============================================================================

export const POSTER_DIFFICULTY: Record<LayoutPoster["level"], DifficultyLevel> = {
  Easy: "beginner",
  Medium: "intermediate",
  Hard: "advanced",
};

function PosterThumb({ poster, width }: { poster: LayoutPoster; width: number }) {
  const s = width / W;
  return (
    <div className="relative overflow-hidden rounded-xl" style={{ width, height: H * s }}>
      <div className="pointer-events-none absolute left-0 top-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${s})` }}>
        <div className="absolute inset-0">{poster.background}</div>
        {poster.elements.map((el) => (
          <div
            key={el.id}
            className="absolute"
            style={{
              top: el.y,
              left: el.anchor === "right" ? undefined : el.x,
              right: el.anchor === "right" ? W - el.x : undefined,
              transform: el.anchor === "center" ? "translateX(-50%)" : undefined,
            }}
          >
            {el.node}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The four posters as cards on the game's start screen: click one to play it. */
export function LayoutPosterPicker({
  onPick,
  scores,
}: {
  onPick: (slug: string, difficulty: DifficultyLevel) => void;
  scores: Record<string, number>;
}) {
  return (
    <div className={`grid grid-cols-2 gap-3 lg:grid-cols-4 ${POSTER_FONT_VARIABLES}`}>
      {LAYOUT_POSTERS.map((p, idx) => {
        const score = scores[p.slug];
        return (
          <button
            key={p.slug}
            type="button"
            onClick={() => onPick(p.slug, POSTER_DIFFICULTY[p.level])}
            className="group flex flex-col gap-2 rounded-2xl border-2 border-zinc-200 bg-white p-2.5 text-left transition hover:-translate-y-0.5 hover:border-[#F47A42] hover:shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
          >
            <div className="relative w-full overflow-hidden rounded-xl">
              <div className="aspect-[4/5] w-full">
                <PosterThumbFill poster={p} />
              </div>
              <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7FA8C] px-3 py-1.5 text-xs font-bold text-[#111113]">
                  <Play className="h-3.5 w-3.5" /> Play
                </span>
              </span>
              {score !== undefined && (
                <span className="absolute right-2 top-2 rounded-full bg-[#E7FA8C] px-2 py-0.5 text-[10px] font-bold text-[#111113]">
                  {score}/100 ✓
                </span>
              )}
            </div>
            <div className="px-0.5">
              <div className="text-sm font-bold text-zinc-900 dark:text-white">
                {idx + 1}. {p.title}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                <span
                  className={`font-semibold ${
                    p.level === "Easy" ? "text-lime-600" : p.level === "Medium" ? "text-amber-500" : "text-[#F3834E]"
                  }`}
                >
                  {p.level}
                </span>
                <span className="text-zinc-400">·</span>
                <span className="line-clamp-1 text-zinc-500">{p.tip}</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/** Thumbnail that fills its (4:5) parent's width. */
function PosterThumbFill({ poster }: { poster: LayoutPoster }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setW(el.getBoundingClientRect().width);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div ref={ref} className="h-full w-full">{w > 0 && <PosterThumb poster={poster} width={w} />}</div>;
}

// ============================================================================
// Game: one poster (picked on the start screen) + submit
// ============================================================================

export function LayoutFixerGame({ difficulty, onSubmitAttempt, submitting, variant }: GameComponentProps) {
  const poster = LAYOUT_POSTERS.find((p) => p.slug === variant) ?? LAYOUT_POSTERS[0];
  const tolerance = LAYOUT_TOLERANCE[difficulty] ?? LAYOUT_TOLERANCE.beginner;

  const handleSubmit = useCallback(
    (res: LayoutScore) => {
      void onSubmitAttempt({
        difficulty,
        poster: poster.slug,
        posterTitle: poster.title,
        averageScore: res.score,
        postersDone: 1,
        totalPosters: 1,
        alignedPct: res.alignedPct,
        overlaps: res.overlaps,
      });
    },
    [difficulty, onSubmitAttempt, poster.slug, poster.title],
  );

  return (
    <div className={POSTER_FONT_VARIABLES}>
      <LayoutBoard
        key={poster.slug}
        poster={poster}
        tolerance={tolerance}
        onResult={() => {}}
        onSubmit={handleSubmit}
        submitting={submitting}
      />
    </div>
  );
}
