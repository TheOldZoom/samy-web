import { NextResponse } from "next/server";
import { getSession, prepareWebsiteProfile } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  const user = session?.user;
  if (session) await prepareWebsiteProfile(session);

  return NextResponse.json(
    {
      user: user
        ? { id: user.id, username: user.username, avatar: user.avatar }
        : null,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
