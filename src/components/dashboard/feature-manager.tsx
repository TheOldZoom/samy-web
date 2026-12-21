"use client";

import Counter from "@/components/ui/counter";
import { useState } from "react";
import {
  Blocks,
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  DoorOpen,
  Hand,
  MessageSquareLock,
  ScrollText,
  Cake,
  ChevronRight,
  Heart,
  Link2,
  Mail,
  Moon,
  Pin,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  TicketCheck,
} from "lucide-react";
import { useDashboardFeatures } from "@/hooks/use-dashboard-features";
import {
  sectionHref,
  sections,
  welcomeSettingsHref,
  type FeatureSection,
  type GuildData,
  type Section,
} from "@/lib/dashboard";
import type {
  DashboardFeatures,
  DashboardModule,
  SaveFeature,
} from "@/lib/dashboard-features";
import { cn } from "@/lib/utils";
import { DashboardConfirm } from "./confirm";
import { DashboardLink } from "./link";
import { DashboardModuleSettings } from "./module-settings";
import { DashboardPageHeader } from "./panel";
import { DashboardCommandSettings } from "./command-settings";
import { DashboardStickyMessages } from "./sticky-messages";
import { Button } from "../ui/button";
import { Switch } from "../ui/switch";

const moduleIcons = {
  shield: Shield,
  verification: ShieldCheck,
  ticket: TicketCheck,
  moon: Moon,
  heart: Heart,
  store: Store,
  link: Link2,
  cake: Cake,
  mail: Mail,
  sparkles: Sparkles,
  pin: Pin,
  chart: ChartNoAxesColumnIncreasing,
  report: ClipboardList,
  door: DoorOpen,
  hand: Hand,
  "message-lock": MessageSquareLock,
  scroll: ScrollText,
};
const groups = [
  {
    label: "Messages",
    ids: [
      "welcome",
      "leave",
      "welcome-dms",
      "boost-thanks",
      "sticky-messages",
      "mention-links",
    ],
    iconStyle: "bg-[#78c9f51a] text-[var(--chart-voice)]",
  },
  {
    label: "Community",
    ids: ["showcase", "bumping", "birthdays", "confessions", "family", "afk"],
    iconStyle: "bg-[#afa2ff1a] text-[var(--chart-activity)]",
  },
  {
    label: "Activity",
    ids: ["server-logs", "analytics", "invites"],
    iconStyle: "bg-accent text-foreground",
  },
  {
    label: "Moderation",
    ids: ["moderation", "automod", "verification", "reports"],
    iconStyle: "bg-[#ffb1871a] text-[var(--chart-moderation)]",
  },
];
const filters = [
  { id: "all", label: "All modules" },
  { id: "enabled", label: "Enabled" },
  { id: "disabled", label: "Disabled" },
] as const;

function moduleSettingsHref(guildId: string, module: DashboardModule) {
  if (
    module.id === "welcome" ||
    module.id === "leave" ||
    module.id === "welcome-dms" ||
    module.id === "boost-thanks"
  )
    return welcomeSettingsHref(guildId, module.id);
  return module.settings && Object.hasOwn(sections, module.settings)
    ? sectionHref(guildId, module.settings as Section)
    : null;
}

export function DashboardFeatureManager({
  guild,
  initial,
  section,
}: {
  guild: GuildData;
  initial: DashboardFeatures;
  section: FeatureSection;
}) {
  const data = useDashboardFeatures(guild.guild.id, initial);
  const features = data.features ?? initial;
  const selectedModule = features.modules.find(
    (module) => module.id === section,
  );
  return (
    <main
      id="workspace-content"
      tabIndex={-1}
      className="min-w-0 pb-16 outline-none"
    >
      <DashboardPageHeader
        title={sections[section].label}
        description={sections[section].detail}
      />
      {section === "modules" && (
        <ModuleDirectory
          features={features}
          guildId={guild.guild.id}
          busy={data.busy}
          save={data.save}
        />
      )}
      {section === "commands" && (
        <DashboardCommandSettings
          features={features}
          guild={guild}
          busy={data.busy}
          save={data.save}
        />
      )}
      {section === "sticky-messages" && selectedModule && (
        <DashboardStickyMessages
          module={selectedModule}
          guild={guild}
          busy={data.busy}
          save={data.save}
        />
      )}
      {section === "mention-links" && selectedModule && (
        <DashboardModuleSettings
          module={selectedModule}
          guild={guild}
          busy={data.busy}
          save={data.save}
        />
      )}
      {(section === "sticky-messages" || section === "mention-links") &&
        !selectedModule && (
          <p className="panel p-5 text-sm text-muted-foreground">
            This module is unavailable for this server.
          </p>
        )}
    </main>
  );
}

