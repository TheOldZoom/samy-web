import { useId, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/utils";

export const dashboardPanelPadding = "px-3.5 py-4 sm:px-5";

export function DashboardPageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "mb-6 flex flex-wrap items-start justify-between gap-3 px-0.5",
        className,
      )}
    >
      <div className="grid min-w-0 gap-2">
        <h1 className="text-3xl font-bold tracking-[-.05em] sm:text-4xl">
          {title}
        </h1>
        {description && (
          <div className="text-[15px] text-muted-foreground">{description}</div>
        )}
      </div>
      {actions}
    </header>
  );
}

type PanelHeaderProps = {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
};

export function DashboardPanelHeader({
  id,
  headingRef,
  title,
  description,
  actions,
}: PanelHeaderProps & {
  id: string;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-start justify-between gap-3 border-b border-border",
        dashboardPanelPadding,
      )}
    >
      <div className="min-w-0 space-y-1">
        <h2
          ref={headingRef}
          id={id}
          tabIndex={headingRef ? -1 : undefined}
          className="scroll-mt-24 text-xl font-semibold outline-none"
        >
          {title}
        </h2>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions}
    </header>
  );
}

export function DashboardPanel({
  title,
  description,
  actions,
  children,
  className,
  headingId,
}: PanelHeaderProps & {
  children: ReactNode;
  className?: string;
  headingId?: string;
}) {
  const generatedId = useId();
  const id = headingId ?? generatedId;

  return (
    <section className={cn("panel", className)} aria-labelledby={id}>
      <DashboardPanelHeader
        id={id}
        title={title}
        description={description}
        actions={actions}
      />
      <div className={cn("grid min-w-0 gap-4", dashboardPanelPadding)}>
        {children}
      </div>
    </section>
  );
}
