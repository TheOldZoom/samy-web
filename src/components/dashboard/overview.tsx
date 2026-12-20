"use client";

import Counter from "@/components/ui/counter";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  Clock3,
  ExternalLink,
  MessageSquare,
  ShieldAlert,
  Terminal,
  UsersRound,
} from "lucide-react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  sectionHref,
  sections,
  type GuildData,
  type Section,
} from "@/lib/dashboard";
import {
  chartBuckets,
  formatCount,
  formatDate,
  formatMinutes,
  type AnalyticsSummary,
  type Grain,
} from "@/lib/dashboard-analytics";
import { OverviewAnalyticsLoading } from "./skeletons";
import { DashboardPageHeader } from "./panel";
import { DashboardLink } from "./link";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";
import {
  ChartContainer,
  ChartTooltipContent,
  type ChartConfig,
} from "../ui/chart";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Separator } from "../ui/separator";
import { Skeleton } from "../ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group";

const ranges = [7, 30, 90, 180, 365, 730];
const count = (value: number) => formatCount.format(value);
const minutes = (value: number) => formatMinutes.format(value);
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const chartConfig = {
  messages: { label: "Messages", color: "var(--chart-activity)" },
  joins: { label: "Joins", color: "var(--chart-members)" },
  leaves: { label: "Leaves", color: "var(--chart-moderation)" },
  voiceMinutes: { label: "Voice minutes per day", color: "var(--chart-voice)" },
  moderationActions: {
    label: "Moderation actions",
    color: "var(--chart-moderation)",
  },
  deletedMessages: {
    label: "Message deletions",
    color: "var(--chart-activity)",
  },
} satisfies ChartConfig;

type Series = keyof typeof chartConfig;

const views = {
  Messages: { title: "Message activity", series: ["messages"], shape: "area" },
  Members: {
    title: "Member movement",
    series: ["joins", "leaves"],
    shape: "bar",
  },
  Voice: {
    title: "Voice minutes per day",
    series: ["voiceMinutes"],
    shape: "area",
  },
  Moderation: {
    title: "Moderation activity",
    series: ["moderationActions", "deletedMessages"],
    shape: "bar",
  },
} as const satisfies Record<
  string,
  { title: string; series: readonly Series[]; shape: "area" | "bar" }
>;

type View = keyof typeof views;

export function DashboardOverview({ data }: { data: GuildData }) {
  const { guild, config } = data;
  return (
    <main
      id="workspace-content"
      tabIndex={-1}
      className="@container min-w-0 pb-16 outline-none"
    >
      <div className="grid gap-8">
        <DashboardPageHeader
          title="Overview"
          className="mb-0"
          description={
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="max-w-full truncate">{guild.name}</span>
              <span className="inline-flex items-center gap-1.5">
                <UsersRound aria-hidden className="size-4" />
                <Counter value={guild.memberCount} /> members
              </span>
              {config.lockdownActive && (
                <Badge variant="destructive">Lockdown active</Badge>
              )}
            </div>
          }
          actions={
            <Button asChild variant="outline" size="sm">
              <a
                href={`https://discord.com/channels/${guild.id}`}
                target="_blank"
                rel="noreferrer"
              >
                Open in Discord <ExternalLink data-icon="inline-end" />
              </a>
            </Button>
          }
        />
        <ServerAnalytics guildId={guild.id} enabled={config.analyticsEnabled} />
        <div className="grid items-start gap-4 @min-[46rem]:grid-cols-2">
          <Configuration data={data} />
          <RecentServerLogs guildId={guild.id} />
        </div>
      </div>
    </main>
  );
}

