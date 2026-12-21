"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Pencil, RefreshCw } from "lucide-react";
import { DashboardPanel } from "./panel";
import { DashboardMessageEditor } from "./message-editor";
import { DiscordMessagePreview } from "@/components/discord/message-preview";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useScriptCompilation } from "@/hooks/use-script-compilation";
import { maxScriptLength } from "@/lib/builder-script";
import type { ScriptMessage } from "@/lib/script-message";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  MessageBuilder,
  useMessageBuilder,
} from "@/components/builder/message-builder";

const providers = {
  lastfm: "Last.fm",
  librefm: "Libre.fm",
  "custom-librefm": "Self-hosted Libre.fm (GNU FM)",
  listenbrainz: "ListenBrainz",
  "custom-listenbrainz": "Self-hosted ListenBrainz",
  koito: "Koito",
  maloja: "Maloja",
  statsfm: "stats.fm",
} as const;
type Provider = keyof typeof providers;

type MusicPreferences = {
  provider: Provider | null;
  base: string | null;
  account: string | null;
  hasKey: boolean;
  share: boolean;
  playingTemplate: string | null;
  lastPlayedTemplate: string | null;
};

type Mode = "playing" | "lastPlayed";
const previewEndpoint = "/api/account/music/preview";
type PreviewTrack = {
  title: string;
  artist?: string;
  album?: string;
  playing?: boolean;
  timestamp?: number;
  durationSeconds?: number;
  count?: number;
  artistCount?: number;
  albumCount?: number;
  totalCount?: number;
  trackUrl?: string;
  recordingMbid?: string;
  artwork?: string;
  koito?: { track?: number; artist?: number; album?: number };
};
type Playback = Record<Mode, PreviewTrack | null>;
type Listener = { name?: string; username?: string };
const noPlayback: Playback = { playing: null, lastPlayed: null };
const templateField = {
  playing: "playingTemplate",
  lastPlayed: "lastPlayedTemplate",
} as const;

export type MusicSettingsData = MusicPreferences & {
  defaultTemplates: Record<Mode, string>;
};

export function MusicSettings({
  settings,
  error,
  active = false,
  listener,
}: {
  settings: MusicSettingsData | null;
  error?: string;
  active?: boolean;
  listener?: Listener;
}) {
  return (
    <div id="music" className="grid gap-5 scroll-mt-24">
      {settings ? (
        <MusicEditor initial={settings} active={active} listener={listener} />
      ) : (
        <DashboardPanel title="Music">
          <Alert variant="destructive">
            <AlertDescription>
              {error ?? "Music settings are unavailable."}
            </AlertDescription>
          </Alert>
        </DashboardPanel>
      )}
    </div>
  );
}

