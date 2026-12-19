"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CircleAlert,
  Clipboard,
  Code2,
  LoaderCircle,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  MessageBuilder,
  useMessageBuilder,
} from "@/components/builder/message-builder";
import { defaultDraft } from "@/lib/builder-script";
import type { GuildData } from "@/lib/dashboard";

type Guild = { id: string; name: string };
type Feedback = { text: string };

export function BuilderEditor({
  guilds,
  selected,
}: {
  guilds: Guild[];
  selected?: string;
}) {
  const builder = useMessageBuilder({ initialDraft: defaultDraft });
  const { script, mode, hasScript, validated } = builder;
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
  const channelName =
    channels.find((channel) => channel.id === channelId)?.name ||
    "your-channel";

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
        <Button asChild variant="ghost" size="sm" className="sm:ml-auto">
          <Link href="/docs/message-builder">
            <BookOpen data-icon="inline-start" /> Builder guide{" "}
            <ArrowUpRight data-icon="inline-end" />
          </Link>
        </Button>
      </div>
      <MessageBuilder
        builder={builder}
        channel={channelName}
        standalone
        previewActions={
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
                className="resize-y bg-background font-mono text-xs leading-relaxed"
                rows={5}
                readOnly
                value={script}
                placeholder="Your script will appear here."
              />
              {validated && (
                <p
                  role="status"
                  className="mt-2 flex items-center gap-1 text-xs font-semibold text-success"
                >
                  <Check className="size-3.5" aria-hidden /> Script validated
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
                    <Field>
                      <FieldLabel htmlFor="builder-guild">Server</FieldLabel>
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
                    <Field>
                      <FieldLabel htmlFor="builder-channel">Channel</FieldLabel>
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
        }
      />
    </div>
  );
}
