export type CaseProfile = {
  id: string;
  username: string | null;
  avatar: string | null;
};

export type ModerationCase = {
  number: number;
  type: string;
  user: CaseProfile;
  moderator: CaseProfile;
  reason: string;
  durationMs: string | null;
  expiresAt: string | null;
  createdAt: string;
};

export type CasePage = { cases: ModerationCase[]; nextBefore: number | null };
export const maxCaseSearchLength = 160;

export function caseQuery(search: string, before?: string | number | null) {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (before) params.set("before", String(before));
  const query = params.toString();
  return query ? `?${query}` : "";
}
