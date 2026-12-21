"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { FileText, Layers3, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import { Field, FieldDescription, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Textarea } from "../ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group";
import { Cv2Editor } from "./cv2-editor";
import { DiscordMessagePreview } from "../discord/message-preview";
import { MessageColorPicker } from "./color-picker";
import { VariablePicker } from "./variable-picker";
import { useScriptCompilation } from "@/hooks/use-script-compilation";
import { builderPreview } from "@/lib/builder-preview";
import {
  buildBuilderScript,
  createBuilderItemId,
  defaultDraft,
  maxScriptLength,
  type EmbedField,
  type MessageDraft,
  type MessageKind,
} from "@/lib/builder-script";
import { importBuilderScript } from "@/lib/import-builder-script";
import type { ScriptMessage } from "@/lib/script-message";
import { cn } from "@/lib/utils";

const previewUrl = "/api/builder/preview";
const emptyDraft: MessageDraft = {
  ...defaultDraft,
  kind: "text",
  title: "",
  description: "",
  cv2Containers: [],
};
const formats = [
  { id: "text", label: "Text", icon: FileText },
  { id: "embed", label: "Embed", icon: Layers3 },
  { id: "cv2", label: "Components V2", icon: Sparkles },
] as const;

export function useMessageBuilder({
  initialScript = null,
  initialDraft = emptyDraft,
  endpoint = previewUrl,
  context,
  importContext,
  previewEnabled = true,
}: {
  initialScript?: string | null;
  initialDraft?: MessageDraft;
  endpoint?: string;
  context?: Record<string, unknown>;
  importContext?: Record<string, unknown>;
  previewEnabled?: boolean;
} = {}) {
  const [visualDraft, setVisualDraft] = useState(initialDraft);
  const [source, setSource] = useState(initialScript);
  const [mode, setMode] = useState<"visual" | "script">("visual");
  const [attempt, setAttempt] = useState(0);
  const visualBlank =
    visualDraft.kind === "text"
      ? !visualDraft.content.trim()
      : visualDraft.kind === "cv2"
        ? !visualDraft.cv2Containers.length
        : ![
            visualDraft.content,
            visualDraft.title,
            visualDraft.description,
            visualDraft.author,
            visualDraft.footer,
            visualDraft.imageUrl,
            visualDraft.thumbnailUrl,
          ].some((value) => value.trim()) &&
          !visualDraft.fields.some(
            ({ name, value }) => name.trim() && value.trim(),
          );
  const visualScript = visualBlank ? "" : buildBuilderScript(visualDraft);
  const script = source ?? visualScript;
  const hasScript = Boolean(script.trim());
  const tooLong = script.length > maxScriptLength;
  const compilation = useScriptCompilation<ScriptMessage>(
    endpoint,
    previewEnabled ? script : "",
    attempt,
    context,
  );
  const preview = compilation?.preview;

  // Import the source without sample members, roles, or generated invoke buttons.
  const standalone = endpoint === previewUrl;
  const needsImport = source !== null && hasScript && mode === "visual";
  const raw = useScriptCompilation<ScriptMessage>(
    importContext ? endpoint : previewUrl,
    needsImport && !standalone ? script : "",
    attempt,
    importContext,
  );
  const importResult = standalone ? compilation : raw;
  const draft =
    source === null
      ? visualDraft
      : !hasScript
        ? { ...emptyDraft, content: source }
        : importResult?.preview
          ? importBuilderScript(importResult.preview)
          : null;
  const checking = hasScript && !tooLong && !compilation;

  return {
    draft,
    script,
    mode,
    preview:
      standalone && source === null && draft ? builderPreview(draft) : preview,
    validated: Boolean(preview),
    hasScript,
    checking,
    error: tooLong
      ? `Message must be ${maxScriptLength.toLocaleString("en-US")} characters or fewer.`
      : compilation?.error,
    canRetry: Boolean(
      (compilation?.error && !compilation.invalid) ||
      (needsImport && raw?.error && !raw.invalid),
    ),
    importPending: needsImport && !tooLong && !importResult,
    setMode,
    setDraft(next: MessageDraft) {
      setVisualDraft(next);
      setSource(null);
    },
    setScript(next: string) {
      setSource(next === visualScript ? null : next);
    },
    retry() {
      setAttempt((current) => current + 1);
    },
    reset(next = initialScript) {
      setVisualDraft(initialDraft);
      setSource(next);
      setMode("visual");
    },
  };
}

