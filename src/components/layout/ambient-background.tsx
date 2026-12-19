"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { Meteors } from "../ui/meteors";

// Integer-based positions keep server and browser rendering in sync.
const stars = Array.from({ length: 106 }, (_, index) => ({
  left: `${((index * 127 + index ** 2 * 13 + 47) % 1009) / 10.09}%`,
  top: `${((index * 179 + index ** 2 * 19 + 29) % 1021) / 10.21}%`,
  size: index % 15 === 0 ? 2 : index % 4 === 0 ? 1.5 : 1,
  opacity: 0.23 + (index % 7) * 0.055,
  delay: `-${((index * 13) % 84) / 10}s`,
  duration: `${3 + (index % 9) * 0.6}s`,
}));

export function AmbientBackground() {
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const parallax = useTransform(scrollY, [0, 1500], [0, -64]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 isolate -z-10 overflow-hidden"
    >
      <motion.div
        className="absolute -inset-y-20 inset-x-0"
        style={{ y: reduced ? 0 : parallax }}
      >
        {stars.map(({ left, top, size, opacity, delay, duration }, index) => (
          <span
            key={index}
            className={cn(
              "absolute rounded-full bg-white opacity-(--star-opacity) motion-safe:animate-twinkle",
              index > 62 && "hidden sm:block",
              size === 2 && "shadow-[0_0_4px_#fff6]",
            )}
            style={
              {
                left,
                top,
                width: size,
                height: size,
                animationDelay: delay,
                "--star-opacity": opacity,
                "--star-period": duration,
              } as CSSProperties
            }
          />
        ))}
      </motion.div>
      <div className="absolute -top-[45%] -left-[24%] h-full w-[90%] bg-[radial-gradient(ellipse_at_center,#ffffff0b,transparent_68%)] motion-safe:animate-starlight" />
      <div className="absolute top-[8%] right-[-15%] h-[69%] w-[76%] bg-[radial-gradient(ellipse_at_center,#ffffff08,transparent_64%)] [--light-period:14s] motion-safe:animate-starlight" />
      <div className="absolute right-[4%] top-[10%] h-[54%] w-[43%] bg-[radial-gradient(ellipse_at_center,#ffffff0e,transparent_66%)] [--light-period:11s] motion-safe:animate-starlight" />
      <Meteors />
      <span className="absolute top-[30%] left-[62%] size-[3px] rounded-full bg-white/25 blur-[.3px] motion-safe:animate-float [--float-period:9s]" />
      <span className="absolute top-[62%] left-[40%] size-[2px] rounded-full bg-white/20 motion-safe:animate-float [--float-period:7s]" />
      <div className="absolute inset-0 opacity-[.055] [background-image:url('/grain.png')]" />
    </div>
  );
}
