"use client";

import React, { useState } from "react";
import { Type } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { FONT_PERSONALITY_CHALLENGES } from "@/lib/game-engine/scoring";
import { Button } from "@/components/ui/DesignSystem";

const TYPE_SPECIMENS = [
  { name: "Classic Serif", style: "font-serif tracking-wide", sample: "TIMELESS CRAFT" },
  { name: "Geometric Sans", style: "font-sans tracking-tight font-semibold", sample: "PRECISION 2026" },
  { name: "Expressive Display", style: "font-display font-black uppercase tracking-wider", sample: "BREAK RULES!" },
  { name: "Monospace Tech", style: "font-mono tracking-normal", sample: "01_SYSTEM.LOG" },
];

export function FontPersonalityGame({ onSubmitAttempt, submitting }: GameComponentProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({ answers });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TYPE_SPECIMENS.map((spec) => (
          <div
            key={spec.name}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 text-center"
          >
            <div className="text-[11px] font-semibold uppercase text-slate-400">{spec.name}</div>
            <div className={`mt-2 text-lg text-slate-900 dark:text-white ${spec.style}`}>
              {spec.sample}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {FONT_PERSONALITY_CHALLENGES.map((q, idx) => (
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
          disabled={Object.keys(answers).length < FONT_PERSONALITY_CHALLENGES.length}
          size="lg"
        >
          <Type className="h-4 w-4" /> Submit Typography Match
        </Button>
      </div>
    </form>
  );
}
