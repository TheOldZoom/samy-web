import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDashboardServers } from "@/lib/dashboard-servers";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const session = await getSession();
  if (!session)
    return NextResponse.json(
      { error: "Sign in to view your servers." },
      { status: 401, headers },
    );

  const result = await getDashboardServers(session);
  if (result.status !== "ok") {
    const expired = result.status === "expired";
    return NextResponse.json(
      {
        error: expired
          ? "Your Discord session expired."
          : "Samy couldn’t load your servers.",
      },
      { status: expired ? 401 : 503, headers },
    );
  }
  return NextResponse.json({ servers: result.servers }, { headers });
}
