import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronRight,
  MessageSquare,
  Shield,
  UserRoundPlus,
  Users,
} from "lucide-react";
import { CommunityMarquee } from "@/components/home/community-motion";
import Counter from "@/components/ui/counter";
import { DotWave } from "@/components/home/dot-wave";
import { FaqList } from "@/components/faq/list";
import { HomeFeatures } from "@/components/home/features";
import { HomeCommunitySkeleton } from "@/components/layout/page-skeletons";
import {
  HeroEntrance,
  HeroWords,
  LandingMotion,
} from "@/components/home/landing-motion";
import { Button } from "@/components/ui/button";
import { faqs } from "@/content/faq";
import { botGet, type Server, type Stats } from "@/lib/bot";

import { FaDiscord } from "react-icons/fa";

const chips = [
  { title: "moderation", icon: Shield, position: "sm:mr-12 lg:mr-28" },
  { title: "welcomes", icon: UserRoundPlus, position: "sm:mr-0 lg:mr-2" },
  {
    title: "message builder",
    icon: MessageSquare,
    position: "sm:mr-10 lg:mr-23",
  },
];

async function HomeCommunities() {
  const [stats, servers] = await Promise.all([
    botGet<Stats>("stats"),
    botGet<Server[]>("servers/popular"),
  ]);
  const communities = [
    ...new Map(
      (servers?.data ?? []).map((server) => [server.id, server]),
    ).values(),
  ]
    .sort(
      (a, b) =>
        b.memberCount - a.memberCount ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, 20);

  if (!stats && !communities.length) return null;

  return (
    <section
      aria-label="Samy communities"
      className="mt-[56px] pb-2 sm:mt-[96px] lg:mt-[104px]"
    >
      {stats && (
        <HeroEntrance delay={0.39}>
          <p className="text-center text-[15px] font-medium text-muted-foreground sm:text-[17px]">
            Powering{" "}
            <strong className="font-bold text-white">
              <Counter value={stats.data.aggregateMemberCount} />
            </strong>{" "}
            members across{" "}
            <strong className="font-bold text-white">
              <Counter value={stats.data.serverCount} />
            </strong>{" "}
            communities
          </p>
        </HeroEntrance>
      )}
      {communities.length > 0 && (
        <HeroEntrance delay={0.47} className="mt-6 sm:mt-8">
          <CommunityMarquee
            items={communities.map(({ id, icon, name, memberCount }) => ({
              id,
              content: (
                <>
                  {icon ? (
                    <Image
                      src={icon}
                      alt=""
                      width={52}
                      height={52}
                      unoptimized
                      className="size-11 shrink-0 rounded-full border border-border object-cover sm:size-[52px]"
                    />
                  ) : (
                    <div className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-secondary text-white/55 sm:size-[52px]">
                      <Users aria-hidden className="size-[18px]" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold">{name}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {memberCount.toLocaleString("en")} members
                    </p>
                  </div>
                </>
              ),
            }))}
          />
        </HeroEntrance>
      )}
    </section>
  );
}

export default function Home() {
  return (
    <LandingMotion>
      <section
        aria-label="Samy for Discord"
        className="site-container pt-[68px] sm:pt-[84px] lg:pt-[104px]"
      >
        <div className="grid gap-9 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="min-w-0">
            <HeroWords lines={["Samy is your", "multipurpose Discord bot"]} />
            <HeroEntrance delay={0.23} className="mt-5 sm:mt-7">
              <p className="max-w-[51ch] text-[16px] leading-[1.75] text-muted-foreground sm:text-[18px]">
                Moderate your server, welcome new members, and build Discord
                messages with one open-source bot.
              </p>
            </HeroEntrance>
            <HeroEntrance
              delay={0.31}
              className="mt-7 flex flex-wrap gap-2.5 sm:mt-10 sm:gap-3"
            >
              <Button
                asChild
                size="lg"
                className="group h-11 gap-1.5 rounded-full px-3 text-[13px] sm:h-12 sm:gap-2 sm:px-5 sm:text-sm"
              >
                <a href="/invite">
                  <FaDiscord data-icon="inline-start" aria-hidden /> Invite to
                  Discord
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="group h-11 gap-1.5 rounded-full px-3.5 text-[13px] sm:h-12 sm:gap-2 sm:px-5 sm:text-sm"
              >
                <Link href="/commands">
                  View commands{" "}
                  <ChevronRight
                    data-icon="inline-end"
                    aria-hidden
                    className="transition-transform motion-safe:group-hover:translate-x-0.5"
                  />
                </Link>
              </Button>
            </HeroEntrance>
          </div>
          <ul
            aria-label="Samy features"
            className="relative flex flex-wrap items-center gap-3.5 sm:grid sm:justify-items-end sm:gap-7 lg:gap-9"
          >
            {chips.map(({ title, icon: Icon, position }, index) => (
              <li key={title} className={position}>
                <HeroEntrance delay={0.38 + index * 0.08}>
                  <div
                    className="flex items-center gap-1 rounded-xl border border-border bg-[#0c0c0d] py-1 pl-[3px] pr-1 font-mono text-[10px] shadow-[var(--panel-shadow)] motion-safe:animate-orbit group-data-[visible=false]/entrance:[animation-play-state:paused] sm:gap-2.5 sm:py-2 sm:pl-2 sm:pr-3.5 sm:text-[13px]"
                    style={{ animationDelay: `-${index * 2.3}s` }}
                  >
                    <span className="grid size-[18px] place-items-center rounded-[6px] border border-white/[.08] bg-white/[.045] sm:size-7 sm:rounded-lg">
                      <Icon className="size-3 sm:size-3.5" aria-hidden />
                    </span>
                    {title}
                  </div>
                </HeroEntrance>
              </li>
            ))}
          </ul>
        </div>

        <Suspense fallback={<HomeCommunitySkeleton />}>
          <HomeCommunities />
        </Suspense>
      </section>

      <div className="mt-6 sm:mt-11">
        <DotWave />
      </div>
      <HomeFeatures />
      <div className="mt-8 sm:mt-12">
        <DotWave reverse />
      </div>

      <section
        aria-labelledby="faq-title"
        data-scroll-reveal
        className="site-container pt-6 sm:pt-9"
      >
        <header className="mb-6 text-center sm:mb-8">
          <h2
            id="faq-title"
            className="text-[30px] leading-tight font-bold tracking-[-.05em] sm:text-[40px]"
          >
            Frequently asked questions
          </h2>
        </header>
        <div className="mx-auto max-w-[650px]">
          <FaqList entries={[faqs[0], faqs[2], faqs[3], faqs[1], faqs[5]]} />
          <p className="mt-5 text-center text-sm text-muted-foreground">
            <Link href="/faq" className="hover:text-white">
              See all FAQs{" "}
              <ChevronRight aria-hidden className="inline size-3.5" />
            </Link>
          </p>
        </div>
      </section>

      <section
        aria-labelledby="closing-title"
        data-scroll-reveal
        className="site-container pb-16 pt-16 sm:pb-26 sm:pt-24"
      >
        <div className="relative isolate mx-auto grid min-h-[240px] max-w-[920px] content-center justify-items-center gap-5 overflow-hidden rounded-[22px] border border-border bg-[#080809] px-6 py-12 text-center shadow-[var(--panel-shadow)] sm:min-h-[276px]">
          <div
            aria-hidden
            className="pointer-events-none absolute -z-10 inset-0 bg-[radial-gradient(ellipse_at_50%_125%,#ffffff1f,transparent_62%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -z-10 left-1/2 top-[69%] h-[235px] w-[min(150%,720px)] -translate-x-1/2 rounded-[50%] border border-white/[.10]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -z-10 inset-0 [background-image:radial-gradient(circle_at_14%_35%,#ffffff50_0_1px,transparent_1.4px),radial-gradient(circle_at_23%_71%,#ffffff40_0_.75px,transparent_1.2px),radial-gradient(circle_at_85%_32%,#ffffff48_0_.75px,transparent_1.2px),radial-gradient(circle_at_78%_61%,#ffffff45_0_1px,transparent_1.4px),radial-gradient(circle_at_58%_11%,#ffffff38_0_.75px,transparent_1.2px)]"
          />
          <h2
            id="closing-title"
            className="max-w-[22ch] text-[28px] leading-[1.14] font-bold tracking-[-.048em] sm:text-[37px]"
          >
            Bring Samy to your server.
          </h2>
          <Button asChild size="lg" className="rounded-full">
            <a href="/invite">
              <FaDiscord data-icon="inline-start" /> Add to Discord
            </a>
          </Button>
        </div>
      </section>
    </LandingMotion>
  );
}
