import Link from "next/link";
import { ClipboardCheck, Layers, QrCode, Users, ArrowRight } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  PREVIEW_BATCHES,
  PREVIEW_SUBMISSIONS,
  PREVIEW_TRAINER_PROFILE,
} from "@/lib/preview/ui-preview-data";
import { Card } from "@/components/ui/DesignSystem";

export default async function TrainerOverviewPage() {
  const auth = await getAuthContext();
  const isPreview = !auth.configured;

  let displayName = PREVIEW_TRAINER_PROFILE.display_name;
  let batchList: Array<{ id: string; name: string; code: string; mode: string }> = PREVIEW_BATCHES;
  let pendingCount = PREVIEW_SUBMISSIONS.length;
  let activeQrsCount = 1;

  if (!isPreview && auth.profile) {
    displayName = auth.profile.display_name;
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const isAdmin = auth.profile.role === "admin";
    const [{ data: batches }, { count: pendingSubs }, { count: activeQrs }] = await Promise.all([
      isAdmin
        ? supabase.from("batches").select("id, name, code, mode").eq("is_active", true)
        : supabase
            .from("trainer_assignments")
            .select("batches(id, name, code, mode)")
            .eq("trainer_id", auth.profile.id),
      supabase
        .from("mission_submissions")
        .select("id", { count: "exact", head: true })
        .in("status", ["submitted", "under_review"]),
      supabase
        .from("qr_activity_sessions")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true)
        .gt("expires_at", new Date().toISOString()),
    ]);

    batchList = (batches ?? [])
      .map((b: Record<string, unknown>) =>
        b.batches ? (Array.isArray(b.batches) ? b.batches[0] : b.batches) : b
      )
      .filter(Boolean) as Array<{ id: string; name: string; code: string; mode: string }>;
    pendingCount = pendingSubs ?? 0;
    activeQrsCount = activeQrs ?? 0;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Trainer Studio Overview</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Welcome, {displayName}. Manage batches, evaluate creative work, and host classroom QR
            sessions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/trainer/qr"
            className="inline-flex items-center gap-2 rounded-xl bg-[#F47A42] px-4 py-2 text-sm font-semibold text-white hover:bg-[#E56328]"
          >
            <QrCode className="h-4 w-4" /> Launch Classroom QR
          </Link>
          <Link
            href="/trainer/submissions"
            className="inline-flex items-center gap-2 rounded-xl bg-[#111113] px-4 py-2 text-sm font-semibold text-white hover:bg-[#F47A42]"
          >
            <ClipboardCheck className="h-4 w-4" /> Review Queue ({pendingCount})
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
            <Layers className="h-4 w-4 text-[#F47A42]" /> Assigned Batches
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold">{batchList.length}</div>
        </Card>
        <Card>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
            <ClipboardCheck className="h-4 w-4 text-[#F47A42]" /> Pending Evaluations
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold">{pendingCount}</div>
        </Card>
        <Card>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
            <QrCode className="h-4 w-4 text-emerald-600" /> Active QR Sessions
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold">{activeQrsCount}</div>
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Users className="h-5 w-5 text-[#F47A42]" /> Your Active Batches
          </h2>
          <Link href="/trainer/batches" className="text-xs font-semibold text-[#F47A42] hover:underline">
            Manage Batches →
          </Link>
        </div>
        {batchList.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {batchList.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-4"
              >
                <div>
                  <div className="font-bold">{b.name}</div>
                  <div className="text-xs text-slate-500">
                    {b.code} · {b.mode}
                  </div>
                </div>
                <Link
                  href="/trainer/students"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="View batch students"
                >
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No batches assigned to you yet.</p>
        )}
      </Card>
    </div>
  );
}
