import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DashboardCases } from "@/components/dashboard-cases";
import { DashboardNotice } from "@/components/dashboard-shell";
import { DashboardCasesLoading } from "@/components/dashboard-skeletons";
import { sectionHref, sections } from "@/lib/dashboard";
import { maxCaseSearchLength } from "@/lib/dashboard-cases";
import { readDashboardSession } from "@/lib/dashboard-guild";

export const metadata: Metadata = { title: "Moderation cases" };

export default async function CasesPage({
  params,
  searchParams,
}: {
  params: Promise<{ guildId: string }>;
  searchParams: Promise<{ q?: string | string[]; before?: string | string[] }>;
}) {
  const [{ guildId }, auth, query] = await Promise.all([
    params,
    readDashboardSession(),
    searchParams,
  ]);
  if (!/^\d{15,22}$/.test(guildId)) notFound();
  const href = sectionHref(guildId, "cases");
  if (auth.status !== "signed-in") {
    return (
      <DashboardNotice
        title={
          auth.status === "expired"
            ? "Your Discord session expired"
            : "Moderation cases"
        }
        detail="Sign in with Discord to review moderation cases for this server."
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
      <Suspense
        key={JSON.stringify([guildId, search, before])}
        fallback={<DashboardCasesLoading />}
      >
        <DashboardCases
          guildId={guildId}
          userId={auth.session.user.id}
          href={href}
          search={search}
          before={before}
        />
      </Suspense>
    </main>
  );
}
