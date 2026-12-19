"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Code2,
  GitFork,
  Languages,
  LockKeyhole,
  MessageSquare,
  Shield,
  UserRound,
  UserRoundPlus,
} from "lucide-react";
import Link from "next/link";
import { useRef, type CSSProperties, type ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const features = [
  {
    title: "Moderation cases",
    description:
      "Look up past actions with /cases and keep a record your team can follow.",
    icon: Shield,
    href: "/docs/moderation",
    demo: "cases",
  },
  {
    title: "Message builder",
    description:
      "Compose messages, embeds, and Components V2 with a live preview.",
    icon: MessageSquare,
    href: "/builder",
    demo: "builder",
  },
  {
    title: "Welcomes",
    description:
      "Greet new members with a message that feels at home in your server.",
    icon: UserRoundPlus,
    href: "/docs/welcome-and-leave",
    demo: "welcome",
  },
  {
    title: "Jail and lockdown",
    description:
      "Restrict a member or lock down your chosen channels and roles.",
    icon: LockKeyhole,
    href: "/docs/moderation#lockdown-targets",
    demo: "lockdown",
  },
  {
    title: "Translate and utilities",
    description:
      "Translate a message, check a timezone, or run a quick calculation.",
    icon: Languages,
    href: "/docs/utilities",
    demo: "translate",
  },
  {
    title: "Family",
    description: "Marry, adopt, and see how your Discord family connects.",
    icon: GitFork,
    href: "/docs/social-and-fun#family-features",
    demo: "family",
  },
] as const;

function DemoRow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-8 items-center gap-2 rounded-md border border-white/[.07] bg-secondary px-2.5 text-[11px] font-medium text-white/75 shadow-[inset_0_1px_#ffffff09]",
        className,
      )}
    >
      {children}
    </div>
  );
}

function FeatureDemo({
  demo,
  play,
}: {
  demo: (typeof features)[number]["demo"];
  play: boolean;
}) {
  const cycle = {
    duration: 4.8,
    repeat: play ? Infinity : 0,
    ease: "easeInOut" as const,
  };

  if (demo === "cases")
    return (
      <div className="grid w-full max-w-[235px] gap-1.5">
        <DemoRow>
          <Shield className="size-3 text-white/45" />
          <span className="font-mono">/cases</span>
          <ChevronRight className="ml-auto size-3 text-white/30" />
        </DemoRow>
        <motion.div
          animate={
            play
              ? { opacity: [0.35, 1, 1, 0.35], y: [5, 0, 0, 5] }
              : { opacity: 1, y: 0 }
          }
          transition={cycle}
        >
          <DemoRow>
            <span className="size-1.5 rounded-full bg-white/65" /> Warning
            recorded <Check className="ml-auto size-3 text-white/55" />
          </DemoRow>
        </motion.div>
        <div className="ml-4 h-px w-3/4 bg-white/[.10]" />
      </div>
    );

  if (demo === "builder")
    return (
      <div className="grid w-full max-w-[235px] gap-1.5">
        <DemoRow>
          <Code2 className="size-3 text-white/50" />
          <span className="font-mono">Message script</span>
        </DemoRow>
        <div className="rounded-md border border-white/[.09] bg-secondary p-2.5">
          <div className="font-mono text-[11px] leading-4 text-white/70">
            {"{embed}"}
          </div>
          <div className="relative mt-1 h-4 font-mono text-[10px] leading-4">
            <span className="relative inline-block overflow-hidden whitespace-nowrap text-white/80">
              {"{title: Announcement}"}
              <motion.span
                className="absolute inset-0 origin-right border-l border-white/40 bg-secondary"
                animate={play ? { scaleX: [1, 0, 0, 1] } : { scaleX: 0 }}
                transition={cycle}
              />
            </span>
          </div>
        </div>
      </div>
    );

  if (demo === "welcome")
    return (
      <div className="w-full max-w-[230px] rounded-lg border border-white/[.09] bg-secondary p-3 shadow-[inset_0_1px_#ffffff09]">
        <p className="mb-2.5 font-mono text-[10px] text-white/47"># welcome</p>
        <motion.div
          className="flex items-center gap-2.5"
          animate={
            play
              ? { opacity: [0.45, 1, 1, 0.45], y: [5, 0, 0, 5] }
              : { opacity: 1, y: 0 }
          }
          transition={cycle}
        >
          <span className="grid size-7 place-items-center rounded-full border border-white/10 bg-white/[.05]">
            <UserRoundPlus className="size-3.5" />
          </span>
          <div className="text-[11px] font-semibold">
            Welcome to the server!
            <div className="mt-1 h-0.5 w-20 rounded-full bg-white/15" />
          </div>
        </motion.div>
      </div>
    );

  if (demo === "lockdown")
    return (
      <div className="grid w-full max-w-[226px] gap-1.5">
        {["# general", "# media", "# suggestions"].map((channel, index) => (
          <DemoRow key={channel}>
            <span className="font-mono text-[10px]">{channel}</span>
            <motion.span
              className="ml-auto"
              animate={
                play
                  ? { opacity: [0.16, 1, 1, 0.16], scale: [0.82, 1, 1, 0.82] }
                  : { opacity: 1, scale: 1 }
              }
              transition={{ ...cycle, delay: index * 0.15 }}
            >
              <LockKeyhole className="size-3" />
            </motion.span>
          </DemoRow>
        ))}
      </div>
    );

  if (demo === "translate")
    return (
      <div className="grid w-full max-w-[235px] gap-1.5">
        <DemoRow>
          <Languages className="size-3 text-white/50" />
          <span className="font-mono">/translate</span>
        </DemoRow>
        <DemoRow className="grid h-10 grid-cols-[1fr_auto_1fr]">
          <span>Hola</span>
          <ChevronRight className="size-3 text-white/35" />
          <motion.span
            className="pl-2"
            animate={
              play
                ? { opacity: [0.15, 1, 1, 0.15], x: [-4, 0, 0, -4] }
                : { opacity: 1, x: 0 }
            }
            transition={cycle}
          >
            Hello
          </motion.span>
        </DemoRow>
      </div>
    );

  const node = <UserRound className="size-3.5 text-white/80" />;
  return (
    <div className="grid w-full max-w-49 justify-items-center">
      <div className="grid size-8 place-items-center rounded-full border border-white/15 bg-secondary">
        {node}
      </div>
      <motion.div
        className="relative h-5 w-[58%] border-t border-x border-white/26 [transform-origin:top_center] before:absolute before:bottom-full before:left-1/2 before:h-2 before:w-px before:bg-white/25"
        animate={
          play
            ? { scaleY: [0.12, 1, 1, 0.12], opacity: [0.2, 1, 1, 0.2] }
            : { scaleY: 1, opacity: 1 }
        }
        transition={cycle}
      />
      <div className="flex w-[76%] justify-between">
        {[0, 1].map((item) => (
          <div
            key={item}
            className="grid size-8 place-items-center rounded-full border border-white/15 bg-secondary"
          >
            {node}
          </div>
        ))}
      </div>
    </div>
  );
}

