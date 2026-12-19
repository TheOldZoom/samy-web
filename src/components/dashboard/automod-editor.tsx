"use client";

import { useId, useState, type ReactNode } from "react";
import type { GuildData } from "@/lib/dashboard";
import {
  actions,
  discordDetectors,
  newDetector,
  samyDetectors,
  severe,
  type Action,
  type AutoModData,
  type Definition,
  type Detector,
  type Exceptions,
  type Kind,
  type NativeKind,
  type TestResult,
} from "@/lib/dashboard-automod";
import { FeatureIdPicker } from "./module-settings";
import { DashboardPanel } from "./panel";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Switch } from "../ui/switch";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

export function Choose<T extends string>({
  label,
  value,
  values,
  onChange,
  advancedValue,
}: {
  label: string;
  value: T;
  values: Record<T, string>;
  onChange: (value: T) => void;
  advancedValue?: T;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-1.5 text-sm font-medium">
      <label htmlFor={id}>{label}</label>
      <Select value={value} onValueChange={(value) => onChange(value as T)}>
        <SelectTrigger className="w-full" id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries<string>(values)
            .filter(([key]) => key !== advancedValue)
            .map(([key, name]) => (
              <SelectItem key={key} value={key}>
                {name}
              </SelectItem>
            ))}
          {advancedValue && (
            <SelectGroup>
              <SelectLabel>Advanced</SelectLabel>
              <SelectItem value={advancedValue}>
                {values[advancedValue]}
              </SelectItem>
            </SelectGroup>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
}) {
  return (
    <Field label={label}>
      <Input
        type="number"
        value={Number.isNaN(value) ? "" : value}
        min={min}
        max={max}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </Field>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 rounded-lg border p-3">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}

function Lines({
  label,
  initial,
  onChange,
  help,
  example,
}: {
  label: string;
  initial: string[];
  onChange: (values: string[]) => void;
  help?: ReactNode;
  example?: string;
}) {
  const [value, setValue] = useState(initial.join("\n"));
  const helpId = useId();

  function update(next: string) {
    setValue(next);
    onChange(
      next
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    );
  }

  return (
    <div className="grid gap-2">
      <Field label={label}>
        <Textarea
          className={example ? "font-mono" : undefined}
          value={value}
          rows={3}
          placeholder="One entry per line"
          aria-describedby={help ? helpId : undefined}
          onChange={(event) => update(event.target.value)}
        />
      </Field>
      {help && (
        <p id={helpId} className="text-sm text-muted-foreground">
          {help}
        </p>
      )}
      {example && !value.trim() && (
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => update(example)}
          >
            Use example pattern
          </Button>
        </div>
      )}
    </div>
  );
}

function TextPatterns({
  patterns,
  onChange,
}: {
  patterns: string[];
  onChange: (patterns: string[]) => void;
}) {
  return (
    <Lines
      label="Custom text patterns (regex)"
      initial={patterns}
      onChange={onChange}
      example={String.raw`\b[A-Z]{3}-[0-9]{4}\b`}
      help={
        <>
          Use a pattern when the text can vary in a specific format. The example
          matches codes like <code>ABC-1234</code>. Try that code in the sample
          message below.
        </>
      }
    />
  );
}

export function ExceptionFields({
  value,
  onChange,
  guild,
  busy,
}: {
  value: Exceptions;
  onChange: (value: Exceptions) => void;
  guild: GuildData;
  busy: boolean;
}) {
  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-3">
      <FeatureIdPicker
        label="People to skip"
        resources={[]}
        values={value.users}
        onChange={(users) => onChange({ ...value, users })}
        disabled={busy}
        userIds
      />
      <FeatureIdPicker
        label="Roles to skip"
        resources={guild.roles}
        values={value.roles}
        onChange={(roles) => onChange({ ...value, roles })}
        disabled={busy}
      />
      <FeatureIdPicker
        label="Channels to skip"
        resources={guild.lockdownChannels ?? guild.channels}
        values={value.channels}
        onChange={(channels) => onChange({ ...value, channels })}
        disabled={busy}
      />
    </div>
  );
}

export function ActionFields({
  value,
  onChange,
  escalation,
}: {
  value: Action;
  onChange: (value: Action) => void;
  escalation?: boolean;
}) {
  const options = Object.fromEntries(
    Object.entries(actions).filter(([kind]) =>
      escalation
        ? kind !== "delete"
        : !severe({ kind: kind as Action["kind"], dm: false }),
    ),
  ) as Record<Action["kind"], string>;
  return (
    <div className="grid items-end gap-3 sm:grid-cols-2">
      <Choose
        label={
          escalation
            ? "What should Samy do at this point?"
            : "What should Samy do when this matches?"
        }
        value={value.kind}
        values={options}
        onChange={(kind) =>
          onChange({
            kind,
            dm: value.dm,
            ...(kind === "timeout" ? { seconds: 60 } : {}),
          })
        }
      />
      {value.kind === "timeout" && (
        <NumberField
          label="How long to time out the member (seconds)"
          min={1}
          max={2419200}
          value={value.seconds ?? 60}
          onChange={(seconds) => onChange({ ...value, seconds })}
        />
      )}
      <Toggle
        label="Send the member a DM"
        checked={value.dm}
        onChange={(dm) => onChange({ ...value, dm })}
      />
    </div>
  );
}

function DetectorFields({
  detector,
  onChange,
}: {
  detector: Detector;
  onChange: (detector: Detector) => void;
}) {
  const { kind } = detector;
  const update = (patch: Partial<Detector>) =>
    onChange({ ...detector, ...patch });
  const count = (label: string, min: number, max: number) => (
    <NumberField
      label={label}
      min={min}
      max={max}
      value={detector.count ?? min}
      onChange={(count) => update({ count })}
    />
  );
  switch (kind) {
    case "words":
      return (
        <Lines
          label="Banned words and phrases"
          initial={detector.words ?? []}
          onChange={(words) => update({ words })}
          help={
            <>
              Enter one word or phrase per line. Use <code>*</code> for
              variations of a word. For example, <code>sp*m</code> matches{" "}
              <code>spam</code> and <code>spaaam</code>.
            </>
          }
        />
      );
    case "regex":
      return (
        <TextPatterns
          patterns={detector.patterns ?? []}
          onChange={(patterns) => update({ patterns })}
        />
      );
    case "keyword":
      return (
        <>
          <Lines
            label="Keywords and phrases"
            initial={detector.words ?? []}
            onChange={(words) => update({ words })}
            help={
              <>
                Enter one word or phrase per line. For example,{" "}
                <code>promo*</code> matches words that start with{" "}
                <code>promo</code>.
              </>
            }
          />
          <Lines
            label="Words and phrases to allow"
            initial={detector.allow ?? []}
            onChange={(allow) => update({ allow })}
            help="Add a phrase here if Discord should let it through even when it contains a keyword."
          />
          <details className="rounded-lg border p-3">
            <summary className="cursor-pointer text-sm font-medium">
              Advanced text patterns
              {!!detector.patterns?.length && ` (${detector.patterns.length})`}
            </summary>
            <div className="mt-3">
              <TextPatterns
                patterns={detector.patterns ?? []}
                onChange={(patterns) => update({ patterns })}
              />
            </div>
          </details>
        </>
      );
    case "preset":
      return (
        <>
          {["Profanity", "Sexual content", "Slurs"].map((label, i) => (
            <Toggle
              key={label}
              label={label}
              checked={detector.presets?.includes(i + 1) ?? false}
              onChange={(checked) =>
                update({
                  presets: checked
                    ? [...(detector.presets ?? []), i + 1]
                    : detector.presets?.filter((preset) => preset !== i + 1),
                })
              }
            />
          ))}
          <Lines
            label="Words and phrases to allow"
            initial={detector.allow ?? []}
            onChange={(allow) => update({ allow })}
          />
        </>
      );
    case "rate":
    case "duplicate":
      return (
        <div className="grid gap-3 sm:grid-cols-3">
          {count(
            kind === "rate" ? "Messages to flag" : "Matching messages to flag",
            2,
            50,
          )}
          <NumberField
            label="Within this many seconds"
            min={1}
            max={120}
            value={detector.seconds ?? 10}
            onChange={(seconds) => update({ seconds })}
          />
          <Choose
            label="Count messages across"
            value={detector.scope ?? "channel"}
            values={{ channel: "Each channel", server: "Whole server" }}
            onChange={(scope) => update({ scope })}
          />
        </div>
      );
    case "domainAllow":
    case "domainBlock":
      return (
        <Lines
          label={
            kind === "domainAllow" ? "Websites to allow" : "Websites to block"
          }
          initial={detector.domains ?? []}
          onChange={(domains) => update({ domains })}
          help={
            <>
              Enter one website address per line, such as{" "}
              <code>example.com</code>. Include the domain name only. This also
              covers its subdomains.
            </>
          }
        />
      );
    case "caps":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField
            label="Flag at this percentage of capital letters"
            min={1}
            max={100}
            value={detector.percent ?? 80}
            onChange={(percent) => update({ percent })}
          />
          <NumberField
            label="Ignore messages shorter than this many letters"
            min={1}
            max={2000}
            value={detector.minimum ?? 10}
            onChange={(minimum) => update({ minimum })}
          />
        </div>
      );
    case "mentionSpam":
      return (
        <>
          {count("Maximum different people and roles mentioned", 1, 50)}
          <Toggle
            label="Let Discord detect mention raids"
            checked={detector.raidProtection ?? false}
            onChange={(raidProtection) => update({ raidProtection })}
          />
          <p className="text-sm text-muted-foreground">
            Discord can also flag bursts of mentions across several messages.
          </p>
        </>
      );
    case "mentions":
      return (
        <>
          {count(
            "Flag at this many different people or roles mentioned",
            1,
            100,
          )}
          <p className="text-sm text-muted-foreground">
            This rule also flags @everyone and @here.
          </p>
        </>
      );
    case "attachments":
      return count("Maximum attachments", 0, 20);
    case "stickers":
      return count("Maximum stickers", 0, 20);
    case "repeat":
      return count("Flag this many repeated characters in a row", 1, 2000);
    case "zalgo":
      return (
        <>
          {count("Flag this many marks stacked on a letter", 1, 2000)}
          <p className="text-sm text-muted-foreground">
            Catches distorted text such as h̷̽̋e̶̾̓l̵͂͝l̸͐͘o̷͋̚.
          </p>
        </>
      );
    case "emoji":
      return count("Flag at this many emoji in one message", 1, 2000);
    case "discordSpam":
      return (
        <p className="text-sm text-muted-foreground">
          Discord decides which messages look like spam. This check has no
          settings.
        </p>
      );
    default:
      return null;
  }
}

