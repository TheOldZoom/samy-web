"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { GuildData } from "@/lib/dashboard";
import { DashboardSettingsForm } from "./dashboard-settings-form";
import type { Commit } from "./dashboard-settings";
import { ServerListingCard } from "./server-listing-card";
import { ShowcaseTopicTags } from "./showcase-topic-tags";
import { Alert, AlertDescription } from "./ui/alert";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "./ui/field";
import { SearchableSelect } from "./ui/searchable-select";
import { Switch } from "./ui/switch";
import { Textarea } from "./ui/textarea";

const maxDescriptionLength = 1_024;
const noTags: string[] = [];

export function DashboardShowcase({
  data,
  busy,
  commit,
  topicSuggestions,
}: {
  data: GuildData;
  busy: boolean;
  commit: Commit;
  topicSuggestions: string[];
}) {
  const listing = data.config.showcase;
  const listed = data.config.publicShowcaseEnabled;
  const savedTags = listing?.tags ?? noTags;
  const savedChannel = listing?.channelId ?? "";
  const savedDescription = listing?.description ?? "";
  const [draft, setDraft] = useState<{
    enabled?: boolean;
    channelId?: string;
    tags?: string[];
    description?: string;
    replaceInvite?: boolean;
  }>({});
  const enabled = draft.enabled ?? listed;
  const channelId = draft.channelId ?? savedChannel;
  const tags = draft.tags ?? savedTags;
  const description = draft.description ?? savedDescription;
  const options = data.channels
    .filter((channel) => channel.canCreateShowcaseInvite !== false)
    .map((channel) => ({ id: channel.id, label: `#${channel.name}` }));
  const canCreate = options.some((option) => option.id === channelId);
  const inviteRetained =
    listed &&
    listing?.joinAvailable &&
    channelId === savedChannel &&
    !draft.replaceInvite;
  const dirty =
    enabled !== listed ||
    channelId !== savedChannel ||
    tags.length !== savedTags.length ||
    tags.some((tag, index) => tag !== savedTags[index]) ||
    description !== savedDescription ||
    Boolean(draft.replaceInvite);
  const valid =
    description.length <= maxDescriptionLength &&
    (!enabled || Boolean(inviteRetained) || canCreate);
  if (channelId && !canCreate) {
    const channel = data.channels.find((item) => item.id === channelId);
    options.unshift({
      id: channelId,
      label: channel
        ? `#${channel.name} (missing permissions)`
        : "Channel unavailable",
    });
  }

  return (
    <DashboardSettingsForm
      className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)]"
      dirty={dirty}
      busy={busy}
      valid={valid}
      onDiscard={() => setDraft({})}
      onSave={async () => {
        if (
          await commit({
            section: "showcase",
            enabled,
            channelId: channelId || null,
            tags,
            description,
            replaceInvite: Boolean(draft.replaceInvite),
          })
        )
          setDraft({});
      }}
    >
      <Card>
        <CardHeader className="px-4 sm:px-5">
          <CardTitle>
            <h2>Public listing</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 sm:px-5">
          <FieldGroup className="gap-5">
            <Field orientation="horizontal">
              <div className="grid gap-1">
                <FieldLabel htmlFor="showcase-enabled">
                  List this server
                </FieldLabel>
                <FieldDescription>
                  Publish your server’s Discord profile, tags, and join link in
                  the directory.
                </FieldDescription>
              </div>
              <Switch
                id="showcase-enabled"
                checked={enabled}
                disabled={busy}
                onCheckedChange={(checked) =>
                  setDraft((current) => ({ ...current, enabled: checked }))
                }
              />
            </Field>
            <Field className="gap-2">
              <FieldLabel htmlFor="showcase-description">
                Listing description
              </FieldLabel>
              <Textarea
                id="showcase-description"
                value={description}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                disabled={busy}
                maxLength={maxDescriptionLength}
                rows={7}
                aria-describedby="showcase-description-hint"
              />
              <FieldDescription id="showcase-description-hint">
                Markdown supports headings, lists, and links. Leave blank to use
                your Discord server description. {description.length}/
                {maxDescriptionLength}
              </FieldDescription>
            </Field>
            <ShowcaseTopicTags
              tags={tags}
              suggestions={topicSuggestions}
              onChange={(tags) => setDraft((current) => ({ ...current, tags }))}
              disabled={busy}
            />
            <Field className="gap-2">
              <FieldLabel htmlFor="showcase-channel">Invite channel</FieldLabel>
              <SearchableSelect
                id="showcase-channel"
                label="Invite channel"
                options={[
                  { id: "", label: "Choose a text channel" },
                  ...options,
                ]}
                value={channelId}
                onChange={(next) =>
                  setDraft((current) => ({ ...current, channelId: next }))
                }
                disabled={busy}
              />
              <FieldDescription>
                Samy creates a dedicated invite to this text channel when you
                save an enabled listing.
              </FieldDescription>
              {enabled && !inviteRetained && !canCreate && (
                <FieldDescription className="text-warning">
                  Choose a channel where Samy can view the channel and create
                  and revoke invites.
                </FieldDescription>
              )}
              {enabled &&
                listed &&
                canCreate &&
                channelId === savedChannel &&
                !listing?.joinAvailable && (
                  <FieldDescription>
                    Samy will restore the invite automatically.
                  </FieldDescription>
                )}
            </Field>
            {enabled && listed && canCreate && listing?.joinAvailable && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                disabled={busy || Boolean(draft.replaceInvite)}
                onClick={() =>
                  setDraft((current) => ({ ...current, replaceInvite: true }))
                }
              >
                {draft.replaceInvite
                  ? "Invite will be updated"
                  : "Replace invite"}
              </Button>
            )}
            {listing?.cleanupPending && (
              <Alert>
                <AlertDescription className="gap-2">
                  Discord could not revoke a previous invite. Restore Samy’s
                  permission to manage the old invite, then retry.
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      void commit({
                        section: "showcase",
                        enabled: listed,
                        retryCleanup: true,
                      })
                    }
                  >
                    Retry invite cleanup
                  </Button>
                </AlertDescription>
              </Alert>
            )}
          </FieldGroup>
        </CardContent>
      </Card>
      <section
        className="grid min-w-0 gap-3"
        aria-labelledby="showcase-preview"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="showcase-preview" className="font-semibold">
            Listing preview
          </h2>
          <Button asChild variant="ghost" size="sm">
            <Link href={listed ? `/servers/${data.guild.id}` : "/servers"}>
              {listed ? "Open listing" : "Open directory"}{" "}
              <ArrowUpRight data-icon="inline-end" />
            </Link>
          </Button>
        </div>
        <ServerListingCard
          server={{
            ...data.guild,
            icon: data.guild.icon ?? null,
            banner: data.guild.banner ?? null,
            description: data.guild.description ?? null,
            descriptionMarkdown: description.trim() || null,
            tags,
            joinAvailable: enabled && (Boolean(inviteRetained) || canCreate),
            bumpedAt: listing?.bumpedAt,
          }}
        />
        <p className="text-sm text-muted-foreground">
          Members can run <code>/bump</code> once every two hours while the
          server is listed.
        </p>
      </section>
    </DashboardSettingsForm>
  );
}
