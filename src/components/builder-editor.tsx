"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Field as FormField,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toast } from "sonner";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CircleAlert,
  Clipboard,
  Code2,
  FileText,
  Layers3,
  Link2,
  LoaderCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useScriptCompilation } from "@/hooks/use-script-compilation";
import type { GuildData } from "@/lib/dashboard";
import { Cv2Editor } from "@/components/cv2-editor";
import { MessageColorPicker } from "@/components/message-color-picker";
import { DiscordMessagePreview } from "@/components/discord-message-preview";
import { builderPreview } from "@/lib/builder-preview";
import { importBuilderScript } from "@/lib/import-builder-script";
import type { ScriptMessage } from "@/lib/script-message";
import {
  buildBuilderScript,
  cloneCv2Containers,
  createBuilderItemId,
  defaultDraft,
  maxScriptLength,
  templates,
  type EmbedField,
  type MessageDraft,
  type MessageKind,
} from "@/lib/builder-script";

type Guild = { id: string; name: string };
type Feedback = { text: string };
const inputClass = "bg-background";
const kinds: Array<{
  id: MessageKind;
  label: string;
  icon: typeof FileText;
  detail: string;
}> = [
  { id: "text", label: "Text", icon: FileText, detail: "A simple message" },
  { id: "embed", label: "Embed", icon: Layers3, detail: "A rich card" },
  {
    id: "cv2",
    label: "Components V2",
    icon: Sparkles,
    detail: "A modern layout",
  },
];

function Field({
  label,
  id,
  hint,
  children,
  count,
}: {
  label: string;
  id: string;
  hint?: string;
  children: ReactNode;
  count?: string;
}) {
  return (
    <FormField className="gap-2">
      <div className="flex items-center justify-between gap-3">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {count && (
          <span className="text-xs tabular-nums text-muted-foreground">
            {count}
          </span>
        )}
      </div>
      {children}
      {hint && <FieldDescription className="text-xs">{hint}</FieldDescription>}
    </FormField>
  );
}

