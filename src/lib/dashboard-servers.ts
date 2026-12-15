import { getDashboardGuilds, type Session } from "./auth";
import { botPrivate } from "./bot";
import type { Installation } from "./dashboard";

export async function getDashboardServers(session: Session) {
  const result = await getDashboardGuilds(session);
  if (result.status !== "ok") return result;

  const { guilds } = result;
  const lookup = guilds.length
    ? await botPrivate<{ data: Record<string, Installation> }>(
        "guilds/installations",
        {
          method: "POST",
          headers: { "X-Samy-User-Id": session.user.id },
          body: JSON.stringify({ guildIds: guilds.map(({ id }) => id) }),
        },
      )
    : null;
  const installations = lookup && "data" in lookup.body ? lookup.body.data : {};
  const servers = guilds
    .map(({ id, name, icon }) => ({
      id,
      name,
      icon,
      installation: installations[id] ?? "unknown",
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { status: "ok" as const, servers };
}
