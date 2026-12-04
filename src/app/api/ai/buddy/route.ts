import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isAIConfigured, isSupabaseConfigured } from "@/lib/env";

const buddySchema = z.object({
  gameTitle: z.string().min(1).max(120),
  studentMessage: z.string().min(2).max(600),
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

  const body = await request.json().catch(() => null);
  const parsed = buddySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid prompt." }, { status: 400 });
  }

  if (!isAIConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        reply:
          "AI Creative Buddy requires server-side AI_PROVIDER_API_KEY configuration. Meanwhile, ask yourself: what happens if you flip, combine, or exaggerate one detail of your current idea?",
      },
      { status: 200 }
    );
  }

  // Enforce hourly rate limit (15 prompts/hour)
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await adminClient
    .from("ai_usage_logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", oneHourAgo);

  if ((count ?? 0) >= 15) {
    return NextResponse.json(
      { error: "Hourly AI Creative Buddy limit reached. Keep exploring with your own ideas!" },
      { status: 429 }
    );
  }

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
      max_tokens: 180,
      messages: [
        {
          role: "system",
          content:
            "You are AI Creative Buddy for Valavan Academy's Creative Lab. Help students think independently. Give short guiding questions, hints, or alternative perspectives. NEVER reveal complete answers or write the submission for them.",
        },
        {
          role: "user",
          content: `Activity: ${parsed.data.gameTitle}\nStudent asks: ${parsed.data.studentMessage}`,
        },
      ],
    }),
  });

  if (!llmRes.ok) {
    return NextResponse.json(
      { error: "AI provider returned an error. Please try again later." },
      { status: 502 }
    );
  }

  const llmJson = await llmRes.json();
  const reply =
    llmJson?.choices?.[0]?.message?.content?.trim() ||
    "What does this remind you of if you combine it with an everyday object?";

  await adminClient.from("ai_usage_logs").insert({
    user_id: user.id,
    feature: "creative_buddy",
    prompt_summary: parsed.data.gameTitle,
    tokens_used: llmJson?.usage?.total_tokens ?? 0,
  });

  return NextResponse.json({ configured: true, reply });
}
