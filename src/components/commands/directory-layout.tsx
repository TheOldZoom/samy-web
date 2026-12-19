import type { ReactNode } from "react";

export function CommandDirectoryHeader({
  children,
  search,
}: {
  children: ReactNode;
  search?: ReactNode;
}) {
  return (
    <header className="grid grid-cols-1 items-end gap-5 border-b border-border pb-6 pt-10 sm:grid-cols-[minmax(0,1fr)_minmax(240px,0.8fr)] sm:gap-8 sm:pb-7 sm:pt-14 lg:grid-cols-[1fr_25rem]">
      <div className="min-w-0">{children}</div>
      {search}
    </header>
  );
}

export function CommandDirectoryLayout({
  sidebar,
  children,
}: {
  sidebar: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-5 pt-5 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-7 md:pt-7 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-9">
      <aside className="sticky top-[var(--header-offset)] z-20 min-w-0 bg-black/75 backdrop-blur-lg md:top-24 md:z-auto md:bg-transparent md:backdrop-blur-none">
        {sidebar}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
