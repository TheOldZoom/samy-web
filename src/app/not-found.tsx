import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SamyLogo } from "@/components/layout/samy-logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="site-container py-12 sm:py-22">
      <div className="mx-auto grid max-w-2xl items-center gap-6 rounded-[20px] border border-border bg-[radial-gradient(ellipse_at_top_left,#ffffff0a,transparent_70%)] p-6 shadow-[var(--panel-shadow)] sm:grid-cols-[auto_1fr] sm:p-10">
        <SamyLogo
          size={64}
          className="rounded-[16px] bg-card outline outline-border"
        />
        <div className="grid gap-3.5">
          <h1 className="text-[32px] leading-tight font-bold tracking-[-.045em] sm:text-[38px]">
            Page not found
          </h1>
          <p className="text-muted-foreground">
            Check the address or find what you need in Samy’s documentation.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/">
                Go home <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/docs">Read the docs</Link>
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
