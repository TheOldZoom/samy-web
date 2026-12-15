"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { Badge } from "./badge";
import { Button } from "./button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import { Field, FieldDescription, FieldLabel } from "./field";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export type TagPickerOption = { value: string; label: string };

export function TagPicker({
  label,
  values,
  options,
  onChange,
  disabled,
  addLabel,
  placeholder,
  popoverLabel,
  commandLabel,
  emptyMessage,
  optionGroupLabel,
  description,
  maxValues,
  maxValueLength,
  createValue,
  createLabel,
}: {
  label: string;
  values: string[];
  options: TagPickerOption[];
  onChange: (values: string[]) => void;
  disabled: boolean;
  addLabel: string;
  placeholder: string;
  popoverLabel: string;
  commandLabel: string;
  emptyMessage: ReactNode | ((query: string, values: string[]) => ReactNode);
  optionGroupLabel?: string;
  description?: ReactNode;
  maxValues?: number;
  maxValueLength?: number;
  createValue?: (query: string) => string;
  createLabel?: (value: string) => ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().replace(/\s+/g, " ").toLowerCase();
  const atLimit = maxValues !== undefined && values.length >= maxValues;
  const matches = options
    .filter(
      (option) =>
        !values.includes(option.value) &&
        option.label.toLowerCase().includes(normalizedQuery),
    )
    .slice(0, 8);
  const newValue = createValue?.(normalizedQuery) ?? "";
  const canCreate =
    Boolean(createValue) &&
    newValue.length > 0 &&
    (maxValueLength === undefined || newValue.length <= maxValueLength) &&
    !values.includes(newValue) &&
    !options.some((option) => option.value === newValue);
  const optionLabels = new Map(
    options.map((option) => [option.value, option.label]),
  );

  function addValue(value: string) {
    if (disabled || atLimit || values.includes(value)) return;
    onChange([...values, value]);
    setQuery("");
    if (maxValues !== undefined && values.length + 1 >= maxValues)
      setOpen(false);
  }

  return (
    <Field className="gap-2" data-disabled={disabled}>
      <FieldLabel htmlFor={`${id}-trigger`}>{label}</FieldLabel>
      <div className="flex flex-wrap items-center gap-2">
        {values.map((value) => {
          const valueLabel = optionLabels.get(value) ?? value;
          return (
            <Badge
              key={value}
              variant="secondary"
              className="max-w-full py-0 pr-0.5"
            >
              <span className="min-w-0 truncate">{valueLabel}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove ${valueLabel}`}
                disabled={disabled}
                onClick={() =>
                  onChange(values.filter((current) => current !== value))
                }
              >
                <X aria-hidden />
              </Button>
            </Badge>
          );
        })}
        <Popover open={open && !atLimit && !disabled} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              id={`${id}-trigger`}
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || atLimit}
              aria-describedby={description ? `${id}-hint` : undefined}
            >
              <Plus data-icon="inline-start" />
              {addLabel}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            aria-label={popoverLabel}
            align="start"
            className="max-w-[var(--radix-popover-content-available-width)] p-0"
          >
            <Command shouldFilter={false} label={commandLabel}>
              <CommandInput
                aria-label={placeholder}
                placeholder={placeholder}
                value={query}
                onValueChange={setQuery}
                maxLength={maxValueLength}
              />
              <CommandList className="max-h-[min(15rem,var(--radix-popover-content-available-height))]">
                <CommandEmpty>
                  {typeof emptyMessage === "function"
                    ? emptyMessage(newValue || normalizedQuery, values)
                    : emptyMessage}
                </CommandEmpty>
                {matches.length > 0 && (
                  <CommandGroup heading={optionGroupLabel}>
                    {matches.map((option) => (
                      <CommandItem
                        key={option.value}
                        value={`option:${option.value}`}
                        onSelect={() => addValue(option.value)}
                      >
                        {option.label}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {canCreate && (
                  <CommandGroup>
                    <CommandItem
                      value={`custom:${newValue}`}
                      onSelect={() => addValue(newValue)}
                    >
                      <Plus aria-hidden />
                      {createLabel?.(newValue) ?? `Create “${newValue}”`}
                    </CommandItem>
                  </CommandGroup>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
      {description && (
        <FieldDescription id={`${id}-hint`}>{description}</FieldDescription>
      )}
    </Field>
  );
}
