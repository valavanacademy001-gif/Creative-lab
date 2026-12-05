import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { verifyQrSessionToken } from "@/lib/qr/tokens";

const joinQrSchema = z.object({
  tokenOrCode: z.string().min(4),
  submissionText: z.string().max(3000).optional(),
  fileUrls: z.array(z.string()).max(6).optional(),
  isGroupSubmission: z.boolean().default(false),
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
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = joinQrSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid QR join request." }, { status: 400 });
  }

  const rawInput = parsed.data.tokenOrCode.trim();
  let qrSession:
    | {
        id: string;
        batch_id: string;
        mission_id: string | null;
        title: string;
        signed_token: string;
        expires_at: string;
        is_active: boolean;
      }
    | null = null;

  if (rawInput.includes(".")) {
    const verified = verifyQrSessionToken(rawInput);
    if (!verified.valid || !verified.payload) {
      return NextResponse.json({ error: verified.reason || "Invalid QR token." }, { status: 400 });
    }
    const { data } = await adminClient
      .from("qr_activity_sessions")
      .select("id, batch_id, mission_id, title, signed_token, expires_at, is_active")
      .eq("id", verified.payload.sessionId)
      .single();
    qrSession = data;
  } else {
    const code = rawInput.toUpperCase();
    const { data } = await adminClient
      .from("qr_activity_sessions")
      .select("id, batch_id, mission_id, title, signed_token, expires_at, is_active")
      .eq("session_code", code)
      .single();
    qrSession = data;
  }

  if (!qrSession || !qrSession.is_active) {
    return NextResponse.json({ error: "QR classroom session not found or inactive." }, { status: 404 });
  }

  if (new Date(qrSession.expires_at).getTime() <= Date.now()) {
    return NextResponse.json({ error: "This classroom QR code has expired." }, { status: 410 });
  }

  // Ensure student belongs to the session's batch
  const { data: member } = await adminClient
    .from("batch_members")
    .select("id")
    .eq("batch_id", qrSession.batch_id)
    .eq("student_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (!member) {
    return NextResponse.json(
      { error: "You are not enrolled in the batch for this classroom QR session." },
      { status: 403 }
    );
  }

  // Anti-duplicate check-in
  const { data: existingCheckin } = await adminClient
    .from("qr_session_checkins")
    .select("id")
    .eq("qr_session_id", qrSession.id)
    .eq("student_id", user.id)
    .maybeSingle();

  if (existingCheckin) {
    return NextResponse.json(
      { error: "You have already checked into this classroom activity." },
      { status: 409 }
    );
  }

  let submissionId: string | null = null;
  if (qrSession.mission_id && parsed.data.submissionText?.trim()) {
    const { data: sub } = await adminClient
      .from("mission_submissions")
      .upsert(
        {
          mission_id: qrSession.mission_id,
          student_id: user.id,
          batch_id: qrSession.batch_id,
          submission_type: parsed.data.isGroupSubmission ? "group" : "offline_qr",
          text_response: parsed.data.submissionText.trim(),
          file_urls: parsed.data.fileUrls ?? [],
          status: "submitted",
          submitted_at: new Date().toISOString(),
        },
        { onConflict: "mission_id,student_id" }
      )
      .select("id")
      .single();
    submissionId = sub?.id ?? null;
  }

  const { error: checkinErr } = await adminClient.from("qr_session_checkins").insert({
    qr_session_id: qrSession.id,
    student_id: user.id,
    submission_id: submissionId,
  });

  if (checkinErr) {
    return NextResponse.json({ error: checkinErr.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    sessionTitle: qrSession.title,
    submissionId,
    message: "Checked into classroom session! Your trainer will verify and award XP.",
  });
}
