import { Suspense } from "react";
import type { Metadata } from "next";
import {
  Activity,
  CircleAlert,
  CircleCheck,
  Radio,
  Server,
} from "lucide-react";
import Counter from "@/components/ui/counter";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { PageIntro } from "@/components/layout/page-intro";
import { StatusSkeleton } from "@/components/layout/page-skeletons";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { botGet, type Status, type Stats } from "@/lib/bot";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Status" };

function duration(seconds: number) {
  if (seconds < 60)
    return (
      <>
        <Counter value={Math.floor(seconds)} />s
      </>
    );
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days)
    return (
      <>
        <Counter value={days} />d <Counter value={hours % 24} />h
      </>
    );
  if (hours)
    return (
      <>
        <Counter value={hours} />h <Counter value={minutes % 60} />m
      </>
    );
  return (
    <>
      <Counter value={minutes} />m
    </>
  );
}

export default function StatusPage() {
  return (
    <main className="site-container pb-18">
      <PageIntro title="Service status">
        Current gateway health and measurements from Samy’s running shards.
      </PageIntro>
      <Suspense fallback={<StatusSkeleton />}>
        <LiveStatus />
      </Suspense>
    </main>
  );
}

async function LiveStatus() {
  const [status, stats] = await Promise.all([
    botGet<Status>("status"),
    botGet<Stats>("stats"),
  ]);
  const current = status?.data;
  const healthy =
    current?.online &&
    current.gatewayConnected &&
    current.apiAvailable &&
    current.activeShards === current.shardCount;
  const HealthIcon = healthy ? CircleCheck : CircleAlert;
  const metrics = [
    [
      "Gateway latency",
      current?.gatewayLatencyMs != null ? (
        <>
          <Counter value={current.gatewayLatencyMs} /> ms
        </>
      ) : (
        "—"
      ),
      Activity,
    ],
    ["Current uptime", current ? duration(current.uptimeSeconds) : "—", Radio],
    ["Communities", stats?.data.serverCount ?? "—", Server],
  ] as const;

  return (
    <>
      <Card className="gap-4 border-border bg-[radial-gradient(ellipse_at_top_left,#ffffff08,transparent_72%)] shadow-[var(--panel-shadow)]">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2.5 text-xl tracking-tight">
              <HealthIcon
                className={cn(
                  "size-5",
                  healthy ? "text-success" : "text-warning",
                )}
                aria-hidden
              />
              <h2>
                {!current
                  ? "Status unavailable"
                  : healthy
                    ? "All systems operational"
                    : "Service disruption reported"}
              </h2>
            </CardTitle>
            {status && (
              <time
                dateTime={status.updatedAt}
                className="text-xs text-muted-foreground"
              >
                Updated{" "}
                {new Date(status.updatedAt)
                  .toISOString()
                  .slice(0, 16)
                  .replace("T", " ")}{" "}
                UTC
              </time>
            )}
          </div>
        </CardHeader>
        {current && (
          <CardContent className="grid gap-3">
            <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground">
              <span>
                Gateway{" "}
                {current.gatewayConnected ? "connected" : "disconnected"}
              </span>
              <span>
                API {current.apiAvailable ? "available" : "unavailable"}
              </span>
              <span className="sm:ml-auto">
                <Counter value={current.activeShards} /> of{" "}
                <Counter value={current.shardCount} /> shards online
              </span>
            </div>
          </CardContent>
        )}
      </Card>

      <dl className="mt-4 grid gap-3 min-[450px]:grid-cols-3">
        {metrics.map(([label, value, Icon]) => (
          <Card
            key={label}
            className="gap-2 border-border py-4 shadow-[var(--panel-shadow)]"
          >
            <CardHeader className="px-4">
              <CardDescription className="flex items-center gap-2 text-sm">
                <Icon aria-hidden className="size-4" />
                <dt>{label}</dt>
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4">
              <dd className="text-[26px] font-semibold tabular-nums tracking-tight">
                {typeof value === "number" ? <Counter value={value} /> : value}
              </dd>
            </CardContent>
          </Card>
        ))}
      </dl>

      <section className="mt-10" aria-labelledby="shards-title">
        <h2 id="shards-title" className="mb-4 text-2xl tracking-tight">
          Shards
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {current?.shards?.length ? (
            current.shards.map((shard) => (
              <Card
                key={shard.id}
                className="gap-4 border-border py-4 shadow-[var(--panel-shadow)]"
              >
                <CardHeader className="flex items-center justify-between gap-2 px-4">
                  <CardTitle>
                    <h3>Shard {shard.id}</h3>
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className={cn(
                      "gap-1.5",
                      shard.online ? "text-success" : "text-danger",
                    )}
                  >
                    <span
                      aria-hidden
                      className="size-1.5 rounded-full bg-current"
                    />
                    {shard.online ? "Online" : "Offline"}
                  </Badge>
                </CardHeader>
                <CardContent className="px-4">
                  <Table aria-label={`Shard ${shard.id} metrics`}>
                    <TableBody>
                      {(
                        [
                          [
                            "Latency",
                            shard.gatewayLatencyMs == null ? (
                              "—"
                            ) : (
                              <>
                                <Counter value={shard.gatewayLatencyMs} /> ms
                              </>
                            ),
                          ],
                          [
                            "Servers",
                            <Counter key="servers" value={shard.serverCount} />,
                          ],
                          [
                            "Members across servers",
                            <Counter
                              key="members"
                              value={shard.aggregateMemberCount}
                            />,
                          ],
                          ["Uptime", duration(shard.uptimeSeconds)],
                        ] as const
                      ).map(([label, value]) => (
                        <TableRow
                          key={label}
                          className="border-border hover:bg-transparent"
                        >
                          <TableCell className="px-0 text-muted-foreground">
                            {label}
                          </TableCell>
                          <TableCell className="px-0 text-right tabular-nums">
                            {value}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ))
          ) : (
            <p className="panel col-span-full p-4 text-muted-foreground">
              Shard details are unavailable right now.
            </p>
          )}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Member totals can include the same person in multiple servers.
        </p>
      </section>
    </>
  );
}
