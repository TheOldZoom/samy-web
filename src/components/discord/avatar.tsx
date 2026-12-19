import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import type { Session } from "@/lib/auth";

export function DiscordAvatar({
  user,
  size,
}: {
  user: Pick<Session["user"], "id" | "username" | "avatar">;
  size: number;
}) {
  const fallback = /^\d+$/.test(user.id)
    ? Number((BigInt(user.id) >> 22n) % 6n)
    : 0;
  const src = user.avatar
    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`
    : `https://cdn.discordapp.com/embed/avatars/${fallback}.png`;

  return (
    <Avatar
      className="shrink-0 rounded-full border border-border bg-secondary"
      style={{ width: size, height: size }}
    >
      <AvatarImage src={src} alt="" className="object-cover" />
      <AvatarFallback className="text-xs">
        {user.username.slice(0, 2).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}
