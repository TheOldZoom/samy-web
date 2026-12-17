import { requestOrigin } from "@/lib/request-origin";
import { NextRequest, NextResponse } from "next/server";
import { dashboardReturnTo, sealSession } from "@/lib/auth";
import { botPrivate } from "@/lib/bot";
export async function GET(request: NextRequest) {
  try {
    const response = await completeLogin(request);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("Discord OAuth callback failed", {
      error: error instanceof Error ? error.message : "Unknown callback error",
    });
    return NextResponse.redirect(
      new URL("/dashboard?error=service", requestOrigin(request)),
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }
}

async function completeLogin(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = requestOrigin(request);
  const state = searchParams.get("state");
  const saved = request.cookies.get("samy_oauth_state")?.value;
  const code = searchParams.get("code");
  const guildId = searchParams.get("guild_id");
  if (!state && code && guildId && /^\d{15,22}$/.test(guildId)) {
    return NextResponse.redirect(new URL("/dashboard", origin));
  }
  if (!state || !saved || state !== saved || !code) {
    console.warn("Discord OAuth callback rejected", {
      origin: new URL(origin).origin,
      hasState: Boolean(state),
      hasStateCookie: Boolean(saved),
      stateMatches: Boolean(state && saved && state === saved),
      hasCode: Boolean(code),
    });
    return NextResponse.redirect(new URL("/dashboard?error=login", origin));
  }
  const result = await botPrivate<{
    data: {
      user: { id: string; username: string; avatar: string | null };
      accessToken: string;
      expiresIn: number;
    };
  }>("auth/discord/exchange", {
    method: "POST",
    body: JSON.stringify({
      code,
      redirectUri: new URL("/api/auth/callback", origin).toString(),
    }),
  });
  if (result.status !== 200 || !("data" in result.body)) {
    const message =
      "error" in result.body &&
      result.body.error &&
      typeof result.body.error.message === "string"
        ? result.body.error.message
        : "Unexpected response from bot API";
    console.error("Discord OAuth exchange failed", {
      origin: new URL(origin).origin,
      status: result.status,
      message,
    });
  }
  if (result.status === 400 || result.status === 401)
    return NextResponse.redirect(new URL("/dashboard?error=login", origin));
  if (result.status !== 200 || !("data" in result.body))
    throw new Error("Bot API could not complete Discord sign-in");
  const { user, accessToken, expiresIn } = result.body.data;
  const expiresAt = Date.now() + expiresIn * 1000;
  const sealed = await sealSession({
    user,
    accessToken,
    expiresAt,
  });
  const response = NextResponse.redirect(
    new URL(
      dashboardReturnTo(request.cookies.get("samy_oauth_return")?.value),
      origin,
    ),
  );
  response.cookies.set("samy_session", sealed, {
    httpOnly: true,
    secure: requestOrigin(request).startsWith("https:"),
    sameSite: "lax",
    maxAge: expiresIn + 86400,
    path: "/",
  });
  response.cookies.delete("samy_oauth_state");
  response.cookies.delete("samy_oauth_return");
  return response;
}
