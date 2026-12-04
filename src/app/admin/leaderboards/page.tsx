import { Trophy } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_LEADERBOARD } from "@/lib/preview/ui-preview-data";
import { Card } from "@/components/ui/DesignSystem";

export default async function AdminLeaderboardsPage() {
  const auth = await getAuthContext();
  let weeklyList: Array<Record<string, unknown>> = PREVIEW_LEADERBOARD;
  let allTimeList: Array<Record<string, unknown>> = [...PREVIEW_LEADERBOARD].sort(
    (a, b) => b.total_xp - a.total_xp
  );

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const [{ data: weekly }, { data: allTime }] = await Promise.all([
      supabase.rpc("get_leaderboard", { p_period: "weekly", p_batch_id: null, p_limit: 20 }),
      supabase.rpc("get_leaderboard", { p_period: "all_time", p_batch_id: null, p_limit: 20 }),
    ]);

    weeklyList = Array.isArray(weekly) ? weekly : [];
    allTimeList = Array.isArray(allTime) ? allTime : [];
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="font-display text-2xl font-bold flex items-center gap-2">
        <Trophy className="h-6 w-6 text-[#F47A42]" /> Leaderboard Management
      </h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-bold">Weekly Top Performers</h2>
          <div className="space-y-2 text-sm">
            {weeklyList.map((r) => (
              <div key={String(r.student_id)} className="flex justify-between py-1">
                <span>
                  #{String(r.rank_position)} {String(r.display_name)}
                </span>
                <span className="font-bold text-[#F47A42]">
                  {Number(r.period_xp).toLocaleString()} XP
                </span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 font-bold">All-Time Cumulative Leaders</h2>
          <div className="space-y-2 text-sm">
            {allTimeList.map((r, i) => (
              <div key={String(r.student_id)} className="flex justify-between py-1">
                <span>
                  #{i + 1} {String(r.display_name)}
                </span>
                <span className="font-bold text-[#F47A42]">
                  {Number(r.total_xp).toLocaleString()} XP
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
