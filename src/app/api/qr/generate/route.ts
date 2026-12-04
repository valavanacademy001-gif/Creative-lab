import { NextResponse } from "next/server";
import { z } from "zod";
import QRCode from "qrcode";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { generateSessionCode, signQrSessionToken } from "@/lib/qr/tokens";

const generateQrSchema = z.object({
  batchId: z.string().uuid(),
  title: z.string().min(3).max(150),
  missionId: z.string().uuid().nullable().optional(),
  xpReward: z.number().int().min(10).max(500).default(100),
  expiresInMinutes: z.number().int().min(5).max(480).default(60),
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

  const { data: profile } = await adminClient
    .from("profiles")
    .select("id, role, status")
    .eq("id", user.id)
    .single();

  if (!profile || !["trainer", "admin"].includes(profile.role) || profile.status !== "active") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = generateQrSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid QR session settings." }, { status: 400 });
  }

  const { batchId, title, missionId, xpReward, expiresInMinutes } = parsed.data;

  // Verify trainer is assigned to this batch (admins bypass)
  if (profile.role === "trainer") {
    const { data: assigned } = await adminClient
      .from("trainer_assignments")
      .select("id")
      .eq("batch_id", batchId)
      .eq("trainer_id", user.id)
      .maybeSingle();
    if (!assigned) {
      return NextResponse.json({ error: "You are not assigned to this batch." }, { status: 403 });
    }
  }

  const sessionCode = generateSessionCode();
  const expiresAtIso = new Date(Date.now() + expiresInMinutes * 60 * 1000).toISOString();
  const sessionId = crypto.randomUUID();

  const signedToken = signQrSessionToken({
    sessionId,
    sessionCode,
    batchId,
    expiresAtIso,
  });

  const { error } = await adminClient.from("qr_activity_sessions").insert({
    id: sessionId,
    batch_id: batchId,
    mission_id: missionId ?? null,
    trainer_id: user.id,
    title,
    session_code: sessionCode,
    signed_token: signedToken,
    xp_reward: xpReward,
    expires_at: expiresAtIso,
    is_active: true,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const joinUrl = `${baseUrl}/student/qr?token=${encodeURIComponent(signedToken)}`;
  const qrDataUrl = await QRCode.toDataURL(joinUrl, { width: 320, margin: 2 });

  return NextResponse.json({
    sessionId,
    sessionCode,
    signedToken,
    joinUrl,
    qrDataUrl,
    expiresAt: expiresAtIso,
  });
}
