import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_BATCHES, PREVIEW_MISSIONS } from "@/lib/preview/ui-preview-data";
import { ChallengeBuilderClient } from "@/components/shared/ChallengeBuilderClient";

export default async function AdminChallengesPage() {
  const auth = await getAuthContext();

  if (!auth.configured) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Challenge Builder</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Create and publish new creative challenges across any template without touching code.
          </p>
        </div>
        <ChallengeBuilderClient batches={PREVIEW_BATCHES} existingMissions={PREVIEW_MISSIONS} />
      </div>
    );
  }

  if (!auth.profile) return null;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [{ data: batches }, { data: missions }] = await Promise.all([
    supabase.from("batches").select("id, name, code").eq("is_active", true),
    supabase.from("missions").select("id, title, category, difficulty, xp_reward, is_published, is_daily").order("created_at", { ascending: false }).limit(30),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Challenge Builder</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Create and publish new creative challenges across any template without touching code.
        </p>
      </div>
      <ChallengeBuilderClient batches={batches ?? []} existingMissions={missions ?? []} />
    </div>
  );
}
