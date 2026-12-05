import { NextResponse } from "next/server";
import { z } from "zod";
import {
  LMS_COOKIE_NAME,
  serializeLmsCookie,
  sanitizeLmsReturnUrl,
  sanitizeLmsTarget,
  verifyOptionalLmsSignature,
} from "@/lib/lms/session";

const lmsPayloadSchema = z.object({
  name: z.string().min(1).max(80).default("Explorer"),
  email: z.string().email().max(120).default("learner@trainercentral.valavan.academy"),
  batch: z.string().max(80).optional(),
  course: z.string().max(120).optional(),
  returnUrl: z.string().optional(),
  target: z.string().optional(),
  sig: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = lmsPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid Zoho LMS launch payload." }, { status: 400 });
    }

    const { name, email, batch, course, returnUrl, target, sig } = parsed.data;
    if (!verifyOptionalLmsSignature(email, name, sig)) {
      return NextResponse.json({ error: "Invalid LMS HMAC signature." }, { status: 401 });
    }

    const redirectTo = sanitizeLmsTarget(target);
    const encoded = serializeLmsCookie({
      displayName: name,
      email,
      batchName: batch,
      courseTitle: course,
      returnUrl: sanitizeLmsReturnUrl(returnUrl),
      launchedAt: new Date().toISOString(),
    });

    const response = NextResponse.json({ ok: true, redirectUrl: redirectTo });
    response.cookies.set(LMS_COOKIE_NAME, encoded, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Could not process Zoho LMS handoff." }, { status: 500 });
  }
}
