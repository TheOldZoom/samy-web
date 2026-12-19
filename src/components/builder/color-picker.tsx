"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Pipette } from "lucide-react";
import {
  ColorArea,
  parseColor,
  type Color,
} from "react-aria-components/ColorArea";
import { ColorThumb } from "react-aria-components/ColorThumb";
import { hexColor } from "@/lib/builder-preview";
import { defaultDraft } from "@/lib/builder-script";
import { Button } from "../ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../ui/collapsible";
import { Field, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "../ui/popover";
import { Slider } from "../ui/slider";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group";

const presets = [
  "#ffffff",
  "#a887ff",
  "#c699ef",
  "#e5a8cf",
  "#8dbfe9",
  "#87cdb5",
  "#000000",
];
const channels = [
  { label: "Red", name: "red" },
  { label: "Green", name: "green" },
  { label: "Blue", name: "blue" },
] as const;
const colorDelayMs = 160;

type ColorUpdate = {
  hex: string;
  sourceValue: string;
  timer: ReturnType<typeof setTimeout>;
};

function toHex(color: Color) {
  return color.toString("hex").toLowerCase();
}

export function MessageColorPicker({
  id,
  label = "Accent color",
  value,
  onChange,
}: {
  id: string;
  label?: string;
  value: string;
  onChange: (color: string) => void;
}) {
  const titleId = useId();
  const [pickerColor, setPickerColor] = useState<{
    color: Color;
    sourceValue: string;
  } | null>(null);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const pending = useRef<ColorUpdate | null>(null);
  const latest = useRef({ value, onChange });
  const color = hexColor(value);
  const appliedHex =
    color === undefined ? undefined : `#${color.toString(16).padStart(6, "0")}`;
  // A hex value cannot carry the selected hue of a gray or black color.
  const localColor =
    pickerColor &&
    (pickerColor.sourceValue === value ||
      toHex(pickerColor.color) === appliedHex)
      ? pickerColor.color
      : null;
  const swatch = localColor ? toHex(localColor) : appliedHex;
  const selection =
    localColor ?? parseColor(appliedHex ?? defaultDraft.color).toFormat("hsb");
  const rgb = selection.toFormat("rgb");

  useEffect(() => {
    latest.current = { value, onChange };
  }, [value, onChange]);
  useEffect(() => () => clearTimeout(pending.current?.timer), []);

  function cancelPending() {
    clearTimeout(pending.current?.timer);
    pending.current = null;
  }

  function flushPending() {
    const update = pending.current;
    cancelPending();
    if (update && latest.current.value === update.sourceValue) {
      latest.current.onChange(update.hex);
    }
  }

  function updateColor(hex: string, debounce: boolean) {
    cancelPending();
    if (hex === value) return;
    if (debounce) {
      pending.current = {
        hex,
        sourceValue: value,
        timer: setTimeout(flushPending, colorDelayMs),
      };
    } else {
      onChange(hex);
    }
  }

  function pick(next: Color, debounce = true) {
    setPickerColor({ color: next, sourceValue: value });
    setHexDraft(null);
    updateColor(toHex(next), debounce);
  }

  function finishHex() {
    if (hexDraft === null) return;
    const typedColor = hexColor(hexDraft);
    if (typedColor !== undefined) {
      pick(
        parseColor(`#${typedColor.toString(16).padStart(6, "0")}`).toFormat(
          "hsb",
        ),
        false,
      );
    } else if (!hexDraft) {
      setPickerColor(null);
      updateColor("", false);
    }
    setHexDraft(null);
  }

  return (
    <Popover
      onOpenChange={(open) => {
        if (!open) {
          finishHex();
          flushPending();
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="w-fit justify-start"
        >
          {swatch ? (
            <span
              aria-hidden
              className="size-4 rounded-sm border border-border"
              style={{ backgroundColor: swatch }}
            />
          ) : (
            <Pipette data-icon="inline-start" aria-hidden />
          )}
          {swatch ? (
            <span className="font-mono">{swatch.toUpperCase()}</span>
          ) : (
            "Pick a color"
          )}
          <ChevronDown
            className="text-muted-foreground"
            data-icon="inline-end"
            aria-hidden
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        aria-labelledby={titleId}
        className="grid max-h-(--radix-popover-content-available-height) w-80 max-w-(--radix-popover-content-available-width) gap-4 overflow-y-auto rounded-xl"
      >
        <PopoverTitle id={titleId}>{label}</PopoverTitle>
        <ColorArea
          aria-label="Color saturation and brightness"
          colorSpace="hsb"
          xChannel="saturation"
          yChannel="brightness"
          value={selection}
          onChange={(next) => pick(next)}
          className="aspect-[5/3] w-full cursor-crosshair touch-none rounded-lg"
        >
          <ColorThumb className="size-4.5 rounded-full border-2 border-white shadow-[0_0_0_1px_black] data-[focus-visible]:ring-2 data-[focus-visible]:ring-ring data-[focus-visible]:ring-offset-2 data-[focus-visible]:ring-offset-background" />
        </ColorArea>
        <div className="grid gap-2">
          <span className="text-xs text-muted-foreground">Hue</span>
          <Slider
            aria-label="Hue"
            min={0}
            max={360}
            value={[selection.getChannelValue("hue")]}
            onValueChange={([hue]) =>
              pick(selection.withChannelValue("hue", hue))
            }
            className="h-6 [&_[data-slot=slider-range]]:bg-transparent [&_[data-slot=slider-track]]:h-2.5 [&_[data-slot=slider-track]]:bg-[linear-gradient(to_right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]"
          />
        </div>
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={2}
          size="sm"
          aria-label="Preset colors"
          value={swatch ?? ""}
          onValueChange={(preset) => {
            if (preset) pick(parseColor(preset).toFormat("hsb"));
          }}
        >
          {presets.map((preset) => (
            <ToggleGroupItem
              key={preset}
              value={preset}
              aria-label={`Use ${preset}`}
              className="p-1"
            >
              <span
                className="size-5 rounded-sm"
                style={{ backgroundColor: preset }}
              />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Field className="gap-1.5">
          <FieldLabel htmlFor={`${id}-hex`}>Hex color</FieldLabel>
          <div className="flex gap-2">
            <Input
              id={`${id}-hex`}
              className="h-9 font-mono sm:text-sm"
              value={hexDraft ?? swatch?.toUpperCase() ?? value}
              maxLength={7}
              autoComplete="off"
              spellCheck={false}
              placeholder="#RRGGBB"
              onChange={(event) => {
                const text = event.target.value;
                setHexDraft(text);
                if (/^#?[\da-f]{6}$/i.test(text)) {
                  const hex = `#${text.replace(/^#/, "").toLowerCase()}`;
                  setPickerColor({
                    color: parseColor(hex).toFormat("hsb"),
                    sourceValue: value,
                  });
                  updateColor(hex, true);
                }
                if (!text) {
                  setPickerColor(null);
                  updateColor("", true);
                }
              }}
              onBlur={finishHex}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  finishHex();
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="h-9"
              disabled={!value && !hexDraft}
              aria-label="Clear accent color"
              onClick={() => {
                setPickerColor(null);
                setHexDraft(null);
                updateColor("", false);
              }}
            >
              Clear
            </Button>
          </div>
        </Field>
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-between"
            >
              RGB controls <ChevronDown data-icon="inline-end" aria-hidden />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="grid gap-3 pt-2">
            {channels.map(({ label, name }) => (
              <div key={name} className="grid gap-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{label}</span>
                  <span className="tabular-nums">
                    {rgb.getChannelValue(name)}
                  </span>
                </div>
                <Slider
                  aria-label={label}
                  max={255}
                  value={[rgb.getChannelValue(name)]}
                  onValueChange={([next]) =>
                    pick(rgb.withChannelValue(name, next).toFormat("hsb"))
                  }
                />
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>
      </PopoverContent>
    </Popover>
  );
}
