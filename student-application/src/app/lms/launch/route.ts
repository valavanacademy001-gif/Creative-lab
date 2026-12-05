import { NextResponse } from "next/server";
import {
  LMS_COOKIE_NAME,
  serializeLmsCookie,
  sanitizeLmsReturnUrl,
  sanitizeLmsTarget,
  verifyOptionalLmsSignature,
} from "@/lib/lms/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const name = (url.searchParams.get("name") ?? url.searchParams.get("studentName") ?? "Explorer").trim();
  const email = (url.searchParams.get("email") ?? "learner@trainercentral.valavan.academy").trim();
  const batchName = url.searchParams.get("batch")?.trim();
  const courseTitle = url.searchParams.get("course")?.trim();
  const sig = url.searchParams.get("sig");
  const returnUrl =
    sanitizeLmsReturnUrl(url.searchParams.get("returnUrl")) ??
    sanitizeLmsReturnUrl(process.env.NEXT_PUBLIC_ZOHO_LMS_URL);
  const target = sanitizeLmsTarget(url.searchParams.get("target"));

  if (!verifyOptionalLmsSignature(email, name, sig)) {
    return NextResponse.redirect(new URL("/auth/login?error=invalid_lms_signature", url.origin));
  }

  const encoded = serializeLmsCookie({
    displayName: name || "Explorer",
    email,
    batchName: batchName || undefined,
    courseTitle: courseTitle || undefined,
    returnUrl,
    launchedAt: new Date().toISOString(),
  });

  const response = NextResponse.redirect(new URL(target, url.origin));
  response.cookies.set(LMS_COOKIE_NAME, encoded, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12, // 12 hours
  });
  return response;
}
