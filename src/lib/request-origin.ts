import type { NextRequest } from "next/server";

export function requestOrigin(request: NextRequest) {
  const host = request.headers.get("host");
  const forwarded = request.headers.get("x-forwarded-proto");
  const protocol =
    forwarded === "http" || forwarded === "https"
      ? `${forwarded}:`
      : request.nextUrl.protocol;
  if (!host || !/^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::\d+)?$/i.test(host))
    return request.nextUrl.origin;
  try {
    return new URL(`${protocol}//${host}`).origin;
  } catch {
    return request.nextUrl.origin;
  }
}
