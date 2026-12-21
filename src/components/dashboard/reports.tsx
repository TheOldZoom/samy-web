"use client";

import { useId, useRef, useState } from "react";
import { Plus, Send, X } from "lucide-react";
import { toast } from "sonner";
import type { GuildData } from "@/lib/dashboard";
import { Button } from "../ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "../ui/field";
import { Switch } from "../ui/switch";
import { DashboardPanel } from "./panel";
import { ResourceSelect, type Commit } from "./settings";
import { DashboardSettingsForm } from "./settings-form";

type Settings = NonNullable<GuildData["config"]["reports"]>;
type Channel = GuildData["channels"][number];
const maxModeratorRoles = 20;

export function DashboardReports({
  data,
  busy,
  commit,
}: {
  data: GuildData;
  busy: boolean;
  commit: Commit;
}) {
  const config = data.config.reports ?? {
    reportsEnabled: false,
    reportChannelId: null,
  };
  const [draft, setDraft] = useState<Partial<Settings>>({});
  const [createdChannels, setCreatedChannels] = useState<Channel[]>([]);
  const [roleDraft, setRoleDraft] = useState<string[]>();
  const roleIds = (
    roleDraft ??
    data.config.moderation.moderatorRoleIds ??
    []
  ).filter(
    (id) => id !== data.guild.id && data.roles.some((role) => role.id === id),
  );
  const tooManyRoles = roleIds.length > maxModeratorRoles;
  const [activeAction, setActiveAction] = useState<"create" | "test" | null>(
    null,
  );
  const [actionError, setActionError] = useState<{
    action: "create" | "test";
    message: string;
  } | null>(null);
  const pending = useRef(false);
  const enabledId = useId();
  const { reportsEnabled, reportChannelId } = { ...config, ...draft };
  const changes: Partial<Settings> = {
    ...(reportsEnabled !== config.reportsEnabled && { reportsEnabled }),
    ...(reportChannelId !== config.reportChannelId && { reportChannelId }),
  };
  const dirty = Object.keys(changes).length > 0;
  const disabled = busy || !!activeAction || !data.isAdmin;
  const channels = data.channels
    .filter((channel) => channel.canSend !== false)
    .concat(
      createdChannels.filter(
        ({ id }) => !data.channels.some((channel) => channel.id === id),
      ),
    );
  const validChannel = channels.some(({ id }) => id === reportChannelId);
  const invalid =
    (reportsEnabled || !!changes.reportChannelId) && !validChannel;

  async function setup(action: "create" | "test") {
    if (disabled || pending.current || (action === "create" && tooManyRoles))
      return;
    pending.current = true;
    setActiveAction(action);
    setActionError(null);
    try {
      const response = await fetch(
        `/api/dashboard/guilds/${data.guild.id}/reports-setup`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            action === "create" ? { action, roleIds } : { action },
          ),
        },
      );
      const result = (await response.json()) as {
        data?: { channel?: Channel };
        error?: { message?: string };
      };
      if (!response.ok)
        throw new Error(result.error?.message || "Report setup failed.");
      if (action === "test") {
        toast.success("Test notice sent");
        return;
      }
      const channel = result.data?.channel;
      if (!channel) throw new Error("Samy couldn’t load the new channel.");
      setCreatedChannels((current) => [...current, channel]);
      setDraft((current) => ({ ...current, reportChannelId: channel.id }));
      toast.success("Reports channel created", {
        description: "Save changes to use it for reports.",
      });
    } catch (error) {
      setActionError({
        action,
        message:
          error instanceof Error ? error.message : "Report setup failed.",
      });
    } finally {
      pending.current = false;
      setActiveAction(null);
    }
  }

  return (
    <DashboardSettingsForm
      className="grid min-w-0 gap-4"
      dirty={dirty}
      busy={busy || !!activeAction}
      valid={!disabled && !invalid}
      onDiscard={() => setDraft({})}
      onSave={async () => {
        if (await commit({ section: "reports", changes })) setDraft({});
      }}
    >
      {!data.isAdmin && (
        <p className="text-sm text-warning">
          Administrator permission is required to change report settings.
        </p>
      )}
      <DashboardPanel title="Report settings">
        <FieldGroup className="gap-5">
          <Field orientation="horizontal" className="justify-between">
            <div className="grid gap-1">
              <FieldLabel htmlFor={enabledId}>
                Enable message reporting
              </FieldLabel>
              <FieldDescription>
                Members can use Report Message from a Discord message menu.
              </FieldDescription>
            </div>
            <Switch
              id={enabledId}
              checked={reportsEnabled}
              disabled={disabled}
              onCheckedChange={(reportsEnabled) =>
                setDraft((current) => ({ ...current, reportsEnabled }))
              }
            />
          </Field>
          <Field className="gap-1.5">
            <FieldTitle>Reports channel</FieldTitle>
            <ResourceSelect
              label="Reports channel"
              entries={channels}
              value={reportChannelId ?? ""}
              onChange={(id) =>
                setDraft((current) => ({
                  ...current,
                  reportChannelId: id || null,
                }))
              }
              kind="channel"
              disabled={disabled}
              empty="Choose a channel"
            />
            {invalid && (
              <FieldDescription className="text-warning">
                Choose a channel where Samy can post reports.
              </FieldDescription>
            )}
          </Field>
        </FieldGroup>
        <div className="grid justify-items-start gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void setup("test")}
            disabled={
              disabled ||
              !config.reportChannelId ||
              config.reportChannelId !== reportChannelId
            }
          >
            <Send data-icon="inline-start" />
            {activeAction === "test"
              ? "Sending test notice…"
              : "Send test notice"}
          </Button>
          {actionError?.action === "test" && (
            <p role="alert" className="text-sm text-warning">
              {actionError.message}
            </p>
          )}
        </div>
      </DashboardPanel>
      <DashboardPanel title="Create a private reports channel">
        <Field className="gap-1.5">
          <FieldTitle>Moderator roles</FieldTitle>
          <ResourceSelect
            label="Add moderator role"
            entries={data.roles.filter(({ id }) => !roleIds.includes(id))}
            value=""
            onChange={(id) => {
              if (id) setRoleDraft([...roleIds, id]);
            }}
            kind="role"
            disabled={disabled || roleIds.length >= maxModeratorRoles}
            empty="Add a moderator role"
          />
          {tooManyRoles && (
            <FieldDescription className="text-warning">
              Select up to {maxModeratorRoles} roles to create this channel.
            </FieldDescription>
          )}
          {roleIds.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {roleIds.map((id) => {
                const name =
                  data.roles.find((role) => role.id === id)?.name ?? id;
                return (
                  <Button
                    key={id}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    aria-label={`Remove ${name}`}
                    onClick={() =>
                      setRoleDraft(roleIds.filter((roleId) => roleId !== id))
                    }
                  >
                    {name} <X data-icon="inline-end" />
                  </Button>
                );
              })}
            </div>
          )}
        </Field>
        <div className="grid justify-items-start gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={disabled || tooManyRoles}
            onClick={() => void setup("create")}
          >
            <Plus data-icon="inline-start" />
            {activeAction === "create"
              ? "Creating channel…"
              : "Create private #reports channel"}
          </Button>
          {actionError?.action === "create" && (
            <p role="alert" className="text-sm text-warning">
              {actionError.message}
            </p>
          )}
        </div>
      </DashboardPanel>
    </DashboardSettingsForm>
  );
}
