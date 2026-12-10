"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Bot,
  Clock,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { DifficultyLevel, GameLifecycleState } from "@/types/database";
import type { GameRegistryItem } from "@/lib/game-engine/types";
import { AlertBanner, Badge, Button, Card } from "@/components/ui/DesignSystem";
import { isStaticDemo } from "@/lib/env";
import { scoreGameAttemptServerSide } from "@/lib/game-engine/scoring";
import { calculateLevelProgress } from "@/lib/gamification/levels";
import { ShapeMasterGame } from "./implementations/ShapeMasterGame";
import { WordConnectGame } from "./implementations/WordConnectGame";
import { VisualDetectiveGame } from "./implementations/VisualDetectiveGame";
import { ColourQuestGame } from "./implementations/ColourQuestGame";
import { FontPersonalityGame } from "./implementations/FontPersonalityGame";
import { DesignDoctorGame } from "./implementations/DesignDoctorGame";
import { StoryBuilderGame } from "./implementations/StoryBuilderGame";
import { PatternBreakerGame } from "./implementations/PatternBreakerGame";
import { KernMasterGame } from "./implementations/KernMasterGame";
import { FoneyFontGame } from "./implementations/FoneyFontGame";
import { CantUnseeUiGame } from "./implementations/CantUnseeUiGame";
import { OpticalHexGame } from "./implementations/OpticalHexGame";
import { PenToolGame } from "./implementations/PenToolGame";
import { LayoutFixerGame, LayoutPosterPicker } from "./implementations/LayoutFixerGame";
import { LAYOUT_POSTERS } from "./implementations/layout-posters";
import { FontBriefPicker, FontPairingGame } from "./implementations/FontPairingGame";
import { FONT_VARIANTS } from "@/lib/game-engine/font-pairing";
import { ColorComboGame, ColorRoundPicker } from "./implementations/ColorComboGame";
import { COMBO_ROUNDS } from "@/lib/game-engine/color-combo";

const LEVEL_TO_DIFFICULTY: Record<"Easy" | "Medium" | "Hard", DifficultyLevel> = {
  Easy: "beginner",
  Medium: "intermediate",
  Hard: "advanced",
};
import { DynamicActivityRenderer } from "./implementations/DynamicActivityRenderer";

interface SubmissionOutcome {
  score: number;
  maxScore: number;
  xpAwarded: number;
  feedback: string;
  newTotalXp?: number;
  newLevel?: number;
  newLevelName?: string;
  duplicatePrevented?: boolean;
}

