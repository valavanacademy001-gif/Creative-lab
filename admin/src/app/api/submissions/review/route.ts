import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { validateRubricScores } from "@/lib/gamification/levels";
import type { SkillCategory } from "@/types/database";

const reviewSchema = z.object({
  submissionId: z.string().uuid(),
  decision: z.enum(["approved", "resubmission_requested", "rejected"]),
  feedback: z.string().min(3).max(3000),
  rubricScores: z.record(z.number()),
  xpAward: z.number().int().min(0).max(1000).optional(),
});

const RUBRIC_SKILL_MAP: Record<string, SkillCategory> = {
  Observation: "observation",
  Originality: "originality",
  "Idea generation": "imagination",
  "Visual understanding": "visual_thinking",
  "Problem solving": "problem_solving",
  Explanation: "creative_confidence",
};

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  const supabase = await createServerSupabaseClient();
  const adminClient = createAdminSupabaseClient();
  if (!supabase || !adminClient) {
    return NextResponse.json({ error: "Server configuration incomplete." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: reviewer } = await adminClient
    .from("profiles")
    .select("id, role, status")
    .eq("id", user.id)
    .single();

  if (!reviewer || !["trainer", "admin"].includes(reviewer.role) || reviewer.status !== "active") {
    return NextResponse.json({ error: "Forbidden: Trainer or Admin role required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review payload." }, { status: 400 });
  }

  const { submissionId, decision, feedback, rubricScores, xpAward } = parsed.data;
  const rubricValidation = validateRubricScores(rubricScores);
  if (!rubricValidation.valid) {
    return NextResponse.json({ error: rubricValidation.error }, { status: 400 });
  }

  const { data: submission } = await adminClient
    .from("mission_submissions")
    .select("id, student_id, mission_id, submission_type, status, missions(title, xp_reward, is_daily)")
    .eq("id", submissionId)
    .single();

  if (!submission) {
    return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  const missionMeta = Array.isArray(submission.missions)
    ? submission.missions[0]
    : submission.missions;

  const finalXp =
    decision === "approved"
      ? Math.max(10, xpAward ?? missionMeta?.xp_reward ?? 100)
      : 0;

  const { error: reviewErr } = await adminClient.from("submission_reviews").insert({
    submission_id: submission.id,
    trainer_id: reviewer.id,
    rubric_scores: rubricScores,
    total_score: rubricValidation.totalScore,
    xp_awarded: finalXp,
    decision,
    feedback,
  });

  if (reviewErr) {
    return NextResponse.json({ error: reviewErr.message }, { status: 500 });
  }

  await adminClient
    .from("mission_submissions")
    .update({ status: decision })
    .eq("id", submission.id);

  if (decision === "approved") {
    const sourceType =
      submission.submission_type === "offline_qr"
        ? "offline_activity"
        : missionMeta?.is_daily
          ? "daily_mission"
          : "weekly_challenge";

    await adminClient.rpc("award_xp", {
      p_student_id: submission.student_id,
      p_amount: finalXp,
      p_source_type: sourceType,
      p_source_id: submission.mission_id,
      p_description: `Approved: ${missionMeta?.title ?? "Creative Mission"} (Rubric ${rubricValidation.totalScore}/100)`,
      p_idempotency_key: `mission_submission:${submission.id}`,
      p_awarded_by: reviewer.id,
    });

    // Update student skill scores from trainer rubric
    for (const [criterion, rawVal] of Object.entries(rubricScores)) {
      const skill = RUBRIC_SKILL_MAP[criterion];
      if (!skill) continue;
      const maxForCriterion = criterion === "Observation" || criterion === "Originality" ? 20 : 15;
      const normalizedScore = Math.round((rawVal / maxForCriterion) * 100);

      await adminClient.from("skill_assessments").insert({
        student_id: submission.student_id,
        skill_name: skill,
        score: normalizedScore,
        source_type: "trainer_rubric",
        source_id: submission.id,
        assessor_id: reviewer.id,
        notes: feedback,
      });

      const { data: existingSkill } = await adminClient
        .from("student_skill_scores")
        .select("score, assessments_count")
        .eq("student_id", submission.student_id)
        .eq("skill_name", skill)
        .single();

      const prevCount = existingSkill?.assessments_count ?? 0;
      const prevAvg = Number(existingSkill?.score ?? 0);
      const nextAvg =
        Math.round(((prevAvg * prevCount + normalizedScore) / (prevCount + 1)) * 100) / 100;

      await adminClient.from("student_skill_scores").upsert(
        {
          student_id: submission.student_id,
          skill_name: skill,
          score: nextAvg,
          assessments_count: prevCount + 1,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "student_id,skill_name" }
      );
    }
  } else {
    await adminClient.from("notifications").insert({
      user_id: submission.student_id,
      title:
        decision === "resubmission_requested"
          ? "Resubmission Requested"
          : "Submission Needs Attention",
      message: feedback,
      category: "review",
      action_url: "/student/missions",
    });
  }

  return NextResponse.json({
    ok: true,
    decision,
    totalScore: rubricValidation.totalScore,
    xpAwarded: finalXp,
  });
}
