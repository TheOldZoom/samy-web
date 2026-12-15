"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { Alert, AlertDescription } from "./ui/alert";
import { DashboardConfirm } from "./dashboard-confirm";
import { DashboardSettingsForm } from "./dashboard-settings-form";
import { SearchableSelect } from "./ui/searchable-select";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { CircleAlert, Plus, X } from "lucide-react";
import { resourceName, type GuildData, type Resource } from "@/lib/dashboard";
import { waitForModerationJob } from "@/lib/moderation-jobs";

type SettingsPayload = Record<string, unknown>;
export type Commit = (payload: SettingsPayload) => Promise<boolean>;
export type CommitBatch = (payloads: SettingsPayload[]) => Promise<number>;
type SettingsProps = { data: GuildData; busy: boolean; commit: Commit };

const generalSettings = {
  mentionLinksEnabled: {
    label: "Mention link previews",
    detail: "Show a preview when someone mentions Samy with a link.",
  },
};

export function GeneralSettings({ data, busy, commit }: SettingsProps) {
  const [draft, setDraft] = useState<
    Partial<Record<keyof typeof generalSettings, boolean>>
  >({});
  const keys = Object.keys(generalSettings) as Array<
    keyof typeof generalSettings
  >;
  const changes = Object.fromEntries(
    keys
      .filter(
        (key) => draft[key] !== undefined && draft[key] !== data.config[key],
      )
      .map((key) => [key, draft[key]]),
  );
  const dirty = Object.keys(changes).length > 0;
  return (
    <DashboardSettingsForm
      className="grid min-w-0 gap-4"
      dirty={dirty}
      busy={busy}
      onDiscard={() => setDraft({})}
      onSave={async () => {
        if (await commit({ section: "general", changes })) setDraft({});
      }}
    >
      <div className="panel divide-y divide-border">
        {keys.map((key) => (
          <label
            className="flex min-w-0 items-center justify-between gap-2.5 px-3 py-3 sm:gap-3 sm:px-4"
            key={key}
          >
            <span>
              <strong>{generalSettings[key].label}</strong>
              <span className="mt-0.5 block text-sm text-muted-foreground">
                {generalSettings[key].detail}
              </span>
            </span>
            <Switch
              className="shrink-0"
              checked={draft[key] ?? data.config[key]}
              disabled={busy}
              onCheckedChange={(checked) =>
                setDraft((current) => ({ ...current, [key]: checked }))
              }
              aria-label={generalSettings[key].label}
            />
          </label>
        ))}
      </div>
    </DashboardSettingsForm>
  );
}

function ResourceSelect({
  entries,
  value,
  onChange,
  kind,
  disabled,
  empty,
  label,
}: {
  entries: Resource[];
  value: string;
  onChange: (value: string) => void;
  kind: "channel" | "category" | "role";
  disabled: boolean;
  empty: string;
  label: string;
}) {
  const options = [
    { id: "", label: empty },
    ...entries.map(({ id }) => ({
      id,
      label: resourceName(entries, id, kind),
    })),
  ];
  if (value && !entries.some(({ id }) => id === value))
    options.push({ id: value, label: resourceName(entries, value, kind) });

  return (
    <SearchableSelect
      label={label}
      options={options}
      value={value}
      onChange={onChange}
      disabled={disabled}
      placeholder={empty}
    />
  );
}

function accessBlocker(data: GuildData) {
  return !data.isAdmin
    ? "Administrator permission is required to change these settings."
    : data.moderationBlocker;
}

const muteRoleSettings = [
  { key: "imageMuteRoleId", label: "Image mute role" },
  { key: "reactionMuteRoleId", label: "Reaction mute role" },
] as const;

type MuteRoleKey = (typeof muteRoleSettings)[number]["key"];
type JailDraft = { role: string; channel: string; apply?: boolean };

