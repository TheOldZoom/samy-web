"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import {
  events,
  resourceName,
  sectionHref,
  sections,
  type EditorSection,
  type GuildData,
} from "@/lib/dashboard";
import { waitForModerationJob } from "@/lib/moderation-jobs";
import { GuildIdentity } from "./dashboard-guild-frame";
import { DashboardLink } from "./dashboard-link";
import {
  GeneralSettings,
  LockdownSettings,
  ModerationSettings,
  type Commit,
  type CommitBatch,
} from "./dashboard-settings";
import { DashboardMessages } from "./dashboard-messages";
import { DashboardShowcase } from "./dashboard-showcase";
import { DashboardVerification } from "./dashboard-verification";
import {
  DashboardLogs,
  DashboardInvites,
  DashboardAnalytics,
} from "./dashboard-logs-analytics";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { toast } from "sonner";

function Overview({ data }: { data: GuildData }) {
  const { config, channels, roles } = data;
  const messages = events.flatMap((event) => config[event]);
  const messageIssues = messages.flatMap(({ channelId, message }) => {
    const channel = channels.find(({ id }) => id === channelId);
    if (!channel) return [resourceName(channels, channelId, "channel")];
    if (channel.canSend === false)
      return [`Samy can’t view or send in #${channel.name}`];
    if (channel.canEmbed === false && /\{embed\}/i.test(message))
      return [`Samy needs Embed Links in #${channel.name}`];
    return [];
  });
  const moderation = config.moderation;
  const modRefs = [
    [moderation.imageMuteRoleId, roles, "role"],
    [moderation.reactionMuteRoleId, roles, "role"],
    [moderation.jailRoleId, roles, "role"],
    [moderation.jailChannelId, channels, "channel"],
  ] as const;
  const modIssues = modRefs.flatMap(([id, entries, kind]) => {
    if (!id) return [];
    const entry = entries.find((item) => item.id === id);
    if (!entry) return [resourceName(entries, id, kind)];
    if ("editable" in entry && entry.editable === false)
      return [`Samy can’t manage ${entry.name}`];
    return [];
  });
  const lockdownIssues = (
    [
      [config.lockdownChannels, data.lockdownChannels ?? channels, "channel"],
      [config.lockdownCategories ?? [], data.categories ?? [], "category"],
      [config.lockdownRoles, roles, "role"],
    ] as const
  ).flatMap(([ids, entries, kind]) =>
    ids
      .filter((id) => !entries.some((entry) => entry.id === id))
      .map((id) => resourceName(entries, id, kind)),
  );
  const lockdownBlockers =
    data.lockdownChannels
      ?.filter(
        (channel) =>
          channel.canManage === false &&
          config.lockdownChannels.includes(channel.id),
      )
      .map(({ name }) => `Samy needs Manage Roles in #${name}`) ?? [];
  const lockdownMissingChannels =
    !config.lockdownChannels.length &&
    !config.lockdownCategories?.length &&
    config.lockdownRoles.length > 0;
  const access = data.isAdmin ? null : "Administrator required";
  const configuredModeration = modRefs.filter(([id]) => id).length;
  const lockdownCount =
    config.lockdownChannels.length +
    (config.lockdownCategories?.length ?? 0) +
    config.lockdownRoles.length;

  return (
    <>
      <Card className="flex-row flex-wrap items-center justify-between gap-3 border-border px-4 py-4 shadow-[var(--panel-shadow)]">
        <GuildIdentity guild={data.guild} />
        <Badge variant="outline" className="text-muted-foreground">
          <LockKeyhole size={15} aria-hidden />{" "}
          {data.isAdmin ? "Administrator" : "Manage Server"}
        </Badge>
      </Card>
      <dl className="my-4 grid grid-cols-3 gap-2 sm:gap-3">
        {[
          ["Members", data.guild.memberCount],
          ["Welcome & leave messages", messages.length],
          ["Lockdown targets", lockdownCount],
        ].map(([label, value]) => (
          <div
            key={label}
            className="panel flex flex-col gap-1 px-3 py-3 sm:px-4"
          >
            <dt className="order-last text-xs text-muted-foreground sm:text-sm">
              {label}
            </dt>
            <dd className="text-xl font-semibold tabular-nums sm:text-2xl">
              {value.toLocaleString("en")}
            </dd>
          </div>
        ))}
      </dl>
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_13rem]">
        <section aria-labelledby="setup-heading">
          <h2 id="setup-heading" className="mb-3 text-[19px] font-semibold">
            Setup checklist
          </h2>
          <ul className="panel divide-y divide-border">
            <SetupRow
              data={data}
              section="general"
              title="Mention link previews"
              status={config.mentionLinksEnabled ? "On" : "Off"}
            />
            <SetupRow
              data={data}
              section="showcase"
              title="Public server showcase"
              status={config.publicShowcaseEnabled ? "On" : "Off"}
            />
            <SetupRow
              data={data}
              section="welcome-leave"
              title="Welcome & Leave"
              status={
                messageIssues.length
                  ? "Needs attention"
                  : messages.length
                    ? "Configured"
                    : "Not set up"
              }
              detail={
                [...new Set(messageIssues)].join(" · ") ||
                `${config.welcome.length} welcome, ${config.leave.length} leave`
              }
            />
            <SetupRow
              data={data}
              section="moderation"
              title="Moderation"
              status={
                modIssues.length || data.moderationBlocker
                  ? "Needs attention"
                  : configuredModeration === 4
                    ? "Configured"
                    : configuredModeration
                      ? "Partially configured"
                      : "Not set up"
              }
              detail={[data.moderationBlocker, ...new Set(modIssues), access]
                .filter(Boolean)
                .join(" · ")}
            />
            <SetupRow
              data={data}
              section="lockdown"
              title="Lockdown"
              status={
                lockdownIssues.length ||
                lockdownBlockers.length ||
                lockdownMissingChannels
                  ? "Needs attention"
                  : lockdownCount
                    ? "Configured"
                    : "Not set up"
              }
              detail={
                [
                  ...lockdownIssues,
                  ...lockdownBlockers,
                  lockdownMissingChannels ? "Add a channel or category" : null,
                  access,
                ]
                  .filter(Boolean)
                  .join(" · ") || `${lockdownCount} targets`
              }
            />
          </ul>
        </section>
        <section
          className="panel px-3.5 py-4 sm:px-5 grid justify-items-start gap-3"
          aria-labelledby="quick-heading"
        >
          <h2 id="quick-heading">Quick actions</h2>
          <Button asChild size="sm" variant="outline">
            <DashboardLink href={sectionHref(data.guild.id, "welcome-leave")}>
              Edit welcome messages
            </DashboardLink>
          </Button>
          <Button asChild size="sm" variant="outline">
            <DashboardLink href={`/builder?guild=${data.guild.id}`}>
              Open Message Builder
            </DashboardLink>
          </Button>
          <DashboardLink
            className="site-link text-sm"
            href={sectionHref(data.guild.id, "cases")}
          >
            Review moderation records
          </DashboardLink>
        </section>
      </div>
    </>
  );
}

