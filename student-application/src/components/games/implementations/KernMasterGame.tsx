"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  RotateCcw,
} from "lucide-react";
import {
  KERN_LEVELS,
  evaluateKernStage,
  getKernTypographyMeta,
  type KernStageSpec,
} from "@/lib/game-engine/kern-levels";
import type { GameComponentProps } from "@/lib/game-engine/types";

interface DragLetterState {
  letterIndex: number;
  startClientX: number;
  startOffset: number;
}

export function KernMasterGame({
  difficulty,
  onSubmitAttempt,
  submitting,
}: GameComponentProps) {
  const stages = useMemo(() => KERN_LEVELS[difficulty] ?? KERN_LEVELS.beginner, [difficulty]);

  const [stageIdx, setStageIdx] = useState(0);
  const [highestUnlockedIdx, setHighestUnlockedIdx] = useState(0);
  const [offsetsByStage, setOffsetsByStage] = useState<Record<string, number[]>>(() =>
    Object.fromEntries(stages.map((s) => [s.id, [...s.initialOffsets]]))
  );
  const [selectedLetterIdx, setSelectedLetterIdx] = useState(1);
  const [checkedStages, setCheckedStages] = useState<Record<string, boolean>>({});
  const [completedAccuracies, setCompletedAccuracies] = useState<Record<string, number>>({});
  const [dragState, setDragState] = useState<DragLetterState | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);

  // Reset cleanly whenever difficulty changes
  useEffect(() => {
    setStageIdx(0);
    setHighestUnlockedIdx(0);
    setOffsetsByStage(Object.fromEntries(stages.map((s) => [s.id, [...s.initialOffsets]])));
    setSelectedLetterIdx(1);
    setCheckedStages({});
    setCompletedAccuracies({});
    setDragState(null);
  }, [difficulty, stages]);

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

  const currentStage: KernStageSpec = stages[stageIdx] ?? stages[0];
  const typographyMeta = useMemo(() => getKernTypographyMeta(currentStage), [currentStage]);
  const visualScale = isFullscreen ? 1.45 : 1.15;
  const letters = useMemo(() => currentStage.word.split(""), [currentStage.word]);
  const currentOffsets = useMemo(
    () => offsetsByStage[currentStage.id] ?? currentStage.initialOffsets,
    [offsetsByStage, currentStage]
  );

  // Ensure selected index stays inside inner movable glyphs [1 .. length - 2]
  const safeSelectedIdx = Math.max(1, Math.min(letters.length - 2, selectedLetterIdx));
  const isChecked = Boolean(checkedStages[currentStage.id]);
  const evalResult = useMemo(
    () => evaluateKernStage(currentStage, currentOffsets),
    [currentStage, currentOffsets]
  );
  const isCleared =
    completedAccuracies[currentStage.id] !== undefined || (isChecked && evalResult.passed);

  const setLetterOffset = useCallback(
    (letterIndex: number, nextOffset: number) => {
      if (checkedStages[currentStage.id]) return;
      if (letterIndex <= 0 || letterIndex >= currentStage.word.length - 1) return;
      const clamped = Math.max(-40, Math.min(40, Math.round(nextOffset)));
      setOffsetsByStage((prev) => {
        const cur = [...(prev[currentStage.id] ?? currentStage.initialOffsets)];
        cur[letterIndex] = clamped;
        return { ...prev, [currentStage.id]: cur };
      });
    },
    [checkedStages, currentStage]
  );

  const nudgeSelected = useCallback(
    (delta: number) => {
      if (checkedStages[currentStage.id]) return;
      const cur = currentOffsets[safeSelectedIdx] ?? 0;
      setLetterOffset(safeSelectedIdx, cur + delta);
    },
    [checkedStages, currentStage.id, currentOffsets, safeSelectedIdx, setLetterOffset]
  );

  const handleResetWord = useCallback(() => {
    setOffsetsByStage((prev) => ({
      ...prev,
      [currentStage.id]: [...currentStage.initialOffsets],
    }));
    setCheckedStages((prev) => ({ ...prev, [currentStage.id]: false }));
    setDragState(null);
  }, [currentStage]);

  const goToStage = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(stages.length - 1, targetIdx));
      if (clamped > highestUnlockedIdx) return;
      setStageIdx(clamped);
      setSelectedLetterIdx(1);
      setDragState(null);
    },
    [highestUnlockedIdx, stages.length]
  );

  const handleVerifyCurrent = useCallback(() => {
    setDragState(null);
    setCheckedStages((prev) => ({ ...prev, [currentStage.id]: true }));
    if (evalResult.passed) {
      setCompletedAccuracies((prev) => ({
        ...prev,
        [currentStage.id]: Math.max(prev[currentStage.id] ?? 0, evalResult.accuracy),
      }));
      setHighestUnlockedIdx((prev) =>
        Math.max(prev, Math.min(stages.length - 1, stageIdx + 1))
      );
    }
  }, [currentStage.id, evalResult.passed, evalResult.accuracy, stageIdx, stages.length]);

  const completedCount = Object.keys(completedAccuracies).length;

  const handleFinishSession = useCallback(() => {
    const avgAcc =
      completedCount > 0
        ? Math.round(
            Object.values(completedAccuracies).reduce((a, b) => a + b, 0) / completedCount
          )
        : evalResult.accuracy;
    void onSubmitAttempt({
      difficulty,
      completedCount,
      totalWords: stages.length,
      averageAccuracy: avgAcc,
      offsets: offsetsByStage,
    });
  }, [
    completedCount,
    completedAccuracies,
    evalResult.accuracy,
    onSubmitAttempt,
    difficulty,
    stages.length,
    offsetsByStage,
  ]);

  // Keyboard shortcuts: Left / Right arrows, Shift for +-4px, Tab cycles inner letters, Enter checks or advances
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const step = e.shiftKey ? 4 : 1;
      if (e.key === "ArrowLeft") {
        if (isChecked) return;
        e.preventDefault();
        nudgeSelected(-step);
      } else if (e.key === "ArrowRight") {
        if (isChecked) return;
        e.preventDefault();
        nudgeSelected(step);
      } else if (e.key === "Tab") {
        if (isChecked) return;
        e.preventDefault();
        const innerCount = letters.length - 2;
        if (innerCount > 0) {
          const offsetIdx = safeSelectedIdx - 1;
          const nextOffset = e.shiftKey
            ? (offsetIdx - 1 + innerCount) % innerCount
            : (offsetIdx + 1) % innerCount;
          setSelectedLetterIdx(nextOffset + 1);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (!isChecked) {
          handleVerifyCurrent();
        } else if (isCleared) {
          if (stageIdx < stages.length - 1) {
            goToStage(stageIdx + 1);
          } else {
            handleFinishSession();
          }
        } else {
          handleResetWord();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    isChecked,
    nudgeSelected,
    letters.length,
    safeSelectedIdx,
    isCleared,
    stageIdx,
    stages.length,
    goToStage,
    handleFinishSession,
    handleVerifyCurrent,
    handleResetWord,
  ]);

  // Direct letter pointer dragging handlers (disabled once Done is clicked until Reset Word)
  const handleLetterPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    letterIndex: number
  ) => {
    if (isChecked || letterIndex <= 0 || letterIndex >= letters.length - 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedLetterIdx(letterIndex);
    setDragState({
      letterIndex,
      startClientX: e.clientX,
      startOffset: currentOffsets[letterIndex] ?? 0,
    });
  };

  const handleLetterPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || isChecked) return;
    const dx = (e.clientX - dragState.startClientX) / visualScale;
    setLetterOffset(dragState.letterIndex, dragState.startOffset + dx);
  };

  const handleLetterPointerUp = () => {
    setDragState(null);
  };

  return (
    <div className="space-y-2">
      {/* Full-Width Obsidian Typography Studio Canvas (matches Pen Tool Master scale) */}
      <div
        ref={canvasContainerRef}
        className={`flex flex-col items-center justify-center overflow-hidden bg-[#111113] select-none ${
          isFullscreen
            ? "fixed inset-0 z-50 h-screen w-screen rounded-none border-0"
            : "relative h-[clamp(360px,calc(100dvh-165px),800px)] rounded-[28px] border-4 border-white shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:border-zinc-800"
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

        {/* Left Floating Tool Dock (scales proportionally in Fullscreen) */}
        <div
          className={`absolute top-1/2 z-10 flex -translate-y-1/2 flex-col rounded-2xl border border-white/15 bg-[#18181B]/95 shadow-xl backdrop-blur ${
            isFullscreen ? "left-8 gap-2 p-2" : "left-6 gap-1.5 p-1.5"
          }`}
        >
          <div
            title="Kern Drag Tool (Active)"
            className={`flex items-center justify-center rounded-xl bg-[#E7FA8C] text-[#111113] shadow-sm ${
              isFullscreen ? "h-10 w-10" : "h-8 w-8"
            }`}
          >
            <MoveHorizontal className={isFullscreen ? "h-5 w-5" : "h-4 w-4"} />
          </div>
          {([-4, -1, 1, 4] as const).map((delta) => (
            <button
              key={delta}
              type="button"
              disabled={isChecked}
              title={
                isChecked
                  ? "Click Reset Word to edit again"
                  : `Nudge ${delta > 0 ? "Right" : "Left"} ${Math.abs(delta)}px`
              }
              onClick={() => nudgeSelected(delta)}
              className={`flex items-center justify-center rounded-xl font-mono font-bold text-zinc-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30 ${
                isFullscreen ? "h-10 w-10 text-xs" : "h-8 w-8 text-[10px]"
              }`}
            >
              {delta > 0 ? `+${delta}` : delta}
            </button>
          ))}
          <button
            type="button"
            title="Reset Current Word"
            onClick={handleResetWord}
            className={`flex items-center justify-center rounded-xl transition hover:bg-white/10 ${
              isChecked && !isCleared ? "text-[#F3834E]" : "text-zinc-400 hover:text-white"
            } ${
              isFullscreen ? "h-10 w-10" : "h-8 w-8"
            }`}
          >
            <RotateCcw className={isFullscreen ? "h-4 w-4" : "h-3.5 w-3.5"} />
          </button>
        </div>

        {/* Center Typography Artboard Stage */}
        <div className="relative flex w-full max-w-6xl flex-col items-center px-20 sm:px-28">
          {/* Baseline & Cap-height Studio Guides + Interactive Wordmark */}
          <div className="relative flex w-full items-center justify-center py-4 sm:py-6">
            <div
              className={`relative inline-flex items-start justify-center ${
                letters.length >= 6
                  ? isFullscreen
                    ? "gap-4 sm:gap-7 lg:gap-9"
                    : "gap-3 sm:gap-5 lg:gap-6"
                  : isFullscreen
                    ? "gap-6 sm:gap-9 lg:gap-12"
                    : "gap-4 sm:gap-7 lg:gap-9"
              }`}
            >
              {/* Typographic Cap-Height & Baseline Rules aligned strictly to glyph row */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-0 border-t border-dashed border-white/[0.09] ${
                  isFullscreen ? "-inset-x-14" : "-inset-x-10"
                }`}
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute border-b border-white/[0.14] ${
                  isFullscreen ? "-inset-x-14" : "-inset-x-10"
                } ${
                  difficulty === "beginner"
                    ? isFullscreen
                      ? "bottom-10"
                      : "bottom-9"
                    : "bottom-0"
                }`}
              />

              {letters.map((ch, lIdx) => {
                const isLocked = lIdx === 0 || lIdx === letters.length - 1;
                const isSelected = safeSelectedIdx === lIdx;
                const userOffset = currentOffsets[lIdx] ?? 0;
                const targetOffset = currentStage.targetOffsets[lIdx] ?? 0;
                const isLongWord = letters.length >= 6;
                const glyphSizeClass = isFullscreen
                  ? isLongWord
                    ? "text-[88px] sm:text-[128px] lg:text-[164px]"
                    : "text-[108px] sm:text-[156px] lg:text-[204px]"
                  : isLongWord
                    ? "text-[72px] sm:text-[98px] lg:text-[124px]"
                    : "text-[88px] sm:text-[120px] lg:text-[152px]";

                return (
                  <div key={`${currentStage.id}-${lIdx}`} className="flex flex-col items-center">
                    {/* Glyph Box: ghost and active glyphs share identical dimensions & baseline */}
                    <div className="relative inline-flex items-center justify-center">
                      {isChecked && !isLocked && (
                        <span
                          aria-hidden="true"
                          style={{
                            transform: `translateX(${targetOffset * visualScale}px)`,
                            fontFamily: currentStage.fontFamily,
                          }}
                          className={`pointer-events-none absolute inset-0 inline-flex items-center justify-center px-1.5 font-display font-extrabold leading-none tracking-normal text-[#E7FA8C]/25 ${glyphSizeClass}`}
                        >
                          {ch}
                        </span>
                      )}

                      <button
                        type="button"
                        disabled={isLocked || isChecked}
                        onPointerDown={(e) => handleLetterPointerDown(e, lIdx)}
                        onPointerMove={handleLetterPointerMove}
                        onPointerUp={handleLetterPointerUp}
                        onPointerCancel={handleLetterPointerUp}
                        onClick={() => !isLocked && !isChecked && setSelectedLetterIdx(lIdx)}
                        style={{
                          transform: `translateX(${userOffset * visualScale}px)`,
                          fontFamily: currentStage.fontFamily,
                        }}
                        className={`relative px-1.5 font-display font-extrabold leading-none tracking-normal transition-colors touch-none ${glyphSizeClass} ${
                          isLocked
                            ? "cursor-default text-zinc-500/80"
                            : isChecked
                              ? isSelected
                                ? "cursor-default text-[#F3834E]"
                                : "cursor-default text-white"
                              : isSelected
                                ? "cursor-ew-resize text-[#F3834E] drop-shadow-[0_0_24px_rgba(243,131,78,0.28)]"
                                : "cursor-ew-resize text-white hover:text-[#FCE4D4]"
                        }`}
                      >
                        {ch}
                      </button>
                    </div>

                    {/* Active Glyph Offset Pill / Anchor Lock Guide Row — Beginner only */}
                    {difficulty === "beginner" && (
                      <div className={`flex items-center justify-center ${isFullscreen ? "mt-5 h-5" : "mt-4 h-5"}`}>
                        {isLocked ? (
                          <Lock className={isFullscreen ? "h-3.5 w-3.5 text-zinc-600" : "h-3 w-3 text-zinc-600"} aria-label="Anchor glyph locked" />
                        ) : isSelected ? (
                          <span
                            className={`rounded-full bg-[#E7FA8C] font-mono font-bold text-[#111113] ${
                              isFullscreen ? "px-2.5 py-0.5 text-xs" : "px-2 py-0.5 text-[10px]"
                            }`}
                          >
                            {userOffset > 0 ? `+${userOffset}` : userOffset}px
                          </span>
                        ) : (
                          <span className="h-1 w-4 rounded-full bg-white/15" />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Clean Borderless Score Readout Positioned Higher at Bottom-Center */}
        {isChecked && (
          <div
            className={`pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap font-display font-bold tracking-tight ${
              isFullscreen
                ? "bottom-20 text-2xl sm:bottom-24 sm:text-3xl"
                : "bottom-14 text-xl sm:bottom-16 sm:text-2xl"
            }`}
          >
            <span className="text-zinc-200">Score </span>
            <span className={isCleared ? "text-[#E7FA8C]" : "text-[#F3834E]"}>
              {evalResult.accuracy}/100
            </span>
          </div>
        )}

        {/* Bottom-Left Editorial Typeface & Font Family Metadata */}
        <div
          className={`pointer-events-none absolute z-10 grid grid-cols-[auto_auto] gap-x-5 gap-y-0.5 leading-snug ${
            isFullscreen ? "bottom-12 left-12 text-sm" : "bottom-9 left-9 text-xs"
          }`}
        >
          <span className="text-zinc-500">Typeface</span>
          <span
            style={{ fontFamily: currentStage.fontFamily }}
            className="font-bold text-zinc-200 underline decoration-zinc-600 underline-offset-4"
          >
            {typographyMeta.fontName}
          </span>
          <span className="text-zinc-500">Family</span>
          <span
            style={{ fontFamily: currentStage.fontFamily }}
            className="font-semibold text-zinc-300"
          >
            {typographyMeta.familyCategory}
          </span>
        </div>

        {/* Bottom-Center Minimal Text Actions inside Play Screen */}
        <div
          className={`absolute left-1/2 z-10 flex -translate-x-1/2 items-center gap-4 whitespace-nowrap ${
            isFullscreen ? "bottom-8 text-sm" : "bottom-6 text-xs"
          }`}
        >
            <button
              type="button"
              disabled={isChecked}
              onClick={() =>
                setSelectedLetterIdx((idx) =>
                  idx <= 1 ? letters.length - 2 : idx - 1
                )
              }
              className="font-medium text-zinc-400 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              Prev Letter
            </button>
            <span className="text-zinc-700" aria-hidden>
              ·
            </span>
            <button
              type="button"
              onClick={handleResetWord}
              className={`font-medium transition ${
                isChecked && !isCleared
                  ? "font-semibold text-[#F3834E] hover:text-[#FCE4D4]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Reset Word
            </button>
            <span className="text-zinc-700" aria-hidden>
              ·
            </span>
            <button
              type="button"
              disabled={isChecked}
              onClick={() =>
                setSelectedLetterIdx((idx) =>
                  idx >= letters.length - 2 ? 1 : idx + 1
                )
              }
              className="font-medium text-zinc-400 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              Next Letter
            </button>
          </div>

        {/* Bottom-Right Done / Try Again / Next Stage Pill */}
        <div
          className={`absolute z-10 flex items-center gap-2 ${
            isFullscreen ? "bottom-12 right-12" : "bottom-9 right-9"
          }`}
        >
          {!isChecked ? (
            <button
              type="button"
              onClick={handleVerifyCurrent}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#E7FA8C] font-bold text-[#111113] shadow-xl transition hover:brightness-95 ${
                isFullscreen ? "px-7 py-3 text-base" : "px-6 py-2.5 text-sm"
              }`}
            >
              <Check className={isFullscreen ? "h-5 w-5" : "h-4 w-4"} />
              Done
            </button>
          ) : !isCleared ? (
            <button
              type="button"
              onClick={handleResetWord}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#F3834E]/60 bg-[#18181B]/95 font-bold text-[#F3834E] shadow-xl transition hover:bg-[#F3834E] hover:text-white ${
                isFullscreen ? "px-7 py-3 text-base" : "px-6 py-2.5 text-sm"
              }`}
            >
              <RotateCcw className={isFullscreen ? "h-5 w-5" : "h-4 w-4"} />
              Try Again
            </button>
          ) : stageIdx < stages.length - 1 ? (
            <button
              type="button"
              onClick={() => goToStage(stageIdx + 1)}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#E7FA8C] font-bold text-[#111113] shadow-xl transition hover:brightness-95 ${
                isFullscreen ? "px-7 py-3 text-base" : "px-6 py-2.5 text-sm"
              }`}
            >
              Next ({stageIdx + 2}/{stages.length})
              <ChevronRight className={isFullscreen ? "h-5 w-5" : "h-4 w-4"} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinishSession}
              disabled={submitting}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#E7FA8C] font-bold text-[#111113] shadow-xl transition hover:brightness-95 ${
                isFullscreen ? "px-7 py-3 text-base" : "px-6 py-2.5 text-sm"
              }`}
            >
              {submitting ? "Submitting..." : `Submit All ${stages.length}!`}
            </button>
          )}
        </div>
      </div>

      {/* Compact Single-Row Sequential Stage Navigator & Submit Bar (matches PenToolGame) */}
      <div className="flex flex-wrap items-center gap-2 rounded-[18px] border border-zinc-200/80 bg-white px-3 py-2 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.04)] dark:border-zinc-800 dark:bg-[#161618]">
        <button
          type="button"
          onClick={() => goToStage(stageIdx - 1)}
          disabled={stageIdx === 0}
          className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-[#F5F5F5] px-2.5 py-1 text-[11px] font-semibold text-zinc-700 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <ChevronLeft className="h-3 w-3" />
          Prev
        </button>

        {/* Sequential Stage Pills (02..10 unlock only after previous word is completed!) */}
        <div className="grid flex-1 grid-cols-5 gap-1 sm:grid-cols-10">
          {stages.map((st, idx) => {
            const doneScore = completedAccuracies[st.id];
            const isCurrent = idx === stageIdx;
            const isUnlocked = idx <= highestUnlockedIdx;

            return (
              <button
                key={st.id}
                type="button"
                disabled={!isUnlocked}
                title={
                  isUnlocked
                    ? `${st.index}. ${st.word} — ${st.fontNote}`
                    : `Complete word ${String(idx).padStart(2, "0")} to unlock ${st.word}`
                }
                onClick={() => goToStage(idx)}
                className={`flex h-6 items-center justify-center gap-0.5 rounded-md text-[10px] font-bold transition ${
                  isCurrent
                    ? "bg-[#111113] text-[#E7FA8C] ring-2 ring-[#F3834E] dark:bg-white dark:text-[#111113]"
                    : doneScore !== undefined
                      ? "bg-[#E7FA8C] text-[#111113]"
                      : isUnlocked
                        ? "bg-[#F5F5F5] text-zinc-700 hover:bg-zinc-200/70 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        : "cursor-not-allowed bg-zinc-100 text-zinc-400 opacity-60 dark:bg-zinc-900/50 dark:text-zinc-600"
                }`}
              >
                {doneScore !== undefined && !isCurrent ? (
                  "✓"
                ) : !isUnlocked ? (
                  <Lock className="h-2.5 w-2.5" />
                ) : (
                  String(st.index).padStart(2, "0")
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => goToStage(stageIdx + 1)}
          disabled={stageIdx >= highestUnlockedIdx || stageIdx >= stages.length - 1}
          className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-[#F5F5F5] px-2.5 py-1 text-[11px] font-semibold text-zinc-700 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          Next
          <ChevronRight className="h-3 w-3" />
        </button>

        <button
          type="button"
          onClick={handleFinishSession}
          disabled={submitting || completedCount === 0}
          className="inline-flex items-center gap-1 rounded-full bg-[#111113] px-3 py-1 text-[11px] font-bold text-[#E7FA8C] transition hover:bg-black disabled:opacity-40 dark:bg-[#E7FA8C] dark:text-[#111113]"
        >
          {submitting ? "Grading..." : "Submit Score & Earn XP"}
        </button>
      </div>
    </div>
  );
}