function MusicEditor({
  initial,
  active,
  listener,
}: {
  initial: MusicSettingsData;
  active: boolean;
  listener?: Listener;
}) {
  const [settings, setSettings] = useState(initial);
  const [provider, setProvider] = useState<Provider>(
    initial.provider ?? "listenbrainz",
  );
  const [base, setBase] = useState(initial.base ?? "");
  const [account, setAccount] = useState(initial.account ?? "");
  const [key, setKey] = useState("");
  const [mode, setMode] = useState<Mode | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [snapshot, setSnapshot] = useState<{
    key: string;
    data: Playback;
    failed?: boolean;
  }>();
  const playbackKey = JSON.stringify([
    settings.provider,
    settings.base,
    settings.account,
    refresh,
  ]);
  const playback =
    settings.provider && snapshot?.key === playbackKey
      ? snapshot.data
      : noPlayback;
  const playbackPending = Boolean(
    settings.provider && active && snapshot?.key !== playbackKey,
  );
  const playbackFailed = Boolean(
    settings.provider && snapshot?.key === playbackKey && snapshot.failed,
  );
  const selected = mode ?? (playback.playing ? "playing" : "lastPlayed");

  useEffect(() => {
    if (!active || !settings.provider) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/account/music/playback", {
          signal: controller.signal,
        });
        const result = (await response.json()) as { data?: Playback };
        if (!response.ok || !result.data) throw new Error();
        if (!controller.signal.aborted)
          setSnapshot({ key: playbackKey, data: result.data });
      } catch {
        if (!controller.signal.aborted)
          setSnapshot({ key: playbackKey, data: noPlayback, failed: true });
      }
    }
    void load();
    return () => controller.abort();
  }, [active, playbackKey, settings.provider]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    area: "connection" | "embed";
    message: string;
    error?: boolean;
  }>();
  const instance = provider === "koito" || provider === "maloja";
  const custom =
    instance ||
    provider === "custom-listenbrainz" ||
    provider === "custom-librefm";
  const lastFm = provider === "lastfm";
  const libreFm = provider === "librefm" || provider === "custom-librefm";
  const canConnect =
    (!custom || Boolean(base.trim())) &&
    (lastFm
      ? Boolean(account.trim() && key.trim())
      : libreFm
        ? Boolean(account.trim())
        : instance || Boolean(account.trim() || key.trim()));

  async function update(
    method: string,
    resource: string,
    data: unknown,
    success: string,
  ) {
    const area =
      resource === "preferences" &&
      data &&
      typeof data === "object" &&
      ("playingTemplate" in data || "lastPlayedTemplate" in data)
        ? "embed"
        : "connection";
    setBusy(true);
    setFeedback(undefined);
    try {
      const response = await fetch(`/api/account/music/${resource}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: data === undefined ? undefined : JSON.stringify(data),
      });
      const result = (await response.json()) as {
        data?: MusicPreferences;
        error?: { message: string };
      };
      if (!response.ok || !result.data) {
        setFeedback({
          area,
          error: true,
          message:
            result.error?.message ?? "Music settings could not be saved.",
        });
        return false;
      }
      setSettings({
        ...result.data,
        defaultTemplates: initial.defaultTemplates,
      });
      if (resource === "connection") setRefresh((value) => value + 1);
      setFeedback({ area, message: success });
      return true;
    } catch {
      setFeedback({
        area,
        error: true,
        message: "Music settings could not be saved. Try again.",
      });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      await update(
        "PUT",
        "connection",
        {
          provider,
          base: custom ? base : "",
          account: instance ? "" : account,
          key,
        },
        `Connected to ${providers[provider]}.`,
      )
    )
      setKey("");
  }

  function changeProvider(next: Provider) {
    setProvider(next);
    setBase(next === settings.provider ? (settings.base ?? "") : "");
    setAccount(next === settings.provider ? (settings.account ?? "") : "");
    setKey("");
  }

  function status(area: "connection" | "embed") {
    if (feedback?.area !== area) return null;
    return feedback.error ? (
      <Alert variant="destructive">
        <AlertDescription>{feedback.message}</AlertDescription>
      </Alert>
    ) : (
      <p role="status" className="text-sm text-muted-foreground">
        {feedback.message}
      </p>
    );
  }

  return (
    <>
      <DashboardPanel
        title="Music"
        description="Connect the service Samy uses for /fm and /scrobble."
      >
        <div className="grid max-w-xl gap-5">
          {settings.provider && (
            <p className="text-sm">
              Connected to <strong>{providers[settings.provider]}</strong>
              {settings.account && (
                <>
                  {" "}
                  as <strong>{settings.account}</strong>
                </>
              )}
              {settings.hasKey && (
                <span className="text-muted-foreground"> · API key saved</span>
              )}
            </p>
          )}
          <form
            className="grid gap-4"
            onSubmit={connect}
            autoComplete="off"
            noValidate
          >
            <fieldset disabled={busy} className="grid gap-4">
              <Field>
                <FieldLabel htmlFor="music-provider">Provider</FieldLabel>
                <SearchableSelect
                  id="music-provider"
                  label="Provider"
                  options={Object.entries(providers).map(([id, label]) => ({
                    id,
                    label,
                  }))}
                  value={provider}
                  disabled={busy}
                  onChange={(value) => changeProvider(value as Provider)}
                />
              </Field>
              {custom && (
                <Field>
                  <FieldLabel htmlFor="music-base">Server URL</FieldLabel>
                  <Input
                    id="music-base"
                    type="url"
                    maxLength={300}
                    required
                    value={base}
                    onChange={(event) => setBase(event.target.value)}
                    placeholder="https://scrobbles.example.com"
                  />
                </Field>
              )}
              {!instance && (
                <Field>
                  <FieldLabel htmlFor="music-account">Username</FieldLabel>
                  <Input
                    id="music-account"
                    required={lastFm || libreFm || provider === "statsfm"}
                    maxLength={100}
                    value={account}
                    onChange={(event) => setAccount(event.target.value)}
                  />
                </Field>
              )}
              <Field>
                <FieldLabel htmlFor="music-key">
                  {lastFm ? "Last.fm API key" : "API token"}
                </FieldLabel>
                <Input
                  id="music-key"
                  type="password"
                  autoComplete="new-password"
                  required={lastFm}
                  maxLength={512}
                  value={key}
                  onChange={(event) => setKey(event.target.value)}
                />
                <FieldDescription>
                  {lastFm ? (
                    <a
                      href="https://www.last.fm/api/account/create"
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2"
                    >
                      Get a Last.fm API key
                    </a>
                  ) : libreFm ? (
                    "Enter your Libre.fm username. Use an API key if your instance requires one."
                  ) : provider === "statsfm" ? (
                    "Enter your stats.fm username. No API key is needed for public profiles."
                  ) : instance ? (
                    "Enter a token if your instance requires one."
                  ) : (
                    "Enter a public username or your ListenBrainz token."
                  )}
                </FieldDescription>
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy || !canConnect}>
                  {settings.provider === provider
                    ? "Update connection"
                    : settings.provider
                      ? "Switch provider"
                      : "Connect"}
                </Button>
                {settings.provider && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={async () => {
                      if (
                        await update(
                          "DELETE",
                          "connection",
                          undefined,
                          "Music account disconnected.",
                        )
                      )
                        setKey("");
                    }}
                  >
                    Disconnect
                  </Button>
                )}
              </div>
            </fieldset>
          </form>
          <Field>
            <div className="flex items-center gap-3">
              <Switch
                id="music-share"
                checked={settings.share}
                disabled={busy || !settings.provider}
                onCheckedChange={(share) =>
                  void update(
                    "PATCH",
                    "preferences",
                    { share },
                    share
                      ? "Listening profile is now shared."
                      : "Listening profile is now private.",
                  )
                }
              />
              <FieldLabel htmlFor="music-share">
                Allow others to look up my listening profile
              </FieldLabel>
            </div>
          </Field>
          {status("connection")}
        </div>
      </DashboardPanel>
      <MusicTemplatePanel
        key={selected}
        mode={selected}
        chooseMode={setMode}
        settings={settings}
        playback={playback}
        playbackPending={playbackPending}
        playbackFailed={playbackFailed}
        refreshPlayback={() => setRefresh((value) => value + 1)}
        listener={listener}
        busy={busy}
        beginEdit={() => setMode(selected)}
        save={(template) =>
          update(
            "PATCH",
            "preferences",
            { [templateField[selected]]: template },
            template === null ? "Default message restored." : "Message saved.",
          )
        }
        feedback={status("embed")}
      />
    </>
  );
}

function MusicTemplatePanel({
  mode,
  chooseMode,
  settings,
  playback,
  playbackPending,
  playbackFailed,
  refreshPlayback,
  listener,
  busy,
  beginEdit,
  save,
  feedback,
}: {
  mode: Mode;
  chooseMode: (mode: Mode) => void;
  settings: MusicSettingsData;
  playback: Playback;
  playbackPending: boolean;
  playbackFailed: boolean;
  refreshPlayback: () => void;
  listener?: Listener;
  busy: boolean;
  beginEdit: () => void;
  save: (template: string | null) => Promise<boolean>;
  feedback: React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [showDefault, setShowDefault] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const playing = mode === "playing";
  const label = playing ? "Now playing" : "Last played";
  const stateTemplate = settings[templateField[mode]];
  const defaultScript = settings.defaultTemplates[mode];
  const previewingDefault = Boolean(stateTemplate && showDefault);
  const savedScript = stateTemplate ?? defaultScript;
  const item = playback[mode] ?? (playing ? playback.lastPlayed : null);
  const context = {
    playing,
    provider: settings.provider ?? "listenbrainz",
    track: item,
    account: settings.account ?? undefined,
    listener,
  };
  const builder = useMessageBuilder({
    initialScript: savedScript,
    endpoint: previewEndpoint,
    context,
    importContext: { layoutOnly: true },
    previewEnabled: editing || !previewingDefault,
  });
  const defaultPreview = useScriptCompilation<ScriptMessage>(
    previewEndpoint,
    !editing && previewingDefault ? defaultScript : "",
    0,
    context,
  );
  const preview = previewingDefault ? defaultPreview?.preview : builder.preview;
  const dirty = builder.script !== savedScript;
  const description = playbackPending
    ? "Loading your playback…"
    : playbackFailed
      ? "Couldn’t load your playback. Showing a sample track."
      : playback[mode]
        ? "Previewing your listening activity."
        : playing && playback.lastPlayed
          ? "Nothing is playing right now. Previewing with your last listen."
          : "Showing a sample track.";
  const refresh = (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={!settings.provider || playbackPending}
      onClick={refreshPlayback}
    >
      <RefreshCw data-icon="inline-start" /> Refresh playback
    </Button>
  );

  function close() {
    builder.reset(savedScript);
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  if (editing) {
    return (
      <DashboardMessageEditor
        title={`Edit ${label.toLowerCase()} message`}
        description="Choose Text, Embed, or Components V2 and insert listening variables."
        busy={busy}
        dirty={dirty}
        valid={builder.hasScript && builder.script.length <= maxScriptLength}
        withSidebar={false}
        onClose={close}
        onSave={async () => {
          if (
            await save(builder.script === defaultScript ? null : builder.script)
          ) {
            setShowDefault(false);
            setEditing(false);
            requestAnimationFrame(() => editButton.current?.focus());
          }
        }}
        reset={{
          detail:
            "Restore Samy’s default Components V2 message for this playback state.",
          disabled: !stateTemplate && !dirty,
          action: async () => {
            if (await save(null)) builder.reset(defaultScript);
          },
        }}
        actions={refresh}
      >
        <MessageBuilder
          builder={builder}
          variables="music"
          disabled={busy}
          showScriptChecks={false}
          description={description}
        />
        <div className="mt-3">{feedback}</div>
      </DashboardMessageEditor>
    );
  }

  return (
    <DashboardPanel
      title="/fm messages"
      description="Customize what Samy sends while a song is playing and after it ends."
      actions={
        <Button
          type="button"
          ref={editButton}
          variant="outline"
          size="sm"
          onClick={() => {
            beginEdit();
            if (previewingDefault) builder.reset(defaultScript);
            setEditing(true);
          }}
        >
          <Pencil data-icon="inline-start" />{" "}
          {previewingDefault ? "Edit default" : "Edit message"}
        </Button>
      }
    >
      <div className="grid max-w-xl min-w-0 gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Playback state"
          >
            <Button
              type="button"
              size="sm"
              variant={playing ? "secondary" : "outline"}
              aria-pressed={playing}
              onClick={() => chooseMode("playing")}
            >
              Now playing
            </Button>
            <Button
              type="button"
              size="sm"
              variant={!playing ? "secondary" : "outline"}
              aria-pressed={!playing}
              onClick={() => chooseMode("lastPlayed")}
            >
              Last played
            </Button>
          </div>
          {refresh}
          {stateTemplate && (
            <Button
              type="button"
              size="sm"
              variant={showDefault ? "secondary" : "outline"}
              aria-pressed={showDefault}
              onClick={() => setShowDefault((value) => !value)}
            >
              Preview default
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground" role="status">
          {description}
        </p>
        <DiscordMessagePreview preview={preview ?? null} />
        {previewingDefault && defaultPreview?.error && (
          <p className="text-sm text-danger" role="alert">
            {defaultPreview.error}
          </p>
        )}
        {feedback}
      </div>
    </DashboardPanel>
  );
}
