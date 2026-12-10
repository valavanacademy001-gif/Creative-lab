"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Maximize2,
  Minimize2,
  MousePointer2,
  PenTool,
  Sparkles,
} from "lucide-react";
import {
  BEZIER_LEVELS,
  buildDrawnSvgPath,
  buildTargetSvgPath,
  evaluateBezierDrawing,
  snapAngle45,
  type BezierStageSpec,
  type DrawnBezierNode,
  type ModifierGuideKey,
  type Point2D,
} from "@/lib/game-engine/bezier-levels";
import { PenDemoOverlay } from "@/components/games/implementations/PenDemoOverlay";
import {
  PenPhotoCutout,
  PHOTO_CUTOUT_PASS_MARKS,
  type PhotoCutoutResult,
} from "@/components/games/implementations/PenPhotoCutout";
import { PHOTO_CUTOUT_SCENES } from "@/components/games/implementations/photo-cutout-scenes";
import type { GameComponentProps } from "@/lib/game-engine/types";

const VIEW_W = 640;
const VIEW_H = 420;

type DragSession =
  | { kind: "new-handle"; nodeIndex: number }
  | { kind: "move-anchor"; nodeIndex: number }
  | { kind: "move-in"; nodeIndex: number }
  | { kind: "move-out"; nodeIndex: number }
  /** Click-drag on the first anchor to close: shapes only the closing curve */
  | { kind: "close"; nodeIndex: 0 };

