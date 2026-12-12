"use client";

import { cn } from "@/lib/cn";

export type Step = { key: string; label: string; status: "waiting" | "working" | "done" | "failed"; message?: string };

const statusText: Record<Step["status"], string> = { waiting: "Waiting", working: "Uploading…", done: "Added", failed: "Didn’t work" };

/** A progress bar with a line per photo or piece, for bulk uploads. */
export function UploadProgress({ steps, noun }: { steps: Step[]; noun: [string, string] }) {
  if (steps.length === 0) return null;
  const finished = steps.filter((step) => step.status === "done" || step.status === "failed").length;
  const failed = steps.filter((step) => step.status === "failed").length;
  const running = finished < steps.length;
  const percent = Math.round((finished / steps.length) * 100);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <p role="status" aria-live="polite" className="text-sm text-cream">
          {running
            ? `Uploading ${finished + 1} of ${steps.length} ${steps.length === 1 ? noun[0] : noun[1]}…`
            : `Finished: ${steps.length - failed} added${failed ? `, ${failed} didn’t work (see below)` : ""}.`}
        </p>
        <progress value={finished} max={steps.length} aria-label={`${percent}% done`} className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-gold [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-gold" />
      </div>
      <ol className="flex max-h-64 flex-col gap-1 overflow-y-auto rounded-[4px] border border-line bg-ground/40 p-2 text-sm">
        {steps.map((step) => (
          <li key={step.key} className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="min-w-0 truncate text-cream/85">{step.label}</span>
            <span className={cn("shrink-0 text-xs", step.status === "failed" ? "text-saffron" : step.status === "done" ? "text-gold" : "text-cream/60")}>
              {step.status === "failed" && step.message ? step.message : statusText[step.status]}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
