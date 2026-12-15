import { sectionHref } from "./dashboard";

export type ModerationRecordKind = "warnings" | "notes";
export const maxModerationSearchLength = 160;

export type ModerationRecordProfile = {
  id: string;
  username: string | null;
  avatar: string | null;
};

export type ModerationRecord = {
  id: string;
  member: ModerationRecordProfile;
  author: ModerationRecordProfile;
  content: string;
  createdAt: string;
};

export type ModerationRecordPage = {
  records: ModerationRecord[];
  page: number;
  previousPage: number | null;
  nextPage: number | null;
};

export function moderationRecordHref(
  guildId: string,
  kind: ModerationRecordKind,
  search = "",
  page = 1,
) {
  const params = new URLSearchParams({ view: kind });
  if (search) params.set("q", search);
  if (page > 1) params.set("page", String(page));
  return `${sectionHref(guildId, "cases")}?${params.toString()}`;
}
