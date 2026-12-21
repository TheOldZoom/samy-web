import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { botPrivate } from "@/lib/bot";
import { requestOrigin } from "@/lib/request-origin";

const headers = { "Cache-Control": "private, no-store" };
const endpoints = new Set([
  "GET playback",
  "PUT connection",
  "DELETE connection",
  "PATCH preferences",
  "POST preview",
]);
type RouteContext = { params: Promise<{ resource: string }> };

async function updateMusic(request: NextRequest, context: RouteContext) {
  const error = (status: number, message: string) =>
    NextResponse.json({ error: { message } }, { status, headers });
  const session = await getSession();
  if (!session) return error(401, "Sign in with Discord to continue");
  if (
    request.method !== "GET" &&
    request.headers.get("origin") !== requestOrigin(request)
  )
    return error(403, "Invalid request origin");
  const { resource } = await context.params;
  if (!endpoints.has(`${request.method} ${resource}`))
    return error(404, "Unknown music setting");
  const body =
    request.method === "GET"
      ? undefined
      : request.method === "DELETE"
        ? "{}"
        : await request.text();
  if (body && body.length > 20_000) return error(413, "Request too large");
  const result = await botPrivate(`users/music/${resource}`, {
    method: request.method,
    redirect: "error",
    headers: { "X-Samy-User-Id": session.user.id },
    body,
  });
  return NextResponse.json(result.body, { status: result.status, headers });
}

export const GET = updateMusic;
export const PUT = updateMusic;
export const DELETE = updateMusic;
export const PATCH = updateMusic;
export const POST = updateMusic;
