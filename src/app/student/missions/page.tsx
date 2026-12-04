import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_MISSIONS } from "@/lib/preview/ui-preview-data";
import { EmptyState } from "@/components/ui/DesignSystem";
import { MissionSubmitClient } from "@/components/student/MissionSubmitClient";

export default async function StudentMissionsPage() {
  const auth = await getAuthContext();

  if (!auth.configured) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Daily &amp; Weekly Creative Missions</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Complete observation, imagination, and real-world creative briefs for review and XP.
          </p>
        </div>
        <MissionSubmitClient missions={PREVIEW_MISSIONS} previewMode />
      </div>
    );
  }

  if (!auth.profile) return null;

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [{ data: missions }, { data: mySubs }] = await Promise.all([
    supabase
      .from("missions")
      .select("*")
      .eq("is_published", true)
      .order("is_daily", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("mission_submissions")
      .select("mission_id, status, submission_reviews(feedback)")
      .eq("student_id", auth.profile.id),
  ]);

  const subMap = new Map<string, { status: string; feedback: string | null }>();
  for (const s of mySubs ?? []) {
    const rev = Array.isArray(s.submission_reviews)
      ? s.submission_reviews[0]
      : s.submission_reviews;
    subMap.set(s.mission_id, { status: s.status, feedback: rev?.feedback ?? null });
  }

  const enriched = (missions ?? []).map((m) => ({
    ...m,
    existingStatus: subMap.get(m.id)?.status ?? null,
    existingFeedback: subMap.get(m.id)?.feedback ?? null,
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Daily &amp; Weekly Creative Missions</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Complete observation, imagination, and real-world creative briefs for review and XP.
        </p>
      </div>

      {enriched.length > 0 ? (
        <MissionSubmitClient missions={enriched} />
      ) : (
        <EmptyState
          title="No Missions Published Yet"
          description="Your academy administrator hasn't published missions yet."
        />
      )}
    </div>
  );
}
