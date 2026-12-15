type MetricPoint = { date: string; value: number };

type ActivityPoint = {
  date: string;
  deletedMessages: number;
  voiceJoins: number;
  voiceSeconds: number;
  commands: number;
  inviteJoins: number;
  moderationActions: number;
  verifications: number;
};

type AnalyticsTotals = Omit<ActivityPoint, "date"> & {
  joins: number;
  leaves: number;
  messages: number;
  messageAuthors: number;
};

export type AnalyticsSummary = {
  enabled: boolean;
  days: number;
  retentionDays: number;
  fromDate: string;
  endDate: string;
  firstRecordedDate: string | null;
  totals: AnalyticsTotals;
  joins: MetricPoint[];
  leaves: MetricPoint[];
  messagesPerDay: MetricPoint[];
  activity: ActivityPoint[];
  topChannels: Array<{
    channelId: string;
    channelName?: string;
    count: number;
  }>;
  topVoiceChannels: Array<{
    channelId: string;
    channelName?: string;
    seconds: number;
  }>;
  topCommands: Array<{ command: string; count: number }>;
  topInviters: Array<{ userId: string; displayName?: string; count: number }>;
};

export type Grain = "day" | "week" | "month";

function startOfWeek(day: string) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

export function chartBuckets(summary: AnalyticsSummary, grain: Grain) {
  const buckets = new Map<
    string,
    {
      start: string;
      end: string;
      days: number;
      messages: number;
      joins: number;
      leaves: number;
      voiceMinutes: number;
      moderationActions: number;
      deletedMessages: number;
    }
  >();

  for (const [index, point] of summary.activity.entries()) {
    const key =
      grain === "day"
        ? point.date
        : grain === "week"
          ? startOfWeek(point.date)
          : point.date.slice(0, 7);
    const bucket = buckets.get(key) ?? {
      start: point.date,
      end: point.date,
      days: 0,
      messages: 0,
      joins: 0,
      leaves: 0,
      voiceMinutes: 0,
      moderationActions: 0,
      deletedMessages: 0,
    };
    bucket.end = point.date;
    bucket.days++;
    bucket.messages += summary.messagesPerDay[index]?.value ?? 0;
    bucket.joins += summary.joins[index]?.value ?? 0;
    bucket.leaves += summary.leaves[index]?.value ?? 0;
    bucket.voiceMinutes += point.voiceSeconds / 60;
    bucket.moderationActions += point.moderationActions;
    bucket.deletedMessages += point.deletedMessages;
    buckets.set(key, bucket);
  }

  return Array.from(buckets.values(), (bucket) => ({
    ...bucket,
    voiceMinutes: bucket.voiceMinutes / bucket.days,
  }));
}

export const formatCount = new Intl.NumberFormat("en-US");
export const formatMinutes = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});
const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const fullDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const monthDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

export function formatDate(
  day: string,
  style: "short" | "full" | "month" = "full",
) {
  const formatter =
    style === "short" ? shortDate : style === "month" ? monthDate : fullDate;
  return formatter.format(new Date(day + "T00:00:00Z"));
}
