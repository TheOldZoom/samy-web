import { useSyncExternalStore } from "react";

const mobileMedia = "(max-width: 767px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(mobileMedia);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(mobileMedia).matches,
    () => false,
  );
}
