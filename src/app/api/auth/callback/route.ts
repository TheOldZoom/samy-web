import { requestOrigin } from "@/lib/request-origin";
import { NextRequest, NextResponse } from "next/server";
import { dashboardReturnTo, sealSession } from "@/lib/auth";
export async function GET(request: NextRequest) {
  try {
    const response = await completeLogin(request);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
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
  if (!state || !saved || state !== saved || !code)
    return NextResponse.redirect(new URL("/dashboard?error=login", origin));
  const id = process.env.DISCORD_CLIENT_ID;
  const secret = process.env.DISCORD_CLIENT_SECRET;
  if (!id || !secret)
    return NextResponse.redirect(new URL("/dashboard?error=config", origin));
  const body = new URLSearchParams({
    client_id: id,
    client_secret: secret,
    grant_type: "authorization_code",
    code,
    redirect_uri: new URL("/api/auth/callback", origin).toString(),
  });
  const tokenResponse = await fetch(
    "https://discord.com/api/v10/oauth2/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    },
  );
  if (tokenResponse.status >= 500 || tokenResponse.status === 429)
    throw new Error("Discord token service unavailable");
  if (!tokenResponse.ok)
    return NextResponse.redirect(new URL("/dashboard?error=login", origin));
  const token = (await tokenResponse.json()) as {
    access_token: string;
    expires_in: number;
  };
  const userResponse = await fetch("https://discord.com/api/v10/users/@me", {
    headers: { Authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
  if (userResponse.status >= 500 || userResponse.status === 429)
    throw new Error("Discord identity service unavailable");
  if (!userResponse.ok)
    return NextResponse.redirect(new URL("/dashboard?error=login", origin));
  const user = (await userResponse.json()) as {
    id: string;
    username: string;
    avatar: string | null;
  };
  const expiresAt = Date.now() + token.expires_in * 1000;
  const sealed = await sealSession({
    user: { id: user.id, username: user.username, avatar: user.avatar },
    accessToken: token.access_token,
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
    maxAge: token.expires_in + 86400,
    path: "/",
  });
  response.cookies.delete("samy_oauth_state");
  response.cookies.delete("samy_oauth_return");
  return response;
}
