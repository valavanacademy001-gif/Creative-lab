"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Hand,
  Maximize,
  Maximize2,
  Minimize2,
  MousePointer2,
  PenTool,
  RotateCcw,
  Scissors,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { PhotoCutoutScene } from "./photo-cutout-scenes";
import {
  buildDrawnSvgPath,
  type DrawnBezierNode,
  type Point2D,
} from "@/lib/game-engine/bezier-levels";

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 16;
/** Photoshop-sized on-screen handles (px), independent of zoom. */
const ANCHOR_PX = 6;
const HANDLE_R_PX = 2.6;
const HIT_PX = 8;
/** Marks needed to count the cut-out as cleared. */
export const PHOTO_CUTOUT_PASS_MARKS = 70;

type Phase = "draw" | "selected" | "erased";

type Drag =
  | { kind: "new-handle"; idx: number }
  | { kind: "close-handle" }
  | { kind: "move-anchor"; idx: number }
  | { kind: "move-in"; idx: number }
  | { kind: "move-out"; idx: number }
  | { kind: "pan"; startX: number; startY: number; px: number; py: number };

interface PathSnapshot {
  nodes: DrawnBezierNode[];
  closed: boolean;
}

interface View {
  z: number;
  px: number;
  py: number;
}

export interface PhotoCutoutResult {
  marks: number;
  iou: number;
  missedPct: number;
  extraPct: number;
  anchors: number;
}

