import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cake, Settings, UsersRound } from "lucide-react";
import { DiscordAvatar } from "@/components/discord/avatar";
import { Button } from "@/components/ui/button";
import { getSession, prepareWebsiteProfile } from "@/lib/auth";
import { botPrivate } from "@/lib/bot";
import { activityLabels, type WebsiteProfile } from "@/lib/profile";

export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false, follow: false },
};

const number = new Intl.NumberFormat("en-US");
const birthdayDate = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

const familyLabels = {
  spouses: "Spouses",
  parents: "Parents",
  children: "Children",
} as const;

function formatVoice(seconds: number) {
  if (seconds < 60) return `${number.format(Math.round(seconds))} s`;
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours
    ? `${number.format(hours)} h ${minutes % 60} min`
    : `${minutes} min`;
}

function ProfileUnavailable() {
  return (
    <main className="site-container mx-auto max-w-4xl py-16">
      <h1 className="text-2xl font-semibold">
        Profile temporarily unavailable
      </h1>
      <p className="mt-2 text-muted-foreground">
        Reload the page to try again.
      </p>
    </main>
  );
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const [{ userId }, session] = await Promise.all([params, getSession()]);
  if (!/^\d{15,22}$/.test(userId)) notFound();

  const owner = userId === session?.user.id;
  if (owner && (await prepareWebsiteProfile(session)).status !== 200)
    return <ProfileUnavailable />;

  const response = await botPrivate<{ data: WebsiteProfile }>(
    `users/profile/${userId}`,
    {
      headers: session ? { "X-Samy-User-Id": session.user.id } : undefined,
    },
  );

  if (response.status === 404) notFound();
  if (
    response.status !== 200 ||
    !("data" in response.body) ||
    !response.body.data
  )
    return <ProfileUnavailable />;

  const profile = response.body.data;
  const { activity, birthday, family } = profile;
  const bannerExtension = profile.banner?.startsWith("a_") ? "gif" : "webp";
  const banner =
    profile.banner && /^(a_)?[a-f0-9]+$/i.test(profile.banner)
      ? `https://cdn.discordapp.com/banners/${profile.id}/${profile.banner}.${bannerExtension}?size=1024`
      : null;
  const accent =
    profile.accentColor === null
      ? undefined
      : `#${profile.accentColor.toString(16).padStart(6, "0")}`;

  return (
    <main className="site-container mx-auto grid max-w-4xl gap-8 pb-16 pt-6 sm:gap-10 sm:pt-12">
      <header className="overflow-hidden rounded-2xl border border-border bg-card">
        <div
          data-slot="profile-banner"
          className="h-32 bg-primary/25 bg-cover bg-center sm:h-56"
          style={
            banner
              ? { backgroundImage: `url("${banner}")` }
              : { backgroundColor: accent }
          }
        />
        <div className="px-4 pb-5 sm:px-8 sm:pb-7">
          <div className="relative -mt-9 w-fit rounded-full bg-card p-1 sm:-mt-12">
            <div className="sm:hidden">
              <DiscordAvatar user={profile} size={68} />
            </div>
            <div className="hidden sm:block">
              <DiscordAvatar user={profile} size={88} />
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">
                {profile.displayName}
              </h1>
              <p className="mt-1 break-words text-muted-foreground">
                @{profile.username}
              </p>
            </div>
            {owner && (
              <Button asChild variant="outline">
                <Link href="/dashboard/settings">
                  <Settings data-icon="inline-start" /> Profile preferences
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {activity && (
        <section aria-labelledby="profile-activity">
          <h2 id="profile-activity" className="text-xl font-semibold">
            Activity
          </h2>
          <dl className="mt-3 grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-border gap-px sm:grid-cols-3">
            {(
              Object.keys(activityLabels) as Array<keyof typeof activityLabels>
            ).map((key) => {
              const total = activity[key];
              if (total === undefined) return null;
              return (
                <div
                  key={key}
                  className="flex min-w-0 flex-col gap-1 bg-card px-4 py-4 sm:px-5"
                >
                  <dt className="order-2 text-sm text-muted-foreground">
                    {key === "inviteJoins" && !owner
                      ? "Joins from their invites"
                      : activityLabels[key]}
                  </dt>
                  <dd className="break-words text-2xl font-semibold tabular-nums sm:text-3xl">
                    {key === "voiceSeconds"
                      ? formatVoice(total)
                      : number.format(total)}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}

      {(birthday || family) && (
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {birthday && (
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <Cake className="size-4 text-muted-foreground" aria-hidden />{" "}
                Birthday
              </h2>
              <p className="mt-3 text-sm">
                {birthdayDate.format(
                  new Date(Date.UTC(2000, birthday.month - 1, birthday.day)),
                )}
              </p>
            </section>
          )}
          {family && (
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <UsersRound
                  className="size-4 text-muted-foreground"
                  aria-hidden
                />{" "}
                Family
              </h2>
              <dl className="mt-3 divide-y divide-border text-sm">
                {(Object.keys(familyLabels) as Array<keyof typeof family>).map(
                  (key) => (
                    <div
                      key={key}
                      className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 py-2 first:pt-0 last:pb-0"
                    >
                      <dt>{familyLabels[key]}</dt>
                      <dd className="tabular-nums">
                        {number.format(family[key].count)}
                      </dd>
                      {family[key].names.length > 0 && (
                        <dd className="col-span-full break-words text-muted-foreground">
                          {family[key].names.join(", ")}
                        </dd>
                      )}
                    </div>
                  ),
                )}
              </dl>
              <Button asChild variant="outline" size="sm" className="mt-3">
                <Link href={`/profile/${profile.id}/family`} prefetch={false}>
                  View family tree
                </Link>
              </Button>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
