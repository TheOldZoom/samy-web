import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DashboardCases } from "@/components/dashboard-cases";
import { DashboardModerationRecords } from "@/components/dashboard-moderation-records";
import { DashboardNotice } from "@/components/dashboard-shell";
import { DashboardCasesLoading } from "@/components/dashboard-skeletons";
import { DashboardLink } from "@/components/dashboard-link";
import { Button } from "@/components/ui/button";
import { sectionHref, sections } from "@/lib/dashboard";
import { maxCaseSearchLength } from "@/lib/dashboard-cases";
import { moderationRecordHref } from "@/lib/dashboard-moderation-records";
import { readDashboardSession } from "@/lib/dashboard-guild";

export const metadata: Metadata = { title: "Moderation records" };

const recordViews = [
  { value: "cases", label: "Cases" },
  { value: "warnings", label: "Warnings" },
  { value: "notes", label: "Notes" },
] as const;

export default async function CasesPage({
  params,
  searchParams,
}: {
  params: Promise<{ guildId: string }>;
  searchParams: Promise<{
    view?: string | string[];
    q?: string | string[];
    before?: string | string[];
    page?: string | string[];
  }>;
}) {
  const [{ guildId }, auth, query] = await Promise.all([
    params,
    readDashboardSession(),
    searchParams,
  ]);
  if (!/^\d{15,22}$/.test(guildId)) notFound();
  const href = sectionHref(guildId, "cases");
  const view =
    query.view === "warnings" || query.view === "notes" ? query.view : "cases";
  if (auth.status !== "signed-in") {
    return (
      <DashboardNotice
        title={
          auth.status === "expired"
            ? "Your Discord session expired"
            : sections.cases.label
        }
        detail="Sign in with Discord to review moderation records for this server."
        signIn={href}
      />
    );
  }
  const search =
    typeof query.q === "string"
      ? query.q.trim().slice(0, maxCaseSearchLength + 1)
      : "";
  const before =
    typeof query.before === "string" ? query.before.slice(0, 11) : "";

  return (
    <main
      id="workspace-content"
      className="min-w-0 pb-16 outline-none"
      tabIndex={-1}
    >
      <header className="mb-6 grid gap-2 px-0.5">
        <h1 className="text-4xl font-bold tracking-[-.05em]">
          {sections.cases.label}
        </h1>
        <p className="text-[15px] text-muted-foreground">
          {sections.cases.detail}
        </p>
      </header>
      <nav
        aria-label="Moderation record type"
        className="mb-4 flex flex-wrap gap-1 border-b border-border pb-3"
      >
        {recordViews.map(({ value, label }) => (
          <Button
            asChild
            key={value}
            size="sm"
            variant={view === value ? "default" : "outline"}
          >
            <DashboardLink
              href={
                value === "cases" ? href : moderationRecordHref(guildId, value)
              }
              aria-current={view === value ? "page" : undefined}
            >
              {label}
            </DashboardLink>
          </Button>
        ))}
      </nav>
      <Suspense
        key={JSON.stringify([guildId, view, search, before, query.page])}
        fallback={<DashboardCasesLoading />}
      >
        {view === "cases" ? (
          <DashboardCases
            guildId={guildId}
            userId={auth.session.user.id}
            href={href}
            search={search}
            before={before}
          />
        ) : (
          <DashboardModerationRecords
            guildId={guildId}
            userId={auth.session.user.id}
            kind={view}
            search={search}
            page={
              typeof query.page === "string" && /^\d{1,4}$/.test(query.page)
                ? query.page
                : query.page
                  ? "invalid"
                  : ""
            }
          />
        )}
      </Suspense>
    </main>
  );
}
