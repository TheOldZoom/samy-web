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
const itemGap = 22;
const itemStep = itemWidth + itemGap;

export function CommunityMarquee({
  items,
}: {
  items: Array<{ id: string; content: ReactNode }>;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const copiesPerLoop =
    items.length && width > 0
      ? Math.max(1, Math.ceil(width / (items.length * itemStep)))
      : 1;
  const loopItems = Array.from({ length: copiesPerLoop }, () => items).flat();
  const period = loopItems.length * itemStep;
  const marquee = items.length > 0 && width > 0;
  const seconds = period / 36;
  const renderedItems = marquee ? [...loopItems, ...loopItems] : items;

  return (
    <div className="relative">
      <div
        ref={viewport}
        className={cn(
          "relative overflow-x-auto",
          marquee &&
            "overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]",
        )}
      >
        <ul
          className="flex min-h-16 w-max gap-[22px] py-1"
          style={
            marquee
              ? ({
                  "--marquee-distance": `-${period}px`,
                  animation: `community-marquee ${seconds}s linear infinite`,
                } as CSSProperties)
              : undefined
          }
        >
          {renderedItems.map(({ id, content }, index) => (
            <li
              key={`${id}-${index}`}
              aria-hidden={marquee && index >= items.length ? true : undefined}
              className="flex min-h-16 w-[242px] shrink-0 items-center gap-3.5"
            >
              {content}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
