import { NextResponse } from "next/server";
import { fetchBotPublic, type Envelope } from "@/lib/bot";

async function joinLocation(guildId: string) {
  const unavailable = "/servers?join=unavailable";
  const retry = "/servers?join=retry";
  if (!/^\d{15,22}$/.test(guildId)) return unavailable;
  try {
    const response = await fetchBotPublic(`servers/${guildId}/join`, true);
    if (response.status === 404) return unavailable;
    if (!response.ok) return retry;
    const result = (await response.json()) as Envelope<{ url: string }>;
    const url = result.data?.url;
    return url && /^https:\/\/discord\.gg\/[a-zA-Z0-9_-]+$/.test(url)
      ? url
      : unavailable;
  } catch {
    return retry;
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ guildId: string }> },
) {
  return new NextResponse(null, {
    status: 303,
    headers: {
      Location: await joinLocation((await params).guildId),
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
