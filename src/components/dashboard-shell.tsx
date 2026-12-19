import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { DashboardLink, DashboardRetryButton } from "./dashboard-link";
import { SamyLogo } from "./samy-logo";
import { Button } from "./ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div data-dashboard className="min-h-[calc(100dvh-var(--header-offset))]">
      <a
        className="sr-only z-60 rounded-md bg-background p-3 focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        href="#workspace-content"
      >
        Skip to content
      </a>
      {children}
    </div>
  );
}

export function DashboardNotice({
  title,
  detail,
  signIn,
  retry,
}: {
  title: string;
  detail: string;
  signIn?: string;
  retry?: string;
}) {
  return (
    <main
      id="workspace-content"
      className="site-container grid place-items-start justify-items-center pb-12 pt-14 outline-none sm:pt-24"
      tabIndex={-1}
    >
      <Card className="w-full max-w-[460px] border-border bg-[radial-gradient(ellipse_at_top,#ffffff09,transparent_70%)] py-7 text-center shadow-[var(--panel-shadow)] sm:py-9">
        <CardHeader className="justify-items-center gap-3">
          <SamyLogo
            size={64}
            className="mb-1 rounded-[16px] bg-secondary outline outline-border"
          />
          <CardTitle>
            <h1 className="text-[28px] font-bold leading-tight tracking-[-.045em] sm:text-[34px]">
              {title}
            </h1>
          </CardTitle>
          <CardDescription className="max-w-[33ch] text-[15px] leading-relaxed">
            {detail}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-2">
          {signIn ? (
            <Button asChild>
              <a
                href={`/api/auth/login?returnTo=${encodeURIComponent(signIn)}`}
              >
                Sign in with Discord <ArrowRight data-icon="inline-end" />
              </a>
            </Button>
          ) : (
            <>
              {retry && <DashboardRetryButton />}
              {retry !== "/dashboard" && (
                <Button asChild variant="outline">
                  <DashboardLink href="/dashboard">
                    <ArrowLeft data-icon="inline-start" /> Back to servers
                  </DashboardLink>
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
