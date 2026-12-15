"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Command as CommandIcon,
  LayoutList,
  Search,
  Server,
  Shield,
  Smile,
  Terminal,
  Wrench,
} from "lucide-react";
import type { Command, CommandOption } from "@/lib/bot";
import { commandExamples } from "@/lib/command-examples";
import { exampleMessage } from "@/lib/command-preview";
import { cn } from "@/lib/utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./ui/accordion";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";
import {
  CommandDirectoryHeader,
  CommandDirectoryLayout,
} from "./command-directory-layout";
import { DiscordMessagePreview } from "./discord-message-preview";

const permissions = [
  [1n, "Kick Members"],
  [2n, "Ban Members"],
  [3n, "Administrator"],
  [4n, "Manage Channels"],
  [5n, "Manage Server"],
  [13n, "Manage Messages"],
  [27n, "Manage Nicknames"],
  [28n, "Manage Roles"],
  [40n, "Moderate Members"],
] as const;

const categoryIcons: Record<string, typeof Terminal> = {
  All: LayoutList,
  server: Server,
  moderation: Shield,
  utility: Wrench,
  fun: Smile,
};
const categoryOrder = ["server", "moderation", "utility", "fun"];
const batchSize = 18;

type CommandNode = {
  path: string;
  description: string;
  parameters: CommandOption[];
  children: CommandNode[];
  subcommandCount: number;
};

function permissionLabel(value: string | null) {
  if (value == null) return "Not listed";
  if (!/^\d+$/.test(value)) return value;
  const flags = BigInt(value);
  if (flags === 0n) return "Unavailable by default";
  const listed = permissions.filter(([bit]) => (flags & (1n << bit)) !== 0n);
  const known = listed.reduce((mask, [bit]) => mask | (1n << bit), 0n);
  return [
    ...listed.map(([, label]) => label),
    ...(known === flags ? [] : [`Discord permission flags ${flags & ~known}`]),
  ].join(", ");
}

function commandNode(
  path: string,
  description: string,
  options: CommandOption[] = [],
): CommandNode {
  const children: CommandNode[] = [];
  const parameters: CommandOption[] = [];
  for (const option of options) {
    if (option.type === 1 || option.type === 2) {
      children.push(
        commandNode(
          `${path} ${option.name}`,
          option.description,
          option.options,
        ),
      );
    } else {
      parameters.push(option);
    }
  }
  return {
    path,
    description,
    parameters,
    children,
    subcommandCount: children.reduce(
      (count, child) => count + (child.subcommandCount || 1),
      0,
    ),
  };
}

function matchesQuery(node: CommandNode, terms: string[]): boolean {
  const text = [
    node.path,
    node.description,
    ...node.parameters.map(({ name, description }) => `${name} ${description}`),
  ]
    .join(" ")
    .toLowerCase();
  return terms.every((term) => text.includes(term));
}

function filterCommand(node: CommandNode, terms: string[]): CommandNode | null {
  if (matchesQuery(node, terms)) return node;
  const children = node.children
    .map((child) => filterCommand(child, terms))
    .filter((child) => child !== null);
  if (!children.length) return null;
  return {
    ...node,
    children,
    subcommandCount: children.reduce(
      (count, child) => count + (child.subcommandCount || 1),
      0,
    ),
  };
}

