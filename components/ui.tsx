import { CircleCheck, Clock3, PencilLine, ThumbsDown, ThumbsUp } from "lucide-react";
import { average, distribution } from "@/lib/bias";
import type { Incident, ReviewStatus } from "@/lib/types";
import { Avatar } from "./avatar";

type PageProps = {
  title: string;
  intro?: string;
  before?: React.ReactNode;
  action?: React.ReactNode;
  // On a page about one person, the manager they report to.
  manager?: { name: string; jobTitle: string };
  children: React.ReactNode;
};

export function Page({ title, intro, before, action, manager, children }: PageProps) {
  return (
    <div className="page space-y-5">
      {manager && (
        <div className="mb-0 flex items-center gap-3">
          <Avatar name={manager.name} />
          <div>
            <p className="text-xs font-bold text-leaf">Line manager</p>
            <p className="font-bold">
              {manager.name} <span className="font-normal text-muted">{manager.jobTitle}</span>
            </p>
          </div>
        </div>
      )}
      <div className={`mb-7 flex flex-wrap items-center justify-between gap-4 ${manager ? "reports-to" : ""}`}>
        <div className="flex min-w-0 items-center gap-4">
          {before}
          <div className="min-w-0">
            <h1>{title}</h1>
            {intro && <p className="mt-1 text-muted">{intro}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function scoreColour(score: number) {
  return `var(--color-score-${Math.min(5, Math.max(1, Math.round(score)))})`;
}

const STATUS = {
  draft: { label: "Draft", colours: "bg-line text-ink", Icon: PencilLine },
  submitted: { label: "Waiting for HR", colours: "bg-warn-soft text-warn", Icon: Clock3 },
  finalised: { label: "Final", colours: "bg-mint text-brand", Icon: CircleCheck },
};

export function StatusBadge({ status }: { status: ReviewStatus }) {
  const { label, colours, Icon } = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${colours}`}>
      <Icon size={16} aria-hidden="true" />
      {label}
    </span>
  );
}

// A whole number that counts up when the page opens.
export function CountUp({ value }: { value: number }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="count-up tabular-nums" style={{ "--to": value } as React.CSSProperties} />
    </>
  );
}

// The average as a number and five short bars.
export function Score({ scores }: { scores: number[] }) {
  if (scores.length === 0) return <span className="text-sm whitespace-nowrap text-muted">Not scored yet</span>;
  const value = average(scores);
  return (
    <span className="inline-flex items-center gap-3">
      <span aria-hidden="true" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((step) => (
          <span key={step} className="h-2 w-5 overflow-hidden rounded-full bg-line">
            <span
              className="fill-in block h-full rounded-full"
              style={{
                width: `${Math.min(1, Math.max(0, value - step + 1)) * 100}%`,
                background: scoreColour(value),
                animationDelay: `${step * 70}ms`,
              }}
            />
          </span>
        ))}
      </span>
      <strong className="font-display text-xl tabular-nums">{value.toFixed(1)}</strong>
    </span>
  );
}

// The average as a ring, for the top of a review.
export function ScoreRing({ scores }: { scores: number[] }) {
  const value = average(scores);
  return (
    <div role="img" aria-label={`${value.toFixed(1)} out of 5`} className="relative size-32 shrink-0">
      <svg viewBox="0 0 120 120" className="-rotate-90">
        <circle cx="60" cy="60" r="50" fill="none" strokeWidth="13" className="stroke-line" />
        <circle
          cx="60"
          cy="60"
          r="50"
          fill="none"
          strokeWidth="13"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - value * 20}
          stroke={scoreColour(value)}
          className="ring-in"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-4xl font-bold">{value.toFixed(1)}</span>
    </div>
  );
}

// Every score is one dot on a scale from 1 to 5, so a manager who gives the
// same score to everyone shows up as a single pile.
export function ScoreDots({ scores }: { scores: number[] }) {
  const counts = distribution(scores);
  const crowded = Math.max(...counts) > 18;
  return (
    <div role="img" aria-label={counts.map((count, i) => `Score ${i + 1}: ${count}`).join(", ")}>
      <div className="grid h-32 grid-cols-5 items-end">
        {counts.map((count, i) => (
          <div key={i} className={`mx-auto flex flex-wrap-reverse content-start gap-0.75 ${crowded ? "w-13" : "w-12.5"}`}>
            {Array.from({ length: count }, (_, k) => (
              <span
                key={k}
                className={`drop rounded-full ${crowded ? "size-2" : "size-3.5"}`}
                style={{ background: `var(--color-score-${i + 1})`, animationDelay: `${i * 70 + k * 35}ms` }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-5 border-t-2 border-line pt-1.5 text-center text-sm font-bold">
        {[1, 2, 3, 4, 5].map((score) => <span key={score}>{score}</span>)}
      </div>
    </div>
  );
}

// Incidents as a timeline, newest first.
export function Timeline({ incidents, empty }: { incidents: Incident[]; empty: string }) {
  if (incidents.length === 0) return <p className="text-muted">{empty}</p>;
  return (
    <ol className="relative space-y-6 before:absolute has-[>:only-child]:before:hidden before:inset-y-2 before:left-5 before:w-0.5 before:bg-line">
      {incidents.map((incident) => {
        const good = incident.kind === "positive";
        const Icon = good ? ThumbsUp : ThumbsDown;
        return (
          <li key={incident.id} className="relative flex gap-4">
            <span className={`grid size-10.5 shrink-0 place-items-center rounded-full ${good ? "bg-lime text-brand" : "bg-bad-soft text-bad"}`}>
              <Icon size={19} role="img" aria-label={good ? "Effective" : "Needs work"} />
            </span>
            <div className="min-w-0">
              <p className="max-w-prose font-medium">{incident.description}</p>
              <p className="mt-1 text-sm text-muted">
                {formatDate(incident.happened_on)}
                {incident.standard && `, ${incident.standard.toLowerCase()}`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// A bar split into final, waiting and draft reviews.
export function ProgressBar({ parts }: { parts: { value: number; colour: string }[] }) {
  return (
    <div aria-hidden="true" className="fill-in flex h-4 gap-1 overflow-hidden rounded-full">
      {parts.filter((part) => part.value > 0).map((part) => (
        <span key={part.colour} className={part.colour} style={{ flex: part.value }} />
      ))}
    </div>
  );
}

export function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
