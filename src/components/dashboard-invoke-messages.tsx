"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Pencil, RotateCcw, Send, ChevronDown, Code2, Eye } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";
import { Field, FieldLabel } from "./ui/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./ui/popover";
import { DiscordMessagePreview } from "./discord-message-preview";
import { DashboardConfirm } from "./dashboard-confirm";
import { DashboardSettingsForm } from "./dashboard-settings-form";
import { MessageColorPicker } from "./message-color-picker";
import { Cv2Editor } from "./cv2-editor";
import { VariablePicker, InlineVariablePicker } from "./variable-picker";
import { useScriptCompilation } from "@/hooks/use-script-compilation";
import { maxScriptLength } from "@/lib/builder-script";
import type { ScriptMessage } from "@/lib/script-message";
import type { GuildData } from "@/lib/dashboard";
import {
  invokeGroups,
  invokeKey,
  invokeTypeInfo,
  type ConfiguredInvokeMessage,
  type InvokeTarget,
  type InvokeType,
} from "@/lib/invoke-messages";
import {
  buildBuilderScript,
  defaultDraft,
  type MessageDraft,
  type MessageKind,
} from "@/lib/builder-script";
import type { Commit } from "./dashboard-settings";

type Editing = {
  target: InvokeTarget;
  type: InvokeType;
  original?: ConfiguredInvokeMessage;
};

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
  if (draft.kind === "text") return field("content", "Message text", true);
  if (draft.kind === "cv2")
    return (
      <Cv2Editor
        containers={draft.cv2Containers}
        onChange={(cv2Containers) => change({ ...draft, cv2Containers })}
      />
    );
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
              context="invoke"
              onInsert={(variable) => {
                // Insert into the currently focused field or the main content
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

function InvokeMessageForm({
  editing,
  data,
  busy,
  commit,
  close,
  remove,
}: {
  editing: Editing;
  data: GuildData;
  busy: boolean;
  commit: Commit;
  close: () => void;
  remove: () => void;
}) {
  const { target, type, original } = editing;
  const formatId = useId();
  const [scriptDraft, setScriptDraft] = useState<string | null>(
    original?.message ?? null,
  );
  const [visualDraft, setVisualDraft] = useState<MessageDraft>({
    ...defaultDraft,
    kind: "text",
    title: "",
    description: "",
  });
  const [validationAttempt, setValidationAttempt] = useState(0);
  const visualBlank =
    visualDraft.kind === "text"
      ? !visualDraft.content
      : visualDraft.kind === "embed"
      ? ![
          visualDraft.title,
          visualDraft.description,
          visualDraft.content,
          visualDraft.author,
          visualDraft.footer,
          visualDraft.imageUrl,
          visualDraft.thumbnailUrl,
        ].some(Boolean)
      : visualDraft.kind === "cv2"
      ? !visualDraft.cv2Containers.some((c) => c.blocks.length)
      : true;
  const script =
    scriptDraft ?? (visualBlank ? "" : buildBuilderScript(visualDraft));
  const compilation = useScriptCompilation<ScriptMessage>(
    `/api/dashboard/guilds/${data.guild.id}/invoke-preview`,
    script,
    validationAttempt,
    { target, type },
  );
  const valid = Boolean(
    script.trim() && script.length <= maxScriptLength && !compilation?.invalid,
  );
  const label = invokeTypeInfo[type].label;
  const destination = target === "dm" ? "DMs" : "command responses";

  return (
    <DashboardSettingsForm
      className="min-w-0"
      dirty={script !== (original?.message ?? "")}
      busy={busy}
      valid={valid}
      onDiscard={close}
      onSave={async () => {
        if (
          await commit({
            section: "invoke",
            action: "upsert",
            target,
            type,
            message: script,
          })
        )
          close();
      }}
    >
      <div className="panel px-3.5 py-4 sm:px-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 [&_h2]:text-lg">
          <div>
            <h2>
              {original ? "Edit" : "Customize"} {label} message
            </h2>
            <p className="text-sm text-muted-foreground">
              Used for {destination}.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {original && (
              <Button
                variant="outline"
                className="text-danger hover:text-danger"
                type="button"
                disabled={busy}
                onClick={remove}
              >
                <RotateCcw data-icon="inline-start" /> Use default
              </Button>
            )}
          </div>
        </div>
        <div className="group/message grid min-w-0 items-start gap-4 xl:grid-cols-2">
          <fieldset
            className="grid min-w-0 gap-3 [&_label]:grid [&_label]:gap-1.5 [&_label]:text-sm [&_label]:font-medium [&_h2]:text-lg"
            disabled={busy}
          >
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
              <>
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
                <Button
                  variant="outline"
                  className="w-fit"
                  type="button"
                  onClick={() => setScriptDraft(null)}
                >
                  <Eye size={16} /> Edit visually
                </Button>
              </>
            )}
            <p className="mt-3 text-sm wrap-anywhere text-muted-foreground [&_a]:underline [&_a]:underline-offset-4">
              Use <code>{"{user}"}</code>, <code>{"{guild}"}</code>,{" "}
              <code>{"{reason}"}</code>, <code>{"{case}"}</code>,{" "}
              <code>{"{duration}"}</code>, and <code>{"{action}"}</code>.{" "}
              <VariablePicker
                context="invoke"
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
            {target === "dm" && (
              <p className="text-sm text-muted-foreground">
                Every DM automatically includes a disabled Sent from button with
                your server name. Leave room for one more button.
              </p>
            )}
            {target === "message" && (
              <p className="text-sm text-muted-foreground">
                This replaces the success reply after the moderation action.
                Validation and error replies keep the default.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                type="button"
                disabled={
                  busy || !valid || script.length > maxScriptLength
                }
                onClick={async () => {
                  if (!valid || script.length > maxScriptLength) return;
                  try {
                    const response = await fetch(
                      `/api/dashboard/guilds/${data.guild.id}/invoke-test`,
                      {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ target, type, script }),
                      },
                    );
                    const result = (await response.json()) as {
                      data?: { retryAfterSeconds?: number };
                      error?: { message?: string };
                    };
                    if (!response.ok) {
                      if (response.status === 429) {
                        const retry = Number(
                          response.headers.get("Retry-After"),
                        );
                        setValidationAttempt((attempt) => attempt + 1);
                        throw new Error(
                          result.error?.message ??
                            "Wait before sending another test DM.",
                        );
                      }
                      throw new Error(
                        result.error?.message ?? "Could not send the test DM.",
                      );
                    }
                    toast.success("Test DM sent", {
                      description: "Check your direct messages.",
                    });
                  } catch (error) {
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : "Could not send the test DM.",
                    );
                  }
                }}
              >
                <Send data-icon="inline-start" /> Send test DM
              </Button>
            </div>
          </fieldset>
          <section
            className="grid min-w-0 gap-2 rounded-lg border border-border bg-black p-3 [&_p]:text-sm [&_p]:text-muted-foreground"
            aria-label="Discord preview"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3>Discord preview</h3>
              <Badge variant="outline">{label}</Badge>
            </div>
            <p>
              Uses sample member data for theoldzoom.
              {target === "dm" && " Includes the Sent from button."}
            </p>
            <DiscordMessagePreview
              preview={compilation?.preview ?? null}
              channel={target === "dm" ? "Direct message" : "Command response"}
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
      </div>
    </DashboardSettingsForm>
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
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removal, setRemoval] = useState<Editing | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLElement | null>(null);
  const configured = new Map(
    data.config.invoke.map((item) => [invokeKey(item.target, item.type), item]),
  );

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
        title="Use the default message?"
        detail={
          removal
            ? `Remove the custom ${invokeTypeInfo[removal.type].label} message for ${removal.target === "dm" ? "DMs" : "command responses"}.`
            : ""
        }
        action="Remove custom message"
        danger
        confirm={() => {
          if (removal && !busy)
            void commit({
              section: "invoke",
              action: "remove",
              target: removal.target,
              type: removal.type,
            });
        }}
      />
      {invokeGroups.map((group) => (
        <section className="panel px-3.5 py-4 sm:px-5" key={group.target}>
          <div className="mb-3">
            <h2 className="text-lg">{group.label}</h2>
            <p className="text-sm text-muted-foreground">{group.detail}</p>
          </div>
          <ul className="panel divide-y divide-border">
            {group.types.map((type) => {
              const original = configured.get(invokeKey(group.target, type));
              return (
                <li
                  className="flex min-w-0 items-center justify-between gap-2.5 px-3 py-3 sm:gap-3 sm:px-4"
                  key={type}
                >
                  <div className="min-w-0 text-sm wrap-anywhere">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong>{invokeTypeInfo[type].label}</strong>
                      <Badge variant={original ? "default" : "outline"}>
                        {original ? "Custom" : "Default"}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground">
                      {invokeTypeInfo[type].detail}
                    </p>
                    {original && (
                      <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-muted-foreground">
                        {original.message}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    type="button"
                    disabled={busy || Boolean(editing)}
                    onClick={(event) => {
                      launcher.current = event.currentTarget;
                      setEditing({
                        target: group.target,
                        type,
                        original,
                      });
                    }}
                  >
                    <Pencil data-icon="inline-start" />
                    {original ? "Edit" : "Customize"}
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {editing && (
        <div
          ref={editorRef}
          tabIndex={-1}
          className="min-w-0 scroll-mt-4 outline-none"
        >
          <InvokeMessageForm
            key={`${editing.target}:${editing.type}`}
            editing={editing}
            data={data}
            busy={busy}
            commit={commit}
            close={close}
            remove={() => {
              setRemoval(editing);
              setEditing(null);
            }}
          />
        </div>
      )}
    </div>
  );
}