"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "./ui/button";
import type { ComponentProps } from "react";
import { useDashboardNavigationGuard } from "./dashboard-navigation-guard";

type Props = Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & {
  href: string;
};

export function DashboardLink({ href, onNavigate, ...props }: Props) {
  const pathname = usePathname();
  const allowNavigation = useDashboardNavigationGuard();

  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onNavigate={(event) => {
        if (href !== pathname && !allowNavigation()) {
          event.preventDefault();
          return;
        }
        onNavigate?.(event);
      }}
    />
  );
}

export function DashboardRetryButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RotateCcw data-icon="inline-start" />{" "}
      {pending ? "Checking…" : "Check again"}
    </Button>
  );
}