function SetupRow({
  data,
  section,
  title,
  status,
  detail,
}: {
  data: GuildData;
  section: EditorSection;
  title: string;
  status: string;
  detail?: string;
}) {
  const Icon = sections[section].icon;
  return (
    <li className="flex min-w-0 items-center justify-between gap-2.5 px-3 py-3 sm:gap-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-2.5 [&_p]:text-[13px] [&_p]:text-muted-foreground [&_p]:wrap-anywhere">
        <span className="hidden size-8 shrink-0 place-items-center rounded-lg border border-border bg-secondary text-white/75 min-[440px]:grid">
          <Icon size={18} aria-hidden />
        </span>
        <div>
          <strong>{title}</strong>
          {detail && <p>{detail}</p>}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
        <Badge
          variant="outline"
          className={
            status === "Needs attention"
              ? "text-warning"
              : ["Configured", "On"].includes(status)
                ? "text-success"
                : "text-muted-foreground"
          }
        >
          {status}
        </Badge>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button asChild variant="ghost" size="icon-sm">
              <DashboardLink
                aria-label={`Open ${title} settings`}
                href={sectionHref(data.guild.id, section)}
              >
                <ArrowRight />
              </DashboardLink>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Open settings</TooltipContent>
        </Tooltip>
      </div>
    </li>
  );
}

