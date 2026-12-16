import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requestOrigin } from "@/lib/request-origin";
import {
  completeVerification,
  sealVerificationState,
} from "@/lib/verification";
import { openSession } from "@/lib/auth";
import { botPrivate } from "@/lib/bot";

const privateHeaders = { "Cache-Control": "private, no-store" };

function failure(message: string, status: number) {
  return NextResponse.json(
    { error: { message } },
    { status, headers: privateHeaders },
  );
}

export async function POST(request: NextRequest) {
  const origin = requestOrigin(request);
  if (request.headers.get("origin") !== origin)
    return failure("Invalid request origin", 403);

  let payload: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 10_000) return failure("Request too large", 413);
    payload = JSON.parse(raw);
  } catch {
    return failure("Invalid request", 400);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload))
    return failure("Invalid request", 400);
  const body = payload as Record<string, unknown>;
  const token = typeof body.token === "string" ? body.token : "";
  const turnstileToken =
    typeof body.turnstileToken === "string" ? body.turnstileToken : "";
  if (
    token.length < 32 ||
    token.length > 128 ||
    !turnstileToken ||
    turnstileToken.length > 4096
  )
    return failure("Complete the security check and retry", 400);

  const clientId = process.env.DISCORD_CLIENT_ID;
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (
    !clientId ||
    !turnstileSecret ||
    !process.env.SESSION_SECRET ||
    process.env.SESSION_SECRET.length < 32
  )
    return failure("Verification is not configured on the website", 503);

  const inspected = await botPrivate<{
    data: { guildId: string; userId: string; expiresAt: string };
  }>("verification/inspect", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
  if (inspected.status !== 200 || !("data" in inspected.body))
    return failure(
      "error" in inspected.body
        ? inspected.body.error.message
        : "This verification link is unavailable",
      inspected.status === 503 ? 503 : 410,
    );

  let challenge: Response;
  try {
    challenge = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret: turnstileSecret,
          response: turnstileToken,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    );
  } catch {
    return failure("Cloudflare security check is temporarily unavailable", 503);
  }
  if (!challenge.ok)
    return failure("Cloudflare security check is temporarily unavailable", 503);
  let challengePayload: unknown;
  try {
    challengePayload = await challenge.json();
  } catch {
    return failure("Cloudflare security check is temporarily unavailable", 503);
  }
  if (!challengePayload || typeof challengePayload !== "object")
    return failure("Cloudflare security check is temporarily unavailable", 503);
  const challengeResult = challengePayload as Record<string, unknown>;
  if (
    challengeResult.success !== true ||
    challengeResult.action !== "member_verification"
  )
    return failure("Cloudflare security check failed; try again", 400);
  const currentHost = new URL(origin).hostname;
  if (
    typeof challengeResult.hostname !== "string" ||
    challengeResult.hostname !== currentHost
  )
    return failure(
      "Cloudflare security check was issued for another site",
      400,
    );

  // Already signed in as the account that asked for this link: skip OAuth.
  // The client just navigates to whatever URL comes back.
  const cookie = request.cookies.get("samy_session")?.value;
  const session = cookie ? await openSession(cookie) : null;
  if (session && session.user.id === inspected.body.data.userId) {
    const result = await completeVerification(token, session.user.id);
    return NextResponse.json(
      { authorizationUrl: `/verify?result=${result}` },
      { headers: privateHeaders },
    );
  }

  const state = randomBytes(32).toString("hex");
  const sealed = await sealVerificationState({ token, state });
  const callback = new URL("/api/verification/callback", origin).toString();
  const authorization = new URL("https://discord.com/oauth2/authorize");
  authorization.searchParams.set("client_id", clientId);
  authorization.searchParams.set("response_type", "code");
  authorization.searchParams.set("redirect_uri", callback);
  authorization.searchParams.set("scope", "identify");
  authorization.searchParams.set("state", state);

  const response = NextResponse.json(
    { authorizationUrl: authorization.toString() },
    { headers: privateHeaders },
  );
  response.cookies.set("samy_verification", sealed, {
    httpOnly: true,
    secure: origin.startsWith("https:"),
    sameSite: "lax",
    maxAge: 300,
    path: "/api/verification",
  });
  return response;
}
