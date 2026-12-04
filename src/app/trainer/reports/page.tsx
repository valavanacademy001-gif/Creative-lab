import { BarChart3 } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_SKILLS } from "@/lib/preview/ui-preview-data";
import { Card, ProgressBar } from "@/components/ui/DesignSystem";

export default async function TrainerReportsPage() {
  const auth = await getAuthContext();
  let qrCheckinsCount = 42;
  let reviewsDoneCount = 68;
  let skillAverages = PREVIEW_SKILLS.map((s) => ({ skill: s.skill_name, avg: s.score }));

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const [{ data: skills }, { count: qrCheckins }, { count: reviewsCount }] = await Promise.all([
      supabase.from("student_skill_scores").select("skill_name, score"),
      supabase.from("qr_session_checkins").select("id", { count: "exact", head: true }),
      supabase.from("submission_reviews").select("id", { count: "exact", head: true }),
    ]);

    const totals = new Map<string, { sum: number; count: number }>();
    for (const s of skills ?? []) {
      const cur = totals.get(s.skill_name) ?? { sum: 0, count: 0 };
      cur.sum += Number(s.score);
      cur.count += 1;
      totals.set(s.skill_name, cur);
    }

    qrCheckinsCount = qrCheckins ?? 0;
    reviewsDoneCount = reviewsCount ?? 0;
    skillAverages = Array.from(totals.entries()).map(([skill, agg]) => ({
      skill,
      avg: Math.round(agg.sum / agg.count),
    }));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="font-display text-2xl font-bold flex items-center gap-2">
        <BarChart3 className="h-6 w-6 text-[#F47A42]" /> Creativity & Batch Reports
      </h1>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <div className="text-xs font-semibold uppercase text-slate-500">
            Classroom QR Check-ins
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold">{qrCheckinsCount}</div>
        </Card>
        <Card>
          <div className="text-xs font-semibold uppercase text-slate-500">
            Rubric Evaluations Completed
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold">{reviewsDoneCount}</div>
        </Card>
      </div>

      <Card className="space-y-4">
        <h2 className="font-display text-lg font-bold">Average Skill Mastery Across Students</h2>
        {skillAverages.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {skillAverages.map((item) => (
              <ProgressBar
                key={item.skill}
                value={item.avg}
                label={item.skill.replace("_", " ").toUpperCase()}
                color="bg-[#111113]"
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Skill averages populate as students complete games and trainer rubric evaluations.
          </p>
        )}
      </Card>
    </div>
  );
}
