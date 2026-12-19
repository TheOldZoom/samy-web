"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import type { GuildData, Resource } from "@/lib/dashboard";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "../ui/field";
import { Switch } from "../ui/switch";
import { SearchableSelect } from "../ui/searchable-select";
import { Skeleton } from "../ui/skeleton";
import { DashboardPanel } from "./panel";
import { DashboardSettingsForm } from "./settings-form";
import type { Commit } from "./settings";

type VerificationConfig = GuildData["config"]["verification"];
const thresholdLimits = {
  accountAgeDays: { min: 1, max: 3650 },
  joinBurstCount: { min: 2, max: 100 },
  joinBurstWindowMinutes: { min: 1, max: 60 },
} as const;
type Flag = {
  id: string;
  userId: string;
  accountAgeDays: number | null;
  accountAgeLimitDays: number | null;
  joinBurstCount: number | null;
  joinBurstLimit: number | null;
  joinBurstWindowMinutes: number | null;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
};

function Selection({
  label,
  description,
  entries,
  value,
  empty,
  disabled,
  kind,
  onChange,
}: {
  label: string;
  description: string;
  entries: Resource[];
  value: string;
  empty: string;
  disabled: boolean;
  kind: "role" | "channel";
  onChange: (value: string) => void;
}) {
  const id = useId();

  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <SearchableSelect
        id={id}
        label={label}
        options={[
          { id: "", label: empty },
          ...entries.map((entry) => ({
            id: entry.id,
            label: `${kind === "channel" ? "#" : ""}${entry.name}`,
          })),
        ]}
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={empty}
      />
      <FieldDescription>{description}</FieldDescription>
    </Field>
  );
}

function RiskToggle({
  label,
  detail,
  checked,
  disabled,
  onCheckedChange,
}: {
  label: string;
  detail: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span>
        <strong>{label}</strong>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          {detail}
        </span>
      </span>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        aria-label={label}
      />
    </label>
  );
}

function Threshold({
  label,
  value,
  min,
  max,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <Input
        inputMode="numeric"
        aria-invalid={value < min || value > max}
        className="h-10 bg-background"
        value={value || ""}
        disabled={disabled}
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (/^\d*$/.test(next)) onChange(Number(next));
        }}
      />
      {(value < min || value > max) && (
        <span className="text-xs text-danger">
          Enter a value from {min} to {max}.
        </span>
      )}
    </label>
  );
}

