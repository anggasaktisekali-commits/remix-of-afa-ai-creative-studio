import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StudioProvider, useStudio } from "@/components/studio/store";
import { JobCard } from "@/components/studio/job-card";
import { canStartJob, jobClock, jobFailed, type GenJob } from "@/lib/studio";

const MIN = 60_000;
const job = (startedAt: number, id = "a"): GenJob => ({ id, name: "Model", startedAt, request: { tool: "video", modelId: "muse-2", prompt: "p", refs: [], settings: {} } });

afterEach(() => vi.useRealTimers());

describe("generation jobs", () => {
  it("shows elapsed time from 00:00, not a percentage", () => {
    expect(jobClock(job(0), 0)).toBe("00:00");
    expect(jobClock(job(0), 65_000)).toBe("01:05");
    expect(jobClock(job(0), 59 * MIN + 59_000)).toBe("59:59");
    expect(jobClock(job(0), 90 * MIN)).toBe("60:00");
  });

  it("counts a job as failed once 60 minutes have passed", () => {
    expect(jobFailed(job(0), 60 * MIN - 1)).toBe(false);
    expect(jobFailed(job(0), 60 * MIN)).toBe(true);
  });

  it("allows 10 running jobs and refuses the 11th until one ends", () => {
    const ten = Array.from({ length: 10 }, (_, index) => job(0, String(index)));
    expect(canStartJob(ten.slice(0, 9), MIN)).toBe(true);
    expect(canStartJob(ten, MIN)).toBe(false);
    // A job that timed out no longer holds a slot.
    expect(canStartJob([...ten.slice(0, 9), job(-60 * MIN, "old")], MIN)).toBe(true);
  });

  it("the store refuses an 11th job", () => {
    const results: boolean[] = [];
    let start: (() => void) | undefined;
    function Probe() {
      const { startJob, jobs } = useStudio();
      start = () => results.push(startJob({ name: "Model", request: job(0).request }));
      return <output>{jobs.length}</output>;
    }
    render(<StudioProvider><Probe /></StudioProvider>);
    for (let i = 0; i < 11; i++) act(() => start?.());
    expect(results).toEqual([...Array.from({ length: 10 }, () => true), false]);
    expect(screen.getByRole("status")).toHaveTextContent("10");
  });

  it("the card's timer counts up every second", () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    render(<StudioProvider><JobCard job={job(0)} /></StudioProvider>);
    expect(screen.getByRole("timer")).toHaveTextContent("00:00");
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByRole("timer")).toHaveTextContent("00:03");
    expect(screen.queryByText(/%/)).toBeNull();
  });
});
