export const maxScriptLength = 16_000;
export const maxSectionTexts = 3;
export const maxThumbnailAltLength = 1024;

let draftItemSequence = 0;

export function createBuilderItemId() {
  draftItemSequence += 1;
  return `draft-item-${Date.now().toString(36)}-${draftItemSequence}`;
}

export type MessageKind = "text" | "embed" | "cv2";
export type EmbedField = {
  id: string;
  name: string;
  value: string;
  inline: boolean;
};
export type Cv2Block =
  | { id: string; kind: "text"; text: string }
  | {
      id: string;
      kind: "separator";
      spacing: "small" | "large";
      hidden: boolean;
    }
  | {
      id: string;
      kind: "section";
      texts: string[];
      accessory: "none" | "button" | "thumbnail";
      buttonLabel: string;
      buttonUrl: string;
      thumbnailUrl: string;
      thumbnailAlt?: string;
      thumbnailSpoiler?: boolean;
      buttonDisabled?: boolean;
    }
  | { id: string; kind: "media"; urls: string[] }
  | {
      id: string;
      kind: "button";
      label: string;
      url: string;
      disabled?: boolean;
    };
export type Cv2Container = { id: string; color: string; blocks: Cv2Block[] };
export type MessageDraft = {
  kind: MessageKind;
  content: string;
  title: string;
  description: string;
  color: string;
  author: string;
  footer: string;
  imageUrl: string;
  thumbnailUrl: string;
  buttonLabel: string;
  buttonUrl: string;
  fields: EmbedField[];
  cv2Containers: Cv2Container[];
};

export const defaultCv2Containers: Cv2Container[] = [
  {
    id: "container-one",
    color: "#a887ff",
    blocks: [
      { id: "heading", kind: "text", text: "# Start here" },
      {
        id: "body",
        kind: "text",
        text: "Everything you need to feel at home in our community.",
      },
      { id: "divider", kind: "separator", spacing: "small", hidden: false },
      {
        id: "next-step",
        kind: "text",
        text: "Pick a role and come say hello in #general.",
      },
    ],
  },
];

export const defaultDraft: MessageDraft = {
  kind: "embed",
  content: "",
  title: "Welcome to our server",
  description: "We're glad you're here. Pick a role and say hello!",
  color: "#a887ff",
  author: "",
  footer: "",
  imageUrl: "",
  thumbnailUrl: "",
  buttonLabel: "",
  buttonUrl: "",
  fields: [],
  cv2Containers: defaultCv2Containers,
};

export const templates: Array<{
  name: string;
  description: string;
  draft: MessageDraft;
}> = [
  {
    name: "Welcome",
    description: "A warm first hello",
    draft: defaultDraft,
  },
  {
    name: "Announcement",
    description: "Share what is new",
    draft: {
      ...defaultDraft,
      title: "A little announcement ✨",
      description:
        "Something new is happening in our community. Here is what you need to know.",
      footer: "From the team",
      color: "#c699ef",
    },
  },
  {
    name: "Quick note",
    description: "Keep it simple",
    draft: {
      ...defaultDraft,
      kind: "text",
      content: "Hey everyone! We have a quick update to share with you.",
      title: "",
      description: "",
    },
  },
  {
    name: "Components V2",
    description: "A modern message card",
    draft: {
      ...defaultDraft,
      kind: "cv2",
      content: "",
      title: "Start here",
      description: "Everything you need to feel at home in our community.",
      cv2Containers: defaultCv2Containers,
    },
  },
];

export const cv2Examples: Array<{
  name: string;
  description: string;
  containers: Cv2Container[];
}> = [
  {
    name: "Announcement",
    description: "Heading, details, and a divider",
    containers: [
      {
        id: "announcement",
        color: "#a887ff",
        blocks: [
          { id: "heading", kind: "text", text: "# Server update" },
          {
            id: "body",
            kind: "text",
            text: "We shipped a few quality-of-life changes today.",
          },
          { id: "divider", kind: "separator", spacing: "small", hidden: false },
          {
            id: "end",
            kind: "text",
            text: "Check #announcements for the full list.",
          },
        ],
      },
    ],
  },
  {
    name: "Welcome",
    description: "A section with a thumbnail",
    containers: [
      {
        id: "welcome",
        color: "#87cdb5",
        blocks: [
          {
            id: "intro",
            kind: "section",
            texts: ["# Welcome!", "We're glad you joined us."],
            accessory: "thumbnail",
            buttonLabel: "",
            buttonUrl: "",
            thumbnailUrl: "https://cdn.discordapp.com/embed/avatars/0.png",
          },
          { id: "divider", kind: "separator", spacing: "small", hidden: false },
          {
            id: "next",
            kind: "text",
            text: "Start in #general and read the rules.",
          },
        ],
      },
    ],
  },
  {
    name: "Gallery",
    description: "Images inside a container",
    containers: [
      {
        id: "gallery",
        color: "#e5a8cf",
        blocks: [
          { id: "heading", kind: "text", text: "# Weekly highlights" },
          { id: "divider", kind: "separator", spacing: "large", hidden: false },
          {
            id: "media",
            kind: "media",
            urls: [
              "https://cdn.discordapp.com/embed/avatars/0.png",
              "https://cdn.discordapp.com/embed/avatars/1.png",
            ],
          },
        ],
      },
    ],
  },
  {
    name: "Link card",
    description: "A section and two links",
    containers: [
      {
        id: "links",
        color: "#8dbfe9",
        blocks: [
          {
            id: "section",
            kind: "section",
            texts: [
              "**Need help?**",
              "Join the support server or read the docs.",
            ],
            accessory: "button",
            buttonLabel: "Support",
            buttonUrl: "https://discord.com",
            thumbnailUrl: "",
          },
          { id: "divider", kind: "separator", spacing: "small", hidden: false },
          {
            id: "docs",
            kind: "button",
            label: "Documentation",
            url: "https://discord.com/developers/docs",
          },
          {
            id: "status",
            kind: "button",
            label: "Status page",
            url: "https://discordstatus.com",
          },
        ],
      },
    ],
  },
];

