"use client";

import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

type Option = { id: string; label: string };

export function SearchableSelect({
  id,
  label,
  options,
  value,
  onChange,
  disabled,
  placeholder,
}: {
  id?: string;
  label?: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selection = options.find((option) => option.id === value)?.label;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="w-full justify-between font-medium"
          disabled={disabled}
          aria-label={label && selection ? `${label}, ${selection}` : label}
        >
          <span
            className={cn("truncate", !selection && "text-muted-foreground")}
          >
            {selection || placeholder}
          </span>
          <ChevronsUpDown
            data-icon="inline-end"
            className="text-muted-foreground"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-36 max-w-[var(--radix-popover-content-available-width)] p-0"
      >
        <Command>
          <CommandInput
            placeholder={
              label ? `Search ${label.toLowerCase()}` : "Search options"
            }
          />
          <CommandList className="max-h-[min(15rem,var(--radix-popover-content-available-height))]">
            <CommandEmpty>No matching options.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.id}
                  value={option.id || "default-option"}
                  keywords={[option.label]}
                  onSelect={() => {
                    onChange(option.id);
                    setOpen(false);
                  }}
                >
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    {option.label}
                  </span>
                  {value === option.id && <Check aria-label="Selected" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
