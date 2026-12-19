import type { ReactNode } from "react";
import {
  CommandDirectoryHeader,
  CommandDirectoryLayout,
} from "../commands/directory-layout";
import { Skeleton } from "../ui/skeleton";

function LoadingRegion({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div aria-busy="true" data-page-skeleton={label} className={className}>
      <p className="sr-only" role="status">
        Loading {label}
      </p>
      <div aria-hidden>{children}</div>
    </div>
  );
}

export function HomeCommunitySkeleton() {
  return (
    <LoadingRegion
      label="Samy communities"
      className="mt-[56px] pb-2 sm:mt-[96px] lg:mt-[104px]"
    >
      <div className="grid justify-items-center gap-6 sm:gap-8">
        <Skeleton className="h-[18px] w-4/5 max-w-90" />
        <div className="flex flex-wrap justify-center gap-x-7 gap-y-4">
          {[0, 1].map((item) => (
            <div key={item} className="flex min-h-16 items-center gap-3.5">
              <Skeleton className="size-11 shrink-0 rounded-full sm:size-[52px]" />
              <div className="grid gap-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3 w-15" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}

export function CommandsSkeleton() {
  return (
    <LoadingRegion label="commands">
      <CommandDirectoryHeader
        search={<Skeleton className="h-12 w-full rounded-[14px]" />}
      >
        <Skeleton className="mb-4 size-10 rounded-[12px] sm:mb-5" />
        <Skeleton className="h-9 w-44 sm:h-10" />
        <Skeleton className="mt-2 h-4 w-72 max-w-full" />
      </CommandDirectoryHeader>
      <CommandDirectoryLayout
        sidebar={
          <>
            <Skeleton className="mb-2 ml-2 hidden h-3 w-17 md:block" />
            <div className="flex gap-1.5 overflow-hidden py-1 md:grid md:py-0">
              {Array.from({ length: 5 }, (_, index) => (
                <div
                  key={index}
                  className="flex h-10 min-w-25 items-center gap-2 px-2 md:h-11"
                >
                  <Skeleton className="size-7 shrink-0 rounded-lg" />
                  <Skeleton className="h-3 w-[min(12vw,4rem)]" />
                  <Skeleton className="ml-auto hidden h-3 w-5 md:block" />
                </div>
              ))}
            </div>
          </>
        }
      >
        <div className="mb-4 flex items-center gap-3 sm:mb-5">
          <Skeleton className="size-10 rounded-[12px]" />
          <div className="grid gap-2">
            <Skeleton className="h-4 w-33" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        <div className="grid gap-2.5">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="flex min-h-15 items-center gap-3 rounded-[16px] border border-border bg-card px-4 sm:px-5"
            >
              <Skeleton className="h-3.5 w-23 shrink-0" />
              <Skeleton className="ml-auto h-3 w-24 max-w-[32%]" />
              <Skeleton className="size-3.5 shrink-0" />
            </div>
          ))}
        </div>
      </CommandDirectoryLayout>
    </LoadingRegion>
  );
}

export function ServersSkeleton() {
  return (
    <LoadingRegion label="servers">
      <div className="panel mb-6 flex gap-2 p-4">
        <Skeleton className="h-11 min-w-0 flex-1" />
        <Skeleton className="h-11 w-21" />
      </div>
      <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
        <Skeleton className="h-5 w-27" />
        <Skeleton className="h-10 w-35 rounded-lg" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((card) => (
          <div key={card} className="panel overflow-hidden">
            <Skeleton className="h-22 rounded-none sm:h-26" />
            <div className="relative grid gap-2 px-5 pb-4">
              <Skeleton className="-mt-6 mb-1 size-12 rounded-xl border-2 border-card" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export function BuilderSkeleton() {
  return (
    <LoadingRegion label="message builder" className="pb-20 lg:pb-14">
      <div className="panel mb-4 flex flex-wrap items-center gap-2.5 px-3 py-2.5 sm:px-4">
        <Skeleton className="h-4 w-31" />
        <Skeleton className="h-9 w-43" />
        <Skeleton className="hidden h-8 w-26 sm:ml-auto sm:block" />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,.88fr)]">
        <div className="panel">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-9 w-30" />
          </div>
          <div className="grid gap-5 px-4 py-5 sm:px-5">
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {[0, 1, 2].map((mode) => (
                <Skeleton key={mode} className="h-12" />
              ))}
            </div>
            <div className="grid gap-2">
              <Skeleton className="h-3.5 w-33" />
              <Skeleton className="h-24 w-full" />
            </div>
            <div className="grid gap-2 border-t border-border pt-5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
        <div className="hidden gap-3 lg:grid">
          <div className="panel grid gap-4 p-5">
            <Skeleton className="h-5 w-30" />
            <div className="grid gap-3 rounded-md border border-border bg-black/60 p-4">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-16 w-[85%]" />
            </div>
          </div>
          <div className="panel grid gap-3 p-5">
            <Skeleton className="h-5 w-39" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-4 w-38" />
            <Skeleton className="h-11 w-40" />
          </div>
        </div>
      </div>
      <div className="fixed inset-x-5 bottom-4 z-20 mx-auto grid max-w-[425px] grid-cols-2 gap-1 rounded-[15px] border border-border bg-popover p-1.5 lg:hidden">
        <Skeleton className="h-11" />
        <Skeleton className="h-11" />
      </div>
    </LoadingRegion>
  );
}

export function StatusSkeleton() {
  return (
    <LoadingRegion label="service status">
      <div className="panel grid gap-4 px-6 py-5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-5 rounded-full" />
          <Skeleton className="h-5 w-45 max-w-full" />
        </div>
        <div className="border-t border-border pt-4">
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
      </div>
      <div className="mt-4 grid gap-3 min-[450px]:grid-cols-3">
        {[0, 1, 2].map((metric) => (
          <div key={metric} className="panel grid gap-3 p-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-17" />
          </div>
        ))}
      </div>
      <Skeleton className="mb-4 mt-10 h-5 w-18" />
      <div className="panel grid max-w-sm gap-3 p-4">
        <div className="flex justify-between">
          <Skeleton className="h-4 w-18" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        {[0, 1, 2, 3].map((metric) => (
          <div
            key={metric}
            className="flex justify-between border-t border-border pt-2"
          >
            <Skeleton className="h-3 w-26" />
            <Skeleton className="h-3 w-12" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