function ModuleDirectory({
  features,
  guildId,
  busy,
  save,
}: {
  features: DashboardFeatures;
  guildId: string;
  busy: boolean;
  save: SaveFeature;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [disabling, setDisabling] = useState<DashboardModule | null>(null);
  const visible = features.modules.filter(
    (module) => filter === "all" || module.enabled === (filter === "enabled"),
  );
  const grouped = groups.flatMap((group) => {
    const modules = group.ids.flatMap((id) =>
      visible.filter((module) => module.id === id),
    );
    return modules.length > 0 ? [{ ...group, modules }] : [];
  });
  const other = visible.filter(
    (module) => !groups.some((group) => group.ids.includes(module.id)),
  );
  if (other.length)
    grouped.push({
      label: "Other modules",
      ids: [],
      iconStyle: "bg-accent text-foreground",
      modules: other,
    });

  return (
    <div className="grid gap-7">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border pb-4">
        <div
          className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1"
          role="group"
          aria-label="Module activation filter"
        >
          {filters.map(({ id, label }) => (
            <Button
              key={id}
              size="sm"
              type="button"
              variant={filter === id ? "secondary" : "ghost"}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </Button>
          ))}
        </div>
        <span
          role="status"
          className="text-sm tabular-nums text-muted-foreground"
        >
          <Counter
            value={features.modules.filter(({ available }) => available).length}
          />{" "}
          of <Counter value={features.modules.length} /> active
        </span>
      </div>
      {grouped.map((group) => (
        <section
          key={group.label}
          aria-labelledby={`module-group-${group.label.toLowerCase().replaceAll(" ", "-")}`}
        >
          <h2
            id={`module-group-${group.label.toLowerCase().replaceAll(" ", "-")}`}
            className="mb-3 text-lg font-semibold tracking-tight"
          >
            {group.label}
          </h2>
          <ul className="grid gap-3 lg:grid-cols-2" role="list">
            {group.modules.map((module) => {
              const Icon =
                moduleIcons[module.icon as keyof typeof moduleIcons] ?? Blocks;
              const settings = moduleSettingsHref(guildId, module);
              const dependencies = module.dependencies.map(
                (id) =>
                  features.modules.find((candidate) => candidate.id === id)
                    ?.name ?? id,
              );
              const protectedModule = Boolean(
                module.adminOnly && !features.isAdmin,
              );
              return (
                <li
                  key={module.id}
                  className="panel flex min-w-0 flex-col overflow-hidden"
                >
                  <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 p-3.5 sm:p-4">
                    <span
                      className={cn(
                        "grid size-10 place-items-center rounded-xl",
                        group.iconStyle,
                      )}
                    >
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-semibold leading-snug">
                        {module.name}
                      </h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {module.description}
                      </p>
                    </div>
                    {module.id !== "automod" && (
                      <Switch
                        className="mt-1"
                        checked={module.enabled}
                        disabled={busy || protectedModule}
                        aria-label={`Enable ${module.name}`}
                        onCheckedChange={(enabled) => {
                          if (enabled)
                            void save({
                              target: "module",
                              id: module.id,
                              enabled,
                            });
                          else setDisabling(module);
                        }}
                      />
                    )}
                  </div>
                  {(dependencies.length > 0 ||
                    Boolean(module.requirements?.length) ||
                    protectedModule) && (
                    <div className="grid gap-1 px-3.5 pb-3.5 text-xs leading-relaxed text-muted-foreground sm:px-4">
                      {dependencies.length > 0 && (
                        <p>Requires {dependencies.join(", ")}</p>
                      )}
                      {module.requirements?.map((requirement) => (
                        <p key={requirement}>{requirement}</p>
                      ))}
                      {protectedModule && (
                        <p>Only administrators can change activation.</p>
                      )}
                    </div>
                  )}
                  <footer className="mt-auto flex min-h-12 items-center justify-between gap-2 border-t border-border bg-secondary/40 px-3.5 sm:px-4">
                    <span
                      className={cn(
                        "flex items-center gap-2 text-xs font-medium",
                        module.available
                          ? "text-success"
                          : module.enabled
                            ? "text-warning"
                            : "text-muted-foreground",
                      )}
                    >
                      <span
                        className="size-1.5 rounded-full bg-current"
                        aria-hidden
                      />
                      {module.available
                        ? "Active"
                        : module.enabled
                          ? "Dependency disabled"
                          : "Off"}
                    </span>
                    {settings && (
                      <Button asChild variant="ghost" size="sm">
                        <DashboardLink
                          href={settings}
                          aria-label={`Settings for ${module.name}`}
                        >
                          Settings <ChevronRight data-icon="inline-end" />
                        </DashboardLink>
                      </Button>
                    )}
                  </footer>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {!visible.length && (
        <p className="panel p-5 text-sm text-muted-foreground">
          No modules match this filter.
        </p>
      )}
      <DashboardConfirm
        open={Boolean(disabling)}
        setOpen={(open) => {
          if (!open) setDisabling(null);
        }}
        title={`Disable ${disabling?.name ?? "module"}?`}
        detail="Samy will stop running this feature in this server. Its settings will be available when you enable it again."
        action="Disable module"
        confirm={() => {
          if (disabling)
            void save({ target: "module", id: disabling.id, enabled: false });
        }}
      />
    </div>
  );
}
