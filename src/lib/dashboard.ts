import {
  Cake,
  ClipboardList,
  LayoutGrid,
  LockKeyhole,
  Mail,
  MessageSquare,
  Settings2,
  Shield,
  ShieldCheck,
  Store,
  ScrollText,
  TicketCheck,
} from "lucide-react";
import type { ConfiguredInvokeMessage } from "./invoke-messages";

export const sections = {
  overview: {
    label: "Overview",
    icon: LayoutGrid,
    detail: "See how Samy is set up in this server.",
    category: "general",
  },
  logs: {
    label: "Server logs",
    icon: ScrollText,
    detail: "Choose where Samy posts server activity.",
    category: "activity",
  },
  invites: {
    label: "Invites",
    icon: TicketCheck,
    detail: "Review invite usage and leaderboard.",
    category: "activity",
  },
  general: {
    label: "General",
    icon: Settings2,
    detail: "Control link previews for your server.",
    category: "general",
  },
  showcase: {
    label: "Showcase",
    icon: Store,
    detail: "Manage how your server appears in the public directory.",
    category: "community",
  },
  "welcome-leave": {
    label: "Welcome & Leave",
    icon: MessageSquare,
    detail: "Configure messages for when members join or leave.",
    category: "community",
  },
  birthdays: {
    label: "Birthdays",
    icon: Cake,
    detail: "Configure birthday announcements, channels, and roles.",
    category: "community",
  },
  invoke: {
    label: "Invoke messages",
    icon: Mail,
    detail: "Customize punishment DMs, command replies, and jail notices.",
    category: "moderation",
  },
  moderation: {
    label: "Moderation",
    icon: Shield,
    detail: "Set up the roles and channel Samy uses for moderation.",
    category: "moderation",
  },
  verification: {
    label: "Verification",
    icon: ShieldCheck,
    detail: "Set up member verification and choose when to alert moderators.",
    category: "moderation",
  },
  cases: {
    label: "Moderation records",
    icon: ClipboardList,
    detail: "Review cases, warnings, and private member notes.",
    category: "moderation",
  },
  lockdown: {
    label: "Lockdown",
    icon: LockKeyhole,
    detail: "Choose the channels and roles affected by the lockdown command.",
    category: "moderation",
  },
};

export const sectionCategories = {
  general: { label: "General", order: 1 },
  activity: { label: "Activity", order: 2 },
  community: { label: "Community", order: 3 },
  moderation: { label: "Moderation", order: 4 },
} as const;

export type Section = keyof typeof sections;
export type EditorSection = Exclude<Section, "cases">;
export type Installation = "installed" | "uninstalled" | "unknown";
export type Resource = { id: string; name: string };
export type MessageEvent = "welcome" | "leave";
export const events = ["welcome", "leave"] as const;
export type ConfiguredMessage = { channelId: string; message: string };
export type GuildData = {
  guild: Resource & {
    icon?: string | null;
    banner?: string | null;
    description?: string | null;
    memberCount: number;
  };
  isAdmin: boolean;
  channels: Array<
    Resource & {
      canSend?: boolean;
      canEmbed?: boolean;
      canCreateShowcaseInvite?: boolean;
    }
  >;
  roles: Array<Resource & { editable?: boolean }>;
  lockdownChannels?: Array<Resource & { canManage?: boolean }>;
  categories?: Array<Resource & { canManage?: boolean }>;
  moderationBlocker?: string | null;
  config: {
    mentionLinksEnabled: boolean;
    publicShowcaseEnabled: boolean;
    analyticsEnabled: boolean;
    analyticsRetentionDays: number;
    showcase?: {
      tags: string[];
      description?: string | null;
      channelId: string | null;
      joinAvailable: boolean;
      cleanupPending: boolean;
      bumpedAt: string | null;
    };
    welcome: ConfiguredMessage[];
    leave: ConfiguredMessage[];
    invoke: ConfiguredInvokeMessage[];
    moderation: {
      imageMuteRoleId: string | null;
      reactionMuteRoleId: string | null;
      jailRoleId: string | null;
      jailChannelId: string | null;
    };
    verification: {
      enabled: boolean;
      roleId: string | null;
      panelChannelId: string | null;
      logChannelId: string | null;
      accountAgeEnabled: boolean;
      accountAgeDays: number;
      joinBurstEnabled: boolean;
      joinBurstCount: number;
      joinBurstWindowMinutes: number;
    };
    birthday: {
      enabled: boolean;
      channelId: string | null;
      roleId: string | null;
      message: string | null;
    };
    lockdownChannels: string[];
    lockdownCategories: string[];
    lockdownRoles: string[];
    lockdownActive: boolean;
  };
};

export function sectionHref(guildId: string, section: Section = "overview") {
  return `/dashboard/${guildId}${section === "overview" ? "" : `/${section}`}`;
}

export function resourceName(
  items: Resource[],
  id: string,
  kind: "channel" | "category" | "role",
) {
  const item = items.find((entry) => entry.id === id);
  return item
    ? `${kind === "channel" ? "#" : ""}${item.name}`
    : `Missing ${kind} (${id})`;
}
