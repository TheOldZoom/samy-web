"use client";

import * as React from "react";
import { ResponsiveContainer, type TooltipContentProps } from "recharts";
import { cn } from "@/lib/utils";

export type ChartConfig = Record<string, { label: string; color: string }>;

export function ChartContainer({
  config,
  className,
  children,
}: {
  config: ChartConfig;
  className?: string;
  children: React.ReactElement;
}) {
  const chartId = React.useId().replace(/:/g, "");
  const chartVariables = Object.entries(config)
    .map(([key, value]) => `--color-${key}: ${value.color};`)
    .join("");

  return (
    <div data-chart={chartId} className={cn("min-w-0 w-full", className)}>
      <style>{`[data-chart="${chartId}"] { ${chartVariables} }`}</style>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  config,
  valueFormatter = (value) => String(value),
  labelFormatter = (value) => String(value),
}: Partial<
  Pick<TooltipContentProps<number, string>, "active" | "payload" | "label">
> & {
  config: ChartConfig;
  valueFormatter?: (
    value: number | string | ReadonlyArray<number | string>,
  ) => string;
  labelFormatter?: (value: number | string) => string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="grid min-w-32 gap-2 rounded-md border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-sm">
      {label != null && (
        <p className="font-medium">
          {labelFormatter(
            typeof label === "number" || typeof label === "string"
              ? label
              : String(label),
          )}
        </p>
      )}
      <div className="grid gap-1.5">
        {payload.map((item, index) => {
          if (item.value == null) return null;
          const key = String(item.dataKey ?? "");
          const itemConfig = config[key];
          const color = item.color ?? itemConfig?.color ?? "currentColor";
          return (
            <div
              key={`${key}-${index}`}
              className="flex items-center justify-between gap-5 text-muted-foreground"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-sm"
                  style={{ backgroundColor: color }}
                />
                <span className="truncate">
                  {itemConfig?.label ?? String(item.name ?? key)}
                </span>
              </span>
              <strong className="font-medium text-foreground">
                {valueFormatter(item.value)}
              </strong>
            </div>
          );
        })}
      </div>
    </div>
  );
}
