import { requestOrigin } from "@/lib/request-origin";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { botPrivate } from "@/lib/bot";

const privateHeaders = { "Cache-Control": "private, no-store" };

export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session)
    return NextResponse.json(
      { error: { message: "Sign in with Discord to continue" } },
      { status: 401, headers: privateHeaders },
    );
  if (request.headers.get("origin") !== requestOrigin(request))
    return NextResponse.json(
      { error: { message: "Invalid request origin" } },
      { status: 403, headers: privateHeaders },
    );

  const rawBody = await request.text();
  if (rawBody.length > 10_000)
    return NextResponse.json(
      { error: { message: "Request too large" } },
      { status: 413, headers: privateHeaders },
    );
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody) as unknown;
  } catch {
    return NextResponse.json(
      { error: { message: "Invalid JSON" } },
      { status: 400, headers: privateHeaders },
    );
  }
  if (
    !payload ||
    typeof payload !== "object" ||
    !("timezone" in payload) ||
    (payload.timezone !== null &&
      (typeof payload.timezone !== "string" || payload.timezone.length > 100))
  )
    return NextResponse.json(
      { error: { message: "Choose a timezone or clear the saved timezone" } },
      { status: 400, headers: privateHeaders },
    );

  const result = await botPrivate("users/settings", {
    method: "PUT",
    body: JSON.stringify({
      timezone: payload.timezone,
      username: session.user.username,
      avatar: session.user.avatar,
    }),
    headers: { "X-Samy-User-Id": session.user.id },
  });
  return NextResponse.json(result.body, {
    status: result.status,
    headers: privateHeaders,
  });
}
