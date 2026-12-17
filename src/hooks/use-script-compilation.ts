"use client";

import { useEffect, useState } from "react";
import { maxScriptLength } from "@/lib/builder-script";

type Compilation<T> = {
  url: string;
  script: string;
  attempt: number;
  contextKey: string;
  preview?: T;
  error?: string;
  invalid?: boolean;
};

const unavailable = "Script validation is temporarily unavailable.";

export function useScriptCompilation<T>(
  url: string,
  script: string,
  attempt = 0,
  context?: Record<string, unknown>,
) {
  const [result, setResult] = useState<Compilation<T>>();
  const contextKey = context ? JSON.stringify(context) : "";
  const body = JSON.stringify({ script, ...(context ?? {}) });

  useEffect(() => {
    if (!script.trim() || script.length > maxScriptLength) return;
    const controller = new AbortController();
    const request = { url, script, attempt, contextKey };
    const delay = window.setTimeout(async () => {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body,
        });
        const result = await response.json();
        if (controller.signal.aborted) return;
        setResult(
          response.ok && result.data
            ? { ...request, preview: result.data }
            : {
                ...request,
                error: result.error?.message ?? unavailable,
                invalid: response.status === 400,
              },
        );
      } catch {
        if (!controller.signal.aborted)
          setResult({ ...request, error: unavailable });
      }
    }, 300);
    return () => {
      clearTimeout(delay);
      controller.abort();
    };
  }, [url, script, attempt, contextKey, body]);

  return result?.url === url &&
    result.script === script &&
    result.attempt === attempt &&
    result.contextKey === contextKey
    ? result
    : undefined;
}
