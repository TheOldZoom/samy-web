"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { DashboardConfirm } from "./confirm";

type NavigationRequest = (
  proceed: () => void,
  scope?: "page" | "editor",
) => boolean;
type HistoryEntry = { key: string; url: string; sameDocument: boolean };
type BrowserNavigation = EventTarget & {
  currentEntry: HistoryEntry | null;
  traverseTo(key: string): { finished: Promise<unknown> };
};

const NavigationGuard = createContext<{
  allowNavigation: NavigationRequest;
  registerDraft: () => () => void;
}>({
  allowNavigation: () => true,
  registerDraft: () => () => {},
});

export function DashboardNavigationGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const dirtyForms = useRef(0);
  const [pending, setPending] = useState<{
    proceed: () => void;
    scope: "page" | "editor";
  } | null>(null);

  const allowNavigation = useCallback<NavigationRequest>(
    (proceed, scope = "page") => {
      if (!dirtyForms.current) return true;
      setPending({ proceed, scope });
      return false;
    },
    [],
  );

  const registerDraft = useCallback(() => {
    dirtyForms.current += 1;
    return () => {
      dirtyForms.current -= 1;
    };
  }, []);

  useEffect(() => {
    function refreshRestoredPage(event: PageTransitionEvent) {
      const path = window.location.pathname;
      if (
        event.persisted &&
        (path === "/dashboard" || path.startsWith("/dashboard/"))
      )
        router.refresh();
    }
    window.addEventListener("pageshow", refreshRestoredPage);
    return () => window.removeEventListener("pageshow", refreshRestoredPage);
  }, [router]);

  useEffect(() => {
    const navigation = (window as Window & { navigation?: BrowserNavigation })
      .navigation;
    if (!navigation) return;
    let allowedEntry: string | null = null;

    function traverse(key: string) {
      if (!navigation) return;
      allowedEntry = key;
      const result = navigation.traverseTo(key);
      void result.finished.catch(() => {
        if (allowedEntry === key) allowedEntry = null;
      });
      return result.finished;
    }

    function protectHistory(event: Event) {
      const { navigationType, destination } = event as Event & {
        navigationType: string;
        destination: HistoryEntry;
      };
      if (navigationType !== "traverse" || !destination.sameDocument) return;
      if (destination.key === allowedEntry) {
        allowedEntry = null;
        return;
      }
      const current = navigation?.currentEntry;
      if (
        !dirtyForms.current ||
        !current ||
        current.url.split("#")[0] === destination.url.split("#")[0]
      )
        return;
      const proceed = () => {
        void traverse(destination.key);
      };
      if (event.cancelable) {
        event.preventDefault();
        allowNavigation(proceed);
        return;
      }
      // Browser history controls can perform an uncancelable traversal. Restore the
      // current entry before the App Router sees that pop, then confirm the move.
      window.addEventListener(
        "popstate",
        (popstate) => {
          popstate.stopImmediatePropagation();
          void traverse(current.key)?.then(
            () => {
              allowNavigation(proceed);
            },
            () => {},
          );
        },
        { capture: true, once: true },
      );
    }

    navigation.addEventListener("navigate", protectHistory);
    return () => navigation.removeEventListener("navigate", protectHistory);
  }, [allowNavigation]);

  return (
    <NavigationGuard.Provider value={{ allowNavigation, registerDraft }}>
      {children}
      <DashboardConfirm
        open={pending !== null}
        setOpen={(open) => {
          if (!open) setPending(null);
        }}
        title={
          pending?.scope === "editor"
            ? "Discard unsaved changes?"
            : "Leave this page?"
        }
        detail="Your unsaved changes will be lost."
        action={
          pending?.scope === "editor" ? "Discard changes" : "Discard and leave"
        }
        cancelLabel={
          pending?.scope === "editor" ? "Keep editing" : "Stay on page"
        }
        danger
        confirm={() => {
          const proceed = pending?.proceed;
          setPending(null);
          proceed?.();
        }}
      />
    </NavigationGuard.Provider>
  );
}

export function useDashboardNavigationGuard() {
  return useContext(NavigationGuard).allowNavigation;
}

export function useUnsavedChanges(dirty: boolean) {
  const { registerDraft } = useContext(NavigationGuard);
  useLayoutEffect(() => {
    if (dirty) return registerDraft();
  }, [dirty, registerDraft]);
}
