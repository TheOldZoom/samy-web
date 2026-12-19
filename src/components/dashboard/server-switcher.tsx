"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDashboardNavigationGuard } from "./navigation-guard";
import { ChevronsUpDown } from "lucide-react";
import { sectionHref, type Installation, type Section } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import { DashboardLink } from "./link";
import { Button } from "../ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Skeleton } from "../ui/skeleton";

type Server = { id: string; name: string; installation: Installation };

export function DashboardServerSwitcher({
  guildId,
  section,
  onNavigate,
  className,
}: {
  guildId: string;
  section: Section;
  onNavigate?: () => void;
  className?: string;
}) {
  const router = useRouter();
  const allowNavigation = useDashboardNavigationGuard();
  const [open, setOpen] = useState(false);
  const [servers, setServers] = useState<Server[]>();
  const [error, setError] = useState("");
  const loading = useRef(false);

  async function load() {
    if (loading.current || servers) return;
    loading.current = true;
    setError("");
    try {
      const response = await fetch("/api/dashboard/servers", {
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Samy couldn’t load your servers.");
      setServers(result.servers);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Samy couldn’t load your servers.",
      );
    } finally {
      loading.current = false;
    }
  }

  const available = servers?.filter(
    (server) => server.id !== guildId && server.installation === "installed",
  );

  function closeOnNavigation() {
    setOpen(false);
    onNavigate?.();
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) void load();
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn("w-full justify-between", className)}
        >
          Switch server <ChevronsUpDown data-icon="inline-end" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Switch server"
        className="w-[var(--radix-popover-trigger-width)] max-w-[var(--radix-popover-content-available-width)] p-0"
      >
        <Command label="Search servers">
          <CommandInput placeholder="Search servers" />
          <CommandList
            hidden={!available?.length}
            className="max-h-[min(15rem,var(--radix-popover-content-available-height))]"
          >
            <CommandEmpty>No matching servers.</CommandEmpty>
            <CommandGroup>
              {available?.map(({ id, name }) => (
                <CommandItem
                  key={id}
                  value={`${name} ${id}`}
                  title={name}
                  onSelect={() => {
                    const navigate = () => {
                      closeOnNavigation();
                      router.push(sectionHref(id, section));
                    };
                    if (allowNavigation(navigate)) navigate();
                  }}
                >
                  <span className="truncate">{name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
        {error ? (
          <div className="grid justify-items-start gap-2 p-2.5">
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void load()}
            >
              Try again
            </Button>
          </div>
        ) : !available ? (
          <div className="grid gap-2 p-2.5" role="status">
            <span className="sr-only">Loading servers</span>
            <Skeleton className="h-7" />
            <Skeleton className="h-7" />
          </div>
        ) : available.length === 0 ? (
          <p className="p-2.5 text-sm text-muted-foreground">
            No other servers with Samy installed.
          </p>
        ) : null}
        <div className="border-t border-border p-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="w-full justify-start"
          >
            <DashboardLink href="/dashboard" onNavigate={closeOnNavigation}>
              View all servers
            </DashboardLink>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
