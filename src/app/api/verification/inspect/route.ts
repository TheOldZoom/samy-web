import { NextRequest, NextResponse } from "next/server";
import { requestOrigin } from "@/lib/request-origin";
import { botPrivate } from "@/lib/bot";

const privateHeaders = { "Cache-Control": "private, no-store" };

function failure(message: string, status: number) {
  return NextResponse.json(
    { error: { message } },
    { status, headers: privateHeaders },
  );
}

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== requestOrigin(request))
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
  const token =
    "token" in payload && typeof payload.token === "string"
      ? payload.token
      : "";
  if (token.length < 32 || token.length > 128)
    return failure("Invalid verification link", 400);

  const result = await botPrivate<{
    data: { guildId: string; userId: string; expiresAt: string };
  }>("verification/inspect", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
  if (result.status !== 200 || !("data" in result.body))
    return failure(
      "error" in result.body
        ? result.body.error.message
        : "This verification link is unavailable",
      result.status === 503 ? 503 : 410,
    );
  return NextResponse.json(
    { expiresAt: result.body.data.expiresAt },
    { headers: privateHeaders },
  );
}
