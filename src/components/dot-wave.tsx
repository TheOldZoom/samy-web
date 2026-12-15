"use client";

import { useRef } from "react";
import { useInView } from "framer-motion";
import { cn } from "@/lib/utils";

export function DotWave({ reverse = false }: { reverse?: boolean }) {
  const wave = useRef<HTMLDivElement>(null);
  const visible = useInView(wave);

  return (
    <div
      ref={wave}
      aria-hidden
      className="relative mx-auto h-[76px] w-full max-w-[90rem] overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_22%,#000_78%,transparent)] sm:h-[112px]"
    >
      <div className={cn("absolute inset-0", reverse && "-scale-x-100")}>
        <div
          data-visible={visible}
          className="absolute inset-0 bg-[url('/dot-wave.png')] bg-size-[auto_100%] bg-center bg-no-repeat motion-safe:animate-wave data-[visible=false]:[animation-play-state:paused]"
        />
      </div>
    </div>
  );
}