export function PenToolGame({
  difficulty,
  onSubmitAttempt,
  submitting,
}: GameComponentProps) {
  const stages = useMemo(() => BEZIER_LEVELS[difficulty], [difficulty]);
  // Advanced level opens with the real-photo cut-out challenge; vector shapes stay one click away
  const [mode, setMode] = useState<"photo" | "vector">(
    difficulty === "advanced" ? "photo" : "vector",
  );
  // Best result per photo, keyed by scene slug
  const [photoBest, setPhotoBest] = useState<Record<string, PhotoCutoutResult>>({});
  const [photoIdx, setPhotoIdx] = useState(0);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const [stageIdx, setStageIdx] = useState(0);
  const [drawnNodes, setDrawnNodes] = useState<DrawnBezierNode[]>([]);
  const [closedByUser, setClosedByUser] = useState(false);
  const [pathCommitted, setPathCommitted] = useState(false);
  const [cursorPt, setCursorPt] = useState<Point2D | null>(null);
  const [dragSession, setDragSession] = useState<DragSession | null>(null);

  // Live keyboard modifier tracking + clickable fallback toggles for touch/mouse testing
  const [keysPressed, setKeysPressed] = useState<Record<ModifierGuideKey, boolean>>({
    shift: false,
    alt: false,
    ctrl: false,
  });
  const [lockedModifiers, setLockedModifiers] = useState<Record<ModifierGuideKey, boolean>>({
    shift: false,
    alt: false,
    ctrl: false,
  });

  // Track best verified accuracy across all 20 objects in this level
  const [completedAccuracies, setCompletedAccuracies] = useState<Record<string, number>>({});
  // Auto-playing pre-start Pen Tool guide demo (runs isolated at 60fps in PenDemoOverlay)
  const [demoPlaying, setDemoPlaying] = useState(true);
  const [demoRunKey, setDemoRunKey] = useState(0);
  const [demoModifierHint, setDemoModifierHint] = useState<ModifierGuideKey | null>(null);
  const [demoBadgeHint, setDemoBadgeHint] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const el = canvasContainerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        setIsFullscreen((prev) => !prev);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  // Reset progress cleanly if difficulty level switches
  useEffect(() => {
    setStageIdx(0);
    setDrawnNodes([]);
    setClosedByUser(false);
    setPathCommitted(false);
    setCompletedAccuracies({});
    setDragSession(null);
    setDemoPlaying(true);
    setDemoRunKey((k) => k + 1);
    setMode(difficulty === "advanced" ? "photo" : "vector");
    setPhotoBest({});
    setPhotoIdx(0);
  }, [difficulty]);

  // Shift and Alt both break handles (Convert Point); there is no angle snap
  const shiftHeld = keysPressed.shift || lockedModifiers.shift;
  const activeShift = false;
  const activeAlt = keysPressed.alt || lockedModifiers.alt || shiftHeld;
  const activeCtrl = keysPressed.ctrl || lockedModifiers.ctrl;

  const currentStage: BezierStageSpec = stages[stageIdx] ?? stages[0];

  const handleDemoComplete = useCallback(() => {
    setDemoPlaying(false);
    setDemoModifierHint(null);
    setDemoBadgeHint(null);
  }, []);

  const handleDemoModifierChange = useCallback(
    (mod: ModifierGuideKey | null, badgeText: string | null) => {
      setDemoModifierHint(mod);
      setDemoBadgeHint(badgeText);
    },
    [],
  );

  const handleResetObject = useCallback(() => {
    setDrawnNodes([]);
    setClosedByUser(false);
    setPathCommitted(false);
    setDragSession(null);
    setDemoPlaying(true);
    setDemoRunKey((k) => k + 1);
  }, []);

  const handleReplayDemo = handleResetObject;

  const handleUndoNode = useCallback(() => {
    setPathCommitted(false);
    if (closedByUser) {
      setClosedByUser(false);
      return;
    }
    setDrawnNodes((prev) => prev.slice(0, -1));
  }, [closedByUser]);

  // Global keyboard listeners for Shift / Alt / Ctrl + P (Pen), Enter/Esc (commit), Ctrl-Z undo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // The photo cut-out handles its own Photoshop shortcuts
      if (modeRef.current === "photo") return;
      if (e.key === "Shift") setKeysPressed((p) => (p.shift ? p : { ...p, shift: true }));
      if (e.key === "Alt") {
        e.preventDefault();
        setKeysPressed((p) => (p.alt ? p : { ...p, alt: true }));
      }
      if (e.key === "Control" || e.key === "Meta") {
        setKeysPressed((p) => (p.ctrl ? p : { ...p, ctrl: true }));
      }
      if (e.key.toLowerCase() === "p" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setLockedModifiers({ shift: false, alt: false, ctrl: false });
      }
      if (e.key === "Enter" || e.key === "Escape") {
        setPathCommitted(true);
      }
      if (e.key === "Escape") {
        setIsFullscreen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndoNode();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") setKeysPressed((p) => (!p.shift ? p : { ...p, shift: false }));
      if (e.key === "Alt") setKeysPressed((p) => (!p.alt ? p : { ...p, alt: false }));
      if (e.key === "Control" || e.key === "Meta") {
        setKeysPressed((p) => (!p.ctrl ? p : { ...p, ctrl: false }));
      }
    };
    const onBlur = () => setKeysPressed({ shift: false, alt: false, ctrl: false });

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [handleUndoNode]);

  const toSvgCoords = useCallback((clientX: number, clientY: number): Point2D => {
    const svg = svgRef.current;
    if (!svg) return { x: VIEW_W / 2, y: VIEW_H / 2 };

    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const transformed = pt.matrixTransform(ctm.inverse());
      return { x: transformed.x, y: transformed.y };
    }

    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: VIEW_W / 2, y: VIEW_H / 2 };
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * VIEW_H,
    };
  }, []);

  const evalResult = useMemo(
    () => evaluateBezierDrawing(currentStage, drawnNodes, closedByUser),
    [currentStage, drawnNodes, closedByUser],
  );

  // Record completion automatically when accuracy crosses mastery threshold
  useEffect(() => {
    if (!evalResult.completed) return;
    setCompletedAccuracies((prev) => {
      const existing = prev[currentStage.id] ?? 0;
      if (evalResult.accuracy <= existing) return prev;
      return { ...prev, [currentStage.id]: evalResult.accuracy };
    });
  }, [evalResult.completed, evalResult.accuracy, currentStage.id]);

  // Identify next recommended target anchor index
  const nextTargetIdx = Math.min(drawnNodes.length, currentStage.nodes.length - 1);

  const targetPathD = useMemo(
    () => buildTargetSvgPath(currentStage.nodes, currentStage.closed),
    [currentStage],
  );
  const userPathD = useMemo(
    () => buildDrawnSvgPath(drawnNodes, currentStage.closed && closedByUser),
    [drawnNodes, currentStage.closed, closedByUser],
  );

  // Rubber-band preview & hover contextual Photoshop state
  const showRubberBand =
    !closedByUser &&
    !pathCommitted &&
    !evalResult.completed &&
    drawnNodes.length > 0 &&
    cursorPt !== null &&
    !activeCtrl;

  const snappedHoverPt = useMemo(() => {
    if (!cursorPt) return null;
    if (activeShift && drawnNodes.length > 0 && !activeCtrl) {
      return snapAngle45(drawnNodes[drawnNodes.length - 1], cursorPt);
    }
    return cursorPt;
  }, [cursorPt, activeShift, activeCtrl, drawnNodes]);

  const hoveringCloseOrigin = useMemo(() => {
    if (!currentStage.closed || closedByUser || drawnNodes.length < 2 || !cursorPt || activeCtrl) {
      return false;
    }
    const origin = drawnNodes[0];
    return Math.hypot(cursorPt.x - origin.x, cursorPt.y - origin.y) <= 16;
  }, [currentStage.closed, closedByUser, drawnNodes, cursorPt, activeCtrl]);

  const snapAngleLabel = useMemo(() => {
    if (!activeShift || drawnNodes.length === 0 || !snappedHoverPt) return null;
    const last = drawnNodes[drawnNodes.length - 1];
    const deg = Math.round(
      ((Math.atan2(snappedHoverPt.y - last.y, snappedHoverPt.x - last.x) * 180) / Math.PI + 360) %
        360,
    );
    return `${deg}°`;
  }, [activeShift, drawnNodes, snappedHoverPt]);

  const previewPathD = useMemo(() => {
    if (!showRubberBand || !snappedHoverPt) return "";
    const last = drawnNodes[drawnNodes.length - 1];
    const c1 = last.outHandle ?? { x: last.x, y: last.y };
    return `M ${last.x.toFixed(1)} ${last.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${snappedHoverPt.x.toFixed(1)} ${snappedHoverPt.y.toFixed(1)}, ${snappedHoverPt.x.toFixed(1)} ${snappedHoverPt.y.toFixed(1)}`;
  }, [showRubberBand, snappedHoverPt, drawnNodes]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    // Stop auto-demo immediately so student can start drawing seamlessly
    if (demoPlaying) {
      setDemoPlaying(false);
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toSvgCoords(e.clientX, e.clientY);
    setCursorPt(pt);

    const effectiveCtrl = e.ctrlKey || e.metaKey || activeCtrl;

    // 1. Ctrl Edit Mode: grab existing handles or anchor points
    if (effectiveCtrl) {
      for (let i = drawnNodes.length - 1; i >= 0; i--) {
        const n = drawnNodes[i];
        if (n.outHandle && Math.hypot(pt.x - n.outHandle.x, pt.y - n.outHandle.y) <= 13) {
          setDragSession({ kind: "move-out", nodeIndex: i });
          return;
        }
        if (n.inHandle && Math.hypot(pt.x - n.inHandle.x, pt.y - n.inHandle.y) <= 13) {
          setDragSession({ kind: "move-in", nodeIndex: i });
          return;
        }
        if (Math.hypot(pt.x - n.x, pt.y - n.y) <= 15) {
          setDragSession({ kind: "move-anchor", nodeIndex: i });
          return;
        }
      }
      return;
    }

    if (closedByUser || pathCommitted) return;

    // 2. Check if clicking origin node #0 to close a closed shape
    if (currentStage.closed && drawnNodes.length >= 2) {
      const origin = drawnNodes[0];
      if (Math.hypot(pt.x - origin.x, pt.y - origin.y) <= 15) {
        setClosedByUser(true);
        setDragSession({ kind: "close", nodeIndex: 0 });
        return;
      }
    }

    // 3. Subtle magnetic snap near target anchor
    let placedPt = pt;

    for (const targetAnchor of currentStage.nodes) {
      if (Math.hypot(placedPt.x - targetAnchor.x, placedPt.y - targetAnchor.y) <= 8) {
        placedPt = { x: targetAnchor.x, y: targetAnchor.y };
        break;
      }
    }

    const newNode: DrawnBezierNode = {
      x: placedPt.x,
      y: placedPt.y,
      inHandle: null,
      outHandle: null,
      broken: false,
    };

    const nextIdx = drawnNodes.length;
    setDrawnNodes((prev) => [...prev, newNode]);
    setDragSession({ kind: "new-handle", nodeIndex: nextIdx });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = toSvgCoords(e.clientX, e.clientY);
    setCursorPt(pt);
    if (!dragSession) return;

    const effectiveAlt = e.altKey || e.shiftKey || activeAlt;

    setDrawnNodes((prev) =>
      prev.map((node, idx) => {
        if (idx !== dragSession.nodeIndex) return node;

        if (dragSession.kind === "move-anchor") {
          const snapped = pt;
          const dx = snapped.x - node.x;
          const dy = snapped.y - node.y;
          return {
            ...node,
            x: snapped.x,
            y: snapped.y,
            inHandle: node.inHandle
              ? { x: node.inHandle.x + dx, y: node.inHandle.y + dy }
              : null,
            outHandle: node.outHandle
              ? { x: node.outHandle.x + dx, y: node.outHandle.y + dy }
              : null,
          };
        }

        if (dragSession.kind === "close") {
          // Only the closing curve changes: the first anchor and its out-handle stay put
          if (Math.hypot(pt.x - node.x, pt.y - node.y) < 3) return node;
          return {
            ...node,
            inHandle: { x: 2 * node.x - pt.x, y: 2 * node.y - pt.y },
            broken: node.outHandle ? true : node.broken,
          };
        }
        if (dragSession.kind === "move-in") {
          const handlePt = pt;
          if (effectiveAlt || node.broken) {
            return { ...node, inHandle: handlePt, broken: true };
          }
          return {
            ...node,
            inHandle: handlePt,
            outHandle: { x: 2 * node.x - handlePt.x, y: 2 * node.y - handlePt.y },
          };
        }

        // "new-handle" or "move-out"
        const dist = Math.hypot(pt.x - node.x, pt.y - node.y);
        if (dragSession.kind === "new-handle" && dist < 6) {
          return node;
        }
        const handlePt = pt;
        if (effectiveAlt) {
          return {
            ...node,
            outHandle: handlePt,
            broken: true,
          };
        }
        return {
          ...node,
          outHandle: handlePt,
          inHandle: node.broken
            ? node.inHandle
            : { x: 2 * node.x - handlePt.x, y: 2 * node.y - handlePt.y },
        };
      }),
    );
  };

  const handlePointerUp = () => {
    setDragSession(null);
  };

  const goToStage = (newIdx: number) => {
    const clamped = Math.max(0, Math.min(stages.length - 1, newIdx));
    setStageIdx(clamped);
    setDrawnNodes([]);
    setClosedByUser(false);
    setPathCommitted(false);
    setDragSession(null);
    setDemoPlaying(true);
    setDemoRunKey((k) => k + 1);
  };

  const completedCount = Object.keys(completedAccuracies).length;
  const avgAccuracy =
    completedCount > 0
      ? Math.round(
          Object.values(completedAccuracies).reduce((a, b) => a + b, 0) / completedCount,
        )
      : evalResult.accuracy;

  const handleFinishSession = () => {
    const effectiveCompleted = Math.max(
      completedCount,
      evalResult.completed ? 1 : 0,
    );
    const effectiveAcc = Math.max(avgAccuracy, evalResult.accuracy);
    void onSubmitAttempt({
      difficulty,
      completedCount: effectiveCompleted,
      totalObjects: stages.length,
      averageAccuracy: effectiveAcc,
      currentStageId: currentStage.id,
      nodesUsed: drawnNodes.length,
    });
  };

  const ringCircumference = 2 * Math.PI * 20;
  const accuracyOffset = ringCircumference * (1 - Math.min(100, evalResult.accuracy) / 100);
  const nodesRatio = Math.min(1, drawnNodes.length / Math.max(1, currentStage.parNodes));
  const nodesOffset = ringCircumference * (1 - nodesRatio);
  const clearedRatio = Math.min(1, completedCount / Math.max(1, stages.length));
  const clearedOffset = ringCircumference * (1 - clearedRatio);

  const modeSwitch =
    difficulty === "advanced" ? (
      <div className="flex rounded-full bg-[#F5F5F5] p-0.5 text-[11px] font-bold dark:bg-zinc-900">
        {(["photo", "vector"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-full px-3 py-1 transition ${
              mode === m
                ? "bg-[#111113] text-[#E7FA8C] dark:bg-white dark:text-[#111113]"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-300"
            }`}
          >
            {m === "photo" ? "Photo Cut-Out" : "Vector Shapes"}
          </button>
        ))}
      </div>
    ) : null;

  const activeScene = PHOTO_CUTOUT_SCENES[photoIdx] ?? PHOTO_CUTOUT_SCENES[0];
  const photoResults = Object.values(photoBest);
  const photoAvg =
    photoResults.length > 0
      ? Math.round(photoResults.reduce((sum, r) => sum + r.marks, 0) / photoResults.length)
      : 0;

  const handlePhotoResult = (r: PhotoCutoutResult) => {
    const slug = activeScene.slug;
    setPhotoBest((prev) => (prev[slug] && prev[slug].marks >= r.marks ? prev : { ...prev, [slug]: r }));
  };

  const handleSubmitPhoto = () => {
    if (photoResults.length === 0) return;
    void onSubmitAttempt({
      difficulty,
      mode: "photo-cutout",
      photoMarks: photoAvg,
      photosCut: photoResults.length,
      photoBest: Object.fromEntries(Object.entries(photoBest).map(([k, v]) => [k, v.marks])),
      nodesUsed: photoResults.reduce((sum, r) => sum + r.anchors, 0),
    });
  };

  if (mode === "photo") {
    return (
      <div className="space-y-2">
        <PenPhotoCutout key={activeScene.slug} scene={activeScene} onResult={handlePhotoResult} />
        <div className="flex flex-wrap items-center gap-2 rounded-[18px] border border-zinc-200/80 bg-white px-3 py-2 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.04)] dark:border-zinc-800 dark:bg-[#161618]">
          {modeSwitch}
          {/* Photo picker, ordered easy → hard */}
          <div className="flex flex-1 flex-wrap items-center gap-1.5">
            {PHOTO_CUTOUT_SCENES.map((sc, idx) => {
              const best = photoBest[sc.slug];
              const active = idx === photoIdx;
              return (
                <button
                  key={sc.slug}
                  type="button"
                  onClick={() => setPhotoIdx(idx)}
                  title={`${sc.title} · ${sc.level} — ${sc.tip}`}
                  className={`flex items-center gap-1.5 rounded-xl border p-0.5 pr-2 text-left transition ${
                    active
                      ? "border-[#F3834E] bg-[#111113] text-white dark:bg-white dark:text-[#111113]"
                      : "border-zinc-200 bg-[#F5F5F5] text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sc.image.src} alt="" className="h-8 w-8 rounded-lg bg-white object-cover" />
                  <span className="leading-tight">
                    <span className="block text-[10px] font-bold">
                      {idx + 1}. {sc.title}
                    </span>
                    <span
                      className={`block text-[9px] font-semibold ${
                        sc.level === "Easy"
                          ? "text-lime-600"
                          : sc.level === "Medium"
                            ? "text-amber-500"
                            : "text-[#F3834E]"
                      }`}
                    >
                      {sc.level}
                      {best ? ` · ${best.marks}/100` : ""}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {photoResults.length > 0 && (
            <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
              Avg{" "}
              <span className={photoAvg >= PHOTO_CUTOUT_PASS_MARKS ? "text-lime-700 dark:text-[#E7FA8C]" : "text-[#F3834E]"}>
                {photoAvg}/100
              </span>{" "}
              · {photoResults.length}/{PHOTO_CUTOUT_SCENES.length} cut
            </span>
          )}
          <button
            type="button"
            onClick={handleSubmitPhoto}
            disabled={submitting || photoResults.length === 0}
            className="inline-flex items-center gap-1 rounded-full bg-[#111113] px-3 py-1 text-[11px] font-bold text-[#E7FA8C] transition hover:bg-black disabled:opacity-40 dark:bg-[#E7FA8C] dark:text-[#111113]"
          >
            {submitting ? "Grading..." : "Submit Score & Earn XP"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Full-Width Obsidian Studio Canvas with Full-Bleed Subtle Grid */}
      <div
        ref={canvasContainerRef}
        className={`overflow-hidden bg-[#111113] ${
          isFullscreen
            ? "fixed inset-0 z-50 h-screen w-screen rounded-none border-0"
            : "relative rounded-[28px] border-4 border-white shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:border-zinc-800"
        }`}
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "38px 38px",
        }}
      >
        {/* Top-Right Fullscreen Mode Toggle */}
        <button
          type="button"
          onClick={handleToggleFullscreen}
          title={isFullscreen ? "Exit Fullscreen (Esc)" : "Enter Fullscreen Mode"}
          aria-label={isFullscreen ? "Exit Fullscreen Mode" : "Enter Fullscreen Mode"}
          className={`absolute z-20 flex items-center justify-center rounded-full border border-white/15 bg-[#18181B]/90 text-zinc-200 backdrop-blur transition hover:bg-white/15 hover:text-[#E7FA8C] ${
            isFullscreen ? "right-8 top-8 h-10 w-10" : "right-6 top-6 h-8 w-8"
          }`}
        >
          {isFullscreen ? (
            <Minimize2 className={isFullscreen ? "h-4 w-4" : "h-3.5 w-3.5"} />
          ) : (
            <Maximize2 className={isFullscreen ? "h-4 w-4" : "h-3.5 w-3.5"} />
          )}
        </button>
        {/* In-Canvas Right Vertical Circle Badges (positioned further inside & scales in fullscreen) */}
        <div
          className={`pointer-events-none absolute top-1/2 z-10 flex -translate-y-1/2 flex-col ${
            isFullscreen ? "right-10 gap-4 scale-110" : "right-8 gap-3"
          }`}
        >
          {/* Circle 1: Accuracy */}
          <div className="relative flex h-[66px] w-[66px] items-center justify-center rounded-full bg-[#18181B]/95 shadow-lg ring-1 ring-white/10 backdrop-blur">
            <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90">
              <circle
                cx={24}
                cy={24}
                r={20}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth={3}
              />
              <circle
                cx={24}
                cy={24}
                r={20}
                fill="none"
                stroke={evalResult.accuracy >= 70 ? "#E7FA8C" : "#F3834E"}
                strokeWidth={3}
                strokeOpacity={evalResult.accuracy > 0 ? 1 : 0}
                strokeLinecap={evalResult.accuracy > 0 ? "round" : "butt"}
                strokeDasharray={ringCircumference}
                strokeDashoffset={accuracyOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </svg>
            <div className="relative text-center leading-none">
              <div className="text-[8px] font-bold uppercase tracking-wider text-zinc-400">
                ACC
              </div>
              <div
                className={`mt-0.5 font-mono text-xs font-extrabold ${
                  evalResult.accuracy >= 70 ? "text-[#E7FA8C]" : "text-[#F3834E]"
                }`}
              >
                {evalResult.accuracy}%
              </div>
            </div>
          </div>

          {/* Circle 2: Nodes / Par */}
          <div className="relative flex h-[66px] w-[66px] items-center justify-center rounded-full bg-[#18181B]/95 shadow-lg ring-1 ring-white/10 backdrop-blur">
            <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90">
              <circle
                cx={24}
                cy={24}
                r={20}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth={3}
              />
              <circle
                cx={24}
                cy={24}
                r={20}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={3}
                strokeOpacity={nodesRatio > 0 ? 1 : 0}
                strokeLinecap={nodesRatio > 0 ? "round" : "butt"}
                strokeDasharray={ringCircumference}
                strokeDashoffset={nodesOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </svg>
            <div className="relative text-center leading-none">
              <div className="text-[8px] font-bold uppercase tracking-wider text-zinc-400">
                NODE
              </div>
              <div className="mt-0.5 font-mono text-[11px] font-extrabold text-white">
                {drawnNodes.length}/{currentStage.parNodes}
              </div>
            </div>
          </div>

          {/* Circle 3: Cleared */}
          <div className="relative flex h-[66px] w-[66px] items-center justify-center rounded-full bg-[#E7FA8C] text-[#111113] shadow-lg">
            <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90">
              <circle
                cx={24}
                cy={24}
                r={20}
                fill="none"
                stroke="rgba(17,17,19,0.14)"
                strokeWidth={3}
              />
              <circle
                cx={24}
                cy={24}
                r={20}
                fill="none"
                stroke="#111113"
                strokeWidth={3}
                strokeOpacity={clearedRatio > 0 ? 1 : 0}
                strokeLinecap={clearedRatio > 0 ? "round" : "butt"}
                strokeDasharray={ringCircumference}
                strokeDashoffset={clearedOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </svg>
            <div className="relative text-center leading-none">
              <div className="text-[8px] font-extrabold uppercase tracking-wider text-[#111113]/75">
                CLEAR
              </div>
              <div className="mt-0.5 font-mono text-[11px] font-black text-[#111113]">
                {completedCount}/{stages.length}
              </div>
            </div>
          </div>
        </div>

        {/* Top-left live Photoshop-style tool & path status */}
        <div
          className={`pointer-events-none absolute z-10 flex items-center gap-2 rounded-full border border-white/15 bg-[#111113]/90 font-medium text-zinc-200 backdrop-blur ${
            isFullscreen ? "left-8 top-8 px-4 py-1.5 text-xs" : "left-6 top-6 px-3 py-1 text-[11px]"
          }`}
        >
          {demoPlaying && drawnNodes.length === 0 ? (
            <>
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#E7FA8C]" />
              <span>
                Auto-Guide Demo{demoBadgeHint ? ` · ${demoBadgeHint}` : ""} · Click canvas to draw
              </span>
            </>
          ) : activeCtrl ? (
            <>
              <MousePointer2 className="h-3.5 w-3.5 text-[#E7FA8C]" />
              <span>Direct Selection (Ctrl) · Drag any anchor or Bézier handle</span>
            </>
          ) : activeAlt ? (
            <>
              <PenTool className="h-3.5 w-3.5 text-[#F3834E]" />
              <span>Break Handle (Shift / Alt) · Drag to split symmetric cusp handles</span>
            </>
          ) : (
            <>
              <Crosshair className="h-3.5 w-3.5 text-[#E7FA8C]" />
              <span>
                {drawnNodes.length === 0
                  ? "Photoshop Pen Tool (P) · Click canvas to place start anchor"
                  : closedByUser
                    ? "Closed Path · Hold Ctrl to adjust anchors or continue"
                    : hoveringCloseOrigin
                      ? "Click origin anchor to close shape (o)"
                      : "Click next point · Drag for Bézier handles · Enter to finish"}
              </span>
            </>
          )}
        </div>

        {/* Left Floating Photoshop-Style Pen Tool Dock */}
        <div
          className={`absolute top-1/2 z-10 flex -translate-y-1/2 flex-col rounded-2xl border border-white/15 bg-[#18181B]/95 shadow-xl backdrop-blur ${
            isFullscreen ? "left-8 gap-2 p-2" : "left-6 gap-1.5 p-1.5"
          }`}
        >
          <button
            type="button"
            title="Pen Tool (P)"
            onClick={() => setLockedModifiers({ shift: false, alt: false, ctrl: false })}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
              !activeCtrl && !activeAlt
                ? "bg-[#E7FA8C] text-[#111113] shadow-sm"
                : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            <PenTool className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Direct Selection Tool (Ctrl) — Move anchors & handles"
            onClick={() =>
              setLockedModifiers((p) => ({ shift: p.shift, alt: false, ctrl: !p.ctrl }))
            }
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
              activeCtrl || demoModifierHint === "ctrl"
                ? "bg-[#E7FA8C] text-[#111113] shadow-sm"
                : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            <MousePointer2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Break handle (Alt)"
            onClick={() =>
              setLockedModifiers((p) => ({ shift: false, ctrl: false, alt: !p.alt }))
            }
            className={`flex h-8 w-8 items-center justify-center rounded-xl font-mono text-[10px] font-bold transition ${
              lockedModifiers.alt || keysPressed.alt || demoModifierHint === "alt"
                ? "bg-[#F3834E] text-white shadow-sm"
                : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            Alt
          </button>
          <button
            type="button"
            title="Break handle (Shift)"
            onClick={() =>
              setLockedModifiers((p) => ({ alt: false, ctrl: false, shift: !p.shift }))
            }
            className={`flex h-8 w-8 items-center justify-center rounded-xl font-mono text-[10px] font-bold transition ${
              shiftHeld || demoModifierHint === "shift"
                ? "bg-[#F3834E] text-white shadow-sm"
                : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            Shift
          </button>
        </div>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            setCursorPt(null);
            setDragSession(null);
          }}
          className={`w-full touch-none select-none overflow-visible ${
            isFullscreen ? "h-full" : "h-[clamp(360px,calc(100dvh-165px),800px)]"
          } ${cursorPt ? "cursor-none" : "cursor-crosshair"}`}
        >
          <defs>
            <filter id="coralGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#F3834E" floodOpacity="0.45" />
            </filter>
          </defs>

          {/* Ghost thick target track & thin center guide (Method of Action look) */}
          <path
            d={targetPathD}
            fill="none"
            stroke="rgba(255,255,255,0.11)"
            strokeWidth={14}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={targetPathD}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={1.2}
          />

          {/* Ghost target anchor squares & tangent handle templates */}
          {currentStage.nodes.map((node, i) => {
            const isNext = i === nextTargetIdx && !closedByUser;
            return (
              <g key={`${currentStage.id}-target-${i}`}>
                {node.inHandle && (
                  <>
                    <line
                      x1={node.x}
                      y1={node.y}
                      x2={node.inHandle.x}
                      y2={node.inHandle.y}
                      stroke={isNext ? "rgba(148,163,184,0.65)" : "rgba(148,163,184,0.35)"}
                      strokeWidth={1.1}
                    />
                    <circle
                      cx={node.inHandle.x}
                      cy={node.inHandle.y}
                      r={2.6}
                      fill={isNext ? "rgba(148,163,184,0.75)" : "rgba(148,163,184,0.4)"}
                    />
                  </>
                )}
                {node.outHandle && (
                  <>
                    <line
                      x1={node.x}
                      y1={node.y}
                      x2={node.outHandle.x}
                      y2={node.outHandle.y}
                      stroke={isNext ? "rgba(148,163,184,0.65)" : "rgba(148,163,184,0.35)"}
                      strokeWidth={1.1}
                    />
                    <circle
                      cx={node.outHandle.x}
                      cy={node.outHandle.y}
                      r={2.6}
                      fill={isNext ? "rgba(148,163,184,0.75)" : "rgba(148,163,184,0.4)"}
                    />
                  </>
                )}

                {isNext && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={11}
                    fill="rgba(255,255,255,0.08)"
                    stroke="rgba(231,250,140,0.65)"
                    strokeWidth={1.2}
                  />
                )}
                <rect
                  x={node.x - 3}
                  y={node.y - 3}
                  width={6}
                  height={6}
                  fill={isNext ? "rgba(231,250,140,0.75)" : "rgba(148,163,184,0.48)"}
                />
              </g>
            );
          })}

          {/* Isolated 60fps Animated Ghost Pen Tool Walkthrough */}
          {demoPlaying && drawnNodes.length === 0 && (
            <PenDemoOverlay
              key={`${currentStage.id}-${demoRunKey}`}
              stage={currentStage}
              runKey={demoRunKey}
              viewW={VIEW_W}
              onComplete={handleDemoComplete}
              onModifierChange={handleDemoModifierChange}
            />
          )}

          {/* Single High-Contrast Home-Palette Coral Path (#F3834E) */}
          {userPathD && (
            <path
              d={userPathD}
              fill={
                closedByUser && evalResult.completed
                  ? "rgba(231,250,140,0.1)"
                  : "none"
              }
              stroke="#F3834E"
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#coralGlow)"
            />
          )}

          {/* Signature Home-Palette Lime Rubber-Band Curve Preview (#E7FA8C) */}
          {previewPathD && (
            <path
              d={previewPathD}
              fill="none"
              stroke="#E7FA8C"
              strokeWidth={1.6}
            />
          )}

          {/* User anchor points & interactive handles (unified Coral #F3834E) */}
          {drawnNodes.map((node, i) => (
            <g key={`drawn-${i}`}>
              {node.inHandle && (
                <>
                  <line
                    x1={node.x}
                    y1={node.y}
                    x2={node.inHandle.x}
                    y2={node.inHandle.y}
                    stroke="#F3834E"
                    strokeWidth={1.4}
                  />
                  <circle
                    cx={node.inHandle.x}
                    cy={node.inHandle.y}
                    r={3.8}
                    fill="#F3834E"
                  />
                </>
              )}
              {node.outHandle && (
                <>
                  <line
                    x1={node.x}
                    y1={node.y}
                    x2={node.outHandle.x}
                    y2={node.outHandle.y}
                    stroke="#F3834E"
                    strokeWidth={1.4}
                  />
                  <circle
                    cx={node.outHandle.x}
                    cy={node.outHandle.y}
                    r={3.8}
                    fill="#F3834E"
                  />
                </>
              )}
              <rect
                x={node.x - 3.8}
                y={node.y - 3.8}
                width={7.6}
                height={7.6}
                rx={node.broken ? 0 : 1}
                fill="#F3834E"
                stroke="#FFFFFF"
                strokeWidth={0.9}
              />
            </g>
          ))}

          {/* Hover ring around origin anchor when ready to close shape */}
          {hoveringCloseOrigin && drawnNodes[0] && (
            <circle
              cx={drawnNodes[0].x}
              cy={drawnNodes[0].y}
              r={12}
              fill="rgba(231,250,140,0.16)"
              stroke="#E7FA8C"
              strokeWidth={1.8}
            />
          )}

          {/* Photoshop Shift Angle-Snap Smart Guide Line & Degree HUD */}
          {showRubberBand && activeShift && snappedHoverPt && drawnNodes.length > 0 && (
            <g pointerEvents="none">
              <line
                x1={drawnNodes[drawnNodes.length - 1].x}
                y1={drawnNodes[drawnNodes.length - 1].y}
                x2={snappedHoverPt.x}
                y2={snappedHoverPt.y}
                stroke="#F3834E"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              {snapAngleLabel && (
                <g
                  transform={`translate(${Math.min(snappedHoverPt.x + 15, VIEW_W - 42)}, ${Math.min(snappedHoverPt.y + 15, VIEW_H - 18)})`}
                >
                  <rect
                    width={28}
                    height={12}
                    rx={4}
                    fill="#111113"
                    stroke="#E7FA8C"
                    strokeWidth={0.9}
                  />
                  <text
                    x={14}
                    y={8.2}
                    textAnchor="middle"
                    fill="#E7FA8C"
                    fontSize={6.5}
                    fontWeight={700}
                  >
                    {snapAngleLabel}
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Real-Time Photoshop Pen Tool / Direct Selection / Convert Point Cursor */}
          {cursorPt && (
            <g
              transform={`translate(${
                (dragSession ? cursorPt : snappedHoverPt ?? cursorPt).x
              }, ${(dragSession ? cursorPt : snappedHoverPt ?? cursorPt).y})`}
              pointerEvents="none"
            >
              {/* Photoshop Direct Selection White Pointer (Ctrl) */}
              {activeCtrl ? (
                <g>
                  <path
                    d="M 0 0 L 1 16 L 5 12 L 9 19 L 11.5 18 L 7.5 11 L 13 11 Z"
                    fill="#FFFFFF"
                    stroke="#111113"
                    strokeWidth={1.3}
                    strokeLinejoin="round"
                  />
                  <circle cx={14} cy={14} r={3.5} fill="#E7FA8C" stroke="#111113" strokeWidth={1} />
                </g>
              ) : activeAlt ? (
                /* Photoshop Convert Point Tool Caret (Alt / Option) */
                <g>
                  <path
                    d="M 0 0 L 4 15 L 7 8 L 14 5 Z"
                    fill="#F3834E"
                    stroke="#FFFFFF"
                    strokeWidth={1.3}
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 10 11 L 13 17 L 17 13"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ) : (
                /* Photoshop Classic Fountain Pen Nib Cursor (hotspot at 0,0!) */
                <g>
                  <circle cx={0} cy={0} r={1.8} fill="#E7FA8C" />
                  <path
                    d="M 0.5 0.5 L 5.5 14 L 11 16 L 16 11 L 14 5.5 Z"
                    fill="#FFFFFF"
                    stroke="#111113"
                    strokeWidth={1.4}
                    strokeLinejoin="round"
                  />
                  <line
                    x1={1.2}
                    y1={1.2}
                    x2={9.2}
                    y2={9.2}
                    stroke="#111113"
                    strokeWidth={1.2}
                  />
                  <circle cx={9.5} cy={9.5} r={1.5} fill="#111113" />
                  <path
                    d="M 11 16 L 16 11 L 20 15 L 15 20 Z"
                    fill="#18181B"
                    stroke="#FFFFFF"
                    strokeWidth={1.1}
                    strokeLinejoin="round"
                  />

                  {hoveringCloseOrigin ? (
                    <circle
                      cx={20}
                      cy={6}
                      r={3.8}
                      fill="#111113"
                      stroke="#E7FA8C"
                      strokeWidth={1.6}
                    />
                  ) : drawnNodes.length === 0 ? (
                    <text
                      x={19}
                      y={10}
                      fill="#E7FA8C"
                      fontSize={14}
                      fontWeight={800}
                    >
                      *
                    </text>
                  ) : dragSession ? (
                    <rect
                      x={18}
                      y={3}
                      width={5}
                      height={5}
                      fill="#F3834E"
                      stroke="#FFFFFF"
                      strokeWidth={0.9}
                    />
                  ) : null}
                </g>
              )}
            </g>
          )}
        </svg>

        {/* Bottom-Center Minimal Text Actions inside Play Screen */}
        <div
          className={`absolute left-1/2 z-10 flex -translate-x-1/2 items-center gap-4 whitespace-nowrap ${
            isFullscreen ? "bottom-8 text-sm" : "bottom-6 text-xs"
          }`}
        >
          <button
            type="button"
            onClick={handleUndoNode}
            disabled={drawnNodes.length === 0}
            className="font-medium text-zinc-400 transition hover:text-white disabled:opacity-30"
          >
            Undo Node
          </button>
          <span className="text-zinc-700" aria-hidden>
            ·
          </span>
          <button
            type="button"
            onClick={handleResetObject}
            disabled={drawnNodes.length === 0}
            className="font-medium text-zinc-400 transition hover:text-white disabled:opacity-30"
          >
            Clear Object
          </button>
          <span className="text-zinc-700" aria-hidden>
            ·
          </span>
          <button
            type="button"
            onClick={handleReplayDemo}
            className="font-semibold text-[#F3834E] transition hover:text-[#FCE4D4]"
          >
            Replay Guide
          </button>
        </div>

        {/* Floating Celebratory Pill in bottom-right corner */}
        {evalResult.completed && (
          <div
            className={`absolute z-10 flex items-center gap-2.5 rounded-full border border-[#E7FA8C]/40 bg-[#111113]/95 text-white shadow-xl backdrop-blur ${
              isFullscreen ? "bottom-8 right-8 px-4 py-2" : "bottom-6 right-6 px-3.5 py-1.5"
            }`}
          >
            <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-[#E7FA8C]" />
              <span>
                Object {String(currentStage.index).padStart(2, "0")} cleared (
                <strong className="text-[#E7FA8C]">{evalResult.accuracy}%</strong>)
              </span>
            </div>
            {stageIdx < stages.length - 1 ? (
              <button
                type="button"
                onClick={() => goToStage(stageIdx + 1)}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#E7FA8C] px-3 py-1 text-[11px] font-bold text-[#111113] transition hover:brightness-95"
              >
                Next ({stageIdx + 2}/20)
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinishSession}
                disabled={submitting}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#E7FA8C] px-3 py-1 text-[11px] font-bold text-[#111113]"
              >
                {submitting ? "Submitting..." : "Submit All 20!"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Compact Single-Row Stage Navigator & Submit Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-[18px] border border-zinc-200/80 bg-white px-3 py-2 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.04)] dark:border-zinc-800 dark:bg-[#161618]">
        {modeSwitch}
        <button
          type="button"
          onClick={() => goToStage(stageIdx - 1)}
          disabled={stageIdx === 0}
          className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-[#F5F5F5] px-2.5 py-1 text-[11px] font-semibold text-zinc-700 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <ChevronLeft className="h-3 w-3" />
          Prev
        </button>

        {/* 20-Object Selector Pills */}
        <div className="grid flex-1 grid-cols-10 gap-1 lg:grid-cols-[repeat(20,minmax(0,1fr))]">
          {stages.map((st, idx) => {
            const doneScore = completedAccuracies[st.id];
            const isCurrent = idx === stageIdx;
            return (
              <button
                key={st.id}
                type="button"
                title={
                  st.cutoutScene
                    ? `${st.index}. ${st.title} (${st.cutoutScene.categoryLabel})`
                    : `${difficulty} · ${st.index}. ${st.title}`
                }
                onClick={() => goToStage(idx)}
                className={`flex h-6 items-center justify-center rounded-md text-[10px] font-bold transition ${
                  isCurrent
                    ? "bg-[#111113] text-[#E7FA8C] ring-2 ring-[#F3834E] dark:bg-white dark:text-[#111113]"
                    : doneScore !== undefined
                      ? "bg-[#E7FA8C] text-[#111113]"
                      : st.cutoutScene?.mode === "person"
                        ? "bg-[#FCE4D4]/75 text-[#9A4216] hover:bg-[#FCE4D4] dark:bg-[#F3834E]/15 dark:text-[#F3834E]"
                        : "bg-[#F5F5F5] text-zinc-600 hover:bg-zinc-200/70 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                }`}
              >
                {doneScore !== undefined && !isCurrent ? "✓" : String(st.index).padStart(2, "0")}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => goToStage(stageIdx + 1)}
          disabled={stageIdx >= stages.length - 1}
          className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-[#F5F5F5] px-2.5 py-1 text-[11px] font-semibold text-zinc-700 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          Next
          <ChevronRight className="h-3 w-3" />
        </button>

        <button
          type="button"
          onClick={handleFinishSession}
          disabled={submitting || (completedCount === 0 && drawnNodes.length < 2)}
          className="inline-flex items-center gap-1 rounded-full bg-[#111113] px-3 py-1 text-[11px] font-bold text-[#E7FA8C] transition hover:bg-black disabled:opacity-40 dark:bg-[#E7FA8C] dark:text-[#111113]"
        >
          {submitting ? "Grading..." : "Submit Score & Earn XP"}
        </button>
      </div>
    </div>
  );
}
