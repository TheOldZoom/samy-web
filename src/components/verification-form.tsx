"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";

type Turnstile = {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

export function VerificationForm({
  token,
  siteKey,
}: {
  token: string;
  siteKey: string;
}) {
  const widgetElement = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!siteKey || !widgetElement.current) return;
    let active = true;
    let script: HTMLScriptElement | null = null;
    const render = () => {
      if (
        !active ||
        !widgetElement.current ||
        !window.turnstile ||
        widgetId.current
      )
        return;
      widgetId.current = window.turnstile.render(widgetElement.current, {
        sitekey: siteKey,
        action: "member_verification",
        callback: setTurnstileToken,
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => {
          setTurnstileToken("");
          setError("Cloudflare security check failed. Please retry.");
        },
      });
    };
    const onError = () =>
      setError("Could not load Cloudflare security check. Please retry.");
    if (window.turnstile) {
      render();
    } else {
      script = document.querySelector<HTMLScriptElement>(
        'script[data-samy-turnstile="true"]',
      );
      if (!script) {
        script = document.createElement("script");
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.samyTurnstile = "true";
        document.head.append(script);
      }
      script.addEventListener("load", render);
      script.addEventListener("error", onError);
    }
    return () => {
      active = false;
      script?.removeEventListener("load", render);
      script?.removeEventListener("error", onError);
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [siteKey]);

  async function beginVerification() {
    if (!turnstileToken || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/verification/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, turnstileToken }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.authorizationUrl !== "string")
        throw new Error(
          result.error?.message ?? "Could not start verification",
        );
      window.location.assign(result.authorizationUrl);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not start verification",
      );
      setTurnstileToken("");
      window.turnstile?.reset(widgetId.current ?? undefined);
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      {!siteKey ? (
        <p role="alert" className="text-sm text-destructive">
          Website verification is not configured. Contact a server moderator.
        </p>
      ) : (
        <>
          <div ref={widgetElement} aria-label="Cloudflare security challenge" />
          <Button
            type="button"
            disabled={!turnstileToken || busy}
            onClick={() => void beginVerification()}
          >
            {busy ? "Starting verification…" : "Continue with Discord"}
          </Button>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </>
      )}
    </div>
  );
}
