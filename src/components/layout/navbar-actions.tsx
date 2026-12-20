"use client";

import { useEffect, useState } from "react";
import {
  ChevronDown,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Settings,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Session } from "@/lib/auth";
import { DiscordAvatar } from "../discord/avatar";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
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
import { useDashboardNavigationGuard } from "../dashboard/navigation-guard";
import { PublicNavLink } from "./public-chrome";
import { SamyLogo } from "./samy-logo";
import { FaDiscord } from "react-icons/fa";

function AccountMenu({
  user,
  mobile = false,
  open,
  onOpenChange,
  onNavigate,
}: {
  user: Session["user"];
  mobile?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onNavigate?: () => void;
}) {
  const allowNavigation = useDashboardNavigationGuard();
  const itemClassName = mobile ? "min-h-11 px-3" : undefined;

  return (
    <DropdownMenu modal={!mobile} open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        {mobile ? (
          <Button
            type="button"
            variant="outline"
            className="h-12 w-full justify-start gap-3 px-3"
            aria-label={`Account menu for ${user.username}`}
          >
            <DiscordAvatar user={user} size={32} />
            <span className="min-w-0 flex-1 truncate text-left">
              {user.username}
            </span>
            <ChevronDown
              data-icon="inline-end"
              className="text-muted-foreground"
            />
          </Button>
        ) : (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className="rounded-full"
            aria-label="Account menu"
          >
            <DiscordAvatar user={user} size={26} />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={mobile ? "top" : "bottom"}
        align={mobile ? "start" : "end"}
        sideOffset={mobile ? 8 : 4}
        className={
          mobile
            ? "w-(--radix-dropdown-menu-trigger-width) max-w-(--radix-dropdown-menu-content-available-width)"
            : "min-w-44"
        }
      >
        {!mobile && <DropdownMenuLabel>{user.username}</DropdownMenuLabel>}
        <DropdownMenuGroup>
          <DropdownMenuItem asChild className={itemClassName}>
            <PublicNavLink href="/dashboard" onNavigate={onNavigate}>
              <LayoutGrid /> Your servers
            </PublicNavLink>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className={itemClassName}>
            <PublicNavLink
              href="/profile"
              prefetch={false}
              onNavigate={onNavigate}
            >
              <UserRound /> Your profile
            </PublicNavLink>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className={itemClassName}>
            <PublicNavLink href="/dashboard/settings" onNavigate={onNavigate}>
              <Settings /> Account settings
            </PublicNavLink>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <form
            action="/api/auth/logout"
            method="post"
            onSubmit={(event) => {
              const form = event.currentTarget;
              const resume = () => {
                // The account menu can close while confirmation is open.
                if (form.isConnected) form.submit();
                else {
                  const submission = document.createElement("form");
                  submission.action = form.action;
                  submission.method = form.method;
                  submission.hidden = true;
                  document.body.append(submission);
                  submission.submit();
                }
              };
              if (!allowNavigation(resume)) event.preventDefault();
            }}
          >
            <DropdownMenuItem asChild className={itemClassName}>
              <Button
                variant="ghost"
                size="sm"
                type="submit"
                className="w-full justify-start"
              >
                <LogOut data-icon="inline-start" /> Sign out
              </Button>
            </DropdownMenuItem>
          </form>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function NavbarActions({
  links,
  dashboard,
}: {
  links: Array<{ href: string; label: string; icon: LucideIcon }>;
  dashboard: boolean;
}) {
  const [user, setUser] = useState<Session["user"] | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [navigationOpen, setNavigationOpen] = useState(false);

  useEffect(() => {
    let controller: AbortController;
    async function loadSession() {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      try {
        const response = await fetch("/api/auth/session", {
          cache: "no-store",
          signal: request.signal,
        });
        const session = response.ok ? await response.json() : null;
        if (!request.signal.aborted) setUser(session?.user ?? null);
      } catch {
        if (!request.signal.aborted) setUser(null);
      }
    }
    function refreshRestoredPage(event: PageTransitionEvent) {
      if (event.persisted) {
        setAccountOpen(false);
        void loadSession();
      }
    }
    void loadSession();
    window.addEventListener("pageshow", refreshRestoredPage);
    return () => {
      controller?.abort();
      window.removeEventListener("pageshow", refreshRestoredPage);
    };
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) setNavigationOpen(false);
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  const closeNavigation = () => setNavigationOpen(false);

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {user ? (
        <AccountMenu
          user={user}
          open={accountOpen}
          onOpenChange={setAccountOpen}
        />
      ) : (
        <Button
          asChild
          size="sm"
          variant="ghost"
          className="hidden px-1.5 min-[360px]:inline-flex sm:px-3"
        >
          <a href="/api/auth/login">Log in</a>
        </Button>
      )}
      {!dashboard && (
        <Button
          asChild
          size="sm"
          className="rounded-[10px] px-2.5 text-[12px] sm:px-3 sm:text-sm"
        >
          <a href="/invite">
            <FaDiscord
              data-icon="inline-start"
              className="hidden min-[430px]:block"
            />{" "}
            Add to Discord
          </a>
        </Button>
      )}
      <Sheet open={navigationOpen} onOpenChange={setNavigationOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon-lg"
            className="md:hidden"
            aria-label="Open site navigation"
          >
            <Menu />
          </Button>
        </SheetTrigger>
        <SheetContent fullScreen showCloseButton={false}>
          <SheetHeader className="shrink-0 flex-row items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2.5">
              <SamyLogo />
              <SheetTitle className="text-base">Samy</SheetTitle>
            </div>
            <SheetDescription className="sr-only">
              Site navigation
            </SheetDescription>
            <SheetClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close site navigation"
              >
                <X />
              </Button>
            </SheetClose>
          </SheetHeader>
          <nav
            aria-label="Mobile navigation"
            className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-3 py-3"
          >
            {links.map(({ href, label, icon: Icon }) => (
              <Button
                key={href}
                asChild
                variant="ghost"
                className="h-12 w-full justify-start gap-3 px-3 text-muted-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground aria-[current=page]:ring-1 aria-[current=page]:ring-border aria-[current=page]:ring-inset"
              >
                <PublicNavLink href={href} onNavigate={closeNavigation}>
                  <Icon data-icon="inline-start" /> {label}
                </PublicNavLink>
              </Button>
            ))}
          </nav>
          <SheetFooter className="shrink-0 gap-2 border-t border-border px-4 py-3">
            {user ? (
              <AccountMenu user={user} mobile onNavigate={closeNavigation} />
            ) : (
              <Button
                asChild
                variant="ghost"
                className="w-full justify-start gap-3 px-2 text-muted-foreground"
              >
                <a href="/api/auth/login" onClick={closeNavigation}>
                  <LogIn data-icon="inline-start" /> Log in
                </a>
              </Button>
            )}
            {!dashboard && (
              <SheetClose asChild>
                <Button asChild className="w-full">
                  <a href="/invite">
                    <FaDiscord data-icon="inline-start" /> Add to Discord
                  </a>
                </Button>
              </SheetClose>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
