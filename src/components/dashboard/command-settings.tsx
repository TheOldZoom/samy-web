"use client";

import Counter from "@/components/ui/counter";
import { useId, useRef, useState } from "react";
import { ArrowUpRight, Search, SlidersHorizontal, X } from "lucide-react";
import type { GuildData } from "@/lib/dashboard";
import type {
  DashboardCommand,
  DashboardFeatures,
  SaveFeature,
} from "@/lib/dashboard-features";
import { cn } from "@/lib/utils";
import { DashboardConfirm } from "./confirm";
import { FeatureIdPicker } from "./module-settings";
import {
  useDashboardNavigationGuard,
  useUnsavedChanges,
} from "./navigation-guard";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";
import { SearchableSelect } from "../ui/searchable-select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "../ui/sheet";
import { Switch } from "../ui/switch";

const commandAvailable = (command: DashboardCommand) =>
  command.enabled && command.moduleEnabled && command.categoryEnabled;
const statusOptions = [
  { id: "", label: "Any status" },
  { id: "active", label: "Available" },
  { id: "inactive", label: "Unavailable" },
];

export function DashboardCommandSettings({
  features,
  guild,
  busy,
  save,
}: {
  features: DashboardFeatures;
  guild: GuildData;
  busy: boolean;
  save: SaveFeature;
}) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    title: string;
    detail: string;
    run: () => void;
  } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const allowNavigation = useDashboardNavigationGuard();
  const moduleFor = (command: DashboardCommand) =>
    features.modules.find((module) => module.id === command.module);
  const canEdit = (command: DashboardCommand) =>
    !command.essential &&
    (features.isAdmin ||
      (!moduleFor(command)?.adminOnly && command.category !== "moderation"));
  const term = query.trim().toLowerCase();
  const visible = features.commands.filter(
    (command) =>
      (!categoryFilter || command.category === categoryFilter) &&
      (!statusFilter ||
        commandAvailable(command) === (statusFilter === "active")) &&
      (!term ||
        [
          command.name,
          command.description,
          moduleFor(command)?.name ?? "",
        ].some((text) => text.toLowerCase().includes(term))),
  );
  const editableIds = visible.filter(canEdit).map(({ id }) => id);
  const selectedIds = editableIds.filter((id) => selected.includes(id));
  const activeCommand = features.commands.find(
    (command) => command.id === editing,
  );

  function closeEditor() {
    const close = () => setEditing(null);
    if (allowNavigation(close, "editor")) close();
  }

  function changeSelected(enabled: boolean) {
    const run = async () => {
      if (await save({ target: "command", ids: selectedIds, enabled }))
        setSelected([]);
    };
    if (enabled) void run();
    else
      setConfirmation({
        title: "Disable selected commands?",
        detail: `${selectedIds.length} selected ${selectedIds.length === 1 ? "command will" : "commands will"} be disabled in this server.`,
        run,
      });
  }

  return (
    <>
      <section className="panel overflow-hidden" aria-label="Command directory">
        <div className="grid gap-3 border-b border-border p-3.5 sm:p-4 lg:grid-cols-[minmax(0,1fr)_12rem]">
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              role="searchbox"
              type="text"
              aria-label="Search commands"
              placeholder="Search commands…"
              className="bg-background pr-10 pl-9"
              value={query}
              onChange={(event) => {
                setSelected([]);
                setQuery(event.target.value);
              }}
            />
            {query && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Clear search"
                type="button"
                className="absolute top-1/2 right-2 -translate-y-1/2"
                onClick={() => {
                  setQuery("");
                  setSelected([]);
                }}
              >
                <X />
              </Button>
            )}
          </div>
          <SearchableSelect
            label="Command status"
            options={statusOptions}
            value={statusFilter}
            onChange={(status) => {
              setStatusFilter(status);
              setSelected([]);
            }}
          />
          <div
            className="flex flex-wrap gap-1.5 lg:col-span-2"
            role="group"
            aria-label="Command categories"
          >
            {[
              { id: "", name: "All categories" },
              ...features.categories.filter((category) =>
                features.commands.some(
                  (command) => command.category === category.id,
                ),
              ),
            ].map((category) => (
              <Button
                key={category.id}
                variant={categoryFilter === category.id ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={categoryFilter === category.id}
                type="button"
                onClick={() => {
                  setCategoryFilter(category.id);
                  setSelected([]);
                }}
              >
                {category.name}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3.5 py-2.5 sm:px-4">
          <div className="flex items-center gap-2.5">
            <Checkbox
              aria-label="Select visible commands"
              disabled={busy || !editableIds.length}
              checked={
                selectedIds.length === 0
                  ? false
                  : selectedIds.length === editableIds.length
                    ? true
                    : "indeterminate"
              }
              onCheckedChange={(checked) =>
                setSelected(checked ? editableIds : [])
              }
            />
            <span
              role="status"
              className="text-sm tabular-nums text-muted-foreground"
            >
              {selectedIds.length ? (
                <>
                  <Counter value={selectedIds.length} /> selected
                </>
              ) : (
                <>
                  <Counter value={visible.length} />{" "}
                  {visible.length === 1 ? "command" : "commands"}
                </>
              )}
            </span>
          </div>
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => setSelected([])}
              >
                Clear selection
              </Button>
              <Button
                size="sm"
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => changeSelected(true)}
              >
                Enable selected
              </Button>
              <Button
                size="sm"
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => changeSelected(false)}
              >
                Disable selected
              </Button>
            </div>
          )}
        </div>
        {features.categories.map((category) => {
          const commands = visible.filter(
            (command) => command.category === category.id,
          );
          if (!commands.length) return null;
          return (
            <section
              key={category.id}
              aria-labelledby={`category-${category.id}`}
              className="border-b border-border last:border-b-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/75 px-3.5 py-2 sm:px-4">
                <h2
                  id={`category-${category.id}`}
                  className="text-sm font-semibold"
                >
                  {category.name}
                </h2>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  {category.enabled ? "Category enabled" : "Category disabled"}
                  <Switch
                    size="sm"
                    checked={category.enabled}
                    aria-label={`Enable ${category.name} category`}
                    disabled={
                      busy ||
                      (!features.isAdmin && category.id === "moderation")
                    }
                    onCheckedChange={(enabled) => {
                      const run = () => {
                        void save({
                          target: "category",
                          id: category.id,
                          enabled,
                        });
                      };
                      if (enabled) run();
                      else
                        setConfirmation({
                          title: `Disable ${category.name} commands?`,
                          detail:
                            "Commands in this category will become unavailable. Their settings will still apply when you enable the category again.",
                          run,
                        });
                    }}
                  />
                </label>
              </div>
              <ul className="divide-y divide-border" role="list">
                {commands.map((command) => {
                  const editable = canEdit(command);
                  const checked = selected.includes(command.id);
                  const owner = moduleFor(command);
                  const status = !command.moduleEnabled
                    ? "Module disabled"
                    : !command.categoryEnabled
                      ? "Category disabled"
                      : command.enabled
                        ? "Available"
                        : "Disabled";
                  return (
                    <li
                      key={command.id}
                      className={cn(
                        "grid min-w-0 grid-cols-[1.25rem_minmax(0,1fr)_auto] items-start gap-x-2.5 gap-y-1.5 px-3.5 py-3 sm:gap-x-3 sm:px-4 xl:grid-cols-[1.25rem_minmax(0,1fr)_9.5rem_5rem] xl:items-center",
                        checked && "bg-accent/70",
                      )}
                    >
                      {editable ? (
                        <Checkbox
                          className="mt-0.5"
                          checked={checked}
                          aria-label={`Select ${command.name}`}
                          disabled={busy}
                          onCheckedChange={(value) =>
                            setSelected(
                              value
                                ? [...selected, command.id]
                                : selected.filter((id) => id !== command.id),
                            )
                          }
                        />
                      ) : (
                        <span />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <h3 className="font-mono text-sm font-medium wrap-anywhere">
                            {command.name}
                          </h3>
                          {owner && (
                            <span className="rounded bg-secondary px-1.5 py-0.5 text-[11px] leading-4 text-muted-foreground">
                              {owner.name}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {command.description}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "col-start-2 row-start-2 flex items-center gap-1.5 text-xs xl:col-start-auto xl:row-start-auto",
                          commandAvailable(command)
                            ? "text-success"
                            : "text-muted-foreground",
                        )}
                      >
                        <span
                          className="size-1.5 rounded-full bg-current"
                          aria-hidden
                        />
                        {command.essential ? "Required" : status}
                      </span>
                      <div className="col-start-3 row-span-2 row-start-1 flex items-center gap-1.5 xl:col-start-auto xl:row-span-1 xl:row-start-auto">
                        {editable && (
                          <Button
                            size="icon-sm"
                            type="button"
                            variant="ghost"
                            aria-label={`Settings for ${command.name}`}
                            onClick={(event) => {
                              trigger.current = event.currentTarget;
                              setEditing(command.id);
                            }}
                          >
                            <SlidersHorizontal />
                          </Button>
                        )}
                        <Switch
                          checked={command.enabled}
                          aria-label={`Enable ${command.name}`}
                          disabled={busy || !editable}
                          onCheckedChange={(enabled) =>
                            void save({
                              target: "command",
                              id: command.id,
                              enabled,
                            })
                          }
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {!visible.length && (
          <p className="p-5 text-sm text-muted-foreground">
            No commands match these filters.
          </p>
        )}
      </section>
      <Sheet
        open={Boolean(activeCommand)}
        onOpenChange={(open) => {
          if (!open && !busy) closeEditor();
        }}
      >
        {activeCommand && (
          <SheetContent
            side="right"
            className="w-full gap-0 overflow-y-auto sm:max-w-md"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              trigger.current?.focus();
            }}
          >
            <SheetHeader className="border-b border-border pr-12">
              <SheetTitle className="font-mono text-xl wrap-anywhere">
                {activeCommand.name}
              </SheetTitle>
              <SheetDescription>{activeCommand.description}</SheetDescription>
            </SheetHeader>
            <CommandForm
              key={activeCommand.id}
              command={activeCommand}
              guild={guild}
              busy={busy}
              close={closeEditor}
              save={save}
            />
          </SheetContent>
        )}
      </Sheet>
      <DashboardConfirm
        open={Boolean(confirmation)}
        setOpen={(open) => {
          if (!open) setConfirmation(null);
        }}
        title={confirmation?.title ?? "Disable commands?"}
        detail={confirmation?.detail ?? ""}
        action="Disable commands"
        confirm={() => confirmation?.run()}
      />
    </>
  );
}

function CommandForm({
  command,
  guild,
  busy,
  close,
  save,
}: {
  command: DashboardCommand;
  guild: GuildData;
  busy: boolean;
  close: () => void;
  save: SaveFeature;
}) {
  const id = useId();
  const [draft, setDraft] = useState<{
    channelIds: string[];
    roleIds: string[];
    cooldown: string;
  } | null>(null);
  const initial = {
    channelIds: command.config.channelIds ?? [],
    roleIds: command.config.roleIds ?? [],
    cooldown: command.config.cooldown?.toString() ?? "",
  };
  const config = draft ?? initial;
  const dirty =
    draft !== null && JSON.stringify(config) !== JSON.stringify(initial);
  const cooldown = config.cooldown.trim();
  const valid =
    cooldown === "" ||
    (/^\d*\.?\d+$/.test(cooldown) && Number(cooldown) <= 3600);
  useUnsavedChanges(dirty);

  return (
    <form
      noValidate
      className="grid min-w-0 gap-5 p-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (
          dirty &&
          valid &&
          (await save({
            target: "command",
            id: command.id,
            config: {
              ...config,
              cooldown: cooldown === "" ? null : Number(cooldown),
            },
          }))
        )
          setDraft(null);
      }}
    >
      <p className="text-sm text-muted-foreground">
        Leave a role or channel list empty to allow all.
      </p>
      <FeatureIdPicker
        label="Allowed channels"
        resources={
          guild.lockdownChannels?.filter((channel) => channel.textBased) ??
          guild.channels
        }
        values={config.channelIds}
        disabled={busy}
        onChange={(channelIds) => setDraft({ ...config, channelIds })}
      />
      <FeatureIdPicker
        label="Allowed roles"
        resources={guild.roles}
        values={config.roleIds}
        disabled={busy}
        onChange={(roleIds) => setDraft({ ...config, roleIds })}
      />
      <Field>
        <FieldLabel htmlFor={id}>Cooldown (seconds)</FieldLabel>
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          aria-invalid={!valid}
          aria-describedby={`${id}-hint`}
          placeholder={
            command.cooldown === null
              ? "Command default"
              : `Default: ${command.cooldown}`
          }
          disabled={busy}
          value={config.cooldown}
          onChange={(event) =>
            setDraft({ ...config, cooldown: event.target.value })
          }
        />
        <FieldDescription
          id={`${id}-hint`}
          className={valid ? undefined : "text-danger"}
        >
          {valid
            ? "Leave blank to use the command’s default cooldown."
            : "Enter a number from 0 to 3600."}
        </FieldDescription>
      </Field>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" disabled={busy} onClick={close}>
          Close
        </Button>
        <Button type="submit" disabled={busy || !dirty || !valid}>
          Save changes <ArrowUpRight data-icon="inline-end" />
        </Button>
      </div>
    </form>
  );
}
