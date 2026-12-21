import Counter from "@/components/ui/counter";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Settings } from "lucide-react";
import { DiscordAvatar } from "@/components/discord/avatar";
import { Button } from "@/components/ui/button";
import { getSession, prepareWebsiteProfile } from "@/lib/auth";
import { botPrivate } from "@/lib/bot";
import {
  activityLabels,
  formatProfileTime,
  type WebsiteProfile,
} from "@/lib/profile";
import { LocalClock } from "./local-clock";

export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false, follow: false },
};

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
  if (seconds < 60)
    return (
      <>
        <Counter value={Math.round(seconds)} /> s
      </>
    );
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours ? (
    <>
      <Counter value={hours} /> h <Counter value={minutes % 60} /> min
    </>
  ) : (
    <>
      <Counter value={minutes} /> min
    </>
  );
}

function getInitialLocalTime(timezone: string) {
  const timestamp = Date.now();
  const value = formatProfileTime(timezone, timestamp);
  return value === null ? null : { timestamp, value };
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
  const { activity, birthday, family, timezone } = profile;
  const stats = (
    Object.keys(activityLabels) as Array<keyof typeof activityLabels>
  ).flatMap((key) => {
    const total = activity?.[key];
    if (total === undefined) return [];
    return [
      {
        key,
        label:
          key === "inviteJoins" && !owner
            ? "Joins from their invites"
            : activityLabels[key],
        value:
          key === "voiceSeconds" ? (
            formatVoice(total)
          ) : (
            <Counter value={total} />
          ),
      },
    ];
  });
  const relatives = (
    Object.keys(familyLabels) as Array<keyof typeof familyLabels>
  ).flatMap((key) => {
    const group = family?.[key];
    return group?.count ? [{ key, ...group }] : [];
  });
  const initialTime = timezone ? getInitialLocalTime(timezone) : null;
  const showDetails = Boolean(birthday || timezone || owner);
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
    <main className="site-container grid gap-8 pt-6 pb-16 sm:gap-10 sm:pt-10">
      <header className="min-w-0 rounded-xl border border-border bg-card">
        <div
          data-slot="profile-banner"
          aria-hidden="true"
          className="h-[clamp(9.5rem,30vw,21rem)] rounded-t-[calc(var(--panel-radius)-1px)] bg-secondary bg-cover bg-center"
          style={{
            backgroundColor: accent,
            backgroundImage: banner ? `url("${banner}")` : undefined,
          }}
        />
        <div className="px-5 pb-6 sm:px-8 sm:pb-7">
          <div className="relative -mt-13 w-fit rounded-full bg-card p-1.5">
            <DiscordAvatar user={profile} size={96} />
          </div>
          <div className="mt-2 grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0 wrap-anywhere">
              <h1
                dir="auto"
                className="text-left text-3xl leading-tight font-bold tracking-tight sm:text-4xl lg:text-5xl"
              >
                {profile.displayName}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                @{profile.username}
              </p>
            </div>
            {owner && (
              <Button asChild variant="outline" className="justify-self-start">
                <Link href="/dashboard/settings?tab=privacy#profile-preferences">
                  <Settings data-icon="inline-start" /> Profile preferences
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <div
        className={
          stats.length > 0 && (showDetails || family)
            ? "grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,21rem)]"
            : "grid gap-8"
        }
      >
        {stats.length > 0 && (
          <section aria-labelledby="profile-activity">
            <h2 id="profile-activity" className="text-xl font-bold">
              Activity
            </h2>
            <dl className="mt-3 flex flex-wrap gap-px overflow-hidden rounded-xl border border-border bg-border">
              {stats.map(({ key, label, value }) => (
                <div
                  key={key}
                  className="flex min-w-0 grow basis-[45%] flex-col gap-1 bg-card px-4 py-4 sm:px-5 sm:py-5"
                >
                  <dt className="text-sm leading-snug text-muted-foreground">
                    {label}
                  </dt>
                  <dd className="mt-auto wrap-anywhere text-xl leading-tight font-bold tracking-tight tabular-nums sm:text-3xl">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {(showDetails || family) && (
          <div className="grid min-w-0 gap-8 lg:max-w-sm">
            {showDetails && (
              <section aria-labelledby="profile-details">
                <h2 id="profile-details" className="text-xl font-bold">
                  Personal details
                </h2>
                <dl className="mt-3 divide-y divide-border rounded-xl border border-border bg-card px-4 sm:px-5">
                  {(timezone || owner) && (
                    <div className="grid gap-1 py-4">
                      <dt className="text-sm text-muted-foreground">
                        {initialTime ? "Local time" : "Timezone"}
                      </dt>
                      <dd className="min-w-0">
                        {timezone ? (
                          <>
                            {initialTime && (
                              <LocalClock
                                key={`${timezone}:${initialTime.timestamp}`}
                                timezone={timezone}
                                initialTimestamp={initialTime.timestamp}
                                initialValue={initialTime.value}
                              />
                            )}
                            <span className="block wrap-anywhere text-sm text-muted-foreground">
                              {timezone
                                .replaceAll("_", " ")
                                .replaceAll("/", " / ")}
                            </span>
                          </>
                        ) : (
                          <Link
                            href="/dashboard/settings#timezone"
                            className="site-link text-sm"
                          >
                            Set timezone
                          </Link>
                        )}
                      </dd>
                    </div>
                  )}
                  {birthday && (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-4 text-sm">
                      <dt className="text-muted-foreground">Birthday</dt>
                      <dd>
                        {birthdayDate.format(
                          new Date(
                            Date.UTC(2000, birthday.month - 1, birthday.day),
                          ),
                        )}
                      </dd>
                    </div>
                  )}
                </dl>
              </section>
            )}
            {family && (
              <section aria-labelledby="profile-family">
                <h2 id="profile-family" className="text-xl font-bold">
                  Family
                </h2>
                <div className="mt-3 rounded-xl border border-border bg-card px-4 py-4 sm:px-5">
                  {relatives.length > 0 ? (
                    <dl className="divide-y divide-border text-sm">
                      {relatives.map(({ key, count, names }) => (
                        <div
                          key={key}
                          className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 py-2 first:pt-0 last:pb-0"
                        >
                          <dt>{familyLabels[key]}</dt>
                          <dd className="tabular-nums">
                            {count.toLocaleString("en-US")}
                          </dd>
                          {names.length > 0 && (
                            <dd className="col-span-full wrap-anywhere text-muted-foreground">
                              {names.join(", ")}
                            </dd>
                          )}
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No family connections yet.
                    </p>
                  )}
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href={`/profile/${profile.id}/family`}
                      prefetch={false}
                    >
                      View family tree
                    </Link>
                  </Button>
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
