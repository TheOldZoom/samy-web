export type Envelope<T> = { data: T; updatedAt: string };
export type Stats = {
  serverCount: number;
  aggregateMemberCount: number;
  commandCount: number;
  commandExecutions: string | null;
  gatewayLatencyMs: number | null;
  shardCount: number;
  activeShards: number;
};
export type Shard = {
  id: number;
  online: boolean;
  gatewayLatencyMs: number | null;
  uptimeSeconds: number;
  serverCount: number;
  aggregateMemberCount: number;
};
export type Status = {
  online: boolean;
  gatewayConnected: boolean;
  apiAvailable: boolean;
  gatewayLatencyMs: number | null;
  uptimeSeconds: number;
  shardCount: number;
  activeShards: number;
  shards?: Shard[];
};
export type Server = {
  id: string;
  name: string;
  icon: string | null;
  banner: string | null;
  description: string | null;
  descriptionMarkdown?: string | null;
  memberCount: number;
  tags?: string[];
  joinAvailable?: boolean;
  bumpedAt?: string | null;
  bumpCount?: number;
};
export type Command = {
  name: string;
  description: string;
  category: string;
  options?: CommandOption[];
  permissions: string | null;
  cooldown: number | null;
  cooldowns?: Record<string, number>;
};
export type CommandOption = {
  name: string;
  description: string;
  type: number;
  required?: boolean;
  options?: CommandOption[];
};
export function fetchBotPublic(path: string, fresh = false) {
  return fetch(
    `${process.env.BOT_API_URL || "http://127.0.0.1:8787"}/api/v1/${path}`,
    fresh ? { cache: "no-store" } : { next: { revalidate: 30 } },
  );
}

export async function botGet<T>(
  path: string,
  fresh = false,
): Promise<Envelope<T> | null> {
  try {
    const response = await fetchBotPublic(path, fresh);
    if (!response.ok) return null;
    return (await response.json()) as Envelope<T>;
  } catch {
    return null;
  }
}
export async function botPrivate<T>(
  path: string,
  init: RequestInit = {},
): Promise<{
  status: number;
  body: T | { error: { message: string } };
  retryAfter?: string;
}> {
  const secret = process.env.BOT_API_SECRET;
  if (secret && secret.length < 24)
    return {
      status: 503,
      body: {
        error: {
          message: "Bot API secret must contain at least 24 characters",
        },
      },
    };
  try {
    const res = await fetch(
      `${process.env.BOT_API_URL || "http://127.0.0.1:8787"}/internal/v1/${path}`,
      {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
          ...init.headers,
        },
        cache: "no-store",
      },
    );
    return {
      status: res.status,
      body: await res.json(),
      retryAfter: res.headers.get("Retry-After") ?? undefined,
    };
  } catch {
    return {
      status: 503,
      body: { error: { message: "Bot API is unavailable" } },
    };
  }
}
