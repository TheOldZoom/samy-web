"use client";

import { useRef, useState, type CSSProperties } from "react";
import { useInView } from "framer-motion";
import NumberFlow, { type Format, useCanAnimate } from "@number-flow/react";
import { cn } from "@/lib/utils";

const formatter = new Intl.NumberFormat("en-US");
const roll = { duration: 2_000, easing: "cubic-bezier(.2,.7,.25,1)" };
const shift = { duration: 300, easing: roll.easing };

export default function Counter({
  value,
  fontSize,
  fontWeight,
  className,
  format,
}: {
  value: number;
  fontSize?: CSSProperties["fontSize"];
  fontWeight?: CSSProperties["fontWeight"];
  className?: string;
  format?: Format;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const canAnimate = useCanAnimate();
  const [initialValue] = useState(value);
  const [introFinished, setIntroFinished] = useState(false);
  const label = (
    format ? new Intl.NumberFormat("en-US", format) : formatter
  ).format(value);
  const intro =
    canAnimate && inView && !introFinished && value === initialValue;
  const showFlow = canAnimate && (introFinished || value !== initialValue);

  return (
    <span
      ref={ref}
      className={cn(
        "relative inline-block whitespace-nowrap tabular-nums",
        className,
        format,
      )}
      style={{ fontSize, fontWeight }}
    >
      <span className={intro || showFlow ? "invisible" : undefined} aria-hidden>
        {label}
      </span>
      <span className="sr-only">{label}</span>
      {intro && (
        <span aria-hidden className="absolute inset-0 flex items-center">
          {[...label].map((character, index) => {
            if (!/[0-9]/.test(character))
              return <span key={index}>{character}</span>;

            const digit = Number(character);
            return (
              <span
                key={index}
                className="h-[1em] overflow-hidden mask-[linear-gradient(transparent,black_10%,black_90%,transparent)]"
              >
                <span
                  className="block animate-counter-roll leading-none"
                  style={{
                    animationDelay: `${(label.length - index - 1) * 32}ms`,
                  }}
                  onAnimationEnd={
                    index === label.search(/[0-9]/)
                      ? () => setIntroFinished(true)
                      : undefined
                  }
                >
                  {Array.from({ length: 11 }, (_, step) => (
                    <span key={step} className="block">
                      {(digit + step) % 10}
                    </span>
                  ))}
                </span>
              </span>
            );
          })}
        </span>
      )}
      {canAnimate && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-0 right-0 flex items-center",
            !showFlow && "invisible",
          )}
        >
          <NumberFlow
            locales="en-US"
            format={format}
            value={value}
            spinTiming={roll}
            transformTiming={shift}
            opacityTiming={{ duration: 180 }}
          />
        </span>
      )}
    </span>
  );
}
