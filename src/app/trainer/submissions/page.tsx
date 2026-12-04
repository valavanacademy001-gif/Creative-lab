import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_BATCHES, PREVIEW_MISSIONS } from "@/lib/preview/ui-preview-data";
import { EmptyState } from "@/components/ui/DesignSystem";
import { SubmissionReviewClient } from "@/components/trainer/SubmissionReviewClient";
import { PREVIEW_SUBMISSIONS } from "@/lib/preview/ui-preview-data";

export default async function TrainerSubmissionsPage() {
  const auth = await getAuthContext();
  if (!auth.configured) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Submission Evaluation Queue</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Review online and offline classroom submissions using the 100-mark creativity rubric.
          </p>
        </div>
        <SubmissionReviewClient submissions={PREVIEW_SUBMISSIONS} />
      </div>
    );
  }

  // unused imports silence guard not needed if kept clean
  void PREVIEW_BATCHES;
  void PREVIEW_MISSIONS;

  if (!auth.profile) return null;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: rows } = await supabase
    .from("mission_submissions")
    .select("id, text_response, submission_type, status, submitted_at, profiles(display_name), missions(title, xp_reward)")
    .order("submitted_at", { ascending: false })
    .limit(50);

  const formatted = (rows ?? []).map((r) => {
    const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    const mis = Array.isArray(r.missions) ? r.missions[0] : r.missions;
    return {
      id: r.id,
      studentName: prof?.display_name ?? "Student",
      missionTitle: mis?.title ?? "Creative Mission",
      missionXp: mis?.xp_reward ?? 100,
      submissionType: r.submission_type,
      textResponse: r.text_response ?? "",
      status: r.status,
      submittedAt: r.submitted_at ?? new Date().toISOString(),
    };
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Submission Evaluation Queue</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Review online and offline classroom submissions using the 100-mark creativity rubric.
        </p>
      </div>

      {formatted.length > 0 ? (
        <SubmissionReviewClient submissions={formatted} />
      ) : (
        <EmptyState
          title="No Submissions Yet"
          description="Student mission and classroom QR submissions will appear here for evaluation."
        />
      )}
    </div>
  );
}
