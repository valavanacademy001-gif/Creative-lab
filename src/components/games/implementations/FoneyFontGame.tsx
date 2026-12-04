"use client";

import React, { useState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { FONEY_FONT_ROUNDS } from "@/lib/game-engine/scoring";
import { Badge, Button } from "@/components/ui/DesignSystem";

export function FoneyFontGame({ onSubmitAttempt, submitting }: GameComponentProps) {
  const [answers, setAnswers] = useState<Record<string, "A" | "B">>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({ answers });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-[#F5CDB4] dark:border-zinc-800 bg-[#FCE4D4]/55 dark:bg-zinc-900 p-4 text-xs text-zinc-700 dark:text-zinc-300">
        Inspired by <strong>Foney Fonts (avark.agency)</strong>: Each studio wordmark has one
        authentic design and one sneaky &ldquo;Foney&rdquo; imposter with altered weight, spacing, or
        letterform style. Spot the real one!
      </div>

      <div className="space-y-4">
        {FONEY_FONT_ROUNDS.map((round, idx) => {
          const picked = answers[round.id];
          return (
            <div
              key={round.id}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge tone="amber">0{idx + 1}.</Badge>
                  <span className="text-sm font-bold">{round.brandBrief}</span>
                </div>
                <span className="text-xs text-zinc-400">{round.category}</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {(["A", "B"] as const).map((side) => {
                  const spec = side === "A" ? round.optionA : round.optionB;
                  const isSelected = picked === side;
                  return (
                    <button
                      key={side}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [round.id]: side }))}
                      className={`group relative flex min-h-[112px] flex-col items-center justify-center rounded-2xl border-2 p-5 transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#F47A42] bg-[#F47A42]/6 shadow-sm"
                          : "border-zinc-200 dark:border-zinc-800 bg-[#F4F5F7] dark:bg-zinc-900 hover:border-zinc-400"
                      }`}
                    >
                      <span className="absolute left-3 top-2.5 text-[10px] font-bold uppercase text-zinc-400">
                        Specimen {side}
                      </span>
                      {isSelected && (
                        <CheckCircle2 className="absolute right-3 top-2.5 h-4 w-4 text-[#F47A42]" />
                      )}
                      <span className={`text-2xl sm:text-3xl ${spec.className}`}>
                        {round.wordmark}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          loading={submitting}
          disabled={Object.keys(answers).length < FONEY_FONT_ROUNDS.length}
          size="lg"
        >
          <Sparkles className="h-4 w-4" /> Verify Font Eye
        </Button>
      </div>
    </form>
  );
}
