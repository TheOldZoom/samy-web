export type ModerationJob<T = unknown> = {
  jobId: string;
  label: string;
  status: "queued" | "running" | "completed" | "failed";
  completed: number;
  total: number;
  queuePosition: number | null;
  etaSeconds: number | null;
  error: string | null;
  message: string | null;
  detail?: string | null;
  result?: T;
};

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function moderationJobProgress(job: ModerationJob) {
  if (job.status === "queued")
    return job.queuePosition
      ? `${job.label} is queued (position ${job.queuePosition}).`
      : `${job.label} is queued.`;
  if (job.status === "completed") return `${job.label} complete.`;
  const progress =
    job.total > 0
      ? `${job.completed} of ${job.total} permission changes complete.`
      : "Preparing permission changes…";
  if (job.detail) return `${job.label}: ${progress} ${job.detail}`;
  const eta =
    job.etaSeconds === null
      ? "Estimating time remaining…"
      : job.etaSeconds < 60
        ? `About ${job.etaSeconds} sec remaining.`
        : `About ${Math.ceil(job.etaSeconds / 60)} min remaining.`;
  return `${job.label}: ${progress} ${eta}`;
}

export async function waitForModerationJob<T = unknown>(
  guildId: string,
  jobId: string,
  onProgress: (message: string) => void,
) {
  while (true) {
    const response = await fetch(
      `/api/dashboard/guilds/${guildId}/moderation-jobs?jobId=${encodeURIComponent(jobId)}`,
      { cache: "no-store" },
    );
    const result = (await response.json()) as {
      data?: ModerationJob<T>;
      error?: { message?: string };
    };
    if (!response.ok || !result.data)
      throw new Error(
        result.error?.message ?? "Could not check moderation progress.",
      );
    onProgress(moderationJobProgress(result.data));
    if (result.data.status === "failed")
      throw new Error(result.data.error ?? `${result.data.label} failed.`);
    if (result.data.status === "completed") return result.data;
    await wait(3_000);
  }
}
