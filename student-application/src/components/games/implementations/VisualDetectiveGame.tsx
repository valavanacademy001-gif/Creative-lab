"use client";

import React, { useEffect, useState } from "react";
import { Eye, EyeOff, CheckCircle2 } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { VISUAL_DETECTIVE_SCENES } from "@/lib/game-engine/scoring";
import { Button, ProgressBar } from "@/components/ui/DesignSystem";

export function VisualDetectiveGame({
  difficulty,
  onSubmitAttempt,
  submitting,
}: GameComponentProps) {
  const initialViewSeconds = difficulty === "advanced" ? 6 : difficulty === "intermediate" ? 9 : 12;
  const [viewLeft, setViewLeft] = useState(initialViewSeconds);
  const [phase, setPhase] = useState<"observing" | "questioning">("observing");
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const scene = VISUAL_DETECTIVE_SCENES[0];

  useEffect(() => {
    if (phase !== "observing") return;
    if (viewLeft <= 0) {
      setPhase("questioning");
      return;
    }
    const timer = setTimeout(() => setViewLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, viewLeft]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({ sceneId: scene.id, answers });
  }

  if (phase === "observing") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm font-semibold text-amber-800 dark:text-amber-300">
          <span className="inline-flex items-center gap-2">
            <Eye className="h-4 w-4" /> Memorize every visual detail! Scene hides in {viewLeft}s
          </span>
          <Button type="button" size="sm" variant="outline" onClick={() => setPhase("questioning")}>
            I&apos;m Ready
          </Button>
        </div>

        <ProgressBar value={viewLeft} max={initialViewSeconds} color="bg-amber-500" />

        {/* Rich SVG Visual Scene */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-900 p-4">
          <svg viewBox="0 0 640 340" className="w-full h-auto" role="img" aria-label={scene.title}>
            <rect width="640" height="340" rx="16" fill="#1E293B" />
            {/* Desk Surface */}
            <rect x="0" y="245" width="640" height="95" fill="#78350F" />
            {/* Wall Clock showing 3:00 */}
            <circle cx="520" cy="80" r="38" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="4" />
            <line x1="520" y1="80" x2="520" y2="54" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="520" y1="80" x2="542" y2="80" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="520" cy="80" r="3.5" fill="#EF4444" />
            {/* 3 Sticky notes above monitor */}
            <rect x="200" y="34" width="38" height="38" rx="4" fill="#FDE047" />
            <rect x="252" y="34" width="38" height="38" rx="4" fill="#38BDF8" />
            <rect x="304" y="34" width="38" height="38" rx="4" fill="#34D399" />
            {/* Studio Monitor */}
            <rect x="180" y="90" width="190" height="120" rx="10" fill="#0F172A" stroke="#64748B" strokeWidth="5" />
            <rect x="194" y="104" width="162" height="92" rx="4" fill="#312E81" />
            <circle cx="240" cy="148" r="22" fill="#EC4899" />
            <polygon points="285,170 315,120 340,170" fill="#10B981" />
            <rect x="260" y="210" width="30" height="35" fill="#64748B" />
            <rect x="235" y="240" width="80" height="8" rx="4" fill="#94A3B8" />
            {/* Ruler to the left of sketchbook */}
            <rect x="44" y="256" width="110" height="18" rx="3" fill="#CBD5E1" />
            <line x1="58" y1="256" x2="58" y2="265" stroke="#0F172A" strokeWidth="2" />
            <line x1="78" y1="256" x2="78" y2="265" stroke="#0F172A" strokeWidth="2" />
            <line x1="98" y1="256" x2="98" y2="265" stroke="#0F172A" strokeWidth="2" />
            {/* Sketchbook */}
            <rect x="175" y="258" width="130" height="62" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
            <line x1="240" y1="258" x2="240" y2="320" stroke="#94A3B8" strokeWidth="2" />
            {/* Amber Yellow Coffee Mug */}
            <rect x="425" y="205" width="44" height="44" rx="8" fill="#F59E0B" />
            <path d="M469 216 C485 216, 485 238, 469 238" stroke="#F59E0B" strokeWidth="6" fill="none" />
            <path d="M438 194 Q442 182 436 174" stroke="#CBD5E1" strokeWidth="2.5" fill="none" />
            <path d="M454 194 Q458 182 452 174" stroke="#CBD5E1" strokeWidth="2.5" fill="none" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center gap-2 rounded-xl bg-[#FCE4D4]/70 dark:bg-zinc-800 px-4 py-3 text-sm font-medium">
        <EyeOff className="h-4 w-4 text-[#F47A42]" /> Scene hidden! Answer from visual memory.
      </div>

      <div className="space-y-4">
        {scene.questions.map((q, idx) => (
          <div
            key={q.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4"
          >
            <div className="mb-3 text-sm font-bold">
              {idx + 1}. {q.prompt}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt, oIdx) => {
                const selected = answers[q.id] === oIdx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                    className={`rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? "border-[#F47A42] bg-[#F47A42]/10 text-[#C84E17] dark:text-[#FF855E]"
                        : "border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          loading={submitting}
          disabled={Object.keys(answers).length < scene.questions.length}
          size="lg"
        >
          <CheckCircle2 className="h-4 w-4" /> Submit Memory Check
        </Button>
      </div>
    </form>
  );
}
