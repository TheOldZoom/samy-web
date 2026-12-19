"use client";

import { DiscordMessagePreview } from "../discord/message-preview";
import { previewExamples } from "./preview-examples";

interface MDXPreviewProps {
  example: keyof typeof previewExamples;
  channel?: string;
}

export function MDXPreview({ example, channel = "your-channel" }: MDXPreviewProps) {
  const preview = previewExamples[example];
  return (
    <div className="not-prose">
      <div
        className="flex flex-col rounded-xl border bg-card text-card-foreground gap-0 border-border p-4 shadow-[var(--panel-shadow)] sm:p-5 max-w-[480px]"
        data-slot="card"
      >
        <DiscordMessagePreview preview={preview} channel={channel} />
      </div>
    </div>
  );
}