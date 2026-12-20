import type { Session } from "./auth";

export const activityLabels = {
  messages: "Messages sent",
  inviteJoins: "Joins from your invites",
  voiceSeconds: "Time in voice",
  commands: "Commands used",
} as const;

export const sharingLabels = {
  shareMessages: activityLabels.messages,
  shareInviteJoins: activityLabels.inviteJoins,
  shareVoice: activityLabels.voiceSeconds,
  shareCommands: activityLabels.commands,
  shareBirthday: "Birthday",
  shareTimezone: "Share timezone and local time",
} as const;

export type ProfilePreferences = Record<keyof typeof sharingLabels, boolean>;

export type Birthday = { month: number; day: number };
type FamilyGroup = { count: number; names: string[] };

export type WebsiteProfile = Session["user"] & {
  displayName: string;
  banner: string | null;
  accentColor: number | null;
  activity?: Partial<Record<keyof typeof activityLabels, number>>;
  birthday?: Birthday | null;
  timezone?: string;
  family?: Record<"spouses" | "parents" | "children", FamilyGroup>;
};

export function formatProfileTime(timeZone: string, timestamp: number) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
    }).format(timestamp);
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

export type FamilyMember = Pick<
  WebsiteProfile,
  "id" | "username" | "displayName" | "avatar"
> & {
  generation: number;
  hasProfile: boolean;
};

export type FamilyEdge = {
  from: string;
  to: string;
  type: "adoption" | "marriage";
};

export type WebsiteFamily = {
  rootId: string;
  members: FamilyMember[];
  edges: FamilyEdge[];
  limitReached: boolean;
};
