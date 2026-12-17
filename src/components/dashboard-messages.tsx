"use client";

import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";
import { Field, FieldLabel } from "./ui/field";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";
import { MessageColorPicker } from "./message-color-picker";
import { SamyLogo } from "./samy-logo";
import { DashboardConfirm } from "./dashboard-confirm";
import { DashboardSettingsForm } from "./dashboard-settings-form";
import { SearchableSelect } from "./ui/searchable-select";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Code2, Eye, Plus } from "lucide-react";
import {
  events,
  resourceName,
  type ConfiguredMessage,
  type GuildData,
  type MessageEvent,
} from "@/lib/dashboard";
import {
  buildBuilderScript,
  defaultDraft,
  maxScriptLength,
  type MessageDraft,
  type MessageKind,
} from "@/lib/builder-script";
import { useScriptCompilation } from "@/hooks/use-script-compilation";
import { Cv2Editor } from "./cv2-editor";
import { DiscordMessagePreview } from "./discord-message-preview";
import { VariablePicker, InlineVariablePicker } from "./variable-picker";
import type { ScriptMessage } from "@/lib/script-message";
import type { Commit } from "./dashboard-settings";

type Editing = { kind: MessageEvent; original?: ConfiguredMessage };
function VisualFields({
  draft,
  change,
}: {
  draft: MessageDraft;
  change: (value: MessageDraft) => void;
}) {
  const id = useId();
  function field(
    key:
      | "content"
      | "author"
      | "title"
      | "description"
      | "footer"
      | "imageUrl"
      | "thumbnailUrl",
    label: string,
    multiline = false,
  ) {
    const props = {
      id: `${id}-${key}`,
      value: draft[key],
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => change({ ...draft, [key]: event.target.value }),
    };
    return (
      <Field className="gap-1.5">
        <FieldLabel htmlFor={props.id}>{label}</FieldLabel>
        {multiline ? (
          <Textarea {...props} rows={key === "content" ? 5 : 4} />
        ) : (
          <Input {...props} />
        )}
      </Field>
    );
  }
  if (draft.kind === "cv2")
    return (
      <Cv2Editor
        containers={draft.cv2Containers}
        onChange={(cv2Containers) => change({ ...draft, cv2Containers })}
      />
    );
  if (draft.kind === "text") return field("content", "Message text", true);
  return (
    <>
      {field("title", "Title")}
      {field("description", "Description", true)}
      <Collapsible className="rounded-lg border border-border">
        <CollapsibleTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-between"
          >
            More embed fields <ChevronDown data-icon="inline-end" aria-hidden />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="grid min-w-0 gap-3 p-3 pt-1">
          {field("content", "Message text", true)}
          {field("author", "Author")}
          {field("footer", "Footer")}
          {field("thumbnailUrl", "Thumbnail URL")}
          {field("imageUrl", "Image URL")}
          <Field className="gap-1.5">
            <FieldLabel htmlFor={`${id}-color`}>Accent color</FieldLabel>
            <MessageColorPicker
              id={`${id}-color`}
              value={draft.color}
              onChange={(color) => change({ ...draft, color })}
            />
          </Field>
          <Field className="gap-1.5">
            <FieldLabel>Available variables</FieldLabel>
            <VariablePicker
              context={["user", "member", "guild", "time"]}
              onInsert={(variable) => {
                const activeElement = document.activeElement;
                if (
                  activeElement &&
                  (activeElement.tagName === "TEXTAREA" ||
                    activeElement.tagName === "INPUT")
                ) {
                  const target = activeElement as HTMLTextAreaElement | HTMLInputElement;
                  const start = target.selectionStart ?? 0;
                  const end = target.selectionEnd ?? 0;
                  const newValue =
                    target.value.slice(0, start) +
                    variable +
                    target.value.slice(end);
                  target.value = newValue;
                  target.setSelectionRange(
                    start + variable.length,
                    start + variable.length,
                  );
                  target.dispatchEvent(new Event("input", { bubbles: true }));
                  target.focus();
                }
              }}
              triggerLabel="Insert variable"
            />
          </Field>
        </CollapsibleContent>
      </Collapsible>
    </>
  );
}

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
  const formatId = useId();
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
  const [scriptDraft, setScriptDraft] = useState<string | null>(
    original?.message ?? null,
  );
  const [visualDraft, setVisualDraft] = useState<MessageDraft>({
    ...defaultDraft,
    kind: "text",
    title: "",
    description: "",
  });
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const visualBlank =
    visualDraft.kind === "text"
      ? !visualDraft.content
      : visualDraft.kind === "embed" &&
        ![
          visualDraft.title,
          visualDraft.description,
          visualDraft.content,
          visualDraft.author,
          visualDraft.footer,
          visualDraft.imageUrl,
          visualDraft.thumbnailUrl,
        ].some(Boolean);
  const script =
    scriptDraft ?? (visualBlank ? "" : buildBuilderScript(visualDraft));
  const channel = candidates.find(({ id }) => id === channelId);
  const dirty =
    script !== (original?.message ?? "") || channelId !== initialChannel;
  const compilation = useScriptCompilation<ScriptMessage>(
    `/api/dashboard/guilds/${data.guild.id}/preview`,
    script,
  );
  const valid = Boolean(
    channel &&
    script.trim() &&
    script.length <= maxScriptLength &&
    !compilation?.invalid,
  );
  return (
    <DashboardSettingsForm
      className="min-w-0"
      dirty={dirty}
      busy={busy}
      valid={valid}
      onDiscard={close}
      onSave={async () => {
        if (
          await commit({
            section: "message",
            action: "upsert",
            kind,
            channelId,
            message: script,
            sourceChannelId: original?.channelId,
          })
        )
          close();
      }}
    >
      <div className="panel px-3.5 py-4 sm:px-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 [&_h2]:text-lg">
          <h2>
            {original ? "Edit" : "New"} {kind} message
          </h2>
          {!dirty && (
            <Button variant="outline" type="button" onClick={close}>
              Close editor
            </Button>
          )}
        </div>
        <ToggleGroup
          className="mb-3 flex gap-1.5 xl:hidden"
          type="single"
          value={mobileView}
          variant="outline"
          aria-label="Message editor view"
          onValueChange={(value) => {
            if (value === "edit" || value === "preview") setMobileView(value);
          }}
        >
          <ToggleGroupItem value="edit">Edit</ToggleGroupItem>
          <ToggleGroupItem value="preview">
            <Eye data-icon="inline-start" /> Preview
          </ToggleGroupItem>
        </ToggleGroup>
        <div
          className="group/message grid min-w-0 items-start gap-4 xl:grid-cols-2"
          data-view={mobileView}
        >
          <fieldset
            className="grid min-w-0 gap-3 [&_label]:grid [&_label]:gap-1.5 [&_label]:text-sm [&_label]:font-medium [&_h2]:text-lg group-data-[view=preview]/message:hidden xl:group-data-[view=preview]/message:grid"
            disabled={busy}
          >
            <div className="grid gap-1.5">
              <span className="font-semibold">Text channel</span>
              <SearchableSelect
                label="Text channel"
                value={channelId}
                onChange={setChannelId}
                disabled={busy}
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
            compilation?.preview?.body.embeds?.length ? (
              <p className="text-warning">
                Samy needs Embed Links in this channel.
              </p>
            ) : null}
            {scriptDraft === null ? (
              <>
                <Field className="gap-1.5">
                  <FieldLabel htmlFor={formatId}>Message format</FieldLabel>
                  <Select
                    value={visualDraft.kind}
                    disabled={busy}
                    onValueChange={(value) =>
                      setVisualDraft({
                        ...visualDraft,
                        kind: value as MessageKind,
                        cv2Containers:
                          value === "cv2" ? [] : visualDraft.cv2Containers,
                      })
                    }
                  >
                    <SelectTrigger id={formatId} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" align="start">
                      <SelectGroup>
                        <SelectItem value="text">Text</SelectItem>
                        <SelectItem value="embed">Embed</SelectItem>
                        <SelectItem value="cv2">Components V2</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
                <VisualFields draft={visualDraft} change={setVisualDraft} />
                <Button
                  variant="outline"
                  className="w-fit"
                  type="button"
                  onClick={() => setScriptDraft(script)}
                >
                  <Code2 size={16} /> Edit as script
                </Button>
              </>
            ) : (
              <label>
                Samy script
                <Textarea
                  rows={9}
                  spellCheck={false}
                  className="resize-y font-mono text-sm"
                  value={scriptDraft}
                  onChange={(event) => setScriptDraft(event.target.value)}
                />
              </label>
            )}
            <p className="mt-3 text-sm wrap-anywhere text-muted-foreground [&_a]:underline [&_a]:underline-offset-4">
              Use <code>{"{user}"}</code> or <code>{"{guild.name}"}</code> to
              personalize the message.{" "}
              <VariablePicker
                context={["user", "member", "guild", "time"]}
                onInsert={(variable) => {
                  const textarea = document.querySelector(
                    'textarea[spellcheck="false"]',
                  ) as HTMLTextAreaElement | null;
                  if (textarea) {
                    const start = textarea.selectionStart ?? 0;
                    const end = textarea.selectionEnd ?? 0;
                    const newValue =
                      textarea.value.slice(0, start) +
                      variable +
                      textarea.value.slice(end);
                    textarea.value = newValue;
                    textarea.setSelectionRange(
                      start + variable.length,
                      start + variable.length,
                    );
                    textarea.dispatchEvent(new Event("input", { bubbles: true }));
                    textarea.focus();
                  }
                }}
                triggerLabel="Insert variable"
                className="inline-flex"
              />
            </p>
          </fieldset>
          <section
            className="grid min-w-0 gap-2 rounded-lg border border-border bg-black p-3 group-data-[view=edit]/message:hidden xl:group-data-[view=edit]/message:grid [&_p]:text-sm [&_p]:text-muted-foreground"
            aria-label="Discord preview"
          >
            <h3>Discord preview</h3>
            <p>Uses sample member data for theoldzoom.</p>
            <DiscordMessagePreview
              preview={compilation?.preview ?? null}
              channel={channel?.name}
            />
            {compilation?.error && (
              <p
                role="alert"
                className="my-2 flex items-center gap-2.5 rounded-md border border-border bg-card px-3 py-2.5 text-sm wrap-anywhere text-danger"
              >
                {compilation.error}
              </p>
            )}
            {script.trim() &&
              script.length <= maxScriptLength &&
              !compilation && <p role="status">Checking script…</p>}
          </section>
        </div>
        {script.length > maxScriptLength && (
          <p
            role="alert"
            className="my-2 flex items-center gap-2.5 rounded-md border border-border bg-card px-3 py-2.5 text-sm wrap-anywhere text-danger"
          >
            Message must be 16,000 characters or fewer.
          </p>
        )}
        {mobileView === "edit" && compilation?.error && (
          <p
            role="alert"
            className="my-2 flex items-center gap-2.5 rounded-md border border-border bg-card px-3 py-2.5 text-sm wrap-anywhere text-danger xl:hidden"
          >
            {compilation.error}
          </p>
        )}
        <p className="mt-3 text-sm wrap-anywhere text-muted-foreground [&_a]:underline [&_a]:underline-offset-4">
          Saving updates the configured message. Samy posts it when a member{" "}
          {kind === "welcome" ? "joins" : "leaves"}.
        </p>
      </div>
    </DashboardSettingsForm>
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
  const [removal, setRemoval] = useState<{
    kind: MessageEvent;
    channelId: string;
  } | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (editing) editorRef.current?.focus();
  }, [editing]);
  function close() {
    setEditing(null);
    requestAnimationFrame(() => launcher.current?.focus());
  }
  return (
    <div className="grid min-w-0 gap-4">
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
      {events.map((kind) => {
        const messages = data.config[kind];
        const configuredIds = new Set(
          messages.map(({ channelId }) => channelId),
        );
        const availableChannels = data.channels.filter(
          ({ id }) => !configuredIds.has(id),
        );
        const descriptionId = `${kind}-channels-description`;
        return (
          <div
            className="grid min-w-0 gap-3 [&_label]:grid [&_label]:gap-1.5 [&_label]:text-sm [&_label]:font-medium [&_h2]:text-lg"
            key={kind}
          >
            <section className="panel px-3.5 py-4 sm:px-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 [&_h2]:text-lg">
                <div>
                  <h2>
                    {kind === "welcome" ? "Welcome messages" : "Leave messages"}
                  </h2>
                  <p
                    id={descriptionId}
                    className="text-sm text-muted-foreground"
                  >
                    {messages.length} configured · One {kind} message per text
                    channel
                  </p>
                </div>
                <Button
                  variant="outline"
                  type="button"
                  aria-describedby={
                    availableChannels.length
                      ? descriptionId
                      : `${kind}-no-channels`
                  }
                  disabled={
                    busy || Boolean(editing) || !availableChannels.length
                  }
                  onClick={(event) => {
                    launcher.current = event.currentTarget;
                    setEditing({ kind });
                  }}
                >
                  <Plus data-icon="inline-start" /> Add message
                </Button>
              </div>
              {!availableChannels.length && (
                <p
                  id={`${kind}-no-channels`}
                  className="mb-3 text-sm text-muted-foreground"
                >
                  {data.channels.length
                    ? `Every text channel already has a ${kind} message. Create another text channel in Discord to add one.`
                    : "Create a text channel in Discord to add a message."}
                </p>
              )}
              {messages.length ? (
                <ul className="panel divide-y divide-border">
                  {messages.map((item) => {
                    const channel = data.channels.find(
                      ({ id }) => id === item.channelId,
                    );
                    return (
                      <li
                        className="flex min-w-0 items-center justify-between gap-2.5 px-3 py-3 sm:gap-3 sm:px-4"
                        key={item.channelId}
                      >
                        <div className="min-w-0 text-sm wrap-anywhere [&_p]:line-clamp-2 [&_p]:whitespace-pre-wrap [&_p]:text-muted-foreground">
                          <strong>
                            {resourceName(
                              data.channels,
                              item.channelId,
                              "channel",
                            )}
                          </strong>
                          <p>{item.message}</p>
                          {(!channel ||
                            channel.canSend === false ||
                            (channel.canEmbed === false &&
                              /\{embed\}/i.test(item.message))) && (
                            <span className="text-warning">
                              {!channel
                                ? "Select a replacement channel or remove this message."
                                : "Samy needs additional permissions in this channel."}
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                          <Button
                            variant="outline"

                            type="button"
                            disabled={busy || Boolean(editing)}
                            onClick={(event) => {
                              launcher.current = event.currentTarget;
                              setEditing({ kind, original: item });
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            className="text-danger hover:text-danger"
                            type="button"
                            disabled={busy || Boolean(editing)}
                            onClick={() =>
                              setRemoval({ kind, channelId: item.channelId })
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
                <div className="flex items-center gap-2">
                  <SamyLogo />
                  <p>No messages configured.</p>
                </div>
              )}
            </section>
            {editing?.kind === kind && (
              <div tabIndex={-1} ref={editorRef}>
                <MessageForm
                  editing={editing}
                  data={data}
                  availableChannels={availableChannels}
                  busy={busy}
                  commit={commit}
                  close={close}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
