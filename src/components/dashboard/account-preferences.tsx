"use client";

import { useId, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DashboardPanel } from "./panel";
import { DashboardSettingsForm } from "./settings-form";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  sharingLabels,
  type Birthday,
  type ProfilePreferences,
} from "@/lib/profile";
import { SearchableSelect } from "@/components/ui/searchable-select";

type Option = { id: string; label: string };

type AccountValues = {
  timezone: string | null;
  translateLanguage: string | null;
  birthday: Birthday | null;
  profile: ProfilePreferences | null;
};

type Preferences = AccountValues & {
  timeZones: Option[];
  languages?: Option[];
};

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
});
const months = Array.from({ length: 12 }, (_, index) =>
  monthFormat.format(new Date(Date.UTC(2000, index, 1))),
);
const sharingFields = Object.keys(sharingLabels) as Array<
  keyof typeof sharingLabels
>;
const selectClassName =
  "h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm focus-visible:ring-2 focus-visible:ring-ring";

function editableValues(settings: AccountValues | null) {
  return {
    timezone: settings?.timezone ?? "",
    translateLanguage: settings?.translateLanguage ?? "",
    birthdayMonth: settings?.birthday ? String(settings.birthday.month) : "",
    birthdayDay: settings?.birthday ? String(settings.birthday.day) : "",
    profile: settings?.profile ?? null,
  };
}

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
  const monthId = useId();
  const dayId = useId();
  const [selected, setSelected] = useState(() => editableValues(settings));
  const [saved, setSaved] = useState(() => editableValues(settings));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState(error ?? "");

  const changes: Partial<Omit<AccountValues, "profile">> = {};
  for (const { key } of fields) {
    if (selected[key] !== saved[key]) changes[key] = selected[key] || null;
  }

  const { birthdayMonth, birthdayDay } = selected;
  const birthdayChanged =
    birthdayMonth !== saved.birthdayMonth || birthdayDay !== saved.birthdayDay;
  const lastDay = birthdayMonth
    ? new Date(Date.UTC(2000, Number(birthdayMonth), 0)).getUTCDate()
    : 31;
  const validBirthday =
    (!birthdayMonth && !birthdayDay) ||
    Boolean(birthdayMonth && birthdayDay && Number(birthdayDay) <= lastDay);
  if (birthdayChanged)
    changes.birthday =
      birthdayMonth && birthdayDay
        ? { month: Number(birthdayMonth), day: Number(birthdayDay) }
        : null;

  const profileChanges = Object.fromEntries(
    sharingFields.flatMap((field) => {
      const value = selected.profile?.[field];
      return value !== undefined && value !== saved.profile?.[field]
        ? [[field, value]]
        : [];
    }),
  );
  const payload = {
    ...changes,
    ...(Object.keys(profileChanges).length ? { profile: profileChanges } : {}),
  };

  function change(values: Partial<ReturnType<typeof editableValues>>) {
    setSelected((current) => ({ ...current, ...values }));
    setNotice("");
    setFailure("");
  }

  function changeSharing(key: keyof ProfilePreferences, value: boolean) {
    if (selected.profile)
      change({ profile: { ...selected.profile, [key]: value } });
  }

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
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        data?: AccountValues;
        error?: { message?: string };
      };
      if (!response.ok || !result.data)
        throw new Error(result.error?.message ?? "Settings could not be saved");
      const next = editableValues(result.data);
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
      dirty={settings !== null && Object.keys(payload).length > 0}
      valid={validBirthday}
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
        <DashboardPanel
          key={key}
          headingId={key}
          title={title}
          description={description}
        >
          <div className="grid justify-items-start gap-3">
            {settings ? (
              <SearchableSelect
                label={title}
                options={options(list, saved[key])}
                value={selected[key]}
                onChange={(value) => change({ [key]: value })}
                disabled={busy}
                placeholder={`Choose a ${title.toLowerCase()}`}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                This setting is temporarily unavailable.
              </p>
            )}
          </div>
        </DashboardPanel>
      ))}
      {settings && (
        <DashboardPanel
          title="Birthday"
          description="Set the month and day Samy uses for birthday announcements."
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5 text-sm">
              <label htmlFor={monthId}>Month</label>
              <select
                id={monthId}
                className={selectClassName}
                value={birthdayMonth}
                disabled={busy}
                onChange={(event) => {
                  const month = event.target.value;
                  const max = month
                    ? new Date(Date.UTC(2000, Number(month), 0)).getUTCDate()
                    : 31;
                  change({
                    birthdayMonth: month,
                    birthdayDay: Number(birthdayDay) > max ? "" : birthdayDay,
                  });
                }}
              >
                <option value="">Choose month</option>
                {months.map((month, index) => (
                  <option key={month} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5 text-sm">
              <label htmlFor={dayId}>Day</label>
              <select
                id={dayId}
                className={selectClassName}
                value={birthdayDay}
                disabled={busy}
                onChange={(event) =>
                  change({ birthdayDay: event.target.value })
                }
              >
                <option value="">Choose day</option>
                {Array.from({ length: lastDay }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    {index + 1}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            disabled={busy || (!birthdayMonth && !birthdayDay)}
            onClick={() => change({ birthdayMonth: "", birthdayDay: "" })}
          >
            Clear birthday
          </Button>
        </DashboardPanel>
      )}
      {settings && !selected.profile && (
        <DashboardPanel
          headingId="profile-preferences"
          title="Profile preferences"
          description="Profile preferences are temporarily unavailable."
        >
          <Button
            type="button"
            variant="outline"
            onClick={() => window.location.reload()}
          >
            Reload settings
          </Button>
        </DashboardPanel>
      )}
      {selected.profile && (
        <DashboardPanel
          headingId="profile-preferences"
          title="Profile preferences"
          description="Anyone can view your profile. Choose which details to share."
        >
          <fieldset disabled={busy} className="min-w-0">
            <legend className="sr-only">Details shared on your profile</legend>
            <div className="mt-1 divide-y divide-border">
              {sharingFields.map((key) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-4 py-2.5 text-sm"
                >
                  {sharingLabels[key]}
                  <Switch
                    checked={selected.profile?.[key] ?? false}
                    onCheckedChange={(checked) => changeSharing(key, checked)}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        </DashboardPanel>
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
    </DashboardSettingsForm>
  );
}
