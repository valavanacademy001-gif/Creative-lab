import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { GAME_REGISTRY, getRegisteredGameBySlug, isParkedGameSlug } from "@/lib/game-engine/registry";
import { GameEngineShell } from "@/components/games/GameEngineShell";
import type { GameRegistryItem } from "@/lib/game-engine/types";

// Pre-render every built-in game (required for the static GitHub Pages demo).
// Games that exist only in the database are still rendered on demand by the server.
export function generateStaticParams() {
  return GAME_REGISTRY.map((g) => ({ slug: g.slug }));
}

export default async function PlayGamePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (isParkedGameSlug(slug)) {
    notFound();
  }
  const configured = isSupabaseConfigured();
  const supabase = configured ? await createServerSupabaseClient() : null;

  const { data: dbGame } = supabase
    ? await supabase.from("games").select("*").eq("slug", slug).maybeSingle()
    : { data: null };

  const registered = getRegisteredGameBySlug(slug);

  if (!registered && !dbGame) {
    notFound();
  }

  const gameSpec: GameRegistryItem = registered ?? {
    slug: dbGame!.slug,
    title: dbGame!.title,
    description: dbGame!.description,
    category: dbGame!.category,
    templateType: dbGame!.template_type,
    skillMapping: dbGame!.skill_mapping ?? ["imagination"],
    instructions: dbGame!.instructions,
    baseXp: dbGame!.base_xp,
    evaluationMode: dbGame!.evaluation_mode,
    timeLimitsSeconds: {
      beginner: (dbGame!.estimated_minutes ?? 5) * 60,
      intermediate: Math.max(60, (dbGame!.estimated_minutes ?? 5) * 45),
      advanced: Math.max(45, (dbGame!.estimated_minutes ?? 5) * 30),
    },
  };

  return <GameEngineShell game={gameSpec} gameDbId={dbGame?.id ?? null} previewMode={!configured} />;
}
