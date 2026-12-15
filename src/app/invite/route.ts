import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const id = process.env.DISCORD_CLIENT_ID;
  if (!id)
    return NextResponse.json(
      { error: "Discord client ID is not configured" },
      { status: 503 },
    );

  const url = new URL("https://discord.com/oauth2/authorize");
  url.searchParams.set("client_id", id);
  url.searchParams.set("scope", "bot applications.commands");
  url.searchParams.set(
    "permissions",
    process.env.DISCORD_BOT_PERMISSIONS || "1477871529047",
  );
  const guildId = request.nextUrl.searchParams.get("guild");
  if (guildId && /^\d{15,22}$/.test(guildId)) {
    url.searchParams.set("guild_id", guildId);
    url.searchParams.set("disable_guild_select", "true");
  }
  return NextResponse.redirect(url);
}
