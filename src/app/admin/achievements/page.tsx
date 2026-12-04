import { Award } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_ACHIEVEMENTS } from "@/lib/preview/ui-preview-data";
import { Badge, Card } from "@/components/ui/DesignSystem";

export default async function AdminAchievementsPage() {
  const auth = await getAuthContext();
  let achievements: Array<{
    id: string;
    code: string;
    title: string;
    description: string;
    xp_bonus: number;
    unlock_condition: Record<string, unknown>;
  }> = PREVIEW_ACHIEVEMENTS;

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const { data } = await supabase.from("achievements").select("*").order("xp_bonus");
    achievements = data ?? [];
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="font-display text-2xl font-bold flex items-center gap-2">
        <Award className="h-6 w-6 text-[#F47A42]" /> Achievements & Rewards Configuration
      </h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {achievements.map((a) => (
          <Card key={a.id}>
            <div className="flex items-center justify-between">
              <Badge tone="indigo">{a.code}</Badge>
              <Badge tone="amber">+{a.xp_bonus} XP</Badge>
            </div>
            <h2 className="mt-3 font-bold">{a.title}</h2>
            <p className="mt-1 text-xs text-slate-500">{a.description}</p>
            <div className="mt-3 rounded-lg bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 font-mono text-[11px]">
              {JSON.stringify(a.unlock_condition)}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