export function DashboardEditor({
  initial,
  section,
  topicSuggestions,
}: {
  initial: GuildData;
  section: EditorSection;
  topicSuggestions: string[];
}) {
  const [committed, setCommitted] = useState<GuildData | null>(null);
  const data = committed ?? initial;
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const commitBatch: CommitBatch = async (payloads) => {
    if (pending.current || !payloads.length) return 0;
    pending.current = true;
    setBusy(true);
    let latest: GuildData | null = null;
    let saved = 0;
    let queuedJob = false;
    let completionMessage: string | null = null;
    try {
      for (const payload of payloads) {
        const response = await fetch(
          `/api/dashboard/guilds/${data.guild.id}/settings`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        const result = (await response.json()) as {
          data?: GuildData | { jobId?: unknown; label?: unknown };
          error?: { message?: string };
        };
        if (response.status === 202) {
          const job =
            result.data &&
            typeof result.data === "object" &&
            "jobId" in result.data
              ? result.data
              : null;
          if (typeof job?.jobId !== "string")
            throw new Error(
              result.error?.message ?? "Could not start moderation setup.",
            );
          queuedJob = true;
          toast.loading(
            typeof job.label === "string"
              ? `${job.label} is queued.`
              : "Moderation setup is queued.",
            { id: "moderation-job" },
          );
          const finishedJob = await waitForModerationJob(
            data.guild.id,
            job.jobId,
            (message) => {
              toast.loading(message, { id: "moderation-job" });
            },
          );
          completionMessage = finishedJob.message;
          const refreshed = await fetch(
            `/api/dashboard/guilds/${data.guild.id}`,
            { cache: "no-store" },
          );
          const refreshedResult = (await refreshed.json()) as {
            data?: GuildData;
            error?: { message?: string };
          };
          if (!refreshed.ok || !refreshedResult.data)
            throw new Error(
              refreshedResult.error?.message ??
                "Could not refresh the server settings.",
            );
          latest = refreshedResult.data;
          saved += 1;
          continue;
        }
        if (!response.ok || !result.data || !("guild" in result.data))
          throw new Error(result.error?.message || "Could not save changes.");
        latest = result.data;
        saved += 1;
      }
      if (queuedJob)
        toast.success("Moderation changes complete", {
          id: "moderation-job",
          description: completionMessage ?? undefined,
        });
      else toast.success("Changes saved");
    } catch (error) {
      const message = error instanceof Error ? error.message : undefined;
      if (queuedJob)
        toast.error(message ?? "Moderation setup failed", {
          id: "moderation-job",
        });
      else
        toast.error(
          saved ? "Some changes could not be saved" : "Could not save changes",
          { description: message },
        );
    } finally {
      if (latest) setCommitted(latest);
      setBusy(false);
      pending.current = false;
    }
    return saved;
  };
  const commit: Commit = async (payload) =>
    (await commitBatch([payload])) === 1;
  const refreshGuildData = async () => {
    const response = await fetch(`/api/dashboard/guilds/${data.guild.id}`, {
      cache: "no-store",
    });
    const result = (await response.json()) as {
      data?: GuildData;
      error?: { message?: string };
    };
    if (!response.ok || !result.data)
      throw new Error(
        result.error?.message ?? "Could not refresh the server settings.",
      );
    setCommitted(result.data);
  };
  const content: Record<EditorSection, ReactNode> = {
    overview: (
      <>
        <Overview data={data} />
        <DashboardAnalytics guildId={data.guild.id} />
      </>
    ),
    logs: (
      <DashboardLogs
        guildId={data.guild.id}
        channels={data.channels}
        roles={data.roles}
      />
    ),
    invites: <DashboardInvites guildId={data.guild.id} />,
    general: <GeneralSettings data={data} busy={busy} commit={commit} />,
    showcase: (
      <DashboardShowcase
        data={data}
        busy={busy}
        commit={commit}
        topicSuggestions={topicSuggestions}
      />
    ),
    "welcome-leave": (
      <DashboardMessages data={data} busy={busy} commit={commit} />
    ),
    moderation: (
      <ModerationSettings data={data} busy={busy} commitBatch={commitBatch} />
    ),
    verification: (
      <DashboardVerification data={data} busy={busy} commit={commit} />
    ),
    lockdown: (
      <LockdownSettings
        data={data}
        busy={busy}
        commit={commit}
        refreshGuildData={refreshGuildData}
      />
    ),
  };

  return (
    <main
      id="workspace-content"
      className="min-w-0 pb-16 outline-none"
      tabIndex={-1}
    >
      <header className="mb-6 grid gap-2 px-0.5">
        <h1 className="text-4xl font-bold tracking-[-.05em]">
          {sections[section].label}
        </h1>
        <p className="text-[15px] text-muted-foreground">
          {sections[section].detail}
        </p>
      </header>
      {content[section]}
    </main>
  );
}
