import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const submitMissionSchema = z.object({
  missionId: z.string().uuid(),
  submissionType: z.enum(["online", "offline_qr", "group"]).default("online"),
  textResponse: z.string().min(5).max(5000),
  fileUrls: z.array(z.string()).max(10).default([]),
  isPublicInPortfolio: z.boolean().default(false),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = submitMissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid written response (at least 5 characters)." },
      { status: 400 }
    );
  }

  const { missionId, submissionType, textResponse, fileUrls, isPublicInPortfolio } = parsed.data;

  // Check for existing submission (anti-duplicate protection unless resubmission requested)
  const { data: existing } = await supabase
    .from("mission_submissions")
    .select("id, status")
    .eq("mission_id", missionId)
    .eq("student_id", user.id)
    .maybeSingle();

  if (existing && !["draft", "resubmission_requested"].includes(existing.status)) {
    return NextResponse.json(
      { error: `Submission already exists with status "${existing.status}". Duplicate submission blocked.` },
      { status: 409 }
    );
  }

  const { data: membership } = await supabase
    .from("batch_members")
    .select("batch_id")
    .eq("student_id", user.id)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("mission_submissions")
      .update({
        submission_type: submissionType,
        text_response: textResponse,
        file_urls: fileUrls,
        is_public_in_portfolio: isPublicInPortfolio,
        status: "submitted",
        submitted_at: new Date().toISOString(),
      })
      .eq("id", existing.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ submissionId: existing.id, status: "submitted" });
  }

  const { data: created, error } = await supabase
    .from("mission_submissions")
    .insert({
      mission_id: missionId,
      student_id: user.id,
      batch_id: membership?.batch_id ?? null,
      submission_type: submissionType,
      text_response: textResponse,
      file_urls: fileUrls,
      is_public_in_portfolio: isPublicInPortfolio,
      status: "submitted",
      submitted_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !created) {
    return NextResponse.json({ error: error?.message || "Failed to save submission." }, { status: 500 });
  }

  return NextResponse.json({ submissionId: created.id, status: "submitted" });
}
