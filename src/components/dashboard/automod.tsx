"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import type { GuildData } from "@/lib/dashboard";
import {
  discordDetectors,
  emptyExceptions,
  newRule,
  samyDetectors,
  severe,
  type AutoModData,
  type Definition,
  type DiscordRule,
  type Exceptions,
  type IncidentPage,
  type Rule,
  type Step,
  type TestResult,
} from "@/lib/dashboard-automod";
import { DashboardPageHeader, DashboardPanel } from "./panel";
import { DashboardSettingsForm } from "./settings-form";
import { DashboardConfirm } from "./confirm";
import { DashboardLink } from "./link";
import { useDashboardNavigationGuard } from "./navigation-guard";
import {
  ActionFields,
  ExceptionFields,
  Field,
  NumberField,
  RuleEditor,
  RuleTester,
  Toggle,
} from "./automod-editor";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";

const detectorNames = { ...samyDetectors, ...discordDetectors };
const nativeLabels: Record<number, string> = {
  1: "Keyword",
  3: "Spam",
  4: "Keyword preset",
  5: "Mention spam",
  6: "Member profile",
};
const nativeActionLabels: Record<number, string> = {
  1: "Block message",
  2: "Send Discord alert",
  3: "Timeout member",
  4: "Block member interaction",
};
const syncLabels: Record<string, string> = {
  pending: "Pending sync",
  synced: "Synced",
  "out-of-sync": "Out of sync",
  "permission-blocked": "Permission blocked",
};
const views = ["Rules", "Exceptions", "Escalation", "Incidents"] as const;
type View = (typeof views)[number];
type Draft = { id?: string; definition: Definition; exceptions: Exceptions };
type PendingAction = {
  summary: string;
  payload: Record<string, unknown>;
  confirmation: {
    title: string;
    detail: string;
    label: string;
    danger?: boolean;
  };
};

