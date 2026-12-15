import { getDashboardGuilds, type Session } from "./auth";
import { botPrivate } from "./bot";
import type { Installation } from "./dashboard";

export async function getDashboardServers(session: Session) {
  const result = await getDashboardGuilds(session);
  if (result.status !== "ok") return result;

  const { guilds } = result;
  const lookup = guilds.length
    ? await botPrivate<{
        data: Record<
          string,
          {
            installation: Installation;
            banner: string | null;
            memberCount: number | null;
          }
        >;
      }>("guilds/installations", {
        method: "POST",
        headers: { "X-Samy-User-Id": session.user.id },
        body: JSON.stringify({ guildIds: guilds.map(({ id }) => id) }),
      })
    : null;
  const installations = lookup && "data" in lookup.body ? lookup.body.data : {};
  const servers = guilds
    .map(({ id, name, icon, banner, approximate_member_count }) => ({
      id,
      name,
      icon,
      banner: installations[id]?.banner ?? banner,
      memberCount:
        installations[id]?.memberCount ?? approximate_member_count ?? 0,
      installation: installations[id]?.installation ?? "unknown",
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { status: "ok" as const, servers };
}