export function BuilderEditor({
  guilds,
  selected,
}: {
  guilds: Guild[];
  selected?: string;
}) {
  const [visualDraft, setVisualDraft] = useState<MessageDraft>(defaultDraft);
  const [mode, setMode] = useState<"visual" | "script">("visual");
  const [scriptOverride, setScriptOverride] = useState<string | null>(null);
  const [guildId, setGuildId] = useState(
    () =>
      guilds.find((guild) => guild.id === selected)?.id || guilds[0]?.id || "",
  );
  const [channels, setChannels] = useState<Array<{ id: string; name: string }>>(
    [],
  );
  const [channelId, setChannelId] = useState("");
  const [loadingChannels, setLoadingChannels] = useState(Boolean(guildId));
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [validationAttempt, setValidationAttempt] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [publishDeadlines, setPublishDeadlines] = useState<
    Record<string, number>
  >({});
  const [publishClock, setPublishClock] = useState(0);
  const publishWait = Math.max(
    0,
    Math.ceil(((publishDeadlines[guildId] ?? 0) - publishClock) / 1000),
  );
  const publishOnCooldown = publishWait > 0;
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const workspaceRef = useRef<HTMLDivElement>(null);
  const visualScript = useMemo(
    () => buildBuilderScript(visualDraft),
    [visualDraft],
  );
  const script = scriptOverride ?? visualScript;
  const hasScript = Boolean(script.trim());
  const scriptTooLong = script.length > maxScriptLength;
  const compilation = useScriptCompilation<ScriptMessage>(
    "/api/builder/preview",
    script,
    validationAttempt,
  );
  const compiledMessage = compilation?.preview;
  const importedDraft = useMemo(() => {
    if (scriptOverride === null) return null;
    if (!scriptOverride.trim())
      return {
        ...defaultDraft,
        kind: "text" as const,
        content: scriptOverride,
      };
    return compiledMessage ? importBuilderScript(compiledMessage) : null;
  }, [scriptOverride, compiledMessage]);
  const draft = importedDraft ?? visualDraft;
  const canEditVisually = scriptOverride === null || importedDraft !== null;
  const useVisualPreview =
    scriptOverride === null && (mode === "visual" || !compilation);
  const validated = Boolean(compilation?.preview);
  const checking = hasScript && !scriptTooLong && !compilation;
  const validationError = scriptTooLong
    ? "Scripts can be up to 16,000 characters."
    : compilation?.error;
  const channelName =
    channels.find((channel) => channel.id === channelId)?.name ||
    "your-channel";

  function selectMobileView(view: "edit" | "preview") {
    setMobileView(view);
    workspaceRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
  }

  function update<K extends keyof MessageDraft>(
    key: K,
    value: MessageDraft[K],
  ) {
    if (draft[key] === value) return;
    setVisualDraft({ ...draft, [key]: value });
    setScriptOverride(null);
    setFeedback(null);
  }
  function updateField(id: string, patch: Partial<EmbedField>) {
    update(
      "fields",
      draft.fields.map((field) =>
        field.id === id ? { ...field, ...patch } : field,
      ),
    );
  }
  function applyTemplate(template: MessageDraft) {
    setMode("visual");
    setScriptOverride(null);
    setVisualDraft({
      ...template,
      cv2Containers: cloneCv2Containers(template.cv2Containers),
      fields: template.fields.map((field) => ({
        ...field,
        id: createBuilderItemId(),
      })),
    });
    setFeedback(null);
  }

  useEffect(() => {
    if (!guildId) return;
    let cancelled = false;
    fetch(`/api/dashboard/guilds/${guildId}`)
      .then((response) => response.json())
      .then((result) => {
        if (cancelled) return;
        const next = (result.data as GuildData | undefined)?.channels || [];
        setChannels(next);
        setChannelId(next[0]?.id || "");
      })
      .catch(() => {
        if (!cancelled) setChannels([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingChannels(false);
      });
    return () => {
      cancelled = true;
    };
  }, [guildId]);

  useEffect(() => {
    if (!publishOnCooldown) return;
    const timer = window.setInterval(() => setPublishClock(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [publishOnCooldown]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(script);
      setFeedback(null);
      toast.success("Samy script copied");
    } catch {
      setFeedback({
        text: "Clipboard access failed. Select the script to copy it manually.",
      });
    }
  }

  function startPublishCooldown(seconds: unknown) {
    if (
      typeof seconds !== "number" ||
      !Number.isSafeInteger(seconds) ||
      seconds <= 0
    )
      return false;
    const now = Date.now();
    setPublishClock(now);
    setPublishDeadlines((current) => ({
      ...Object.fromEntries(
        Object.entries(current).filter(([, deadline]) => deadline > now),
      ),
      [guildId]: now + seconds * 1000,
    }));
    return true;
  }

  async function publish() {
    if (publishing || publishOnCooldown || !guildId || !channelId || !validated)
      return;
    setPublishing(true);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/dashboard/guilds/${guildId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ script, channelId }),
        },
      );
      if (
        response.status === 429 &&
        startPublishCooldown(Number(response.headers.get("Retry-After")))
      )
        return;
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message || "Could not publish this message.",
        );
      startPublishCooldown(result.data?.retryAfterSeconds);
      toast.success(`Published in #${channelName}`);
    } catch (error) {
      setFeedback({
        text:
          error instanceof Error
            ? error.message
            : "Could not publish this message.",
      });
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="pb-20 lg:pb-14">
      <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-4">
        <label
          htmlFor="builder-template"
          className="inline-flex items-center gap-2 text-sm font-semibold"
        >
          <Sparkles className="size-4 text-muted-foreground" aria-hidden />{" "}
          Start with a template
        </label>
        <Select
          value=""
          onValueChange={(name) => {
            const template = templates.find((entry) => entry.name === name);
            if (template) applyTemplate(template.draft);
          }}
        >
          <SelectTrigger id="builder-template" className="min-w-43">
            <SelectValue placeholder="Choose a template" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {templates.map(({ name, description }) => (
                <SelectItem key={name} value={name}>
                  <span>{name}</span>
                  <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">
                    {description}
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Button asChild variant="ghost" size="sm" className="sm:ml-auto">
          <Link href="/docs/message-builder">
            <BookOpen data-icon="inline-start" /> Builder guide{" "}
            <ArrowUpRight data-icon="inline-end" />
          </Link>
        </Button>
      </div>
      <div
        ref={workspaceRef}
        className="grid scroll-mt-24 items-start gap-4 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,.88fr)]"
      >
        <Card
          className={`min-w-0 gap-0 border-border py-0 shadow-[var(--panel-shadow)] ${mobileView === "edit" ? "" : "hidden lg:flex"}`}
          aria-labelledby="compose-title"
        >
          <Tabs
            value={mode}
            className="gap-0"
            onValueChange={(value) => {
              setMode(value as typeof mode);
              setFeedback(null);
            }}
          >
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
              <h2 id="compose-title" className="text-xl font-semibold">
                Build your message
              </h2>
              <TabsList aria-label="Editor mode">
                <TabsTrigger value="visual">Visual</TabsTrigger>
                <TabsTrigger value="script">Script</TabsTrigger>
              </TabsList>
            </CardHeader>
            <CardContent className="px-4 pb-5 sm:px-5 sm:pb-6">
              <TabsContent value="script" className="mt-6">
                <Field
                  id="builder-raw-script"
                  label="Samy script"
                  count={`${script.length}/${maxScriptLength}`}
                >
                  <Textarea
                    id="builder-raw-script"
                    className={`${inputClass} resize-y font-mono text-sm leading-relaxed`}
                    rows={12}
                    value={script}
                    onChange={(event) => {
                      setScriptOverride(event.target.value);
                      setFeedback(null);
                    }}
                    spellCheck={false}
                    autoCapitalize="none"
                    autoComplete="off"
                    placeholder="{embed}$v{title: Hello}$v{description: Write your message here.}"
                    aria-describedby="builder-raw-script-help"
                  />
                </Field>
                <p
                  id="builder-raw-script-help"
                  className="mt-2 text-xs text-muted-foreground"
                >
                  Paste or write a script using the{" "}
                  <Link
                    href="/docs/scripting"
                    className="font-semibold underline underline-offset-2"
                    target="_blank"
                    rel="noreferrer"
                  >
                    scripting reference
                  </Link>
                  .
                </p>
              </TabsContent>

              <TabsContent value="visual">
                {!canEditVisually && (
                  <p
                    role="status"
                    className="mt-6 rounded-xl border border-border bg-secondary p-4 text-sm text-foreground"
                  >
                    {checking
                      ? "Checking your script before showing the visual fields…"
                      : validated
                        ? "This script uses features that need Script mode."
                        : "Resolve the validation issue in Script mode to edit this message visually."}
                  </p>
                )}
                <div hidden={!canEditVisually}>
                  <ToggleGroup
                    type="single"
                    aria-label="Message format"
                    value={draft.kind}
                    onValueChange={(value) => {
                      if (value) update("kind", value as MessageKind);
                    }}
                    spacing={2}
                    variant="outline"
                    className="mt-5 grid w-full grid-cols-3 gap-1.5 sm:gap-2"
                  >
                    {kinds.map(({ id, label, icon: Icon, detail }) => (
                      <ToggleGroupItem
                        key={id}
                        value={id}
                        className="h-auto min-h-11 flex-col items-start gap-1 whitespace-normal px-2.5 py-2 text-left data-[state=on]:bg-primary data-[state=on]:text-primary-foreground sm:flex-row sm:items-center"
                      >
                        <Icon aria-hidden />
                        <span className="min-w-0">
                          <strong className="block text-xs leading-tight sm:text-sm">
                            {label}
                          </strong>
                          <small className="hidden text-[11px] opacity-65 sm:block">
                            {detail}
                          </small>
                        </span>
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>

                  <div className="mt-7 grid gap-6">
                    {draft.kind !== "cv2" && (
                      <Field
                        id="builder-content"
                        label={
                          draft.kind === "text"
                            ? "Message"
                            : draft.kind === "embed"
                              ? "Text above embed"
                              : "Intro text"
                        }
                        hint={
                          draft.kind === "embed"
                            ? "Optional text that appears above your embed."
                            : undefined
                        }
                        count={`${draft.content.length}/2000`}
                      >
                        <Textarea
                          id="builder-content"
                          className={`${inputClass} min-h-24 resize-y`}
                          maxLength={2000}
                          value={draft.content}
                          onChange={(event) =>
                            update("content", event.target.value)
                          }
                          placeholder={
                            draft.kind === "text"
                              ? "Write something your community will see..."
                              : "Add a short introduction (optional)"
                          }
                        />
                      </Field>
                    )}

                    {draft.kind === "embed" && (
                      <>
                        <div className="grid gap-5 border-t border-border pt-6">
                          <div>
                            <h3 className="text-lg text-foreground">
                              The main card
                            </h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                              The details people will notice first.
                            </p>
                          </div>
                          {draft.kind === "embed" && (
                            <Field
                              id="builder-author"
                              label="Author"
                              hint="Optional name above the title."
                            >
                              <Input
                                id="builder-author"
                                className={inputClass}
                                maxLength={256}
                                value={draft.author}
                                onChange={(event) =>
                                  update("author", event.target.value)
                                }
                                placeholder="Your server team"
                              />
                            </Field>
                          )}
                          <Field
                            id="builder-title"
                            label="Title"
                            count={`${draft.title.length}/256`}
                          >
                            <Input
                              id="builder-title"
                              className={inputClass}
                              maxLength={256}
                              value={draft.title}
                              onChange={(event) =>
                                update("title", event.target.value)
                              }
                              placeholder="A clear headline"
                            />
                          </Field>
                          <Field
                            id="builder-description"
                            label={
                              draft.kind === "embed"
                                ? "Description"
                                : "Body text"
                            }
                            count={`${draft.description.length}/4096`}
                          >
                            <Textarea
                              id="builder-description"
                              className={`${inputClass} min-h-32 resize-y`}
                              maxLength={4096}
                              value={draft.description}
                              onChange={(event) =>
                                update("description", event.target.value)
                              }
                              placeholder="Add the details here..."
                            />
                          </Field>
                          <Field id="builder-color" label="Accent color">
                            <MessageColorPicker
                              id="builder-color"
                              value={draft.color}
                              onChange={(color) => update("color", color)}
                            />
                          </Field>
                        </div>

                        {draft.kind === "embed" && (
                          <>
                            <div className="grid gap-5 border-t border-border pt-6">
                              <div className="flex items-center justify-between gap-2">
                                <div>
                                  <h3 className="text-lg text-foreground">
                                    Fields
                                  </h3>
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    Break information into scannable pieces.
                                  </p>
                                </div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  type="button"
                                  disabled={draft.fields.length >= 25}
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
                                  className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-white/10 disabled:opacity-50"
                                >
                                  <Plus className="size-3.5" /> Add field
                                </Button>
                              </div>
                              {draft.fields.length ? (
                                draft.fields.map((field, index) => (
                                  <div
                                    key={field.id}
                                    className="rounded-xl border border-border bg-card p-4"
                                  >
                                    <div className="mb-3 flex items-center justify-between text-xs font-semibold text-muted-foreground">
                                      <span>Field {index + 1}</span>
                                      <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        type="button"
                                        aria-label={`Remove field ${index + 1}`}
                                        onClick={() =>
                                          update(
                                            "fields",
                                            draft.fields.filter(
                                              (item) => item.id !== field.id,
                                            ),
                                          )
                                        }
                                        className="rounded-full p-1 text-muted-foreground hover:bg-white/10 hover:text-white"
                                      >
                                        <Trash2 className="size-4" />
                                      </Button>
                                    </div>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                      <Field
                                        id={`field-name-${field.id}`}
                                        label="Name"
                                      >
                                        <Input
                                          id={`field-name-${field.id}`}
                                          className={inputClass}
                                          value={field.name}
                                          maxLength={256}
                                          onChange={(event) =>
                                            updateField(field.id, {
                                              name: event.target.value,
                                            })
                                          }
                                          placeholder="Question"
                                        />
                                      </Field>
                                      <Field
                                        id={`field-value-${field.id}`}
                                        label="Value"
                                      >
                                        <Input
                                          id={`field-value-${field.id}`}
                                          className={inputClass}
                                          value={field.value}
                                          maxLength={1024}
                                          onChange={(event) =>
                                            updateField(field.id, {
                                              value: event.target.value,
                                            })
                                          }
                                          placeholder="Answer"
                                        />
                                      </Field>
                                    </div>
                                    <FormField
                                      orientation="horizontal"
                                      className="mt-3"
                                    >
                                      <Switch
                                        id={`field-inline-${field.id}`}
                                        checked={field.inline}
                                        onCheckedChange={(inline) =>
                                          updateField(field.id, { inline })
                                        }
                                      />
                                      <FieldLabel
                                        htmlFor={`field-inline-${field.id}`}
                                      >
                                        Show beside another field
                                      </FieldLabel>
                                    </FormField>
                                  </div>
                                ))
                              ) : (
                                <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-xs text-muted-foreground">
                                  No fields yet. Add one for details, links, or
                                  next steps.
                                </p>
                              )}
                            </div>
                            <div className="grid gap-5 border-t border-border pt-6">
                              <h3 className="text-lg text-foreground">
                                Images and footer
                              </h3>
                              <Field
                                id="builder-thumbnail"
                                label="Thumbnail URL"
                              >
                                <Input
                                  id="builder-thumbnail"
                                  type="url"
                                  className={inputClass}
                                  value={draft.thumbnailUrl}
                                  onChange={(event) =>
                                    update("thumbnailUrl", event.target.value)
                                  }
                                  placeholder="https://example.com/thumbnail.png"
                                />
                              </Field>
                              <Field id="builder-image" label="Large image URL">
                                <Input
                                  id="builder-image"
                                  type="url"
                                  className={inputClass}
                                  value={draft.imageUrl}
                                  onChange={(event) =>
                                    update("imageUrl", event.target.value)
                                  }
                                  placeholder="https://example.com/image.png"
                                />
                              </Field>
                              <Field id="builder-footer" label="Footer text">
                                <Input
                                  id="builder-footer"
                                  className={inputClass}
                                  value={draft.footer}
                                  maxLength={2048}
                                  onChange={(event) =>
                                    update("footer", event.target.value)
                                  }
                                  placeholder="From the team"
                                />
                              </Field>
                            </div>
                          </>
                        )}

                        <div className="grid gap-5 border-t border-border pt-6">
                          <div className="flex items-center gap-2">
                            <Link2 className="size-4 text-muted-foreground" />
                            <h3 className="text-lg text-foreground">
                              Link button
                            </h3>
                          </div>
                          <p className="-mt-3 text-xs text-muted-foreground">
                            Optional. Both fields are needed for the button to
                            appear.
                          </p>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                              id="builder-button-label"
                              label="Button text"
                            >
                              <Input
                                id="builder-button-label"
                                className={inputClass}
                                maxLength={80}
                                value={draft.buttonLabel}
                                onChange={(event) =>
                                  update("buttonLabel", event.target.value)
                                }
                                placeholder="Read more"
                              />
                            </Field>
                            <Field
                              id="builder-button-url"
                              label="Destination URL"
                            >
                              <Input
                                id="builder-button-url"
                                type="url"
                                className={inputClass}
                                value={draft.buttonUrl}
                                onChange={(event) =>
                                  update("buttonUrl", event.target.value)
                                }
                                placeholder="https://example.com"
                              />
                            </Field>
                          </div>
                        </div>
                      </>
                    )}
                    {draft.kind === "cv2" && (
                      <Cv2Editor
                        containers={draft.cv2Containers}
                        onChange={(next) => update("cv2Containers", next)}
                      />
                    )}
                  </div>
                </div>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>

        <div
          className={`min-w-0 flex-col gap-3 ${mobileView === "preview" ? "flex" : "hidden lg:flex"}`}
        >
          <Card
            className="gap-0 border-border p-4 shadow-[var(--panel-shadow)] sm:p-5"
            aria-labelledby="preview-title"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2
                  id="preview-title"
                  className="mt-1 text-xl leading-tight text-foreground sm:text-2xl"
                >
                  Discord preview
                </h2>
              </div>
            </div>
            <DiscordMessagePreview
              preview={
                useVisualPreview
                  ? builderPreview(draft)
                  : (compiledMessage ?? null)
              }
              channel={channelName}
            />
          </Card>
          <Card
            className="gap-0 border-border p-4 shadow-[var(--panel-shadow)] sm:p-5"
            aria-labelledby="actions-title"
          >
            <h2
              id="actions-title"
              className="text-xl leading-tight text-foreground sm:text-2xl"
            >
              Script &amp; publishing
            </h2>
            <div className="mt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="builder-script"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-foreground"
                >
                  <Code2 className="size-4" aria-hidden />
                  {mode === "script"
                    ? "Samy script to copy"
                    : "Generated Samy script"}
                </label>
                <Button
                  type="button"
                  onClick={copy}
                  disabled={!hasScript}
                  variant="outline"
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-secondary disabled:opacity-50"
                >
                  <Clipboard className="size-4" aria-hidden /> Copy script
                </Button>
              </div>
              <Textarea
                id="builder-script"
                className={`${inputClass} resize-y font-mono text-xs leading-relaxed`}
                rows={5}
                readOnly
                value={script}
                placeholder="Your script will appear here."
              />
              {validationError ? (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-danger">
                  <p role="alert">{validationError}</p>
                  {compilation?.error && !compilation.invalid && (
                    <Button
                      type="button"
                      variant="outline"
                      className="font-semibold underline underline-offset-2"
                      onClick={() =>
                        setValidationAttempt((attempt) => attempt + 1)
                      }
                    >
                      Check again
                    </Button>
                  )}
                </div>
              ) : (
                <p
                  role="status"
                  className={`mt-2 flex items-center gap-1 text-xs font-semibold ${validated ? "text-success" : "text-muted-foreground"}`}
                >
                  {validated && <Check className="size-3.5" aria-hidden />}
                  {validated
                    ? "Script validated"
                    : checking
                      ? "Checking script…"
                      : "Add message content to validate the script."}
                </p>
              )}
            </div>
            <div className="mt-5 border-t border-border pt-5">
              <h3 className="flex items-center gap-2 text-lg text-foreground">
                <Send className="size-5 text-muted-foreground" aria-hidden />{" "}
                Publish to Discord
              </h3>
              {guilds.length ? (
                <>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Choose a server and text channel. Samy checks your
                    permissions again before sending.
                  </p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    <Field id="builder-guild" label="Server">
                      <Select
                        value={guildId}
                        onValueChange={(value) => {
                          setGuildId(value);
                          setPublishClock(Date.now());
                          setChannels([]);
                          setChannelId("");
                          setLoadingChannels(true);
                        }}
                      >
                        <SelectTrigger id="builder-guild" className="w-full">
                          <SelectValue placeholder="Choose a server" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {guilds.map(({ id, name }) => (
                              <SelectItem key={id} value={id}>
                                {name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field id="builder-channel" label="Channel">
                      <Select
                        value={channelId}
                        onValueChange={setChannelId}
                        disabled={loadingChannels || !channels.length}
                      >
                        <SelectTrigger id="builder-channel" className="w-full">
                          <SelectValue
                            placeholder={
                              loadingChannels
                                ? "Loading channels…"
                                : "No available channels"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {channels.map(({ id, name }) => (
                              <SelectItem key={id} value={id}>
                                #{name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  <Button
                    type="button"
                    disabled={
                      publishing ||
                      publishOnCooldown ||
                      !validated ||
                      !channelId
                    }
                    onClick={publish}
                    className="mt-4 w-full"
                  >
                    {publishing ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                      <Send className="size-4" />
                    )}{" "}
                    {publishOnCooldown
                      ? `Publish available in ${publishWait}s`
                      : "Publish message"}
                  </Button>
                  <p role="status" className="sr-only">
                    {publishOnCooldown
                      ? "Publishing is temporarily paused for this server."
                      : ""}
                  </p>
                </>
              ) : (
                <div className="mt-4 rounded-xl border border-border bg-card p-4">
                  <p className="text-sm leading-relaxed text-foreground">
                    Sign in to send this message to a channel you manage.
                  </p>
                  <Button asChild size="sm" className="mt-3">
                    <a href="/api/auth/login">
                      Sign in with Discord{" "}
                      <ArrowUpRight data-icon="inline-end" />
                    </a>
                  </Button>
                </div>
              )}
            </div>
            {feedback && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-md border border-danger/25 bg-danger/8 p-3 text-sm text-danger"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {feedback.text}
              </div>
            )}
          </Card>
        </div>
      </div>
      <div className="fixed inset-x-5 bottom-4 z-40 mx-auto grid max-w-[425px] grid-cols-2 gap-1 rounded-[15px] border border-border bg-popover p-1.5 shadow-[var(--panel-shadow)] lg:hidden">
        <Button
          type="button"
          variant={mobileView === "edit" ? "default" : "ghost"}
          aria-pressed={mobileView === "edit"}
          onClick={() => selectMobileView("edit")}
          className={`rounded-md px-4 py-2.5 text-sm font-semibold transition ${mobileView === "edit" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
        >
          Edit message
        </Button>
        <Button
          type="button"
          variant={mobileView === "preview" ? "default" : "ghost"}
          aria-pressed={mobileView === "preview"}
          onClick={() => selectMobileView("preview")}
          className={`rounded-md px-4 py-2.5 text-sm font-semibold transition ${mobileView === "preview" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
        >
          Preview &amp; share
        </Button>
      </div>
    </div>
  );
}
