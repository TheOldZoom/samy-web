"use client";

import { useEffect, useRef, useState } from "react";
import { VerificationForm } from "./verification-form";
import { Alert, AlertDescription } from "./ui/alert";
import { Skeleton } from "./ui/skeleton";

type LinkState =
  | { status: "loading" }
  | { status: "invalid"; message: string }
  | { status: "valid"; token: string; expiresAt: string };

export function VerificationLanding({ siteKey }: { siteKey: string }) {
  const [link, setLink] = useState<LinkState>({ status: "loading" });
  const tokenRef = useRef<string | null>(null);
  useEffect(() => {
    const token =
      tokenRef.current ??
      new URLSearchParams(window.location.hash.slice(1)).get("token") ??
      "";
    if (token.length >= 32 && token.length <= 128) tokenRef.current = token;
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );
    if (token.length < 32 || token.length > 128) {
      setLink({
        status: "invalid",
        message: "Return to Discord and run /verify to get a new link.",
      });
      return;
    }

    let active = true;
    fetch("/api/verification/inspect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || typeof result.expiresAt !== "string")
          throw new Error(
            result.error?.message ?? "This verification link is unavailable.",
          );
        if (active)
          setLink({ status: "valid", token, expiresAt: result.expiresAt });
      })
      .catch((error: unknown) => {
        if (active)
          setLink({
            status: "invalid",
            message:
              error instanceof Error
                ? error.message
                : "This verification link is unavailable.",
          });
      });
    return () => {
      active = false;
    };
  }, []);

  if (link.status === "loading")
    return (
      <div aria-busy="true" className="grid gap-3" role="status">
        <span className="sr-only">Checking your verification link</span>
        <Skeleton className="h-4 w-42 max-w-full" />
        <Skeleton className="h-3 w-64 max-w-full" />
      </div>
    );
  if (link.status === "invalid")
    return (
      <Alert variant="destructive">
        <AlertDescription>{link.message}</AlertDescription>
      </Alert>
    );
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-3 text-sm">
        <span className="text-muted-foreground">Verification link expires</span>
        <time className="font-medium" dateTime={link.expiresAt}>
          {new Date(link.expiresAt).toLocaleString()}
        </time>
      </div>
      <VerificationForm token={link.token} siteKey={siteKey} />
    </div>
  );
}
