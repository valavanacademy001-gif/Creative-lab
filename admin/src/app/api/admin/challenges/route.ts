import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const createChallengeSchema = z.object({
  title: z.string().min(3).max(150),
  description: z.string().min(10).max(1000),
  instructions: z.string().min(10).max(2500),
  templateType: z.enum([
    "observation", "drawing", "visual_puzzle", "imagination",
    "word_association", "colour_matching", "typography",
    "storytelling", "problem_solving", "physical_activity",
    "text_question", "mcq", "image_question", "file_submission", "video_submission",
  ]),
  skillCategory: z.enum([
    "observation", "imagination", "visual_thinking",
    "problem_solving", "originality", "creative_confidence",
  ]),
  missionCategory: z.enum([
    "observation", "imagination", "visual_thinking",
    "problem_solving", "physical_activity", "weekly_challenge",
  ]),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  estimatedMinutes: z.number().int().min(1).max(240).default(15),
  xpReward: z.number().int().min(10).max(1000).default(100),
  submissionFormat: z.enum(["text", "mcq", "photo", "video", "drawing", "file", "mixed"]).default("mixed"),
  isDaily: z.boolean().default(false),
  isTimed: z.boolean().default(false),
  isTeamChallenge: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  batchId: z.string().uuid().optional().or(z.literal("")),
});

const patchChallengeSchema = z.object({
  missionId: z.string().uuid(),
  isPublished: z.boolean(),
});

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
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (!profile || !["admin", "trainer"].includes(profile.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createChallengeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid challenge builder inputs." }, { status: 400 });
  }

  const d = parsed.data;
  const { data: activity, error: actErr } = await adminClient
    .from("activities")
    .insert({
      title: d.title,
      description: d.description,
      instructions: d.instructions,
      template_type: d.templateType,
      skill_category: d.skillCategory,
      difficulty: d.difficulty,
      estimated_minutes: d.estimatedMinutes,
      xp_reward: d.xpReward,
      submission_format: d.submissionFormat,
      is_timed: d.isTimed,
      is_team_challenge: d.isTeamChallenge,
      is_published: d.isPublished,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (actErr || !activity) {
    return NextResponse.json({ error: actErr?.message || "Failed to save activity." }, { status: 500 });
  }

  const { data: mission, error: misErr } = await adminClient
    .from("missions")
    .insert({
      activity_id: activity.id,
      title: d.title,
      description: d.description,
      instructions: d.instructions,
      category: d.missionCategory,
      difficulty: d.difficulty,
      estimated_minutes: d.estimatedMinutes,
      xp_reward: d.xpReward,
      submission_format: d.submissionFormat,
      evaluation_method: "trainer",
      is_daily: d.isDaily,
      is_published: d.isPublished,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (misErr || !mission) {
    return NextResponse.json({ error: misErr?.message || "Failed to publish mission." }, { status: 500 });
  }

  if (d.batchId) {
    await adminClient.from("mission_assignments").insert({
      mission_id: mission.id,
      batch_id: d.batchId,
      assigned_by: user.id,
    });
  }

  return NextResponse.json({ activityId: activity.id, missionId: mission.id });
}

export async function PATCH(request: Request) {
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
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (!profile || !["admin", "trainer"].includes(profile.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchChallengeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid publish toggle." }, { status: 400 });
  }

  const { error } = await adminClient
    .from("missions")
    .update({ is_published: parsed.data.isPublished })
    .eq("id", parsed.data.missionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
