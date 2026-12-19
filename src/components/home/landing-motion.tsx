"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ReactLenis } from "lenis/react";

export function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      gsap.utils
        .toArray<HTMLElement>("[data-scroll-reveal]")
        .forEach((section) => {
          const visible = () =>
            gsap.to(section, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.45,
              ease: "power2.out",
              overwrite: true,
            });
          const resting = () =>
            gsap.set(section, { opacity: 0.45, y: 15, scale: 0.993 });
          if (section.getBoundingClientRect().top > window.innerHeight)
            resting();
          ScrollTrigger.create({
            trigger: section,
            start: "top 95%",
            end: "bottom 5%",
            onEnter: visible,
            onEnterBack: visible,
            onLeaveBack: resting,
            onLeave: () =>
              gsap.to(section, {
                opacity: 0.58,
                duration: 0.25,
                overwrite: true,
              }),
          });
        });
    }, root);
    return () => context.revert();
  }, [reduced]);

  return (
    <main ref={root} id="main-content" className="overflow-x-clip">
      {!reduced && (
        <ReactLenis
          root
          options={{ anchors: true, lerp: 0.12, smoothWheel: true }}
        />
      )}
      {children}
    </main>
  );
}

export function HeroWords({ lines }: { lines: string[] }) {
  const reduced = useReducedMotion();

  return (
    <h1 className="text-[clamp(30px,9.35vw,36px)] leading-[1.12] font-bold tracking-[-.055em] sm:text-[50px] lg:text-[56px]">
      <span className="sr-only">{lines.join(" ")}</span>
      {lines.map((line, lineIndex) => {
        const start = lines
          .slice(0, lineIndex)
          .reduce((count, preceding) => count + preceding.split(" ").length, 0);
        const words = line.split(" ");
        return (
          <span key={line} aria-hidden className="block">
            {words.map((word, index) => (
              <span key={index}>
                {index > 0 && " "}
                <motion.span
                  className="inline-block motion-reduce:transform-none! motion-reduce:opacity-100! motion-reduce:filter-none!"
                  initial={{ opacity: 0, y: 11, filter: "blur(7px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{
                    duration: reduced ? 0 : 0.44,
                    delay: reduced ? 0 : 0.055 * (index + start),
                    ease: "easeOut",
                  }}
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </span>
        );
      })}
    </h1>
  );
}

export function HeroEntrance({
  children,
  className,
  delay,
}: {
  children: ReactNode;
  className?: string;
  delay: number;
}) {
  const reduced = useReducedMotion();
  const element = useRef<HTMLDivElement>(null);
  const visible = useInView(element);
  return (
    <motion.div
      ref={element}
      data-visible={visible}
      className={`group/entrance motion-reduce:transform-none! motion-reduce:opacity-100! ${className ?? ""}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduced ? 0 : 0.32,
        delay: reduced ? 0 : delay,
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  );
}
