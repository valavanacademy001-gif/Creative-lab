import { Swords } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Badge, Card, EmptyState } from "@/components/ui/DesignSystem";

const PREVIEW_COMPETITIONS = [
  {
    id: "c-1",
    title: "Weekly Typography Clash: Expressive Posters",
    description: "One-versus-one 20-minute poster hierarchy sprint judged on contrast and voice.",
    competition_type: "one_vs_one",
    lifecycle_state: "active",
  },
  {
    id: "c-2",
    title: "Cohort Alpha vs Weekend Thinkers — Packaging Redesign",
    description: "Batch team challenge to redesign zero-waste street-food packaging.",
    competition_type: "batch",
    lifecycle_state: "registration",
  },
];

export default async function TrainerCompetitionsPage() {
  const auth = await getAuthContext();
  let comps = PREVIEW_COMPETITIONS;

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const { data } = await supabase
      .from("competitions")
      .select("*")
      .order("created_at", { ascending: false });
    comps = data ?? [];
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="font-display text-2xl font-bold flex items-center gap-2">
        <Swords className="h-6 w-6 text-[#F47A42]" /> Creative Battle Arena & Batch Competitions
      </h1>
      {comps.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {comps.map((c) => (
            <Card key={c.id}>
              <div className="flex items-center justify-between">
                <Badge tone="indigo">{c.competition_type.replace("_", " ")}</Badge>
                <Badge tone="amber">{c.lifecycle_state.replace("_", " ")}</Badge>
              </div>
              <h2 className="mt-3 font-bold text-lg">{c.title}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{c.description}</p>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Creative Battle Arena Ready"
          description="Competition lifecycle (Draft -> Published -> Registration -> Active -> Submission Closed -> Judging -> Results Published) is backed by the database schema."
        />
      )}
    </div>
  );
}
