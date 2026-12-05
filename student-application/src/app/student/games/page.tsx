import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { GAME_REGISTRY } from "@/lib/game-engine/registry";
import { GamesAccordionStack } from "@/components/games/GamesAccordionStack";

export default async function ExploreGamesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const configured = isSupabaseConfigured();

  const supabase = configured ? await createServerSupabaseClient() : null;
  const { data: dbGames } = supabase
    ? await supabase.from("games").select("*").eq("is_enabled", true).order("sort_order")
    : { data: [] };

  const allGames =
    dbGames && dbGames.length > 0
      ? dbGames
      : GAME_REGISTRY.map((g) => ({
          id: g.slug,
          slug: g.slug,
          title: g.title,
          description: g.description,
          category: g.category,
          base_xp: g.baseXp,
          estimated_minutes: Math.round(g.timeLimitsSeconds.beginner / 60),
          skill_mapping: g.skillMapping,
        }));

  const categories = Array.from(new Set(allGames.map((g) => String(g.category))));
  const filtered = category
    ? allGames.filter((g) => String(g.category) === category)
    : allGames;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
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
            All Games ({allGames.length})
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

      <GamesAccordionStack
        games={filtered.map((g) => ({
          id: String(g.id),
          slug: g.slug,
          title: g.title,
          description: g.description,
          category: String(g.category),
          base_xp: g.base_xp,
          estimated_minutes: g.estimated_minutes,
        }))}
      />
    </div>
  );
}
