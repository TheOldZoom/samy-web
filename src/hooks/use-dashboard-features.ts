"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import type { DashboardFeatures, SaveFeature } from "@/lib/dashboard-features";

export function useDashboardFeatures(
  guildId: string,
  initial: DashboardFeatures | null,
) {
  const [committed, setFeatures] = useState<DashboardFeatures | null>(null);
  const features = committed ?? initial;
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  const save: SaveFeature = async (change) => {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    try {
      const response = await fetch(
        `/api/dashboard/guilds/${guildId}/features`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(change),
        },
      );
      const result = (await response.json()) as {
        data?: DashboardFeatures;
        error?: { message: string };
      };
      if (!response.ok || !result.data)
        throw new Error(result.error?.message ?? "Could not save changes.");
      setFeatures(result.data);
      toast.success("Changes saved");
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save changes.",
      );
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return { features, busy, save };
}
