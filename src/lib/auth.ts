import { cookies } from "next/headers";
import { EncryptJWT, jwtDecrypt } from "jose";
import { createHash } from "node:crypto";
export type Session = {
  user: { id: string; username: string; avatar: string | null };
  accessToken: string;
  expiresAt: number;
};
const key = () => {
  const raw = process.env.SESSION_SECRET;
  if (!raw || raw.length < 32)
    throw new Error("SESSION_SECRET must be at least 32 characters");
  return createHash("sha256").update(raw).digest();
};
export async function sealSession(session: Session) {
  return new EncryptJWT(session as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(session.expiresAt / 1000))
    .encrypt(key());
}
export async function readSession(): Promise<
  | { status: "signed-in"; session: Session }
  | { status: "signed-out" | "expired" }
> {
  try {
    const token = (await cookies()).get("samy_session")?.value;
    if (!token) return { status: "signed-out" };
    const { payload } = await jwtDecrypt(token, key());
    if (
      typeof payload.accessToken !== "string" ||
      typeof payload.expiresAt !== "number" ||
      !payload.user
    )
      return { status: "expired" };
    return { status: "signed-in", session: payload as unknown as Session };
  } catch {
    return { status: "expired" };
  }
}
export async function getSession() {
  const result = await readSession();
  return result.status === "signed-in" ? result.session : null;
}

export type DiscordGuild = {
  id: string;
  name: string;
  icon: string | null;
  banner: string | null;
  approximate_member_count?: number;
  permissions: string;
  owner: boolean;
};

export async function getDashboardGuilds(
  session: Session,
): Promise<
  | { status: "ok"; guilds: DiscordGuild[] }
  | { status: "expired" | "unavailable" }
> {
  try {
    const response = await fetch(
      "https://discord.com/api/v10/users/@me/guilds?limit=200&with_counts=true",
      {
        headers: { Authorization: `Bearer ${session.accessToken}` },
        cache: "no-store",
        signal: AbortSignal.timeout(7000),
      },
    );
    if (response.status === 401) return { status: "expired" };
    if (!response.ok) return { status: "unavailable" };
    const guilds = (await response.json()) as DiscordGuild[];
    return {
      status: "ok",
      guilds: guilds.filter(
        (guild) =>
          guild.owner || Boolean(BigInt(guild.permissions) & (32n | 8n)),
      ),
    };
  } catch {
    return { status: "unavailable" };
  }
}

export async function getGuilds(session: Session) {
  const result = await getDashboardGuilds(session);
  return result.status === "ok" ? result.guilds : [];
}

export function dashboardReturnTo(value: string | null | undefined) {
  return value &&
    /^\/dashboard(?:\/(?:settings|\d{15,22}(?:\/(?:general|showcase|welcome-leave|moderation|cases|lockdown))?))?$/.test(
      value,
    )
    ? value
    : "/dashboard";
}
