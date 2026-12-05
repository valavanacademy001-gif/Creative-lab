import crypto from "node:crypto";

function getQrSecret(): string {
  const secret = process.env.QR_SIGNING_SECRET;
  if (!secret || secret.includes("replace-with-secure")) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("QR_SIGNING_SECRET must be configured in production");
    }
    return "dev-only-qr-signing-secret-do-not-use-in-prod";
  }
  return secret;
}

export interface QrTokenPayload {
  sessionId: string;
  sessionCode: string;
  batchId: string;
  expiresAtIso: string;
}

export function signQrSessionToken(payload: QrTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getQrSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyQrSessionToken(
  token: string,
  now: Date = new Date()
): { valid: boolean; payload?: QrTokenPayload; reason?: string } {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "Malformed QR token" };
  }

  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getQrSecret()).update(encoded).digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false, reason: "Invalid QR signature" };
  }

  try {
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as QrTokenPayload;
    if (!decoded.sessionId || !decoded.sessionCode || !decoded.batchId || !decoded.expiresAtIso) {
      return { valid: false, reason: "Incomplete QR payload" };
    }
    const expiresAt = new Date(decoded.expiresAtIso);
    if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= now.getTime()) {
      return { valid: false, reason: "QR session has expired" };
    }
    return { valid: true, payload: decoded };
  } catch {
    return { valid: false, reason: "Invalid QR payload encoding" };
  }
}

export function generateSessionCode(): string {
  return `VL-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}