function ServerAnalytics({
  guildId,
  enabled,
}: {
  guildId: string;
  enabled: boolean;
}) {
  const [range, setRange] = useState("30d");
  const [view, setView] = useState<View>("Messages");
  const [reload, setReload] = useState(0);
  const requestKey = `${guildId}:${range}:${reload}`;
  const [result, setResult] = useState<{
    key: string;
    data?: AnalyticsSummary;
    error?: string;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/dashboard/guilds/${guildId}/analytics-summary?range=${range}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok || !body.data)
          throw new Error(
            body.error?.message || "Could not load server analytics.",
          );
        if (!body.data.totals)
          throw new Error(
            "The bot API needs to be updated before it can serve the new analytics.",
          );
        if (!controller.signal.aborted)
          setResult({ key: requestKey, data: body.data });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setResult({
            key: requestKey,
            error:
              error instanceof Error
                ? error.message
                : "Could not load server analytics.",
          });
      });
    return () => controller.abort();
  }, [guildId, range, requestKey]);

  const current = result?.key === requestKey ? result : undefined;
  const summary = current?.data;
  const collectionOff = !(summary?.enabled ?? enabled);
  const noData = summary?.firstRecordedDate === null;
  return (
    <section aria-labelledby="server-activity" className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="server-activity" className="text-xl font-semibold">
            Server activity
          </h2>
          {summary && (
            <p className="mt-1 text-sm text-muted-foreground">
              <time dateTime={summary.fromDate}>
                {formatDate(summary.fromDate)}
              </time>
              {summary.fromDate !== summary.endDate && (
                <>
                  {" "}
                  to{" "}
                  <time dateTime={summary.endDate}>
                    {formatDate(summary.endDate)}
                  </time>
                </>
              )}{" "}
              <span>(UTC)</span>
            </p>
          )}
        </div>
        <Select value={range} onValueChange={setRange}>
          <SelectTrigger
            aria-label="Analytics date range"
            className="w-54 max-w-full"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {ranges.map((days) => (
                <SelectItem key={days} value={`${days}d`}>
                  Last {count(days)} days
                </SelectItem>
              ))}
              <SelectItem value="all">All history</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      {collectionOff && (
        <Alert>
          <ChartNoAxesCombined />
          <AlertTitle>Analytics collection is paused</AlertTitle>
          <AlertDescription>
            <p>
              You can still view saved history. Enable analytics in General to
              collect new activity.
            </p>
            <DashboardLink href={sectionHref(guildId, "general")}>
              Open General settings
            </DashboardLink>
          </AlertDescription>
        </Alert>
      )}
      {current?.error ? (
        <Alert variant="destructive">
          <ShieldAlert />
          <AlertTitle>Analytics unavailable</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{current.error}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReload(reload + 1)}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : !summary ? (
        <OverviewAnalyticsLoading />
      ) : (
        <>
          <ActivityTotals summary={summary} />
          {summary.chartFromDate > summary.fromDate && (
            <p className="text-sm text-muted-foreground">
              The chart shows activity from {formatDate(summary.chartFromDate)}.
              Totals and rankings include all saved history.
            </p>
          )}
          <div className="grid min-w-0 gap-4 @min-[52rem]:grid-cols-[minmax(0,1fr)_15rem]">
            <ActivityChart summary={summary} view={view} setView={setView} />
            <ActivityBreakdown summary={summary} />
          </div>
          {!noData && <ActivityRankings guildId={guildId} summary={summary} />}
        </>
      )}
    </section>
  );
}

