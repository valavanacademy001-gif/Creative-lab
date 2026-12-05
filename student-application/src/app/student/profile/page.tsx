import { User, Zap } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { calculateLevelProgress } from "@/lib/gamification/levels";
import {
  PREVIEW_BATCHES,
  PREVIEW_STUDENT_PROFILE,
  PREVIEW_XP_LEDGER,
} from "@/lib/preview/ui-preview-data";
import { Badge, Card } from "@/components/ui/DesignSystem";

export default async function StudentProfilePage() {
  const auth = await getAuthContext();
  const isPreview = !auth.configured;

  const profile = isPreview ? PREVIEW_STUDENT_PROFILE : auth.profile;
  if (!profile) return null;

  let totalXp = 1850;
  let txHistory: Array<{
    id: string;
    amount: number;
    source_type: string;
    description: string;
    created_at: string;
  }> = PREVIEW_XP_LEDGER;
  let batchTags: Array<{ name: string; code: string }> = [
    { name: PREVIEW_BATCHES[0].name, code: PREVIEW_BATCHES[0].code },
  ];

  if (!isPreview) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const [{ data: lvl }, { data: dbTx }, { data: batches }] = await Promise.all([
      supabase.from("student_levels").select("*").eq("student_id", profile.id).maybeSingle(),
      supabase
        .from("xp_transactions")
        .select("*")
        .eq("student_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(25),
      supabase
        .from("batch_members")
        .select("batches(name, code)")
        .eq("student_id", profile.id),
    ]);

    totalXp = lvl?.total_xp ?? 0;
    txHistory = dbTx ?? [];
    batchTags = (batches ?? [])
      .map((b) => (Array.isArray(b.batches) ? b.batches[0] : b.batches))
      .filter(Boolean) as Array<{ name: string; code: string }>;
  }

  const progress = calculateLevelProgress(totalXp);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F47A42] text-xl font-extrabold text-white">
            {profile.display_name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold flex items-center gap-2">
              <User className="h-5 w-5 text-[#F47A42]" /> {profile.full_name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span>{profile.email}</span>
              <Badge tone="sky">{profile.student_mode} mode</Badge>
              <Badge tone="amber">
                Level {progress.level} · {progress.name}
              </Badge>
            </div>
          </div>
        </div>

        {batchTags.length > 0 && (
          <div className="mt-5 border-t border-zinc-100 dark:border-zinc-800 pt-4">
            <div className="text-xs font-semibold uppercase text-zinc-500">Enrolled Batches</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {batchTags.map((b, i) => (
                <Badge key={i} tone="emerald">
                  {b.name} ({b.code})
                </Badge>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
          <Zap className="h-5 w-5 text-[#DCF966]" /> Verified XP Transaction History
        </h2>
        {txHistory.length > 0 ? (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
            {txHistory.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <div className="font-medium">{tx.description}</div>
                  <div className="text-xs text-zinc-500">
                    {tx.source_type.replace("_", " ")} ·{" "}
                    {new Date(tx.created_at).toLocaleDateString()}
                  </div>
                </div>
                <span className="font-display font-bold text-[#F47A42]">+{tx.amount} XP</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">No XP transactions recorded yet.</p>
        )}
      </Card>
    </div>
  );
}
