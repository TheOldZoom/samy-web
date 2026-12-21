import {
  Cake,
  ClipboardList,
  LayoutGrid,
  Link2,
  LockKeyhole,
  Mail,
  MessageSquare,
  MessageSquareLock,
  Pin,
  Settings2,
  Blocks,
  Terminal,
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
  modules: {
    label: "Modules",
    icon: Blocks,
    detail: "Choose which features Samy runs in this server.",
    category: "general",
  },
  commands: {
    label: "Commands",
    icon: Terminal,
    detail: "Set who can use commands and where they can use them.",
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
    detail: "Choose what server activity Samy collects.",
    category: "general",
  },
  showcase: {
    label: "Showcase",
    icon: Store,
    detail: "Manage how your server appears in the public directory.",
    category: "community",
  },
  "welcome-leave": {
    label: "Member messages",
    icon: MessageSquare,
    detail: "Configure messages for member joins, departures, and boosts.",
    category: "community",
  },
  "sticky-messages": {
    label: "Sticky Messages",
    icon: Pin,
    detail: "Keep a message near the bottom of an active text channel.",
    category: "community",
  },
  "mention-links": {
    label: "Mention Links",
    icon: Link2,
    detail: "Choose which sites Samy previews when mentioned with a link.",
    category: "community",
  },
  birthdays: {
    label: "Birthdays",
    icon: Cake,
    detail: "Configure birthday announcements, channels, and roles.",
    category: "community",
  },
  confessions: {
    label: "Confessions",
    icon: MessageSquareLock,
    detail: "Set up anonymous submissions, approval, and cooldowns.",
    category: "community",
  },
  invoke: {
    label: "Invoke messages",
    icon: Mail,
    detail: "Customize punishment DMs, command replies, and jail notices.",
    category: "moderation",
  },
  automod: {
    label: "AutoMod",
    icon: ShieldCheck,
    detail: "Manage automatic moderation rules, strikes, and incidents.",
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
  reports: {
    label: "Reports",
    icon: ClipboardList,
    detail: "Choose where Samy sends message reports.",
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
export const welcomeViews = [
  "welcome",
  "leave",
  "welcome-dms",
  "boost-thanks",
] as const;
export type WelcomeView = (typeof welcomeViews)[number];

export function welcomeView(value: string | null | undefined): WelcomeView {
  return welcomeViews.find((view) => view === value) ?? "welcome";
}

export function welcomeSettingsHref(guildId: string, view: WelcomeView) {
  return (
    sectionHref(guildId, "welcome-leave") +
    (view === "welcome" ? "" : `?view=${view}`)
  );
}

export type FeatureSection =
  "modules" | "commands" | "sticky-messages" | "mention-links";

export function isFeatureSection(section: Section): section is FeatureSection {
  return (
    section === "modules" ||
    section === "commands" ||
    section === "sticky-messages" ||
    section === "mention-links"
  );
}
export type EditorSection = Exclude<Section, "cases" | "automod" | FeatureSection>;
export type GuildSection = EditorSection | FeatureSection | "automod";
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
  lockdownChannels?: Array<
    Resource & { canManage?: boolean; textBased?: boolean }
  >;
  categories?: Array<Resource & { canManage?: boolean }>;
  moderationBlocker?: string | null;
  config: {
    mentionLinksEnabled: boolean;
    publicShowcaseEnabled: boolean;
    analyticsEnabled: boolean;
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
      moderatorRoleIds?: string[];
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
    confessions?: {
      enabled: boolean;
      mode: "APPROVAL" | "AUTOMATIC";
      publicChannelId: string | null;
      reviewChannelId: string | null;
      cooldownSeconds: number;
      createThreads: boolean;
    };
    reports?: {
      reportsEnabled: boolean;
      reportChannelId: string | null;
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
