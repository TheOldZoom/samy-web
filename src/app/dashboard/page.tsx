import { Suspense } from "react";
import { readSession, type Session } from "@/lib/auth";
import { getDashboardServers } from "@/lib/dashboard-servers";
import { DashboardNotice } from "@/components/dashboard/shell";
import { DashboardServerPicker } from "@/components/dashboard/server-picker";
import { DashboardPickerLoading } from "@/components/dashboard/skeletons";

const loginErrors: Record<string, string> = {
  login: "Discord sign-in didn’t finish. Try signing in again.",
  config: "Discord sign-in is currently unavailable.",
  service: "Discord couldn’t complete sign-in. Try again in a moment.",
};

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const auth = await readSession();
  const { error } = await searchParams;
  if (auth.status !== "signed-in")
    return (
      <DashboardNotice
        title={
          auth.status === "expired"
            ? "Your Discord session expired"
            : "Server dashboard"
        }
        detail={
          (error && Object.hasOwn(loginErrors, error)
            ? loginErrors[error]
            : undefined) ??
          (auth.status === "expired"
            ? "Sign in again to continue."
            : "Sign in with Discord to manage your servers.")
        }
        signIn="/dashboard"
      />
    );

  return (
    <Suspense fallback={<DashboardPickerLoading />}>
      <AvailableServers session={auth.session} />
    </Suspense>
  );
}

async function AvailableServers({ session }: { session: Session }) {
  const result = await getDashboardServers(session);
  if (result.status === "expired")
    return (
      <DashboardNotice
        title="Your Discord session expired"
        detail="Sign in again to continue."
        signIn="/dashboard"
      />
    );
  if (result.status !== "ok")
    return (
      <DashboardNotice
        title="Discord servers unavailable"
        detail="Samy couldn’t load your server list from Discord."
        retry="/dashboard"
      />
    );

  return <DashboardServerPicker servers={result.servers} />;
}
