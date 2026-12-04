import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_BATCHES, PREVIEW_LEADERBOARD } from "@/lib/preview/ui-preview-data";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";

export default async function AdminStudentsPage() {
  const auth = await getAuthContext();

  if (!auth.configured) {
    const previewUsers = PREVIEW_LEADERBOARD.map((s, idx) => ({
      id: s.student_id,
      full_name: s.display_name,
      display_name: s.display_name,
      email: `${s.display_name.toLowerCase().replace(/\s+/g, ".")}@valavan.academy`,
      role: "student",
      student_mode: idx % 2 === 0 ? "hybrid" : "offline",
      status: "active",
      total_xp: s.total_xp,
    }));
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Student Management</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Provision student accounts, assign offline/online modes, and manage batch placement.
          </p>
        </div>
        <AdminUsersClient roleTarget="student" users={previewUsers} batches={PREVIEW_BATCHES} />
      </div>
    );
  }

  if (!auth.profile) return null;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [{ data: students }, { data: batches }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, display_name, email, role, student_mode, status, student_levels(total_xp)")
      .eq("role", "student")
      .order("created_at", { ascending: false }),
    supabase.from("batches").select("id, name, code").eq("is_active", true),
  ]);

  const rows = (students ?? []).map((s) => {
    const lvl = Array.isArray(s.student_levels) ? s.student_levels[0] : s.student_levels;
    return { ...s, total_xp: lvl?.total_xp ?? 0 };
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Student Management</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Provision student accounts, assign offline/online modes, and manage batch placement.
        </p>
      </div>
      <AdminUsersClient roleTarget="student" users={rows} batches={batches ?? []} />
    </div>
  );
}
