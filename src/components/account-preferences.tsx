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

type Option = { id: string; label: string };

type Preferences = {
  timezone: string | null;
  timeZones: Option[];
  translateLanguage: string | null;
  languages?: Option[];
};

type Values = { timezone: string; translateLanguage: string };

const fields = [
  {
    key: "timezone",
    title: "Timezone",
    description: "Save a timezone for Samy’s timezone commands.",
    list: "timeZones",
  },
  {
    key: "translateLanguage",
    title: "Translation language",
    description: "The language Samy translates messages into for you.",
    list: "languages",
  },
] as const;

export function AccountPreferences({
  settings,
  error,
}: {
  settings: Preferences | null;
  error?: string;
}) {
  const initial: Values = {
    timezone: settings?.timezone ?? "",
    translateLanguage: settings?.translateLanguage ?? "",
  };
  const [selected, setSelected] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState(error ?? "");
  const changed = fields.filter(({ key }) => selected[key] !== saved[key]);

  function options(list: "timeZones" | "languages", current: string) {
    const entries = new Map(
      (settings?.[list] ?? []).map((option) => [option.id, option]),
    );
    if (current && !entries.has(current))
      entries.set(current, {
        id: current,
        label: current.replaceAll("_", " "),
      });
    return [{ id: "", label: "Not set" }, ...entries.values()];
  }

  async function save() {
    setBusy(true);
    setFailure("");
    setNotice("");
    try {
      const response = await fetch("/api/account/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          Object.fromEntries(
            changed.map(({ key }) => [key, selected[key] || null]),
          ),
        ),
      });
      const result = (await response.json()) as {
        data?: { timezone: string | null; translateLanguage: string | null };
        error?: { message?: string };
      };
      if (!response.ok || !result.data)
        throw new Error(result.error?.message ?? "Settings could not be saved");
      const next = {
        timezone: result.data.timezone ?? "",
        translateLanguage: result.data.translateLanguage ?? "",
      };
      setSelected(next);
      setSaved(next);
      setNotice("Settings saved");
    } catch (reason) {
      setFailure(
        reason instanceof Error
          ? reason.message
          : "Settings could not be saved",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardSettingsForm
      className="mt-4 grid max-w-lg gap-4"
      dirty={settings !== null && changed.length > 0}
      busy={busy}
      withSidebar={false}
      onSave={save}
      onDiscard={() => {
        setSelected(saved);
        setNotice("");
        setFailure("");
      }}
    >
      {fields.map(({ key, title, description, list }) => (
        <Card key={key}>
          <CardHeader>
            <CardTitle>
              <h2>{title}</h2>
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent className="grid justify-items-start gap-3">
            {settings ? (
              <SearchableSelect
                label={title}
                options={options(list, saved[key])}
                value={selected[key]}
                onChange={(value) => {
                  setSelected((current) => ({ ...current, [key]: value }));
                  setNotice("");
                  setFailure("");
                }}
                disabled={busy}
                placeholder={`Choose a ${title.toLowerCase()}`}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                This setting is temporarily unavailable.
              </p>
            )}
          </CardContent>
        </Card>
      ))}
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
    </DashboardSettingsForm>
  );
}
