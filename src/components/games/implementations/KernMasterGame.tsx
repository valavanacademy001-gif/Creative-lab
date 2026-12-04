"use client";

import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Lock, Type } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { KERN_MASTER_WORDS } from "@/lib/game-engine/scoring";
import { Badge, Button } from "@/components/ui/DesignSystem";

export function KernMasterGame({ onSubmitAttempt, submitting }: GameComponentProps) {
  const [offsets, setOffsets] = useState<Record<string, number[]>>(() =>
    Object.fromEntries(
      KERN_MASTER_WORDS.map((w) => [w.id, [...w.initialOffsets]])
    )
  );
  const [selectedLetter, setSelectedLetter] = useState<Record<string, number>>(() =>
    Object.fromEntries(KERN_MASTER_WORDS.map((w) => [w.id, 1]))
  );

  function nudgeLetter(wordId: string, letterIndex: number, delta: number) {
    setOffsets((prev) => {
      const current = [...prev[wordId]];
      const nextVal = Math.max(-36, Math.min(36, current[letterIndex] + delta));
      current[letterIndex] = nextVal;
      return { ...prev, [wordId]: current };
    });
  }

  function setLetterOffset(wordId: string, letterIndex: number, val: number) {
    setOffsets((prev) => {
      const current = [...prev[wordId]];
      current[letterIndex] = Math.max(-36, Math.min(36, val));
      return { ...prev, [wordId]: current };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({ offsets });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-[#F5CDB4] dark:border-zinc-800 bg-[#FCE4D4]/55 dark:bg-zinc-900 p-4 text-xs text-zinc-700 dark:text-zinc-300">
        Inspired by <strong>Kern Type (type.method.ac)</strong>: First &amp; last letters are
        locked. Select any inner letter and adjust its horizontal spacing until the word feels
        optically balanced.
      </div>

      <div className="space-y-5">
        {KERN_MASTER_WORDS.map((item, wIdx) => {
          const letters = item.word.split("");
          const wordOffsets = offsets[item.id];
          const activeIdx = selectedLetter[item.id] ?? 1;

          return (
            <div
              key={item.id}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone="amber">0{wIdx + 1}.</Badge>
                  <span className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                    {item.fontNote}
                  </span>
                </div>
                <span className="text-xs text-zinc-400">
                  Selected: <strong>{letters[activeIdx]}</strong> ({wordOffsets[activeIdx] > 0 ? `+${wordOffsets[activeIdx]}` : wordOffsets[activeIdx]}px)
                </span>
              </div>

              {/* Typography Stage */}
              <div className="flex min-h-[120px] items-center justify-center rounded-2xl bg-[#F4F5F7] dark:bg-zinc-900 px-4 py-6 select-none">
                <div className="flex items-baseline justify-center gap-1 sm:gap-2">
                  {letters.map((ch, lIdx) => {
                    const isLocked = lIdx === 0 || lIdx === letters.length - 1;
                    const isSelected = activeIdx === lIdx;
                    return (
                      <button
                        key={`${item.id}-${lIdx}`}
                        type="button"
                        disabled={isLocked}
                        onClick={() =>
                          setSelectedLetter((prev) => ({ ...prev, [item.id]: lIdx }))
                        }
                        style={{
                          transform: `translateX(${wordOffsets[lIdx]}px)`,
                          fontFamily: item.fontFamily,
                        }}
                        className={`relative px-1 font-display text-5xl sm:text-6xl font-extrabold tracking-normal transition-transform ${
                          isLocked
                            ? "cursor-default text-zinc-400 dark:text-zinc-600"
                            : isSelected
                              ? "cursor-pointer text-[#F47A42] underline decoration-[#DCF966] decoration-4 underline-offset-8"
                              : "cursor-pointer text-[#18181B] dark:text-white hover:text-[#F47A42]"
                        }`}
                      >
                        {ch}
                        {isLocked && (
                          <Lock className="mx-auto mt-1 h-3 w-3 text-zinc-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tactile Kerning Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => nudgeLetter(item.id, activeIdx, -4)}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> 4px
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => nudgeLetter(item.id, activeIdx, -1)}
                  >
                    -1px
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => nudgeLetter(item.id, activeIdx, 1)}
                  >
                    +1px
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => nudgeLetter(item.id, activeIdx, 4)}
                  >
                    4px <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <input
                  type="range"
                  min={-36}
                  max={36}
                  value={wordOffsets[activeIdx]}
                  onChange={(e) => setLetterOffset(item.id, activeIdx, Number(e.target.value))}
                  aria-label={`Adjust kerning for ${letters[activeIdx]}`}
                  className="w-40 sm:w-56 accent-[#F47A42]"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={submitting} size="lg" variant="xp">
          <Type className="h-4 w-4" /> Check My Kerning Score
        </Button>
      </div>
    </form>
  );
}
