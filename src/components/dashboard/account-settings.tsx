"use client";

import {
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Headphones, Settings2, Shield } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AccountPreferences } from "./account-preferences";
import { MusicSettings } from "./music-settings";

const tabs = [
  { id: "preferences", label: "Preferences", icon: Settings2 },
  { id: "privacy", label: "Privacy", icon: Shield },
  { id: "music", label: "Music", icon: Headphones },
] as const;

type Tab = (typeof tabs)[number]["id"];

function subscribeToHistory(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener("hashchange", callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener("hashchange", callback);
  };
}

function tabFromLocation() {
  const url = new URL(window.location.href);
  if (url.hash === "#music") return "music";
  if (url.hash === "#profile-preferences") return "privacy";
  return url.searchParams.get("tab");
}

function isTab(value: string | null | undefined): value is Tab {
  return tabs.some(({ id }) => id === value);
}

export function AccountSettingsTabs({
  initialTab,
  profile,
  preferences,
  music,
}: {
  initialTab?: string;
  profile: ReactNode;
  preferences: Omit<ComponentProps<typeof AccountPreferences>, "section">;
  music: ComponentProps<typeof MusicSettings>;
}) {
  const [selected, setSelected] = useState<Tab | null>(null);
  const locationTab = useSyncExternalStore(
    subscribeToHistory,
    tabFromLocation,
    () => initialTab ?? null,
  );
  const tab = selected ?? (isTab(locationTab) ? locationTab : "preferences");

  function choose(value: string) {
    if (!isTab(value)) return;
    setSelected(value);
    const url = new URL(window.location.href);
    url.hash = "";
    if (value === "preferences") url.searchParams.delete("tab");
    else url.searchParams.set("tab", value);
    window.history.replaceState(null, "", url);
  }

  const tabLabel = tabs.find(({ id }) => id === tab)?.label;
  return (
    <Tabs
      value={tab}
      onValueChange={choose}
      className="grid min-w-0 gap-5 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-7"
    >
      <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
        <TabsList
          aria-label="Account settings sections"
          className="grid h-auto! w-full grid-cols-3 gap-1 border border-border bg-card p-1 lg:grid-cols-1"
        >
          {tabs.map(({ id, label, icon: Icon }) => (
            <TabsTrigger
              key={id}
              value={id}
              className="min-h-9 gap-1.5 px-1 text-xs sm:px-3 sm:text-sm lg:justify-start"
            >
              <Icon aria-hidden />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </aside>
      <div className="min-w-0" aria-label={tabLabel}>
        <TabsContent
          value="preferences"
          forceMount
          className="grid gap-5 data-[state=inactive]:hidden"
        >
          {profile}
          <AccountPreferences {...preferences} section="preferences" />
        </TabsContent>
        <TabsContent
          value="privacy"
          forceMount
          className="data-[state=inactive]:hidden"
        >
          <AccountPreferences {...preferences} section="privacy" />
        </TabsContent>
        <TabsContent
          value="music"
          forceMount
          className="data-[state=inactive]:hidden"
        >
          <MusicSettings {...music} active={tab === "music"} />
        </TabsContent>
      </div>
    </Tabs>
  );
}
