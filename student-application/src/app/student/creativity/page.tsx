import { Sparkles, Info } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_MISSIONS, PREVIEW_SKILLS } from "@/lib/preview/ui-preview-data";
import { CreativityRadarChart } from "@/components/analytics/CreativityRadarChart";
import { CreativityPortfolioClient } from "@/components/student/CreativityPortfolioClient";
import { AlertBanner, Badge, Card, ProgressBar } from "@/components/ui/DesignSystem";

const SKILL_ORDER = [
  "observation",
  "imagination",
  "visual_thinking",
  "problem_solving",
  "originality",
  "creative_confidence",
] as const;

export default async function StudentCreativityPage() {
  const auth = await getAuthContext();
  const isPreview = !auth.configured;

  let skillRows: Array<{ skill_name: string; score: number }> = PREVIEW_SKILLS;
  let submissions: Array<{
    id: string;
    title: string;
    text_response: string;
    status: string;
    is_public_in_portfolio: boolean;
    feedback?: string | null;
    total_score?: number | null;
  }> = [
    {
      id: "psub-1",
      title: PREVIEW_MISSIONS[1].title,
      text_response:
        "Photographed 5 local storefront signs, transit wayfinding posters, and craft coffee sleeves—analysing focal weight and colour contrast.",
      status: "approved",
      is_public_in_portfolio: false,
      feedback: PREVIEW_MISSIONS[1].existingFeedback,
      total_score: 90,
    },
  ];
  let attempts: Array<{ id: string; title: string; score: number; xp_awarded: number; feedback: string }> = [
    {
      id: "patt-1",
      title: "Kern Master",
      score: 94,
      xp_awarded: 25,
      feedback: "Optical kerning precision: 94/100 across WAVE, TYPE, and BOLD.",
    },
    {
      id: "patt-2",
      title: "Word Connect",
      score: 92,
      xp_awarded: 25,
      feedback: "Strong lateral synthesis connecting Elephant + Internet.",
    },
  ];

  if (!isPreview && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const studentId = auth.profile.id;
    const [{ data: dbSkills }, { data: dbSubs }, { data: dbAtts }] = await Promise.all([
      supabase.from("student_skill_scores").select("*").eq("student_id", studentId),
      supabase
        .from("mission_submissions")
        .select("id, text_response, status, is_public_in_portfolio, missions(title), submission_reviews(total_score, feedback)")
        .eq("student_id", studentId)
        .order("submitted_at", { ascending: false }),
      supabase
        .from("game_attempts")
        .select("id, score, xp_awarded, feedback, games(title)")
        .eq("student_id", studentId)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    skillRows = (dbSkills ?? []).map((r) => ({ skill_name: r.skill_name, score: Number(r.score) }));
    submissions = (dbSubs ?? []).map((s) => {
      const m = Array.isArray(s.missions) ? s.missions[0] : s.missions;
      const rev = Array.isArray(s.submission_reviews) ? s.submission_reviews[0] : s.submission_reviews;
      return {
        id: s.id,
        title: m?.title ?? "Mission Work",
        text_response: s.text_response ?? "",
        status: s.status,
        is_public_in_portfolio: s.is_public_in_portfolio,
        feedback: rev?.feedback ?? null,
        total_score: rev?.total_score ?? null,
      };
    });
    attempts = (dbAtts ?? []).map((a) => {
      const g = Array.isArray(a.games) ? a.games[0] : a.games;
      return {
        id: a.id,
        title: g?.title ?? "Creative Game",
        score: a.score,
        xp_awarded: a.xp_awarded,
        feedback: a.feedback ?? "",
      };
    });
  }

  const skillMap = new Map(skillRows.map((r) => [r.skill_name, Number(r.score)]));
  const radarSkills = SKILL_ORDER.map((s) => ({ skill: s, score: skillMap.get(s) ?? 0 }));
  const sortedSkills = [...radarSkills].sort((a, b) => b.score - a.score);
  const strengths = sortedSkills.filter((s) => s.score >= 70).slice(0, 2);
  const growthAreas = [...sortedSkills].reverse().slice(0, 2);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-[#F47A42]" /> My Creativity &amp; Portfolio
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Track your creative thinking habits and curate your personal portfolio (*My Creative Universe*).
        </p>
      </div>

      <AlertBanner
        tone="info"
        message="Transparent Assessment Note: Creativity skill indicators reflect your game scores and rubric evaluations across academy activities—they are learning progress metrics, not psychological or intelligence tests."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 font-display text-lg font-bold">Six Creativity Skill Dimensions</h2>
          <div className="grid items-center gap-6 md:grid-cols-2">
            <CreativityRadarChart skills={radarSkills} />
            <div className="space-y-3">
              {radarSkills.map((item) => (
                <ProgressBar
                  key={item.skill}
                  value={item.score}
                  label={item.skill.replace("_", " ").toUpperCase()}
                  color={
                    item.score >= 75
                      ? "bg-[#F47A42]"
                      : item.score >= 50
                        ? "bg-[#DCF966]"
                        : "bg-zinc-500"
                  }
                />
              ))}
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-display text-lg font-bold">Strengths &amp; Focus Areas</h2>
          <div>
            <div className="text-xs font-semibold uppercase text-emerald-600">Current Strengths</div>
            {strengths.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-2">
                {strengths.map((s) => (
                  <Badge key={s.skill} tone="emerald">
                    {s.skill.replace("_", " ")} ({Math.round(s.score)}%)
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-xs text-zinc-500">Play games &amp; missions to discover strengths.</p>
            )}
          </div>

          <div>
            <div className="text-xs font-semibold uppercase text-[#C84E17]">Areas to Grow Next</div>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {growthAreas.map((s) => (
                <Badge key={s.skill} tone="amber">
                  {s.skill.replace("_", " ")} ({Math.round(s.score)}%)
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#FCE4D4]/55 dark:bg-zinc-800/60 p-3 text-xs text-zinc-700 dark:text-zinc-300 flex items-start gap-2">
            <Info className="h-4 w-4 shrink-0 text-[#F47A42]" />
            <span>
              Recommended: Try games targeting{" "}
              <strong>{growthAreas[0]?.skill.replace("_", " ")}</strong> to balance your creative profile.
            </span>
          </div>
        </Card>
      </div>

      <CreativityPortfolioClient initialSubmissions={submissions} attempts={attempts} />
    </div>
  );
}