function ActivityTotals({ summary }: { summary: AnalyticsSummary }) {
  const totals = summary.totals;
  const net = totals.joins - totals.leaves;
  const NetIcon =
    net < 0 ? ArrowDownRight : net > 0 ? ArrowUpRight : UsersRound;
  const cards = [
    {
      label: "Messages sent",
      value: <Counter value={totals.messages} />,
      icon: MessageSquare,
      detail: `${count(totals.messageAuthors)} unique ${totals.messageAuthors === 1 ? "author" : "authors"}`,
    },
    {
      label: "Net member change",
      value: <Counter value={net} format={{ signDisplay: "exceptZero" }} />,
      icon: NetIcon,
      detail: `${count(totals.joins)} joined, ${count(totals.leaves)} left`,
    },
    {
      label: "Voice minutes",
      value: (
        <Counter
          value={totals.voiceSeconds / 60}
          format={{ maximumFractionDigits: 1 }}
        />
      ),
      icon: Clock3,
      detail: `${count(totals.voiceJoins)} voice ${totals.voiceJoins === 1 ? "join" : "joins"}`,
    },
    {
      label: "Commands used",
      value: <Counter value={totals.commands} />,
      icon: Terminal,
      detail: summary.topCommands[0]
        ? `Top command /${summary.topCommands[0].command}`
        : "No commands recorded",
    },
  ];

  return (
    <Card className="py-0">
      <CardContent className="px-0">
        <dl className="grid grid-cols-2 divide-border @min-[37rem]:grid-cols-4">
          {cards.map(({ label, value, icon: Icon, detail }) => (
            <div
              key={label}
              className="grid min-w-0 gap-1 border-border px-4 py-4 odd:border-r nth-[-n+2]:border-b @min-[37rem]:border-b-0 @min-[37rem]:border-r @min-[37rem]:last:border-r-0"
            >
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm">
                <Icon className="size-4 shrink-0" aria-hidden /> {label}
              </dt>
              <dd className="break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
                {value}
              </dd>
              <dd
                className="truncate text-xs text-muted-foreground"
                title={detail}
              >
                {detail}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function ActivityChart({
  summary,
  view,
  setView,
}: {
  summary: AnalyticsSummary;
  view: View;
  setView: (view: View) => void;
}) {
  const gradientId = useId().replace(/:/g, "");
  const grain: Grain =
    summary.days > 180 ? "month" : summary.days > 45 ? "week" : "day";
  const buckets = useMemo(() => chartBuckets(summary, grain), [summary, grain]);
  const { title, series, shape } = views[view];
  const keys: readonly Series[] = series;
  const hasActivity = buckets.some((bucket) =>
    keys.some((key) => bucket[key] > 0),
  );
  const description =
    grain === "day"
      ? "Daily totals"
      : grain === "week"
        ? "Weekly totals"
        : "Monthly totals";
  const config = Object.fromEntries(keys.map((key) => [key, chartConfig[key]]));

  return (
    <Card className="min-w-0">
      <CardHeader className="px-4 sm:px-6">
        <CardTitle>
          <h3 className="text-lg">{title}</h3>
        </CardTitle>
        <CardDescription>
          {view === "Voice" && grain !== "day"
            ? `Daily average by ${grain}`
            : description}
        </CardDescription>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={1}
          className="mt-2 grid w-full grid-cols-2 sm:flex sm:w-fit"
          aria-label="Activity chart"
          value={view}
          onValueChange={(value) => {
            if (Object.hasOwn(views, value)) setView(value as View);
          }}
        >
          {(Object.keys(views) as View[]).map((name) => (
            <ToggleGroupItem key={name} value={name}>
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardHeader>
      <CardContent className="min-w-0 px-4 sm:px-6">
        {hasActivity ? (
          <ChartContainer config={config} className="h-58 sm:h-67">
            <ComposedChart
              accessibilityLayer
              data={buckets}
              margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={`var(--color-${keys[0]})`}
                    stopOpacity={0.34}
                  />
                  <stop
                    offset="100%"
                    stopColor={`var(--color-${keys[0]})`}
                    stopOpacity={0.015}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="start"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                minTickGap={22}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                tickFormatter={(day: string) =>
                  formatDate(day, grain === "month" ? "month" : "short")
                }
              />
              <YAxis
                width={42}
                axisLine={false}
                tickLine={false}
                tickMargin={5}
                allowDecimals={view === "Voice"}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                tickFormatter={(value: number) => compact.format(value)}
              />
              <Tooltip
                cursor={{ stroke: "var(--muted-foreground)", opacity: 0.4 }}
                content={
                  <ChartTooltipContent
                    config={config}
                    valueFormatter={(value) =>
                      view === "Voice"
                        ? `${minutes(Number(value))} min`
                        : count(Number(value))
                    }
                    labelFormatter={(value) => {
                      const start = String(value);
                      const end = buckets.find(
                        (bucket) => bucket.start === start,
                      )?.end;
                      return end && end !== start
                        ? `${formatDate(start)} to ${formatDate(end)}`
                        : formatDate(start);
                    }}
                  />
                }
              />
              {keys.map((key) =>
                shape === "area" && buckets.length > 1 ? (
                  <Area
                    key={key}
                    dataKey={key}
                    type="monotone"
                    stroke={`var(--color-${key})`}
                    strokeWidth={2}
                    fill={`url(#${gradientId})`}
                    dot={false}
                    activeDot={{ r: 4 }}
                    isAnimationActive={false}
                  />
                ) : (
                  <Bar
                    key={key}
                    dataKey={key}
                    fill={`var(--color-${key})`}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={30}
                    isAnimationActive={false}
                  />
                ),
              )}
            </ComposedChart>
          </ChartContainer>
        ) : (
          <div className="grid min-h-58 place-items-center rounded-lg border border-dashed border-border px-4 sm:min-h-67">
            <div className="flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
              <ChartNoAxesCombined className="size-5" aria-hidden />
              {summary.firstRecordedDate
                ? "No activity for this chart in the selected range."
                : "No server activity recorded in this range."}
            </div>
          </div>
        )}
      </CardContent>
      {hasActivity && (
        <CardFooter className="flex-wrap gap-x-5 gap-y-2 px-4 sm:px-6">
          {keys.map((key) => (
            <span
              key={key}
              className="flex items-center gap-2 text-xs text-muted-foreground"
            >
              <span
                className="size-2 rounded-sm"
                aria-hidden
                style={{ background: chartConfig[key].color }}
              />
              {chartConfig[key].label}
            </span>
          ))}
          {view === "Voice" && (
            <span className="text-xs text-muted-foreground">
              Time is counted on the day a session ends.
            </span>
          )}
        </CardFooter>
      )}
    </Card>
  );
}

function ActivityBreakdown({ summary }: { summary: AnalyticsSummary }) {
  const totals = summary.totals;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>Activity breakdown</h3>
        </CardTitle>
        <CardDescription>Totals for the selected range</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-2.5 text-sm">
          {[
            ["Invite joins", totals.inviteJoins],
            ["Verifications", totals.verifications],
            ["Moderation actions", totals.moderationActions],
            ["Messages deleted", totals.deletedMessages],
          ].map(([label, total]) => (
            <div
              key={label}
              className="flex items-baseline justify-between gap-3"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium tabular-nums">
                <Counter value={Number(total)} />
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-3">
        <Separator />
        <p className="text-xs text-muted-foreground">
          {summary.firstRecordedDate ? (
            <>
              First activity in this range on{" "}
              <time dateTime={summary.firstRecordedDate}>
                {formatDate(summary.firstRecordedDate)}
              </time>
              .
            </>
          ) : (
            "No activity has been recorded in this range."
          )}
        </p>
      </CardFooter>
    </Card>
  );
}

type RankingItem = {
  id: string;
  label: string;
  value: React.ReactNode;
  href?: string;
};

function ActivityRankings({
  guildId,
  summary,
}: {
  guildId: string;
  summary: AnalyticsSummary;
}) {
  const channelLink = (id: string) =>
    `https://discord.com/channels/${guildId}/${id}`;
  return (
    <div className="grid gap-4 @min-[42rem]:grid-cols-2">
      <Ranking
        title="Text channels"
        unit="Messages"
        items={summary.topChannels.map((row) => ({
          id: row.channelId,
          label: row.channelName ? `#${row.channelName}` : row.channelId,
          href: channelLink(row.channelId),
          value: <Counter value={row.count} />,
        }))}
      />
      <Ranking
        title="Voice channels"
        unit="Minutes"
        items={summary.topVoiceChannels.map((row) => ({
          id: row.channelId,
          label: row.channelName ?? row.channelId,
          href: channelLink(row.channelId),
          value: (
            <Counter
              value={row.seconds / 60}
              format={{ maximumFractionDigits: 1 }}
            />
          ),
        }))}
      />
      <Ranking
        title="Top commands"
        unit="Uses"
        items={summary.topCommands.map((row) => ({
          id: row.command,
          label: `/${row.command}`,
          value: <Counter value={row.count} />,
        }))}
      />
      <Ranking
        title="Top inviters"
        unit="Joins"
        items={summary.topInviters.map((row) => ({
          id: row.userId,
          label: row.displayName ?? row.userId,
          href: `https://discord.com/users/${row.userId}`,
          value: <Counter value={row.count} />,
        }))}
      />
    </div>
  );
}

function Ranking({
  title,
  unit,
  items,
}: {
  title: string;
  unit: string;
  items: RankingItem[];
}) {
  return (
    <Card className="min-w-0 gap-3">
      <CardHeader>
        <CardTitle>
          <h3>{title}</h3>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length ? (
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="w-24 text-right">{unit}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.slice(0, 5).map(({ id, label, href, value }) => (
                <TableRow key={id}>
                  <TableCell>
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        title={label}
                        className="block truncate underline-offset-4 hover:underline"
                      >
                        {label}
                      </a>
                    ) : (
                      <span className="block truncate" title={label}>
                        {label}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {value}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="text-sm text-muted-foreground">No activity recorded.</p>
        )}
      </CardContent>
    </Card>
  );
}

function SettingsLink({
  guildId,
  section,
  children,
}: {
  guildId: string;
  section: Section;
  children: ReactNode;
}) {
  return (
    <Button asChild variant="ghost" size="sm" className="justify-start px-0">
      <DashboardLink href={sectionHref(guildId, section)}>
        {children} <ArrowRight data-icon="inline-end" />
      </DashboardLink>
    </Button>
  );
}

function Configuration({ data }: { data: GuildData }) {
  const { guild, config, channels, roles } = data;
  const messageConfigs = [...config.welcome, ...config.leave];
  const messageIssues = messageConfigs.flatMap(({ channelId, message }) => {
    const channel = channels.find(({ id }) => id === channelId);
    if (!channel) return ["A configured message channel is missing."];
    if (channel.canSend === false)
      return [`Samy can’t send messages in #${channel.name}.`];
    if (channel.canEmbed === false && /\{embed\}/i.test(message))
      return [`Samy needs Embed Links in #${channel.name}.`];
    return [];
  });
  const moderation = config.moderation;
  const configuredRoles = [
    moderation.imageMuteRoleId,
    moderation.reactionMuteRoleId,
    moderation.jailRoleId,
  ].filter(Boolean);
  const invalidRoles = configuredRoles.filter(
    (id) => !roles.some((role) => role.id === id && role.editable !== false),
  );
  const missingJail = Boolean(
    moderation.jailChannelId &&
    !channels.some(({ id }) => id === moderation.jailChannelId),
  );
  const moderationIssue =
    data.moderationBlocker ||
    (invalidRoles.length || missingJail
      ? "Check the configured roles and jail channel."
      : null);
  const lockdownChannels = data.lockdownChannels ?? channels;
  const lockdownIssue =
    config.lockdownChannels.some(
      (id) =>
        !lockdownChannels.some(
          (channel) =>
            channel.id === id &&
            (!("canManage" in channel) || channel.canManage !== false),
        ),
    ) ||
    config.lockdownRoles.some((id) => !roles.some((role) => role.id === id)) ||
    config.lockdownCategories?.some(
      (id) => !data.categories?.some((category) => category.id === id),
    ) ||
    (!config.lockdownChannels.length &&
      !config.lockdownCategories?.length &&
      config.lockdownRoles.length > 0);
  const rows: Array<{ section: Section; detail: string; issue?: boolean }> = [
    {
      section: "welcome-leave",
      detail:
        [...new Set(messageIssues)].join(" ") ||
        `${count(config.welcome.length)} welcome, ${count(config.leave.length)} leave`,
      issue: messageIssues.length > 0,
    },
    {
      section: "moderation",
      detail: moderationIssue ?? `${configuredRoles.length} of 3 roles set`,
      issue: Boolean(moderationIssue),
    },
    {
      section: "verification",
      detail: config.verification.enabled ? "Enabled" : "Off",
    },
    {
      section: "lockdown",
      detail: lockdownIssue
        ? "Check the selected channels, categories, and roles."
        : config.lockdownActive
          ? "Active"
          : "Inactive",
      issue: lockdownIssue,
    },
  ];

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>
          <h2>Configuration</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {rows.map(({ section, detail, issue }) => {
            const { icon: Icon, label } = sections[section];
            return (
              <li key={section}>
                <DashboardLink
                  href={sectionHref(guild.id, section)}
                  className="flex min-w-0 items-start gap-3 rounded-md py-2.5 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Icon
                    aria-hidden
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  />
                  <div className="min-w-0 flex-1 text-sm">
                    <span className="font-medium">{label}</span>
                    <p className="mt-0.5 wrap-anywhere text-muted-foreground">
                      {detail}
                    </p>
                  </div>
                  {issue ? (
                    <ShieldAlert
                      aria-label="Needs attention"
                      className="mt-0.5 size-4 shrink-0 text-warning"
                    />
                  ) : (
                    <ArrowRight
                      aria-hidden
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                  )}
                </DashboardLink>
              </li>
            );
          })}
        </ul>
      </CardContent>
      <CardFooter>
        <SettingsLink guildId={guild.id} section="general">
          Manage general settings
        </SettingsLink>
      </CardFooter>
    </Card>
  );
}

function RecentServerLogs({ guildId }: { guildId: string }) {
  type Log = { id: string; title: string; createdAt: string };
  const [result, setResult] = useState<{ items?: Log[]; error?: string }>();

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/dashboard/guilds/${guildId}/log-activity?page=1&limit=6`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok || !body.data)
          throw new Error(
            body.error?.message || "Could not load recent server logs.",
          );
        if (!controller.signal.aborted) setResult({ items: body.data.items });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setResult({
            error:
              error instanceof Error
                ? error.message
                : "Could not load recent server logs.",
          });
      });
    return () => controller.abort();
  }, [guildId]);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>
          <h2>Recent server logs</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!result ? (
          <div aria-busy="true" className="grid gap-3">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-5 w-full" />
            ))}
          </div>
        ) : result.error ? (
          <Alert variant="destructive">
            <AlertDescription>{result.error}</AlertDescription>
          </Alert>
        ) : result.items?.length ? (
          <ul className="divide-y divide-border">
            {result.items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 text-sm"
              >
                <span className="min-w-0 wrap-anywhere font-medium">
                  {item.title}
                </span>
                <time
                  dateTime={item.createdAt}
                  className="text-xs text-muted-foreground"
                >
                  {new Date(item.createdAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            No recent server logs.
          </p>
        )}
      </CardContent>
      <CardFooter>
        <SettingsLink guildId={guildId} section="logs">
          Manage server logs
        </SettingsLink>
      </CardFooter>
    </Card>
  );
}
