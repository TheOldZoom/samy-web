"use client";

import { useEffect, useState } from "react";

const minute = 60_000;
const hour = 60 * minute;
const relativeLimit = 25 * hour;
const relative = new Intl.RelativeTimeFormat("en", { numeric: "always" });
const date = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function bumpLabel(timestamp: number, now?: number) {
  if (now === undefined || now - timestamp >= relativeLimit)
    return `Bumped on ${date.format(timestamp)}`;
  const age = Math.max(0, now - timestamp);
  if (age < minute) return "Bumped just now";
  const elapsed =
    age < hour
      ? relative.format(-Math.floor(age / minute), "minute")
      : relative.format(-Math.floor(age / hour), "hour");
  return `Bumped ${elapsed}`;
}

export function ShowcaseBumpTime({
  bumpedAt,
  renderedAt,
}: {
  bumpedAt: string;
  renderedAt?: number;
}) {
  const timestamp = Date.parse(bumpedAt);
  const [label, setLabel] = useState(() => bumpLabel(timestamp, renderedAt));

  useEffect(() => {
    let timer: number;
    const update = () => {
      const now = Date.now();
      setLabel(bumpLabel(timestamp, now));
      const age = Math.max(0, now - timestamp);
      if (age >= relativeLimit) return;
      const interval = age < hour ? minute : hour;
      timer = window.setTimeout(update, interval - (age % interval));
    };

    timer = window.setTimeout(update, 0);
    return () => window.clearTimeout(timer);
  }, [timestamp]);

  return (
    <time dateTime={bumpedAt} title={date.format(timestamp)}>
      {label}
    </time>
  );
}