function Usage({ node }: { node: CommandNode }) {
  return (
    <div className="grid gap-2.5">
      <h4 className="text-sm font-semibold text-foreground">Usage</h4>
      <code className="block wrap-anywhere rounded-md border border-border bg-black/70 px-3 py-2 font-mono text-xs text-foreground">
        {node.path}
        {node.parameters.map(({ name, required }) =>
          required ? ` <${name}>` : ` [${name}]`,
        )}
      </code>
      {node.parameters.length > 0 && (
        <dl className="grid gap-2 text-sm">
          {node.parameters.map(({ name, description, required }) => (
            <div key={name} className="grid gap-0.5">
              <dt className="font-mono text-xs text-foreground">
                {name}
                {required && (
                  <span className="ml-2 font-sans text-muted-foreground">
                    Required
                  </span>
                )}
              </dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function CommandRow({
  node,
  command,
  search,
  nested = false,
}: {
  node: CommandNode;
  command: Command;
  search: boolean;
  nested?: boolean;
}) {
  const branch = node.children.length > 0;
  const sample = !nested ? commandExamples.get(command.name) : undefined;
  const cooldown = nested
    ? command.cooldowns?.[node.path.split(" ").slice(1).join(" ")]
    : command.cooldown;

  return (
    <AccordionItem
      value={node.path}
      className={cn(
        nested
          ? "min-w-0 border-0 border-t border-border"
          : "min-w-0 rounded-[16px] border border-border bg-card/95 last:border-b data-[state=open]:border-white/20",
      )}
    >
      <AccordionTrigger
        className={cn(
          "group min-w-0 items-center gap-3 px-4 text-left hover:bg-white/[.035] hover:no-underline [&>svg]:translate-y-0 [&>svg]:-rotate-90 [&[data-state=open]>svg]:rotate-0",
          nested
            ? "min-h-12 rounded-none py-2.5 pl-5 sm:pl-6"
            : "min-h-15 rounded-[15px] py-3 sm:px-5",
        )}
      >
        <span
          className={cn(
            "flex min-w-0 flex-1 flex-col gap-1",
            branch
              ? "sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              : "sm:flex-row sm:items-baseline sm:gap-5",
          )}
        >
          <code className="wrap-anywhere font-mono text-[13px] font-semibold text-foreground sm:text-sm">
            {node.path}
          </code>
          {branch ? (
            <span className="shrink-0 text-xs font-normal text-muted-foreground">
              {node.subcommandCount}{" "}
              {node.subcommandCount === 1 ? "subcommand" : "subcommands"}
            </span>
          ) : (
            <span className="min-w-0 truncate text-sm font-normal text-muted-foreground">
              {node.description}
            </span>
          )}
        </span>
      </AccordionTrigger>

      <AccordionContent className="p-0 text-muted-foreground">
        <div
          className={cn(
            "grid gap-4 border-t border-border px-4 py-3.5 text-sm",
            nested ? "pl-5 sm:px-6" : "sm:px-5",
          )}
        >
          <p>{node.description}</p>
          {!branch && <Usage node={node} />}
          {!nested && (
            <div className="grid gap-1">
              <h4 className="text-sm font-semibold text-foreground">
                Default Discord permissions
              </h4>
              <p>{permissionLabel(command.permissions)}</p>
            </div>
          )}
          {cooldown != null && <p>Cooldown {cooldown}s</p>}
          {sample && (
            <div className="grid max-w-xl gap-2">
              <h4 className="text-sm font-semibold text-foreground">
                Discord example
              </h4>
              {sample.context && <p>{sample.context}</p>}
              <DiscordMessagePreview
                channel="bot-commands"
                preview={exampleMessage(sample)}
                composer={<code>{sample.invocation}</code>}
              />
            </div>
          )}
        </div>
        {branch && (
          <Accordion
            type="multiple"
            defaultValue={
              search
                ? node.children
                    .filter((child) => child.children.length)
                    .map((child) => child.path)
                : []
            }
            className="bg-black/25"
          >
            {node.children.map((child) => (
              <CommandRow
                key={child.path}
                node={child}
                command={command}
                search={search}
                nested
              />
            ))}
          </Accordion>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

export function CommandList({
  commands,
  initialQuery,
  unavailable = false,
}: {
  commands: Command[];
  initialQuery: string;
  unavailable?: boolean;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("All");
  const [limit, setLimit] = useState(batchSize);
  const input = useRef<HTMLInputElement>(null);
  const directory = useMemo(
    () =>
      commands.map((command) => ({
        command,
        node: commandNode(
          `/${command.name}`,
          command.description,
          command.options,
        ),
      })),
    [commands],
  );
  const counts = new Map<string, number>();
  for (const { command } of directory) {
    counts.set(command.category, (counts.get(command.category) ?? 0) + 1);
  }
  const categories = [
    "All",
    ...categoryOrder.filter((name) => counts.has(name)),
    ...[...counts.keys()]
      .filter((name) => !categoryOrder.includes(name))
      .sort(),
  ];
  const search = query.toLowerCase().trim().replace(/^\/+/, "");
  const terms = search.split(/\s+/).filter(Boolean);
  const visible = directory.flatMap(({ command, node }) => {
    if (category !== "All" && command.category !== category) return [];
    const match = filterCommand(node, terms);
    return match ? [{ command, node: match }] : [];
  });
  const shown = visible.slice(0, limit);
  const CategoryIcon = categoryIcons[category] ?? Terminal;

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          "input, textarea, select, [contenteditable=true], [role=dialog]",
        )
      )
        return;
      event.preventDefault();
      input.current?.focus();
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  return (
    <>
      <CommandDirectoryHeader
        search={
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              ref={input}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setLimit(batchSize);
              }}
              className="h-12 rounded-[14px] border-border bg-card pl-10 pr-10"
              aria-label="Search commands and subcommands"
              aria-keyshortcuts="/"
              placeholder="Search commands"
            />
            <kbd
              aria-hidden
              className="pointer-events-none absolute right-3 top-1/2 hidden size-6 -translate-y-1/2 place-items-center rounded-md border border-border bg-secondary font-mono text-xs text-muted-foreground md:grid"
            >
              /
            </kbd>
          </div>
        }
      >
        <span className="mb-4 grid size-10 place-items-center rounded-[12px] border border-border bg-card text-foreground sm:mb-5">
          <CommandIcon aria-hidden className="size-[18px]" />
        </span>
        <h1 className="text-[35px] leading-tight font-bold tracking-[-.05em] sm:text-[40px]">
          Commands
        </h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
          Browse Samy’s slash commands and see how to use them.
        </p>
      </CommandDirectoryHeader>

      <CommandDirectoryLayout
        sidebar={
          <div className="overflow-x-auto py-1 md:py-0">
            <p className="mb-2 hidden px-2 text-xs font-medium text-muted-foreground md:block">
              Categories
            </p>
            <ToggleGroup
              type="single"
              value={category}
              aria-label="Command categories"
              spacing={2}
              className="w-max gap-1.5 md:grid md:w-full"
              onValueChange={(name) => {
                if (!name) return;
                setCategory(name);
                setLimit(batchSize);
              }}
            >
              {categories.map((name) => {
                const Icon = categoryIcons[name] ?? Terminal;
                return (
                  <ToggleGroupItem
                    key={name}
                    value={name}
                    className="h-10 shrink-0 justify-start gap-2 rounded-[11px] border border-transparent px-2 text-muted-foreground hover:bg-secondary hover:text-foreground data-[state=on]:border-border data-[state=on]:bg-secondary data-[state=on]:text-foreground md:h-11 md:w-full"
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-border bg-card">
                      <Icon aria-hidden className="size-3.5" />
                    </span>
                    <span className="capitalize">
                      {name === "All" ? "All commands" : name}
                    </span>
                    <span className="ml-auto hidden pr-1 text-xs font-normal text-muted-foreground tabular-nums md:inline">
                      {name === "All" ? directory.length : counts.get(name)}
                    </span>
                  </ToggleGroupItem>
                );
              })}
            </ToggleGroup>
          </div>
        }
      >
        <section aria-labelledby="command-results-heading">
          <div className="mb-4 flex min-w-0 items-center gap-3 sm:mb-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-border bg-card">
              <CategoryIcon aria-hidden className="size-[17px]" />
            </span>
            <div className="min-w-0">
              <h2
                id="command-results-heading"
                className="text-xl font-semibold capitalize"
              >
                {search
                  ? "Search results"
                  : category === "All"
                    ? "All slash commands"
                    : category}
              </h2>
              <p role="status" className="text-sm text-muted-foreground">
                {visible.length} {visible.length === 1 ? "command" : "commands"}
              </p>
            </div>
          </div>

          <Accordion
            key={`${category}:${search}`}
            type="multiple"
            defaultValue={
              search
                ? shown
                    .filter(({ node }) => node.children.length)
                    .map(({ node }) => node.path)
                : []
            }
            className="grid grid-cols-1 gap-2.5"
          >
            {shown.map(({ command, node }) => (
              <CommandRow
                key={command.name}
                node={node}
                command={command}
                search={Boolean(search)}
              />
            ))}
          </Accordion>
          {!visible.length && (
            <p className="panel p-6 text-muted-foreground">
              {unavailable
                ? "The command directory is temporarily unavailable. Try again shortly."
                : !commands.length
                  ? "Samy has no commands available right now."
                  : "No commands match your search."}
            </p>
          )}
          {visible.length > limit && (
            <div className="mt-6 text-center">
              <Button
                variant="outline"
                onClick={() => setLimit(limit + batchSize)}
              >
                Show more commands
              </Button>
            </div>
          )}
        </section>
      </CommandDirectoryLayout>
    </>
  );
}
