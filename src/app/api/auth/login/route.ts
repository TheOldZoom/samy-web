import { requestOrigin } from "@/lib/request-origin";
import { NextRequest, NextResponse } from "next/server";
import { dashboardReturnTo } from "@/lib/auth";
import { randomBytes } from "node:crypto";
export async function GET(request: NextRequest) {
  const id = process.env.DISCORD_CLIENT_ID;
  const secret = process.env.DISCORD_CLIENT_SECRET;
  if (!id || !secret)
    return NextResponse.redirect(
      new URL("/dashboard?error=config", requestOrigin(request)),
    );
  const state = randomBytes(24).toString("hex");
  const callback = new URL(
    "/api/auth/callback",
    requestOrigin(request),
  ).toString();
  const url = new URL("https://discord.com/oauth2/authorize");
  url.searchParams.set("client_id", id);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", callback);
  url.searchParams.set("scope", "identify guilds");
  url.searchParams.set("state", state);
  const response = NextResponse.redirect(url, {
    headers: { "Cache-Control": "private, no-store" },
  });
  response.cookies.set("samy_oauth_state", state, {
    httpOnly: true,
    secure: requestOrigin(request).startsWith("https:"),
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });
  response.cookies.set(
    "samy_oauth_return",
    dashboardReturnTo(request.nextUrl.searchParams.get("returnTo")),
    {
      httpOnly: true,
      secure: requestOrigin(request).startsWith("https:"),
      sameSite: "lax",
      maxAge: 600,
      path: "/",
    },
  );
  return response;
}
