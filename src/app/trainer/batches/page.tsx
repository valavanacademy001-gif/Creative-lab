import { Layers } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_BATCHES } from "@/lib/preview/ui-preview-data";
import { Badge, Card, EmptyState } from "@/components/ui/DesignSystem";

export default async function TrainerBatchesPage() {
  const auth = await getAuthContext();
  let list: Array<Record<string, unknown>> = PREVIEW_BATCHES;

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const isAdmin = auth.profile.role === "admin";
    const { data: batches } = isAdmin
      ? await supabase.from("batches").select("*, batch_members(count)").order("created_at", { ascending: false })
      : await supabase
          .from("trainer_assignments")
          .select("batches(*, batch_members(count))")
          .eq("trainer_id", auth.profile.id);

    list = (batches ?? [])
      .map((b: Record<string, unknown>) =>
        b.batches ? (Array.isArray(b.batches) ? b.batches[0] : b.batches) : b
      )
      .filter(Boolean) as Array<Record<string, unknown>>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="font-display text-2xl font-bold flex items-center gap-2">
        <Layers className="h-6 w-6 text-[#F47A42]" /> My Assigned Batches
      </h1>
      {list.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((b) => (
            <Card key={String(b.id)}>
              <div className="flex items-center justify-between">
                <Badge tone="sky">{String(b.code)}</Badge>
                <Badge tone="indigo">{String(b.mode)}</Badge>
              </div>
              <h2 className="mt-3 font-display text-lg font-bold">{String(b.name)}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {String(b.description || "Creative Mastery Cohort")}
              </p>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No Assigned Batches" description="An admin can assign batches to your trainer profile." />
      )}
    </div>
  );
}
