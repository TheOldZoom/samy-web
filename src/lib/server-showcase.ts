import type { Server } from "./bot";

export type ShowcaseParams = {
  q?: string;
  tag?: string;
  sort?: "members" | "shuffle";
  seed?: number;
  page?: number;
};

export function showcaseJoinMessage(status: string | string[] | undefined) {
  if (status === "retry")
    return "Discord couldn’t verify this invite. Try joining again in a moment.";
  if (status === "unavailable") return "This server’s invite is unavailable.";
}

export function showcaseTopics(servers: Server[]) {
  return [...new Set(servers.flatMap((server) => server.tags ?? []))].sort(
    (a, b) => a.localeCompare(b),
  );
}

export function showcaseHref(params: ShowcaseParams = {}) {
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.tag) query.set("tag", params.tag);
  if (params.sort) query.set("sort", params.sort);
  if (params.seed && params.sort === "shuffle")
    query.set("seed", String(params.seed));
  if (params.page && params.page > 1) query.set("page", String(params.page));
  return query.size ? `/servers?${query}` : "/servers";
}

function byMembers(a: Server, b: Server) {
  return (
    b.memberCount - a.memberCount ||
    a.name.localeCompare(b.name) ||
    a.id.localeCompare(b.id)
  );
}

export function showcaseResults(
  servers: Server[],
  { q = "", tag, sort, seed = 1 }: ShowcaseParams,
) {
  const needle = q.toLowerCase();
  const matches = servers.filter(
    (server) =>
      (!tag || server.tags?.includes(tag)) &&
      (!needle ||
        [
          server.name,
          server.descriptionMarkdown ?? server.description ?? "",
          ...(server.tags ?? []),
        ].some((value) => value.toLowerCase().includes(needle))),
  );
  matches.sort((a, b) => {
    if (!sort) {
      const difference =
        (b.bumpedAt ? Date.parse(b.bumpedAt) : 0) -
        (a.bumpedAt ? Date.parse(a.bumpedAt) : 0);
      if (difference) return difference;
    }
    return byMembers(a, b);
  });
  if (sort === "shuffle") {
    // A URL seed keeps the order stable across pages.
    let random = seed;
    for (let index = matches.length - 1; index > 0; index--) {
      random = (Math.imul(random, 1_664_525) + 1_013_904_223) >>> 0;
      const other = Math.floor((random / 0x100000000) * (index + 1));
      [matches[index], matches[other]] = [matches[other], matches[index]];
    }
  }
  return matches;
}
