import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_BATCHES, PREVIEW_TRAINER_PROFILE } from "@/lib/preview/ui-preview-data";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";

export default async function AdminTrainersPage() {
  const auth = await getAuthContext();

  if (!auth.configured) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Trainer Management</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Create trainer accounts and assign them to Creative Mastery batches.
          </p>
        </div>
        <AdminUsersClient
          roleTarget="trainer"
          users={[PREVIEW_TRAINER_PROFILE]}
          batches={PREVIEW_BATCHES}
        />
      </div>
    );
  }

  if (!auth.profile) return null;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [{ data: trainers }, { data: batches }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, display_name, email, role, student_mode, status")
      .eq("role", "trainer")
      .order("created_at", { ascending: false }),
    supabase.from("batches").select("id, name, code").eq("is_active", true),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Trainer Management</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Create trainer accounts and assign them to Creative Mastery batches.
        </p>
      </div>
      <AdminUsersClient roleTarget="trainer" users={trainers ?? []} batches={batches ?? []} />
    </div>
  );
}
