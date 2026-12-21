"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useUnsavedChanges } from "./navigation-guard";
import { Button } from "../ui/button";
import { Card, CardFooter } from "../ui/card";

function SaveBar({
  busy,
  valid,
  onDiscard,
  withSidebar,
}: {
  busy: boolean;
  valid: boolean;
  onDiscard: () => void;
  withSidebar: boolean;
}) {
  const barRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const bar = barRef.current;
    const viewport = window.visualViewport;
    if (!bar || !viewport) return;

    const positionBar = () => {
      // Pinch zoom and the on-screen keyboard can change the visible viewport separately.
      const { clientWidth, clientHeight } = document.documentElement;
      bar.style.setProperty(
        "--save-bar-left",
        `${Math.max(0, viewport.offsetLeft)}px`,
      );
      bar.style.setProperty(
        "--save-bar-right",
        `${Math.max(0, clientWidth - viewport.offsetLeft - viewport.width)}px`,
      );
      bar.style.setProperty(
        "--save-bar-bottom",
        `${Math.max(0, clientHeight - viewport.offsetTop - viewport.height)}px`,
      );
    };

    positionBar();
    viewport.addEventListener("resize", positionBar);
    viewport.addEventListener("scroll", positionBar);
    return () => {
      viewport.removeEventListener("resize", positionBar);
      viewport.removeEventListener("scroll", positionBar);
    };
  }, []);

  return (
    <div
      ref={barRef}
      className="@container pointer-events-none fixed right-[var(--save-bar-right,0px)] bottom-[calc(var(--save-bar-bottom,0px)+max(0.75rem,env(safe-area-inset-bottom)))] left-[var(--save-bar-left,0px)] z-30"
    >
      <div
        className={cn(
          "site-container grid px-3 @min-[24rem]:px-6 @min-[40rem]:px-10",
          withSidebar
            ? "@min-[48rem]:grid-cols-[var(--sidebar-width,14.5rem)_minmax(0,1fr)] @min-[48rem]:gap-6 @min-[64rem]:gap-8"
            : "@min-[64rem]:grid-cols-[12rem_minmax(0,1fr)] @min-[64rem]:gap-7",
        )}
      >
        <Card
          className={cn(
            "pointer-events-auto min-w-0 gap-0 border-input bg-popover p-0 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-200",
            withSidebar
              ? "@min-[48rem]:col-start-2"
              : "@min-[64rem]:col-start-2",
          )}
          role="group"
          aria-label="Pending dashboard changes"
        >
          <CardFooter className="flex-wrap justify-between gap-2 p-2.5 sm:px-3">
            <span role="status" className="text-sm">
              {busy ? "Saving changes…" : "Unsaved changes"}
            </span>
            <div className="ml-auto flex max-w-full flex-wrap justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={onDiscard}
              >
                Discard
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={busy || !valid}
                className="h-auto min-h-8 max-w-full whitespace-normal"
              >
                Save changes
              </Button>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

export function DashboardSettingsForm({
  children,
  className,
  dirty,
  busy,
  valid = true,
  onSave,
  onDiscard,
  withSidebar = true,
}: {
  children: ReactNode;
  className?: string;
  dirty: boolean;
  busy: boolean;
  valid?: boolean;
  onSave: () => void | Promise<void>;
  onDiscard: () => void;
  withSidebar?: boolean;
}) {
  useUnsavedChanges(dirty);

  return (
    <form
      noValidate
      className={cn(className, dirty && "pb-12")}
      onSubmit={(event) => {
        event.preventDefault();
        if (dirty && !busy && valid) void onSave();
      }}
    >
      {children}
      {dirty && (
        <SaveBar
          busy={busy}
          valid={valid}
          onDiscard={onDiscard}
          withSidebar={withSidebar}
        />
      )}
    </form>
  );
}
