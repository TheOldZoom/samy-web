type Media = { url: string };
export const componentType = {
  row: 1,
  button: 2,
  section: 9,
  text: 10,
  thumbnail: 11,
  gallery: 12,
  separator: 14,
  container: 17,
} as const;

export type ScriptEmbed = {
  color?: number;
  title?: string;
  description?: string;
  url?: string;
  author?: { name: string; icon_url?: string; url?: string };
  footer?: { text: string; icon_url?: string };
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
  thumbnail?: Media;
  image?: Media;
  timestamp?: string;
};
export type ScriptComponent = {
  type: number;
  content?: string;
  accent_color?: number | null;
  components?: ScriptComponent[];
  accessory?: ScriptComponent;
  url?: string;
  disabled?: boolean;
  label?: string;
  media?: Media;
  description?: string;
  spoiler?: boolean;
  items?: Array<{ media: Media; description?: string }>;
  divider?: boolean;
  spacing?: number;
};
export type ScriptMessage = {
  kind: string;
  body: {
    content?: string;
    embeds?: ScriptEmbed[];
    components?: ScriptComponent[];
  };
  deleteMs?: number;
};
