"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Eye,
  Gamepad2,
  Layers,
  Palette,
  PenTool,
  Play,
  Shapes,
  Sparkles,
  Stethoscope,
  Type,
  Zap,
  LayoutTemplate,
  ALargeSmall,
} from "lucide-react";

export interface GameShowcaseItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  base_xp: number;
  estimated_minutes: number;
}

type DeckTone = "white-lime" | "coral" | "white-peach" | "lime" | "peach";

const ORDERED_HOME_TONES: DeckTone[] = [
  "white-lime",
  "coral",
  "white-peach",
  "lime",
  "peach",
];

const GAME_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "shape-master": Shapes,
  "word-connect": Sparkles,
  "visual-detective": Eye,
  "colour-quest": Palette,
  "font-personality": Type,
  "design-doctor": Stethoscope,
  "story-builder": BookOpen,
  "pattern-breaker": Zap,
  "kern-master": Compass,
  "foney-font": Sparkles,
  "cant-unsee-ui": Layers,
  "optical-hex-eye": Crosshair,
  "pen-master": PenTool,
  "layout-fixer": LayoutTemplate,
  "font-pairing": ALargeSmall,
  "color-combo": Palette,
};

const DECK_STYLES: Record<
  DeckTone,
  {
    card: string;
    blobMain: string;
    blobAccent: string;
    waveStroke: string;
    waveOpacity: number;
    categoryPill: string;
    xpPill: string;
    divider: string;
    iconBg: string;
    titleText: string;
    metaText: string;
    ctaClass: string;
  }
> = {
  "white-lime": {
    card: "bg-white border-zinc-200/80 text-[#111113] dark:bg-zinc-900 dark:border-zinc-800 dark:text-white",
    blobMain: "#E7FA8C",
    blobAccent: "#CFF24E",
    waveStroke: "#CFF24E",
    waveOpacity: 0.45,
    categoryPill: "bg-[#F5F5F5] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
    xpPill: "bg-[#E7FA8C] text-[#111113]",
    divider: "border-zinc-200 dark:border-zinc-800",
    iconBg: "bg-[#DCF966] text-[#111113]",
    titleText: "text-[#111113] dark:text-white",
    metaText: "text-zinc-500 dark:text-zinc-400",
    ctaClass: "bg-[#111113] text-[#E7FA8C] hover:bg-black",
  },
  coral: {
    card: "bg-[#F3834E] border-[#E0713D] text-white",
    blobMain: "#FFFFFF",
    blobAccent: "#FCE4D4",
    waveStroke: "#FFFFFF",
    waveOpacity: 0.22,
    categoryPill: "bg-white/20 text-white",
    xpPill: "bg-white text-[#111113]",
    divider: "border-white/25",
    iconBg: "bg-white text-[#F3834E]",
    titleText: "text-white",
    metaText: "text-white/85",
    ctaClass: "bg-white text-[#111113] hover:bg-[#E7FA8C]",
  },
  "white-peach": {
    card: "bg-white border-zinc-200/80 text-[#111113] dark:bg-zinc-900 dark:border-zinc-800 dark:text-white",
    blobMain: "#FCE4D4",
    blobAccent: "#F3834E",
    waveStroke: "#F3834E",
    waveOpacity: 0.28,
    categoryPill: "bg-[#FCE4D4]/80 text-[#9A4216] dark:bg-zinc-800 dark:text-[#FCE4D4]",
    xpPill: "bg-[#F3834E] text-white",
    divider: "border-zinc-200 dark:border-zinc-800",
    iconBg: "bg-[#F3834E] text-white",
    titleText: "text-[#111113] dark:text-white",
    metaText: "text-zinc-500 dark:text-zinc-400",
    ctaClass: "bg-[#111113] text-white hover:bg-[#F3834E]",
  },
  lime: {
    card: "bg-[#E7FA8C] border-[#D5EE66] text-[#111113]",
    blobMain: "#FFFFFF",
    blobAccent: "#CFF24E",
    waveStroke: "#FFFFFF",
    waveOpacity: 0.55,
    categoryPill: "bg-white/80 text-[#111113]",
    xpPill: "bg-[#111113] text-[#E7FA8C]",
    divider: "border-[#111113]/15",
    iconBg: "bg-[#111113] text-[#E7FA8C]",
    titleText: "text-[#111113]",
    metaText: "text-[#111113]/75",
    ctaClass: "bg-[#111113] text-white hover:bg-black",
  },
  peach: {
    card: "bg-[#FCE4D4] border-[#F4CBB0] text-[#111113]",
    blobMain: "#FFFFFF",
    blobAccent: "#F3834E",
    waveStroke: "#F3834E",
    waveOpacity: 0.25,
    categoryPill: "bg-white/85 text-[#111113]",
    xpPill: "bg-[#111113] text-white",
    divider: "border-[#111113]/15",
    iconBg: "bg-[#111113] text-white",
    titleText: "text-[#111113]",
    metaText: "text-[#111113]/75",
    ctaClass: "bg-[#F3834E] text-white hover:bg-[#111113]",
  },
};

