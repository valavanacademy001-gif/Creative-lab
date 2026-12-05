import { Award, Compass, Lock, CheckCircle2 } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_ACHIEVEMENTS, PREVIEW_WORLDS } from "@/lib/preview/ui-preview-data";
import { Badge, Card } from "@/components/ui/DesignSystem";

export default async function StudentAchievementsPage() {
  const auth = await getAuthContext();
  let achList: Array<{ id: string; title: string; description: string; xp_bonus: number; unlocked: boolean }> =
    PREVIEW_ACHIEVEMENTS;
  let worlds = PREVIEW_WORLDS;
  let totalXp = 1850;

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const [{ data: allAch }, { data: unlocked }, { data: dbWorlds }, { data: lvl }] =
      await Promise.all([
        supabase.from("achievements").select("*").eq("is_active", true).order("xp_bonus"),
        supabase.from("student_achievements").select("*").eq("student_id", auth.profile.id),
        supabase.from("learning_resources").select("*").order("world_number"),
        supabase
          .from("student_levels")
          .select("total_xp")
          .eq("student_id", auth.profile.id)
          .maybeSingle(),
      ]);

    const unlockedSet = new Set((unlocked ?? []).map((u) => u.achievement_id));
    achList = (allAch ?? []).map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      xp_bonus: a.xp_bonus,
      unlocked: unlockedSet.has(a.id),
    }));
    worlds = dbWorlds ?? [];
    totalXp = lvl?.total_xp ?? 0;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Award className="h-6 w-6 text-[#DCF966]" /> Achievements &amp; Creative Quest Map
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Unlock academy badges automatically as your verified XP, streaks, and mastery grow.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {achList.map((a) => (
          <Card
            key={a.id}
            className={
              a.unlocked
                ? "border-[#DCF966] bg-[#DCF966]/14"
                : "opacity-75"
            }
          >
            <div className="flex items-center justify-between">
              <Badge tone={a.unlocked ? "emerald" : "neutral"}>
                {a.unlocked ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Unlocked
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" /> Locked
                  </>
                )}
              </Badge>
              <span className="text-xs font-extrabold text-[#F47A42]">+{a.xp_bonus} Bonus XP</span>
            </div>
            <h2 className="mt-3 font-bold">{a.title}</h2>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{a.description}</p>
          </Card>
        ))}
      </div>

      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold flex items-center gap-2">
          <Compass className="h-5 w-5 text-[#F47A42]" /> Creative Quest Map (6 Worlds)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {worlds.map((w) => {
            const isUnlocked = totalXp >= w.required_xp;
            return (
              <Card
                key={w.id}
                className={
                  isUnlocked
                    ? "border-[#F47A42]/40 bg-white dark:bg-zinc-900"
                    : "opacity-70 bg-[#FCE4D4]/35 dark:bg-zinc-900/50"
                }
              >
                <div className="flex items-center justify-between">
                  <Badge tone={isUnlocked ? "indigo" : "neutral"}>World 0{w.world_number}</Badge>
                  <span className="text-xs font-semibold text-zinc-500">
                    {isUnlocked ? "Unlocked" : `Requires ${w.required_xp.toLocaleString()} XP`}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold">{w.world_title}</h3>
                <div className="text-xs font-bold text-[#F47A42]">{w.title}</div>
                <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">{w.description}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
