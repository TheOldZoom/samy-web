import { createHash } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import { botPrivate } from "./bot";

export type VerificationState = {
  token: string;
  state: string;
};

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32)
    throw new Error("SESSION_SECRET must be at least 32 characters");
  return createHash("sha256").update(secret).digest();
}

export function sealVerificationState(state: VerificationState) {
  return new EncryptJWT(state as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .encrypt(key());
}

export async function readVerificationState(
  token: string | undefined,
): Promise<VerificationState | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtDecrypt(token, key());
    if (typeof payload.token !== "string" || typeof payload.state !== "string")
      return null;
    return { token: payload.token, state: payload.state };
  } catch {
    return null;
  }
}

export async function completeVerification(token: string, userId: string) {
  const completed = await botPrivate<{ data: { verified: boolean } }>(
    "verification/complete",
    { method: "POST", body: JSON.stringify({ token, userId }) },
  );
  if (completed.status === 200 && "data" in completed.body) return "success";
  if (completed.status === 403) return "account";
  if (completed.status === 410 || completed.status === 409) return "expired";
  return "service";
}
