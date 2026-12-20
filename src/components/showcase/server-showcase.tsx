import Counter from "@/components/ui/counter";
import Form from "next/form";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import type { Server } from "@/lib/bot";
import {
  showcaseHref,
  showcaseJoinMessage,
  showcaseResults,
  showcaseTopics,
  type ShowcaseParams,
} from "@/lib/server-showcase";
import { ServerListingCard } from "./listing-card";
import { ShowcaseShuffle } from "./shuffle";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

const pageSize = 12;
type Query = Record<string, string | string[] | undefined>;
const first = (value: Query[string]) =>
  typeof value === "string" ? value : "";

export function ServerShowcase({
  servers,
  query,
  renderedAt,
}: {
  servers: Server[];
  query: Query;
  renderedAt: number;
}) {
  const q = first(query.q).trim().slice(0, 120);
  const tag = first(query.tag).trim().toLowerCase().slice(0, 24);
  const sortValue = first(query.sort);
  const sort =
    sortValue === "members" || sortValue === "shuffle" ? sortValue : undefined;
  const seed = Number(first(query.seed)) >>> 0 || 1;
  const selection: ShowcaseParams = { q, tag, sort, seed };
  const matches = showcaseResults(servers, selection);
  const joinMessage = showcaseJoinMessage(query.join);
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  const requestedPage = /^\d+$/.test(first(query.page))
    ? Number(first(query.page))
    : 1;
  const page = Math.max(1, Math.min(pageCount, requestedPage));
  const tags = showcaseTopics(servers);

  return (
    <div className="grid gap-6">
      {joinMessage && (
        <p
          role="status"
          className="panel px-4 py-3 text-sm text-muted-foreground"
        >
          {joinMessage}
        </p>
      )}
      <div className="panel grid gap-4 p-4 sm:p-5">
        <Form
          action="/servers"
          role="search"
          aria-label="Server directory"
          className="flex gap-2"
        >
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              key={q}
              name="q"
              type="search"
              aria-label="Search by server name, description or tag"
              placeholder="Search servers"
              defaultValue={q}
              maxLength={120}
              className="pl-9"
            />
          </div>
          {tag && <input type="hidden" name="tag" value={tag} />}
          {sort && <input type="hidden" name="sort" value={sort} />}
          {sort === "shuffle" && (
            <input type="hidden" name="seed" value={seed} />
          )}
          <Button type="submit">Search</Button>
        </Form>
        {tags.length > 0 && (
          <nav
            className="flex flex-wrap gap-2"
            aria-label="Filter servers by tag"
          >
            <Button asChild size="xs" variant={!tag ? "default" : "outline"}>
              <Link
                href={showcaseHref({ ...selection, tag: undefined })}
                prefetch={false}
                aria-current={!tag ? "true" : undefined}
              >
                All topics
              </Link>
            </Button>
            {tags.map((topic) => (
              <Button
                key={topic}
                asChild
                size="xs"
                variant={tag === topic ? "default" : "outline"}
              >
                <Link
                  href={showcaseHref({ ...selection, tag: topic })}
                  prefetch={false}
                  aria-current={tag === topic ? "true" : undefined}
                >
                  {topic}
                </Link>
              </Button>
            ))}
          </nav>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h2 className="text-lg font-semibold">
          <Counter value={matches.length} />{" "}
          {matches.length === 1 ? "server" : "servers"}
        </h2>
        <nav className="flex flex-wrap gap-1" aria-label="Sort servers">
          <Button asChild size="sm" variant={!sort ? "secondary" : "ghost"}>
            <Link
              href={showcaseHref({ q, tag })}
              prefetch={false}
              aria-current={!sort ? "true" : undefined}
            >
              Recently bumped
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant={sort === "members" ? "secondary" : "ghost"}
          >
            <Link
              href={showcaseHref({ q, tag, sort: "members" })}
              prefetch={false}
              aria-current={sort === "members" ? "true" : undefined}
            >
              Members
            </Link>
          </Button>
          <ShowcaseShuffle q={q} tag={tag} active={sort === "shuffle"} />
        </nav>
      </div>
      {matches.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matches
            .slice((page - 1) * pageSize, page * pageSize)
            .map((server) => (
              <ServerListingCard
                key={server.id}
                server={server}
                filter={selection}
                renderedAt={renderedAt}
              />
            ))}
        </div>
      ) : (
        <div className="panel grid justify-items-center gap-2 px-5 py-10 text-center">
          <h3 className="font-semibold">No matching servers</h3>
          <p className="text-sm text-muted-foreground">
            Try a different search or clear your filters.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link href="/servers">Clear filters</Link>
          </Button>
        </div>
      )}
      {pageCount > 1 && (
        <nav
          aria-label="Directory pages"
          className="flex items-center justify-between gap-3"
        >
          {page > 1 ? (
            <Button asChild variant="outline" size="sm">
              <Link
                href={showcaseHref({ ...selection, page: page - 1 })}
                prefetch={false}
              >
                <ArrowLeft data-icon="inline-start" /> Previous
              </Link>
            </Button>
          ) : (
            <span />
          )}
          <span className="text-sm text-muted-foreground">
            Page {page} of {pageCount}
          </span>
          {page < pageCount ? (
            <Button asChild variant="outline" size="sm">
              <Link
                href={showcaseHref({ ...selection, page: page + 1 })}
                prefetch={false}
              >
                Next <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
