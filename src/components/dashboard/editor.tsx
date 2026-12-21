"use client";

import { useRef, useState, type ReactNode } from "react";
import { sections, type EditorSection, type GuildData } from "@/lib/dashboard";
import { waitForModerationJob } from "@/lib/moderation-jobs";
import {
  GeneralSettings,
  LockdownSettings,
  ModerationSettings,
  type Commit,
  type CommitBatch,
} from "./settings";
import { DashboardWelcomeSettings } from "./welcome-settings";
import type { DashboardFeatures } from "@/lib/dashboard-features";
import { DashboardBirthdays } from "./birthdays";
import { DashboardConfessions } from "./confessions";
import { DashboardReports } from "./reports";
import { ModeratorRoles } from "./moderator-roles";
import { DashboardInvokeMessages } from "./invoke-messages";
import { DashboardPageHeader } from "./panel";
import { DashboardShowcase } from "./showcase";
import { DashboardVerification } from "./verification";
import { DashboardLogs, DashboardInvites } from "./logs-analytics";
import { toast } from "sonner";

export function DashboardEditor({
  initial,
  initialFeatures,
  section,
  topicSuggestions,
}: {
  initial: GuildData;
  initialFeatures: DashboardFeatures | null;
  section: Exclude<EditorSection, "overview">;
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
  const content: Record<Exclude<EditorSection, "overview">, ReactNode> = {
    logs: (
      <DashboardLogs
        guildId={data.guild.id}
        channels={data.channels}
        roles={data.roles}
      />
    ),
    invites: <DashboardInvites guildId={data.guild.id} />,
    general: <GeneralSettings data={data} busy={busy} />,
    showcase: (
      <DashboardShowcase
        data={data}
        busy={busy}
        commit={commit}
        topicSuggestions={topicSuggestions}
      />
    ),
    "welcome-leave": (
      <DashboardWelcomeSettings
        data={data}
        initial={initialFeatures}
        busy={busy}
        commit={commit}
      />
    ),
    birthdays: <DashboardBirthdays data={data} busy={busy} commit={commit} />,
    confessions: <DashboardConfessions data={data} busy={busy} commit={commit} />,
    reports: <DashboardReports data={data} busy={busy} commit={commit} />,
    invoke: <DashboardInvokeMessages data={data} busy={busy} commit={commit} />,
    moderation: (
      <div className="grid min-w-0 gap-4">
        <ModeratorRoles data={data} busy={busy} commit={commit} />
        <ModerationSettings data={data} busy={busy} commitBatch={commitBatch} />
      </div>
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
      <DashboardPageHeader
        title={sections[section].label}
        description={sections[section].detail}
      />
      {content[section]}
    </main>
  );
}
