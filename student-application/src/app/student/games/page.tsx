import { Suspense } from "react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { GAME_REGISTRY, isParkedGameSlug } from "@/lib/game-engine/registry";
import { GamesExplorer } from "@/components/games/GamesExplorer";

export default async function ExploreGamesPage() {
  const configured = isSupabaseConfigured();

  const supabase = configured ? await createServerSupabaseClient() : null;
  const { data: dbGames } = supabase
    ? await supabase.from("games").select("*").eq("is_enabled", true).order("sort_order")
    : { data: [] };

  // Parked games stay hidden even if they are still enabled in the database
  const liveDbGames = (dbGames ?? []).filter((g) => !isParkedGameSlug(g.slug));

  const allGames =
    liveDbGames.length > 0
      ? liveDbGames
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

  const games = allGames.map((g) => ({
    id: String(g.id),
    slug: g.slug,
    title: g.title,
    description: g.description,
    category: String(g.category),
    base_xp: g.base_xp,
    estimated_minutes: g.estimated_minutes,
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Category filter is read client-side (?category=) */}
      <Suspense fallback={null}>
        <GamesExplorer games={games} />
      </Suspense>
    </div>
  );
}
