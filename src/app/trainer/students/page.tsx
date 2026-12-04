import { Users } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_LEADERBOARD } from "@/lib/preview/ui-preview-data";
import { Badge, Card, EmptyState } from "@/components/ui/DesignSystem";

export default async function TrainerStudentsPage() {
  const auth = await getAuthContext();
  let rows: Array<{
    id: string;
    full_name: string;
    mode: string;
    level: number;
    level_name: string;
    total_xp: number;
  }> = PREVIEW_LEADERBOARD.map((s, idx) => ({
    id: s.student_id,
    full_name: s.display_name,
    mode: idx % 2 === 0 ? "hybrid" : "offline",
    level: s.level_number,
    level_name: s.level_name,
    total_xp: s.total_xp,
  }));

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const { data: students } = await supabase
      .from("profiles")
      .select("id, full_name, student_mode, student_levels(total_xp, current_level, level_name)")
      .eq("role", "student")
      .order("display_name");

    rows = (students ?? []).map((s) => {
      const lvl = Array.isArray(s.student_levels) ? s.student_levels[0] : s.student_levels;
      return {
        id: s.id,
        full_name: s.full_name,
        mode: s.student_mode,
        level: lvl?.current_level ?? 1,
        level_name: lvl?.level_name ?? "Observer",
        total_xp: lvl?.total_xp ?? 0,
      };
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="font-display text-2xl font-bold flex items-center gap-2">
        <Users className="h-6 w-6 text-[#F47A42]" /> Students Progress Monitor
      </h1>
      {rows.length > 0 ? (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3 text-right">Verified XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-semibold">{s.full_name}</td>
                  <td className="px-4 py-3">
                    <Badge tone="sky">{s.mode}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    Lvl {s.level} · {s.level_name}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#F47A42]">
                    {s.total_xp.toLocaleString()} XP
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <EmptyState title="No Students Found" description="Students assigned to your batches will appear here." />
      )}
    </div>
  );
}
