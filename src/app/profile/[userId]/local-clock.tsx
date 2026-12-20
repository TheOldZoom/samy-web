"use client";

import { useEffect, useState } from "react";
import { formatProfileTime } from "@/lib/profile";

const minute = 60_000;

export function LocalClock({
  timezone,
  initialTimestamp,
  initialValue,
}: {
  timezone: string;
  initialTimestamp: number;
  initialValue: string;
}) {
  const [current, setCurrent] = useState({
    timestamp: initialTimestamp,
    value: initialValue,
  });

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    function tick() {
      const timestamp = Date.now();
      const value = formatProfileTime(timezone, timestamp);
      if (value === null) return;
      setCurrent({ timestamp, value });
      timer = setTimeout(tick, minute - (Date.now() % minute));
    }

    const now = Date.now();
    timer = setTimeout(
      tick,
      Math.floor(now / minute) === Math.floor(initialTimestamp / minute)
        ? minute - (now % minute)
        : 0,
    );
    return () => clearTimeout(timer);
  }, [initialTimestamp, timezone]);

  return (
    <time
      aria-live="off"
      dateTime={new Date(current.timestamp).toISOString()}
      className="block text-2xl leading-tight font-bold tracking-tight tabular-nums"
    >
      {current.value}
    </time>
  );
}
