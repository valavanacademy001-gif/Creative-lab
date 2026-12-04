"use client";

import React, { useState } from "react";
import { CheckCircle2, Eye } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { CANT_UNSEE_ROUNDS } from "@/lib/game-engine/scoring";
import { Badge, Button } from "@/components/ui/DesignSystem";

function renderUiSpecimen(specimenId: string) {
  switch (specimenId) {
    case "btn-clean":
      return (
        <div className="flex items-center justify-center py-4">
          <span className="inline-flex items-center justify-center rounded-xl bg-[#F47A42] px-6 py-3 text-sm font-semibold text-white shadow-sm">
            Continue Checkout
          </span>
        </div>
      );
    case "btn-flawed":
      return (
        <div className="flex items-center justify-center py-4">
          <span className="inline-flex items-center justify-center rounded-md bg-[#F47A42] pl-7 pr-3 pt-4 pb-1.5 text-sm font-normal text-rose-100">
            Continue Checkout
          </span>
        </div>
      );
    case "card-clean":
      return (
        <div className="w-full rounded-2xl border border-zinc-200 bg-white p-4 text-left shadow-xs">
          <div className="inline-block rounded-lg bg-[#DCF966] px-2.5 py-1 text-[11px] font-bold text-[#18181B]">
            PRO STUDIO
          </div>
          <div className="mt-2.5 text-base font-bold text-zinc-900">Design Sprint Pass</div>
          <div className="mt-1 text-xs text-zinc-500">Consistent 16px outer & 8px inner radius</div>
        </div>
      );
    case "card-flawed":
      return (
        <div className="w-full rounded-[24px] border border-zinc-300 bg-white pt-2 pb-6 pl-6 pr-2 text-left">
          <div className="inline-block rounded-none bg-[#DCF966] px-2 py-1 text-[11px] font-bold text-[#18181B]">
            PRO STUDIO
          </div>
          <div className="mt-1 text-base font-bold text-zinc-900">Design Sprint Pass</div>
          <div className="mt-3 text-xs text-zinc-400">Uneven padding & clashing square badge radius</div>
        </div>
      );
    case "alert-clean":
      return (
        <div className="flex items-center gap-3 rounded-xl border border-amber-300 bg-[#DCF966] px-4 py-3 text-left text-xs font-semibold text-[#18181B]">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#18181B] text-[#DCF966]">
            !
          </span>
          <span>Save your artwork before switching difficulty levels.</span>
        </div>
      );
    case "alert-flawed":
      return (
        <div className="flex items-start gap-2 rounded-xl bg-[#FDE047] px-4 py-3 text-left text-xs font-medium text-white">
          <span className="mt-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yellow-200 text-white">
            !
          </span>
          <span>Save your artwork before switching difficulty levels.</span>
        </div>
      );
    case "row-clean":
      return (
        <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-4 py-3 text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F47A42] text-xs font-bold text-white">
              AK
            </div>
            <div>
              <div className="text-sm font-bold text-zinc-900">Aarav Karthik</div>
              <div className="text-xs text-zinc-500">Level 03 · Explorer</div>
            </div>
          </div>
          <span className="rounded-full bg-[#FCE4D4] px-2.5 py-1 text-xs font-bold text-[#18181B]">
            1,850 XP
          </span>
        </div>
      );
    default:
      return (
        <div className="flex items-end justify-between rounded-xl border border-zinc-200 bg-white px-4 py-3 text-left">
          <div className="flex items-start gap-1.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F47A42] text-xs font-bold text-white">
              AK
            </div>
            <div>
              <div className="text-xs font-normal text-zinc-400">Aarav Karthik</div>
              <div className="text-sm font-extrabold text-zinc-900">Level 03 · Explorer</div>
            </div>
          </div>
          <span className="-mt-3 rounded-sm bg-[#FCE4D4] px-2 py-0.5 text-[10px] text-zinc-500">
            1,850 XP
          </span>
        </div>
      );
  }
}

export function CantUnseeUiGame({ onSubmitAttempt, submitting }: GameComponentProps) {
  const [answers, setAnswers] = useState<Record<string, "A" | "B">>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({ answers });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-[#F5CDB4] dark:border-zinc-800 bg-[#FCE4D4]/55 dark:bg-zinc-900 p-4 text-xs text-zinc-700 dark:text-zinc-300">
        Inspired by <strong>Can&apos;t Unsee (uxbundle-design)</strong>: Compare both UI
        components closely—check padding balance, nested corner radii, alignment, and accessible
        contrast. Pick the cleaner UI!
      </div>

      <div className="space-y-4">
        {CANT_UNSEE_ROUNDS.map((round, idx) => {
          const picked = answers[round.id];
          return (
            <div
              key={round.id}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5"
            >
              <div className="mb-3 flex items-center gap-2">
                <Badge tone="amber">0{idx + 1}.</Badge>
                <span className="text-sm font-bold">{round.prompt}</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {(["A", "B"] as const).map((side) => {
                  const specId = side === "A" ? round.specimenA : round.specimenB;
                  const isSelected = picked === side;
                  return (
                    <button
                      key={side}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [round.id]: side }))}
                      className={`relative flex flex-col justify-center rounded-2xl border-2 p-5 transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#F47A42] bg-[#F47A42]/6 shadow-sm"
                          : "border-zinc-200 dark:border-zinc-800 bg-[#F4F5F7] dark:bg-zinc-900 hover:border-zinc-400"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase text-zinc-400">
                        <span>Interface {side}</span>
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-[#F47A42]" />}
                      </div>
                      {renderUiSpecimen(specId)}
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
          disabled={Object.keys(answers).length < CANT_UNSEE_ROUNDS.length}
          size="lg"
        >
          <Eye className="h-4 w-4" /> Submit UI Craft Check
        </Button>
      </div>
    </form>
  );
}
