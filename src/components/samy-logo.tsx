import Image from "next/image";
import { cn } from "@/lib/utils";

export function SamyLogo({
  size = 32,
  className,
  preload,
}: {
  size?: 32 | 64;
  className?: string;
  preload?: boolean;
}) {
  return (
    <Image
      src="/samy.png"
      alt=""
      width={size}
      height={size}
      unoptimized
      preload={preload}
      className={cn("shrink-0 [image-rendering:pixelated]", className)}
    />
  );
}
