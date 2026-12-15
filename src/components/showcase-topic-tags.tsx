"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./ui/command";
import { Field, FieldDescription, FieldLabel } from "./ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

const maxTags = 5;
const maxTagLength = 24;

export function ShowcaseTopicTags({
  tags,
  suggestions,
  onChange,
  disabled,
}: {
  tags: string[];
  suggestions: string[];
  onChange: (tags: string[]) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const topic = query.trim().replace(/\s+/g, " ").toLowerCase();
  const atLimit = tags.length >= maxTags;
  const matches = suggestions
    .filter((tag) => !tags.includes(tag) && tag.includes(topic))
    .slice(0, 8);
  const canCreate =
    topic.length > 0 &&
    topic.length <= maxTagLength &&
    !tags.includes(topic) &&
    !matches.includes(topic);

  function addTag(tag: string) {
    if (disabled || atLimit || tags.includes(tag)) return;
    onChange([...tags, tag]);
    setQuery("");
    if (tags.length + 1 === maxTags) setOpen(false);
  }

  return (
    <Field className="gap-2" data-disabled={disabled}>
      <FieldLabel htmlFor="showcase-tags">Topic tags</FieldLabel>
      <div className="flex flex-wrap items-center gap-2">
        {tags.map((tag) => (
          <Badge
            key={tag}
            variant="secondary"
            className="max-w-full py-0 pr-0.5"
          >
            <span className="min-w-0 truncate">{tag}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={`Remove ${tag}`}
              disabled={disabled}
              onClick={() => onChange(tags.filter((item) => item !== tag))}
            >
              <X aria-hidden />
            </Button>
          </Badge>
        ))}
        <Popover open={open && !atLimit && !disabled} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              id="showcase-tags"
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || atLimit}
              aria-describedby="showcase-tags-hint"
            >
              <Plus data-icon="inline-start" /> Add tag
            </Button>
          </PopoverTrigger>
          <PopoverContent
            aria-label="Add a topic tag"
            align="start"
            className="max-w-[var(--radix-popover-content-available-width)] p-0"
          >
            <Command shouldFilter={false} label="Topic tags">
              <CommandInput
                aria-label="Search or create a topic tag"
                placeholder="Search or create a tag"
                value={query}
                onValueChange={setQuery}
                maxLength={maxTagLength}
              />
              <CommandList className="max-h-[min(15rem,var(--radix-popover-content-available-height))]">
                <CommandEmpty>
                  {tags.includes(topic)
                    ? "Tag already added."
                    : "Type to create a tag."}
                </CommandEmpty>
                {matches.length > 0 && (
                  <CommandGroup heading="Showcase tags">
                    {matches.map((tag) => (
                      <CommandItem
                        key={tag}
                        value={`suggestion:${tag}`}
                        onSelect={() => addTag(tag)}
                      >
                        {tag}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {canCreate && (
                  <CommandGroup>
                    <CommandItem
                      value={`custom:${topic}`}
                      onSelect={() => addTag(topic)}
                    >
                      <Plus aria-hidden /> Create “{topic}”
                    </CommandItem>
                  </CommandGroup>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
      <FieldDescription id="showcase-tags-hint">
        {tags.length}/{maxTags} tags. Up to {maxTagLength} characters per tag.
      </FieldDescription>
    </Field>
  );
}
