"use client";

import React, { useState } from "react";
import { Shuffle, Sparkles } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { Button } from "@/components/ui/DesignSystem";

const WORD_PAIRS: Record<"beginner" | "intermediate" | "advanced", Array<[string, string]>> = {
  beginner: [
    ["Elephant", "Internet"],
    ["Umbrella", "Podcast"],
    ["Bicycle", "Bakery"],
    ["Cloud", "Backpack"],
  ],
  intermediate: [
    ["Volcano", "Typography"],
    ["Submarine", "Origami"],
    ["Compass", "Street Food"],
    ["Telescope", "Sneakers"],
  ],
  advanced: [
    ["Photosynthesis", "Architecture"],
    ["Echo", "Micro-Finance"],
    ["Glacier", "User Interface"],
    ["Metronome", "Urban Farming"],
  ],
};

const CREATIVE_ANGLES = [
  "Product Invention",
  "Social Campaign",
  "Visual Metaphor",
  "Interactive Experience",
  "Story World",
];

export function WordConnectGame({
  difficulty,
  onSubmitAttempt,
  submitting,
}: GameComponentProps) {
  const pool = WORD_PAIRS[difficulty];
  const [pairIdx, setPairIdx] = useState(0);
  const [wordA, wordB] = pool[pairIdx % pool.length];
  const [angle, setAngle] = useState(CREATIVE_ANGLES[0]);
  const [conceptTitle, setConceptTitle] = useState("");
  const [explanation, setExplanation] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({
      wordA,
      wordB,
      angle,
      conceptTitle,
      explanation,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-[#F5CDB4] dark:border-zinc-800 bg-[#FCE4D4]/65 dark:bg-zinc-900 p-6">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="rounded-2xl bg-white dark:bg-zinc-950 px-6 py-4 text-center shadow-xs border border-zinc-200 dark:border-zinc-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Anchor Word 1
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#F47A42]">
              {wordA}
            </div>
          </div>

          <span className="text-xl font-bold text-zinc-400">+</span>

          <div className="rounded-2xl bg-white dark:bg-zinc-950 px-6 py-4 text-center shadow-xs border border-zinc-200 dark:border-zinc-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Anchor Word 2
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#18181B] dark:text-[#DCF966]">
              {wordB}
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setPairIdx((i) => (i + 1) % pool.length)}
        >
          <Shuffle className="h-3.5 w-3.5" /> Shuffle Pair
        </Button>
      </div>

      <div>
        <div className="mb-2 text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
          Creative Angle
        </div>
        <div className="flex flex-wrap gap-2">
          {CREATIVE_ANGLES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setAngle(item)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                angle === item
                  ? "bg-[#F47A42] text-white"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
          Concept Title
        </label>
        <input
          type="text"
          required
          minLength={4}
          value={conceptTitle}
          onChange={(e) => setConceptTitle(e.target.value)}
          placeholder={`e.g., MemoryNet — An ${wordA.toLowerCase()}-inspired ${wordB.toLowerCase()}...`}
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
          How do {wordA} and {wordB} connect? (Min 40 characters)
        </label>
        <textarea
          required
          minLength={40}
          rows={4}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="Describe your original idea, who it helps, and why the combination works..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-sm"
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={submitting} size="lg">
          <Sparkles className="h-4 w-4" /> Submit Word Connection
        </Button>
      </div>
    </form>
  );
}
