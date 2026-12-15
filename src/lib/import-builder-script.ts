import {
  defaultDraft,
  fitsVisualScriptField,
  maxSectionTexts,
  type Cv2Block,
  type Cv2Container,
  type MessageDraft,
} from "./builder-script";
import {
  componentType,
  type ScriptComponent,
  type ScriptMessage,
} from "./script-message";

function accent(value: number | null | undefined) {
  return value == null ? "" : `#${value.toString(16).padStart(6, "0")}`;
}

function buttonFields(component: ScriptComponent) {
  if (
    component.type !== componentType.button ||
    !component.label ||
    !component.url ||
    ![component.label, component.url].every(fitsVisualScriptField)
  )
    return null;
  return {
    label: component.label,
    url: component.url,
    disabled: component.disabled,
  };
}

function importBlocks(
  component: ScriptComponent,
  id: string,
): Cv2Block[] | null {
  switch (component.type) {
    case componentType.text:
      return component.content && fitsVisualScriptField(component.content)
        ? [{ id, kind: "text", text: component.content }]
        : null;
    case componentType.separator:
      return [
        {
          id,
          kind: "separator",
          spacing: component.spacing === 2 ? "large" : "small",
          hidden: component.divider === false,
        },
      ];
    case componentType.section: {
      const lines = component.components ?? [];
      if (
        !lines.length ||
        lines.length > maxSectionTexts ||
        !lines.every(
          (line) =>
            line.type === componentType.text &&
            line.content &&
            fitsVisualScriptField(line.content),
        )
      )
        return null;

      const section: Cv2Block = {
        id,
        kind: "section",
        texts: lines.map(({ content }) => content ?? ""),
        accessory: "none",
        buttonLabel: "",
        buttonUrl: "",
        thumbnailUrl: "",
      };
      const accessory = component.accessory;
      if (!accessory) return [section];
      if (
        accessory.type === componentType.thumbnail &&
        accessory.media?.url &&
        fitsVisualScriptField(accessory.media.url) &&
        fitsVisualScriptField(accessory.description ?? "")
      ) {
        return [
          {
            ...section,
            accessory: "thumbnail",
            thumbnailUrl: accessory.media.url,
            thumbnailAlt: accessory.description,
            thumbnailSpoiler: accessory.spoiler,
          },
        ];
      }
      const button = buttonFields(accessory);
      return button
        ? [
            {
              ...section,
              accessory: "button",
              buttonLabel: button.label,
              buttonUrl: button.url,
              buttonDisabled: button.disabled,
            },
          ]
        : null;
    }
    case componentType.gallery: {
      const items = component.items ?? [];
      return items.length &&
        items.every(
          ({ media, description }) =>
            media?.url && !description && fitsVisualScriptField(media.url),
        )
        ? [{ id, kind: "media", urls: items.map(({ media }) => media.url) }]
        : null;
    }
    case componentType.row: {
      const blocks: Cv2Block[] = [];
      for (const [index, componentButton] of (
        component.components ?? []
      ).entries()) {
        const button = buttonFields(componentButton);
        if (!button) return null;
        blocks.push({ id: `${id}-${index}`, kind: "button", ...button });
      }
      return blocks;
    }
    default:
      return null;
  }
}

export function importBuilderScript(
  message: ScriptMessage,
): MessageDraft | null {
  const { body, kind } = message;
  if (message.deleteMs !== undefined) return null;
  const draft: MessageDraft = {
    ...defaultDraft,
    content: body.content ?? "",
    title: "",
    description: "",
  };
  if (kind === "text") return { ...draft, kind: "text" };

  if (kind === "embed" && body.embeds?.length === 1) {
    const [embed] = body.embeds;
    if (
      embed.url ||
      embed.timestamp ||
      embed.author?.url ||
      embed.author?.icon_url ||
      embed.footer?.icon_url
    )
      return null;
    const rows = body.components ?? [];
    const buttons = rows[0]?.components ?? [];
    if (
      rows.length > 1 ||
      (rows.length && rows[0].type !== componentType.row) ||
      buttons.length > 1
    )
      return null;
    const button = buttons[0] ? buttonFields(buttons[0]) : undefined;
    if (button === null || button?.disabled) return null;
    const values = [
      draft.content,
      embed.title,
      embed.description,
      embed.author?.name,
      embed.footer?.text,
      embed.thumbnail?.url,
      embed.image?.url,
      ...(embed.fields ?? []).flatMap(({ name, value }) => [name, value]),
    ];
    if (
      !values.every(
        (value) => value === undefined || fitsVisualScriptField(value),
      )
    )
      return null;

    return {
      ...draft,
      kind: "embed",
      title: embed.title ?? "",
      description: embed.description ?? "",
      color: accent(embed.color),
      author: embed.author?.name ?? "",
      footer: embed.footer?.text ?? "",
      thumbnailUrl: embed.thumbnail?.url ?? "",
      imageUrl: embed.image?.url ?? "",
      buttonLabel: button?.label ?? "",
      buttonUrl: button?.url ?? "",
      fields: (embed.fields ?? []).map(({ name, value, inline }, index) => ({
        id: `script-field-${index}`,
        name,
        value,
        inline: Boolean(inline),
      })),
    };
  }

  if (kind === "cv2" && body.components?.length) {
    const containers: Cv2Container[] = [];
    for (const [index, container] of body.components.entries()) {
      if (container.type !== componentType.container) return null;
      const id = `script-container-${index}`;
      const blocks: Cv2Block[] = [];
      for (const [blockIndex, component] of (
        container.components ?? []
      ).entries()) {
        const imported = importBlocks(component, `${id}-block-${blockIndex}`);
        if (!imported) return null;
        blocks.push(...imported);
      }
      containers.push({ id, color: accent(container.accent_color), blocks });
    }
    return { ...draft, kind: "cv2", cv2Containers: containers };
  }

  return null;
}
