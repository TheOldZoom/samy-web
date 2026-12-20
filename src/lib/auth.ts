import { cookies } from "next/headers";
import { EncryptJWT, jwtDecrypt } from "jose";
import { createHash } from "node:crypto";
import { botPrivate } from "./bot";
import { sections, welcomeView } from "./dashboard";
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
export async function openSession(token: string): Promise<Session | null> {
  try {
    const { payload } = await jwtDecrypt(token, key());
    if (
      typeof payload.accessToken !== "string" ||
      typeof payload.expiresAt !== "number" ||
      !payload.user
    )
      return null;
    return payload as unknown as Session;
  } catch {
    return null;
  }
}
export async function readSession(): Promise<
  | { status: "signed-in"; session: Session }
  | { status: "signed-out" | "expired" }
> {
  try {
    const token = (await cookies()).get("samy_session")?.value;
    if (!token) return { status: "signed-out" };
    const session = await openSession(token);
    return session ? { status: "signed-in", session } : { status: "expired" };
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
  const result = await botPrivate<{ data: { guilds: DiscordGuild[] } }>(
    "users/guilds",
    {
      method: "POST",
      headers: { "X-Samy-User-Id": session.user.id },
      body: JSON.stringify({ accessToken: session.accessToken }),
    },
  );
  if (result.status === 401) return { status: "expired" };
  if (
    result.status !== 200 ||
    !("data" in result.body) ||
    !Array.isArray(result.body.data.guilds)
  )
    return { status: "unavailable" };
  return { status: "ok", guilds: result.body.data.guilds };
}

export async function getGuilds(session: Session) {
  const result = await getDashboardGuilds(session);
  return result.status === "ok" ? result.guilds : [];
}

export function dashboardReturnTo(value: string | null | undefined) {
  if (!value) return "/dashboard";
  if (value === "/dashboard/settings" || value === "/profile") return value;
  const match =
    /^\/dashboard\/\d{15,22}(?:\/([a-z-]+))?(?:\?view=([a-z-]+))?$/.exec(value);
  if (!match) return "/dashboard";
  const [, section, view] = match;
  if (view && (section !== "welcome-leave" || welcomeView(view) !== view))
    return "/dashboard";
  return !section ||
    (section !== "overview" && Object.hasOwn(sections, section))
    ? value
    : "/dashboard";
}

export function prepareWebsiteProfile(session: Session) {
  const { user, accessToken } = session;
  return botPrivate<{ data: { userId: string } }>("users/profile/session", {
    method: "POST",
    headers: { "X-Samy-User-Id": user.id },
    body: JSON.stringify({
      username: user.username,
      avatar: user.avatar,
      accessToken,
    }),
  });
}
