"use client";

import Counter from "@/components/ui/counter";
import { useState, useTransition } from "react";
import Image from "next/image";
import { DashboardPageHeader } from "./panel";
import { DashboardLink } from "./link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CircleHelp,
  RefreshCw,
  Search,
  PawPrint,
  Server,
} from "lucide-react";
import { Button } from "../ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Alert, AlertDescription } from "../ui/alert";
import { cn } from "@/lib/utils";
import type { Installation } from "@/lib/dashboard";

export function DashboardServerPicker({
  servers,
}: {
  servers: Array<{
    id: string;
    name: string;
    icon: string | null;
    banner: string | null;
    memberCount: number;
    installation: Installation;
  }>;
}) {
  const [query, setQuery] = useState("");
  const [checking, startTransition] = useTransition();
  const router = useRouter();
  const visible = servers.filter((server) =>
    server.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const unknown = servers.some((server) => server.installation === "unknown");

  return (
    <main
      id="workspace-content"
      className="site-container pb-16 pt-12 outline-none sm:pt-16"
      tabIndex={-1}
    >
      <DashboardPageHeader
        title="Your servers"
        description="Choose a Discord server where you have Manage Server access."
      />
      {servers.length ? (
        <>
          <div className="mb-5 flex items-center gap-2.5">
            <label className="relative min-w-0 max-w-md flex-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label="Search servers"
                placeholder="Search servers"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="pl-10"
              />
            </label>
            <Button
              type="button"
              variant="outline"
              disabled={checking}
              onClick={() => startTransition(() => router.refresh())}
            >
              <RefreshCw
                aria-hidden
                data-icon="inline-start"
                className={checking ? "motion-safe:animate-spin" : undefined}
              />{" "}
              {checking ? "Checking…" : "Check again"}
            </Button>
          </div>
          {unknown && (
            <Alert role="status" className="mb-5 border-border">
              <CircleHelp aria-hidden className="text-warning" />
              <AlertDescription>
                Samy couldn’t confirm installation for some servers. Check again
                in a moment.
              </AlertDescription>
            </Alert>
          )}
          {(
            [
              ["installed", "Samy installed"],
              ["uninstalled", "Available to invite"],
              ["unknown", "Installation unconfirmed"],
            ] as const
          ).map(([group, label]) => {
            const entries = visible.filter(
              ({ installation }) => installation === group,
            );
            if (!entries.length) return null;
            return (
              <section className="mt-6 grid gap-3" key={group}>
                <h2 className="text-lg font-semibold">{label}</h2>
                <ul
                  className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                  aria-busy={checking}
                >
                  {entries.map(
                    ({ id, name, icon, banner, memberCount, installation }) => (
                      <li
                        key={id}
                        data-installation={installation}
                        className="min-w-0"
                      >
                        <Card
                          className={cn(
                            "h-full gap-0 overflow-hidden border-border py-0 shadow-[var(--panel-shadow)]",
                          )}
                        >
                          <div className="relative h-22 border-b border-border bg-[radial-gradient(ellipse_at_bottom_left,#ffffff18,transparent_72%)] sm:h-26">
                            {banner && (
                              <Image
                                src={
                                  banner.startsWith("http")
                                    ? banner
                                    : `https://cdn.discordapp.com/banners/${id}/${banner}.png?size=600`
                                }
                                alt=""
                                fill
                                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                className="object-cover"
                                unoptimized
                              />
                            )}
                            {installation === "uninstalled" && (
                              <div
                                aria-hidden
                                className="absolute inset-0 bg-black/35"
                              />
                            )}
                          </div>
                          <CardHeader
                            className={cn(
                              "gap-2 px-4 pb-3",
                              installation === "uninstalled" && "opacity-60",
                            )}
                          >
                            <div className="relative -mt-6 flex items-end">
                              {icon ? (
                                <Image
                                  src={`https://cdn.discordapp.com/icons/${id}/${icon}.png?size=96`}
                                  width={48}
                                  height={48}
                                  alt=""
                                  className="size-12 shrink-0 rounded-xl border-2 border-card bg-secondary object-cover"
                                  unoptimized
                                />
                              ) : (
                                <span className="grid size-12 shrink-0 place-items-center rounded-xl border-2 border-card bg-secondary text-muted-foreground">
                                  <Server size={20} aria-hidden />
                                </span>
                              )}
                            </div>
                            <CardTitle className="wrap-anywhere text-lg leading-snug">
                              {name}
                            </CardTitle>
                            {installation === "installed" && (
                              <p className="text-sm text-muted-foreground">
                                <Counter value={memberCount} /> members
                              </p>
                            )}
                          </CardHeader>
                          <CardContent
                            className={cn(
                              "grid flex-1 content-start px-4 pb-4",
                              installation === "uninstalled" && "opacity-60",
                            )}
                          >
                            {installation !== "installed" && (
                              <p className="text-sm text-muted-foreground">
                                {memberCount > 0 ? (
                                  <>
                                    <Counter value={memberCount} /> members
                                  </>
                                ) : (
                                  "Member count unavailable"
                                )}
                              </p>
                            )}
                          </CardContent>
                          <CardFooter className="border-t border-border p-4">
                            {installation === "installed" && (
                              <Button asChild size="sm">
                                <DashboardLink
                                  href={`/dashboard/${id}`}
                                  aria-label={`Manage ${name}`}
                                >
                                  Manage <ArrowRight data-icon="inline-end" />
                                </DashboardLink>
                              </Button>
                            )}
                            {installation === "uninstalled" && (
                              <Button asChild size="sm" variant="outline">
                                <a
                                  href={`/invite?guild=${id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Add Samy to ${name} (opens in a new tab)`}
                                >
                                  Add Samy{" "}
                                  <ArrowUpRight data-icon="inline-end" />
                                </a>
                              </Button>
                            )}
                            {installation === "unknown" && (
                              <Badge variant="outline" className="text-warning">
                                <CircleHelp aria-hidden /> Status unavailable
                              </Badge>
                            )}
                          </CardFooter>
                        </Card>
                      </li>
                    ),
                  )}
                </ul>
              </section>
            );
          })}
          {!visible.length && (
            <p className="panel p-5 text-muted-foreground" role="status">
              No servers match your search.
            </p>
          )}
        </>
      ) : (
        <Card className="max-w-lg justify-items-start gap-3 border-dashed border-border px-5 text-muted-foreground">
          <PawPrint size={22} className="text-primary" aria-hidden />
          <p>This account has no servers with Manage Server access.</p>
          <Button asChild variant="outline" size="sm">
            <a href="/discord">Get help</a>
          </Button>
        </Card>
      )}
    </main>
  );
}
