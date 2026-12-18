import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ClipboardList,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { botPrivate } from "@/lib/bot";
import {
  caseQuery,
  type CasePage,
  type CaseProfile,
  type ModerationCase,
} from "@/lib/dashboard-cases";
import { DashboardCaseSearch } from "./dashboard-case-search";
import { DashboardLink, DashboardRetryButton } from "./dashboard-link";
import { DiscordAvatar } from "./discord-avatar";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";

const dayFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const timeFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});
const actionNames: Record<string, string> = {
  warn: "Warning",
  tempban: "Temporary ban",
  softban: "Softban",
  imute: "Image mute",
  rmute: "Reaction mute",
  iunmute: "Image unmute",
  runmute: "Reaction unmute",
  "lockdown-on": "Server lockdown",
  "lockdown-off": "Lift server lockdown",
  "say-message": "Bot message via /say",
  "website-message": "Bot message from website",
};

const serverCaseTypes = new Set([
  "lockdown-on",
  "lockdown-off",
  "say-message",
  "website-message",
]);

function isServerCase(record: ModerationCase) {
  return serverCaseTypes.has(record.type);
}

function CaseTarget({
  record,
  details = false,
}: {
  record: ModerationCase;
  details?: boolean;
}) {
  if (!isServerCase(record))
    return <Identity profile={record.user} details={details} />;

  return (
    <span className="flex items-center gap-2.5 font-medium">
      <span className="grid size-7 shrink-0 place-items-center rounded-full border border-border bg-secondary text-muted-foreground">
        <ShieldAlert className="size-3.5" aria-hidden />
      </span>
      Server
    </span>
  );
}

function durationLabel(ms: string) {
  const units = [
    ["day", 86_400_000n],
    ["hour", 3_600_000n],
    ["minute", 60_000n],
    ["second", 1_000n],
  ] as const;
  let remaining = BigInt(ms);
  const parts = [];
  for (const [unit, size] of units) {
    if (remaining < size) continue;
    parts.push(
      new Intl.NumberFormat("en", {
        style: "unit",
        unit,
        unitDisplay: "long",
      }).format(remaining / size),
    );
    remaining %= size;
  }
  return parts.length ? new Intl.ListFormat("en").format(parts) : `${ms} ms`;
}

function Identity({
  profile,
  details = false,
}: {
  profile: CaseProfile;
  details?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {profile.username ? (
        <DiscordAvatar
          user={{ ...profile, username: profile.username }}
          size={28}
        />
      ) : (
        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-border bg-secondary text-muted-foreground">
          <UserRound className="size-3.5" aria-hidden />
        </span>
      )}
      <span className="grid min-w-0 gap-0.5">
        <span
          className={details ? "break-all font-medium" : "truncate font-medium"}
          title={profile.username ?? profile.id}
        >
          {profile.username ?? "Unknown user"}
        </span>
        {(details || !profile.username) && (
          <span
            className={
              details
                ? "break-all text-xs text-muted-foreground"
                : "truncate text-xs text-muted-foreground"
            }
            title={profile.id}
          >
            {profile.id}
          </span>
        )}
      </span>
    </div>
  );
}

function CaseDetails({
  record,
  action,
}: {
  record: ModerationCase;
  action: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`View case #${record.number}`}
        >
          <ChevronRight aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-2xl bg-card">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>Case #{record.number}</DialogTitle>
          <DialogDescription>{action}</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-2 gap-4 text-sm [&_dt]:mb-1.5 [&_dt]:text-xs [&_dt]:text-muted-foreground">
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <dt>{isServerCase(record) ? "Target" : "User"}</dt>
            <dd>
              <CaseTarget record={record} details />
            </dd>
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <dt>Moderator</dt>
            <dd>
              <Identity profile={record.moderator} details />
            </dd>
          </div>
          <div>
            <dt>Recorded (UTC)</dt>
            <dd>
              <time dateTime={record.createdAt}>
                {timeFormat.format(new Date(record.createdAt))}
              </time>
            </dd>
          </div>
          {record.durationMs !== null && (
            <div>
              <dt>Duration</dt>
              <dd>{durationLabel(record.durationMs)}</dd>
            </div>
          )}
          {record.expiresAt && (
            <div>
              <dt>Scheduled expiration (UTC)</dt>
              <dd>
                <time dateTime={record.expiresAt}>
                  {timeFormat.format(new Date(record.expiresAt))}
                </time>
              </dd>
            </div>
          )}
          <div className="col-span-2 border-t border-border pt-3">
            <dt>Reason</dt>
            <dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">
              {record.reason}
            </dd>
          </div>
        </dl>
      </DialogContent>
    </Dialog>
  );
}

