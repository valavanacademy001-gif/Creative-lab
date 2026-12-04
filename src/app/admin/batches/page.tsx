import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_BATCHES, PREVIEW_TRAINER_PROFILE } from "@/lib/preview/ui-preview-data";
import { AdminBatchesClient } from "@/components/admin/AdminBatchesClient";

export default async function AdminBatchesPage() {
  const auth = await getAuthContext();

  if (!auth.configured) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Batch Management</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Create offline, online, and hybrid cohorts and assign trainers.
          </p>
        </div>
        <AdminBatchesClient
          batches={PREVIEW_BATCHES}
          trainers={[{ id: PREVIEW_TRAINER_PROFILE.id, full_name: PREVIEW_TRAINER_PROFILE.full_name }]}
        />
      </div>
    );
  }

  if (!auth.profile) return null;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [{ data: batches }, { data: trainers }] = await Promise.all([
    supabase.from("batches").select("*").order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name").eq("role", "trainer").eq("status", "active"),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Batch Management</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Create offline, online, and hybrid cohorts and assign trainers.
        </p>
      </div>
      <AdminBatchesClient batches={batches ?? []} trainers={trainers ?? []} />
    </div>
  );
}
