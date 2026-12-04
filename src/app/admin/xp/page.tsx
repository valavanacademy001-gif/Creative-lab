import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_LEADERBOARD, PREVIEW_XP_LEDGER } from "@/lib/preview/ui-preview-data";
import { AdminXpClient } from "@/components/admin/AdminXpClient";

export default async function AdminXpPage() {
  const auth = await getAuthContext();

  if (!auth.configured) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">XP Management & Transaction Ledger</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            All XP awards are immutable ledger records verified server-side.
          </p>
        </div>
        <AdminXpClient
          students={PREVIEW_LEADERBOARD.map((s) => ({ id: s.student_id, full_name: s.display_name }))}
          transactions={PREVIEW_XP_LEDGER}
        />
      </div>
    );
  }

  if (!auth.profile) return null;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [{ data: students }, { data: txs }] = await Promise.all([
    supabase.from("profiles").select("id, full_name").eq("role", "student").order("full_name"),
    supabase
      .from("xp_transactions")
      .select("id, amount, source_type, description, created_at, profiles(full_name)")
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const formatted = (txs ?? []).map((t) => {
    const p = Array.isArray(t.profiles) ? t.profiles[0] : t.profiles;
    return {
      id: t.id,
      studentName: p?.full_name ?? "Student",
      amount: t.amount,
      source_type: t.source_type,
      description: t.description,
      created_at: t.created_at,
    };
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">XP Management & Transaction Ledger</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          All XP awards are immutable ledger records verified server-side.
        </p>
      </div>
      <AdminXpClient students={students ?? []} transactions={formatted} />
    </div>
  );
}