async function request<T>(
  url: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    ...(body
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const json = await response.json();
  if (!response.ok) {
    const message = json.error?.message ?? "AutoMod settings are unavailable.";
    const pattern = /detector\.patterns\.(\d+) Use a valid RE2 expression/.exec(
      message,
    );
    throw new Error(
      pattern
        ? `Check custom text pattern ${Number(pattern[1]) + 1}. Try the example pattern to see the format AutoMod accepts.`
        : message,
    );
  }
  return json.data;
}

export function DashboardAutoMod({
  initial,
  guild,
}: {
  initial: AutoModData;
  guild: GuildData;
}) {
  const [data, setData] = useState(initial);
  const [view, setView] = useState<View>("Rules");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [exceptions, setExceptions] = useState<Exceptions | null>(null);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [expiry, setExpiry] = useState<number | null>(null);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [ruleStates, setRuleStates] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);
  const navigate = useDashboardNavigationGuard();
  const url = `/api/dashboard/guilds/${guild.guild.id}/automod`;
  const saved = data.rules.find((rule) => rule.id === draft?.id);
  const ruleDirty =
    draft !== null &&
    (JSON.stringify(draft.definition) !==
      JSON.stringify(saved?.definition ?? newRule()) ||
      JSON.stringify(draft.exceptions) !==
        JSON.stringify(saved?.exceptions ?? emptyExceptions));
  const shownActivation = (rule: Rule) =>
    ruleStates[rule.id] ?? rule.definition.enabled;
  const activationChanges = data.rules.flatMap((rule) => {
    const enabled = shownActivation(rule);
    return enabled === rule.definition.enabled
      ? []
      : [{ id: rule.id, ruleRevision: rule.revision, enabled }];
  });
  const dirty =
    ruleDirty ||
    activationChanges.length > 0 ||
    pendingAction !== null ||
    exceptions !== null ||
    steps !== null ||
    expiry !== null ||
    (enabled !== null && enabled !== data.enabled);
  const displayedSteps = steps ?? data.steps;
  const displayedEnabled = enabled ?? data.enabled;
  const activationLocked =
    busy || pendingAction !== null || displayedEnabled !== data.enabled;

  const edit = (rule?: Rule) => {
    setDraft({
      id: rule?.id,
      definition: rule?.definition ?? newRule(),
      exceptions: rule?.exceptions ?? emptyExceptions,
    });
    setEditorVersion((version) => version + 1);
  };

  function discard() {
    if (draft) edit(saved);
    setExceptions(null);
    setSteps(null);
    setExpiry(null);
    setEnabled(null);
    setRuleStates({});
    setPendingAction(null);
    setError("");
  }

  function switchView(next: View) {
    if (next === view) return;
    const proceed = () => {
      discard();
      setDraft(null);
      setView(next);
    };
    if (navigate(proceed, "editor")) proceed();
  }

  async function submit<T>(
    method: "POST" | "PATCH" | "GET",
    payload?: Record<string, unknown>,
  ) {
    setBusy(true);
    setError("");
    try {
      return await request<T>(url, method, payload);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "AutoMod settings are unavailable.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function mutate(payload: Record<string, unknown>, notify = true) {
    const result = await submit<AutoModData>("PATCH", {
      ...payload,
      revision: data.revision,
    });
    if (result) {
      setData(result);
      if (notify)
        toast.success("AutoMod settings saved", { position: "top-center" });
    }
    return result;
  }

  async function savePendingAction() {
    if (pendingAction && (await mutate(pendingAction.payload)))
      setPendingAction(null);
  }

  async function saveSettings() {
    if (pendingAction) {
      setConfirmOpen(true);
    } else if (activationChanges.length) {
      if (await mutate({ operation: "toggle-many", rules: activationChanges }))
        setRuleStates({});
    } else if (view === "Rules" && draft && ruleDirty) {
      const next = await mutate({
        operation: "save",
        id: draft.id,
        ruleRevision: saved?.revision,
        rule: draft.definition,
        exceptions: draft.exceptions,
      });
      if (next) {
        const ids = new Set(data.rules.map((row) => row.id));
        const updated = next.rules.find((row) =>
          draft.id ? row.id === draft.id : !ids.has(row.id),
        );
        if (updated) edit(updated);
      }
    } else if (view === "Rules" && enabled !== null) {
      if (await mutate({ operation: "module", enabled })) setEnabled(null);
    } else if (view === "Exceptions" && exceptions) {
      if (await mutate({ operation: "exceptions", exceptions }))
        setExceptions(null);
    } else if (view === "Escalation") {
      if (
        await mutate({
          operation: "steps",
          expiryDays: expiry ?? data.expiryDays,
          steps: displayedSteps,
        })
      ) {
        setSteps(null);
        setExpiry(null);
      }
    }
  }

  function openEditor(rule?: Rule) {
    const proceed = () => {
      setError("");
      edit(rule);
    };
    if (navigate(proceed, "editor")) proceed();
  }

  function stageAllRules(enabled: boolean) {
    setRuleStates(
      Object.fromEntries(data.rules.map((rule) => [rule.id, enabled])),
    );
  }

  return (
    <main
      id="workspace-content"
      tabIndex={-1}
      className="min-w-0 pb-16 outline-none"
    >
      <DashboardPageHeader
        title="AutoMod"
        description="Choose what to flag in messages and what happens when a rule matches."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link
                href="/docs/automod"
                target="_blank"
                rel="noopener noreferrer"
                prefetch={false}
              >
                AutoMod guide{" "}
                <ExternalLink data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy || dirty}
              onClick={() => void mutate({ operation: "sync" }, false)}
            >
              Sync Discord rules
            </Button>
          </div>
        }
      />
      <nav
        aria-label="AutoMod settings"
        className="mb-4 flex flex-wrap gap-1 border-b pb-3"
      >
        {views.map((name) => (
          <Button
            key={name}
            type="button"
            size="sm"
            variant={name === view ? "default" : "outline"}
            aria-current={name === view ? "page" : undefined}
            disabled={busy}
            onClick={() => switchView(name)}
          >
            {name}
          </Button>
        ))}
      </nav>
      {error && (
        <div
          className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive p-3 text-sm"
          role="alert"
        >
          <p>{error}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              const reload = async () => {
                const latest = await submit<AutoModData>("GET");
                if (latest) {
                  discard();
                  setDraft(null);
                  setData(latest);
                }
              };
              if (navigate(() => void reload(), "editor")) void reload();
            }}
          >
            Reload settings
          </Button>
        </div>
      )}
      {view === "Incidents" ? (
        <Incidents url={url} data={data} guildId={guild.guild.id} />
      ) : (
        <DashboardSettingsForm
          dirty={dirty}
          busy={busy}
          valid={!draft || Boolean(draft.definition.name.trim())}
          onSave={saveSettings}
          onDiscard={discard}
          className="grid gap-4"
        >
          {pendingAction && (
            <p
              className="rounded-lg border bg-muted/30 p-3 text-sm"
              role="status"
            >
              {pendingAction.summary}
            </p>
          )}
          {view === "Rules" && (
            <>
              {draft ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button
                      size="sm"
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const close = () => {
                          setDraft(null);
                          setError("");
                        };
                        if (navigate(close, "editor")) close();
                      }}
                    >
                      Back to rules
                    </Button>
                    {saved && (
                      <span className="text-sm text-muted-foreground">
                        {saved.definition.enabled ? "Enabled" : "Draft"}
                        {saved.native
                          ? ` · ${syncLabels[saved.native.state] ?? saved.native.state}`
                          : ""}
                      </span>
                    )}
                  </div>
                  {saved?.native?.error && (
                    <p className="rounded-lg border p-3 text-sm" role="status">
                      {saved.native.error}
                    </p>
                  )}
                  <fieldset className="grid min-w-0 gap-4" disabled={busy}>
                    <RuleEditor
                      key={editorVersion}
                      value={draft.definition}
                      exceptions={draft.exceptions}
                      guild={guild}
                      busy={busy}
                      data={data}
                      onChange={(definition) =>
                        setDraft({ ...draft, definition })
                      }
                      onExceptions={(exceptions) =>
                        setDraft({ ...draft, exceptions })
                      }
                    />
                    <RuleTester
                      busy={busy}
                      kind={draft.definition.detector.kind}
                      ruleVersion={JSON.stringify([
                        draft.definition,
                        draft.exceptions,
                      ])}
                      onTest={(sample) =>
                        submit<TestResult>("POST", {
                          operation: "test",
                          rule: {
                            ...draft.definition,
                            name: draft.definition.name.trim() || "Draft rule",
                          },
                          exceptions: draft.exceptions,
                          ruleId: draft.id,
                          sample,
                        })
                      }
                    />
                  </fieldset>
                </>
              ) : (
                <>
                  <Toggle
                    label="Run AutoMod"
                    checked={displayedEnabled}
                    onChange={setEnabled}
                    disabled={
                      busy ||
                      pendingAction !== null ||
                      activationChanges.length > 0
                    }
                  />
                  {!displayedEnabled && (
                    <p className="text-sm text-muted-foreground">
                      Samy also asks Discord to pause the rules it manages.
                    </p>
                  )}
                  <DashboardPanel
                    title="Managed rules"
                    description={`${data.rules.length} of ${data.maxRules} managed rules`}
                    actions={
                      <Button
                        type="button"
                        disabled={
                          busy || dirty || data.rules.length >= data.maxRules
                        }
                        onClick={() => openEditor()}
                      >
                        Create rule
                      </Button>
                    }
                  >
                    {data.rules.length ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          {data.rules.length > 1 && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={
                                  activationLocked ||
                                  data.rules.every(shownActivation)
                                }
                                onClick={() => stageAllRules(true)}
                              >
                                Enable all
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={
                                  activationLocked ||
                                  !data.rules.some(shownActivation)
                                }
                                onClick={() => stageAllRules(false)}
                              >
                                Disable all
                              </Button>
                            </>
                          )}
                          {activationChanges.length > 0 && (
                            <span
                              className="text-sm text-muted-foreground"
                              role="status"
                            >
                              {activationChanges.length === 1
                                ? "1 rule change"
                                : `${activationChanges.length} rule changes`}{" "}
                              ready to save
                            </span>
                          )}
                        </div>
                        <ul className="grid gap-2">
                          {data.rules.map((rule) => {
                            const active = shownActivation(rule);
                            const changed = active !== rule.definition.enabled;
                            const activationLabel = active
                              ? "Disable"
                              : "Enable";
                            const status = active
                              ? changed
                                ? "On after saving"
                                : "Enabled"
                              : changed
                                ? "Off after saving"
                                : "Off";
                            return (
                              <li
                                key={rule.id}
                                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3"
                              >
                                <div className="min-w-0">
                                  <p className="wrap-break-word font-semibold">
                                    {rule.definition.name}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    {
                                      detectorNames[
                                        rule.definition.detector.kind
                                      ]
                                    }{" "}
                                    · {status} · {rule.definition.weight} strike{" "}
                                    {rule.definition.weight === 1
                                      ? "point"
                                      : "points"}
                                  </p>
                                  {rule.native && (
                                    <p className="text-sm text-muted-foreground">
                                      {syncLabels[rule.native.state] ??
                                        rule.native.state}
                                      {rule.native.error
                                        ? ` · ${rule.native.error}`
                                        : ""}
                                    </p>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  <Button
                                    size="sm"
                                    type="button"
                                    variant="outline"
                                    disabled={busy || dirty}
                                    onClick={() => openEditor(rule)}
                                  >
                                    Edit or test
                                  </Button>
                                  <Button
                                    size="sm"
                                    type="button"
                                    variant="outline"
                                    disabled={activationLocked}
                                    aria-label={`${activationLabel} ${rule.definition.name}`}
                                    onClick={() =>
                                      setRuleStates((current) => ({
                                        ...current,
                                        [rule.id]: !(
                                          current[rule.id] ??
                                          rule.definition.enabled
                                        ),
                                      }))
                                    }
                                  >
                                    {activationLabel}
                                  </Button>
                                  <Button
                                    size="sm"
                                    type="button"
                                    variant="ghost"
                                    disabled={busy || dirty}
                                    onClick={() =>
                                      setPendingAction({
                                        summary: `“${rule.definition.name}” will be removed when you save.`,
                                        payload: {
                                          operation: "remove",
                                          id: rule.id,
                                          ruleRevision: rule.revision,
                                        },
                                        confirmation: {
                                          title: "Remove this rule?",
                                          detail: rule.native
                                            ? "Samy will ask Discord to delete its rule or turn it off if it stays in Discord."
                                            : "This removes the rule from your server’s AutoMod settings.",
                                          label: "Remove rule",
                                          danger: true,
                                        },
                                      })
                                    }
                                  >
                                    Remove
                                  </Button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Create a rule and try it with a sample message before
                        turning it on.
                      </p>
                    )}
                    {data.syncIssues.map((issue) => (
                      <p key={issue.id} role="status" className="text-sm">
                        {syncLabels[issue.state]} · {issue.error}
                      </p>
                    ))}
                  </DashboardPanel>
                  <DashboardPanel
                    title="Discord rules"
                    description="Administrators can adopt rules that were created in Discord."
                  >
                    {data.discovery.error && (
                      <p className="text-sm" role="status">
                        {syncLabels[data.discovery.state ?? ""]} ·{" "}
                        {data.discovery.error}
                      </p>
                    )}
                    <div className="grid gap-2 sm:grid-cols-2">
                      {Object.entries(data.slots).map(([kind, slot]) => (
                        <p key={kind} className="text-sm text-muted-foreground">
                          {
                            discordDetectors[
                              kind as keyof typeof discordDetectors
                            ]
                          }{" "}
                          ·{" "}
                          {slot.remaining == null
                            ? "Slots unavailable"
                            : `${slot.remaining} of ${slot.max} slots available`}
                        </p>
                      ))}
                    </div>
                    {data.external.length ? (
                      <ul className="grid gap-2">
                        {data.external.map((rule) => (
                          <ExternalRule
                            key={rule.id}
                            guild={guild}
                            rule={rule}
                            onAdopt={() =>
                              setPendingAction({
                                summary: `“${rule.name}” will be imported as a draft when you save.`,
                                payload: {
                                  operation: "adopt",
                                  discordId: rule.id,
                                },
                                confirmation: {
                                  title: "Adopt this Discord rule?",
                                  detail:
                                    "Samy will ask Discord to turn off this rule while you review the imported draft.",
                                  label: "Adopt as draft",
                                },
                              })
                            }
                            disabled={
                              busy ||
                              dirty ||
                              data.rules.length >= data.maxRules
                            }
                            admin={data.isAdmin}
                          />
                        ))}
                      </ul>
                    ) : (
                      !data.discovery.error && (
                        <p className="text-sm text-muted-foreground">
                          No unmanaged Discord rules.
                        </p>
                      )
                    )}
                  </DashboardPanel>
                </>
              )}
            </>
          )}
          {view === "Exceptions" && (
            <DashboardPanel
              title="Exceptions for all rules"
              description="Choose people, roles, and channels that AutoMod should skip. Skipping a channel also skips its threads."
            >
              <ExceptionFields
                guild={guild}
                value={exceptions ?? data.exemptions}
                onChange={setExceptions}
                busy={busy}
              />
              <p className="text-sm text-muted-foreground">
                The server owner, members with Manage Server, and members at or
                above Samy’s role are protected automatically.
              </p>
            </DashboardPanel>
          )}
          {view === "Escalation" && (
            <DashboardPanel
              title="Strike escalation"
              description="Choose what Samy does as a member’s strike points add up. Each strike expires on its own."
            >
              <fieldset
                className="grid min-w-0 gap-4"
                disabled={busy || pendingAction !== null}
              >
                <NumberField
                  label="Strike expiry in days"
                  min={1}
                  max={90}
                  value={expiry ?? data.expiryDays}
                  onChange={setExpiry}
                />
                {displayedSteps.map((step) => (
                  <div
                    key={step.id}
                    className="grid gap-3 rounded-lg border p-3"
                  >
                    <NumberField
                      label="Act at this many strike points"
                      min={1}
                      max={10000}
                      value={step.threshold}
                      onChange={(threshold) =>
                        setSteps(
                          displayedSteps.map((item) =>
                            item.id === step.id
                              ? { id: item.id, threshold, action: item.action }
                              : item,
                          ),
                        )
                      }
                    />
                    <ActionFields
                      escalation
                      value={step.action}
                      onChange={(action) =>
                        setSteps(
                          displayedSteps.map((item) =>
                            item.id === step.id
                              ? {
                                  id: item.id,
                                  threshold: item.threshold,
                                  action,
                                }
                              : item,
                          ),
                        )
                      }
                    />
                    {severe(step.action) && (
                      <p className="text-sm text-muted-foreground">
                        {step.approvedBy
                          ? "Administrator approved"
                          : "Administrator approval required"}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {severe(step.action) &&
                        !step.approvedBy &&
                        data.isAdmin && (
                          <Button
                            size="sm"
                            type="button"
                            disabled={busy || dirty}
                            onClick={() =>
                              setPendingAction({
                                summary: `Save changes to approve this action at ${step.threshold} strike points.`,
                                payload: { operation: "approve", id: step.id },
                                confirmation: {
                                  title: `Approve automatic ${step.action.kind}?`,
                                  detail: `Samy may ${step.action.kind} a member when they reach ${step.threshold} strike points.`,
                                  label: "Approve escalation",
                                  danger: true,
                                },
                              })
                            }
                          >
                            Approve step
                          </Button>
                        )}
                      <Button
                        size="sm"
                        type="button"
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          setSteps(
                            displayedSteps.filter(
                              (item) => item.id !== step.id,
                            ),
                          )
                        }
                      >
                        Remove step
                      </Button>
                    </div>
                  </div>
                ))}
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy || displayedSteps.length >= 25}
                    onClick={() =>
                      setSteps([
                        ...displayedSteps,
                        {
                          id: crypto.randomUUID(),
                          threshold:
                            Math.max(
                              0,
                              ...displayedSteps.map((step) => step.threshold),
                            ) + 1,
                          action: { kind: "warn", dm: false },
                        },
                      ])
                    }
                  >
                    Add escalation step
                  </Button>
                </div>
              </fieldset>
            </DashboardPanel>
          )}
        </DashboardSettingsForm>
      )}
      <DashboardConfirm
        open={confirmOpen}
        setOpen={setConfirmOpen}
        title={pendingAction?.confirmation.title ?? ""}
        detail={pendingAction?.confirmation.detail ?? ""}
        action={pendingAction?.confirmation.label ?? "Confirm"}
        danger={pendingAction?.confirmation.danger}
        confirm={() => void savePendingAction()}
      />
    </main>
  );
}

