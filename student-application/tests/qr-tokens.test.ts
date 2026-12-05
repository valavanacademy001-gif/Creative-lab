import { describe, expect, it } from "vitest";
import { signQrSessionToken, verifyQrSessionToken } from "@/lib/qr/tokens";

describe("Classroom QR token signing & verification", () => {
  it("verifies valid non-expired signed QR tokens", () => {
    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const token = signQrSessionToken({
      sessionId: "11111111-1111-1111-1111-111111111111",
      sessionCode: "VL-ABC123",
      batchId: "22222222-2222-2222-2222-222222222222",
      expiresAtIso: future,
    });

    const verified = verifyQrSessionToken(token);
    expect(verified.valid).toBe(true);
    expect(verified.payload?.sessionCode).toBe("VL-ABC123");
  });

  it("rejects tampered tokens", () => {
    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const token = signQrSessionToken({
      sessionId: "11111111-1111-1111-1111-111111111111",
      sessionCode: "VL-ABC123",
      batchId: "22222222-2222-2222-2222-222222222222",
      expiresAtIso: future,
    });

    const tampered = `${token.slice(0, -2)}zz`;
    const verified = verifyQrSessionToken(tampered);
    expect(verified.valid).toBe(false);
  });

  it("rejects expired QR tokens", () => {
    const past = new Date(Date.now() - 60 * 1000).toISOString();
    const token = signQrSessionToken({
      sessionId: "11111111-1111-1111-1111-111111111111",
      sessionCode: "VL-EXP999",
      batchId: "22222222-2222-2222-2222-222222222222",
      expiresAtIso: past,
    });

    const verified = verifyQrSessionToken(token);
    expect(verified.valid).toBe(false);
    expect(verified.reason).toContain("expired");
  });
});
