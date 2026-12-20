"use client";

import Counter from "@/components/ui/counter";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useSelectedLayoutSegment } from "next/navigation";
import { ArrowLeft, PanelLeft, Server, X } from "lucide-react";
import {
  sectionHref,
  sectionCategories,
  sections,
  type GuildData,
  type Section,
} from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import { DashboardServerSwitcher } from "./server-switcher";
import { DashboardLink } from "./link";
import { Button } from "../ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../ui/sheet";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "../ui/sidebar";

function SettingsNav({
  guildId,
  active,
  onNavigate,
  mobile = false,
}: {
  guildId: string;
  active: Section;
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  const categoryOrder = Object.entries(sectionCategories).sort(
    ([, a], [, b]) => a.order - b.order,
  );

  return (
    <nav aria-label="Server settings">
      {categoryOrder.map(([categoryKey, category]) => {
        const categorySections = Object.entries(sections)
          .filter(([, section]) => section.category === categoryKey)
          .map(
            ([key, value]) =>
              [key, value] as [Section, (typeof sections)[Section]],
          );

        if (categorySections.length === 0) return null;

        return (
          <SidebarGroup key={categoryKey}>
            <SidebarGroupLabel>{category.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {categorySections.map(([key, { label, icon: Icon }]) => (
                  <SidebarMenuItem key={key}>
                    <SidebarMenuButton
                      asChild
                      isActive={active === key}
                      className={cn(
                        "h-10",
                        mobile &&
                          "h-12 gap-3 rounded-lg px-3 text-muted-foreground data-[active=true]:ring-1 data-[active=true]:ring-border data-[active=true]:ring-inset",
                      )}
                    >
                      <DashboardLink
                        href={sectionHref(guildId, key)}
                        aria-current={active === key ? "page" : undefined}
                        onNavigate={onNavigate}
                      >
                        <Icon aria-hidden /> {label}
                      </DashboardLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        );
      })}
    </nav>
  );
}

export function GuildIdentity({ guild }: { guild: GuildData["guild"] }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 [&_div]:min-w-0 [&_strong]:block [&_strong]:truncate [&_p]:text-sm [&_p]:text-muted-foreground">
      {guild.icon ? (
        <Image
          src={guild.icon}
          alt=""
          width={42}
          height={42}
          className="size-10 shrink-0 rounded-md border border-border object-cover"
          unoptimized
        />
      ) : (
        <span className="size-10 shrink-0 rounded-md border border-border object-cover grid place-items-center bg-secondary text-muted-foreground">
          <Server size={19} aria-hidden />
        </span>
      )}
      <div>
        <strong>{guild.name}</strong>
        <p>
          <Counter value={guild.memberCount} /> members
        </p>
      </div>
    </div>
  );
}

function ServerNavigation({
  guild,
  section,
}: {
  guild: GuildData["guild"];
  section: Section;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [docked, setDocked] = useState(false);
  const settingsBar = useRef<HTMLDivElement>(null);
  const dockMarker = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) setDrawerOpen(false);
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    const marker = dockMarker.current;
    const bar = settingsBar.current;
    if (!marker || !bar) return;

    const mobile = window.matchMedia("(width < 48rem)");
    const wideMobile = window.matchMedia("(width >= 40rem)");
    let observer: IntersectionObserver | undefined;

    const watchDocking = () => {
      observer?.disconnect();
      if (!mobile.matches) {
        setDocked(false);
        return;
      }
      const top = getComputedStyle(bar).top;
      observer = new IntersectionObserver(
        ([entry]) => {
          setDocked(
            Boolean(
              entry.rootBounds &&
              entry.boundingClientRect.bottom <= entry.rootBounds.top,
            ),
          );
        },
        { rootMargin: `-${top} 0px 0px 0px` },
      );
      observer.observe(marker);
    };

    watchDocking();
    mobile.addEventListener("change", watchDocking);
    wideMobile.addEventListener("change", watchDocking);
    return () => {
      observer?.disconnect();
      mobile.removeEventListener("change", watchDocking);
      wideMobile.removeEventListener("change", watchDocking);
    };
  }, []);

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <>
      <Sidebar
        collapsible="none"
        className="sticky top-23 hidden max-h-[calc(100vh-9rem)] overflow-y-auto rounded-xl border border-sidebar-border p-3 shadow-[var(--panel-shadow)] md:flex"
      >
        <SidebarHeader className="gap-4 p-1 pb-4">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="w-fit text-muted-foreground"
          >
            <DashboardLink href="/dashboard">
              <ArrowLeft data-icon="inline-start" /> All servers
            </DashboardLink>
          </Button>
          <GuildIdentity guild={guild} />
          <DashboardServerSwitcher guildId={guild.id} section={section} />
        </SidebarHeader>
        <SidebarContent className="border-t border-sidebar-border pt-3">
          <SettingsNav guildId={guild.id} active={section} />
        </SidebarContent>
      </Sidebar>
      <div ref={dockMarker} aria-hidden className="-mb-px h-px md:hidden" />
      <div
        ref={settingsBar}
        data-mobile-server-settings
        data-docked={docked}
        className="sticky top-(--dashboard-mobile-navbar-height) z-30 mb-4 md:hidden"
      >
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="lg"
              data-docked={docked}
              className="h-(--dashboard-mobile-settings-height) w-full justify-start gap-2.5 bg-card px-3 data-[docked=true]:rounded-t-none data-[docked=true]:rounded-b-[16px] data-[docked=true]:border-t-0 data-[docked=true]:hover:bg-card"
              aria-label="Server settings"
            >
              <PanelLeft data-icon="inline-start" />
              <span>Server settings</span>
              <span className="ml-auto min-w-0 truncate pl-2 font-medium text-muted-foreground">
                {guild.name}
              </span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" fullScreen showCloseButton={false}>
            <SheetHeader className="shrink-0 flex-row items-center justify-between gap-2 px-4 pt-4 pb-2">
              <SheetTitle className="sr-only">Server settings</SheetTitle>
              <SheetDescription className="sr-only">
                Switch servers or open a settings section.
              </SheetDescription>
              <GuildIdentity guild={guild} />
              <SheetClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close server settings"
                >
                  <X />
                </Button>
              </SheetClose>
            </SheetHeader>
            <div className="shrink-0 border-b border-border px-4 pt-2 pb-4">
              <DashboardServerSwitcher
                guildId={guild.id}
                section={section}
                onNavigate={closeDrawer}
                className="h-11 px-3"
              />
            </div>
            <SidebarContent className="overscroll-contain max-h-[calc(100vh-14rem)] overflow-y-auto px-3 py-3">
              <SettingsNav
                guildId={guild.id}
                active={section}
                onNavigate={closeDrawer}
                mobile
              />
            </SidebarContent>
            <SheetFooter className="shrink-0 border-t border-border px-3 py-2">
              <Button
                asChild
                variant="ghost"
                className="w-full justify-start px-3 text-muted-foreground"
              >
                <DashboardLink href="/dashboard" onNavigate={closeDrawer}>
                  <ArrowLeft data-icon="inline-start" /> All servers
                </DashboardLink>
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}

export function DashboardGuildFrame({
  guild,
  children,
}: {
  guild: GuildData["guild"];
  children: ReactNode;
}) {
  const segment = useSelectedLayoutSegment();
  const section =
    segment && Object.hasOwn(sections, segment)
      ? (segment as Section)
      : "overview";

  return (
    <SidebarProvider
      open
      data-dashboard-guild
      className="site-container block min-h-0 items-start gap-6 pt-7 md:flex lg:gap-8"
      style={{ "--sidebar-width": "14.5rem" } as React.CSSProperties}
    >
      <ServerNavigation guild={guild} section={section} />
      <div className="min-w-0 flex-1">{children}</div>
    </SidebarProvider>
  );
}
