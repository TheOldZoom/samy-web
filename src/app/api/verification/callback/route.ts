import { NextRequest, NextResponse } from "next/server";
import { requestOrigin } from "@/lib/request-origin";
import { readVerificationState } from "@/lib/verification";
import { botPrivate } from "@/lib/bot";

function finish(request: NextRequest, result: string) {
  const response = NextResponse.redirect(
    new URL(
      `/verify?result=${encodeURIComponent(result)}`,
      requestOrigin(request),
    ),
    { headers: { "Cache-Control": "private, no-store" } },
  );
  response.cookies.set("samy_verification", "", {
    httpOnly: true,
    secure: requestOrigin(request).startsWith("https:"),
    sameSite: "lax",
    maxAge: 0,
    path: "/api/verification",
  });
  return response;
}

export async function GET(request: NextRequest) {
  const cookie = request.cookies.get("samy_verification")?.value;
  const verification = await readVerificationState(cookie);
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  if (
    !verification ||
    searchParams.get("state") !== verification.state ||
    !code
  )
    return finish(request, "login");

  const callback = new URL(
    "/api/verification/callback",
    requestOrigin(request),
  ).toString();
  const identity = await botPrivate<{
    data: { user: { id: string } };
  }>("verification/discord/exchange", {
    method: "POST",
    body: JSON.stringify({ code, redirectUri: callback }),
  });
  if (
    identity.status !== 200 ||
    !("data" in identity.body) ||
    !identity.body.data.user?.id
  )
    return finish(request, "login");

  const completed = await botPrivate<{ data: { verified: boolean } }>(
    "verification/complete",
    {
      method: "POST",
      body: JSON.stringify({
        token: verification.token,
        userId: identity.body.data.user.id,
      }),
    },
  );
  if (completed.status === 200 && "data" in completed.body)
    return finish(request, "success");
  if (completed.status === 403) return finish(request, "account");
  if (completed.status === 410 || completed.status === 409)
    return finish(request, "expired");
  return finish(request, "service");
}
