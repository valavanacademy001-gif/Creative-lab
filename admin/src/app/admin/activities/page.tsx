import { BookOpen } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_MISSIONS } from "@/lib/preview/ui-preview-data";
import { Badge, Card, EmptyState } from "@/components/ui/DesignSystem";

export default async function AdminActivitiesPage() {
  const auth = await getAuthContext();
  let activities: Array<{ id: string; title: string; description: string; template_type: string; xp_reward: number }> =
    PREVIEW_MISSIONS.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      template_type: m.category,
      xp_reward: m.xp_reward,
    }));

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const { data } = await supabase
      .from("activities")
      .select("*")
      .order("created_at", { ascending: false });
    activities = data ?? [];
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="font-display text-2xl font-bold flex items-center gap-2">
        <BookOpen className="h-6 w-6 text-[#F47A42]" /> Reusable Activity Templates Library
      </h1>
      {activities.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {activities.map((a) => (
            <Card key={a.id}>
              <div className="flex items-center justify-between">
                <Badge tone="indigo">{a.template_type.replace("_", " ")}</Badge>
                <Badge tone="amber">+{a.xp_reward} XP</Badge>
              </div>
              <h2 className="mt-3 font-bold">{a.title}</h2>
              <p className="mt-1 text-xs text-slate-500">{a.description}</p>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No Custom Activities Yet"
          description="Use Challenge Builder to create reusable database-driven activity templates."
        />
      )}
    </div>
  );
}
