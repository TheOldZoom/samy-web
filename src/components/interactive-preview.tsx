"use client";

import { DiscordMessagePreview } from "./discord-message-preview";
import type { ScriptMessage } from "@/lib/script-message";

interface PreviewWrapperProps {
  preview: ScriptMessage | null;
  channel?: string;
}

export function InteractivePreview({
  preview,
  channel = "your-channel",
}: PreviewWrapperProps) {
  return <DiscordMessagePreview preview={preview} channel={channel} />;
}