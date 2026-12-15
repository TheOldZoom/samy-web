"use client";

import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  BookOpen,
  SquarePen,
  Terminal,
  UsersRound,
} from "lucide-react";
import { NavbarActions } from "./navbar-actions";
import { PublicNavLink } from "./public-chrome";
import { SamyLogo } from "./samy-logo";
import { cn } from "@/lib/utils";

const links = [
  { href: "/commands", label: "Commands", icon: Terminal },
  { href: "/docs", label: "Docs", icon: BookOpen },
  { href: "/servers", label: "Servers", icon: UsersRound },
  { href: "/builder", label: "Builder", icon: SquarePen },
  { href: "/status", label: "Status", icon: Activity },
];

export function SiteNavbar() {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const docs = pathname === "/docs" || pathname.startsWith("/docs/");
  const dashboard =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const inline = docs || dashboard;

  return (
    <header
      className={cn(
        "sticky top-0 z-40",
        dashboard && "max-md:h-(--dashboard-mobile-navbar-height)",
        docs && "border-b border-border bg-background/95",
      )}
    >
      <div
        className={cn(
          "site-container",
          docs ? "max-w-[88rem] px-4 sm:px-5" : "pt-3 sm:pt-4 md:max-lg:px-4",
          dashboard && "max-md:pt-(--mobile-navbar-inset)",
        )}
      >
        <motion.div
          data-dashboard-navbar={dashboard ? "" : undefined}
          initial={!inline ? { y: -8, opacity: 0 } : false}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: reduced ? 0 : 0.28, ease: "easeOut" }}
          className={cn(
            "mx-auto flex min-h-12 items-center justify-between gap-2 motion-reduce:transform-none! motion-reduce:opacity-100!",
            docs && "h-[var(--header-offset)] max-h-15",
            dashboard &&
              "max-md:h-(--mobile-navbar-card-height) max-md:min-h-0",
            !docs &&
              "rounded-[16px] border border-border bg-card/90 px-2 py-1.5 shadow-[var(--panel-shadow)] backdrop-blur-xl sm:px-3",
            !inline && pathname !== "/commands" && "max-w-[51rem]",
          )}
        >
          <PublicNavLink
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-md px-1.5 text-base font-bold tracking-tight"
          >
            <SamyLogo preload />
            Samy
          </PublicNavLink>
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-0.5 md:flex"
          >
            {links.map(({ href, label, icon: Icon }) => (
              <PublicNavLink
                key={href}
                href={href}
                className="flex items-center gap-1 rounded-md px-1.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:bg-white/[.06] aria-[current=page]:text-foreground lg:gap-1.5 lg:px-3"
              >
                <Icon className="size-3.5 shrink-0" aria-hidden /> {label}
              </PublicNavLink>
            ))}
          </nav>
          <NavbarActions links={links} dashboard={dashboard} />
        </motion.div>
      </div>
    </header>
  );
}