function ExternalRule({
  rule,
  guild,
  onAdopt,
  admin,
  disabled,
}: {
  rule: DiscordRule;
  guild: GuildData;
  onAdopt: () => void;
  admin: boolean;
  disabled: boolean;
}) {
  const roles = rule.exempt_roles.map(
    (id) => guild.roles.find((role) => role.id === id)?.name ?? id,
  );
  const channels = rule.exempt_channels.map(
    (id) => guild.channels.find((channel) => channel.id === id)?.name ?? id,
  );
  return (
    <li className="grid gap-2 rounded-lg border p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="wrap-break-word font-semibold">{rule.name}</p>
          <p className="text-sm text-muted-foreground">
            {nativeLabels[rule.trigger_type] ?? "Discord detector"} ·{" "}
            {rule.enabled ? "Enabled" : "Disabled"} · Read only
          </p>
        </div>
        {admin &&
          rule.event_type === 1 &&
          [1, 3, 4, 5].includes(rule.trigger_type) && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={disabled}
              onClick={onAdopt}
            >
              Adopt as draft
            </Button>
          )}
      </div>
      <p className="text-sm text-muted-foreground">
        {rule.actions
          .map(({ type }) => nativeActionLabels[type] ?? "Discord action")
          .join(", ")}
      </p>
      {roles.length > 0 && (
        <p className="wrap-break-word text-sm">
          Exempt roles · {roles.join(", ")}
        </p>
      )}
      {channels.length > 0 && (
        <p className="wrap-break-word text-sm">
          Exempt channels · {channels.join(", ")}
        </p>
      )}
    </li>
  );
}

