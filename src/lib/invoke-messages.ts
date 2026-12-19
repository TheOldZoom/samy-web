export const invokeDmTypes = [
  "automod",
  "ban",
  "jail",
  "kick",
  "mute",
  "unban",
  "unjail",
  "unmute",
  "warn",
] as const;

export const invokeMessageTypes = [
  "ban",
  "jail",
  "jailchannel",
  "kick",
  "mute",
  "unban",
  "unjail",
  "unmute",
  "warn",
] as const;

export type InvokeDmType = (typeof invokeDmTypes)[number];
export type InvokeMessageType = (typeof invokeMessageTypes)[number];
export type InvokeTarget = "dm" | "message";
export type InvokeType = InvokeDmType | InvokeMessageType;

export type ConfiguredInvokeMessage = {
  target: InvokeTarget;
  type: InvokeType;
  message: string;
};

export const invokeTypeInfo: Record<
  InvokeType,
  { label: string; detail: string }
> = {
  automod: {
    label: "AutoMod",
    detail:
      "Sent when an AutoMod rule or escalation step has member DMs enabled. Warnings use the Warn template.",
  },
  ban: { label: "Ban", detail: "Sent after a ban or temporary ban." },
  jail: { label: "Jail", detail: "Sent after a member is jailed." },
  jailchannel: {
    label: "Jail channel",
    detail: "Posted in the configured jail channel when a member is jailed.",
  },
  kick: { label: "Kick", detail: "Sent after a member is kicked." },
  mute: {
    label: "Mute",
    detail: "Sent after a timeout or image/reaction mute.",
  },
  unban: { label: "Unban", detail: "Sent after a user is unbanned." },
  unjail: { label: "Unjail", detail: "Sent after a member is unjailed." },
  unmute: {
    label: "Unmute",
    detail: "Sent after a timeout or mute role is removed.",
  },
  warn: { label: "Warn", detail: "Sent after a member is warned." },
};

export const invokeGroups: Array<{
  target: InvokeTarget;
  label: string;
  detail: string;
  types: readonly InvokeType[];
}> = [
  {
    target: "dm",
    label: "Direct messages",
    detail:
      "Sent to the member. Every DM automatically ends with a disabled Sent from button.",
    types: invokeDmTypes,
  },
  {
    target: "message",
    label: "Command responses",
    detail:
      "Replaces the normal success reply. Validation and error replies keep the default.",
    types: invokeMessageTypes,
  },
];

export function isInvokeTarget(value: unknown): value is InvokeTarget {
  return value === "dm" || value === "message";
}

export function isInvokeTypeForTarget(
  target: InvokeTarget,
  type: string,
): type is InvokeType {
  return target === "dm"
    ? (invokeDmTypes as readonly string[]).includes(type)
    : (invokeMessageTypes as readonly string[]).includes(type);
}

export function invokeKey(target: InvokeTarget, type: InvokeType) {
  return `${target}:${type}`;
}