export function MessageBuilder({
  builder,
  channel,
  description,
  mentions,
  variables,
  disabled = false,
  standalone = false,
  children,
  previewActions,
  showScriptChecks = true,
}: {
  builder: ReturnType<typeof useMessageBuilder>;
  channel?: string;
  description?: ReactNode;
  mentions?: Record<string, string>;
  variables?: "welcome" | "invoke" | "birthday" | "music";
  disabled?: boolean;
  standalone?: boolean;
  children?: ReactNode;
  previewActions?: ReactNode;
  showScriptChecks?: boolean;
}) {
  const id = useId();
  const [view, setView] = useState<"edit" | "preview">("edit");
  const workspace = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLFieldSetElement>(null);
  const lastField = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const { draft } = builder;
  const wide = standalone
    ? "lg:grid-cols-[minmax(0,1.12fr)_minmax(0,.88fr)]"
    : "xl:grid-cols-2";

  function insertVariable(variable: string) {
    const field = lastField.current?.isConnected
      ? lastField.current
      : editor.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
          'textarea, input:not([type]), input[type="text"]',
        );
    if (!field || field.matches(":disabled") || field.selectionStart === null)
      return;
    const end = field.selectionEnd ?? field.selectionStart;
    const length =
      field.value.length - (end - field.selectionStart) + variable.length;
    if (field.maxLength >= 0 && length > field.maxLength) return;
    field.setRangeText(variable, field.selectionStart, end, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.focus();
  }

  function setViewAndScroll(next: "edit" | "preview") {
    setView(next);
    if (standalone) workspace.current?.scrollIntoView({ block: "start" });
  }

  return (
    <>
      <div
        className={cn(
          "mb-3 grid w-fit max-w-full grid-cols-2 gap-1 rounded-lg border border-border bg-popover p-1",
          standalone
            ? "fixed inset-x-5 bottom-4 z-40 mx-auto w-auto max-w-[425px] shadow-[var(--panel-shadow)] lg:hidden"
            : "xl:hidden",
        )}
        role="group"
        aria-label="Message builder view"
      >
        <Button
          type="button"
          size="sm"
          variant={view === "edit" ? "default" : "ghost"}
          aria-pressed={view === "edit"}
          onClick={() => setViewAndScroll("edit")}
        >
          {standalone ? "Edit message" : "Edit"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={view === "preview" ? "default" : "ghost"}
          aria-pressed={view === "preview"}
          onClick={() => setViewAndScroll("preview")}
        >
          {standalone ? "Preview & share" : "Preview"}
        </Button>
      </div>
      <div
        ref={workspace}
        className={cn("grid min-w-0 scroll-mt-24 items-start gap-4", wide)}
      >
        <div
          className={cn(
            "min-w-0",
            standalone && "panel overflow-hidden",
            view === "preview" &&
              (standalone ? "hidden lg:block" : "hidden xl:block"),
          )}
        >
          <Tabs
            value={builder.mode}
            activationMode="manual"
            onValueChange={(value) => {
              if (value === "visual" || value === "script")
                builder.setMode(value);
            }}
          >
            <div
              className={cn(
                "flex flex-wrap items-center justify-between gap-2",
                standalone && "border-b border-border px-4 py-4 sm:px-5",
              )}
            >
              {standalone && (
                <h2 className="text-xl font-semibold">Build your message</h2>
              )}
              <TabsList aria-label="Editor mode">
                <TabsTrigger value="visual">Visual</TabsTrigger>
                <TabsTrigger value="script">Script</TabsTrigger>
              </TabsList>
              {variables &&
                !disabled &&
                (builder.mode === "script" || draft) && (
                  <VariablePicker
                    context={variables}
                    onInsert={insertVariable}
                    className="w-auto"
                  />
                )}
            </div>
            <fieldset
              ref={editor}
              disabled={disabled}
              className={cn(
                "min-w-0",
                standalone && "px-4 pb-5 sm:px-5 sm:pb-6",
              )}
              onFocusCapture={({ currentTarget, target }) => {
                if (
                  currentTarget.contains(target) &&
                  (target instanceof HTMLTextAreaElement ||
                    (target instanceof HTMLInputElement &&
                      target.type === "text"))
                )
                  lastField.current = target;
              }}
            >
              <TabsContent value="visual">
                {draft ? (
                  <VisualFields
                    id={id}
                    draft={draft}
                    change={builder.setDraft}
                    disabled={disabled}
                    music={variables === "music"}
                  />
                ) : (
                  <p
                    role="status"
                    className="rounded-lg border border-border bg-muted p-3 text-sm"
                  >
                    {builder.importPending
                      ? "Loading visual fields…"
                      : "Open Script to edit this message."}
                  </p>
                )}
              </TabsContent>
              <TabsContent value="script" className="grid gap-2">
                <Field>
                  <FieldLabel htmlFor={`${id}-script`}>Samy script</FieldLabel>
                  <Textarea
                    id={`${id}-script`}
                    className="resize-y bg-background font-mono text-sm"
                    rows={standalone ? 12 : 9}
                    value={builder.script}
                    onChange={(event) => builder.setScript(event.target.value)}
                    spellCheck={false}
                    autoCapitalize="none"
                    autoComplete="off"
                  />
                  <FieldDescription className="flex flex-wrap justify-between gap-2 text-xs">
                    <Link
                      className="underline underline-offset-2"
                      href="/docs/scripting"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Scripting reference
                    </Link>
                    <span className="tabular-nums">
                      {builder.script.length}/{maxScriptLength} characters
                    </span>
                  </FieldDescription>
                </Field>
              </TabsContent>
            </fieldset>
          </Tabs>
          {children && <div className="mt-3 grid gap-2">{children}</div>}
        </div>
        <div
          className={cn(
            "min-w-0 flex-col gap-3",
            view === "preview"
              ? "flex"
              : standalone
                ? "hidden lg:flex"
                : "hidden xl:flex",
          )}
        >
          <section
            className={cn(
              "grid min-w-0 gap-2",
              standalone
                ? "panel p-4 sm:p-5"
                : "rounded-lg border border-border bg-black p-3",
            )}
            aria-label="Discord preview"
          >
            <h3
              className={standalone ? "text-xl font-semibold" : "font-semibold"}
            >
              Discord preview
            </h3>
            {description && (
              <p className="text-sm text-muted-foreground">{description}</p>
            )}
            <DiscordMessagePreview
              preview={builder.preview ?? null}
              channel={channel}
              mentions={mentions}
            />
          </section>
          {previewActions}
        </div>
        {(builder.error ||
          (showScriptChecks && (builder.checking || builder.canRetry))) && (
          <div className="flex flex-wrap items-center gap-2 text-sm xl:col-span-2">
            {builder.error && (
              <p role="alert" className="wrap-anywhere text-danger">
                {builder.error}
              </p>
            )}
            {showScriptChecks && builder.checking && (
              <p role="status" className="text-muted-foreground">
                Checking script…
              </p>
            )}
            {showScriptChecks && builder.canRetry && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={builder.retry}
              >
                Check again
              </Button>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function VisualFields({
  id,
  draft,
  change,
  disabled,
  music,
}: {
  id: string;
  draft: MessageDraft;
  change: (next: MessageDraft) => void;
  disabled: boolean;
  music: boolean;
}) {
  function update<K extends keyof MessageDraft>(
    key: K,
    value: MessageDraft[K],
  ) {
    if (draft[key] !== value) change({ ...draft, [key]: value });
  }

  function textField(
    key:
      | "content"
      | "author"
      | "title"
      | "description"
      | "footer"
      | "imageUrl"
      | "thumbnailUrl"
      | "buttonLabel"
      | "buttonUrl",
    label: string,
    {
      maxLength,
      rows,
      url,
    }: { maxLength?: number; rows?: number; url?: boolean } = {},
  ) {
    const props = {
      id: `${id}-${key}`,
      className: "bg-background",
      value: draft[key],
      maxLength,
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => update(key, event.target.value),
    };
    return (
      <Field>
        <FieldLabel htmlFor={props.id}>{label}</FieldLabel>
        {rows ? (
          <Textarea {...props} className="resize-y bg-background" rows={rows} />
        ) : (
          <Input {...props} inputMode={url ? "url" : undefined} />
        )}
      </Field>
    );
  }

  function updateField(fieldId: string, patch: Partial<EmbedField>) {
    update(
      "fields",
      draft.fields.map((field) =>
        field.id === fieldId ? { ...field, ...patch } : field,
      ),
    );
  }

  return (
    <div className="grid gap-4">
      <ToggleGroup
        type="single"
        value={draft.kind}
        onValueChange={(value) => {
          if (value) update("kind", value as MessageKind);
        }}
        variant="outline"
        spacing={2}
        className="grid w-full grid-cols-3 items-stretch gap-2"
        aria-label="Message format"
      >
        {formats.map(({ id, label, icon: Icon }) => (
          <ToggleGroupItem
            key={id}
            value={id}
            disabled={disabled}
            className="h-auto min-h-11 flex-col gap-1 whitespace-normal px-2 py-2 text-center text-xs leading-tight data-[state=on]:bg-primary data-[state=on]:text-primary-foreground sm:flex-row sm:gap-2 sm:text-sm"
          >
            <Icon aria-hidden />
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {draft.kind === "text" &&
        textField("content", "Message", { maxLength: 2000, rows: 5 })}
      {draft.kind === "embed" && (
        <>
          {textField("title", "Title", { maxLength: 256 })}
          {textField("description", "Description", {
            maxLength: 4096,
            rows: 4,
          })}
          <div className="grid gap-4 rounded-lg border border-border p-3">
            {textField("content", "Text above embed", {
              maxLength: 2000,
              rows: 3,
            })}
            {textField("author", "Author", { maxLength: 256 })}
            <Field>
              <FieldLabel htmlFor={`${id}-color`}>Accent color</FieldLabel>
              <MessageColorPicker
                id={`${id}-color`}
                value={draft.color}
                onChange={(color) => update("color", color)}
              />
            </Field>
            {textField("thumbnailUrl", "Thumbnail URL", { url: true })}
            {textField("imageUrl", "Large image URL", { url: true })}
            {textField("footer", "Footer text", { maxLength: 2048 })}
            <div className="grid gap-3 sm:grid-cols-2">
              {textField("buttonLabel", "Button text", { maxLength: 80 })}
              {textField("buttonUrl", "Button URL", { url: true })}
            </div>
          </div>
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold">Embed fields</h4>
              <Button
                variant="outline"
                size="sm"
                type="button"
                disabled={disabled || draft.fields.length >= 25}
                onClick={() =>
                  update("fields", [
                    ...draft.fields,
                    {
                      id: createBuilderItemId(),
                      name: "",
                      value: "",
                      inline: false,
                    },
                  ])
                }
              >
                <Plus data-icon="inline-start" /> Add field
              </Button>
            </div>
            {draft.fields.map((field, index) => {
              const fieldId = `${id}-field-${field.id}`;
              return (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-lg border border-border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm">Field {index + 1}</p>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label={`Remove field ${index + 1}`}
                      onClick={() =>
                        update(
                          "fields",
                          draft.fields.filter((item) => item.id !== field.id),
                        )
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <Field>
                    <FieldLabel htmlFor={`${fieldId}-name`}>Name</FieldLabel>
                    <Input
                      id={`${fieldId}-name`}
                      value={field.name}
                      maxLength={256}
                      onChange={(event) =>
                        updateField(field.id, { name: event.target.value })
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${fieldId}-value`}>Value</FieldLabel>
                    <Textarea
                      id={`${fieldId}-value`}
                      value={field.value}
                      maxLength={1024}
                      rows={2}
                      onChange={(event) =>
                        updateField(field.id, { value: event.target.value })
                      }
                    />
                  </Field>
                  <Field orientation="horizontal">
                    <Switch
                      id={`${fieldId}-inline`}
                      checked={field.inline}
                      onCheckedChange={(inline) =>
                        updateField(field.id, { inline })
                      }
                    />
                    <FieldLabel htmlFor={`${fieldId}-inline`}>
                      Show beside another field
                    </FieldLabel>
                  </Field>
                </div>
              );
            })}
          </div>
        </>
      )}
      {draft.kind === "cv2" && (
        <Cv2Editor
          containers={draft.cv2Containers}
          onChange={(next) => update("cv2Containers", next)}
          thumbnailPlaceholder={music ? "{artwork} or https://…" : undefined}
        />
      )}
    </div>
  );
}
