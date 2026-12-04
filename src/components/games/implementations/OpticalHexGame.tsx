"use client";

import React, { useState } from "react";
import { Crosshair } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { OPTICAL_HEX_CHALLENGES } from "@/lib/game-engine/scoring";
import { Badge, Button } from "@/components/ui/DesignSystem";

export function OpticalHexGame({ onSubmitAttempt, submitting }: GameComponentProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({ answers });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-[#F5CDB4] dark:border-zinc-800 bg-[#FCE4D4]/55 dark:bg-zinc-900 p-4 text-xs text-zinc-700 dark:text-zinc-300">
        Inspired by <strong>It&apos;s Centred That</strong> &amp; <strong>Hex Invaders</strong>:
        Sharpen your optical alignment judgement and hexadecimal colour eye!
      </div>

      <div className="space-y-5">
        {OPTICAL_HEX_CHALLENGES.map((item, idx) => {
          const selected = answers[item.id];
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5"
            >
              <div className="mb-3 flex items-center gap-2">
                <Badge tone="amber">0{idx + 1}.</Badge>
                <span className="text-sm font-bold">{item.prompt}</span>
              </div>

              {item.kind === "optical_center" && (
                <div className="mb-4 flex justify-center rounded-2xl bg-[#F4F5F7] dark:bg-zinc-900 p-6">
                  {item.visual === "circle_off" ? (
                    <div className="relative flex h-36 w-36 items-center justify-center rounded-2xl border-2 border-zinc-300 bg-white">
                      <div
                        className="h-5 w-5 rounded-full bg-[#F47A42]"
                        style={{ transform: "translate(9px, -6px)" }}
                      />
                    </div>
                  ) : (
                    <div className="relative flex h-36 w-36 items-center justify-center rounded-full bg-[#18181B]">
                      <svg
                        viewBox="0 0 24 24"
                        className="h-12 w-12 fill-[#DCF966]"
                        style={{ transform: "translateX(3px)" }}
                      >
                        <polygon points="5,3 20,12 5,21" />
                      </svg>
                    </div>
                  )}
                </div>
              )}

              {item.kind === "hex_match" && (
                <div className="mb-4 flex items-center justify-center rounded-2xl bg-[#18181B] px-6 py-4">
                  <span className="font-mono text-2xl font-extrabold tracking-wider text-[#DCF966]">
                    {item.targetHex}
                  </span>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {item.options.map((opt, oIdx) => {
                  const isSel = selected === oIdx;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: oIdx }))}
                      className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition-all cursor-pointer ${
                        isSel
                          ? "border-[#F47A42] bg-[#F47A42]/8"
                          : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                      }`}
                    >
                      {opt.swatchHex && (
                        <span
                          className="h-7 w-7 shrink-0 rounded-lg border border-zinc-300"
                          style={{ backgroundColor: opt.swatchHex }}
                        />
                      )}
                      <span>{opt.label}</span>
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
          disabled={Object.keys(answers).length < OPTICAL_HEX_CHALLENGES.length}
          size="lg"
        >
          <Crosshair className="h-4 w-4" /> Submit Precision Check
        </Button>
      </div>
    </form>
  );
}
