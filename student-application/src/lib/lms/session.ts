import crypto from "node:crypto";

export const LMS_COOKIE_NAME = "cl_lms_learner";

export interface LmsLearnerContext {
  displayName: string;
  email: string;
  batchName?: string;
  courseTitle?: string;
  returnUrl?: string;
  launchedAt: string;
}

export function sanitizeLmsReturnUrl(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function sanitizeLmsTarget(raw: string | null | undefined): string {
  if (!raw) return "/student";
  const trimmed = raw.trim();
  if (trimmed.startsWith("/student")) {
    return trimmed;
  }
  return "/student";
}

export function verifyOptionalLmsSignature(
  email: string,
  name: string,
  sig: string | null | undefined
): boolean {
  const secret = process.env.LMS_SSO_SECRET;
  if (!secret || secret.trim().length < 8) {
    return true;
  }
  if (!sig) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${email.toLowerCase()}|${name}`)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const sigBuf = Buffer.from(sig.trim(), "utf8");
  if (expectedBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, sigBuf);
}

export function serializeLmsCookie(ctx: LmsLearnerContext): string {
  return Buffer.from(JSON.stringify(ctx), "utf8").toString("base64url");
}

export function parseLmsCookie(raw: string | undefined): LmsLearnerContext | null {
  if (!raw) return null;
  try {
    const json = Buffer.from(raw, "base64url").toString("utf8");
    const parsed = JSON.parse(json) as Partial<LmsLearnerContext>;
    if (!parsed.displayName || !parsed.email) return null;
    return {
      displayName: String(parsed.displayName).slice(0, 80),
      email: String(parsed.email).slice(0, 120),
      batchName: parsed.batchName ? String(parsed.batchName).slice(0, 80) : undefined,
      courseTitle: parsed.courseTitle ? String(parsed.courseTitle).slice(0, 120) : undefined,
      returnUrl: sanitizeLmsReturnUrl(parsed.returnUrl),
      launchedAt: parsed.launchedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
