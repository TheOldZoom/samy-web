import type { Metadata } from "next";
import { CircleAlert, CircleCheck, ShieldCheck } from "lucide-react";
import { VerificationLanding } from "@/components/verification-landing";

export const metadata: Metadata = {
  title: "Verify membership",
  robots: { index: false, follow: false },
};

const outcomes: Record<string, { title: string; detail: string }> = {
  success: {
    title: "Verification complete",
    detail: "Your server role has been assigned. You can return to Discord.",
  },
  account: {
    title: "Use the requesting Discord account",
    detail:
      "Sign in with the same Discord account that requested this verification link.",
  },
  expired: {
    title: "Verification link expired",
    detail: "Return to Discord and run /verify to get a new link.",
  },
  login: {
    title: "Discord sign-in could not be completed",
    detail: "Return to Discord and request a new verification link.",
  },
  service: {
    title: "Verification is temporarily unavailable",
    detail: "Please try again later or request a new link in Discord.",
  },
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string }>;
}) {
  const { result } = await searchParams;
  const outcome = result ? outcomes[result] : undefined;
  return (
    <main className="site-container grid min-h-[60dvh] place-items-center py-10 sm:py-16">
      <section className="panel w-full max-w-2xl overflow-hidden">
        <header className="flex items-center gap-3 border-b border-border px-4 py-4 sm:px-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-muted/40">
            <ShieldCheck aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Samy verification</p>
            <p className="text-sm text-muted-foreground">Server access</p>
          </div>
        </header>
        {outcome ? (
          <div className="flex items-start gap-3 p-5 sm:p-7">
            <span
              className={
                result === "success"
                  ? "mt-1 grid size-9 shrink-0 place-items-center rounded-full bg-success/10 text-success"
                  : "mt-1 grid size-9 shrink-0 place-items-center rounded-full bg-destructive/10 text-destructive"
              }
            >
              {result === "success" ? (
                <CircleCheck aria-hidden="true" className="size-5" />
              ) : (
                <CircleAlert aria-hidden="true" className="size-5" />
              )}
            </span>
            <div className="grid gap-1">
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                {outcome.title}
              </h1>
              <p className="text-sm leading-6 text-muted-foreground sm:text-base">
                {outcome.detail}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 p-4 sm:p-6">
            <div className="grid gap-2">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Verify your membership
              </h1>
              <p className="max-w-prose text-sm leading-6 text-muted-foreground sm:text-base">
                Complete the security check with the Discord account that
                requested this link. If you’re not signed in with it, we’ll ask
                Discord to confirm it’s you.
              </p>
            </div>
            <div
              aria-label="Verification steps"
              className="grid gap-2 rounded-lg border border-border bg-muted/20 p-3 text-sm sm:grid-cols-2 sm:gap-3"
            >
              <div className="flex items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-border bg-background text-xs font-medium">
                  1
                </span>
                Complete the security check
              </div>
              <div className="flex items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-border bg-background text-xs font-medium">
                  2
                </span>
                Confirm your Discord account
              </div>
            </div>
            <VerificationLanding
              siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
            />
          </div>
        )}
      </section>
    </main>
  );
}