export function RuleEditor({
  value,
  onChange,
  exceptions,
  onExceptions,
  guild,
  busy,
  data,
}: {
  value: Definition;
  onChange: (value: Definition) => void;
  exceptions: Exceptions;
  onExceptions: (value: Exceptions) => void;
  guild: GuildData;
  busy: boolean;
  data: AutoModData;
}) {
  const native = value.native ?? { block: true, blockMessage: "" };
  const slot = data.slots[value.detector.kind as NativeKind];
  const canTimeout =
    value.detector.kind === "keyword" || value.detector.kind === "mentionSpam";
  return (
    <>
      <DashboardPanel title="Rule settings">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Rule name">
            <Input
              maxLength={100}
              value={value.name}
              onChange={(e) => onChange({ ...value, name: e.target.value })}
            />
          </Field>
          <Choose
            label="Who checks messages?"
            value={value.engine}
            values={{ samy: "Samy", discord: "Discord" }}
            onChange={(engine) =>
              onChange({
                ...value,
                engine,
                detector: newDetector(engine === "samy" ? "words" : "keyword"),
                native:
                  engine === "discord"
                    ? { block: true, blockMessage: "" }
                    : undefined,
              })
            }
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {value.engine === "samy"
            ? "Samy checks messages after they’re posted. Choose Discord if you need to block messages before they appear."
            : "Discord can block a message before it appears. Samy can still follow up when a rule matches."}
        </p>
        <Choose
          label="What should this rule look for?"
          value={value.detector.kind}
          values={
            (value.engine === "discord"
              ? discordDetectors
              : samyDetectors) as Record<Kind, string>
          }
          advancedValue={value.engine === "samy" ? "regex" : undefined}
          onChange={(kind) =>
            onChange({
              ...value,
              detector: newDetector(kind),
              native:
                value.engine === "discord" &&
                !["keyword", "mentionSpam"].includes(kind)
                  ? { ...native, block: true, timeoutSeconds: undefined }
                  : value.native,
            })
          }
        />
        {value.engine === "discord" && (
          <p className="text-sm text-muted-foreground">
            {slot?.remaining == null
              ? "Discord rule slots are currently unavailable."
              : `${slot.remaining} of ${slot.max} Discord rules of this type can still be added.`}
          </p>
        )}
        <DetectorFields
          key={value.detector.kind}
          detector={value.detector}
          onChange={(detector) => onChange({ ...value, detector })}
        />
        <Toggle
          label="Turn on this rule when saved"
          checked={value.enabled}
          onChange={(enabled) => onChange({ ...value, enabled })}
          disabled={busy}
        />
      </DashboardPanel>
      {value.engine === "discord" && (
        <DashboardPanel
          title="Discord actions"
          description="Discord runs these actions as soon as it detects a violation."
        >
          <Toggle
            label="Block message"
            checked={native.block}
            onChange={(block) =>
              onChange({ ...value, native: { ...native, block } })
            }
          />
          {native.block && (
            <Field label="Custom block message">
              <Input
                maxLength={150}
                value={native.blockMessage}
                onChange={(e) =>
                  onChange({
                    ...value,
                    native: { ...native, blockMessage: e.target.value },
                  })
                }
              />
            </Field>
          )}
          {canTimeout && (
            <Toggle
              label="Timeout member on Discord"
              checked={Boolean(native.timeoutSeconds)}
              disabled={!data.nativeActions.timeout && !native.timeoutSeconds}
              onChange={(enabled) =>
                onChange({
                  ...value,
                  native: {
                    ...native,
                    timeoutSeconds: enabled ? 60 : undefined,
                  },
                })
              }
            />
          )}
          {canTimeout && !data.nativeActions.timeout && (
            <p className="text-sm text-muted-foreground">
              Samy needs Timeout Members permission to configure Discord
              timeouts.
            </p>
          )}
          {native.timeoutSeconds !== undefined && (
            <NumberField
              label="Discord timeout in seconds"
              min={1}
              max={2419200}
              value={native.timeoutSeconds}
              onChange={(timeoutSeconds) =>
                onChange({ ...value, native: { ...native, timeoutSeconds } })
              }
            />
          )}
        </DashboardPanel>
      )}
      <DashboardPanel
        title="Samy actions"
        description={
          value.engine === "discord"
            ? "Samy logs the match and can follow up. If Discord already times out the member, Samy skips a second penalty."
            : "Choose what Samy does when the rule matches."
        }
      >
        <ActionFields
          value={value.action}
          onChange={(action) => onChange({ ...value, action })}
        />
        <div className="grid gap-2">
          <NumberField
            label="Strike points to add per match"
            min={0}
            max={100}
            value={value.weight}
            onChange={(weight) => onChange({ ...value, weight })}
          />
          <p className="text-sm text-muted-foreground">
            Set this to 0 to skip adding points. Choose what happens as points
            add up in Escalation.
          </p>
        </div>
      </DashboardPanel>
      <DashboardPanel
        title="Rule exceptions"
        description={
          value.engine === "discord"
            ? "Choose roles and channels to skip. Choose Samy to skip specific people."
            : "Choose people, roles, and channels to skip for this rule. Skipping a channel also skips its threads."
        }
      >
        <ExceptionFields
          guild={guild}
          value={exceptions}
          onChange={onExceptions}
          busy={busy}
        />
      </DashboardPanel>
    </>
  );
}

