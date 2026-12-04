import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { isSupabaseConfigured } from "@/lib/env";
import { generateSessionCode, signQrSessionToken } from "@/lib/qr/tokens";

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json({ error: "Use /api/qr/generate when Supabase is configured." }, { status: 400 });
  }
  const body = await request.json().catch(() => ({}));
  const sessionCode = generateSessionCode();
  const expiresAtIso = new Date(Date.now() + Number(body.expiresInMinutes || 60) * 60 * 1000).toISOString();
  const signedToken = signQrSessionToken({
    sessionId: crypto.randomUUID(),
    sessionCode,
    batchId: String(body.batchId || "b-1"),
    expiresAtIso,
  });
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const joinUrl = `${baseUrl}/student/qr?token=${encodeURIComponent(signedToken)}`;
  const qrDataUrl = await QRCode.toDataURL(joinUrl, { width: 320, margin: 2 });

  return NextResponse.json({
    sessionCode,
    signedToken,
    joinUrl,
    qrDataUrl,
    expiresAt: expiresAtIso,
  });
}
