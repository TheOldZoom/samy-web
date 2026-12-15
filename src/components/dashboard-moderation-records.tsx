import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { botPrivate } from "@/lib/bot";
import {
  moderationRecordHref,
  type ModerationRecord,
  type ModerationRecordKind,
  type ModerationRecordPage,
} from "@/lib/dashboard-moderation-records";
import { DashboardLink, DashboardRetryButton } from "./dashboard-link";
import { DiscordAvatar } from "./discord-avatar";
import { DashboardModerationRecordSearch } from "./dashboard-moderation-record-search";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";

const dateFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function Identity({
  profile,
}: {
  profile: ModerationRecord["member"] | ModerationRecord["author"];
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      {profile.username ? (
        <DiscordAvatar
          user={{ ...profile, username: profile.username }}
          size={28}
        />
      ) : (
        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-border bg-secondary text-muted-foreground">
          <UserRound aria-hidden />
        </span>
      )}
      <span className="grid min-w-0 gap-0.5">
        <span
          className="truncate text-sm font-medium"
          title={profile.username ?? profile.id}
        >
          {profile.username ?? "Unknown user"}
        </span>
        {!profile.username && (
          <span className="truncate text-xs text-muted-foreground">
            {profile.id}
          </span>
        )}
      </span>
    </div>
  );
}

function RecordContent({
  content,
  kind,
}: {
  content: string;
  kind: ModerationRecordKind;
}) {
  if (content.length <= 240)
    return (
      <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">
        {content}
      </p>
    );

  const label = kind === "notes" ? "note" : "warning reason";
  return (
    <details className="text-sm">
      <summary className="cursor-pointer rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="line-clamp-2 [overflow-wrap:anywhere]">{content}</span>
        <span className="mt-1 block text-xs text-primary">
          Read full {label}
        </span>
      </summary>
      <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere]">
        {content}
      </p>
    </details>
  );
}

function RecordsTable({
  records,
  kind,
}: {
  records: ModerationRecord[];
  kind: ModerationRecordKind;
}) {
  const title = kind === "notes" ? "Member notes" : "Warnings";
  return (
    <Card className="overflow-hidden py-0">
      <Table aria-label={title} className="table-fixed">
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col" className="w-36 pl-3 sm:pl-4">
              Member
            </TableHead>
            <TableHead scope="col">
              {kind === "notes" ? "Note" : "Reason"}
            </TableHead>
            <TableHead scope="col" className="hidden w-40 lg:table-cell">
              {kind === "notes" ? "Added by" : "Moderator"}
            </TableHead>
            <TableHead scope="col" className="hidden w-28 sm:table-cell">
              Recorded{" "}
              <span className="text-xs text-muted-foreground">UTC</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => (
            <TableRow key={record.id}>
              <TableCell className="pl-3 sm:pl-4">
                <Identity profile={record.member} />
              </TableCell>
              <TableCell className="align-top">
                <RecordContent content={record.content} kind={kind} />
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                <Identity profile={record.author} />
              </TableCell>
              <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                <time dateTime={record.createdAt}>
                  {dateFormat.format(new Date(record.createdAt))}
                </time>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function recordQuery(search: string, page: string) {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (page) params.set("page", page);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export async function DashboardModerationRecords({
  guildId,
  userId,
  kind,
  search,
  page,
}: {
  guildId: string;
  userId: string;
  kind: ModerationRecordKind;
  search: string;
  page: string;
}) {
  const result = await botPrivate<{ data: ModerationRecordPage }>(
    `guilds/${guildId}/${kind}${recordQuery(search, page)}`,
    { headers: { "X-Samy-User-Id": userId } },
  );
  const href = moderationRecordHref(guildId, kind);
  const title = kind === "notes" ? "Notes unavailable" : "Warnings unavailable";

  if (!("data" in result.body) || result.status !== 200) {
    const denied = result.status === 403;
    const invalid = result.status === 400;
    return (
      <div className="grid gap-3">
        {invalid && (
          <DashboardModerationRecordSearch
            key={search}
            guildId={guildId}
            kind={kind}
            search={search}
          />
        )}
        <Alert>
          <ShieldAlert aria-hidden />
          <AlertTitle>
            {denied
              ? "Permission required"
              : invalid
                ? "Check your search"
                : title}
          </AlertTitle>
          <AlertDescription className="gap-2">
            {"error" in result.body
              ? result.body.error.message
              : "Try again in a moment."}
            {invalid && (
              <DashboardLink href={href} className="site-link">
                Back to the first page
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

  const {
    records,
    page: currentPage,
    previousPage,
    nextPage,
  } = result.body.data;
  return (
    <div className="grid gap-3">
      <DashboardModerationRecordSearch
        key={search}
        guildId={guildId}
        kind={kind}
        search={search}
      />
      {records.length ? (
        <RecordsTable records={records} kind={kind} />
      ) : (
        <Card className="grid justify-items-center gap-2 px-4 py-10 text-center">
          <BookOpen className="mb-1 size-5 text-muted-foreground" aria-hidden />
          <h2 className="font-semibold">
            {search || currentPage > 1
              ? "No matching records"
              : kind === "notes"
                ? "No notes recorded"
                : "No warnings recorded"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {search
              ? "Try a different Discord ID or search term."
              : kind === "notes"
                ? "Member notes added by moderators will appear here."
                : "Warnings issued by moderators will appear here."}
          </p>
        </Card>
      )}
      {(previousPage !== null || nextPage !== null) && (
        <nav aria-label={`${kind} pages`} className="flex flex-wrap gap-2">
          {previousPage !== null && (
            <Button asChild variant="outline" size="sm">
              <DashboardLink
                href={moderationRecordHref(guildId, kind, search, previousPage)}
                scroll={false}
              >
                <ArrowLeft data-icon="inline-start" /> Newer
              </DashboardLink>
            </Button>
          )}
          <span className="self-center text-sm text-muted-foreground">
            Page {currentPage}
          </span>
          {nextPage !== null && (
            <Button asChild variant="outline" size="sm" className="ml-auto">
              <DashboardLink
                href={moderationRecordHref(guildId, kind, search, nextPage)}
                scroll={false}
              >
                Older <ArrowRight data-icon="inline-end" />
              </DashboardLink>
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
