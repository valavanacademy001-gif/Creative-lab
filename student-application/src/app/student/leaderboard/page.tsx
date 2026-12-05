import Link from "next/link";
import { Trophy, TrendingUp, ShieldCheck, Crown } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_LEADERBOARD, PREVIEW_STUDENT_PROFILE } from "@/lib/preview/ui-preview-data";
import { Badge, Card, EmptyState } from "@/components/ui/DesignSystem";

export default async function StudentLeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const activeTab = ["weekly", "monthly", "all_time", "most_improved"].includes(tab || "")
    ? (tab as "weekly" | "monthly" | "all_time" | "most_improved")
    : "weekly";

  const auth = await getAuthContext();
  let list: Array<Record<string, unknown>> = [];
  let myId = PREVIEW_STUDENT_PROFILE.id;

  if (!auth.configured) {
    list =
      activeTab === "most_improved"
        ? [...PREVIEW_LEADERBOARD].sort((a, b) => b.improvement_delta - a.improvement_delta)
        : activeTab === "all_time"
          ? [...PREVIEW_LEADERBOARD].sort((a, b) => b.total_xp - a.total_xp)
          : PREVIEW_LEADERBOARD;
  } else if (auth.profile) {
    myId = auth.profile.id;
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const { data: rows } =
      activeTab === "most_improved"
        ? await supabase.rpc("get_most_improved_leaderboard", { p_batch_id: null, p_limit: 50 })
        : await supabase.rpc("get_leaderboard", {
            p_period: activeTab,
            p_batch_id: null,
            p_limit: 50,
          });
    list = Array.isArray(rows) ? rows : [];
  }

  const top3 = list.slice(0, 3);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Trophy className="h-6 w-6 text-[#DCF966]" /> Creative Lab Leaderboards
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Rankings are computed solely from verified server-side XP transactions.
          </p>
        </div>

        <Badge tone="emerald">
          <ShieldCheck className="h-3.5 w-3.5" /> Anti-Abuse Verified
        </Badge>
      </div>

      {/* Period Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "weekly", label: "Weekly Leaderboard" },
          { key: "monthly", label: "Monthly Leaderboard" },
          { key: "all_time", label: "All-Time Leaderboard" },
          { key: "most_improved", label: "Most Improved" },
        ].map((t) => (
          <Link
            key={t.key}
            href={`/student/leaderboard?tab=${t.key}`}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              activeTab === t.key
                ? "bg-[#F47A42] text-white"
                : "border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {/* Top 3 Podium */}
      {top3.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {top3.map((row, idx) => {
            const isFirst = idx === 0;
            return (
              <Card
                key={String(row.student_id)}
                className={
                  isFirst
                    ? "border-[#DCF966] bg-[#DCF966]/20"
                    : idx === 1
                      ? "border-[#F5CDB4] bg-[#FCE4D4]/55 dark:bg-zinc-900"
                      : "border-[#F47A42]/30 bg-[#F47A42]/6"
                }
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg font-extrabold">#{idx + 1}</span>
                  {isFirst && <Crown className="h-5 w-5 text-[#F47A42]" />}
                </div>
                <div className="mt-2 font-display text-lg font-bold">
                  {String(row.display_name)}
                </div>
                <div className="text-xs text-zinc-500">
                  Lvl {String(row.level_number ?? 1)} · {String(row.level_name ?? "Explorer")}
                </div>
                <div className="mt-3 font-display text-xl font-extrabold text-[#F47A42]">
                  {activeTab === "most_improved"
                    ? `+${Number(row.improvement_delta ?? 0).toLocaleString()} XP`
                    : `${Number(activeTab === "all_time" ? row.total_xp ?? row.period_xp ?? 0 : row.period_xp ?? 0).toLocaleString()} XP`}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {list.length > 0 ? (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Creative Explorer</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3 text-right">
                  {activeTab === "most_improved" ? "7-Day Growth" : "Verified XP"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {list.map((row, idx) => {
                const isMe = row.student_id === myId;
                return (
                  <tr
                    key={String(row.student_id)}
                    className={isMe ? "bg-[#DCF966]/18 font-semibold" : ""}
                  >
                    <td className="px-4 py-3 font-display font-bold">#{idx + 1}</td>
                    <td className="px-4 py-3">
                      {String(row.display_name)}{" "}
                      {isMe && <Badge tone="indigo">You</Badge>}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {row.level_name ? `Lvl ${row.level_number} · ${row.level_name}` : "Student"}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#F47A42]">
                      {activeTab === "most_improved" ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600">
                          <TrendingUp className="h-3.5 w-3.5" />+
                          {Number(row.improvement_delta ?? 0).toLocaleString()} XP
                        </span>
                      ) : (
                        `${Number(activeTab === "all_time" ? row.total_xp ?? row.period_xp ?? 0 : row.period_xp ?? 0).toLocaleString()} XP`
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : (
        <EmptyState
          title="No Leaderboard Activity Yet"
          description="Once students earn verified XP from games or missions, rankings appear automatically."
        />
      )}
    </div>
  );
}
