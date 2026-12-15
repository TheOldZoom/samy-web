import type { Cv2Block, MessageDraft } from "./builder-script";
import {
  componentType,
  type ScriptComponent,
  type ScriptMessage,
} from "./script-message";

export function hexColor(value: string) {
  const hex = value.trim().replace(/^#/, "");
  if (/^[\da-f]{6}$/i.test(hex)) return Number.parseInt(hex, 16);
  if (/^[\da-f]{3}$/i.test(hex)) {
    return Number.parseInt(hex.replace(/./g, "$&$&"), 16);
  }
}

function textBlock(content: string): ScriptComponent {
  return { type: componentType.text, content };
}

function linkButton(
  label: string,
  url: string,
  disabled?: boolean,
): ScriptComponent {
  return {
    type: componentType.button,
    label: label || "Button",
    url,
    disabled,
  };
}

function previewBlock(block: Cv2Block): ScriptComponent[] {
  switch (block.kind) {
    case "text":
      return [textBlock(block.text || "Text block")];
    case "separator":
      return [
        {
          type: componentType.separator,
          spacing: block.spacing === "large" ? 2 : 1,
          divider: !block.hidden,
        },
      ];
    case "section": {
      const lines = block.texts.filter((line) => line.trim()).map(textBlock);
      if (block.accessory === "none") return lines;

      const accessory =
        block.accessory === "button"
          ? linkButton(block.buttonLabel, block.buttonUrl, block.buttonDisabled)
          : {
              type: componentType.thumbnail,
              media: { url: block.thumbnailUrl },
              description: block.thumbnailAlt,
              spoiler: block.thumbnailSpoiler,
            };
      return [{ type: componentType.section, components: lines, accessory }];
    }
    case "media":
      return [
        {
          type: componentType.gallery,
          items: block.urls.map((url, index) => ({
            media: { url },
            description: `Gallery image ${index + 1}`,
          })),
        },
      ];
    case "button":
      return [linkButton(block.label, block.url, block.disabled)];
  }
}

// Render unfinished visual drafts even while the bot is validating the script.
export function builderPreview(draft: MessageDraft): ScriptMessage {
  const { kind } = draft;
  if (kind === "text") {
    return {
      kind,
      body: { content: draft.content || "Start typing to see your message." },
    };
  }
  if (kind === "cv2") {
    return {
      kind,
      body: {
        components: draft.cv2Containers.map(({ color, blocks }) => ({
          type: componentType.container,
          accent_color: hexColor(color),
          components: blocks.flatMap(previewBlock),
        })),
      },
    };
  }

  return {
    kind,
    body: {
      content: draft.content.trim() ? draft.content : undefined,
      embeds: [
        {
          color: hexColor(draft.color),
          title: draft.title || "Your title",
          description: draft.description || "Your description appears here.",
          author: draft.author ? { name: draft.author } : undefined,
          footer: draft.footer ? { text: draft.footer } : undefined,
          thumbnail: draft.thumbnailUrl
            ? { url: draft.thumbnailUrl }
            : undefined,
          image: draft.imageUrl ? { url: draft.imageUrl } : undefined,
          fields: draft.fields.filter(
            ({ name, value }) => name.trim() && value.trim(),
          ),
        },
      ],
      components:
        draft.buttonLabel.trim() && draft.buttonUrl.trim()
          ? [
              {
                type: componentType.row,
                components: [linkButton(draft.buttonLabel, draft.buttonUrl)],
              },
            ]
          : undefined,
    },
  };
}
