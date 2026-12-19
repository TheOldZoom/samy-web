"use client";

import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

function PageLayer({
  children,
  duration,
}: {
  children: ReactNode;
  duration: number;
}) {
  const present = useIsPresent();

  return (
    <motion.div
      className="col-start-1 row-start-1 min-w-0 motion-reduce:opacity-100!"
      inert={!present}
      aria-hidden={present ? undefined : true}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

export function RouteTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  if (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/docs" ||
    pathname.startsWith("/docs/")
  ) {
    return <div className="min-w-0 flex-1">{children}</div>;
  }

  return (
    <div className="grid min-w-0 flex-1">
      <AnimatePresence initial={false}>
        <PageLayer key={pathname} duration={reduced ? 0 : 0.18}>
          {children}
        </PageLayer>
      </AnimatePresence>
    </div>
  );
}