const previewActions: Record<string, string> = {
  "Samy: log": "Samy records the match.",
  "Samy: delete": "Samy deletes the message.",
  "Samy: warn": "Samy warns the member.",
  "Samy: timeout": "Samy times out the member.",
  "Samy: kick": "Samy kicks the member.",
  "Samy: ban": "Samy bans the member.",
  "Samy: jail": "Samy assigns the server’s jail role.",
};

export function RuleTester({
  busy,
  kind,
  ruleVersion,
  onTest,
}: {
  busy: boolean;
  kind: Kind;
  ruleVersion: string;
  onTest: (sample: Record<string, unknown>) => Promise<TestResult | undefined>;
}) {
  const [content, setContent] = useState("");
  const [userId, setUser] = useState("");
  const [channelId, setChannel] = useState("");
  const [attachments, setAttachments] = useState(0);
  const [stickers, setStickers] = useState(0);
  const [history, setHistory] = useState("");
  const [preview, setPreview] = useState<{
    version: string;
    result: TestResult;
  }>();
  const result = preview?.version === ruleVersion ? preview.result : undefined;
  return (
    <DashboardPanel
      title="Test Rule"
      description="Try a sample message to see what AutoMod would do."
    >
      <div className="grid gap-3" onChange={() => setPreview(undefined)}>
        <Field label="Sample message">
          <Textarea
            rows={4}
            maxLength={4000}
            placeholder="Type a message to check"
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        </Field>
        {kind === "attachments" && (
          <NumberField
            label="Attachments in the sample message"
            value={attachments}
            min={0}
            max={20}
            onChange={setAttachments}
          />
        )}
        {kind === "stickers" && (
          <NumberField
            label="Stickers in the sample message"
            value={stickers}
            min={0}
            max={20}
            onChange={setStickers}
          />
        )}
        {(kind === "rate" || kind === "duplicate") && (
          <Field label="Previous messages">
            <Textarea
              rows={3}
              value={history}
              onChange={(event) => setHistory(event.target.value)}
              placeholder="One message per line, newest first. Each line represents one second."
            />
          </Field>
        )}
        <details className="rounded-lg border p-3">
          <summary className="cursor-pointer text-sm font-medium">
            Test with a member or channel
          </summary>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter a Discord ID to check if the rule would skip that member or
            channel.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Member ID (optional)">
              <Input
                value={userId}
                onChange={(event) => setUser(event.target.value)}
              />
            </Field>
            <Field label="Channel ID (optional)">
              <Input
                value={channelId}
                onChange={(event) => setChannel(event.target.value)}
              />
            </Field>
          </div>
        </details>
      </div>
      <div>
        <Button
          type="button"
          disabled={busy}
          onClick={async () => {
            setPreview(undefined);
            const result = await onTest({
              content,
              userId: userId.trim() || undefined,
              channelId: channelId.trim() || undefined,
              attachments: kind === "attachments" ? attachments : 0,
              stickers: kind === "stickers" ? stickers : 0,
              previous:
                kind === "rate" || kind === "duplicate"
                  ? history
                      .split("\n")
                      .filter(Boolean)
                      .map((content, i) => ({ content, secondsAgo: i + 1 }))
                  : [],
            });
            if (result) setPreview({ version: ruleVersion, result });
          }}
        >
          Run test
        </Button>
      </div>
      {result && (
        <div
          className="grid gap-2 rounded-lg border bg-muted/30 p-3 text-sm"
          role="status"
        >
          <p className="font-semibold">
            {result.exempt ??
              (result.reason
                ? "Rule matched"
                : result.proprietary
                  ? "Discord checks this in your server"
                  : "No match")}
          </p>
          {result.reason && <p className="wrap-break-word">{result.reason}</p>}
          {result.proprietary && (
            <p>Only Discord can check this part of the rule.</p>
          )}
          {result.nativeWarning && <p>{result.nativeWarning}</p>}
          {result.actions.length > 0 && (
            <ul className="list-inside list-disc">
              {result.actions.map((action) => (
                <li key={action}>{previewActions[action] ?? action}</li>
              ))}
            </ul>
          )}
          {(!result.proprietary || result.reason || result.exempt) && (
            <p>
              {result.activeWeight === null
                ? ""
                : `${result.activeWeight} active strike points · `}
              {result.weight
                ? `Would add ${result.weight} strike ${result.weight === 1 ? "point" : "points"} for ${result.expiryDays} days`
                : "No strike points for this sample"}
            </p>
          )}
          {result.escalation !== undefined && (
            <p>
              Would reach the action set at {result.escalation} strike points.
            </p>
          )}
        </div>
      )}
    </DashboardPanel>
  );
}
