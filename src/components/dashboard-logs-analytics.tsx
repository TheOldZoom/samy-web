"use client";

import { useEffect, useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { SearchableSelect } from "./ui/searchable-select";
import { toast } from "sonner";
import type { Resource } from "@/lib/dashboard";
import { Alert, AlertDescription } from "./ui/alert";
import { Skeleton } from "./ui/skeleton";
import { TagPicker } from "./ui/tag-picker";
import { DashboardConfirm } from "./dashboard-confirm";
import { DashboardSettingsForm } from "./dashboard-settings-form";
import { Field, FieldGroup, FieldLabel } from "./ui/field";
import {
  DashboardInvitesLoading,
  DashboardLogsLoading,
} from "./dashboard-skeletons";

type LogSettings = {
  defaultChannelId: string | null;
  botsEnabled: boolean;
  ignoredChannelIds: string[];
  ignoredRoleIds: string[];
  categories: Record<string, { enabled: boolean; channelId: string | null }>;
};
type LogSetupResponse = {
  categoryId: string;
  channelsCreated: number;
  channelsReused: number;
  channels: Resource[];
};

type InviteLeaderboardRow = {
  inviterId: string | null;
  stillInServer: number;
  totalJoins: number;
  left: number;
};
type RecentInviteRow = {
  id: string;
  joinerId: string;
  inviteCode: string | null;
  joinedAt: string;
  fake: boolean;
};
type InviteData = {
  leaderboard: InviteLeaderboardRow[];
  recent: RecentInviteRow[];
};
export type AnalyticsSettings = {
  enabled: boolean;
  retentionDays: number;
  fakeJoinWindowMinutes: number;
};

const logCategoryDetails: Record<string, string> = {
  messages:
    "Message edits, deletions, and bulk deletions. Logs may include message text when Discord provides it.",
  members: "Member joins, leaves, and profile or role changes.",
  moderation: "Bans, unbans, kicks, timeouts, and other moderation actions.",
  channels: "Channel creation, deletion, and setting changes.",
  roles: "Role creation, deletion, and setting changes.",
  server: "Changes to server settings, emojis, and stickers.",
  voice: "Voice joins, leaves, moves, mute, and deaf changes.",
  invites: "Invite creation, deletion, and member joins attributed to invites.",
};

export function DashboardLogs({
  guildId,
  channels,
  roles,
}: {
  guildId: string;
  channels: Resource[];
  roles: Resource[];
}) {
  const [settings, setSettings] = useState<LogSettings | null>(null);
  const [draft, setDraft] = useState<LogSettings | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [setupBusy, setSetupBusy] = useState(false);
  const [confirmSetup, setConfirmSetup] = useState(false);
  const [availableChannels, setAvailableChannels] = useState(channels);
  useEffect(() => {
    let active = true;
    fetch(`/api/dashboard/guilds/${guildId}/logs`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.data)
          throw new Error(
            result.error?.message ?? "Could not load log settings",
          );
        if (active) {
          setSettings(result.data);
          setDraft(result.data);
          if (Array.isArray(result.data.channels))
            setAvailableChannels(result.data.channels);
          setLoadError("");
        }
      })
      .catch((reason: unknown) => {
        if (active)
          setLoadError(
            reason instanceof Error
              ? reason.message
              : "Could not load log settings",
          );
      });
    return () => {
      active = false;
    };
  }, [guildId, reload]);
  if (!draft)
    return loadError ? (
      <Alert variant="destructive">
        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
          <span>{loadError}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setReload((current) => current + 1)}
          >
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    ) : (
      <DashboardLogsLoading />
    );
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);
  const hasLogSelections =
    Boolean(draft.defaultChannelId) ||
    draft.ignoredChannelIds.length > 0 ||
    draft.ignoredRoleIds.length > 0 ||
    Object.values(draft.categories).some((category) => category.channelId);
  const setupAvailable =
    !draft.defaultChannelId &&
    !draft.botsEnabled &&
    !Object.values(draft.categories).some(
      (category) => category.enabled || category.channelId,
    );
  const save = async () => {
    setBusy(true);
    try {
      const response = await fetch(`/api/dashboard/guilds/${guildId}/logs`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const result = await response.json();
      if (!response.ok || !result.data)
        throw new Error(result.error?.message ?? "Could not save log settings");
      setSettings(result.data);
      setDraft(result.data);
      toast.success("Log settings saved");
    } catch (reason) {
      toast.error(
        reason instanceof Error
          ? reason.message
          : "Could not save log settings",
      );
    } finally {
      setBusy(false);
    }
  };
  const setupLogChannels = async () => {
    setSetupBusy(true);
    try {
      const response = await fetch(`/api/dashboard/guilds/${guildId}/logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "setup",
          reason: "Server log setup from the dashboard",
        }),
      });
      const result = (await response.json()) as {
        data?: LogSetupResponse;
        error?: { message?: string };
      };
      if (!response.ok || !result.data)
        throw new Error(
          result.error?.message ?? "Could not set up server log channels",
        );
      const setup = result.data;
      setAvailableChannels((current) => {
        const merged = new Map(current.map((channel) => [channel.id, channel]));
        for (const channel of setup.channels) merged.set(channel.id, channel);
        return [...merged.values()];
      });
      setDraft(null);
      setReload((current) => current + 1);
      toast.success(
        `Set up all log types in #samy-logs (${setup.channelsCreated} new channel${setup.channelsCreated === 1 ? "" : "s"}).`,
      );
    } catch (reason) {
      toast.error(
        reason instanceof Error
          ? reason.message
          : "Could not set up server log channels",
      );
    } finally {
      setSetupBusy(false);
    }
  };
  const channelOptions = availableChannels.map((item) => ({
    id: item.id,
    label: `#${item.name}`,
  }));
  const roleOptions = roles.map((item) => ({ id: item.id, label: item.name }));
  const channelTagOptions = [
    ...channelOptions.map(({ id, label }) => ({ value: id, label })),
    ...draft.ignoredChannelIds
      .filter((id) => !availableChannels.some((channel) => channel.id === id))
      .map((id) => ({ value: id, label: `Unavailable channel (${id})` })),
  ];
  const roleTagOptions = [
    ...roleOptions.map(({ id, label }) => ({ value: id, label })),
    ...draft.ignoredRoleIds
      .filter((id) => !roles.some((role) => role.id === id))
      .map((id) => ({ value: id, label: `Unavailable role (${id})` })),
  ];
  return (
    <>
      <DashboardSettingsForm
        className="grid gap-4"
        dirty={dirty}
        busy={busy || setupBusy}
        onSave={save}
        onDiscard={() => setDraft(settings)}
      >
        {setupAvailable && (
          <Card className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="grid gap-1">
              <h2 className="font-semibold">Set up all log channels</h2>
              <p className="text-sm text-muted-foreground">
                Creates or completes <code>#samy-logs</code> with eight channels
                and enables all event types. It replaces their channel choices;
                new categories are private, while existing permissions are kept.
                Also available as <code>/config logs setup</code>.
              </p>
              {dirty && (
                <p className="text-sm text-muted-foreground">
                  Save or discard pending edits before setup.
                </p>
              )}
            </div>
            <Button
              type="button"
              className="w-full sm:w-auto"
              disabled={busy || setupBusy || dirty}
              onClick={() => setConfirmSetup(true)}
            >
              {setupBusy ? "Setting up…" : "Set up all log channels"}
            </Button>
          </Card>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Clear the selected log channels and exclusions.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || setupBusy || !hasLogSelections}
            onClick={() =>
              setDraft((current) =>
                current
                  ? {
                      ...current,
                      defaultChannelId: null,
                      ignoredChannelIds: [],
                      ignoredRoleIds: [],
                      categories: Object.fromEntries(
                        Object.entries(current.categories).map(
                          ([category, value]) => [
                            category,
                            { ...value, channelId: null },
                          ],
                        ),
                      ),
                    }
                  : current,
              )
            }
          >
            Clear all selections
          </Button>
        </div>
        <Card className="grid gap-4 p-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="logs-default-channel">
                Default log channel
              </FieldLabel>
              <SearchableSelect
                id="logs-default-channel"
                label="Default log channel"
                options={[{ id: "", label: "No default" }, ...channelOptions]}
                value={draft.defaultChannelId ?? ""}
                onChange={(value) =>
                  setDraft({ ...draft, defaultChannelId: value || null })
                }
                disabled={busy || setupBusy}
                placeholder="Choose channel"
              />
            </Field>
          </FieldGroup>
          <label className="flex items-center justify-between gap-3">
            <span>
              <strong>Log bot messages</strong>
              <span className="block text-sm text-muted-foreground">
                Bot-authored activity is ignored by default.
              </span>
              <span className="block text-sm text-muted-foreground">
                Turn this on to include events caused by Samy.
              </span>
            </span>
            <Switch
              checked={draft.botsEnabled}
              onCheckedChange={(botsEnabled) =>
                setDraft({ ...draft, botsEnabled })
              }
              disabled={busy || setupBusy}
            />
          </label>
          {Object.entries(draft.categories).map(([category, value]) => (
            <div
              key={category}
              className="grid gap-2 border-t border-border pt-3"
            >
              <label className="flex items-center justify-between gap-3">
                <strong className="capitalize">{category}</strong>
                <Switch
                  checked={value.enabled}
                  onCheckedChange={(enabled) =>
                    setDraft({
                      ...draft,
                      categories: {
                        ...draft.categories,
                        [category]: { ...value, enabled },
                      },
                    })
                  }
                  disabled={busy || setupBusy}
                />
              </label>
              <p className="text-sm text-muted-foreground">
                {logCategoryDetails[category] ??
                  "Server activity in this category."}
              </p>
              <SearchableSelect
                label={`${category} channel`}
                options={[{ id: "", label: "Use default" }, ...channelOptions]}
                value={value.channelId ?? ""}
                onChange={(channelId) =>
                  setDraft({
                    ...draft,
                    categories: {
                      ...draft.categories,
                      [category]: { ...value, channelId: channelId || null },
                    },
                  })
                }
                disabled={busy || setupBusy}
                placeholder="Use default"
              />
            </div>
          ))}
        </Card>
        <Card className="grid gap-5 p-4">
          <TagPicker
            label="Ignored channels"
            values={draft.ignoredChannelIds}
            options={channelTagOptions}
            onChange={(ignoredChannelIds) =>
              setDraft({ ...draft, ignoredChannelIds })
            }
            disabled={busy || setupBusy}
            addLabel="Ignore channel"
            placeholder="Search channels"
            popoverLabel="Choose ignored channels"
            commandLabel="Ignored channels"
            optionGroupLabel="Channels"
            emptyMessage="No channels match your search."
            description="Activity in these channels won’t be recorded."
          />
          <TagPicker
            label="Ignored roles"
            values={draft.ignoredRoleIds}
            options={roleTagOptions}
            onChange={(ignoredRoleIds) =>
              setDraft({ ...draft, ignoredRoleIds })
            }
            disabled={busy || setupBusy}
            addLabel="Ignore role"
            placeholder="Search roles"
            popoverLabel="Choose ignored roles"
            commandLabel="Ignored roles"
            optionGroupLabel="Roles"
            emptyMessage="No roles match your search."
            description="Activity from members with these roles won’t be recorded."
          />
        </Card>
      </DashboardSettingsForm>
      <DashboardConfirm
        open={confirmSetup}
        setOpen={setConfirmSetup}
        title="Create all server log channels?"
        detail="Samy will create or complete the #samy-logs category, enable all eight event types, and replace their current channel selections. Existing ignored channels, ignored roles, default channel, and bot-message preference are preserved."
        action="Create log channels"
        confirm={() => {
          setConfirmSetup(false);
          void setupLogChannels();
        }}
      />
    </>
  );
}

export function DashboardInvites({ guildId }: { guildId: string }) {
  const [data, setData] = useState<InviteData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    fetch(`/api/dashboard/guilds/${guildId}/invites`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (
          !response.ok ||
          !result.data ||
          !Array.isArray(result.data.leaderboard) ||
          !Array.isArray(result.data.recent)
        )
          throw new Error(result.error?.message ?? "Could not load invites");
        if (active) {
          setData(result.data);
          setLoadError("");
        }
      })
      .catch((reason: unknown) => {
        if (active)
          setLoadError(
            reason instanceof Error ? reason.message : "Could not load invites",
          );
      });
    return () => {
      active = false;
    };
  }, [guildId, reload]);
  if (!data)
    return loadError ? (
      <Alert variant="destructive">
        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
          <span>{loadError}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setReload((current) => current + 1)}
          >
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    ) : (
      <DashboardInvitesLoading />
    );
  return (
    <div className="grid gap-4">
      <Card className="p-4">
        <h2 className="mb-3 font-semibold">Invite leaderboard</h2>
        {data.leaderboard?.length ? (
          data.leaderboard.map((row, index) => (
            <div
              key={row.inviterId ?? "unknown"}
              className="flex justify-between border-t border-border py-2 text-sm"
            >
              <span>
                {index + 1}.{" "}
                {row.inviterId ? (
                  <a href={`https://discord.com/users/${row.inviterId}`}>
                    {row.inviterId}
                  </a>
                ) : (
                  "Unknown"
                )}
              </span>
              <span>
                {row.stillInServer} still · {row.totalJoins} total · {row.left}{" "}
                left
              </span>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            No invite joins recorded.
          </p>
        )}
      </Card>
      <Card className="p-4">
        <h2 className="mb-3 font-semibold">Recent joins</h2>
        {data.recent?.length ? (
          data.recent.map((row) => (
            <div key={row.id} className="border-t border-border py-2 text-sm">
              <strong>{row.joinerId}</strong>
              {row.fake ? " · short leave" : ""}
              {row.inviteCode ? ` · ${row.inviteCode}` : " · invite unknown"}
              <span className="block text-muted-foreground">
                {new Date(row.joinedAt).toLocaleString()}
              </span>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No recent joins.</p>
        )}
      </Card>
    </div>
  );
}

export function DashboardAnalyticsSettings({
  draft,
  loading,
  error,
  disabled,
  onChange,
  onRetry,
}: {
  draft: AnalyticsSettings | null;
  loading: boolean;
  error: string;
  disabled: boolean;
  onChange: (draft: AnalyticsSettings) => void;
  onRetry: () => void;
}) {
  return (
    <section className="grid gap-3">
      <div>
        <h2 className="text-xl font-semibold">Analytics</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose what activity Samy records and how long it is kept.
        </p>
      </div>
      {loading ? (
        <AnalyticsSettingsSkeleton />
      ) : error && !draft ? (
        <div className="grid gap-3">
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={onRetry}
          >
            Retry
          </Button>
        </div>
      ) : draft ? (
        <>
          <div className="panel divide-y divide-border">
            <label className="flex items-center justify-between gap-3 px-3 py-3 sm:px-4">
              <span>
                <strong>Collect server analytics</strong>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Records joins, leaves, message counts, voice duration, command
                  names, and invite use. Message content and attachments are
                  never stored.
                </span>
              </span>
              <Switch
                className="shrink-0"
                checked={draft.enabled}
                disabled={disabled}
                onCheckedChange={(enabled) => onChange({ ...draft, enabled })}
                aria-label="Collect server analytics"
              />
            </label>
            <label className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-4">
              <span>
                <strong>Data retention</strong>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Delete recorded analytics after 1 to 1,095 days (up to 3
                  years).
                </span>
              </span>
              <span className="flex items-center gap-2">
                <input
                  aria-label="Analytics retention days"
                  aria-invalid={
                    draft.retentionDays < 1 || draft.retentionDays > 1095
                  }
                  className="h-10 w-24 rounded-md border border-input bg-background px-3 text-sm"
                  type="number"
                  min={1}
                  max={1095}
                  value={draft.retentionDays}
                  disabled={disabled}
                  onChange={(event) =>
                    onChange({
                      ...draft,
                      retentionDays: Number(event.target.value),
                    })
                  }
                />
                <span className="text-sm text-muted-foreground">days</span>
              </span>
            </label>
            <label className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-4">
              <span>
                <strong>Short-stay window</strong>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Mark members who leave soon after joining as short stays.
                </span>
              </span>
              <span className="flex items-center gap-2">
                <input
                  aria-label="Short-stay window in minutes"
                  aria-invalid={
                    draft.fakeJoinWindowMinutes < 1 ||
                    draft.fakeJoinWindowMinutes > 1440
                  }
                  className="h-10 w-24 rounded-md border border-input bg-background px-3 text-sm"
                  type="number"
                  min={1}
                  max={1440}
                  value={draft.fakeJoinWindowMinutes}
                  disabled={disabled}
                  onChange={(event) =>
                    onChange({
                      ...draft,
                      fakeJoinWindowMinutes: Number(event.target.value),
                    })
                  }
                />
                <span className="text-sm text-muted-foreground">minutes</span>
              </span>
            </label>
          </div>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </>
      ) : null}
    </section>
  );
}

function AnalyticsSettingsSkeleton() {
  return (
    <div aria-busy="true" className="panel divide-y divide-border">
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="flex min-h-18 items-center justify-between gap-4 px-3 py-3 sm:px-4"
        >
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-36 max-w-full" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
          <Skeleton
            className={row === 0 ? "h-5 w-9 rounded-full" : "h-10 w-24"}
          />
        </div>
      ))}
    </div>
  );
}
