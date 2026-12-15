"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useInView, useReducedMotion } from "framer-motion";
import NumberFlow from "@number-flow/react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [fromStart, setFromStart] = useState(false);

  useEffect(() => {
    if (!visible || reduced) return;
    const frame = requestAnimationFrame(() => setFromStart(true));
    return () => cancelAnimationFrame(frame);
  }, [visible, reduced]);

  return (
    <span ref={ref} className="relative inline-block tabular-nums">
      <span className="invisible" aria-hidden>
        {value.toLocaleString("en")}
      </span>
      <span className="sr-only">{value.toLocaleString("en")}</span>
      <NumberFlow
        aria-hidden
        className="absolute inset-0"
        value={visible && !reduced && !fromStart ? 0 : value}
        animated={!reduced}
        locales="en"
        transformTiming={{ duration: 500 }}
      />
    </span>
  );
}

const itemWidth = 242;
const gap = 22;

export function CommunityMarquee({
  items,
}: {
  items: Array<{ id: string; content: ReactNode }>;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const visible = useInView(viewport);
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const period = items.length * (itemWidth + gap);
  // Each entry wraps only after it is fully beyond an edge, so it is rendered once.
  const marquee =
    !reduced && items.length >= 3 && width > 0 && period >= width + itemWidth;
  const seconds = period / 34;

  return (
    <div className="group relative" data-paused={paused || !visible}>
      <div
        ref={viewport}
        className={cn(
          "relative",
          marquee &&
            "overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]",
        )}
      >
        <ul
          className={cn(
            "relative min-h-16",
            !marquee &&
              "flex flex-wrap items-center justify-center gap-x-7 gap-y-4 py-1",
          )}
        >
          {items.map(({ id, content }, index) => (
            <li
              key={id}
              style={
                marquee
                  ? ({
                      "--marquee-duration": `${seconds}s`,
                      "--marquee-distance": `${period}px`,
                      animationDelay: `-${(index * seconds) / items.length}s`,
                    } as CSSProperties)
                  : undefined
              }
              className={cn(
                "flex min-h-16 min-w-0 items-center gap-3.5",
                marquee
                  ? "absolute left-0 top-0 w-[242px] animate-marquee [animation-play-state:running] group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] group-data-[paused=true]:[animation-play-state:paused]"
                  : "max-w-72 motion-safe:animate-float group-data-[paused=true]:[animation-play-state:paused]",
              )}
            >
              {content}
            </li>
          ))}
        </ul>
      </div>
      {marquee && (
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          className="absolute -right-1 -top-6"
          aria-label={paused ? "Play server marquee" : "Pause server marquee"}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </Button>
      )}
    </div>
  );
}
