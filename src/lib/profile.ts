import type { Session } from "./auth";

export const activityLabels = {
  messages: "Messages sent",
  invites: "Invites created",
  inviteJoins: "Joins from your invites",
  serverJoins: "Servers joined",
  voiceSeconds: "Time in voice",
  commands: "Commands used",
} as const;

export const sharingLabels = {
  shareMessages: activityLabels.messages,
  shareInvites: activityLabels.invites,
  shareInviteJoins: activityLabels.inviteJoins,
  shareServerJoins: activityLabels.serverJoins,
  shareVoice: activityLabels.voiceSeconds,
  shareCommands: activityLabels.commands,
  shareBirthday: "Birthday",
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
  family?: Record<"spouses" | "parents" | "children", FamilyGroup>;
};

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
