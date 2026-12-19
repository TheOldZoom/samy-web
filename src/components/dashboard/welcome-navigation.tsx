"use client";

import { DoorOpen, Hand, Mail, Sparkles } from "lucide-react";
import { welcomeSettingsHref, type WelcomeView } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import { DashboardLink } from "./link";

const views = [
  { id: "welcome", label: "Welcome", icon: Hand },
  { id: "leave", label: "Leave", icon: DoorOpen },
  { id: "welcome-dms", label: "Welcome DMs", icon: Mail },
  { id: "boost-thanks", label: "Boost Thanks", icon: Sparkles },
] as const;

export function DashboardWelcomeNavigation({
  guildId,
  active,
}: {
  guildId: string;
  active: WelcomeView;
}) {
  return (
    <nav
      aria-label="Welcome and leave settings"
      className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1.5 sm:flex sm:w-fit sm:flex-wrap"
    >
      {views.map(({ id, label, icon: Icon }) => (
        <DashboardLink
          key={id}
          href={welcomeSettingsHref(guildId, id)}
          scroll={false}
          aria-current={active === id ? "page" : undefined}
          className={cn(
            "flex min-h-10 min-w-0 items-center gap-2 rounded-lg px-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring sm:px-3",
            active === id
              ? "bg-accent text-foreground"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          <Icon className="size-4 shrink-0" aria-hidden />
          {label}
        </DashboardLink>
      ))}
    </nav>
  );
}
