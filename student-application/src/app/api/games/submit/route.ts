import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { scoreGameAttemptServerSide } from "@/lib/game-engine/scoring";

const submitGameSchema = z.object({
  sessionId: z.string().uuid(),
  gameSlug: z.string().min(1),
  gameId: z.string().uuid().nullable().optional(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  durationSeconds: z.number().int().min(0).max(7200).default(0),
  payload: z.record(z.unknown()),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase credentials are not configured." }, { status: 503 });
  }

  const supabase = await createServerSupabaseClient();
  const adminClient = createAdminSupabaseClient();
  if (!supabase || !adminClient) {
    return NextResponse.json(
      { error: "Server Supabase configuration (including service role) is incomplete." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = submitGameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission data." }, { status: 400 });
  }

  const { sessionId, gameSlug, difficulty, durationSeconds, payload } = parsed.data;

  // Verify session belongs to authenticated student and has not already been completed
  const { data: session } = await adminClient
    .from("game_sessions")
    .select("id, student_id, game_id, lifecycle_state")
    .eq("id", sessionId)
    .single();

  if (!session || session.student_id !== user.id) {
    return NextResponse.json({ error: "Game session not found or forbidden." }, { status: 403 });
  }

  if (session.lifecycle_state === "completed") {
    return NextResponse.json({ error: "Duplicate submission for this session blocked." }, { status: 409 });
  }

  const { data: game } = await adminClient
    .from("games")
    .select("id, title, base_xp, is_enabled")
    .eq("id", session.game_id)
    .single();

  if (!game || !game.is_enabled) {
    return NextResponse.json({ error: "Game is unavailable." }, { status: 404 });
  }

  // Compute score & XP strictly server-side
  const verified = scoreGameAttemptServerSide(gameSlug, difficulty, game.base_xp, payload);

  // Anti-replay XP farming check: limit XP per game per UTC day
  const utcDayStart = new Date();
  utcDayStart.setUTCHours(0, 0, 0, 0);
  const { count: todayXpCount } = await adminClient
    .from("xp_transactions")
    .select("id", { count: "exact", head: true })
    .eq("student_id", user.id)
    .eq("source_type", "game_completion")
    .eq("source_id", game.id)
    .gte("created_at", utcDayStart.toISOString());

  const dailyAlreadyClaimed = (todayXpCount ?? 0) > 0;
  const finalXp = dailyAlreadyClaimed ? 0 : verified.xpAwarded;

  // Save attempt using privileged client (students cannot directly write scores/XP)
  const { error: attemptErr } = await adminClient.from("game_attempts").insert({
    session_id: session.id,
    student_id: user.id,
    game_id: game.id,
    response_payload: payload,
    score: verified.score,
    max_score: verified.maxScore,
    xp_awarded: finalXp,
    evaluation_status: verified.evaluationStatus,
    feedback: verified.feedback,
  });

  if (attemptErr) {
    return NextResponse.json({ error: attemptErr.message }, { status: 500 });
  }

  await adminClient
    .from("game_sessions")
    .update({
      lifecycle_state: "completed",
      completed_at: new Date().toISOString(),
      duration_seconds: durationSeconds,
    })
    .eq("id", session.id);

  // Record skill assessments & rolling skill averages
  for (const delta of verified.skillDeltas) {
    await adminClient.from("skill_assessments").insert({
      student_id: user.id,
      skill_name: delta.skill,
      score: delta.score,
      source_type: "game",
      source_id: game.id,
      notes: `${game.title} (${difficulty})`,
    });

    const { data: existingSkill } = await adminClient
      .from("student_skill_scores")
      .select("score, assessments_count")
      .eq("student_id", user.id)
      .eq("skill_name", delta.skill)
      .single();

    const prevCount = existingSkill?.assessments_count ?? 0;
    const prevAvg = Number(existingSkill?.score ?? 0);
    const nextAvg = Math.round(((prevAvg * prevCount + delta.score) / (prevCount + 1)) * 100) / 100;

    await adminClient.from("student_skill_scores").upsert(
      {
        student_id: user.id,
        skill_name: delta.skill,
        score: nextAvg,
        assessments_count: prevCount + 1,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "student_id,skill_name" }
    );
  }

  if (finalXp > 0) {
    const { data: xpResult, error: xpErr } = await adminClient.rpc("award_xp", {
      p_student_id: user.id,
      p_amount: finalXp,
      p_source_type: "game_completion",
      p_source_id: game.id,
      p_description: `Completed ${game.title} (${difficulty})`,
      p_idempotency_key: `game_session:${session.id}`,
      p_awarded_by: null,
    });

    if (xpErr) {
      return NextResponse.json({ error: xpErr.message }, { status: 500 });
    }

    const row = Array.isArray(xpResult) ? xpResult[0] : xpResult;
    return NextResponse.json({
      score: verified.score,
      maxScore: verified.maxScore,
      xpAwarded: finalXp,
      feedback: verified.feedback,
      newTotalXp: row?.new_total_xp,
      newLevel: row?.new_level,
      newLevelName: row?.new_level_name,
      duplicatePrevented: row?.duplicate_prevented ?? false,
    });
  }

  const { data: lvl } = await adminClient
    .from("student_levels")
    .select("total_xp, current_level, level_name")
    .eq("student_id", user.id)
    .single();

  return NextResponse.json({
    score: verified.score,
    maxScore: verified.maxScore,
    xpAwarded: 0,
    feedback: `${verified.feedback} (Daily XP for ${game.title} was already claimed today—replay recorded for practice!)`,
    newTotalXp: lvl?.total_xp ?? 0,
    newLevel: lvl?.current_level ?? 1,
    newLevelName: lvl?.level_name ?? "Observer",
    duplicatePrevented: true,
  });
}
