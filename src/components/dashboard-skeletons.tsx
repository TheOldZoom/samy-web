"use client";

import { usePathname } from "next/navigation";
import { sections, type Section } from "@/lib/dashboard";
import { Skeleton } from "./ui/skeleton";

function useLoadingSection(): Section {
  const segment = usePathname().split("/").at(3);
  return segment && Object.hasOwn(sections, segment)
    ? (segment as Section)
    : "overview";
}

function SettingsRows({
  count,
  switchRows = false,
}: {
  count: number;
  switchRows?: boolean;
}) {
  return (
    <div className="panel divide-y divide-border">
      {Array.from({ length: count }, (_, row) => (
        <div
          key={row}
          className="flex min-h-15 items-center gap-3 px-3 py-3 sm:px-4"
        >
          {!switchRows && (
            <Skeleton className="hidden size-8 shrink-0 rounded-lg min-[440px]:block" />
          )}
          <div className="grid min-w-0 flex-1 gap-2">
            <Skeleton className="h-4 w-33 max-w-full" />
            <Skeleton className="h-3 w-55 max-w-full" />
          </div>
          <Skeleton
            className={
              switchRows
                ? "h-5 w-9 shrink-0 rounded-full"
                : "h-5 w-17 shrink-0 rounded-full"
            }
          />
        </div>
      ))}
    </div>
  );
}

function SettingsCard({
  inputs,
  title = true,
}: {
  inputs: number;
  title?: boolean;
}) {
  return (
    <div className="panel grid gap-3 px-3.5 py-4 sm:px-5">
      {title && <Skeleton className="h-5 w-29" />}
      {Array.from({ length: inputs }, (_, field) => (
        <div key={field} className="grid gap-1.5">
          <Skeleton className="h-3.5 w-26" />
          <Skeleton className="h-11 w-full" />
        </div>
      ))}
      <Skeleton className="h-10 w-30" />
    </div>
  );
}

function SwitchFieldSkeleton() {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="grid flex-1 gap-2">
        <Skeleton className="h-4 w-36 max-w-full" />
        <Skeleton className="h-3 w-56 max-w-full" />
      </div>
      <Skeleton className="h-5 w-9 shrink-0 rounded-full" />
    </div>
  );
}

function SectionContent({ section }: { section: Section }) {
  switch (section) {
    case "general":
      return (
        <div className="grid gap-6">
          <div className="panel px-3 py-3 sm:px-4">
            <SwitchFieldSkeleton />
          </div>
          <div className="grid gap-3">
            <div className="grid gap-2">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <div className="panel divide-y divide-border">
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="flex min-h-18 items-center justify-between gap-4 px-3 py-3 sm:px-4"
                >
                  <div className="grid flex-1 gap-2">
                    <Skeleton className="h-4 w-36 max-w-full" />
                    <Skeleton className="h-3 w-64 max-w-full" />
                  </div>
                  <Skeleton
                    className={row === 0 ? "h-5 w-9 rounded-full" : "h-10 w-24"}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Skeleton className="h-10 w-20" />
              <Skeleton className="h-10 w-28" />
            </div>
          </div>
        </div>
      );
    case "logs":
      return <LogsSkeleton />;
    case "invites":
      return <InvitesSkeleton />;
    case "showcase":
      return (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)]">
          <SettingsCard inputs={2} />
          <div className="panel grid gap-3 overflow-hidden pb-4">
            <Skeleton className="h-22 rounded-none" />
            <Skeleton className="-mt-8 ml-4 size-12 rounded-xl" />
            <Skeleton className="ml-4 h-5 w-36" />
            <Skeleton className="ml-4 h-3 w-22" />
          </div>
        </div>
      );
    case "welcome-leave":
      return (
        <div className="grid gap-4">
          {[0, 1].map((event) => (
            <div key={event} className="panel px-3.5 py-4 sm:px-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <Skeleton className="h-5 w-34" />
                <Skeleton className="h-11 w-29" />
              </div>
              <SettingsRows count={1} />
            </div>
          ))}
        </div>
      );
    case "moderation":
      return (
        <div className="grid gap-4">
          <div className="grid gap-3 lg:grid-cols-2">
            <SettingsCard inputs={1} title={false} />
            <SettingsCard inputs={1} title={false} />
          </div>
          <SettingsCard inputs={2} />
        </div>
      );
    case "lockdown":
      return <LockdownSkeleton />;
    case "verification":
      return <VerificationSettingsSkeleton />;
    case "cases":
      return <CasesRows />;
    case "overview":
      return (
        <>
          <div className="panel flex items-center gap-3 p-4">
            <Skeleton className="size-10 shrink-0" />
            <div className="grid flex-1 gap-2">
              <Skeleton className="h-4 w-30 max-w-full" />
              <Skeleton className="h-3 w-19" />
            </div>
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <div className="my-4 grid grid-cols-3 gap-2 sm:gap-3">
            {[0, 1, 2].map((metric) => (
              <div
                key={metric}
                className="panel grid gap-1.5 px-3 py-3 sm:px-4"
              >
                <Skeleton className="h-6 w-10" />
                <Skeleton className="h-3 w-24 max-w-full" />
              </div>
            ))}
          </div>
          <div className="grid items-start gap-5 xl:grid-cols-[1fr_13rem]">
            <div>
              <Skeleton className="mb-3 h-5 w-29" />
              <SettingsRows count={5} />
            </div>
            <div className="panel grid gap-3 p-4">
              <Skeleton className="h-5 w-26" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          </div>
          <div className="mt-8 grid gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="grid gap-2">
                <Skeleton className="h-6 w-36" />
                <Skeleton className="h-4 w-64 max-w-full" />
              </div>
              <div className="flex gap-1">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-16" />
              </div>
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              {[0, 1, 2, 3].map((chart) => (
                <div
                  key={chart}
                  className="panel grid gap-4 px-3.5 py-4 sm:px-5"
                >
                  <div className="grid gap-2">
                    <Skeleton className="h-5 w-36" />
                    <Skeleton className="h-3 w-56 max-w-full" />
                  </div>
                  <Skeleton className="h-56 w-full rounded-md" />
                </div>
              ))}
            </div>
          </div>
        </>
      );
  }
}

