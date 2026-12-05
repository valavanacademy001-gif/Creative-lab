"use client";

import React, { useState } from "react";
import { Palette } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { COLOUR_QUEST_CHALLENGES } from "@/lib/game-engine/scoring";
import { Button } from "@/components/ui/DesignSystem";

export function ColourQuestGame({ onSubmitAttempt, submitting }: GameComponentProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [palette, setPalette] = useState<string[]>(["#4F46E5", "#F59E0B", "#10B981"]);

  function updateSwatch(idx: number, hex: string) {
    setPalette((prev) => prev.map((c, i) => (i === idx ? hex : c)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({
      answers,
      customPalette: palette,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        {COLOUR_QUEST_CHALLENGES.map((q, idx) => (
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

      {/* Interactive Custom Palette Builder */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4">
        <div className="mb-2 text-sm font-bold">
          5. Compose a 3-Colour Creative Mood Palette (Primary, Accent, Support)
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {palette.map((hex, i) => (
            <label
              key={i}
              className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono"
            >
              <span>Swatch {i + 1}: {hex}</span>
              <input
                type="color"
                value={hex}
                onChange={(e) => updateSwatch(i, e.target.value)}
                className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
              />
            </label>
          ))}
        </div>
        <div className="mt-3 flex h-10 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
          {palette.map((hex, i) => (
            <div key={i} className="flex-1" style={{ backgroundColor: hex }} />
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          loading={submitting}
          disabled={Object.keys(answers).length < COLOUR_QUEST_CHALLENGES.length}
          size="lg"
        >
          <Palette className="h-4 w-4" /> Submit Colour Quest
        </Button>
      </div>
    </form>
  );
}