function Incidents({
  url,
  data,
  guildId,
}: {
  url: string;
  data: AutoModData;
  guildId: string;
}) {
  const [page, setPage] = useState<IncidentPage>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reversing, setReversing] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  async function load(cursor?: string) {
    setBusy(true);
    setError("");
    try {
      const next = await request<IncidentPage>(
        `${url}?view=incidents${cursor ? `&cursor=${cursor}` : ""}`,
      );
      setPage((current) => ({
        ...next,
        rows: cursor ? [...(current?.rows ?? []), ...next.rows] : next.rows,
      }));
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not load incidents.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function reverse(incidentId: string) {
    setBusy(true);
    setError("");
    try {
      await request(url, "POST", { operation: "reverse", incidentId, reason });
      setReversing(null);
      toast.success("Strike reversed");
      await load();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not reverse the strike.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <DashboardPanel
      title="Incidents"
      description="AutoMod incident history and flagged text are retained for up to 90 days."
      actions={
        data.canReview && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => void load()}
          >
            {page ? "Refresh incidents" : "Load incidents"}
          </Button>
        )
      }
    >
      {!data.canReview && (
        <p className="text-sm text-muted-foreground">
          Timeout Members permission is required to view incidents and reverse
          strikes.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {page && !page.rows.length && (
        <p className="text-sm text-muted-foreground">
          No AutoMod incidents found.
        </p>
      )}
      {page?.rows.map((row) => (
        <details key={row.id} className="min-w-0 rounded-lg border p-3">
          <summary className="cursor-pointer wrap-break-word text-sm font-semibold">
            {row.matches.map((match) => match.name).join(", ")} ·{" "}
            {new Date(row.createdAt).toLocaleString()}
          </summary>
          <div className="mt-3 grid gap-3 text-sm">
            <p className="wrap-break-word">
              Member {row.userId}
              {row.channelId ? ` · Channel ${row.channelId}` : ""}
              {!row.messageId ? " · Message ID unavailable" : ""}
            </p>
            {row.caseNumber !== null && (
              <DashboardLink
                className="underline"
                href={`/dashboard/${guildId}/cases?q=%23${row.caseNumber}`}
              >
                Case #{row.caseNumber}
              </DashboardLink>
            )}
            {(row.evidence?.length ? row.evidence : [row.content]).map(
              (content, index) =>
                content !== null && (
                  <pre
                    key={index}
                    className="max-h-72 overflow-auto whitespace-pre-wrap wrap-break-word rounded-lg bg-muted p-3 font-mono text-xs"
                  >
                    {content || "(No message text)"}
                  </pre>
                ),
            )}
            {row.content === null && !row.evidence?.length && (
              <p className="text-muted-foreground">Message text unavailable.</p>
            )}
            <ul className="grid gap-1">
              {row.matches.map((match) => (
                <li key={match.ruleId} className="wrap-break-word">
                  <strong>{match.name}</strong> · {match.reason}
                </li>
              ))}
            </ul>
            <ul className="grid gap-1">
              {row.attempts.map((attempt) => (
                <li key={attempt.slot} className="wrap-break-word">
                  {attempt.slot.startsWith("discord:") ? "Discord " : "Samy "}
                  {attempt.action} · {attempt.status}
                  {attempt.detail ? ` · ${attempt.detail}` : ""}
                </li>
              ))}
            </ul>
            {!row.processedAt && <p>Pending review by AutoMod</p>}
            {row.strike && (
              <p>
                {row.strike.weight} strike points ·{" "}
                {row.strike.reversedAt
                  ? `Reversed by ${row.strike.reversedBy} · ${row.strike.reversalReason}`
                  : `Expires ${new Date(row.strike.expiresAt).toLocaleString()}`}
              </p>
            )}
            {row.strike &&
              !row.strike.reversedAt &&
              (reversing === row.id ? (
                <div className="grid gap-2">
                  <Field label="Reason for reversing">
                    <Textarea
                      maxLength={500}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                    />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={busy || !reason.trim()}
                      onClick={() => void reverse(row.id)}
                    >
                      Reverse strike
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => setReversing(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                      setReason("");
                      setReversing(row.id);
                    }}
                  >
                    Reverse strike
                  </Button>
                </div>
              ))}
          </div>
        </details>
      ))}
      {page?.next && (
        <div>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => void load(page.next ?? undefined)}
          >
            Load older incidents
          </Button>
        </div>
      )}
    </DashboardPanel>
  );
}
