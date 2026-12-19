"use client";

import { useId, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { GuildData, Resource } from "@/lib/dashboard";
import type {
  DashboardModule,
  FeatureConfig,
  SaveFeature,
} from "@/lib/dashboard-features";
import { Button } from "../ui/button";
import { Switch } from "../ui/switch";
import { TagPicker } from "../ui/tag-picker";
import { DashboardConfirm } from "./confirm";
import { DashboardPanel } from "./panel";
import { DashboardSettingsForm } from "./settings-form";

const platforms = [
  { id: "x", name: "X" },
  { id: "bluesky", name: "Bluesky" },
  { id: "reddit", name: "Reddit" },
  { id: "youtube", name: "YouTube" },
  { id: "instagram", name: "Instagram" },
];

export function FeatureIdPicker({
  label,
  resources,
  values,
  onChange,
  disabled,
  userIds = false,
}: {
  label: string;
  resources: Resource[];
  values: string[];
  onChange: (values: string[]) => void;
  disabled: boolean;
  userIds?: boolean;
}) {
  return (
    <TagPicker
      label={label}
      values={values}
      options={resources.map((item) => ({ value: item.id, label: item.name }))}
      onChange={onChange}
      disabled={disabled}
      addLabel={userIds ? "Add user ID" : "Add"}
      placeholder={userIds ? "Enter Discord user ID" : "Find an option…"}
      popoverLabel={label}
      commandLabel={label}
      emptyMessage={
        userIds ? "Enter a Discord user ID." : "No matching options."
      }
      maxValues={100}
      createValue={
        userIds
          ? (query) => (/^\d{15,22}$/.test(query) ? query : "")
          : undefined
      }
      createLabel={(value) => `Add ${value}`}
    />
  );
}

export function DashboardModuleSettings({
  module,
  guild,
  busy,
  save,
}: {
  module: DashboardModule;
  guild: GuildData;
  busy: boolean;
  save: SaveFeature;
}) {
  const id = useId();
  const [draft, setDraft] = useState<FeatureConfig | null>(null);
  const [activation, setActivation] = useState<boolean | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const config = draft ?? module.config;
  const enabled = activation ?? module.enabled;
  const settingsChanged =
    draft !== null && JSON.stringify(draft) !== JSON.stringify(module.config);
  const dirty = settingsChanged || enabled !== module.enabled;
  const base = { target: "module" as const, id: module.id };
  const disabledPlatforms = config.disabledPlatforms ?? [];
  const update = (patch: FeatureConfig) => setDraft({ ...config, ...patch });

  function discard() {
    setDraft(null);
    setActivation(null);
  }

  const resetButton = (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      disabled={busy}
      onClick={() => setResetOpen(true)}
    >
      <RotateCcw data-icon="inline-start" /> Reset settings
    </Button>
  );

  return (
    <DashboardSettingsForm
      className="grid gap-4"
      busy={busy}
      dirty={dirty}
      onDiscard={discard}
      onSave={async () => {
        const payload = {
          disabledPlatforms,
          channelIds: config.channelIds ?? [],
          roleIds: config.roleIds ?? [],
          userIds: config.userIds ?? [],
        };
        if (
          await save({
            ...base,
            enabled: enabled === module.enabled ? undefined : enabled,
            config: settingsChanged ? payload : undefined,
          })
        )
          discard();
      }}
    >
      <div className="panel flex items-center justify-between gap-4 p-4 sm:px-5">
        <label htmlFor={`${id}-enabled`} className="font-semibold">
          Enable Mention Links
        </label>
        <Switch
          id={`${id}-enabled`}
          checked={enabled}
          disabled={busy}
          onCheckedChange={setActivation}
        />
      </div>
      <DashboardPanel
        title="Platforms"
        description="Samy can reply with link details from these sites."
        actions={resetButton}
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {platforms.map((platform) => (
            <label
              key={platform.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-medium"
            >
              {platform.name}
              <Switch
                checked={!disabledPlatforms.includes(platform.id)}
                disabled={busy}
                onCheckedChange={(checked) =>
                  update({
                    disabledPlatforms: checked
                      ? disabledPlatforms.filter((id) => id !== platform.id)
                      : [...disabledPlatforms, platform.id],
                  })
                }
              />
            </label>
          ))}
        </div>
      </DashboardPanel>
      <DashboardPanel
        title="Exclusions"
        description="Skip links from these channels, roles, and users."
      >
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <FeatureIdPicker
            label="Excluded channels"
            resources={
              guild.lockdownChannels?.filter((channel) => channel.textBased) ??
              guild.channels
            }
            values={config.channelIds ?? []}
            onChange={(channelIds) => update({ channelIds })}
            disabled={busy}
          />
          <FeatureIdPicker
            label="Excluded roles"
            resources={guild.roles}
            values={config.roleIds ?? []}
            onChange={(roleIds) => update({ roleIds })}
            disabled={busy}
          />
          <FeatureIdPicker
            label="Excluded users"
            resources={[]}
            values={config.userIds ?? []}
            onChange={(userIds) => update({ userIds })}
            disabled={busy}
            userIds
          />
        </div>
      </DashboardPanel>
      <DashboardConfirm
        open={resetOpen}
        setOpen={setResetOpen}
        title={`Reset ${module.name} settings?`}
        detail="This replaces the saved settings with their defaults."
        action="Reset settings"
        danger
        confirm={async () => {
          if (await save({ ...base, reset: true })) discard();
        }}
      />
    </DashboardSettingsForm>
  );
}
