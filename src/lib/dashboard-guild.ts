import { cache } from "react";
import { notFound } from "next/navigation";
import { readSession } from "./auth";
import { botPrivate } from "./bot";
import type { GuildData } from "./dashboard";

export const readDashboardSession = cache(readSession);

// Share the read between the layout and page during this render. Section requests still recheck access.
export const getDashboardGuild = cache(
  async (guildId: string, userId: string) => {
    if (!/^\d{15,22}$/.test(guildId)) notFound();

    const result = await botPrivate<{ data: GuildData }>(`guilds/${guildId}`, {
      headers: { "X-Samy-User-Id": userId },
    });
    if (result.status === 200 && "data" in result.body) {
      return { kind: "ready" as const, data: result.body.data };
    }

    return {
      kind: "unavailable" as const,
      status: result.status,
      detail:
        "error" in result.body
          ? result.body.error.message
          : "Try again in a moment.",
    };
  },
);
