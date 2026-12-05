import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isAIConfigured, isSupabaseConfigured } from "@/lib/env";

const generateSchema = z.object({
  skillCategory: z.string().min(2),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  studentLevel: z.number().int().min(1).max(6),
  activityType: z.string().min(2),
  durationMinutes: z.number().int().min(5).max(120),
  learningOutcome: z.string().min(5).max(300),
});

const approveSchema = z.object({
  aiChallengeId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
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
  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid AI generator inputs." }, { status: 400 });
  }

  if (!isAIConfigured()) {
    return NextResponse.json(
      {
        error:
          "AI_PROVIDER_API_KEY is not configured in environment variables. Add it on the server to generate live AI challenges.",
      },
      { status: 503 }
    );
  }

  const d = parsed.data;
  const baseUrl = process.env.AI_PROVIDER_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai";
  const model = process.env.AI_MODEL || "gemini-2.5-flash";

  const llmRes = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.AI_PROVIDER_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Generate a creative learning challenge JSON with keys: title, description, instructions, example, submissionRequirements, suggestedXp (integer 50-300).",
        },
        {
          role: "user",
          content: JSON.stringify(d),
        },
      ],
    }),
  });

  if (!llmRes.ok) {
    return NextResponse.json({ error: "LLM API request failed." }, { status: 502 });
  }

  const llmJson = await llmRes.json();
  let generatedPayload: Record<string, unknown> = {};
  try {
    generatedPayload = JSON.parse(llmJson?.choices?.[0]?.message?.content || "{}");
  } catch {
    return NextResponse.json({ error: "Invalid JSON returned by AI provider." }, { status: 502 });
  }

  const { data: saved, error } = await adminClient
    .from("ai_generated_challenges")
    .insert({
      requested_by: user.id,
      skill_category: d.skillCategory,
      difficulty: d.difficulty,
      student_level: d.studentLevel,
      activity_type: d.activityType,
      duration_minutes: d.durationMinutes,
      learning_outcome: d.learningOutcome,
      generated_payload: generatedPayload,
      approval_status: "pending_approval",
    })
    .select("id, generated_payload")
    .single();

  if (error || !saved) {
    return NextResponse.json({ error: error?.message || "Failed to save AI draft." }, { status: 500 });
  }

  return NextResponse.json({ draft: saved });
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
  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = approveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid approval decision." }, { status: 400 });
  }

  const { data: draft } = await adminClient
    .from("ai_generated_challenges")
    .select("*")
    .eq("id", parsed.data.aiChallengeId)
    .single();

  if (!draft) return NextResponse.json({ error: "Draft not found." }, { status: 404 });

  if (parsed.data.decision === "rejected") {
    await adminClient
      .from("ai_generated_challenges")
      .update({ approval_status: "rejected", approved_by: user.id, approved_at: new Date().toISOString() })
      .eq("id", draft.id);
    return NextResponse.json({ ok: true, status: "rejected" });
  }

  const payload = draft.generated_payload as Record<string, unknown>;
  const { data: mission, error: misErr } = await adminClient
    .from("missions")
    .insert({
      title: String(payload.title || "AI Creative Challenge"),
      description: String(payload.description || draft.learning_outcome),
      instructions: String(payload.instructions || "Complete and upload your creative work."),
      category: "imagination",
      difficulty: draft.difficulty,
      estimated_minutes: draft.duration_minutes,
      xp_reward: Number(payload.suggestedXp || 100),
      submission_format: "mixed",
      evaluation_method: "trainer",
      is_daily: false,
      is_published: true,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (misErr || !mission) {
    return NextResponse.json({ error: misErr?.message || "Failed to publish AI mission." }, { status: 500 });
  }

  await adminClient
    .from("ai_generated_challenges")
    .update({
      approval_status: "published",
      approved_by: user.id,
      approved_at: new Date().toISOString(),
      published_mission_id: mission.id,
    })
    .eq("id", draft.id);

  return NextResponse.json({ ok: true, status: "published", missionId: mission.id });
}
