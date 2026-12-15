import type { Metadata } from "next";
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
  if (outcome)
    return (
      <main className="site-container grid min-h-[50dvh] place-items-center py-14">
        <section className="panel grid w-full max-w-xl gap-3 p-6 sm:p-8">
          <h1 className="text-3xl font-bold tracking-tight">{outcome.title}</h1>
          <p className="text-muted-foreground">{outcome.detail}</p>
        </section>
      </main>
    );

  return (
    <main className="site-container grid min-h-[50dvh] place-items-center py-14">
      <section className="panel grid w-full max-w-xl gap-4 p-6 sm:p-8">
        <div className="grid gap-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Verify your membership
          </h1>
          <p className="text-muted-foreground">
            Complete the security check and sign in to Discord as the account
            that requested this link. You will not be signed into a Samy
            dashboard session.
          </p>
        </div>
        <VerificationLanding
          siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
        />
      </section>
    </main>
  );
}