export function cloneCv2Containers(containers: Cv2Container[]): Cv2Container[] {
  return containers.map((container) => ({
    ...container,
    id: createBuilderItemId(),
    blocks: container.blocks.map((block) => ({
      ...block,
      id: createBuilderItemId(),
      ...(block.kind === "media" ? { urls: [...block.urls] } : {}),
      ...(block.kind === "section" ? { texts: [...block.texts] } : {}),
    })),
  }));
}

function safe(value: string) {
  return value
    .replaceAll("$v", " ")
    .replace(
      /\{(?:user|member|guild)(?:\.[a-z]+)*\}|\{(?:server|memberCount|date|time)\}|[{}]/g,
      (token) => (token === "{" ? "(" : token === "}" ? ")" : token),
    );
}

export function fitsVisualScriptField(value: string) {
  return !value.includes("&&") && safe(value) === value;
}

function linkButton(label: string, url: string, disabled = false) {
  return `$v{button: ${safe(label)} && ${url.trim()}${disabled ? " && disabled" : ""}}`;
}

export function buildBuilderScript(draft: MessageDraft): string {
  if (draft.kind === "text") return draft.content;
  const button =
    draft.buttonLabel.trim() && draft.buttonUrl.trim()
      ? `$v{button: ${safe(draft.buttonLabel)} && ${draft.buttonUrl.trim()}}`
      : "";
  if (draft.kind === "cv2") {
    const parts = ["{cv2}"];
    for (const container of draft.cv2Containers) {
      parts.push(
        container.color.trim()
          ? `$v{container: ${container.color.trim()}}`
          : "$v{container}",
      );
      for (const block of container.blocks) {
        if (block.kind === "text") parts.push(`$v{text: ${safe(block.text)}}`);
        if (block.kind === "separator")
          parts.push(
            `$v{separator: ${block.spacing}${block.hidden ? " && hidden" : ""}}`,
          );
        if (block.kind === "section") {
          if (block.accessory !== "none") parts.push("$v{section}");
          for (const text of block.texts) {
            if (text.trim()) parts.push(`$v{text: ${safe(text)}}`);
          }
          if (block.accessory === "thumbnail") {
            const alt = safe(block.thumbnailAlt ?? "").trim();
            const options = alt || block.thumbnailSpoiler ? ` && ${alt}` : "";
            parts.push(
              `$v{thumbnail: ${block.thumbnailUrl.trim()}${options}${block.thumbnailSpoiler ? " && spoiler" : ""}}`,
            );
          }
          if (block.accessory === "button")
            parts.push(
              linkButton(
                block.buttonLabel,
                block.buttonUrl,
                block.buttonDisabled,
              ),
            );
        }
        if (block.kind === "media")
          parts.push(
            `$v{media: ${block.urls.map((url) => url.trim()).join(" && ")}}`,
          );
        if (block.kind === "button")
          parts.push(linkButton(block.label, block.url, block.disabled));
      }
    }
    return parts.join("");
  }
  return [
    draft.content.trim() ? safe(draft.content) : "",
    "{embed}",
    draft.author.trim() ? `$v{author: ${safe(draft.author)}}` : "",
    draft.title.trim() ? `$v{title: ${safe(draft.title)}}` : "",
    draft.description.trim()
      ? `$v{description: ${safe(draft.description)}}`
      : "",
    draft.color.trim() ? `$v{color: ${draft.color}}` : "",
    draft.thumbnailUrl.trim()
      ? `$v{thumbnail: ${draft.thumbnailUrl.trim()}}`
      : "",
    draft.imageUrl.trim() ? `$v{image: ${draft.imageUrl.trim()}}` : "",
    ...draft.fields
      .filter((field) => field.name.trim() && field.value.trim())
      .map(
        (field) =>
          `$v{field: ${safe(field.name)} && ${safe(field.value)}${field.inline ? " && inline" : ""}}`,
      ),
    draft.footer.trim() ? `$v{footer: ${safe(draft.footer)}}` : "",
    button,
  ].join("");
}

export function isPreviewableUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
