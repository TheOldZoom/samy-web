import { requestOrigin } from "@/lib/request-origin";
import { NextRequest, NextResponse } from "next/server";
import { dashboardReturnTo, sealSession } from "@/lib/auth";
import { botPrivate } from "@/lib/bot";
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
