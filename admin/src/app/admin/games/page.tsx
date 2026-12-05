import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GAME_REGISTRY } from "@/lib/game-engine/registry";
import { AdminGamesClient } from "@/components/admin/AdminGamesClient";

export default async function AdminGamesPage() {
  const auth = await getAuthContext();

  if (!auth.configured) {
    const previewGames = GAME_REGISTRY.map((g) => ({
      id: g.slug,
      slug: g.slug,
      title: g.title,
      category: g.category,
      base_xp: g.baseXp,
      is_enabled: true,
      evaluation_mode: g.evaluationMode,
    }));
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Game Management</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Enable or disable games, tune XP rewards, or register new database-driven games.
          </p>
        </div>
        <AdminGamesClient games={previewGames} />
      </div>
    );
  }

  if (!auth.profile) return null;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: games } = await supabase.from("games").select("*").order("sort_order");

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Game Management</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Enable or disable games, tune XP rewards, or register new database-driven games.
        </p>
      </div>
      <AdminGamesClient games={games ?? []} />
    </div>
  );
}
