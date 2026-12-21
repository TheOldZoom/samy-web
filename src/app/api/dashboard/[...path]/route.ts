import { requestOrigin } from "@/lib/request-origin";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { botPrivate } from "@/lib/bot";

const privateHeaders = { "Cache-Control": "private, no-store" };

function dashboardError(message: string, status: number) {
  return NextResponse.json(
    { error: { message } },
    { status, headers: privateHeaders },
  );
}

async function handler(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const session = await getSession();
  if (!session) return dashboardError("Sign in with Discord to continue", 401);
  if (
    request.method !== "GET" &&
    request.headers.get("origin") !== requestOrigin(request)
  )
    return dashboardError("Invalid request origin", 403);

  const { path } = await params;
  const [collection, guildId, resource] = path;
  if (
    collection !== "guilds" ||
    !/^\d{15,22}$/.test(guildId ?? "") ||
    path.length < 2 ||
    path.length > 3 ||
    (path.length === 3 &&
      ![
        "settings",
        "reports-setup",
        "command-sync",
        "features",
        "automod",
        "messages",
        "preview",
        "birthdays-preview",
        "birthdays-test",
        "invoke-preview",
        "invoke-test",
        "lockdown",
        "verification-panel",
        "moderation-jobs",
        "cases",
        "warnings",
        "notes",
        "verification-flags",
        "logs",
        "log-activity",
        "invites",
        "analytics",
        "analytics-summary",
      ].includes(resource))
  )
    return dashboardError("Unknown dashboard route", 404);
  const method =
    resource === "automod" || resource === "verification-flags" ||
    (resource === "logs" && request.method === "POST") ||
    (resource && ["logs", "analytics", "features"].includes(resource))
      ? request.method
      : resource === "settings"
        ? "PUT"
        : resource &&
            [
              "messages",
              "reports-setup",
              "command-sync",
              "preview",
              "birthdays-preview",
              "birthdays-test",
              "invoke-preview",
              "invoke-test",
              "lockdown",
              "verification-panel",
            ].includes(resource)
          ? "POST"
          : "GET";
  if (resource === "automod" && !["GET", "PATCH", "POST"].includes(method))
    return dashboardError("Method not allowed", 405);
  if (resource === "verification-flags" && method !== "GET" && method !== "PUT")
    return dashboardError("Method not allowed", 405);
  if (
    resource &&
    ["logs", "analytics", "features"].includes(resource) &&
    method !== "GET" &&
    method !== "PATCH" &&
    !(resource === "logs" && method === "POST")
  )
    return dashboardError("Method not allowed", 405);
  if (request.method !== method)
    return dashboardError("Method not allowed", 405);

  let body: string | undefined;
  if (method !== "GET") {
    body = resource === "command-sync"
      ? JSON.stringify({ accessToken: session.accessToken })
      : await request.text();
    if (body.length > 100_000) return dashboardError("Request too large", 413);
  }
  const query = method === "GET" ? request.nextUrl.searchParams.toString() : "";
  const result = await botPrivate(
    `${path.join("/")}${query ? `?${query}` : ""}`,
    {
      method,
      body,
      headers: { "X-Samy-User-Id": session.user.id },
    },
  );
  const headers = new Headers(privateHeaders);
  if (result.retryAfter) headers.set("Retry-After", result.retryAfter);
  return NextResponse.json(result.body, {
    status: result.status,
    headers,
  });
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
