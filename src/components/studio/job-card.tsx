import { useEffect, useState } from "react";
import { LoaderCircle, Trash2, TriangleAlert } from "lucide-react";
import { JOBS, jobClock, jobFailed, type GenJob } from "@/lib/studio";
import { useI18n } from "@/lib/i18n";
import { useStudio } from "./store";

// A generation in progress: same size as a finished gallery card, with an elapsed timer instead of a percentage.
export function JobCard({ job }: { job: GenJob }) {
  const { t, n } = useI18n();
  const { removeJob } = useStudio();
  const [now, setNow] = useState(() => Date.now());
  const failed = jobFailed(job, now);
  useEffect(() => {
    if (failed) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [failed]);
  return (
    <div className="relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-muted p-3 text-center">
      {!failed && <div className="bg-chrome animate-sheen absolute inset-0 opacity-30" aria-hidden="true" />}
      <div className="relative flex min-w-0 max-w-full flex-col items-center">
        {failed ? <TriangleAlert className="h-6 w-6 text-destructive" aria-hidden="true" /> : <LoaderCircle className="h-6 w-6 animate-spin text-silver motion-reduce:animate-none" aria-hidden="true" />}
        <p dir="ltr" role="timer" aria-label={t("job_elapsed")} className="mt-2 font-mono text-2xl font-semibold tabular-nums md:text-3xl">{jobClock(job, now)}</p>
        <p className={`mt-1 text-xs ${failed ? "text-destructive" : "text-muted-foreground"}`}>{failed ? t("job_failed", { n: n(JOBS.timeoutMinutes) }) : t("job_running")}</p>
      </div>
      <p className="absolute inset-x-0 bottom-0 truncate p-3 text-start text-xs text-muted-foreground">{job.name}</p>
      {failed && (
        <button type="button" onClick={() => removeJob(job.id)} aria-label={t("job_remove")} className="absolute end-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-background/80 text-muted-foreground hover:text-foreground">
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
