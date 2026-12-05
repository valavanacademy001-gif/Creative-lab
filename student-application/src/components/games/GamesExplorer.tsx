"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GamesAccordionStack, type GameShowcaseItem } from "@/components/games/GamesAccordionStack";

/**
 * Category chips + card deck. The ?category= filter is read in the browser so the
 * page can also be exported as static HTML (GitHub Pages demo).
 */
export function GamesExplorer({ games }: { games: GameShowcaseItem[] }) {
  const category = useSearchParams().get("category") ?? undefined;

  const categories = Array.from(new Set(games.map((g) => g.category)));
  const filtered = category ? games.filter((g) => g.category === category) : games;

  return (
    <>
      {/* Pinned Games Title & Category Filter Bar */}
      <div className="relative z-20 space-y-3 border-b border-zinc-200/60 pb-3 dark:border-zinc-800/60">
        <div>
          <h1 className="font-display text-2xl font-bold">Explore Creative Games</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Train observation, lateral thinking, visual perception, typography, and UI craft.
          </p>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap gap-2">
          <Link
            href="/student/games"
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              !category
                ? "bg-[#111113] text-[#E7FA8C] dark:bg-[#E7FA8C] dark:text-[#111113]"
                : "border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 shadow-2xs hover:bg-[#FCE4D4]/50"
            }`}
          >
            All Games ({games.length})
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/student/games?category=${cat}`}
              className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition-colors ${
                category === cat
                  ? "bg-[#111113] text-[#E7FA8C] dark:bg-[#E7FA8C] dark:text-[#111113]"
                  : "border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 shadow-2xs hover:bg-[#FCE4D4]/50"
              }`}
            >
              {cat.replace("_", " ")}
            </Link>
          ))}
        </div>
      </div>

      <GamesAccordionStack games={filtered} />
    </>
  );
}
