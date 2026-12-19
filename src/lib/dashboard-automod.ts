export const samyDetectors = {
  words: "Banned words",
  regex: "Custom text patterns (regex)",
  rate: "Too many messages",
  duplicate: "Duplicate messages",
  mentions: "Too many mentions",
  invite: "Discord invites",
  domainAllow: "Links to unapproved websites",
  domainBlock: "Links to blocked websites",
  caps: "Too many capital letters",
  emoji: "Too many emoji",
  repeat: "Repeated characters",
  zalgo: "Distorted text (Zalgo)",
  attachments: "Too many attachments",
  stickers: "Too many stickers",
} as const;

export const discordDetectors = {
  keyword: "Discord keywords",
  discordSpam: "Discord spam",
  preset: "Discord’s built-in word lists",
  mentionSpam: "Discord mention spam",
} as const;

export type NativeKind = keyof typeof discordDetectors;
export type Kind = keyof typeof samyDetectors | NativeKind;
export type Detector = {
  kind: Kind;
  count?: number;
  percent?: number;
  minimum?: number;
  scope?: "server" | "channel";
  seconds?: number;
  words?: string[];
  patterns?: string[];
  domains?: string[];
  presets?: number[];
  allow?: string[];
  raidProtection?: boolean;
};
export const actions = {
  log: "Log only",
  delete: "Delete message",
  warn: "Warn member",
  timeout: "Timeout member",
  kick: "Kick member",
  ban: "Ban member",
  jail: "Jail member",
} as const;

export type Action = {
  kind: keyof typeof actions;
  dm: boolean;
  seconds?: number;
};
export type Exceptions = {
  users: string[];
  roles: string[];
  channels: string[];
};
export type Definition = {
  name: string;
  enabled: boolean;
  engine: "samy" | "discord";
  detector: Detector;
  action: Action;
  weight: number;
  native?: { block: boolean; blockMessage: string; timeoutSeconds?: number };
};
export type Rule = {
  id: string;
  revision: number;
  definition: Definition;
  exceptions: Exceptions;
  native: {
    state: string;
    error: string | null;
    discordId: string | null;
    adopted: boolean;
  } | null;
};
export type Step = {
  id: string;
  threshold: number;
  action: Action;
  approvedAt?: string;
  approvedBy?: string;
};
export type DiscordRule = {
  id: string;
  name: string;
  trigger_type: number;
  event_type: number;
  enabled: boolean;
  exempt_channels: string[];
  exempt_roles: string[];
  actions: {
    type: number;
    metadata?: { duration_seconds?: number; channel_id?: string };
  }[];
};
export type AutoModData = {
  enabled: boolean;
  maxRules: number;
  revision: number;
  rules: Rule[];
  exemptions: Exceptions;
  expiryDays: number;
  steps: Step[];
  external: DiscordRule[];
  discovery: { state?: string; error?: string };
  nativeActions: { block: boolean; timeout: boolean };
  slots: Record<NativeKind, { max: number; remaining: number | null }>;
  syncIssues: { id: string; state: string; error: string | null }[];
  canReview: boolean;
  isAdmin: boolean;
};

export type TestResult = {
  reason: string | null;
  exempt: string | null;
  proprietary: boolean;
  nativeWarning?: string;
  actions: string[];
  weight: number;
  activeWeight: number | null;
  escalation?: number;
  expiryDays: number;
};
export type Incident = {
  id: string;
  userId: string;
  channelId: string | null;
  messageId: string | null;
  content: string | null;
  evidence?: string[];
  createdAt: string;
  caseNumber: number | null;
  processedAt: string | null;
  matches: { ruleId: string; name: string; reason: string; engine: string }[];
  strike: {
    weight: number;
    expiresAt: string;
    reversedAt: string | null;
    reversedBy: string | null;
    reversalReason: string | null;
  } | null;
  attempts: {
    slot: string;
    action: string;
    status: string;
    detail: string | null;
  }[];
};
export type IncidentPage = { rows: Incident[]; next: string | null };

export const emptyExceptions: Exceptions = {
  users: [],
  roles: [],
  channels: [],
};
export const severe = (action: Action) =>
  ["kick", "ban", "jail"].includes(action.kind);

export function newDetector(kind: Kind): Detector {
  switch (kind) {
    case "rate":
    case "duplicate":
      return { kind, count: 5, seconds: 10, scope: "channel" };
    case "mentions":
    case "repeat":
    case "zalgo":
    case "emoji":
      return { kind, count: 5 };
    case "attachments":
    case "stickers":
      return { kind, count: 2 };
    case "caps":
      return { kind, minimum: 10, percent: 80 };
    case "words":
      return { kind, words: [] };
    case "domainAllow":
    case "domainBlock":
      return { kind, domains: [] };
    case "keyword":
      return { kind, words: [], patterns: [], allow: [] };
    case "regex":
      return { kind, patterns: [] };
    case "preset":
      return { kind, presets: [1], allow: [] };
    case "mentionSpam":
      return { kind, count: 5, raidProtection: false };
    default:
      return { kind };
  }
}

export const newRule = (): Definition => ({
  name: "",
  enabled: false,
  engine: "samy",
  detector: newDetector("words"),
  action: { kind: "log", dm: false },
  weight: 1,
});
