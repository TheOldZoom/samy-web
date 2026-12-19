"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "../ui/button";
import type { ComponentProps } from "react";
import { useDashboardNavigationGuard } from "./navigation-guard";

type Props = Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & {
  href: string;
};

export function DashboardLink({
  href,
  onNavigate,
  replace,
  scroll,
  ...props
}: Props) {
  const router = useRouter();
  const allowNavigation = useDashboardNavigationGuard();

  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      replace={replace}
      scroll={scroll}
      onNavigate={(event) => {
        const resume = () => {
          let prevented = false;
          onNavigate?.({
            preventDefault: () => {
              prevented = true;
            },
          });
          if (!prevented)
            (replace ? router.replace : router.push)(href, { scroll });
        };
        const current = window.location.pathname + window.location.search;
        if (
          href !== current &&
          !href.startsWith("#") &&
          !allowNavigation(resume)
        ) {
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