export function DashboardVerification({
  data,
  busy,
  commit,
}: {
  data: GuildData;
  busy: boolean;
  commit: Commit;
}) {
  const config = data.config.verification;
  const [draft, setDraft] = useState<Partial<VerificationConfig>>({});
  const [flags, setFlags] = useState<Flag[]>([]);
  const [loadingFlags, setLoadingFlags] = useState(true);
  const [flagsError, setFlagsError] = useState("");
  const [sendingPanel, setSendingPanel] = useState(false);
  const changes = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(draft).filter(
          ([key, value]) => value !== config[key as keyof VerificationConfig],
        ),
      ),
    [config, draft],
  );
  const dirty = Object.keys(changes).length > 0;
  const valid = (
    Object.keys(thresholdLimits) as Array<keyof typeof thresholdLimits>
  ).every((key) => {
    const value = draft[key];
    const { min, max } = thresholdLimits[key];
    return (
      value === undefined ||
      (Number.isInteger(value) && value >= min && value <= max)
    );
  });
  const disabled = busy || !data.isAdmin;

  useEffect(() => {
    let active = true;
    fetch(`/api/dashboard/guilds/${data.guild.id}/verification-flags`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.data))
          throw new Error(
            result.error?.message ?? "Could not load review flags",
          );
        if (active) setFlags(result.data);
      })
      .catch((error: unknown) => {
        if (active)
          setFlagsError(
            error instanceof Error
              ? error.message
              : "Could not load review flags",
          );
      })
      .finally(() => {
        if (active) setLoadingFlags(false);
      });
    return () => {
      active = false;
    };
  }, [data.guild.id]);

  const change = <K extends keyof VerificationConfig>(
    key: K,
    value: VerificationConfig[K],
  ) => setDraft((current) => ({ ...current, [key]: value }));

  async function sendPanel() {
    setSendingPanel(true);
    try {
      const response = await fetch(
        `/api/dashboard/guilds/${data.guild.id}/verification-panel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        },
      );
      const result = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not send the verification message",
        );
      const channel = data.channels.find(
        ({ id }) => id === config.panelChannelId,
      );
      toast.success("Verification message sent", {
        description: channel ? `Posted in #${channel.name}.` : undefined,
      });
    } catch (error) {
      toast.error("Could not send the verification message", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setSendingPanel(false);
    }
  }

  async function review(flagId: string) {
    try {
      const response = await fetch(
        `/api/dashboard/guilds/${data.guild.id}/verification-flags`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ flagId }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error?.message ?? "Review failed");
      setFlags((current) =>
        current.map((flag) =>
          flag.id === flagId
            ? { ...flag, reviewedAt: new Date().toISOString() }
            : flag,
        ),
      );
      toast.success("Flag marked reviewed");
    } catch (error) {
      toast.error("Could not update review", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  }

  return (
    <div className="grid min-w-0 gap-6">
      {!data.isAdmin && (
        <p className="text-sm text-warning">
          Administrator permission is required to change verification settings.
        </p>
      )}
      <DashboardSettingsForm
        className="grid min-w-0 gap-4"
        dirty={dirty}
        busy={busy}
        valid={valid}
        onDiscard={() => setDraft({})}
        onSave={async () => {
          if (await commit({ section: "verification", changes })) setDraft({});
        }}
      >
        <DashboardPanel title="Verification settings">
          <RiskToggle
            label="Allow members to verify on the website"
            detail="Members can use /verify in Discord or click the button in a verification message you post below."
            checked={draft.enabled ?? config.enabled}
            disabled={disabled}
            onCheckedChange={(value) => change("enabled", value)}
          />
          <FieldGroup className="gap-4">
            <Selection
              label="Role to give after verification"
              description="Samy assigns this role after a member verifies their Discord account."
              entries={data.roles.filter((role) => role.editable !== false)}
              value={draft.roleId ?? config.roleId ?? ""}
              empty="Choose a role"
              kind="role"
              disabled={disabled}
              onChange={(value) => change("roleId", value || null)}
            />
            <Selection
              label="Channel for the Verify message (optional)"
              description="Choose where the standalone message with the Verify button should be posted."
              entries={data.channels.filter(
                (channel) => channel.canSend !== false,
              )}
              value={draft.panelChannelId ?? config.panelChannelId ?? ""}
              empty="Choose a channel"
              kind="channel"
              disabled={disabled}
              onChange={(value) => change("panelChannelId", value || null)}
            />
            <div className="grid gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={
                  disabled ||
                  sendingPanel ||
                  !config.enabled ||
                  !config.panelChannelId ||
                  dirty
                }
                onClick={sendPanel}
              >
                <Send data-icon="inline-start" />
                {sendingPanel
                  ? "Sending verification message…"
                  : "Send verification message"}
              </Button>
              {(!config.panelChannelId || !config.enabled || dirty) && (
                <p className="text-sm text-muted-foreground">
                  {!config.panelChannelId
                    ? "Choose and save a channel first."
                    : !config.enabled
                      ? "Enable verification and save your settings first."
                      : "Save your verification settings before sending the message."}
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                This sends a standalone message. It is not added to welcome
                messages or sent when someone joins.
              </p>
            </div>
            <Selection
              label="Channel for moderator alerts (optional)"
              description="Samy sends risk flags here so moderators can review them. A flag does not block verification."
              entries={data.channels.filter(
                (channel) => channel.canSend !== false,
              )}
              value={draft.logChannelId ?? config.logChannelId ?? ""}
              empty="Choose a channel"
              kind="channel"
              disabled={disabled}
              onChange={(value) => change("logChannelId", value || null)}
            />
          </FieldGroup>
          <p className="text-sm text-muted-foreground">
            Cloudflare&apos;s Turnstile check and confirmation of the
            member&apos;s Discord account are always required. Risk checks only
            notify moderators; flagged members can still verify and receive the
            role. Review flags are also available in this dashboard.
          </p>
        </DashboardPanel>
        <DashboardPanel title="Risk checks">
          <RiskToggle
            label="Flag new Discord accounts"
            detail="Flag accounts younger than the minimum age you set below."
            checked={draft.accountAgeEnabled ?? config.accountAgeEnabled}
            disabled={disabled}
            onCheckedChange={(value) => change("accountAgeEnabled", value)}
          />
          <Threshold
            label="Minimum account age (days)"
            value={draft.accountAgeDays ?? config.accountAgeDays}
            {...thresholdLimits.accountAgeDays}
            disabled={
              disabled || !(draft.accountAgeEnabled ?? config.accountAgeEnabled)
            }
            onChange={(value) => change("accountAgeDays", value)}
          />
          <RiskToggle
            label="Flag sudden increases in new members"
            detail="Flag verification when recent non-bot joins reach the threshold below."
            checked={draft.joinBurstEnabled ?? config.joinBurstEnabled}
            disabled={disabled}
            onCheckedChange={(value) => change("joinBurstEnabled", value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Threshold
              label="Joins needed to trigger a flag"
              value={draft.joinBurstCount ?? config.joinBurstCount}
              {...thresholdLimits.joinBurstCount}
              disabled={
                disabled || !(draft.joinBurstEnabled ?? config.joinBurstEnabled)
              }
              onChange={(value) => change("joinBurstCount", value)}
            />
            <Threshold
              label="Time window (minutes)"
              value={
                draft.joinBurstWindowMinutes ?? config.joinBurstWindowMinutes
              }
              {...thresholdLimits.joinBurstWindowMinutes}
              disabled={
                disabled || !(draft.joinBurstEnabled ?? config.joinBurstEnabled)
              }
              onChange={(value) => change("joinBurstWindowMinutes", value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Join counts only include non-bot members who joined after Samy
            started tracking membership in this server.
          </p>
        </DashboardPanel>
      </DashboardSettingsForm>
      <DashboardPanel
        title="Verification review queue"
        description="Review flagged members here. Reviewed flags are removed after 30 days."
      >
        {flagsError ? (
          <p role="alert" className="text-sm text-destructive">
            {flagsError}
          </p>
        ) : loadingFlags ? (
          <div aria-busy="true" className="grid gap-3">
            {[0, 1, 2].map((flag) => (
              <div
                key={flag}
                className="panel flex flex-wrap items-center justify-between gap-3 px-3.5 py-4 sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Skeleton className="size-8 shrink-0 rounded-full" />
                  <div className="grid gap-2">
                    <Skeleton className="h-4 w-40 max-w-full" />
                    <Skeleton className="h-3 w-56 max-w-full" />
                  </div>
                </div>
                <Skeleton className="h-9 w-24" />
              </div>
            ))}
          </div>
        ) : flags.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No members are currently flagged for review.
          </p>
        ) : (
          <div className="grid gap-3">
            {flags.map((flag) => (
              <article
                key={flag.id}
                className="panel grid gap-3 px-3.5 py-4 sm:flex sm:items-start sm:justify-between sm:px-5"
              >
                <div className="grid gap-1 text-sm">
                  <strong>
                    <a
                      className="underline underline-offset-4"
                      href={`https://discord.com/users/${flag.userId}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open Discord profile ({flag.userId})
                    </a>
                  </strong>
                  {flag.accountAgeDays !== null && (
                    <span>
                      Account is {flag.accountAgeDays} days old
                      {flag.accountAgeLimitDays !== null
                        ? `; flag threshold is under ${flag.accountAgeLimitDays} days`
                        : ""}
                    </span>
                  )}
                  {flag.joinBurstCount !== null && (
                    <span>
                      {flag.joinBurstCount} non-bot members joined in{" "}
                      {flag.joinBurstWindowMinutes} minutes
                      {flag.joinBurstLimit !== null
                        ? `; flag threshold is ${flag.joinBurstLimit}`
                        : ""}
                    </span>
                  )}
                  <span className="text-muted-foreground">
                    Flagged {new Date(flag.createdAt).toLocaleString()}
                    {flag.reviewedAt
                      ? ` · Reviewed ${new Date(flag.reviewedAt).toLocaleString()}`
                      : ""}
                  </span>
                </div>
                {!flag.reviewedAt && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void review(flag.id)}
                  >
                    Mark as reviewed
                  </Button>
                )}
              </article>
            ))}
          </div>
        )}
      </DashboardPanel>
    </div>
  );
}
