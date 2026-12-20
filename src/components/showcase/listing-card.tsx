import Counter from "@/components/ui/counter";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import type { Server } from "@/lib/bot";
import { showcaseHref } from "@/lib/server-showcase";
import { cn } from "@/lib/utils";
import { ShowcaseBumpTime } from "./bump-time";
import { ShowcaseDescription } from "./description";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";

export function ServerListingCard({
  server,
  filter,
  detail = false,
  renderedAt,
}: {
  server: Server;
  filter?: Parameters<typeof showcaseHref>[0];
  detail?: boolean;
  renderedAt?: number;
}) {
  const {
    id,
    banner,
    icon,
    name,
    description,
    descriptionMarkdown,
    memberCount,
    tags,
    joinAvailable,
    bumpedAt,
  } = server;
  return (
    <article className="min-w-0">
      <Card className="h-full gap-0 overflow-hidden py-0">
        <div
          className={cn(
            "relative border-b border-border bg-[radial-gradient(ellipse_at_bottom_left,#ffffff18,transparent_72%)]",
            detail ? "h-36 sm:h-52" : "h-22 sm:h-26",
          )}
        >
          {banner && (
            <Image
              src={banner}
              alt=""
              fill
              unoptimized
              sizes={
                detail
                  ? "(min-width: 768px) 768px, 100vw"
                  : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              }
              className="object-cover"
            />
          )}
        </div>
        <CardHeader className="gap-2 px-4 pb-3">
          <div className="relative -mt-6 flex items-end justify-between gap-3">
            {icon ? (
              <Image
                src={icon}
                alt=""
                width={48}
                height={48}
                unoptimized
                className="size-12 rounded-xl border-2 border-card bg-secondary object-cover"
              />
            ) : (
              <span className="grid size-12 place-items-center rounded-xl border-2 border-card bg-secondary text-muted-foreground">
                <Users className="size-5" aria-hidden />
              </span>
            )}
            <p className="mb-0.5 text-right text-xs text-muted-foreground">
              {bumpedAt ? (
                <ShowcaseBumpTime
                  key={bumpedAt}
                  bumpedAt={bumpedAt}
                  renderedAt={renderedAt}
                />
              ) : (
                "Never bumped"
              )}
            </p>
          </div>
          <CardTitle
            className={cn(
              "wrap-anywhere text-lg",
              detail && "text-3xl sm:text-4xl",
            )}
          >
            {detail ? (
              <h1>{name}</h1>
            ) : (
              <h3>
                {filter ? (
                  <Link
                    href={`/servers/${id}`}
                    prefetch={false}
                    className="hover:underline underline-offset-4"
                  >
                    {name}
                  </Link>
                ) : (
                  name
                )}
              </h3>
            )}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            <Counter value={memberCount} /> members
          </p>
        </CardHeader>
        <CardContent className="grid flex-1 content-start gap-3 px-4 pb-4">
          {descriptionMarkdown ? (
            <ShowcaseDescription
              markdown={descriptionMarkdown}
              compact={!detail}
            />
          ) : (
            description && (
              <p
                className={cn(
                  "text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere text-muted-foreground",
                  !detail && "line-clamp-3",
                )}
              >
                {description}
              </p>
            )
          )}
          {Boolean(tags?.length) && (
            <ul aria-label="Topics" className="flex flex-wrap gap-1.5">
              {tags?.map((tag) => (
                <li key={tag}>
                  {filter ? (
                    <Badge asChild variant="secondary">
                      <Link
                        href={showcaseHref({ ...filter, tag, page: undefined })}
                        prefetch={false}
                      >
                        {tag}
                      </Link>
                    </Badge>
                  ) : (
                    <Badge variant="secondary">{tag}</Badge>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
        {(joinAvailable || (!filter && !detail)) && (
          <CardFooter className="border-t border-border p-4 pt-4">
            {filter ? (
              <Button asChild className="w-full" size="sm">
                <a href={`/servers/${id}/join`}>
                  Join server <ArrowUpRight data-icon="inline-end" />
                </a>
              </Button>
            ) : (
              <Button disabled className="w-full" size="sm">
                {joinAvailable ? "Join server" : "No invite configured"}
              </Button>
            )}
          </CardFooter>
        )}
      </Card>
    </article>
  );
}
