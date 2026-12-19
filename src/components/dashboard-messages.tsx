"use client";

import { useId, useRef, useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { Button } from "./ui/button";
import { SearchableSelect } from "./ui/searchable-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { DashboardPanel } from "./dashboard-panel";
import { DashboardConfirm } from "./dashboard-confirm";
import { DashboardMessageEditor } from "./dashboard-message-editor";
import { MessageBuilder, useMessageBuilder } from "./message-builder";
import {
  events,
  resourceName,
  type ConfiguredMessage,
  type GuildData,
  type MessageEvent,
} from "@/lib/dashboard";
import type { Commit } from "./dashboard-settings";

type Editing = { kind: MessageEvent; original?: ConfiguredMessage };

function MessageForm({
  editing,
  data,
  availableChannels,
  busy,
  commit,
  close,
}: {
  editing: Editing;
  data: GuildData;
  availableChannels: GuildData["channels"];
  busy: boolean;
  commit: Commit;
  close: () => void;
}) {
  const { original, kind } = editing;
  const originalChannel = data.channels.find(
    ({ id }) => id === original?.channelId,
  );
  const candidates = originalChannel
    ? [originalChannel, ...availableChannels]
    : availableChannels;
  const initialChannel =
    original?.channelId ??
    candidates.find(({ canSend }) => canSend !== false)?.id ??
    candidates[0]?.id ??
    "";
  const [channelId, setChannelId] = useState(initialChannel);
  const builder = useMessageBuilder({
    initialScript: original?.message,
    endpoint: `/api/dashboard/guilds/${data.guild.id}/preview`,
  });
  const channel = candidates.find(({ id }) => id === channelId);
  const dirty =
    builder.script !== (original?.message ?? "") ||
    channelId !== initialChannel;
  const disabled = busy;

  return (
    <DashboardMessageEditor
      title={`${original ? "Edit" : "New"} ${kind} message`}
      description={`Samy posts this message when a member ${kind === "welcome" ? "joins" : "leaves"}.`}
      dirty={dirty}
      busy={busy}
      valid={!disabled && Boolean(channel) && builder.validated}
      onClose={close}
      onSave={async () => {
        if (
          await commit({
            section: "message",
            action: "upsert",
            kind,
            channelId,
            message: builder.script,
            sourceChannelId: original?.channelId,
          })
        )
          close();
      }}
    >
      <div className="grid min-w-0 gap-4">
        <div className="grid min-w-0 gap-2 sm:max-w-md">
          <div className="grid gap-1.5">
            <span className="font-semibold">Text channel</span>
            <SearchableSelect
              label="Text channel"
              value={channelId}
              onChange={setChannelId}
              disabled={disabled}
              placeholder="Choose a channel"
              options={[
                ...(!channel && channelId
                  ? [
                      {
                        id: channelId,
                        label: resourceName(candidates, channelId, "channel"),
                      },
                    ]
                  : []),
                ...candidates.map(({ id, name }) => ({
                  id,
                  label: `#${name}`,
                })),
              ]}
            />
          </div>
          {channelId && !channel && (
            <p className="text-warning">
              Choose a replacement channel to save this message.
            </p>
          )}
          {channel?.canSend === false && (
            <p className="text-warning">
              Samy needs View Channel and Send Messages in this channel.
            </p>
          )}
          {channel?.canEmbed === false &&
          builder.preview?.body.embeds?.length ? (
            <p className="text-warning">
              Samy needs Embed Links in this channel.
            </p>
          ) : null}
        </div>
        <MessageBuilder
          builder={builder}
          variables="welcome"
          channel={channel?.name}
          description="Uses sample member data."
          disabled={disabled}
        />
      </div>
    </DashboardMessageEditor>
  );
}

export function DashboardMessages({
  data,
  busy,
  commit,
}: {
  data: GuildData;
  busy: boolean;
  commit: Commit;
}) {
  const [kind, setKind] = useState<MessageEvent>("welcome");
  const [removal, setRemoval] = useState<{
    kind: MessageEvent;
    channelId: string;
  } | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const launcherId = useRef("");
  const id = useId();

  function close() {
    setEditing(null);
    requestAnimationFrame(() =>
      document.getElementById(launcherId.current)?.focus(),
    );
  }

  if (editing) {
    const configuredIds = new Set(
      data.config[editing.kind].map(({ channelId }) => channelId),
    );
    return (
      <MessageForm
        editing={editing}
        data={data}
        availableChannels={data.channels.filter(
          ({ id }) => !configuredIds.has(id),
        )}
        busy={busy}
        commit={commit}
        close={close}
      />
    );
  }

  return (
    <Tabs
      value={kind}
      onValueChange={(value) => {
        if (value === "welcome" || value === "leave") setKind(value);
      }}
      className="min-w-0 gap-4"
    >
      <DashboardConfirm
        open={Boolean(removal)}
        setOpen={(open) => {
          if (!open) setRemoval(null);
        }}
        title="Remove configured message?"
        detail={
          removal
            ? `Remove the ${removal.kind} message for ${resourceName(data.channels, removal.channelId, "channel")}.`
            : ""
        }
        action="Remove message"
        danger
        confirm={() => {
          if (removal && !busy)
            void commit({ section: "message", action: "remove", ...removal });
        }}
      />
      <TabsList
        className="grid h-auto min-h-9 w-full grid-cols-2 sm:w-fit"
        aria-label="Message event"
      >
        <TabsTrigger value="welcome">Welcome</TabsTrigger>
        <TabsTrigger value="leave">Leave</TabsTrigger>
      </TabsList>
      {events.map((event) => {
        const messages = data.config[event];
        const configuredIds = new Set(
          messages.map(({ channelId }) => channelId),
        );
        const canAdd = data.channels.some(({ id }) => !configuredIds.has(id));
        const addId = `${id}-${event}-add`;

        return (
          <TabsContent key={event} value={event}>
            <DashboardPanel
              title={
                event === "welcome" ? "Welcome messages" : "Leave messages"
              }
              description={`One ${event} message per text channel.`}
              actions={
                <Button
                  id={addId}
                  variant="outline"
                  size="sm"
                  type="button"
                  disabled={busy || !canAdd}
                  onClick={() => {
                    launcherId.current = addId;
                    setEditing({ kind: event });
                  }}
                >
                  <Plus data-icon="inline-start" /> Add message
                </Button>
              }
            >
              {!canAdd && (
                <p className="text-sm text-muted-foreground">
                  {data.channels.length
                    ? `Every text channel already has a ${event} message. Create another text channel in Discord to add one.`
                    : "Create a text channel in Discord to add a message."}
                </p>
              )}
              {messages.length ? (
                <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
                  {messages.map((item) => {
                    const channel = data.channels.find(
                      ({ id }) => id === item.channelId,
                    );
                    const channelLabel = resourceName(
                      data.channels,
                      item.channelId,
                      "channel",
                    );
                    const editId = `${id}-${event}-${item.channelId}`;
                    const needsPermissions =
                      channel &&
                      (channel.canSend === false ||
                        (channel.canEmbed === false &&
                          /\{embed\}/i.test(item.message)));

                    return (
                      <li
                        className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-background p-3.5"
                        key={item.channelId}
                      >
                        <h3 className="font-semibold wrap-anywhere">
                          {channelLabel}
                        </h3>
                        {(!channel || needsPermissions) && (
                          <p className="text-sm text-warning">
                            {!channel
                              ? "Choose a replacement channel or remove this message."
                              : "Samy needs additional permissions in this channel."}
                          </p>
                        )}
                        <div className="mt-auto flex flex-wrap items-center gap-2">
                          <Button
                            id={editId}
                            variant="outline"
                            size="sm"
                            type="button"
                            aria-label={`Edit ${channelLabel}`}
                            disabled={busy}
                            onClick={() => {
                              launcherId.current = editId;
                              setEditing({ kind: event, original: item });
                            }}
                          >
                            Edit <ArrowUpRight data-icon="inline-end" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-danger hover:text-danger"
                            type="button"
                            aria-label={`Remove ${channelLabel}`}
                            disabled={busy}
                            onClick={() =>
                              setRemoval({
                                kind: event,
                                channelId: item.channelId,
                              })
                            }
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
                  No messages configured.
                </p>
              )}
            </DashboardPanel>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
