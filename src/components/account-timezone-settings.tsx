"use client";

import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardSettingsForm } from "./dashboard-settings-form";
import { SearchableSelect } from "@/components/ui/searchable-select";

type TimeZoneSettingsData = {
  timezone: string | null;
  timeZones: Array<{ id: string; label: string }>;
};

export function AccountTimezoneSettings({
  settings,
  error,
}: {
  settings: TimeZoneSettingsData | null;
  error?: string;
}) {
  const savedTimezone = settings?.timezone ?? "";
  const [selected, setSelected] = useState(savedTimezone);
  const [saved, setSaved] = useState(savedTimezone);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState(error ?? "");
  const timeZones = new Map(
    (settings?.timeZones ?? []).map((timeZone) => [timeZone.id, timeZone]),
  );
  if (savedTimezone && !timeZones.has(savedTimezone))
    timeZones.set(savedTimezone, {
      id: savedTimezone,
      label: savedTimezone.replaceAll("_", " "),
    });
  const options = [{ id: "", label: "Not set" }, ...timeZones.values()];

  async function save() {
    setBusy(true);
    setFailure("");
    setNotice("");
    try {
      const response = await fetch("/api/account/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timezone: selected || null }),
      });
      const result = (await response.json()) as {
        data?: { timezone: string | null };
        error?: { message?: string };
      };
      if (!response.ok || !result.data)
        throw new Error(result.error?.message ?? "Timezone could not be saved");
      const next = result.data.timezone ?? "";
      setSelected(next);
      setSaved(next);
      setNotice(
        next
          ? `Timezone saved: ${next.replaceAll("_", " ")}`
          : "Timezone cleared",
      );
    } catch (reason) {
      setFailure(
        reason instanceof Error
          ? reason.message
          : "Timezone could not be saved",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardSettingsForm
      className="mt-4 max-w-lg"
      dirty={settings !== null && selected !== saved}
      busy={busy}
      withSidebar={false}
      onSave={save}
      onDiscard={() => {
        setSelected(saved);
        setNotice("");
        setFailure("");
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Timezone</h2>
          </CardTitle>
          <CardDescription>
            Save a timezone for Samy’s timezone commands.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid justify-items-start gap-3">
          {settings ? (
            <SearchableSelect
              label="Timezone"
              options={options}
              value={selected}
              onChange={(value) => {
                setSelected(value);
                setNotice("");
                setFailure("");
              }}
              disabled={busy}
              placeholder="Choose a timezone"
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Timezone settings are temporarily unavailable.
            </p>
          )}
          {failure && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden />
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          )}
          {notice && (
            <p role="status" className="text-sm">
              {notice}
            </p>
          )}
        </CardContent>
      </Card>
    </DashboardSettingsForm>
  );
}
