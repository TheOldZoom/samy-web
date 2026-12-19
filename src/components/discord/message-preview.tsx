import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowUpRight, Hash } from "lucide-react";
import { SamyLogo } from "../layout/samy-logo";
import { Button } from "../ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../ui/collapsible";
import { isPreviewableUrl } from "@/lib/builder-script";
import {
  componentType,
  type ScriptComponent,
  type ScriptEmbed,
  type ScriptMessage,
} from "@/lib/script-message";

const richTextClass = "wrap-anywhere whitespace-pre-wrap";

const sampleMention = "<@100000000000000000>";

function richText(value: string, mentions?: Record<string, string>) {
  return value
    .split(
      /(<@&?\d+>|<t:\d+(?::[a-zA-Z])?>|\*\*[^\n*]+\*\*|(?:^|\n)#{1,3} [^\n]+)/g,
    )
    .map((part, index) => {
      const label = /^<@&?\d+>$/.test(part)
        ? (mentions?.[part] ??
          (part === sampleMention ? "@theoldzoom" : undefined))
        : /^<t:\d+/.test(part)
          ? new Date(Number(part.split(/[:>]/)[1]) * 1000).toLocaleString()
          : undefined;
      if (label !== undefined) {
        return (
          <span
            key={index}
            className="rounded-[3px] bg-white/10 px-0.5 text-foreground"
          >
            {label}
          </span>
        );
      }
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={index}>{part.slice(2, -2)}</strong>;
      }
      if (/^\n?#{1,3} /.test(part)) {
        return (
          <strong key={index} className="block text-base leading-5">
            {part.replace(/^\n?#{1,3} /, "")}
          </strong>
        );
      }
      return part;
    });
}

function Picture({
  url,
  label,
  size = "image",
  spoiler,
}: {
  url?: string;
  label: string;
  size?: "image" | "thumbnail" | "icon";
  spoiler?: boolean;
}) {
  if (!url || !isPreviewableUrl(url)) return null;
  const imageSize = {
    image: "h-auto max-h-52 w-full rounded-md object-contain",
    thumbnail:
      "aspect-square h-auto w-16 max-w-[35%] shrink-0 rounded-md object-cover",
    icon: "size-5 shrink-0 rounded-full object-cover",
  }[size];
  const picture = (
    <Image
      className={spoiler ? "h-auto w-full rounded-md object-cover" : imageSize}
      src={url}
      referrerPolicy="no-referrer"
      width={size === "image" ? 440 : 64}
      height={size === "image" ? 208 : 64}
      unoptimized
      alt={label}
    />
  );
  if (!spoiler) return picture;
  return (
    <Collapsible className="w-20 max-w-[40%] shrink-0 rounded-md bg-secondary p-1">
      <CollapsibleTrigger asChild>
        <Button type="button" size="xs" variant="ghost" className="w-full">
          Spoiler
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-1">{picture}</CollapsibleContent>
    </Collapsible>
  );
}

function accent(value?: number | null) {
  return value == null ? undefined : `#${value.toString(16).padStart(6, "0")}`;
}

function Embed({
  embed,
  mentions,
}: {
  embed: ScriptEmbed;
  mentions?: Record<string, string>;
}) {
  return (
    <div
      className="max-w-[440px] rounded-[4px] border-l-4 border-white/25 bg-secondary px-4 py-3.5"
      style={{ borderLeftColor: accent(embed.color) }}
    >
      {embed.author && (
        <div
          className={`mb-2 flex items-center gap-2 text-xs font-bold text-foreground ${richTextClass}`}
        >
          <Picture url={embed.author.icon_url} label="" size="icon" />
          <span className="min-w-0">
            {richText(embed.author.name, mentions)}
          </span>
        </div>
      )}
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {embed.title && (
            <strong className={`block text-sm leading-5 ${richTextClass}`}>
              {richText(embed.title, mentions)}
            </strong>
          )}
          {embed.description && (
            <p
              className={`mt-1 text-[13px] leading-[19px] text-white/82 ${richTextClass}`}
            >
              {richText(embed.description, mentions)}
            </p>
          )}
        </div>
        <Picture
          url={embed.thumbnail?.url}
          label="Embed thumbnail"
          size="thumbnail"
        />
      </div>
      {!!embed.fields?.length && (
        <dl className="mt-3 grid grid-cols-2 gap-3">
          {embed.fields.map((field, index) => (
            <div
              key={index}
              className={field.inline ? "min-w-0" : "col-span-2 min-w-0"}
            >
              <dt className={`text-xs font-bold ${richTextClass}`}>
                {richText(field.name, mentions)}
              </dt>
              <dd className={`mt-0.5 text-xs text-white/82 ${richTextClass}`}>
                {richText(field.value, mentions)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {embed.image && isPreviewableUrl(embed.image.url) && (
        <div className="mt-3">
          <Picture url={embed.image.url} label="Embed image" />
        </div>
      )}
      {embed.footer && (
        <div
          className={`mt-3 flex items-center gap-2 border-t border-border pt-2 text-[11px] text-muted-foreground ${richTextClass}`}
        >
          <Picture url={embed.footer.icon_url} label="" size="icon" />
          <span className="min-w-0">
            {richText(embed.footer.text, mentions)}
          </span>
        </div>
      )}
    </div>
  );
}

function MessageComponents({
  items,
  mentions,
}: {
  items: ScriptComponent[];
  mentions?: Record<string, string>;
}) {
  return items.map((item, index) => {
    switch (item.type) {
      case componentType.row:
        return (
          <div className="flex flex-wrap gap-2" key={index}>
            <MessageComponents
              items={item.components ?? []}
              mentions={mentions}
            />
          </div>
        );
      case componentType.button:
        return (
          <span
            className="inline-flex w-fit max-w-full items-center gap-1 rounded-md bg-accent px-3 py-2 text-xs font-bold aria-disabled:opacity-50 aria-disabled:saturate-0"
            key={index}
            aria-disabled={item.disabled}
          >
            <span className="min-w-0 wrap-anywhere">{item.label}</span>
            {!item.disabled && (
              <ArrowUpRight size={13} className="shrink-0" aria-hidden />
            )}
          </span>
        );
      case componentType.section:
        return (
          <div
            className="flex min-w-0 items-center gap-3 [&>span]:max-w-[45%]"
            key={index}
          >
            <div className="grid min-w-0 flex-1 gap-1">
              <MessageComponents
                items={item.components ?? []}
                mentions={mentions}
              />
            </div>
            {item.accessory && (
              <MessageComponents items={[item.accessory]} mentions={mentions} />
            )}
          </div>
        );
      case componentType.text:
        return (
          <p
            className={`text-[13px] leading-5 text-white/82 ${richTextClass}`}
            key={index}
          >
            {richText(item.content ?? "", mentions)}
          </p>
        );
      case componentType.thumbnail:
        return (
          <Picture
            key={index}
            url={item.media?.url}
            label={item.description || "Section thumbnail"}
            spoiler={item.spoiler}
            size="thumbnail"
          />
        );
      case componentType.gallery:
        return (
          <div className="grid grid-cols-2 gap-1.5" key={index}>
            {item.items?.map(({ media, description }, index) => (
              <Picture
                key={index}
                url={media.url}
                label={description || `Gallery image ${index + 1}`}
                size="thumbnail"
              />
            ))}
          </div>
        );
      case componentType.separator:
        return (
          <div key={index} className={item.spacing === 2 ? "py-2" : "py-0.5"}>
            {item.divider !== false && <hr className="border-border" />}
          </div>
        );
      case componentType.container:
        return (
          <div
            className="max-w-[440px] overflow-hidden rounded-lg border border-border bg-secondary"
            key={index}
          >
            <div
              className="grid gap-3 border-l-4 border-white/25 px-4 py-4"
              style={{ borderLeftColor: accent(item.accent_color) }}
            >
              <MessageComponents
                items={item.components ?? []}
                mentions={mentions}
              />
            </div>
          </div>
        );
      default:
        return null;
    }
  });
}

export function DiscordMessagePreview({
  preview,
  channel = "your-channel",
  composer,
  mentions,
}: {
  preview: ScriptMessage | null;
  channel?: string;
  composer?: ReactNode;
  mentions?: Record<string, string>;
}) {
  return (
    <div
      data-slot="discord-message-preview"
      className="min-w-0 overflow-hidden rounded-md border border-border bg-background font-sans text-foreground shadow-[var(--panel-shadow)]"
    >
      <div className="flex h-12 items-center gap-2 border-b border-border px-4 text-sm font-bold shadow-[0_1px_2px_#0003]">
        <Hash className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="truncate">{channel}</span>
      </div>
      <div className="flex min-h-35 items-start gap-3 px-3 py-6 sm:px-5">
        <SamyLogo />
        <div className="grid min-w-0 flex-1 gap-2">
          <div className="flex flex-wrap items-center gap-1.5 leading-none">
            <strong className="text-[15px] text-foreground">Samy</strong>
            <span className="rounded-[3px] bg-accent px-1 py-0.5 text-[9px] font-bold text-white">
              APP
            </span>
          </div>
          {!preview && (
            <p className="text-sm text-muted-foreground">
              Your message will appear here.
            </p>
          )}
          {preview?.body.content && (
            <p
              className={`text-sm leading-[21px] text-white/82 ${richTextClass}`}
            >
              {richText(preview.body.content, mentions)}
            </p>
          )}
          {preview?.body.embeds?.map((embed, index) => (
            <Embed key={index} embed={embed} mentions={mentions} />
          ))}
          {preview?.body.components && (
            <MessageComponents
              items={preview.body.components}
              mentions={mentions}
            />
          )}
        </div>
      </div>
      {composer && (
        <div className="mx-3 mb-3 flex min-h-10 items-center rounded-lg bg-secondary px-3.5 py-2 text-sm wrap-anywhere text-muted-foreground sm:mx-5 sm:mb-5 [&>code]:text-xs [&>code]:text-white/82">
          {composer}
        </div>
      )}
    </div>
  );
}
