"use client";

import { useId, useRef, useState } from "react";
import { ArrowUpRight, Hash, Plus } from "lucide-react";
import {
  resourceName,
  type ConfiguredMessage,
  type GuildData,
} from "@/lib/dashboard";
import type { DashboardModule, SaveFeature } from "@/lib/dashboard-features";
import { DashboardConfirm } from "./confirm";
import { DashboardMessageEditor } from "./message-editor";
import { DashboardPanel } from "./panel";
import { Button } from "../ui/button";
import { Field, FieldDescription, FieldLabel } from "../ui/field";
import { SearchableSelect } from "../ui/searchable-select";
import { Switch } from "../ui/switch";
import { MessageBuilder, useMessageBuilder } from "../builder/message-builder";

export function DashboardStickyMessages({
  module,
  guild,
  busy,
  save,
}: {
  module: DashboardModule;
  guild: GuildData;
  busy: boolean;
  save: SaveFeature;
}) {
  const id = useId();
  const launcher = useRef<HTMLButtonElement | null>(null);
  const [editing, setEditing] = useState<{
    original?: ConfiguredMessage;
  } | null>(null);
  const [removing, setRemoving] = useState<ConfiguredMessage | null>(null);
  const messages = module.config.messages ?? [];
  const channels = guild.channels.filter(
    (channel) => channel.canSend !== false,
  );
  const available = channels.filter(
    (channel) => !messages.some((message) => message.channelId === channel.id),
  );
  const base = { target: "module" as const, id: module.id };

  function close() {
    setEditing(null);
    const launcherId = launcher.current?.id;
    requestAnimationFrame(() => {
      if (launcherId) document.getElementById(launcherId)?.focus();
    });
  }

  if (editing)
    return (
      <StickyEditor
        original={editing.original}
        channels={[
          ...channels.filter(
            (channel) => channel.id === editing.original?.channelId,
          ),
          ...available,
        ]}
        busy={busy}
        close={close}
        onSave={async (message) => {
          if (
            await save({
              ...base,
              sticky: {
                action: "upsert",
                ...message,
                sourceChannelId: editing.original?.channelId,
              },
            })
          )
            close();
        }}
      />
    );

  return (
    <div className="grid gap-4">
      <div className="panel flex items-center justify-between gap-4 p-4 sm:px-5">
        <label htmlFor={`${id}-status`} className="font-semibold">
          Enable Sticky Messages
        </label>
        <Switch
          id={`${id}-status`}
          checked={module.enabled}
          disabled={busy}
          onCheckedChange={(enabled) => void save({ ...base, enabled })}
        />
      </div>
      <DashboardPanel
        title="Channel messages"
        description="Configure one sticky message per text channel. Samy reposts it after channel activity."
        actions={
          <Button
            id={`${id}-add`}
            size="sm"
            variant="outline"
            type="button"
            disabled={busy || !available.length || messages.length >= 30}
            onClick={(event) => {
              launcher.current = event.currentTarget;
              setEditing({});
            }}
          >
            <Plus data-icon="inline-start" /> Add message
          </Button>
        }
      >
        {messages.length > 0 ? (
          <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
            {messages.map((message) => {
              const channelLabel = resourceName(
                guild.channels,
                message.channelId,
                "channel",
              );
              return (
                <li
                  key={message.channelId}
                  className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-background p-3.5"
                >
                  <h3 className="flex min-w-0 items-center gap-2 font-semibold">
                    <Hash
                      aria-hidden
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                    <span className="wrap-anywhere">
                      {guild.channels.find(
                        (channel) => channel.id === message.channelId,
                      )?.name ?? channelLabel}
                    </span>
                  </h3>
                  {!channels.some(
                    (channel) => channel.id === message.channelId,
                  ) && (
                    <p className="text-sm text-warning">
                      Choose a channel that Samy can post in.
                    </p>
                  )}
                  <div className="mt-auto flex flex-wrap gap-2">
                    <Button
                      id={`${id}-${message.channelId}`}
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      aria-label={`Edit ${channelLabel}`}
                      onClick={(event) => {
                        launcher.current = event.currentTarget;
                        setEditing({ original: message });
                      }}
                    >
                      Edit <ArrowUpRight data-icon="inline-end" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:text-danger"
                      disabled={busy}
                      aria-label={`Remove ${channelLabel}`}
                      onClick={() => setRemoving(message)}
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {available.length
              ? "No sticky messages configured."
              : "Choose a Discord channel where Samy can send messages to configure a sticky message."}
          </p>
        )}
      </DashboardPanel>
      <DashboardConfirm
        open={Boolean(removing)}
        setOpen={(open) => {
          if (!open) setRemoving(null);
        }}
        title="Remove sticky message?"
        detail={
          removing
            ? `Samy will stop reposting the sticky message in ${resourceName(guild.channels, removing.channelId, "channel")}.`
            : ""
        }
        action="Remove message"
        danger
        confirm={() => {
          if (removing)
            void save({
              ...base,
              sticky: { action: "remove", channelId: removing.channelId },
            });
        }}
      />
    </div>
  );
}

function StickyEditor({
  original,
  channels,
  busy,
  close,
  onSave,
}: {
  original?: ConfiguredMessage;
  channels: GuildData["channels"];
  busy: boolean;
  close: () => void;
  onSave: (message: ConfiguredMessage) => Promise<void>;
}) {
  const id = useId();
  const initialChannel = original?.channelId ?? channels[0]?.id ?? "";
  const [channelId, setChannelId] = useState(initialChannel);
  const builder = useMessageBuilder({ initialScript: original?.message });
  const dirty =
    channelId !== initialChannel ||
    builder.script !== (original?.message ?? "");
  const channel = channels.find((entry) => entry.id === channelId);
  return (
    <DashboardMessageEditor
      title={original ? "Edit sticky message" : "New sticky message"}
      description="Samy reposts this message when members are active in the channel."
      busy={busy}
      dirty={dirty}
      valid={Boolean(channel) && builder.validated}
      onClose={close}
      onSave={() => onSave({ channelId, message: builder.script })}
    >
      <div className="grid min-w-0 gap-4">
        <Field className="sm:max-w-md">
          <FieldLabel htmlFor={`${id}-channel`}>Text channel</FieldLabel>
          <SearchableSelect
            id={`${id}-channel`}
            label="Text channel"
            value={channelId}
            onChange={setChannelId}
            options={channels.map(({ id, name }) => ({
              id,
              label: `#${name}`,
            }))}
            placeholder="Choose a channel"
            disabled={busy}
          />
          {channelId && !channel && (
            <FieldDescription className="text-warning">
              Choose a replacement channel.
            </FieldDescription>
          )}
          {channel?.canEmbed === false &&
            Boolean(builder.preview?.body.embeds?.length) && (
              <FieldDescription className="text-warning">
                Samy needs Embed Links in this channel to send embeds.
              </FieldDescription>
            )}
        </Field>
        <MessageBuilder
          builder={builder}
          channel={channel?.name}
          disabled={busy}
        />
      </div>
    </DashboardMessageEditor>
  );
}
