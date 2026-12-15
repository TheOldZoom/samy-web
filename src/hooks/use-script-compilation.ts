"use client";

import { useEffect, useState } from "react";
import { maxScriptLength } from "@/lib/builder-script";

type Compilation<T> = {
  url: string;
  script: string;
  attempt: number;
  preview?: T;
  error?: string;
  invalid?: boolean;
};

const unavailable = "Script validation is temporarily unavailable.";

export function useScriptCompilation<T>(
  url: string,
  script: string,
  attempt = 0,
) {
  const [result, setResult] = useState<Compilation<T>>();

  useEffect(() => {
    if (!script.trim() || script.length > maxScriptLength) return;
    const controller = new AbortController();
    const request = { url, script, attempt };
    const delay = window.setTimeout(async () => {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ script }),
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
  }, [url, script, attempt]);

  return result?.url === url &&
    result.script === script &&
    result.attempt === attempt
    ? result
    : undefined;
}