function MuteRole({
  label,
  data,
  current,
  draft,
  change,
  roles,
  disabled,
}: {
  label: string;
  data: GuildData;
  current: string;
  draft?: string;
  change: (value: string) => void;
  roles: Resource[];
  disabled: boolean;
}) {
  return (
    <section className="panel grid min-w-0 gap-3 px-3.5 py-4 sm:px-5">
      <div className="grid gap-1.5">
        <span className="font-semibold">{label}</span>
        <ResourceSelect
          label={label}
          entries={roles}
          value={draft ?? current}
          onChange={change}
          kind="role"
          disabled={disabled}
          empty="Create or reuse a role"
        />
      </div>
      {current && !roles.some(({ id }) => id === current) && (
        <p className="text-warning">
          {data.roles.some(({ id }) => id === current)
            ? "Samy can’t manage the configured role."
            : "The configured role was deleted."}
        </p>
      )}
      {draft === undefined && !current && (
        <Button
          variant="outline"
          className="w-fit"
          type="button"
          disabled={disabled}
          onClick={() => change("")}
        >
          Prepare role setup
        </Button>
      )}
    </section>
  );
}

function JailSettings({
  value,
  change,
  roles,
  channels,
  dirty,
  valid,
  disabled,
}: {
  value: JailDraft;
  change: (value: JailDraft) => void;
  roles: Resource[];
  channels: Resource[];
  dirty: boolean;
  valid: boolean;
  disabled: boolean;
}) {
  return (
    <section className="panel grid min-w-0 gap-3 px-3.5 py-4 sm:px-5">
      <h2 className="text-lg">Jail setup</h2>
      <p className="text-sm text-muted-foreground">
        Samy applies channel permission overrides for the jail role.
      </p>
      <div className="grid gap-1.5">
        <span className="font-semibold">Jail role</span>
        <ResourceSelect
          label="Jail role"
          entries={roles}
          value={value.role}
          onChange={(role) => change({ ...value, role })}
          kind="role"
          disabled={disabled}
          empty="Create or reuse a role"
        />
      </div>
      <div className="grid gap-1.5">
        <span className="font-semibold">Jail channel</span>
        <ResourceSelect
          label="Jail channel"
          entries={channels}
          value={value.channel}
          onChange={(channel) => change({ ...value, channel })}
          kind="channel"
          disabled={disabled}
          empty="Create or reuse a channel"
        />
      </div>
      {!valid && (
        <p className="text-warning">
          Choose a channel and role Samy can manage, or select the setup
          defaults.
        </p>
      )}
      {!dirty && (
        <Button
          variant="outline"
          className="w-fit"
          type="button"
          onClick={() => change({ ...value, apply: true })}
          disabled={disabled || !valid}
        >
          Prepare jail setup
        </Button>
      )}
    </section>
  );
}