export function GameEngineShell({
  game,
  gameDbId,
  previewMode = false,
}: {
  game: GameRegistryItem;
  gameDbId: string | null;
  previewMode?: boolean;
}) {
  const router = useRouter();
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("beginner");
  const [lifecycle, setLifecycle] = useState<GameLifecycleState>("not_started");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(game.timeLimitsSeconds.beginner);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<SubmissionOutcome | null>(null);
  // Games with sub-levels (Layout Fixer posters) pick one on the start screen instead of a difficulty
  const variantSpec =
    game.templateType === "layout_fixer"
      ? { items: LAYOUT_POSTERS as { slug: string; level: "Easy" | "Medium" | "Hard" }[], noun: "Poster", pick: "Pick a poster to fix" }
      : game.templateType === "font_pairing"
        ? { items: FONT_VARIANTS as { slug: string; level: "Easy" | "Medium" | "Hard"; label?: string }[], noun: "Brief", pick: "Pick a mode and a design brief" }
        : game.templateType === "color_combo"
          ? { items: COMBO_ROUNDS.map((r, i) => ({ slug: r.slug, level: r.level, label: r.poster ? `Poster ${i - 3}` : `Quiz ${i + 1}` })), noun: "Round", pick: "Easy: match the colours · Advanced: colour the poster" }
          : null;
  const usesVariants = variantSpec !== null;
  const [variant, setVariant] = useState<string | undefined>(undefined);
  const [variantScores, setVariantScores] = useState<Record<string, number>>({});
  const [completedDifficulties, setCompletedDifficulties] = useState<
    Partial<Record<DifficultyLevel, boolean>>
  >({});

  // Optional AI Creative Buddy state
  const [buddyOpen, setBuddyOpen] = useState(false);
  const [buddyPrompt, setBuddyPrompt] = useState("");
  const [buddyReply, setBuddyReply] = useState<string | null>(null);
  const [buddyLoading, setBuddyLoading] = useState(false);

  useEffect(() => {
    if (lifecycle !== "in_progress") return;
    if (timeRemaining <= 0) return;
    const id = setInterval(() => {
      setTimeRemaining((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [lifecycle, timeRemaining]);

  const resetToSetup = useCallback(() => {
    setLifecycle("not_started");
    setOutcome(null);
    setSessionId(null);
    setError(null);
    setBuddyOpen(false);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      if (lifecycle !== "not_started") {
        resetToSetup();
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [lifecycle, resetToSetup]);

  function enterPlayLifecycle() {
    if (typeof window !== "undefined" && !window.history.state?.gameSession) {
      window.history.pushState({ ...(window.history.state ?? {}), gameSession: true }, "");
    }
    setLifecycle("in_progress");
  }

  function handleBackClick() {
    if (lifecycle !== "not_started") {
      if (typeof window !== "undefined" && window.history.state?.gameSession) {
        window.history.back();
      } else {
        resetToSetup();
      }
      return;
    }
    if (
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      (!document.referrer || document.referrer.startsWith(window.location.origin))
    ) {
      router.back();
    } else {
      router.push("/student/games");
    }
  }

  async function startSession(overrideDifficulty?: DifficultyLevel, nextVariant?: string) {
    const activeDifficulty = overrideDifficulty ?? difficulty;
    if (nextVariant !== undefined) setVariant(nextVariant);
    if (overrideDifficulty) {
      setDifficulty(overrideDifficulty);
    }
    setError(null);
    setOutcome(null);
    setTimeRemaining(game.timeLimitsSeconds[activeDifficulty]);

    if (previewMode) {
      setSessionId(`preview-${Date.now()}`);
      enterPlayLifecycle();
      return;
    }

    try {
      const res = await fetch("/api/games/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameSlug: game.slug,
          gameId: gameDbId,
          difficulty: activeDifficulty,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start game session.");
        return;
      }
      setSessionId(data.sessionId);
      enterPlayLifecycle();
    } catch {
      setError("Network error while starting session.");
    }
  }

  async function handleSubmitAttempt(payload: Record<string, unknown>) {
    if (!sessionId) {
      setError("Active game session not found. Please restart.");
      return;
    }
    setError(null);
    setSubmitting(true);
    setLifecycle("submitted");

    try {
      const elapsed = game.timeLimitsSeconds[difficulty] - timeRemaining;

      // GitHub Pages demo has no server: score in the browser, same maths as /api/games/preview-score
      if (isStaticDemo()) {
        const verified = scoreGameAttemptServerSide(game.slug, difficulty, game.baseXp, payload);
        const level = calculateLevelProgress(1850 + verified.xpAwarded);
        setOutcome({
          score: verified.score,
          maxScore: verified.maxScore,
          xpAwarded: verified.xpAwarded,
          feedback: `${verified.feedback} (Demo mode — XP is not saved)`,
          newTotalXp: level.totalXp,
          newLevel: level.level,
          newLevelName: level.name,
        });
        setCompletedDifficulties((prev) => ({ ...prev, [difficulty]: true }));
        if (variant) setVariantScores((prev) => ({ ...prev, [variant]: Math.max(prev[variant] ?? 0, verified.score) }));
        setLifecycle("completed");
        return;
      }

      const endpoint = previewMode ? "/api/games/preview-score" : "/api/games/submit";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          gameSlug: game.slug,
          gameId: gameDbId,
          baseXp: game.baseXp,
          difficulty,
          durationSeconds: Math.max(1, elapsed),
          payload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLifecycle("in_progress");
        setError(data.error || "Failed to verify submission.");
        return;
      }
      setOutcome(data);
      setCompletedDifficulties((prev) => ({ ...prev, [difficulty]: true }));
      if (variant) {
        const won = Number(data.score ?? 0);
        setVariantScores((prev) => ({ ...prev, [variant]: Math.max(prev[variant] ?? 0, won) }));
      }
      setLifecycle("completed");
    } catch {
      setLifecycle("in_progress");
      setError("Network error submitting attempt.");
    } finally {
      setSubmitting(false);
    }
  }

  async function askCreativeBuddy(e: React.FormEvent) {
    e.preventDefault();
    if (!buddyPrompt.trim()) return;
    setBuddyLoading(true);
    setBuddyReply(null);
    if (isStaticDemo()) {
      setBuddyReply("AI Creative Buddy is not available in the demo. Try looking at the problem from an opposite angle!");
      setBuddyLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/ai/buddy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameTitle: game.title,
          studentMessage: buddyPrompt,
        }),
      });
      const data = await res.json();
      setBuddyReply(data.reply || data.error || "Try looking at the problem from an opposite angle!");
    } catch {
      setBuddyReply("AI Creative Buddy is currently offline. Trust your imagination!");
    } finally {
      setBuddyLoading(false);
    }
  }

  function renderGameBody() {
    const commonProps = {
      gameSlug: game.slug,
      difficulty,
      timeRemainingSeconds: timeRemaining,
      onSubmitAttempt: handleSubmitAttempt,
      submitting,
      variant,
      finished: lifecycle === "completed",
    };

    switch (game.templateType) {
      case "shape_master":
        return <ShapeMasterGame {...commonProps} />;
      case "word_connect":
        return <WordConnectGame {...commonProps} />;
      case "visual_detective":
        return <VisualDetectiveGame {...commonProps} />;
      case "colour_quest":
        return <ColourQuestGame {...commonProps} />;
      case "font_personality":
        return <FontPersonalityGame {...commonProps} />;
      case "design_doctor":
        return <DesignDoctorGame {...commonProps} />;
      case "story_builder":
        return <StoryBuilderGame {...commonProps} />;
      case "pattern_breaker":
        return <PatternBreakerGame {...commonProps} />;
      case "kern_master":
        return <KernMasterGame {...commonProps} />;
      case "foney_font":
        return <FoneyFontGame {...commonProps} />;
      case "cant_unsee_ui":
        return <CantUnseeUiGame {...commonProps} />;
      case "optical_hex_eye":
        return <OpticalHexGame {...commonProps} />;
      case "pen_master":
        return <PenToolGame {...commonProps} />;
      case "layout_fixer":
        return <LayoutFixerGame {...commonProps} />;
      case "font_pairing":
        return <FontPairingGame {...commonProps} />;
      case "color_combo":
        return <ColorComboGame {...commonProps} />;
      default:
        return <DynamicActivityRenderer {...commonProps} instructions={game.instructions} />;
    }
  }

  const mins = Math.floor(timeRemaining / 60);
  const secs = String(timeRemaining % 60).padStart(2, "0");

  const isStudioGame =
    game.templateType === "pen_master" ||
    game.templateType === "kern_master" ||
    game.templateType === "layout_fixer" ||
    game.templateType === "font_pairing" ||
    game.templateType === "color_combo";
  const compactPenPlay = isStudioGame && lifecycle === "in_progress";
  const containerWidthClass = compactPenPlay
    ? "w-full"
    : isStudioGame
      ? "max-w-6xl"
      : "max-w-4xl";

  const variantIdx = variantSpec ? variantSpec.items.findIndex((p) => p.slug === variant) : -1;
  const nextPoster = variantSpec && variantIdx >= 0 ? variantSpec.items[variantIdx + 1] ?? null : null;
  const nextDifficulty: DifficultyLevel | null = usesVariants
    ? null
    : difficulty === "beginner"
      ? "intermediate"
      : difficulty === "intermediate"
        ? "advanced"
        : null;

  return (
    <div className={`mx-auto ${containerWidthClass} ${compactPenPlay ? "space-y-1.5" : "space-y-6"}`}>
      {!compactPenPlay && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackClick}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {lifecycle === "not_started" ? "Back" : variantSpec ? `Back to ${variantSpec.noun}s` : "Back to Difficulty"}
          </button>

          <div className="flex items-center gap-2">
            <Badge tone="indigo">{game.category.replace("_", " ")}</Badge>
            <Badge tone="amber">+{game.baseXp} Base XP</Badge>
            {lifecycle === "in_progress" && (
              <Badge tone={timeRemaining <= 15 ? "rose" : "sky"}>
                <Clock className="h-3.5 w-3.5" /> {mins}:{secs}
              </Badge>
            )}
          </div>
        </div>
      )}

      {error && <AlertBanner tone="error" message={error} />}

      <Card className={compactPenPlay ? "p-2.5 sm:p-3" : "p-6"}>
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 ${
            compactPenPlay ? "mb-2 pb-2" : "mb-6 pb-4"
          }`}
        >
          <div className="flex flex-wrap items-center gap-3">
            {compactPenPlay && (
              <button
                type="button"
                onClick={handleBackClick}
                className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            )}
            <div>
              <h1
                className={`font-display font-bold text-slate-900 dark:text-white ${
                  compactPenPlay ? "text-base sm:text-lg" : "text-2xl"
                }`}
              >
                {game.title}
              </h1>
              {!compactPenPlay && (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{game.description}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {compactPenPlay && (
              <>
                <Badge tone="amber">+{game.baseXp} XP</Badge>
                <Badge tone={timeRemaining <= 15 ? "rose" : "sky"}>
                  <Clock className="h-3.5 w-3.5" /> {mins}:{secs}
                </Badge>
              </>
            )}
            {lifecycle === "in_progress" && !compactPenPlay && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setBuddyOpen((o) => !o)}
              >
                <Bot className="h-4 w-4 text-[#F47A42]" /> AI Creative Buddy
              </Button>
            )}
          </div>
        </div>

        {/* Optional AI Creative Buddy Drawer */}
        {buddyOpen && lifecycle === "in_progress" && !compactPenPlay && (
          <div className="mb-6 rounded-2xl border border-[#F5CDB4] dark:border-zinc-700 bg-[#FCE4D4]/60 dark:bg-zinc-800/70 p-4">
            <div className="mb-2 text-xs font-bold uppercase text-[#111113] dark:text-[#DCF966]">
              AI Creative Buddy (Guides your thinking—never gives away the answer)
            </div>
            <form onSubmit={askCreativeBuddy} className="flex gap-2">
              <input
                type="text"
                value={buddyPrompt}
                onChange={(e) => setBuddyPrompt(e.target.value)}
                placeholder="Ask for a hint or a new perspective..."
                className="flex-1 rounded-xl border border-[#F5CDB4] dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
              />
              <Button type="submit" size="sm" loading={buddyLoading}>
                Ask Hint
              </Button>
            </form>
            {buddyReply && (
              <p className="mt-3 rounded-xl bg-white dark:bg-slate-900 p-3 text-sm text-slate-700 dark:text-slate-200">
                {buddyReply}
              </p>
            )}
          </div>
        )}

        {/* Lifecycle State 1: Not Started */}
        {lifecycle === "not_started" && (
          <div className="space-y-6">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-5">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                How to Play
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {game.instructions}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {game.skillMapping.map((skill) => (
                  <Badge key={skill} tone="emerald">
                    Trains: {skill.replace("_", " ")}
                  </Badge>
                ))}
              </div>
            </div>

            {variantSpec ? (
              <div>
                <div className="mb-2 text-xs font-semibold uppercase text-zinc-500">{variantSpec.pick}</div>
                {game.templateType === "font_pairing" ? (
                  <FontBriefPicker scores={variantScores} onPick={(slug, lvl) => void startSession(lvl, slug)} />
                ) : game.templateType === "color_combo" ? (
                  <ColorRoundPicker scores={variantScores} onPick={(slug, lvl) => void startSession(lvl, slug)} />
                ) : (
                  <LayoutPosterPicker scores={variantScores} onPick={(slug, lvl) => void startSession(lvl, slug)} />
                )}
              </div>
            ) : (
            <>
            <div>
              <div className="mb-2 text-xs font-semibold uppercase text-zinc-500">
                Choose Difficulty
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {(["beginner", "intermediate", "advanced"] as DifficultyLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`rounded-xl border-2 p-3.5 text-left transition-colors cursor-pointer ${
                      difficulty === lvl
                        ? "border-[#F47A42] bg-[#F47A42]/8"
                        : "border-zinc-200 dark:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold capitalize">{lvl}</span>
                      {completedDifficulties[lvl] && (
                        <span className="rounded-full bg-[#E7FA8C] px-2 py-0.5 text-[10px] font-bold text-[#111113]">
                          Completed ✓
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-500">
                      {Math.round(game.timeLimitsSeconds[lvl] / 60)}m{" "}
                      {game.timeLimitsSeconds[lvl] % 60}s timer ·{" "}
                      {lvl === "advanced" ? "1.5x XP" : lvl === "intermediate" ? "1.25x XP" : "1x XP"}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <Button type="button" size="lg" onClick={() => startSession()} className="w-full sm:w-auto">
              <Play className="h-4 w-4" /> Start Game Session
            </Button>
            </>
            )}
          </div>
        )}

        {/* Lifecycle State 2/3: In Progress or Submitting */}
        {(lifecycle === "in_progress" ||
          lifecycle === "submitted" ||
          (usesVariants && lifecycle === "completed")) &&
          renderGameBody()}

        {/* Lifecycle State 4/5: Completed & Verified */}
        {lifecycle === "completed" && outcome && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 py-4 text-center"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Trophy className="h-8 w-8" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold">Challenge Verified!</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{outcome.feedback}</p>
            </div>

            <div className="mx-auto grid max-w-md grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                <div className="text-xs font-semibold uppercase text-slate-400">Score</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-[#F47A42]">
                  {outcome.score} / {outcome.maxScore}
                </div>
              </div>
              <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4">
                <div className="text-xs font-semibold uppercase text-amber-700 dark:text-amber-300">
                  Verified XP
                </div>
                <div className="mt-1 font-display text-2xl font-extrabold text-[#F47A42]">
                  +{outcome.xpAwarded} XP
                </div>
              </div>
            </div>

            {outcome.newTotalXp !== undefined && (
              <div className="inline-flex items-center gap-2 rounded-full bg-[#DCF966] px-4 py-1.5 text-xs font-bold text-[#111113]">
                <Sparkles className="h-3.5 w-3.5" /> Total XP: {outcome.newTotalXp.toLocaleString()} ·
                Level {outcome.newLevel} ({outcome.newLevelName})
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {nextPoster && (
                <Button
                  type="button"
                  onClick={() =>
                    void startSession(LEVEL_TO_DIFFICULTY[nextPoster.level], nextPoster.slug)
                  }
                  className="bg-[#E7FA8C] font-bold text-[#111113] hover:brightness-95"
                >
                  <Play className="h-4 w-4" /> Next: {(nextPoster as { label?: string }).label ?? `${variantSpec?.noun} ${variantIdx + 2}`} →
                </Button>
              )}
              {nextDifficulty && (
                <Button
                  type="button"
                  onClick={() => void startSession(nextDifficulty)}
                  className="bg-[#E7FA8C] font-bold text-[#111113] hover:brightness-95"
                >
                  <Play className="h-4 w-4" /> Start {nextDifficulty} Level →
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={handleBackClick}
              >
                <RotateCcw className="h-4 w-4" /> {variantSpec ? `All ${variantSpec.noun}s` : "Replay Game"}
              </Button>
              <Link
                href="/student"
                className="inline-flex items-center justify-center rounded-xl bg-[#F47A42] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E56328]"
              >
                Return to Dashboard
              </Link>
            </div>
          </motion.div>
        )}
      </Card>
    </div>
  );
}
