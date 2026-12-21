"use client";

import { useRef, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { cn } from "@/lib/utils";

type VariableCategory =
  | "user"
  | "member"
  | "guild"
  | "time"
  | "invoke"
  | "welcome"
  | "birthday"
  | "music";

interface Variable {
  key: string;
  description: string;
  example: string;
  category: VariableCategory;
  contextOnly?: VariableCategory[];
}

const allVariables: Variable[] = [
  // User variables
  {
    key: "{user}",
    description: "Mentions the user (clickable)",
    example: "@theoldzoom",
    category: "user",
  },
  {
    key: "{user.mention}",
    description: "Same as {user}",
    example: "@theoldzoom",
    category: "user",
  },
  {
    key: "{user.id}",
    description: "User's unique Discord ID",
    example: "1041378399005978624",
    category: "user",
  },
  {
    key: "{user.username}",
    description: "Username (no discriminator)",
    example: "theoldzoom",
    category: "user",
  },
  {
    key: "{user.name}",
    description: "Alias for {user.username}",
    example: "theoldzoom",
    category: "user",
  },
  {
    key: "{user.displayname}",
    description: "Global name or username",
    example: "theoldzoom",
    category: "user",
  },
  {
    key: "{user.globalname}",
    description: "Alias for {user.displayname}",
    example: "theoldzoom",
    category: "user",
  },
  {
    key: "{user.tag}",
    description: "Legacy username#discriminator",
    example: "theoldzoom",
    category: "user",
  },
  {
    key: "{user.avatar}",
    description: "Avatar URL",
    example: "https://cdn.discordapp.com/avatars/...",
    category: "user",
  },
  {
    key: "{user.createdat}",
    description: "Account creation date",
    example: "January 1, 2023",
    category: "user",
  },
  {
    key: "{user.createdtimestamp}",
    description: "Account creation Unix timestamp",
    example: "1672531200",
    category: "user",
  },
  {
    key: "{user.bot}",
    description: "Whether the user is a bot",
    example: "Yes / No",
    category: "user",
  },

  // Member variables
  {
    key: "{member.nickname}",
    description: "Server nickname (or display name)",
    example: "theoldzoom",
    category: "member",
  },
  {
    key: "{member.name}",
    description: "Alias for {member.nickname}",
    example: "theoldzoom",
    category: "member",
  },
  {
    key: "{member.displayname}",
    description: "Server nickname or display name",
    example: "theoldzoom",
    category: "member",
  },
  {
    key: "{member.mention}",
    description: "Mentions the member",
    example: "@theoldzoom",
    category: "member",
  },
  {
    key: "{member.joinedat}",
    description: "When they joined the server",
    example: "June 15, 2023",
    category: "member",
  },
  {
    key: "{member.jointimestamp}",
    description: "Join date as Unix timestamp",
    example: "1686787200",
    category: "member",
  },
  {
    key: "{member.color}",
    description: "Highest role color (hex)",
    example: "#5865F2",
    category: "member",
  },
  {
    key: "{member.highestrole}",
    description: "Name of highest role",
    example: "Moderator",
    category: "member",
  },
  {
    key: "{member.boosting}",
    description: "Whether they boost the server",
    example: "Yes / No",
    category: "member",
  },

  // Guild variables
  {
    key: "{guild}",
    description: "Server name",
    example: "My Server",
    category: "guild",
  },
  {
    key: "{guild.name}",
    description: "Server name",
    example: "My Server",
    category: "guild",
  },
  {
    key: "{server}",
    description: "Alias for server name",
    example: "My Server",
    category: "guild",
  },
  {
    key: "{guild.id}",
    description: "Server's unique Discord ID",
    example: "987654321098765432",
    category: "guild",
  },
  {
    key: "{guild.icon}",
    description: "Server icon URL",
    example: "https://cdn.discordapp.com/icons/...",
    category: "guild",
  },
  {
    key: "{guild.banner}",
    description: "Server banner URL",
    example: "https://cdn.discordapp.com/banners/...",
    category: "guild",
  },
  {
    key: "{guild.splash}",
    description: "Server splash URL",
    example: "https://cdn.discordapp.com/splashes/...",
    category: "guild",
  },
  {
    key: "{guild.description}",
    description: "Server description",
    example: "Welcome to our community!",
    category: "guild",
  },
  {
    key: "{guild.membercount}",
    description: "Member count (formatted)",
    example: "1,234",
    category: "guild",
  },
  {
    key: "{memberCount}",
    description: "Alias for member count",
    example: "1,234",
    category: "guild",
  },
  {
    key: "{guild.boostcount}",
    description: "Number of boosts",
    example: "5",
    category: "guild",
  },
  {
    key: "{guild.boosttier}",
    description: "Boost tier",
    example: "Tier 1 / Tier 2 / Tier 3 / None",
    category: "guild",
  },
  {
    key: "{guild.ownerid}",
    description: "Owner's user ID",
    example: "111222333444555666",
    category: "guild",
  },
  {
    key: "{guild.createdat}",
    description: "Server creation date",
    example: "January 1, 2022",
    category: "guild",
  },
  {
    key: "{guild.createdtimestamp}",
    description: "Server creation Unix timestamp",
    example: "1640995200",
    category: "guild",
  },
  {
    key: "{guild.vanityurlcode}",
    description: "Vanity URL code (or empty)",
    example: "myserver",
    category: "guild",
  },
  {
    key: "{guild.verificationlevel}",
    description: "Verification level",
    example: "Medium / High / Highest / None",
    category: "guild",
  },

  // Time variables
  {
    key: "{date}",
    description: "Today's date",
    example: "December 17, 2026",
    category: "time",
  },
  {
    key: "{time}",
    description: "Current time",
    example: "2:30 PM",
    category: "time",
  },

  // Invoke/moderation variables
  {
    key: "{reason}",
    description: "The moderation reason",
    example: "Spamming in #general",
    category: "invoke",
    contextOnly: ["invoke"],
  },
  {
    key: "{case}",
    description: "Formatted case number",
    example: "#1234",
    category: "invoke",
    contextOnly: ["invoke"],
  },
  {
    key: "{case.number}",
    description: "Raw case number",
    example: "1234",
    category: "invoke",
    contextOnly: ["invoke"],
  },
  {
    key: "{duration}",
    description: "Timeout duration",
    example: "1 day",
    category: "invoke",
    contextOnly: ["invoke"],
  },
  {
    key: "{action}",
    description: "Action name (ban, kick, mute, etc.)",
    example: "ban",
    category: "invoke",
    contextOnly: ["invoke"],
  },
  {
    key: "{action.label}",
    description: "Capitalized action (Ban, Kick)",
    example: "Ban",
    category: "invoke",
    contextOnly: ["invoke"],
  },
  {
    key: "{moderator}",
    description: "Moderator mention",
    example: "@Moderator",
    category: "invoke",
    contextOnly: ["invoke"],
  },
  {
    key: "{moderator.username}",
    description: "Moderator username",
    example: "moderator",
    category: "invoke",
    contextOnly: ["invoke"],
  },
  {
    key: "{moderator.displayname}",
    description: "Moderator display name",
    example: "Moderator",
    category: "invoke",
    contextOnly: ["invoke"],
  },

  {
    key: "{track}",
    description: "Track title",
    example: "Teardrop",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{artist}",
    description: "Track artist",
    example: "Massive Attack",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{album}",
    description: "Album name",
    example: "Mezzanine",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{provider}",
    description: "Connected music service",
    example: "ListenBrainz",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{status}",
    description: "Playback status",
    example: "Last played",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{time}",
    description: "Relative playback time as a Discord timestamp",
    example: "5 minutes ago",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{plays}",
    description: "Track play count when the provider includes it",
    example: "12",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{duration.seconds}",
    description: "Track duration in seconds",
    example: "331",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{duration}",
    description: "Track duration as minutes and seconds",
    example: "5:31",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{timestamp}",
    description: "Playback time as Unix seconds for Discord timestamps",
    example: "1797820538",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{time.full}",
    description: "Full playback date and time as a Discord timestamp",
    example: "December 20, 2026 9:35 PM",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{playback}",
    description: "Playback status and full time when available",
    example: "Last played · December 20, 2026 9:35 PM",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{playback.details}",
    description: "Provider, track plays, and duration when available",
    example: "ListenBrainz · 12 plays · 5:31",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{artist.plays}",
    description: "Artist scrobbles",
    example: "69",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{album.plays}",
    description: "Album scrobbles",
    example: "23",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{track.plays}",
    description: "Track scrobbles",
    example: "12",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{listener.plays}",
    description: "Total account scrobbles",
    example: "20,809",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{track.details}",
    description: "Artist and album when available",
    example: "Massive Attack · Mezzanine",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{artwork}",
    description: "Use as the Thumbnail URL in a Components V2 section",
    example: "Album cover",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{listener.id}",
    description: "Discord user ID",
    example: "123456789012345678",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{listener.url}",
    description: "Discord profile URL for the listener",
    example: "https://discord.com/users/123456789012345678",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{listener.username}",
    description: "Discord username",
    example: "moonroom",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{listener}",
    description: "Discord display name",
    example: "Samy Listener",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{listener.link}",
    description: "Display name linked to the listener’s Discord user",
    example: "Samy Listener",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{username}",
    description: "Username on the connected service",
    example: "moonroom",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{track.mbid}",
    description: "MusicBrainz recording ID",
    example: "98255a8c-017a-4bc7-8dd6-1fa36124572b",
    category: "music",
    contextOnly: ["music"],
  },
  {
    key: "{track.link}",
    description: "Linked track title when available",
    example: "Teardrop",
    category: "music",
    contextOnly: ["music"],
  },

  {
    key: "{role}",
    description: "Mention the configured birthday role",
    example: "@Birthday",
    category: "birthday",
    contextOnly: ["birthday"],
  },
  {
    key: "{role.name}",
    description: "Name of the birthday role",
    example: "Birthday",
    category: "birthday",
    contextOnly: ["birthday"],
  },
  {
    key: "{role.id}",
    description: "ID of the birthday role",
    example: "987654321098765432",
    category: "birthday",
    contextOnly: ["birthday"],
  },
];

const categoryLabels: Record<VariableCategory, string> = {
  user: "User",
  member: "Member (server-specific)",
  guild: "Guild (server)",
  time: "Time",
  invoke: "Moderation/Invoke",
  welcome: "Welcome/Leave",
  birthday: "Birthdays",
  music: "Listening",
};

const categoryIcons: Record<VariableCategory, string> = {
  user: "👤",
  member: "🎫",
  guild: "🏰",
  time: "🕐",
  invoke: "⚖️",
  welcome: "👋",
  birthday: "🎂",
  music: "🎵",
};

interface VariablePickerProps {
  context: VariableCategory | VariableCategory[];
  onInsert: (variable: string) => void;
  triggerLabel?: string;
  className?: string;
}

export function VariablePicker({
  context,
  onInsert,
  triggerLabel = "Insert variable",
  className,
}: VariablePickerProps) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const inserted = useRef(false);

  const contexts = Array.isArray(context) ? context : [context];

  const filteredVariables = allVariables
    .filter((v) => {
      if (contexts.includes("music")) return v.category === "music";
      if (v.contextOnly && !v.contextOnly.some((c) => contexts.includes(c))) {
        return false;
      }
      return contexts.includes(v.category) || !v.contextOnly;
    })
    .filter((v) => {
      if (!search) return true;
      const query = search.toLowerCase();
      return (
        v.key.toLowerCase().includes(query) ||
        v.description.toLowerCase().includes(query) ||
        v.example.toLowerCase().includes(query)
      );
    });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn("w-full justify-start gap-2", className)}
        >
          <Search className="size-4" />
          <span>{triggerLabel}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[min(400px,calc(100vw-2rem))] max-h-[500px] p-0"
        align="end"
        onCloseAutoFocus={(event) => {
          if (inserted.current) event.preventDefault();
          inserted.current = false;
        }}
      >
        <div className="p-3 border-b">
          <Input
            placeholder="Search variables..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="text-sm"
          />
        </div>
        <div className="max-h-[400px] overflow-y-auto p-3">
          {filteredVariables.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No variables found
            </p>
          ) : (
            Object.entries(
              filteredVariables.reduce(
                (acc, v) => {
                  const cat = v.category;
                  if (!acc[cat]) acc[cat] = [];
                  acc[cat].push(v);
                  return acc;
                },
                {} as Record<VariableCategory, Variable[]>,
              ),
            ).map(([category, vars]) => {
              const cat = category as VariableCategory;
              return (
                <div key={category} className="mb-4">
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                    <span>{categoryIcons[cat]}</span>
                    {categoryLabels[cat]}
                  </h4>
                  <div className="grid gap-1.5">
                    {vars.map((v) => (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() => {
                          onInsert(v.key);
                          inserted.current = true;
                          setOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-md p-2 text-left text-xs transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        <code className="font-mono text-foreground flex-1 text-nowrap overflow-hidden text-ellipsis">
                          {v.key}
                        </code>
                        <span className="text-muted-foreground hidden sm:block max-w-[120px] truncate">
                          {v.description}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function InlineVariablePicker({
  context,
  onInsert,
  className,
}: {
  context: VariableCategory | VariableCategory[];
  onInsert: (variable: string) => void;
  className?: string;
}) {
  const [search, setSearch] = useState("");
  const contexts = Array.isArray(context) ? context : [context];

  const filteredVariables = allVariables
    .filter((v) => {
      if (v.contextOnly && !v.contextOnly.some((c) => contexts.includes(c))) {
        return false;
      }
      return contexts.includes(v.category) || !v.contextOnly;
    })
    .filter((v) => {
      if (!search) return true;
      const query = search.toLowerCase();
      return (
        v.key.toLowerCase().includes(query) ||
        v.description.toLowerCase().includes(query) ||
        v.example.toLowerCase().includes(query)
      );
    });

  const grouped = filteredVariables.reduce(
    (acc, v) => {
      const cat = v.category;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(v);
      return acc;
    },
    {} as Record<VariableCategory, Variable[]>,
  );

  return (
    <div className={cn("space-y-2", className)}>
      <Input
        placeholder="Search variables..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="text-sm"
      />
      <div className="max-h-60 overflow-y-auto space-y-2">
        {Object.entries(grouped).map(([category, vars]) => {
          const cat = category as VariableCategory;
          return (
            <div key={category} className="space-y-1">
              <h5 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <span>{categoryIcons[cat]}</span>
                {categoryLabels[cat]}
              </h5>
              <div className="flex flex-wrap gap-1">
                {vars.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => onInsert(v.key)}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono text-foreground bg-muted hover:bg-accent hover:text-accent-foreground transition-colors"
                    title={v.description}
                  >
                    {v.key}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