export function ModerationSettings({
  data,
  busy,
  commitBatch,
}: {
  data: GuildData;
  busy: boolean;
  commitBatch: CommitBatch;
}) {
  const [muteDrafts, setMuteDrafts] = useState<
    Partial<Record<MuteRoleKey, string>>
  >({});
  const [jailDraft, setJailDraft] = useState<JailDraft>();
  const [confirming, setConfirming] = useState(false);
  const blocker = accessBlocker(data);
  const disabled = busy || Boolean(blocker);
  const roles = data.roles.filter((role) => role.editable !== false);
  const currentJail = {
    role: data.config.moderation.jailRoleId ?? "",
    channel: data.config.moderation.jailChannelId ?? "",
  };
  const jail = jailDraft ?? currentJail;
  const jailChanged = Boolean(
    jailDraft &&
    (jailDraft.apply ||
      jail.role !== currentJail.role ||
      jail.channel !== currentJail.channel),
  );
  const validJail =
    (!jail.role || roles.some(({ id }) => id === jail.role)) &&
    (!jail.channel || data.channels.some(({ id }) => id === jail.channel));
  const muteChanges = muteRoleSettings.flatMap(({ key }) => {
    const draft = muteDrafts[key];
    if (
      draft === undefined ||
      (draft !== "" && draft === data.config.moderation[key])
    )
      return [];
    return [{ section: "moderation", key, roleId: draft || null }];
  });
  const dirty = muteChanges.length > 0 || jailChanged;
  const valid = !blocker && (!jailChanged || validJail);

  async function save() {
    if (disabled || !dirty || !valid) return;
    const changes = jailChanged
      ? [
          ...muteChanges,
          {
            section: "moderation",
            key: "jail",
            roleId: jail.role || null,
            channelId: jail.channel || null,
          },
        ]
      : muteChanges;
    const savedCount = await commitBatch(changes);
    if (!savedCount) return;
    setMuteDrafts((current) => {
      const next = { ...current };
      for (const { key } of muteChanges.slice(0, savedCount)) delete next[key];
      return next;
    });
    if (jailChanged && savedCount === changes.length) setJailDraft(undefined);
  }

  return (
    <DashboardSettingsForm
      className="grid min-w-0 gap-4"
      dirty={dirty}
      busy={busy}
      valid={valid}
      onDiscard={() => {
        setMuteDrafts({});
        setJailDraft(undefined);
      }}
      onSave={() => {
        if (jailChanged) setConfirming(true);
        else return save();
      }}
    >
      <DashboardConfirm
        open={confirming}
        setOpen={setConfirming}
        title="Apply jail setup?"
        detail="Samy will change Discord channel permissions to isolate members with the jail role."
        action={
          muteChanges.length
            ? "Save changes and apply jail setup"
            : "Apply jail setup"
        }
        confirm={save}
      />
      {blocker && (
        <Alert role="status" className="border-border">
          <CircleAlert aria-hidden className="text-warning" />
          <AlertDescription>
            <p>{blocker}</p>
            <Button asChild variant="outline" size="sm">
              <a
                href={`https://discord.com/channels/${data.guild.id}`}
                target="_blank"
                rel="noreferrer"
              >
                Open server in Discord
              </a>
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <div className="grid min-w-0 gap-3 lg:grid-cols-2">
        {muteRoleSettings.map(({ key, label }) => (
          <MuteRole
            key={key}
            label={label}
            data={data}
            current={data.config.moderation[key] ?? ""}
            draft={muteDrafts[key]}
            change={(draft) =>
              setMuteDrafts((current) => ({ ...current, [key]: draft }))
            }
            roles={roles}
            disabled={disabled}
          />
        ))}
      </div>
      <JailSettings
        value={jail}
        change={setJailDraft}
        roles={roles}
        channels={data.channels}
        dirty={jailChanged}
        valid={validJail}
        disabled={disabled}
      />
    </DashboardSettingsForm>
  );
}

function Targets({
  kind,
  items,
  ids,
  change,
  disabled,
}: {
  kind: "channel" | "category" | "role";
  items: Resource[];
  ids: string[];
  change: (id: string, add: boolean) => void;
  disabled: boolean;
}) {
  const [selected, setSelected] = useState("");
  const available = items.filter(({ id }) => !ids.includes(id));
  const title =
    kind === "channel"
      ? "Channels"
      : kind === "category"
        ? "Categories"
        : "Roles";
  return (
    <section className="panel grid min-w-0 content-start gap-3 px-3.5 py-4 sm:px-5 [&_label]:grid [&_label]:gap-1.5 [&_label]:text-sm [&_label]:font-medium [&_h2]:text-lg">
      <h2>
        {title}{" "}
        <span className="text-sm font-normal text-muted-foreground">
          ({ids.length})
        </span>
      </h2>
      {ids.length ? (
        <ul className="panel divide-y divide-border">
          {ids.map((id) => (
            <li
              className="flex min-w-0 items-center justify-between gap-2.5 px-3 py-2 sm:gap-3 sm:px-4"
              key={id}
            >
              <span
                className={
                  items.some((item) => item.id === id)
                    ? "min-w-0 wrap-anywhere"
                    : "min-w-0 wrap-anywhere text-warning"
                }
              >
                {resourceName(items, id, kind)}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                type="button"
                aria-label={`Remove ${resourceName(items, id, kind)}`}
                disabled={disabled}
                onClick={() => change(id, false)}
              >
                <X size={17} />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No {kind === "category" ? "categories" : `${kind}s`} configured yet.
        </p>
      )}
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
        <div className="grid min-w-0 gap-1.5">
          <span className="font-semibold">Choose a {kind}</span>
          <ResourceSelect
            label={`Choose a ${kind}`}
            entries={available}
            value={selected}
            onChange={setSelected}
            kind={kind}
            disabled={disabled || !available.length}
            empty={`Select a ${kind}`}
          />
        </div>
        <Button
          variant="outline"
          type="button"
          disabled={disabled || !selected}
          onClick={() => {
            change(selected, true);
            setSelected("");
          }}
        >
          <Plus size={16} aria-hidden /> Add {kind}
        </Button>
      </div>
    </section>
  );
}

export function LockdownSettings({
  data,
  busy,
  commit,
  refreshGuildData,
}: SettingsProps & { refreshGuildData: () => Promise<void> }) {
  const router = useRouter();
  const [changes, setChanges] = useState<{
    channel: Record<string, boolean>;
    category: Record<string, boolean>;
    role: Record<string, boolean>;
  }>({ channel: {}, category: {}, role: {} });
  const [actionBusy, setActionBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const current = {
    channel: data.config.lockdownChannels,
    category: data.config.lockdownCategories ?? [],
    role: data.config.lockdownRoles,
  };
  const pendingChanges = (["channel", "category", "role"] as const).flatMap(
    (targetType) =>
      Object.entries(changes[targetType])
        .filter(([id, add]) => current[targetType].includes(id) !== add)
        .map(([targetId, add]) => ({
          targetId,
          targetType,
          action: add ? "add" : "remove",
        })),
  );
  const dirty = pendingChanges.length > 0;
  const blockedChannels =
    data.lockdownChannels?.filter(
      (channel) =>
        channel.canManage === false &&
        (changes.channel[channel.id] ?? current.channel.includes(channel.id)),
    ) ?? [];
  const blockedCategories =
    data.categories?.filter(
      (category) =>
        category.canManage === false &&
        (changes.category[category.id] ??
          current.category.includes(category.id)),
    ) ?? [];
  async function changeLockdown() {
    const active = !data.config.lockdownActive;
    setActionBusy(true);
    try {
      const response = await fetch(
        `/api/dashboard/guilds/${data.guild.id}/lockdown`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            active,
            reason: reason.trim() || undefined,
          }),
        },
      );
      const result = (await response.json()) as {
        data?:
          | {
              active: boolean;
              changed: boolean;
              caseNumber: number | null;
            }
          | { jobId?: unknown; label?: unknown };
        error?: { message?: string };
      };
      if (response.status === 202) {
        const job =
          result.data &&
          typeof result.data === "object" &&
          "jobId" in result.data
            ? result.data
            : null;
        if (typeof job?.jobId !== "string")
          throw new Error(
            result.error?.message ??
              "The lockdown operation could not be queued.",
          );
        toast.loading(
          typeof job.label === "string"
            ? `${job.label} is queued.`
            : "Lockdown is queued.",
          { id: "lockdown-job" },
        );
        const finishedJob = await waitForModerationJob(
          data.guild.id,
          job.jobId,
          (message) => {
            toast.loading(message, { id: "lockdown-job" });
          },
        );
        await refreshGuildData();
        toast.success("Lockdown operation complete", {
          id: "lockdown-job",
          description: finishedJob.message ?? undefined,
        });
        setReason("");
        return;
      }
      if (!response.ok || !result.data)
        throw new Error(
          result.error?.message ?? "The server lockdown could not be changed",
        );
      if (!("active" in result.data))
        throw new Error("The server lockdown returned an invalid response.");

      toast.success(
        result.data.changed
          ? `${result.data.active ? "Server locked" : "Lockdown lifted"}${result.data.caseNumber ? ` · Case #${result.data.caseNumber} recorded` : ""}`
          : `Lockdown is already ${result.data.active ? "active" : "inactive"}`,
      );
      if (result.data.changed) setReason("");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "The server lockdown could not be changed",
        { id: "lockdown-job" },
      );
    } finally {
      setActionBusy(false);
      router.refresh();
    }
  }
  return (
    <DashboardSettingsForm
      className="grid min-w-0 gap-4"
      dirty={dirty}
      busy={busy}
      valid={data.isAdmin}
      onDiscard={() => setChanges({ channel: {}, category: {}, role: {} })}
      onSave={async () => {
        if (await commit({ section: "lockdown", changes: pendingChanges }))
          setChanges({ channel: {}, category: {}, role: {} });
      }}
    >
      <DashboardConfirm
        open={confirming}
        setOpen={setConfirming}
        title={
          data.config.lockdownActive
            ? "Lift server lockdown?"
            : "Lock down the server?"
        }
        detail={
          data.config.lockdownActive
            ? "Samy will restore the saved channel permissions for this lockdown and record a moderation case."
            : "Samy will block sending in the configured channels for the selected roles and record a moderation case."
        }
        action={data.config.lockdownActive ? "Lift lockdown" : "Lock server"}
        danger={!data.config.lockdownActive}
        confirm={() => {
          void changeLockdown();
        }}
      />
      <section className="panel grid min-w-0 gap-4 px-3.5 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid gap-1">
            <h2 className="text-lg">Server state</h2>
            <p className="text-sm text-muted-foreground">
              Lockdown is {data.config.lockdownActive ? "active" : "inactive"}.
              {data.config.lockdownActive
                ? " Lift it to restore saved permissions."
                : " Locking applies to the configured channels and roles."}
            </p>
          </div>
          <Button
            type="button"
            variant={data.config.lockdownActive ? "outline" : "destructive"}
            disabled={busy || actionBusy || !data.isAdmin}
            onClick={() => setConfirming(true)}
          >
            {actionBusy
              ? "Changing lockdown…"
              : data.config.lockdownActive
                ? "Lift lockdown"
                : "Lock server"}
          </Button>
        </div>
        <FieldGroup className="gap-2">
          <Field className="gap-2">
            <FieldLabel htmlFor="lockdown-reason">Reason (optional)</FieldLabel>
            <Textarea
              id="lockdown-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={busy || actionBusy || !data.isAdmin}
              maxLength={500}
              rows={3}
              placeholder="Explain why this lockdown is being changed"
              aria-describedby="lockdown-reason-hint"
            />
            <FieldDescription id="lockdown-reason-hint">
              When provided, added to the moderation case and channel notices.{" "}
              {reason.length}/500
            </FieldDescription>
          </Field>
        </FieldGroup>
      </section>
      {!data.isAdmin && (
        <p className="my-2 flex items-center gap-2.5 rounded-md border border-border bg-card px-3 py-2.5 text-sm wrap-anywhere">
          Administrator permission is required to change lockdown targets.
        </p>
      )}
      {blockedChannels.length > 0 && (
        <p className="my-2 flex items-center gap-2.5 rounded-md border border-border bg-card px-3 py-2.5 text-sm wrap-anywhere text-warning">
          Samy needs Manage Roles in{" "}
          {blockedChannels.map(({ name }) => `#${name}`).join(", ")} to apply
          lockdown.
        </p>
      )}
      {blockedCategories.length > 0 && (
        <p className="my-2 flex items-center gap-2.5 rounded-md border border-border bg-card px-3 py-2.5 text-sm wrap-anywhere text-warning">
          Samy needs Manage Roles in{" "}
          {blockedCategories.map(({ name }) => name).join(", ")} to apply
          lockdown.
        </p>
      )}
      <div className="grid min-w-0 items-start gap-3 lg:grid-cols-2">
        {(["channel", "category", "role"] as const).map((kind) => (
          <Targets
            key={kind}
            kind={kind}
            items={
              kind === "channel"
                ? (data.lockdownChannels ?? data.channels)
                : kind === "category"
                  ? (data.categories ?? [])
                  : data.roles
            }
            disabled={busy || !data.isAdmin}
            ids={[
              ...new Set([...current[kind], ...Object.keys(changes[kind])]),
            ].filter((id) => changes[kind][id] ?? current[kind].includes(id))}
            change={(id, add) =>
              setChanges({
                ...changes,
                [kind]: { ...changes[kind], [id]: add },
              })
            }
          />
        ))}
      </div>
    </DashboardSettingsForm>
  );
}