function FeatureCard({ feature }: { feature: (typeof features)[number] }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const visible = useInView(cardRef, { amount: 0.3 });
  const reduced = useReducedMotion();
  const { title, description, icon: Icon, href, demo } = feature;

  return (
    <Card
      ref={cardRef}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || reduced) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty(
          "--spot-x",
          `${event.clientX - bounds.left}px`,
        );
        event.currentTarget.style.setProperty(
          "--spot-y",
          `${event.clientY - bounds.top}px`,
        );
      }}
      className="group relative min-w-0 gap-4 overflow-hidden rounded-[18px] border border-border bg-card py-0 shadow-[var(--panel-shadow)] transition-colors hover:border-white/20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(250px_circle_at_var(--spot-x)_var(--spot-y),#ffffff12,transparent_72%)] opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:hidden"
        style={{ "--spot-x": "50%", "--spot-y": "50%" } as CSSProperties}
      />
      <CardHeader className="relative grid gap-2.5 px-5 pt-5 pb-0">
        <div className="grid size-8 place-items-center rounded-lg border border-border bg-secondary text-white/80">
          <Icon className="size-4" />
        </div>
        <CardTitle className="text-[17px] tracking-[-.018em]">
          <Link
            href={href}
            className="outline-none before:absolute before:inset-0 before:content-[''] focus-visible:underline"
          >
            {title}
            <ArrowUpRight
              aria-hidden
              className="absolute right-5 top-6 size-3.5 text-white/34 transition-[transform,color] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white"
            />
          </Link>
        </CardTitle>
        <CardDescription className="max-w-[34ch] text-sm leading-[1.5] text-muted-foreground">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent
        aria-hidden
        className="pointer-events-none flex min-h-[121px] items-center justify-center bg-[radial-gradient(ellipse_at_50%_100%,#ffffff0c,transparent_66%)] px-5 pb-5 pt-2"
      >
        <FeatureDemo demo={demo} play={visible && !reduced} />
      </CardContent>
    </Card>
  );
}

export function HomeFeatures() {
  return (
    <section
      className="site-container pb-2 pt-7 sm:pt-14"
      aria-labelledby="features-title"
      data-scroll-reveal
    >
      <header className="mx-auto mb-8 max-w-lg text-center sm:mb-11">
        <h2
          id="features-title"
          className="text-[32px] leading-[1.04] font-bold tracking-[-.05em] sm:text-[44px]"
        >
          Less server admin.
          <br />
          <span className="text-white/67">More time for your people.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-[42ch] text-[16px] leading-relaxed text-muted-foreground">
          Set up your server, keep it welcoming, and give members more to do
          together.
        </p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {features.map((feature) => (
          <FeatureCard key={feature.title} feature={feature} />
        ))}
      </div>
    </section>
  );
}
