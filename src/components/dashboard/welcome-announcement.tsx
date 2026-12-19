"use client";

import { useId, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { GuildData } from "@/lib/dashboard";
import type { DashboardModule, SaveFeature } from "@/lib/dashboard-features";
import { DashboardConfirm } from "./confirm";
import { DashboardPanel } from "./panel";
import { DashboardSettingsForm } from "./settings-form";
import { MessageBuilder, useMessageBuilder } from "../builder/message-builder";
import { Button } from "../ui/button";
import { Field, FieldDescription, FieldLabel } from "../ui/field";
import { SearchableSelect } from "../ui/searchable-select";
import { Switch } from "../ui/switch";

export function DashboardWelcomeAnnouncement({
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
  const initial = (module.config.message ?? "")
    .replaceAll("{username}", "{member.displayname}")
    .replaceAll("{member}", "{member.mention}");
  const initialChannel = module.config.channelId ?? "";
  const [activation, setActivation] = useState<boolean | null>(null);
  const [channelDraft, setChannelDraft] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const enabled = activation ?? module.enabled;
  const channelId = channelDraft ?? initialChannel;
  const isBoost = module.id === "boost-thanks";
  const channel = guild.channels.find(
    ({ id, canSend }) => id === channelId && canSend !== false,
  );
  const builder = useMessageBuilder({
    initialScript: initial,
    endpoint: `/api/dashboard/guilds/${guild.guild.id}/preview`,
    context: { memberModule: module.id },
  });
  const messageChanged = builder.script !== initial;
  const settingsChanged = messageChanged || channelId !== initialChannel;
  const dirty = settingsChanged || enabled !== module.enabled;
  const valid =
    (!settingsChanged || builder.validated) &&
    (!isBoost || !enabled || Boolean(channel));
  const base = { target: "module" as const, id: module.id };

  function discard() {
    setActivation(null);
    setChannelDraft(null);
    builder.reset(initial);
  }

  return (
    <DashboardSettingsForm
      className="grid min-w-0 gap-4"
      dirty={dirty}
      busy={busy}
      valid={valid}
      onDiscard={discard}
      onSave={async () => {
        if (
          await save({
            ...base,
            enabled: enabled === module.enabled ? undefined : enabled,
            config: settingsChanged
              ? {
                  message: builder.script,
                  ...(isBoost ? { channelId: channelId || null } : {}),
                }
              : undefined,
          })
        ) {
          setActivation(null);
          setChannelDraft(null);
        }
      }}
    >
      <DashboardPanel
        title={isBoost ? "Boost Thanks" : "Welcome DMs"}
        description={
          isBoost
            ? "Thank members when they start boosting this server."
            : "Welcome new members with a private message."
        }
        actions={
          <Switch
            checked={enabled}
            aria-label={isBoost ? "Enable Boost Thanks" : "Enable Welcome DMs"}
            onCheckedChange={setActivation}
            disabled={busy}
          />
        }
      >
        {isBoost && (
          <Field className="sm:max-w-md">
            <FieldLabel htmlFor={`${id}-channel`}>
              Announcement channel
            </FieldLabel>
            <SearchableSelect
              id={`${id}-channel`}
              label="Announcement channel"
              value={channelId}
              onChange={setChannelDraft}
              disabled={busy}
              placeholder={
                channelId ? "Choose a replacement channel" : "Choose a channel"
              }
              options={[
                { id: "", label: "No channel" },
                ...guild.channels
                  .filter(({ canSend }) => canSend !== false)
                  .map(({ id, name }) => ({ id, label: `#${name}` })),
              ]}
            />
            {enabled && !channel && (
              <FieldDescription className="text-warning">
                Choose a channel that Samy can post in.
              </FieldDescription>
            )}
            {channel?.canEmbed === false &&
              Boolean(builder.preview?.body.embeds?.length) && (
                <FieldDescription className="text-warning">
                  Samy needs Embed Links in this channel to send embeds.
                </FieldDescription>
              )}
          </Field>
        )}
        <MessageBuilder
          builder={builder}
          variables="welcome"
          channel={isBoost ? channel?.name : "Direct message"}
          description="Uses sample member data."
          disabled={busy}
        />
        <div className="flex justify-end border-t border-border pt-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => setResetOpen(true)}
          >
            <RotateCcw data-icon="inline-start" /> Reset message settings
          </Button>
        </div>
      </DashboardPanel>
      <DashboardConfirm
        open={resetOpen}
        setOpen={setResetOpen}
        title="Reset message settings?"
        detail="The saved message settings will be replaced with their defaults."
        action="Reset settings"
        danger
        confirm={async () => {
          if (await save({ ...base, reset: true })) discard();
        }}
      />
    </DashboardSettingsForm>
  );
}
