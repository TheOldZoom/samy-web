"use client";

import { useId, useState } from "react";
import type { GuildData } from "@/lib/dashboard";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "../ui/field";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import { DashboardPanel } from "./panel";
import { ResourceSelect, type Commit } from "./settings";
import { DashboardSettingsForm } from "./settings-form";

type Settings = NonNullable<GuildData["config"]["confessions"]>;
const defaults: Settings = {
  enabled: false,
  mode: "APPROVAL",
  publicChannelId: null,
  reviewChannelId: null,
  cooldownSeconds: 300,
  createThreads: false,
};

export function DashboardConfessions({
  data,
  busy,
  commit,
}: {
  data: GuildData;
  busy: boolean;
  commit: Commit;
}) {
  const config = { ...defaults, ...data.config.confessions };
  const [draft, setDraft] = useState<
    Partial<Omit<Settings, "cooldownSeconds">>
  >({});
  const [cooldownInput, setCooldownInput] = useState<string | null>(null);
  const { enabled, mode, publicChannelId, reviewChannelId, createThreads } = {
    ...config,
    ...draft,
  };
  const cooldownSeconds =
    cooldownInput === null ? config.cooldownSeconds : Number(cooldownInput);
  const changes: Partial<Settings> = {
    ...(enabled !== config.enabled && { enabled }),
    ...(mode !== config.mode && { mode }),
    ...(publicChannelId !== config.publicChannelId && { publicChannelId }),
    ...(reviewChannelId !== config.reviewChannelId && { reviewChannelId }),
    ...(cooldownSeconds !== config.cooldownSeconds && { cooldownSeconds }),
    ...(createThreads !== config.createThreads && { createThreads }),
  };
  const dirty = Object.keys(changes).length > 0;
  const disabled = busy || !data.isAdmin;
  const destinations = data.channels.filter(
    (channel) => channel.canSend !== false,
  );
  const sameChannel = Boolean(
    publicChannelId && publicChannelId === reviewChannelId,
  );
  const publicInvalid =
    (enabled || changes.publicChannelId !== undefined) &&
    (publicChannelId
      ? !destinations.some(({ id }) => id === publicChannelId)
      : enabled);
  const reviewRequired = enabled && mode === "APPROVAL";
  const reviewInvalid =
    (reviewRequired || changes.reviewChannelId !== undefined) &&
    (reviewChannelId
      ? !destinations.some(({ id }) => id === reviewChannelId)
      : reviewRequired);
  const cooldownInvalid =
    !Number.isInteger(cooldownSeconds) ||
    cooldownSeconds < 60 ||
    cooldownSeconds > 86_400;
  const id = useId();
  const enabledId = `${id}-enabled`;
  const approvalId = `${id}-approval`;
  const threadsId = `${id}-threads`;
  const cooldownId = `${id}-cooldown`;

  function discard() {
    setDraft({});
    setCooldownInput(null);
  }

  return (
    <DashboardSettingsForm
      className="grid min-w-0 gap-4"
      dirty={dirty}
      busy={busy}
      valid={
        !disabled &&
        !sameChannel &&
        !publicInvalid &&
        !reviewInvalid &&
        !cooldownInvalid
      }
      onDiscard={discard}
      onSave={async () => {
        if (await commit({ section: "confessions", changes })) discard();
      }}
    >
      {!data.isAdmin && (
        <p className="text-sm text-warning">
          Administrator permission is required to change confession settings.
        </p>
      )}
      <DashboardPanel title="Confession settings">
        <FieldGroup className="gap-5">
          <Field orientation="horizontal" className="justify-between">
            <div className="grid gap-1">
              <FieldLabel htmlFor={enabledId}>Enable confessions</FieldLabel>
              <FieldDescription id={`${enabledId}-hint`}>
                Members can submit anonymous confessions with /confess.
              </FieldDescription>
            </div>
            <Switch
              id={enabledId}
              aria-describedby={`${enabledId}-hint`}
              checked={enabled}
              disabled={disabled}
              onCheckedChange={(enabled) =>
                setDraft((current) => ({ ...current, enabled }))
              }
            />
          </Field>
          <Field orientation="horizontal" className="justify-between">
            <div className="grid gap-1">
              <FieldLabel htmlFor={approvalId}>
                Require moderator approval
              </FieldLabel>
              <FieldDescription id={`${approvalId}-hint`}>
                {mode === "APPROVAL"
                  ? "Moderators review confessions before they appear in the public channel."
                  : "Samy posts confessions automatically in the public channel."}
              </FieldDescription>
            </div>
            <Switch
              id={approvalId}
              aria-describedby={`${approvalId}-hint`}
              checked={mode === "APPROVAL"}
              disabled={disabled}
              onCheckedChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  mode: checked ? "APPROVAL" : "AUTOMATIC",
                }))
              }
            />
          </Field>
          <Field orientation="horizontal" className="justify-between">
            <div className="grid gap-1">
              <FieldLabel htmlFor={threadsId}>
                Automatically create threads
              </FieldLabel>
              <FieldDescription id={`${threadsId}-hint`}>
                Start a discussion thread under each published confession.
              </FieldDescription>
            </div>
            <Switch
              id={threadsId}
              aria-describedby={`${threadsId}-hint`}
              checked={createThreads}
              disabled={disabled}
              onCheckedChange={(createThreads) =>
                setDraft((current) => ({ ...current, createThreads }))
              }
            />
          </Field>
        </FieldGroup>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <Field className="gap-1.5">
            <FieldTitle>Public channel</FieldTitle>
            <ResourceSelect
              label="Public channel"
              entries={destinations}
              value={publicChannelId ?? ""}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  publicChannelId: value || null,
                }))
              }
              kind="channel"
              disabled={disabled}
              empty="Choose a channel"
            />
            {publicInvalid && (
              <FieldDescription className="text-warning">
                Choose a channel where Samy can post.
              </FieldDescription>
            )}
          </Field>
          <Field className="gap-1.5">
            <FieldTitle>
              Review channel{mode === "AUTOMATIC" ? " (optional)" : ""}
            </FieldTitle>
            <ResourceSelect
              label="Review channel"
              entries={destinations}
              value={reviewChannelId ?? ""}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  reviewChannelId: value || null,
                }))
              }
              kind="channel"
              disabled={disabled}
              empty={
                mode === "AUTOMATIC" ? "No review channel" : "Choose a channel"
              }
            />
            {reviewInvalid && (
              <FieldDescription className="text-warning">
                Choose a channel where Samy can post.
              </FieldDescription>
            )}
          </Field>
        </div>
        {sameChannel && (
          <p className="text-sm text-warning">
            Choose different channels for posting and review.
          </p>
        )}
        {(changes.publicChannelId !== undefined ||
          changes.reviewChannelId !== undefined) &&
          (config.publicChannelId || config.reviewChannelId) && (
            <p className="text-sm text-warning">
              Saving a channel change expires pending confessions.
            </p>
          )}
        <Field className="max-w-xs gap-1.5">
          <FieldLabel htmlFor={cooldownId}>
            Submission cooldown (seconds)
          </FieldLabel>
          <Input
            id={cooldownId}
            name="cooldownSeconds"
            type="number"
            min={60}
            max={86400}
            step={1}
            value={cooldownInput ?? config.cooldownSeconds}
            onChange={(event) => setCooldownInput(event.target.value)}
            disabled={disabled}
            className="h-10 bg-background"
            aria-invalid={cooldownInvalid}
            aria-describedby={`${cooldownId}-range`}
          />
          <FieldDescription
            id={`${cooldownId}-range`}
            className={cooldownInvalid ? "text-warning" : undefined}
          >
            Time each member must wait between submissions. Enter 60 to 86,400
            seconds.
          </FieldDescription>
        </Field>
      </DashboardPanel>
    </DashboardSettingsForm>
  );
}
