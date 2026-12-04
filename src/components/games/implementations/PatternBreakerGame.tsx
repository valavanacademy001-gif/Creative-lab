"use client";

import React, { useState } from "react";
import { Zap } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { PATTERN_BREAKER_PUZZLES } from "@/lib/game-engine/scoring";
import { Button } from "@/components/ui/DesignSystem";

export function PatternBreakerGame({ onSubmitAttempt, submitting }: GameComponentProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [creativeTwist, setCreativeTwist] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({
      answers,
      creativeTwist,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        {PATTERN_BREAKER_PUZZLES.map((p, idx) => (
          <div
            key={p.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4"
          >
            <div className="mb-1 text-xs font-semibold uppercase text-slate-400">
              Pattern {idx + 1}
            </div>
            <div className="mb-3 rounded-xl bg-[#FCE4D4]/65 dark:bg-zinc-800 px-4 py-3 font-mono text-base font-bold text-[#18181B] dark:text-[#DCF966]">
              {p.sequence}
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              {p.options.map((opt, oIdx) => {
                const selected = answers[p.id] === oIdx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [p.id]: oIdx }))}
                    className={`rounded-xl border px-3 py-2 text-sm font-semibold cursor-pointer ${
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

      <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-4">
        <label className="mb-1.5 block text-xs font-bold uppercase text-amber-800 dark:text-amber-300">
          Break the Pattern Challenge: Circle -&gt; Circle -&gt; Circle -&gt; ?
        </label>
        <p className="mb-2 text-xs text-slate-600 dark:text-slate-400">
          Instead of another circle, propose an unexpected continuation that breaks the visual rule
          with clever meaning.
        </p>
        <input
          type="text"
          required
          minLength={12}
          value={creativeTwist}
          onChange={(e) => setCreativeTwist(e.target.value)}
          placeholder="e.g., A dotted balloon popping into confetti triangles to show breaking routine..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
        />
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          loading={submitting}
          disabled={Object.keys(answers).length < PATTERN_BREAKER_PUZZLES.length}
          size="lg"
        >
          <Zap className="h-4 w-4" /> Submit Pattern Breaker
        </Button>
      </div>
    </form>
  );
}
