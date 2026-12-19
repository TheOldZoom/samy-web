import type { Metadata } from "next";
import { CircleAlert, CircleCheck } from "lucide-react";
import { SamyLogo } from "@/components/layout/samy-logo";
import { VerificationLanding } from "@/components/verification/landing";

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
  const Icon = result === "success" ? CircleCheck : CircleAlert;

  return (
    <main className="site-container grid min-h-[70dvh] place-items-center py-12">
      <section className="grid w-full max-w-md justify-items-center gap-6 rounded-[20px] border border-border bg-[radial-gradient(ellipse_at_top,#ffffff0d,transparent_70%)] p-6 text-center shadow-[var(--panel-shadow)] sm:p-9">
        <SamyLogo
          size={64}
          className="rounded-[14px] bg-card outline outline-border"
        />
        <div className="grid gap-2.5">
          <h1 className="flex items-center justify-center gap-2.5 text-[30px] leading-tight font-bold tracking-[-.045em] text-balance">
            {outcome && (
              <Icon
                aria-hidden="true"
                className={
                  result === "success"
                    ? "size-6 shrink-0 text-success"
                    : "size-6 shrink-0 text-danger"
                }
              />
            )}
            {outcome?.title ?? "Verify to get access"}
          </h1>
          <p className="text-[15px] leading-relaxed text-pretty text-muted-foreground">
            {outcome?.detail ??
              "Complete the check with the Discord account that requested this link."}
          </p>
        </div>
        {!outcome && (
          <div className="w-full">
            <VerificationLanding
              siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
            />
          </div>
        )}
      </section>
    </main>
  );
}
