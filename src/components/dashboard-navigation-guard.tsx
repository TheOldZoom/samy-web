"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import { useRouter } from "next/navigation";

const NavigationGuard = createContext<{
  allowNavigation: () => boolean;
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
  const allowNavigation = useCallback(
    () =>
      dirtyForms.current === 0 ||
      window.confirm("Discard unsaved changes and leave this page?"),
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
      ) {
        router.refresh();
      }
    }
    window.addEventListener("pageshow", refreshRestoredPage);
    return () => window.removeEventListener("pageshow", refreshRestoredPage);
  }, [router]);

  return (
    <NavigationGuard.Provider value={{ allowNavigation, registerDraft }}>
      {children}
    </NavigationGuard.Provider>
  );
}

export function useDashboardNavigationGuard() {
  return useContext(NavigationGuard).allowNavigation;
}

export function useUnsavedChanges(dirty: boolean) {
  const { registerDraft } = useContext(NavigationGuard);
  useEffect(() => {
    if (!dirty) return;
    const unregister = registerDraft();
    function confirmLeave(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", confirmLeave);
    return () => {
      unregister();
      window.removeEventListener("beforeunload", confirmLeave);
    };
  }, [dirty, registerDraft]);
}