function CaseTable({ cases }: { cases: ModerationCase[] }) {
  return (
    <Card className="overflow-hidden py-0">
      <Table aria-label="Moderation cases" className="table-fixed">
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col" className="w-24 pl-3 sm:w-36 sm:pl-4">
              Case
            </TableHead>
            <TableHead scope="col">Target</TableHead>
            <TableHead scope="col" className="hidden lg:table-cell">
              Moderator
            </TableHead>
            <TableHead scope="col" className="hidden w-31 sm:table-cell">
              Recorded{" "}
              <span className="text-xs text-muted-foreground">UTC</span>
            </TableHead>
            <TableHead scope="col" className="w-12">
              <span className="sr-only">Details</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cases.map((record) => {
            const action =
              actionNames[record.type] ?? record.type.replaceAll("-", " ");
            return (
              <TableRow key={record.number}>
                <TableCell className="h-15 pl-3 sm:pl-4">
                  <div className="font-medium tabular-nums">
                    #{record.number}
                  </div>
                  <div
                    className="truncate text-xs capitalize text-muted-foreground"
                    title={action}
                  >
                    {action}
                  </div>
                </TableCell>
                <TableCell>
                  <CaseTarget record={record} />
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <Identity profile={record.moderator} />
                </TableCell>
                <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                  <time dateTime={record.createdAt}>
                    {dayFormat.format(new Date(record.createdAt))}
                  </time>
                </TableCell>
                <TableCell>
                  <CaseDetails record={record} action={action} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}

export async function DashboardCases({
  guildId,
  userId,
  href,
  search,
  before,
}: {
  guildId: string;
  userId: string;
  href: string;
  search: string;
  before: string;
}) {
  const result = await botPrivate<{ data: CasePage }>(
    `guilds/${guildId}/cases${caseQuery(search, before)}`,
    {
      headers: { "X-Samy-User-Id": userId },
    },
  );

  if (!("data" in result.body) || result.status !== 200) {
    const denied = result.status === 403;
    const invalid = result.status === 400;
    return (
      <div className="grid gap-3">
        {invalid && (
          <DashboardCaseSearch key={search} href={href} search={search} />
        )}
        <Alert>
          <ShieldAlert aria-hidden />
          <AlertTitle>
            {denied
              ? "Permission required"
              : invalid
                ? "Check your search"
                : "Cases unavailable"}
          </AlertTitle>
          <AlertDescription className="gap-2">
            {"error" in result.body
              ? result.body.error.message
              : "Try again in a moment."}
            {invalid && before && (
              <DashboardLink
                href={href + caseQuery(search)}
                className="site-link"
              >
                Back to first page
              </DashboardLink>
            )}
            {!denied && !invalid && result.status !== 404 && (
              <DashboardRetryButton />
            )}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const { cases, nextBefore } = result.body.data;
  return (
    <div className="grid gap-3">
      <DashboardCaseSearch key={search} href={href} search={search} />
      {cases.length ? (
        <CaseTable cases={cases} />
      ) : (
        <Card className="grid justify-items-center gap-2 px-4 py-10 text-center">
          <ClipboardList
            className="mb-1 size-5 text-muted-foreground"
            aria-hidden
          />
          <h2 className="font-semibold">
            {search || before ? "No matching cases" : "No cases recorded"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {search
              ? "Try a different case number, Discord ID, username or reason."
              : before
                ? "You’ve reached the end of the case log."
                : "Moderation actions recorded by Samy will appear here."}
          </p>
        </Card>
      )}
      {(before || nextBefore !== null) && (
        <nav aria-label="Case pages" className="flex flex-wrap gap-2">
          {before && (
            <Button asChild variant="outline" size="sm">
              <DashboardLink href={href + caseQuery(search)} scroll={false}>
                <ArrowLeft /> Newest cases
              </DashboardLink>
            </Button>
          )}
          {nextBefore !== null && (
            <Button asChild variant="outline" size="sm" className="ml-auto">
              <DashboardLink
                href={href + caseQuery(search, nextBefore)}
                scroll={false}
              >
                Older cases <ArrowRight />
              </DashboardLink>
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