function LogsSkeleton() {
  return (
    <div className="grid gap-4">
      <div className="panel grid gap-4 p-4">
        <div className="grid gap-1.5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-11 w-full" />
        </div>
        <SwitchFieldSkeleton />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((category) => (
          <div
            key={category}
            className="grid gap-2 border-t border-border pt-3"
          >
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-9 rounded-full" />
            </div>
            <div className="grid gap-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-11 w-full" />
            </div>
          </div>
        ))}
      </div>
      <div className="panel grid gap-5 p-4">
        {[0, 1].map((group) => (
          <div key={group} className="grid gap-2">
            <Skeleton className="h-4 w-32" />
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-7 w-24 rounded-full" />
              <Skeleton className="h-7 w-28 rounded-full" />
              <Skeleton className="h-8 w-32" />
            </div>
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Skeleton className="h-10 w-20" />
        <Skeleton className="h-10 w-28" />
      </div>
    </div>
  );
}

function LockdownSkeleton() {
  return (
    <div className="grid gap-4">
      <section className="panel grid gap-4 px-3.5 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid gap-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-1.5">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-3 w-full max-w-md" />
        </div>
      </section>
      <div className="grid min-w-0 items-start gap-3 lg:grid-cols-2">
        {[0, 1, 2].map((target) => (
          <div
            key={target}
            className="panel grid min-w-0 gap-3 px-3.5 py-4 sm:px-5"
          >
            <Skeleton className="h-5 w-28" />
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-7 w-24 rounded-full" />
              <Skeleton className="h-7 w-32 rounded-full" />
              <Skeleton className="h-8 w-28" />
            </div>
            <Skeleton className="h-3 w-40" />
          </div>
        ))}
      </div>
    </div>
  );
}

function InvitesSkeleton() {
  return (
    <div className="grid gap-4">
      {[0, 1].map((card) => (
        <div key={card} className="panel grid gap-3 px-3.5 py-4 sm:px-5">
          <Skeleton className="h-5 w-36" />
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between gap-4 border-t border-border pt-3"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Skeleton className="size-7 shrink-0 rounded-full" />
                <Skeleton className="h-4 w-28 max-w-full" />
              </div>
              <Skeleton className="h-3 w-32 max-w-[40%]" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function VerificationSettingsSkeleton() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel grid gap-4 px-3.5 py-4 sm:px-5">
          <SwitchFieldSkeleton />
          <div className="grid gap-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-11 w-full" />
          </div>
          <Skeleton className="h-10 w-44" />
          <div className="grid gap-1.5">
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-11 w-full" />
          </div>
          <Skeleton className="h-4 w-full max-w-prose" />
        </div>
        <div className="panel grid gap-4 px-3.5 py-4 sm:px-5">
          {[0, 1].map((risk) => (
            <div key={risk} className="grid gap-3">
              <SwitchFieldSkeleton />
              <div className="grid gap-1.5">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-10 w-full" />
              </div>
              {risk === 1 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[0, 1].map((field) => (
                    <Skeleton key={field} className="h-10 w-full" />
                  ))}
                </div>
              )}
            </div>
          ))}
          <Skeleton className="h-3 w-full max-w-prose" />
        </div>
      </div>
      <div className="grid gap-3">
        <div className="grid gap-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full max-w-xl" />
        </div>
        {[0, 1, 2].map((flag) => (
          <div
            key={flag}
            className="panel flex flex-wrap items-center justify-between gap-3 px-3.5 py-4 sm:px-5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <div className="grid gap-2">
                <Skeleton className="h-4 w-40 max-w-full" />
                <Skeleton className="h-3 w-56 max-w-full" />
              </div>
            </div>
            <Skeleton className="h-9 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

function CasesRows() {
  return (
    <div className="grid gap-3" aria-hidden>
      <div className="flex gap-2">
        <Skeleton className="h-11 min-w-0 flex-1 sm:max-w-sm" />
        <Skeleton className="h-11 w-18" />
      </div>
      <div className="panel divide-y divide-border">
        <div className="grid h-10 grid-cols-[5rem_1fr] items-center gap-2 bg-muted/40 px-3 sm:grid-cols-[8rem_1fr_6rem] sm:px-4 lg:grid-cols-[8rem_1fr_1fr_6rem]">
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-3 w-9" />
          <Skeleton className="hidden h-3 w-14 lg:block" />
          <Skeleton className="hidden h-3 w-14 sm:block" />
        </div>
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="grid h-15 grid-cols-[5rem_1fr_2rem] items-center gap-2 px-3 sm:grid-cols-[8rem_1fr_6rem_2rem] sm:px-4 lg:grid-cols-[8rem_1fr_1fr_6rem_2rem]"
          >
            <div className="grid gap-1.5">
              <Skeleton className="h-3.5 w-9" />
              <Skeleton className="h-3 w-14" />
            </div>
            <div className="flex min-w-0 items-center gap-2.5">
              <Skeleton className="size-7 shrink-0 rounded-full" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
              <Skeleton className="size-7 shrink-0 rounded-full" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="hidden h-3 w-17 sm:block" />
            <Skeleton className="size-5 justify-self-center" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardCasesLoading() {
  return (
    <div aria-busy="true" data-page-skeleton="cases">
      <p className="sr-only" role="status">
        Loading moderation cases
      </p>
      <CasesRows />
    </div>
  );
}

export function DashboardSectionLoading({ section }: { section: Section }) {
  return (
    <main
      id="workspace-content"
      aria-busy="true"
      data-page-skeleton={section}
      className="min-w-0 pb-16"
    >
      <p className="sr-only" role="status">
        Loading {sections[section].label}
      </p>
      <div aria-hidden>
        <div className="mb-6 grid gap-2 px-0.5">
          <Skeleton className="h-10 w-48 max-w-full" />
          <Skeleton className="h-4 w-83 max-w-[90%]" />
        </div>
        <SectionContent section={section} />
      </div>
    </main>
  );
}

export function DashboardGuildLoading() {
  const section = useLoadingSection();
  return (
    <div className="site-container block items-start gap-6 pt-7 md:flex lg:gap-8">
      <div
        aria-hidden
        className="panel sticky top-(--dashboard-mobile-navbar-height) z-30 mb-4 flex h-12 items-center justify-between rounded-lg px-3 md:hidden"
      >
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-4" />
          <Skeleton className="h-4 w-23" />
        </div>
        <Skeleton className="h-4 w-23" />
      </div>
      <aside
        aria-hidden
        className="panel hidden w-58 shrink-0 gap-4 p-3 md:grid"
      >
        <Skeleton className="h-7 w-24" />
        <div className="flex items-center gap-2.5 px-1">
          <Skeleton className="size-10 shrink-0" />
          <div className="grid gap-2">
            <Skeleton className="h-4 w-25" />
            <Skeleton className="h-3 w-17" />
          </div>
        </div>
        <Skeleton className="h-8 w-full" />
        <div className="grid gap-1 border-t border-border pt-3">
          {Object.keys(sections).map((name) => (
            <div key={name} className="flex h-10 items-center gap-2 px-2">
              <Skeleton className="size-4" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <DashboardSectionLoading section={section} />
      </div>
    </div>
  );
}

export function DashboardPickerLoading() {
  return (
    <main
      id="workspace-content"
      aria-busy="true"
      data-page-skeleton="server picker"
      className="site-container pb-16 pt-12 sm:pt-16"
    >
      <p className="sr-only" role="status">
        Loading your servers
      </p>
      <div aria-hidden>
        <Skeleton className="h-10 w-49 sm:h-12 sm:w-60" />
        <Skeleton className="mb-7 mt-2 h-4 w-83 max-w-full" />
        <div className="mb-6 flex items-center gap-2.5">
          <Skeleton className="h-11 min-w-0 max-w-md flex-1" />
          <Skeleton className="h-11 w-29 shrink-0" />
        </div>
        <Skeleton className="mb-3 h-5 w-28" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((server) => (
            <div key={server} className="panel grid gap-4 p-4">
              <div className="flex items-center gap-3">
                <Skeleton className="size-11 rounded-md" />
                <Skeleton className="h-4 w-29" />
              </div>
              <Skeleton className="h-8 w-20" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

export function DashboardLogsLoading() {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">
        Loading server log settings
      </p>
      <LogsSkeleton />
    </div>
  );
}

export function DashboardInvitesLoading() {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">
        Loading invite activity
      </p>
      <InvitesSkeleton />
    </div>
  );
}

export function AccountSettingsLoading() {
  return (
    <main
      id="workspace-content"
      aria-busy="true"
      data-page-skeleton="account-settings"
      className="site-container pb-16 pt-12 outline-none sm:pt-16"
    >
      <p className="sr-only" role="status">
        Loading account settings
      </p>
      <div aria-hidden>
        <Skeleton className="mb-6 h-10 w-52" />
        <div className="panel grid max-w-lg gap-4 p-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-48" />
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 rounded-full" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="panel mt-4 grid max-w-lg gap-4 p-6">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-10 w-32" />
        </div>
      </div>
    </main>
  );
}
