"use client";

import { useState } from "react";
import { RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import type { GuildData } from "@/lib/dashboard";
import { DashboardPanel } from "./dashboard-panel";
import { DashboardSettingsForm } from "./dashboard-settings-form";
import { ResourceSelect, type Commit } from "./dashboard-settings";
import { MessageBuilder, useMessageBuilder } from "./message-builder";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";

type BirthdayConfig = GuildData["config"]["birthday"];

const defaultMessage =
  "🎉 Happy birthday, {user}! Hope your day is as awesome as you are. {role}";

export function DashboardBirthdays({
  data,
  busy,
  commit,
}: {
  data: GuildData;
  busy: boolean;
  commit: Commit;
}) {
  const config = data.config.birthday;
  const [draft, setDraft] = useState<Partial<Omit<BirthdayConfig, "message">>>(
    {},
  );
  const [testBusy, setTestBusy] = useState(false);
  const settings = { ...config, ...draft };
  const { channelId, roleId, enabled } = settings;
  const channel = data.channels.find(({ id }) => id === channelId);
  const role = data.roles.find(({ id }) => id === roleId);
  const endpoint = `/api/dashboard/guilds/${data.guild.id}`;
  const builder = useMessageBuilder({
    initialScript: config.message ?? defaultMessage,
    endpoint: `${endpoint}/birthdays-preview`,
    context: { roleId },
  });
  const message =
    builder.script === defaultMessage && config.message !== defaultMessage
      ? null
      : builder.script;
  const changes: Partial<BirthdayConfig> = {
    ...(enabled !== config.enabled ? { enabled } : {}),
    ...(channelId !== config.channelId ? { channelId } : {}),
    ...(roleId !== config.roleId ? { roleId } : {}),
    ...(message !== config.message ? { message } : {}),
  };
  const dirty = Object.keys(changes).length > 0;
  const disabled = busy || !data.isAdmin || testBusy;
  const channelBlocked = Boolean(
    channelId && (!channel || channel.canSend === false),
  );
  const embedBlocked =
    channel?.canEmbed === false &&
    Boolean(builder.preview?.body.embeds?.length);
  const valid =
    !disabled &&
    (!enabled || Boolean(channelId)) &&
    !channelBlocked &&
    !embedBlocked &&
    (changes.message === undefined || builder.validated);

  function discard() {
    setDraft({});
    builder.reset(config.message ?? defaultMessage);
  }

  async function sendTest() {
    if (
      disabled ||
      !channelId ||
      channelBlocked ||
      embedBlocked ||
      !builder.validated
    )
      return;
    setTestBusy(true);
    try {
      const response = await fetch(`${endpoint}/birthdays-test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script: builder.script, channelId, roleId }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not send the test announcement.",
        );
      toast.success(`Test announcement sent to #${channel?.name}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not send the test announcement.",
      );
    } finally {
      setTestBusy(false);
    }
  }

  return (
    <DashboardSettingsForm
      className="grid min-w-0 gap-4"
      dirty={dirty}
      busy={busy}
      valid={valid}
      onDiscard={discard}
      onSave={async () => {
        if (await commit({ section: "birthdays", changes })) setDraft({});
      }}
    >
      {!data.isAdmin && (
        <p className="text-sm text-warning">
          Administrator permission is required to change birthday settings.
        </p>
      )}
      <DashboardPanel title="Announcement settings">
        <label className="flex items-center justify-between gap-3">
          <span>
            <strong>Enable birthdays</strong>
            <span className="mt-0.5 block text-sm text-muted-foreground">
              Announce member birthdays and assign the optional birthday role.
            </span>
          </span>
          <Switch
            checked={enabled}
            disabled={disabled}
            onCheckedChange={(enabled) =>
              setDraft((current) => ({ ...current, enabled }))
            }
            aria-label="Enable birthdays"
          />
        </label>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div className="grid min-w-0 gap-1.5">
            <span className="text-sm font-medium">Announcement channel</span>
            <ResourceSelect
              label="Announcement channel"
              entries={data.channels.filter(
                (channel) => channel.canSend !== false,
              )}
              value={channelId ?? ""}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  channelId: value || null,
                }))
              }
              kind="channel"
              disabled={disabled}
              empty="Choose a channel"
            />
          </div>
          <div className="grid min-w-0 gap-1.5">
            <span className="text-sm font-medium">Birthday role</span>
            <ResourceSelect
              label="Birthday role"
              entries={data.roles.filter((role) => role.editable !== false)}
              value={roleId ?? ""}
              onChange={(value) =>
                setDraft((current) => ({ ...current, roleId: value || null }))
              }
              kind="role"
              disabled={disabled}
              empty="No role"
            />
          </div>
        </div>
        {enabled && !channelId && (
          <p className="text-sm text-warning">
            Choose a channel to enable birthday announcements.
          </p>
        )}
        {channelBlocked && (
          <p className="text-sm text-warning">
            Choose a channel where Samy can send messages.
          </p>
        )}
        {embedBlocked && (
          <p className="text-sm text-warning">
            Samy needs Embed Links in the announcement channel.
          </p>
        )}
      </DashboardPanel>
      <DashboardPanel
        title="Birthday announcement"
        description="Samy posts this message on a member’s birthday."
        actions={
          builder.script !== defaultMessage && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => builder.reset(defaultMessage)}
            >
              <RotateCcw data-icon="inline-start" /> Use default
            </Button>
          )
        }
      >
        <MessageBuilder
          builder={builder}
          variables="birthday"
          channel={channel?.name ?? "birthdays"}
          description="Uses sample member data and the selected birthday role."
          mentions={{
            "<@100000000000000000>": "@Mika",
            ...(role ? { [`<@&${role.id}>`]: `@${role.name}` } : {}),
          }}
          disabled={disabled}
        >
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            disabled={
              disabled ||
              !channelId ||
              channelBlocked ||
              embedBlocked ||
              !builder.validated
            }
            onClick={sendTest}
          >
            <Send data-icon="inline-start" />
            {testBusy ? "Sending test…" : "Send test announcement"}
          </Button>
          <p className="text-sm text-muted-foreground">
            {channel
              ? `Posts the draft in #${channel.name} with mentions muted.`
              : "Choose an announcement channel to send a test."}
          </p>
        </MessageBuilder>
        {dirty && changes.message !== undefined && !builder.hasScript && (
          <p className="mt-3 text-sm text-warning">
            Enter an announcement or use the default message.
          </p>
        )}
      </DashboardPanel>
    </DashboardSettingsForm>
  );
}