interface PenPhotoCutoutProps {
  /** Mount with `key={scene.slug}` so each photo starts with a fresh path. */
  scene: PhotoCutoutScene;
  onResult: (result: PhotoCutoutResult) => void;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

/** IoU 0.95+ earns full marks; 0.55 or less earns zero. */
export function marksFromIou(iou: number): number {
  return Math.round(clamp((iou - 0.55) / 0.4, 0, 1) * 100);
}

function gradeLabel(marks: number): string {
  if (marks >= 90) return "Photoshop Pro cut!";
  if (marks >= PHOTO_CUTOUT_PASS_MARKS) return "Clean cut-out";
  if (marks >= 45) return "Needs refining — zoom in on the edges";
  return "Try again — hug the outline closer";
}

export function PenPhotoCutout({ scene, onResult }: PenPhotoCutoutProps) {
  // Photo size in image pixels; all path coordinates live in this space
  const IMG_W = scene.width;
  const IMG_H = scene.height;
  const [nodes, setNodes] = useState<DrawnBezierNode[]>([]);
  const [closed, setClosed] = useState(false);
  const [phase, setPhase] = useState<Phase>("draw");
  const [view, setView] = useState<View>({ z: 1, px: 0, py: 0 });
  const [cursor, setCursor] = useState<Point2D | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [keys, setKeys] = useState({ space: false, ctrl: false, alt: false, shift: false });
  const [tool, setTool] = useState<"pen" | "direct" | "convert" | "hand">("pen");
  const [result, setResult] = useState<PhotoCutoutResult | null>(null);
  const [mistakesUrl, setMistakesUrl] = useState<string | null>(null);
  const [showMistakes, setShowMistakes] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const maskRef = useRef<Uint8Array | null>(null);
  const fittedRef = useRef(false);
  const eraseTimerRef = useRef<number | null>(null);
  const pastRef = useRef<PathSnapshot[]>([]);
  const futureRef = useRef<PathSnapshot[]>([]);
  /** Path state when the current pointer gesture began; committed to history on release if changed. */
  const gestureStartRef = useRef<PathSnapshot | null>(null);
  const [, setHistoryVersion] = useState(0);

  // Live state mirror for window-level listeners
  const stateRef = useRef({ nodes, closed, phase, view });
  stateRef.current = { nodes, closed, phase, view };

  const z = view.z;
  const u = 1 / z; // one screen pixel in image units

  const panMode = keys.space || tool === "hand" || drag?.kind === "pan";
  const directMode = !panMode && (keys.ctrl || tool === "direct");
  const convertMode = !panMode && !directMode && (keys.alt || keys.shift || tool === "convert");

  // ---- Load ground-truth mask -------------------------------------------------
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = IMG_W;
      c.height = IMG_H;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, IMG_W, IMG_H);
      const data = ctx.getImageData(0, 0, IMG_W, IMG_H).data;
      const mask = new Uint8Array(IMG_W * IMG_H);
      for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4] > 127 ? 1 : 0;
      maskRef.current = mask;
    };
    img.src = scene.mask.src;
  }, [IMG_W, IMG_H, scene.mask.src]);

  // ---- View fitting -------------------------------------------------------------
  const fitView = useCallback(() => {
    const el = svgRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    const nz = Math.min(width / IMG_W, height / IMG_H) * 0.9;
    setView({ z: nz, px: (width - IMG_W * nz) / 2, py: (height - IMG_H * nz) / 2 });
  }, [IMG_W, IMG_H]);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (!fittedRef.current) {
        fittedRef.current = true;
        fitView();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitView]);

  useEffect(() => {
    // Refit after entering/leaving fullscreen
    const t = window.setTimeout(fitView, 60);
    return () => window.clearTimeout(t);
  }, [isFullscreen, fitView]);

  const zoomAt = useCallback((factor: number, sx?: number, sy?: number) => {
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = sx ?? rect.width / 2;
    const cy = sy ?? rect.height / 2;
    setView((v) => {
      const nz = clamp(v.z * factor, MIN_ZOOM, MAX_ZOOM);
      const k = nz / v.z;
      return { z: nz, px: cx - (cx - v.px) * k, py: cy - (cy - v.py) * k };
    });
  }, []);

  const zoomTo100 = useCallback(() => {
    zoomAt(1 / stateRef.current.view.z);
  }, [zoomAt]);

  // Wheel zoom (non-passive so the page does not scroll)
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const factor = Math.pow(1.0018, -e.deltaY);
      zoomAt(factor, e.clientX - rect.left, e.clientY - rect.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // ---- Fullscreen ------------------------------------------------------------------
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await el.requestFullscreen();
    } catch {
      setIsFullscreen((p) => !p);
    }
  }, []);

  // ---- Scoring ----------------------------------------------------------------------
  const scoreCutout = useCallback((pathD: string, anchors: number): PhotoCutoutResult | null => {
    const mask = maskRef.current;
    if (!mask) return null;
    const c = document.createElement("canvas");
    c.width = IMG_W;
    c.height = IMG_H;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#000";
    ctx.fill(new Path2D(pathD), "nonzero");
    const sel = ctx.getImageData(0, 0, IMG_W, IMG_H).data;

    const out = ctx.createImageData(IMG_W, IMG_H);
    let inter = 0;
    let union = 0;
    let missed = 0;
    let extra = 0;
    let subject = 0;
    for (let i = 0; i < mask.length; i++) {
      const m = mask[i] === 1;
      const s = sel[i * 4 + 3] > 127;
      if (m) subject++;
      if (m && s) inter++;
      if (m || s) union++;
      if (m && !s) {
        missed++;
        out.data[i * 4] = 255;
        out.data[i * 4 + 1] = 40;
        out.data[i * 4 + 2] = 60;
        out.data[i * 4 + 3] = 220;
      } else if (!m && s) {
        extra++;
        out.data[i * 4] = 20;
        out.data[i * 4 + 1] = 200;
        out.data[i * 4 + 2] = 255;
        out.data[i * 4 + 3] = 200;
      }
    }
    ctx.clearRect(0, 0, IMG_W, IMG_H);
    ctx.putImageData(out, 0, 0);
    setMistakesUrl(c.toDataURL("image/png"));

    const iou = union > 0 ? inter / union : 0;
    return {
      marks: marksFromIou(iou),
      iou: Math.round(iou * 1000) / 10,
      missedPct: subject > 0 ? Math.round((missed / subject) * 1000) / 10 : 0,
      extraPct: subject > 0 ? Math.round((extra / subject) * 1000) / 10 : 0,
      anchors,
    };
  }, [IMG_W, IMG_H]);

  const pathD = useMemo(() => buildDrawnSvgPath(nodes, closed), [nodes, closed]);

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2200);
  }, []);

  const makeSelection = useCallback(() => {
    const { nodes: ns, phase: ph } = stateRef.current;
    if (ph !== "draw") return;
    if (ns.length < 3) {
      flashToast("Place at least 3 anchors before Ctrl + Enter");
      return;
    }
    // Photoshop closes an open path automatically when loading it as a selection
    setClosed(true);
    setPhase("selected");
    setDrag(null);
    if (eraseTimerRef.current) window.clearTimeout(eraseTimerRef.current);
    eraseTimerRef.current = window.setTimeout(() => {
      const d = buildDrawnSvgPath(stateRef.current.nodes, true);
      const r = scoreCutout(d, stateRef.current.nodes.length);
      setPhase("erased");
      if (r) {
        setResult(r);
        onResult(r);
      }
    }, 750);
  }, [flashToast, onResult, scoreCutout]);

  const deselect = useCallback(() => {
    if (eraseTimerRef.current) window.clearTimeout(eraseTimerRef.current);
    setPhase("draw");
    setShowMistakes(false);
  }, []);

  /** Saves the cut-out as a transparent PNG cropped to the selection. */
  const downloadPng = useCallback(() => {
    const d = buildDrawnSvgPath(stateRef.current.nodes, true);
    if (!d) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = IMG_W;
      c.height = IMG_H;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.clip(new Path2D(d));
      ctx.drawImage(img, 0, 0, IMG_W, IMG_H);

      // Crop to the visible pixels
      const data = ctx.getImageData(0, 0, IMG_W, IMG_H).data;
      let x0 = IMG_W;
      let y0 = IMG_H;
      let x1 = -1;
      let y1 = -1;
      for (let y = 0; y < IMG_H; y++) {
        for (let x = 0; x < IMG_W; x++) {
          if (data[(y * IMG_W + x) * 4 + 3] > 0) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (x1 < 0) return;
      const out = document.createElement("canvas");
      out.width = x1 - x0 + 1;
      out.height = y1 - y0 + 1;
      out.getContext("2d")?.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
      out.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${scene.slug}-cutout.png`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, "image/png");
    };
    img.src = scene.image.src;
  }, [IMG_W, IMG_H, scene.image.src, scene.slug]);

  // Undo / redo history of path snapshots (every click, drag or edit is one step)
  const restore = useCallback((snap: PathSnapshot) => {
    setNodes(snap.nodes);
    setClosed(snap.closed);
    setDrag(null);
  }, []);

  const undo = useCallback(() => {
    const { phase: ph, nodes: ns, closed: cl } = stateRef.current;
    if (ph !== "draw") {
      deselect();
      return;
    }
    const prev = pastRef.current.pop();
    if (!prev) return;
    futureRef.current.push({ nodes: ns, closed: cl });
    restore(prev);
    setHistoryVersion((v) => v + 1);
  }, [deselect, restore]);

  const redo = useCallback(() => {
    const { phase: ph, nodes: ns, closed: cl } = stateRef.current;
    if (ph !== "draw") return;
    const next = futureRef.current.pop();
    if (!next) return;
    pastRef.current.push({ nodes: ns, closed: cl });
    restore(next);
    setHistoryVersion((v) => v + 1);
  }, [restore]);

  const resetAll = useCallback(() => {
    if (eraseTimerRef.current) window.clearTimeout(eraseTimerRef.current);
    const { nodes: ns, closed: cl } = stateRef.current;
    if (ns.length > 0) {
      pastRef.current.push({ nodes: ns, closed: cl });
      futureRef.current = [];
      setHistoryVersion((v) => v + 1);
    }
    setNodes([]);
    setClosed(false);
    setPhase("draw");
    setResult(null);
    setMistakesUrl(null);
    setShowMistakes(false);
  }, []);

  useEffect(() => () => {
    if (eraseTimerRef.current) window.clearTimeout(eraseTimerRef.current);
  }, []);

  // ---- Keyboard -----------------------------------------------------------------
  useEffect(() => {
    const isTyping = (t: EventTarget | null) =>
      t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);

    const onDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const k = e.key;
      const mod = e.ctrlKey || e.metaKey;
      if (k === " ") {
        e.preventDefault();
        setKeys((p) => (p.space ? p : { ...p, space: true }));
        return;
      }
      if (k === "Shift") setKeys((p) => (p.shift ? p : { ...p, shift: true }));
      if (k === "Alt") {
        e.preventDefault();
        setKeys((p) => (p.alt ? p : { ...p, alt: true }));
      }
      if (k === "Control" || k === "Meta") setKeys((p) => (p.ctrl ? p : { ...p, ctrl: true }));

      if (mod && k === "Enter") {
        e.preventDefault();
        makeSelection();
        return;
      }
      if (mod && (k === "=" || k === "+")) {
        e.preventDefault();
        zoomAt(1.25);
        return;
      }
      if (mod && k === "-") {
        e.preventDefault();
        zoomAt(0.8);
        return;
      }
      if (mod && k === "0") {
        e.preventDefault();
        fitView();
        return;
      }
      if (mod && k === "1") {
        e.preventDefault();
        zoomTo100();
        return;
      }
      if (mod && k.toLowerCase() === "d") {
        e.preventDefault();
        deselect();
        return;
      }
      if ((mod && e.shiftKey && k.toLowerCase() === "z") || (mod && k.toLowerCase() === "y")) {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && k.toLowerCase() === "z") {
        e.preventDefault();
        undo();
        return;
      }
      if (!mod && !e.altKey) {
        const lower = k.toLowerCase();
        if (lower === "p") setTool("pen");
        if (lower === "a") setTool("direct");
        if (lower === "h") setTool("hand");
        if ((k === "Backspace" || k === "Delete") && stateRef.current.phase === "draw") {
          e.preventDefault();
          undo();
        }
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === " ") setKeys((p) => ({ ...p, space: false }));
      if (e.key === "Shift") setKeys((p) => ({ ...p, shift: false }));
      if (e.key === "Alt") setKeys((p) => ({ ...p, alt: false }));
      if (e.key === "Control" || e.key === "Meta") setKeys((p) => ({ ...p, ctrl: false }));
    };
    const onBlur = () => setKeys({ space: false, ctrl: false, alt: false, shift: false });
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [deselect, fitView, makeSelection, redo, undo, zoomAt, zoomTo100]);

  // ---- Pointer --------------------------------------------------------------------
  const toImage = (clientX: number, clientY: number): Point2D => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: (clientX - rect.left - view.px) / view.z, y: (clientY - rect.top - view.py) / view.z };
  };

  const near = (a: Point2D, b: Point2D | null | undefined) =>
    !!b && Math.hypot(a.x - b.x, a.y - b.y) <= HIT_PX * u;

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.button === 1 || panMode) {
      e.preventDefault();
      setDrag({ kind: "pan", startX: e.clientX, startY: e.clientY, px: view.px, py: view.py });
      return;
    }
    if (e.button !== 0 || phase !== "draw") return;
    gestureStartRef.current = { nodes, closed };
    const pt = toImage(e.clientX, e.clientY);
    setCursor(pt);
    const ctrl = e.ctrlKey || e.metaKey || directMode;
    // Shift or Alt = break handle (Convert Point); only Ctrl moves anchors
    const breakKey = e.altKey || e.shiftKey || convertMode;

    if (ctrl) {
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        if (near(pt, n.outHandle)) return setDrag({ kind: "move-out", idx: i });
        if (near(pt, n.inHandle)) return setDrag({ kind: "move-in", idx: i });
        if (near(pt, n)) return setDrag({ kind: "move-anchor", idx: i });
      }
      return;
    }

    if (breakKey) {
      // Convert Point: grab a handle to break it, or click an anchor to make it a sharp corner
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        if (near(pt, n.outHandle)) {
          setNodes((prev) => prev.map((p, j) => (j === i ? { ...p, broken: true } : p)));
          return setDrag({ kind: "move-out", idx: i });
        }
        if (near(pt, n.inHandle)) {
          setNodes((prev) => prev.map((p, j) => (j === i ? { ...p, broken: true } : p)));
          return setDrag({ kind: "move-in", idx: i });
        }
        if (near(pt, n)) {
          // Anchor stays put: the last open anchor drops its out-handle (drag pulls a new broken one),
          // any other anchor becomes a sharp corner
          const isLast = i === nodes.length - 1 && !closed;
          setNodes((prev) =>
            prev.map((p, j) =>
              j === i
                ? isLast
                  ? { ...p, outHandle: null, broken: true }
                  : { ...p, inHandle: null, outHandle: null, broken: false }
                : p,
            ),
          );
          if (isLast) setDrag({ kind: "move-out", idx: i });
          return;
        }
      }
      if (closed) return;
    }

    if (closed) {
      flashToast("Path closed — press Ctrl + Enter to select & erase the background");
      return;
    }

    if (nodes.length >= 2 && near(pt, nodes[0])) {
      setClosed(true);
      setDrag({ kind: "close-handle" });
      return;
    }

    setNodes((prev) => [...prev, { x: pt.x, y: pt.y, inHandle: null, outHandle: null, broken: false }]);
    setDrag({ kind: "new-handle", idx: nodes.length });
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drag?.kind === "pan") {
      setView((v) => ({ ...v, px: drag.px + (e.clientX - drag.startX), py: drag.py + (e.clientY - drag.startY) }));
      return;
    }
    const pt = toImage(e.clientX, e.clientY);
    setCursor(pt);
    if (!drag) return;
    const alt = e.altKey || e.shiftKey || keys.alt || keys.shift;

    setNodes((prev) =>
      prev.map((n, i) => {
        if (drag.kind === "close-handle") {
          if (i !== 0) return n;
          // Dragging while closing shapes ONLY the closing curve (the first anchor's in-handle).
          // The first anchor and its out-handle stay put, so the first segment never moves.
          if (Math.hypot(pt.x - n.x, pt.y - n.y) < 3 * u) return n;
          const mirrored = { x: 2 * n.x - pt.x, y: 2 * n.y - pt.y };
          return { ...n, inHandle: mirrored, broken: n.outHandle ? true : n.broken };
        }
        if (i !== drag.idx) return n;
        if (drag.kind === "move-anchor") {
          const dx = pt.x - n.x;
          const dy = pt.y - n.y;
          return {
            ...n,
            x: pt.x,
            y: pt.y,
            inHandle: n.inHandle ? { x: n.inHandle.x + dx, y: n.inHandle.y + dy } : null,
            outHandle: n.outHandle ? { x: n.outHandle.x + dx, y: n.outHandle.y + dy } : null,
          };
        }
        const h = pt;
        if (drag.kind === "move-in") {
          if (alt || n.broken) return { ...n, inHandle: h, broken: true };
          return { ...n, inHandle: h, outHandle: { x: 2 * n.x - h.x, y: 2 * n.y - h.y } };
        }
        // new-handle / move-out
        if (drag.kind === "new-handle" && Math.hypot(pt.x - n.x, pt.y - n.y) < 3 * u) return n;
        if (alt || (drag.kind === "move-out" && n.broken)) return { ...n, outHandle: h, broken: true };
        return { ...n, outHandle: h, inHandle: { x: 2 * n.x - h.x, y: 2 * n.y - h.y } };
      }),
    );
  };

  const onPointerUp = () => {
    const start = gestureStartRef.current;
    gestureStartRef.current = null;
    // stateRef reflects the latest render; nodes are immutable, so a new array means an edit happened
    if (start && (start.nodes !== stateRef.current.nodes || start.closed !== stateRef.current.closed)) {
      pastRef.current.push(start);
      futureRef.current = [];
      setHistoryVersion((v) => v + 1);
    }
    setDrag(null);
  };

  // ---- Derived drawing bits --------------------------------------------------------
  const last = nodes[nodes.length - 1];
  const hoverClose =
    phase === "draw" && !closed && nodes.length >= 2 && !!cursor && !directMode && !panMode && near(cursor, nodes[0]);
  const showRubber = phase === "draw" && !closed && !drag && !!last && !!cursor && !directMode && !panMode && !convertMode;
  const rubberEnd = showRubber && cursor ? cursor : null;
  const rubberD =
    rubberEnd && last
      ? `M ${last.x} ${last.y} C ${(last.outHandle ?? last).x} ${(last.outHandle ?? last).y}, ${rubberEnd.x} ${rubberEnd.y}, ${rubberEnd.x} ${rubberEnd.y}`
      : "";

  const anchorsVisible = phase === "draw";
  const handleNodes = useMemo(() => {
    // Photoshop shows handles of the active (last) anchor and its neighbour while drawing
    if (!anchorsVisible) return new Set<number>();
    if (directMode || convertMode) return new Set(nodes.map((_, i) => i));
    const s = new Set<number>();
    if (nodes.length > 0) s.add(nodes.length - 1);
    if (nodes.length > 1) s.add(nodes.length - 2);
    if (closed) s.add(0);
    return s;
  }, [anchorsVisible, directMode, convertMode, nodes, closed]);

  const statusText = (() => {
    if (phase === "selected") return "Selection loaded · erasing background…";
    if (phase === "erased") return "Background erased · Ctrl + D to edit the path again";
    if (panMode) return "Hand (Space) · Drag to pan the photo";
    if (directMode) return "Direct Selection (Ctrl) · Drag anchors or handles";
    if (convertMode) return "Break handle (Shift / Alt) · Drag a handle to break it · Click an anchor to make a corner";
    if (nodes.length === 0) return `${scene.title} (${scene.level}) · ${scene.tip}`;
    if (closed) return "Path closed · Ctrl + Enter = make selection & erase background";
    if (hoverClose) return "Click the first anchor to close the path";
    return "Click = corner · Drag = curve · Click first anchor to close";
  })();

  const cursorClass = panMode ? (drag?.kind === "pan" ? "cursor-grabbing" : "cursor-grab") : cursor ? "cursor-none" : "cursor-crosshair";
  const toolBtn = (active: boolean) =>
    `flex h-8 w-8 items-center justify-center rounded-xl transition ${
      active ? "bg-[#E7FA8C] text-[#111113] shadow-sm" : "text-zinc-300 hover:bg-white/10"
    }`;
  const antsDash = `${4 * u} ${4 * u}`;

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden bg-[#1C1C1F] ${
        isFullscreen
          ? "fixed inset-0 z-50 h-screen w-screen"
          : "relative rounded-[28px] border-4 border-white shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:border-zinc-800"
      }`}
    >
      <style>{`@keyframes pen-ants { to { stroke-dashoffset: ${-8 * u}; } }`}</style>

      {/* Status pill */}
      <div className="pointer-events-none absolute left-5 top-5 z-10 flex items-center gap-2 rounded-full border border-white/15 bg-[#111113]/90 px-3 py-1 text-[11px] font-medium text-zinc-200 backdrop-blur">
        {directMode ? (
          <MousePointer2 className="h-3.5 w-3.5 text-[#E7FA8C]" />
        ) : panMode ? (
          <Hand className="h-3.5 w-3.5 text-[#E7FA8C]" />
        ) : phase !== "draw" ? (
          <Scissors className="h-3.5 w-3.5 text-[#E7FA8C]" />
        ) : (
          <Crosshair className="h-3.5 w-3.5 text-[#E7FA8C]" />
        )}
        <span>{statusText}</span>
      </div>

      {/* Zoom + fullscreen (top-right) */}
      <div className="absolute right-5 top-5 z-10 flex items-center gap-1 rounded-full border border-white/15 bg-[#111113]/90 p-1 text-zinc-200 backdrop-blur">
        <button type="button" title="Zoom out (Ctrl + −)" onClick={() => zoomAt(0.8)} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/10">
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Actual pixels (Ctrl + 1)" onClick={zoomTo100} className="min-w-[48px] rounded-full px-1 font-mono text-[11px] font-bold hover:bg-white/10">
          {Math.round(z * 100)}%
        </button>
        <button type="button" title="Zoom in (Ctrl + +)" onClick={() => zoomAt(1.25)} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/10">
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Fit on screen (Ctrl + 0)" onClick={fitView} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/10">
          <Maximize className="h-3.5 w-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-white/15" />
        <button
          type="button"
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          onClick={toggleFullscreen}
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/10"
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Tool dock */}
      <div className="absolute left-5 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1.5 rounded-2xl border border-white/15 bg-[#18181B]/95 p-1.5 shadow-xl backdrop-blur">
        <button type="button" title="Pen Tool (P)" onClick={() => setTool("pen")} className={toolBtn(tool === "pen" && !directMode && !convertMode && !panMode)}>
          <PenTool className="h-4 w-4" />
        </button>
        <button type="button" title="Move nodes (A / hold Ctrl)" onClick={() => setTool("direct")} className={toolBtn(directMode)}>
          <MousePointer2 className="h-4 w-4" />
        </button>
        <button type="button" title="Break handle (hold Shift or Alt)" onClick={() => setTool("convert")} className={`${toolBtn(convertMode)} font-mono text-sm font-black`}>
          ^
        </button>
        <button type="button" title="Hand (H / hold Space)" onClick={() => setTool("hand")} className={toolBtn(panMode)}>
          <Hand className="h-4 w-4" />
        </button>
      </div>

      <svg
        ref={svgRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => setCursor(null)}
        onContextMenu={(e) => e.preventDefault()}
        className={`block w-full touch-none select-none ${
          isFullscreen ? "h-full" : "h-[clamp(420px,calc(100dvh-165px),820px)]"
        } ${cursorClass}`}
      >
        <defs>
          <pattern id="pen-checker" width={16} height={16} patternUnits="userSpaceOnUse">
            <rect width={16} height={16} fill="#FFFFFF" />
            <rect width={8} height={8} fill="#D9D9D9" />
            <rect x={8} y={8} width={8} height={8} fill="#D9D9D9" />
          </pattern>
          {phase === "erased" && pathD && (
            <clipPath id="pen-cut-clip">
              <path d={pathD} />
            </clipPath>
          )}
        </defs>

        <g transform={`translate(${view.px} ${view.py}) scale(${z})`}>
          {/* Artboard shadow + transparency checkerboard */}
          <rect x={0} y={0} width={IMG_W} height={IMG_H} fill="rgba(0,0,0,0.35)" transform={`translate(${3 * u} ${4 * u})`} />
          <rect x={0} y={0} width={IMG_W} height={IMG_H} fill="url(#pen-checker)" />

          <image
            href={scene.image.src}
            x={0}
            y={0}
            width={IMG_W}
            height={IMG_H}
            preserveAspectRatio="none"
            clipPath={phase === "erased" ? "url(#pen-cut-clip)" : undefined}
            style={{ imageRendering: z > 3 ? "pixelated" : "auto" }}
          />

          {phase === "erased" && showMistakes && mistakesUrl && (
            <image href={mistakesUrl} x={0} y={0} width={IMG_W} height={IMG_H} preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
          )}

          {/* Path / marching ants */}
          {pathD && phase === "draw" && (
            <path d={pathD} fill="none" stroke="#1473E6" strokeWidth={2 * u} strokeLinejoin="round" />
          )}
          {pathD && phase !== "draw" && (
            <g fill="none" strokeWidth={1 * u} pointerEvents="none">
              <path d={pathD} stroke="#FFFFFF" />
              <path
                d={pathD}
                stroke="#000000"
                strokeDasharray={antsDash}
                style={{ animation: "pen-ants 0.6s linear infinite" }}
              />
            </g>
          )}

          {rubberD && <path d={rubberD} fill="none" stroke="#1473E6" strokeOpacity={0.75} strokeWidth={1.5 * u} pointerEvents="none" />}

          {/* Handles */}
          {anchorsVisible &&
            nodes.map((n, i) =>
              handleNodes.has(i) ? (
                <g key={`h-${i}`} pointerEvents="none">
                  {n.inHandle && (
                    <>
                      <line x1={n.x} y1={n.y} x2={n.inHandle.x} y2={n.inHandle.y} stroke="#1473E6" strokeWidth={1 * u} />
                      <circle cx={n.inHandle.x} cy={n.inHandle.y} r={HANDLE_R_PX * u} fill="#1473E6" />
                    </>
                  )}
                  {n.outHandle && (
                    <>
                      <line x1={n.x} y1={n.y} x2={n.outHandle.x} y2={n.outHandle.y} stroke="#1473E6" strokeWidth={1 * u} />
                      <circle cx={n.outHandle.x} cy={n.outHandle.y} r={HANDLE_R_PX * u} fill="#1473E6" />
                    </>
                  )}
                </g>
              ) : null,
            )}

          {/* Anchors: hollow = unselected, solid = active (Photoshop style) */}
          {anchorsVisible &&
            nodes.map((n, i) => {
              const active = (i === nodes.length - 1 && !closed) || (drag && "idx" in drag && drag.idx === i);
              const s = ANCHOR_PX * u;
              return (
                <rect
                  key={`a-${i}`}
                  x={n.x - s / 2}
                  y={n.y - s / 2}
                  width={s}
                  height={s}
                  fill={active ? "#1473E6" : "#FFFFFF"}
                  stroke="#1473E6"
                  strokeWidth={1 * u}
                  pointerEvents="none"
                />
              );
            })}

          {hoverClose && nodes[0] && (
            <circle cx={nodes[0].x} cy={nodes[0].y} r={7 * u} fill="none" stroke="#1473E6" strokeWidth={1 * u} pointerEvents="none" />
          )}

          {/* Screen-sized Photoshop cursor */}
          {cursor && !panMode && (
            <g transform={`translate(${cursor.x} ${cursor.y}) scale(${u})`} pointerEvents="none">
              {directMode ? (
                <path d="M 0 0 L 1 16 L 5 12 L 9 19 L 11.5 18 L 7.5 11 L 13 11 Z" fill="#FFFFFF" stroke="#111113" strokeWidth={1.2} strokeLinejoin="round" />
              ) : convertMode ? (
                <path d="M 0 0 L 4 15 L 7 8 L 14 5 Z" fill="#111113" stroke="#FFFFFF" strokeWidth={1.2} strokeLinejoin="round" />
              ) : (
                <g>
                  <path d="M 0.5 0.5 L 5.5 14 L 11 16 L 16 11 L 14 5.5 Z" fill="#FFFFFF" stroke="#111113" strokeWidth={1.2} strokeLinejoin="round" />
                  <line x1={1.2} y1={1.2} x2={9.2} y2={9.2} stroke="#111113" strokeWidth={1} />
                  <circle cx={9.5} cy={9.5} r={1.4} fill="#111113" />
                  {hoverClose ? (
                    <circle cx={19} cy={6} r={3.2} fill="none" stroke="#111113" strokeWidth={1.4} />
                  ) : nodes.length === 0 || closed ? (
                    <text x={17} y={10} fill="#111113" fontSize={12} fontWeight={800}>
                      *
                    </text>
                  ) : null}
                </g>
              )}
            </g>
          )}
        </g>
      </svg>

      {/* Shortcut strip */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-[#111113]/85 px-4 py-1.5 text-[10.5px] text-zinc-400 backdrop-blur md:block">
        <b className="text-zinc-200">Drag</b> = curve · <b className="text-zinc-200">Shift / Alt</b> = break handle ·{" "}
        <b className="text-zinc-200">Ctrl</b> = move nodes · <b className="text-zinc-200">Space</b> = pan ·{" "}
        <b className="text-zinc-200">Wheel</b> = zoom · <b className="text-zinc-200">Ctrl+Z</b> = undo ·{" "}
        <b className="text-[#E7FA8C]">Ctrl+Enter</b> = select &amp; erase
      </div>

      {toast && (
        <div className="absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-full bg-[#F3834E] px-4 py-1.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Marks card */}
      {phase === "erased" && result && (
        <div className="absolute bottom-14 right-5 z-20 w-[250px] rounded-2xl border border-white/15 bg-[#111113]/95 p-4 text-white shadow-2xl backdrop-blur">
          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Cut-out marks</div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className={`font-mono text-4xl font-black ${result.marks >= PHOTO_CUTOUT_PASS_MARKS ? "text-[#E7FA8C]" : "text-[#F3834E]"}`}>
              {result.marks}
            </span>
            <span className="text-sm font-bold text-zinc-500">/100</span>
          </div>
          <div className="mt-0.5 text-xs font-semibold text-zinc-200">{gradeLabel(result.marks)}</div>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
            <dt className="text-zinc-400">Edge match</dt>
            <dd className="text-right font-mono font-bold">{result.iou}%</dd>
            <dt className="text-zinc-400">
              <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-[#FF283C]" />
              Missed subject
            </dt>
            <dd className="text-right font-mono font-bold">{result.missedPct}%</dd>
            <dt className="text-zinc-400">
              <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-[#14C8FF]" />
              Extra background
            </dt>
            <dd className="text-right font-mono font-bold">{result.extraPct}%</dd>
            <dt className="text-zinc-400">Anchors used</dt>
            <dd className="text-right font-mono font-bold">{result.anchors}</dd>
          </dl>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setShowMistakes((s) => !s)}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/20"
            >
              {showMistakes ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              {showMistakes ? "Hide mistakes" : "Show mistakes"}
            </button>
            <button
              type="button"
              onClick={deselect}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/20"
            >
              <PenTool className="h-3 w-3" />
              Edit path
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/20"
            >
              <RotateCcw className="h-3 w-3" />
              Start over
            </button>
            <button
              type="button"
              onClick={downloadPng}
              className="inline-flex items-center gap-1 rounded-full bg-[#E7FA8C] px-2.5 py-1 text-[11px] font-bold text-[#111113] hover:brightness-95"
            >
              <Download className="h-3 w-3" />
              Save PNG
            </button>
          </div>
        </div>
      )}

      {/* Draw-phase quick actions */}
      {phase === "draw" && (nodes.length > 0 || futureRef.current.length > 0) && (
        <div className="absolute bottom-14 right-5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            title="Undo (Ctrl + Z)"
            onClick={undo}
            disabled={pastRef.current.length === 0}
            className="rounded-full bg-[#111113]/90 px-3 py-1 text-[11px] font-medium text-zinc-300 hover:text-white disabled:opacity-40"
          >
            Undo
          </button>
          <button
            type="button"
            title="Redo (Ctrl + Shift + Z / Ctrl + Y)"
            onClick={redo}
            disabled={futureRef.current.length === 0}
            className="rounded-full bg-[#111113]/90 px-3 py-1 text-[11px] font-medium text-zinc-300 hover:text-white disabled:opacity-40"
          >
            Redo
          </button>
          <button type="button" onClick={resetAll} className="rounded-full bg-[#111113]/90 px-3 py-1 text-[11px] font-medium text-zinc-300 hover:text-white">
            Clear
          </button>
          <button
            type="button"
            onClick={makeSelection}
            disabled={nodes.length < 3}
            className="inline-flex items-center gap-1 rounded-full bg-[#E7FA8C] px-3 py-1 text-[11px] font-bold text-[#111113] disabled:opacity-40"
          >
            <Scissors className="h-3 w-3" />
            Select &amp; Erase (Ctrl+Enter)
          </button>
        </div>
      )}
    </div>
  );
}
