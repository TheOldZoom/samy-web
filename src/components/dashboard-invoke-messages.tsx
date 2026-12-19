"use client";

import { useId, useRef, useState } from "react";
import { ArrowUpRight, Mail, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { DashboardMessageEditor } from "./dashboard-message-editor";
import { MessageBuilder, useMessageBuilder } from "./message-builder";
import type { GuildData } from "@/lib/dashboard";
import {
  invokeGroups,
  invokeKey,
  invokeTypeInfo,
  type ConfiguredInvokeMessage,
  type InvokeTarget,
  type InvokeType,
} from "@/lib/invoke-messages";
import type { Commit } from "./dashboard-settings";

type Editing = {
  target: InvokeTarget;
  type: InvokeType;
  original?: ConfiguredInvokeMessage;
};

function InvokeMessageForm({
  editing,
  guildId,
  busy,
  commit,
  close,
}: {
  editing: Editing;
  guildId: string;
  busy: boolean;
  commit: Commit;
  close: () => void;
}) {
  const { target, type, original } = editing;
  const [testing, setTesting] = useState(false);
  const endpoint = `/api/dashboard/guilds/${guildId}`;
  const builder = useMessageBuilder({
    initialScript: original?.message,
    endpoint: `${endpoint}/invoke-preview`,
    context: { target, type },
  });
  const dirty = builder.script !== (original?.message ?? "");
  const disabled = busy || testing;
  const isDM = target === "dm";
  const { label, detail } = invokeTypeInfo[type];

  async function restoreDefault() {
    if (disabled) return;
    if (await commit({ section: "invoke", action: "remove", target, type }))
      close();
  }

  async function sendTest() {
    if (disabled || !builder.validated) return;
    setTesting(true);
    try {
      const response = await fetch(`${endpoint}/invoke-test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, type, script: builder.script }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error?.message ?? "Could not send the test DM.");
      toast.success("Test DM sent", {
        description: "Check your direct messages.",
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not send the test DM.",
      );
    } finally {
      setTesting(false);
    }
  }

  return (
    <DashboardMessageEditor
      title={`${label} ${isDM ? "direct message" : "command response"}`}
      description={detail}
      dirty={dirty}
      busy={busy}
      valid={!disabled && builder.validated}
      onClose={close}
      onSave={async () => {
        if (
          await commit({
            section: "invoke",
            action: "upsert",
            target,
            type,
            message: builder.script,
          })
        )
          close();
      }}
      reset={
        original
          ? {
              detail:
                "Samy will use its built-in message for this action. Any edits in this editor will be discarded.",
              disabled,
              action: () => void restoreDefault(),
            }
          : undefined
      }
      actions={
        <Button
          variant="outline"
          size="sm"
          type="button"
          disabled={disabled || !builder.validated}
          onClick={sendTest}
        >
          <Send data-icon="inline-start" />
          {testing ? "Sending test DM…" : "Send test DM"}
        </Button>
      }
    >
      <MessageBuilder
        builder={builder}
        variables="invoke"
        disabled={disabled}
        channel={isDM ? "Direct message" : "Command response"}
        description={
          isDM
            ? "Samy adds the Sent from button to every DM."
            : "Uses sample moderation data."
        }
      />
    </DashboardMessageEditor>
  );
}

export function DashboardInvokeMessages({
  data,
  busy,
  commit,
}: {
  data: GuildData;
  busy: boolean;
  commit: Commit;
}) {
  const [target, setTarget] = useState<InvokeTarget>("dm");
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
    return (
      <InvokeMessageForm
        editing={editing}
        guildId={data.guild.id}
        busy={busy}
        commit={commit}
        close={close}
      />
    );
  }

  const configured = new Map(
    data.config.invoke.map((item) => [invokeKey(item.target, item.type), item]),
  );

  return (
    <Tabs
      value={target}
      onValueChange={(value) => {
        if (value === "dm" || value === "message") setTarget(value);
      }}
      className="min-w-0 gap-4"
    >
      <TabsList
        className="grid h-auto min-h-9 w-full grid-cols-2 sm:w-fit"
        aria-label="Message destination"
      >
        {invokeGroups.map(({ target, label }) => {
          const Icon = target === "dm" ? Mail : MessageSquare;
          return (
            <TabsTrigger
              key={target}
              value={target}
              className="min-w-0 whitespace-normal"
            >
              <Icon aria-hidden /> {label}
            </TabsTrigger>
          );
        })}
      </TabsList>
      {invokeGroups.map((group) => (
        <TabsContent
          key={group.target}
          value={group.target}
          className="min-w-0"
        >
          <p className="mb-4 text-sm text-muted-foreground">{group.detail}</p>
          <ul
            className="grid min-w-0 gap-3 sm:grid-cols-2"
            aria-label={group.label}
          >
            {group.types.map((type) => {
              const key = invokeKey(group.target, type);
              const original = configured.get(key);
              const { label, detail } = invokeTypeInfo[type];
              const buttonId = `${id}-${key}`;
              return (
                <li
                  className="panel flex min-w-0 flex-col gap-3 p-3.5 sm:p-4"
                  key={key}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">{label}</h2>
                    {original ? (
                      <Badge variant="secondary">Custom</Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{detail}</p>
                  <Button
                    id={buttonId}
                    variant="outline"
                    size="sm"
                    type="button"
                    aria-label={`${original ? "Edit" : "Customize"} ${label}`}
                    className="mt-auto w-fit"
                    disabled={busy}
                    onClick={() => {
                      launcherId.current = buttonId;
                      setEditing({ target: group.target, type, original });
                    }}
                  >
                    {original ? "Edit" : "Customize"}
                    <ArrowUpRight data-icon="inline-end" />
                  </Button>
                </li>
              );
            })}
          </ul>
        </TabsContent>
      ))}
    </Tabs>
  );
}
