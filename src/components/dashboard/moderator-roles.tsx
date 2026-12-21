"use client";

import { useState } from "react";
import { RefreshCw, X } from "lucide-react";
import { waitForModerationJob } from "@/lib/moderation-jobs";
import { type GuildData } from "@/lib/dashboard";
import { Button } from "../ui/button";
import { Field, FieldTitle } from "../ui/field";
import {
  useDashboardNavigationGuard,
  useUnsavedChanges,
} from "./navigation-guard";
import { DashboardPanel } from "./panel";
import { ResourceSelect, type Commit } from "./settings";

type CommandSyncResult = {
  command: string;
  status: "updated" | "unchanged" | "skipped" | "error";
  detail: string;
};

const labels = {
  updated: "Updated",
  unchanged: "Already current",
  skipped: "Skipped",
  error: "Failed",
};

export function ModeratorRoles({
  data,
  busy,
  commit,
}: {
  data: GuildData;
  busy: boolean;
  commit: Commit;
}) {
  const guildId = data.guild.id;
  const saved = data.config.moderation.moderatorRoleIds ?? [];
  const [draft, setDraft] = useState<string[]>();
  const [sync, setSync] = useState<
    "pending" | { message: string; signIn?: boolean } | CommandSyncResult[]
  >();
  const [progress, setProgress] = useState("");
  const roleIds = draft ?? saved;
  const dirty =
    roleIds.length !== saved.length ||
    roleIds.some((id) => !saved.includes(id));
  const disabled = busy || !data.isAdmin || sync === "pending";
  const allowNavigation = useDashboardNavigationGuard();
  useUnsavedChanges(dirty);

  const roleName = (id: string) =>
    data.roles.find((role) => role.id === id)?.name ?? `Deleted role (${id})`;

  async function save() {
    if (
      await commit({
        section: "moderation",
        key: "moderatorRoleIds",
        moderatorRoleIds: roleIds,
      })
    )
      setDraft(undefined);
  }

  async function synchronize() {
    setSync("pending");
    setProgress("Queuing Discord command sync…");
    try {
      const response = await fetch(
        `/api/dashboard/guilds/${guildId}/command-sync`,
        { method: "POST" },
      );
      const result = (await response.json()) as {
        data?: { jobId: string };
        error?: { message: string };
      };
      if (response.status !== 202 || !result.data?.jobId) {
        setSync({
          message:
            result.error?.message ??
            "Discord command sync could not be queued.",
          signIn: response.status === 401,
        });
        return;
      }
      const job = await waitForModerationJob<{ results: CommandSyncResult[] }>(
        guildId,
        result.data.jobId,
        setProgress,
      );
      if (!job.result)
        throw new Error("Discord command sync returned no results.");
      setSync(job.result.results);
    } catch (error) {
      setSync({
        message:
          error instanceof Error
            ? error.message
            : "Discord command sync failed. Try again.",
      });
    }
  }

  function signIn() {
    const returnTo = encodeURIComponent(`/dashboard/${guildId}/moderation`);
    const proceed = () =>
      window.location.assign(`/api/auth/login?returnTo=${returnTo}`);
    if (allowNavigation(proceed)) proceed();
  }

  return (
    <DashboardPanel
      title="Moderator Roles"
      description="Members with these roles can use eligible Samy moderation commands and review confessions and reports in Discord."
    >
      {!data.isAdmin && (
        <p className="text-sm text-muted-foreground">
          An administrator can change these roles and sync Discord commands.
        </p>
      )}
      {data.isAdmin && (
        <Field className="gap-1.5">
          <FieldTitle>Server roles</FieldTitle>
          <ResourceSelect
            label="Add a Moderator Role"
            kind="role"
            entries={data.roles.filter(({ id }) => !roleIds.includes(id))}
            value=""
            onChange={(id) => {
              if (id) setDraft([...roleIds, id]);
            }}
            disabled={disabled}
            empty="Add a role"
          />
        </Field>
      )}
      {roleIds.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {roleIds.map((id) => (
            <li key={id} className="max-w-full">
              {data.isAdmin ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="max-w-full"
                  aria-label={`Remove ${roleName(id)}`}
                  disabled={disabled}
                  onClick={() =>
                    setDraft(roleIds.filter((roleId) => roleId !== id))
                  }
                >
                  <span className="truncate">{roleName(id)}</span>
                  <X data-icon="inline-end" />
                </Button>
              ) : (
                <span className="break-words text-sm">{roleName(id)}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No Moderator Roles configured.
        </p>
      )}
      {data.isAdmin && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={disabled || !dirty}
            onClick={() => void save()}
          >
            Save moderator roles
          </Button>
          {dirty && (
            <Button
              type="button"
              variant="ghost"
              disabled={disabled}
              onClick={() => setDraft(undefined)}
            >
              Discard role changes
            </Button>
          )}
        </div>
      )}
      <div className="grid justify-items-start gap-3 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">
          Save role changes, then sync to update which commands appear in
          Discord.
        </p>
        {data.isAdmin && (
          <Button
            type="button"
            variant="outline"
            disabled={disabled || dirty}
            onClick={() => void synchronize()}
          >
            <RefreshCw data-icon="inline-start" />
            {sync === "pending"
              ? "Syncing Discord commands…"
              : "Sync Discord commands"}
          </Button>
        )}
        {sync === "pending" && (
          <p role="status" className="text-sm">
            {progress}
          </p>
        )}
        {sync && sync !== "pending" && !Array.isArray(sync) && (
          <>
            <p role="alert" className="text-sm">
              {sync.message}
            </p>
            {sync.signIn && (
              <Button type="button" variant="outline" onClick={signIn}>
                Sign in with Discord
              </Button>
            )}
          </>
        )}
        {Array.isArray(sync) && (
          <div className="w-full min-w-0">
            <p role="status" className="mb-2 text-sm font-medium">
              {sync.filter(({ status }) => status === "updated").length} updated
              · {sync.filter(({ status }) => status === "skipped").length}{" "}
              skipped · {sync.filter(({ status }) => status === "error").length}{" "}
              failed
            </p>
            <ul
              aria-label="Discord command sync results"
              className="divide-y divide-border"
            >
              {sync.map(({ command, status, detail }) => (
                <li
                  key={command}
                  className="grid gap-1 py-2 text-sm sm:grid-cols-[9rem_8rem_minmax(0,1fr)]"
                >
                  <span className="font-medium">/{command}</span>
                  <span
                    className={
                      status === "error" || status === "skipped"
                        ? "text-warning"
                        : "text-muted-foreground"
                    }
                  >
                    {labels[status]}
                  </span>
                  <span className="break-words text-muted-foreground">
                    {detail.replace(/<@&(\d+)>/g, (_match, id: string) =>
                      roleName(id),
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </DashboardPanel>
  );
}