function splitTitleWithItalicEnding(title: string): { lead: string; last: string } {
  const parts = title.trim().split(" ");
  if (parts.length <= 1) return { lead: "", last: title };
  const last = parts.pop()!;
  return { lead: parts.join(" "), last };
}

export function GamesAccordionStack({ games }: { games: GameShowcaseItem[] }) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const wheelAccRef = useRef(0);
  const lastStepTimeRef = useRef(0);
  const dragStartXRef = useRef<number | null>(null);
  const dragPointerIdRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [stageWidth, setStageWidth] = useState(1060);
  const [activeIdx, setActiveIdx] = useState(() =>
    games.length >= 5 ? 2 : 0
  );

  // Reset centered card when category filter changes
  useEffect(() => {
    setActiveIdx(games.length >= 5 ? 2 : 0);
  }, [games.length]);

  // Responsive deck spread across mobile / tablet / desktop
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 1060;
      setStageWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keyboard arrow navigation through cards
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowLeft") {
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "ArrowRight") {
        setActiveIdx((i) => Math.min(games.length - 1, i + 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [games.length]);

  // Lock vertical page scroll on Games showcase and steer mouse wheel / trackpad to card deck
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dominantDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dominantDelta) < 2) return;

      const now = Date.now();
      if (now - lastStepTimeRef.current < 110) {
        wheelAccRef.current += dominantDelta;
        if (Math.abs(wheelAccRef.current) < 70) return;
      } else {
        wheelAccRef.current += dominantDelta;
      }

      if (Math.abs(wheelAccRef.current) >= 30) {
        const dir = wheelAccRef.current > 0 ? 1 : -1;
        wheelAccRef.current = 0;
        lastStepTimeRef.current = now;
        setActiveIdx((i) => Math.max(0, Math.min(games.length - 1, i + dir)));
      }
    };

    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [games.length]);

  if (games.length === 0) {
    return (
      <div className="rounded-[28px] bg-white p-8 text-center text-sm text-zinc-500 shadow-sm dark:bg-zinc-900">
        No creative games matched this category.
      </div>
    );
  }

  const clampedActiveIdx = Math.max(0, Math.min(games.length - 1, activeIdx));
  const activeGame = games[clampedActiveIdx];

  const isCompact = stageWidth < 640;
  const centerGap = isCompact ? Math.max(108, stageWidth * 0.32) : Math.min(232, stageWidth * 0.22);
  const fanStep = isCompact ? 30 : Math.min(54, stageWidth * 0.052);
  const DRAG_START_THRESHOLD = 6;
  const DRAG_SWITCH_THRESHOLD = 40;

  const goTo = (idx: number) => setActiveIdx(Math.max(0, Math.min(games.length - 1, idx)));

  const endDrag = (target: HTMLDivElement, pointerId: number) => {
    if (dragPointerIdRef.current === pointerId && target.hasPointerCapture(pointerId)) {
      target.releasePointerCapture(pointerId);
    }
    if (didDragRef.current) {
      // One drag = one card, same as the arrow buttons
      if (Math.abs(dragX) > DRAG_SWITCH_THRESHOLD) goTo(clampedActiveIdx + (dragX < 0 ? 1 : -1));
    }
    dragStartXRef.current = null;
    dragPointerIdRef.current = null;
    setDragX(0);
    setIsDragging(false);
  };

  return (
    <div className="relative isolate z-10 space-y-2.5 pt-2">
      {/* Fanned Coverflow Card Deck Stage in Home Page Bento Palette */}
      <div
        ref={stageRef}
        // Mouse drag + touch swipe (pointer events cover both)
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          dragStartXRef.current = e.clientX;
          dragPointerIdRef.current = e.pointerId;
          didDragRef.current = false;
        }}
        onPointerMove={(e) => {
          if (dragStartXRef.current === null || dragPointerIdRef.current !== e.pointerId) return;
          const dx = e.clientX - dragStartXRef.current;
          if (!didDragRef.current) {
            if (Math.abs(dx) < DRAG_START_THRESHOLD) return;
            didDragRef.current = true;
            setIsDragging(true);
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          // Resist dragging past the first / last card
          const atEdge =
            (dx > 0 && clampedActiveIdx === 0) ||
            (dx < 0 && clampedActiveIdx === games.length - 1);
          setDragX(atEdge ? dx * 0.25 : dx);
        }}
        onPointerUp={(e) => endDrag(e.currentTarget, e.pointerId)}
        onPointerCancel={(e) => endDrag(e.currentTarget, e.pointerId)}
        onClickCapture={(e) => {
          // A drag should never also count as a click on a card or the Play button
          if (didDragRef.current) {
            e.preventDefault();
            e.stopPropagation();
            didDragRef.current = false;
          }
        }}
        onDragStart={(e) => e.preventDefault()}
        style={{ touchAction: "pan-y" }}
        className={`relative flex h-[310px] w-full items-center justify-center overflow-hidden py-3 select-none sm:h-[336px] ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {games.map((game, idx) => {
          const offset = idx - clampedActiveIdx;
          const absOffset = Math.abs(offset);
          const isCenter = offset === 0;

          // Cycle evenly across Home Bento tones so adjacent cards always contrast cleanly
          const tone = ORDERED_HOME_TONES[idx % ORDERED_HOME_TONES.length];
          const style = DECK_STYLES[tone];
          const Icon = GAME_ICONS[game.slug] ?? Gamepad2;
          const { lead, last } = splitTitleWithItalicEnding(game.title);

          const translateX = isCenter
            ? 0
            : offset < 0
              ? -(centerGap + (absOffset - 1) * fanStep)
              : centerGap + (absOffset - 1) * fanStep;

          const translateY = isCenter ? 0 : Math.min(18, absOffset * 4);
          const rotateDeg = isCenter
            ? 0
            : offset < 0
              ? Math.max(-11, offset * 3)
              : Math.min(11, offset * 3);
          const scale = isCenter ? 1.02 : Math.max(0.84, 0.94 - absOffset * 0.03);
          const zIndex = isCenter ? 50 : Math.max(1, 40 - absOffset);
          const visible = absOffset <= (isCompact ? 2 : 4);

          return (
            <motion.div
              key={game.id}
              onClick={() => {
                if (isCenter) {
                  router.push(`/student/games/${game.slug}`);
                } else {
                  // Side card: bring it to the centre straight away
                  goTo(idx);
                }
              }}
              initial={false}
              animate={{
                // Only the centre card follows the pointer; the rest of the deck stays put
                x: isCenter ? dragX : translateX,
                y: translateY,
                rotate: isCenter ? dragX * 0.04 : rotateDeg,
                scale,
                opacity: visible ? 1 : 0,
              }}
              transition={
                isDragging && isCenter
                  ? { duration: 0 }
                  : { type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.22 }
              }
              style={{
                zIndex,
                pointerEvents: visible ? "auto" : "none",
                willChange: "transform",
              }}
              className={`absolute flex h-[264px] w-[204px] flex-col justify-between overflow-hidden rounded-[24px] border p-4 shadow-[0_14px_34px_rgba(17,17,19,0.09)] sm:h-[286px] sm:w-[228px] sm:p-5 ${style.card} ${
                isCenter ? "ring-1 ring-[#111113]/10 dark:ring-white/15" : ""
              }`}
            >
              {/* Home Bento Signature Corner Organic Blob & Contour Wave */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
                <div className="absolute right-0 top-0 h-28 w-28">
                  <svg viewBox="0 0 100 100" className="h-full w-full">
                    <path
                      d="M32,0 C55,22 36,46 66,56 C86,63 95,82 100,92 L100,0 Z"
                      fill={style.blobMain}
                      opacity="0.72"
                    />
                    <path
                      d="M54,0 C70,18 58,36 82,45 C92,49 97,58 100,68 L100,0 Z"
                      fill={style.blobAccent}
                      opacity="0.32"
                    />
                  </svg>
                </div>
                <svg
                  viewBox="0 0 260 140"
                  className="absolute bottom-8 left-0 h-32 w-full"
                  preserveAspectRatio="none"
                  style={{ opacity: style.waveOpacity }}
                >
                  <path
                    d="M-10,95 Q85,55 160,90 T275,70"
                    fill="none"
                    stroke={style.waveStroke}
                    strokeWidth="6"
                  />
                  <path
                    d="M-10,120 Q95,80 180,115 T275,95"
                    fill="none"
                    stroke={style.waveStroke}
                    strokeWidth="4"
                  />
                </svg>
              </div>

              {/* Top Category & Home XP Pill */}
              <div className="relative z-10 space-y-2.5">
                <div className="flex items-center justify-between gap-1.5 text-[9.5px] font-bold">
                  <span className={`rounded-full px-2 py-0.5 capitalize ${style.categoryPill}`}>
                    {game.category.replace("_", " ")}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 ${style.xpPill}`}>
                    +{game.base_xp} XP · {game.estimated_minutes}m
                  </span>
                </div>

                <h2 className={`font-display text-xl font-extrabold leading-tight tracking-tight sm:text-[22px] ${style.titleText}`}>
                  {lead && <span>{lead} </span>}
                  <span className="font-serif italic font-normal">{last}.</span>
                </h2>

                <p className={`text-[11px] font-medium leading-relaxed line-clamp-3 ${style.metaText}`}>
                  {game.description}
                </p>
              </div>

              {/* Bottom Divider & Home Icon Footer */}
              <div className="relative z-10 space-y-2.5">
                <div className={`border-t ${style.divider}`} />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-xs ${style.iconBg}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className={`truncate text-[11px] font-bold ${style.titleText}`}>
                        {game.title}
                      </div>
                      <div className={`truncate text-[9px] font-semibold uppercase tracking-wide ${style.metaText}`}>
                        {game.estimated_minutes}m Studio Game
                      </div>
                    </div>
                  </div>

                  {isCenter && (
                    <Link
                      href={`/student/games/${game.slug}`}
                      onClick={(e) => e.stopPropagation()}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold shadow-sm transition ${style.ctaClass}`}
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                      Play
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Deck Switcher & Active Game Quick Strip */}
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-full border border-zinc-200/80 bg-white px-4 py-2 shadow-[0_6px_24px_rgba(17,17,19,0.04)] dark:border-zinc-800 dark:bg-zinc-900">
        <button
          type="button"
          onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
          disabled={clampedActiveIdx === 0}
          aria-label="Previous game card"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F5F5] text-zinc-700 transition hover:bg-[#111113] hover:text-[#E7FA8C] disabled:opacity-35 dark:bg-zinc-800 dark:text-zinc-200"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex flex-1 items-center justify-center gap-1.5 overflow-x-auto px-2">
          {games.map((g, idx) => {
            const active = idx === clampedActiveIdx;
            return (
              <button
                key={g.id}
                type="button"
                title={g.title}
                onClick={() => setActiveIdx(idx)}
                className={`h-2 rounded-full transition-all ${
                  active
                    ? "w-7 bg-[#111113] dark:bg-[#E7FA8C]"
                    : "w-2 bg-zinc-300 hover:bg-[#F3834E] dark:bg-zinc-700"
                }`}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/student/games/${activeGame.slug}`}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#E7FA8C] px-3.5 py-1.5 text-xs font-bold text-[#111113] transition hover:brightness-95"
          >
            Play {activeGame.title}
          </Link>
          <button
            type="button"
            onClick={() => setActiveIdx((i) => Math.min(games.length - 1, i + 1))}
            disabled={clampedActiveIdx >= games.length - 1}
            aria-label="Next game card"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F5F5] text-zinc-700 transition hover:bg-[#111113] hover:text-[#E7FA8C] disabled:opacity-35 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
