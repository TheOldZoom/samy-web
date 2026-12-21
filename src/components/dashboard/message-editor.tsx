"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { DashboardConfirm } from "./confirm";
import { DashboardPanelHeader, dashboardPanelPadding } from "./panel";
import { DashboardSettingsForm } from "./settings-form";
import { Button } from "../ui/button";

export function DashboardMessageEditor({
  title,
  description,
  children,
  actions,
  reset,
  busy,
  dirty,
  valid,
  onSave,
  onClose,
  withSidebar = true,
}: {
  title: string;
  description: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  reset?: { detail: string; disabled?: boolean; action: () => void };
  busy: boolean;
  dirty: boolean;
  valid: boolean;
  onSave: () => void | Promise<void>;
  onClose: () => void;
  withSidebar?: boolean;
}) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const dialogLauncher = useRef<HTMLButtonElement>(null);
  const [confirmation, setConfirmation] = useState<"discard" | "reset" | null>(
    null,
  );
  const restoringDefault = confirmation === "reset";

  useLayoutEffect(() => {
    heading.current?.focus();
  }, []);

  function requestClose(button: HTMLButtonElement) {
    if (!dirty) {
      onClose();
      return;
    }
    dialogLauncher.current = button;
    setConfirmation("discard");
  }

  return (
    <DashboardSettingsForm
      dirty={dirty}
      busy={busy}
      valid={valid}
      withSidebar={withSidebar}
      onDiscard={onClose}
      onSave={onSave}
    >
      <section className="panel" aria-labelledby={id}>
        <DashboardConfirm
          open={confirmation !== null}
          setOpen={(open) => {
            if (!open) setConfirmation(null);
          }}
          title={
            restoringDefault
              ? "Use the default message?"
              : "Discard unsaved changes?"
          }
          detail={
            restoringDefault
              ? (reset?.detail ?? "")
              : "Your changes to this message will be lost."
          }
          action={restoringDefault ? "Use default" : "Discard changes"}
          danger
          confirm={() => {
            if (restoringDefault) reset?.action();
            else onClose();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const button = dialogLauncher.current;
            if (button?.isConnected && !button.disabled) button.focus();
            else heading.current?.focus();
          }}
        />
        <DashboardPanelHeader
          id={id}
          headingRef={heading}
          title={title}
          description={description}
          actions={
            <Button
              variant="ghost"
              size="sm"
              type="button"
              disabled={busy}
              onClick={(event) => requestClose(event.currentTarget)}
            >
              <X data-icon="inline-start" /> Close editor
            </Button>
          }
        />
        <div className={cn("min-w-0", dashboardPanelPadding)}>{children}</div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-3.5 py-3.5 sm:px-5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {actions}
            {reset && (
              <Button
                variant="ghost"
                size="sm"
                type="button"
                disabled={busy || reset.disabled}
                onClick={(event) => {
                  dialogLauncher.current = event.currentTarget;
                  setConfirmation("reset");
                }}
              >
                <RotateCcw data-icon="inline-start" /> Use default
              </Button>
            )}
          </div>
          <Button
            className="ml-auto"
            variant="outline"
            size="sm"
            type="button"
            disabled={busy}
            onClick={(event) => requestClose(event.currentTarget)}
          >
            Cancel
          </Button>
        </footer>
      </section>
    </DashboardSettingsForm>
  );
}
