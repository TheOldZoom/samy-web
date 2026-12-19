"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";
import { DashboardLink } from "../dashboard/link";

export function PublicChrome({ children }: { children: ReactNode }) {
  if (useIsDashboard()) return null;
  return children;
}

function useIsDashboard() {
  const pathname = usePathname();
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}

type PublicNavLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  dashboardLabel?: string;
};

export function PublicNavLink({
  children,
  dashboardLabel,
  ...props
}: PublicNavLinkProps) {
  const dashboard = useIsDashboard();
  const pathname = usePathname();
  const current =
    pathname === props.href ||
    (props.href !== "/" && pathname.startsWith(props.href + "/"));
  if (dashboard) {
    return (
      <DashboardLink {...props}>{dashboardLabel ?? children}</DashboardLink>
    );
  }
  return (
    <Link aria-current={current ? "page" : undefined} {...props}>
      {children}
    </Link>
  );
}
