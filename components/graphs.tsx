import Link from "next/link";
import { average } from "@/lib/bias";
import type { ReviewRow } from "@/lib/types";
import { Avatar } from "./avatar";
import { scoreColour } from "./ui";

type Bar = { label: string; value: number };

// Averages from 0 to 5. The optional line marks the company average.
export function AverageBars({ title, bars, line }: { title: string; bars: Bar[]; line?: number }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <p className="mb-5 text-sm text-muted">
        {line === undefined ? "Average out of 5" : `Dashed line: company average, ${line.toFixed(1)}`}
      </p>
      <ul className="space-y-4">
        {bars.map(({ label, value }, i) => (
          <li key={label}>
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="font-semibold">{label}</span>
              <strong className="tabular-nums">{value.toFixed(1)}</strong>
            </div>
            <div aria-hidden="true" className="relative h-4 rounded-full bg-paper">
              <div
                className="fill-in h-full rounded-full"
                style={{ width: `${value * 20}%`, background: scoreColour(value), animationDelay: `${i * 90}ms` }}
              />
              {line !== undefined && (
                <span className="absolute -inset-y-1.5 border-l-2 border-dashed border-ink" style={{ left: `${line * 20}%` }} />
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The three highest and three lowest averages. Only HR sees this, because a
// public ranking sets colleagues against each other.
export function HighAndLow({ reviews }: { reviews: ReviewRow[] }) {
  const ranked = reviews.toSorted((a, b) => average(b.scores) - average(a.scores));
  const size = Math.min(3, Math.floor(ranked.length / 2));
  if (size === 0) return null;

  return (
    <section className="card">
      <h2>Highest and lowest</h2>
      <p className="mb-4 text-sm text-muted">Only HR sees this</p>
      {[ranked.slice(0, size), ranked.slice(-size)].map((group, i) => (
        <ul key={i} className={i === 0 ? "" : "mt-2 border-t-2 border-line pt-2"}>
          {group.map((review) => (
            <li key={review.id}>
              <Link href={`/reviews/${review.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-paper">
                <Avatar name={review.employee} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{review.employee}</span>
                <span aria-hidden="true" className="size-3.5 rounded-full" style={{ background: scoreColour(average(review.scores)) }} />
                <strong className="font-display text-xl tabular-nums">{average(review.scores).toFixed(1)}</strong>
              </Link>
            </li>
          ))}
        </ul>
      ))}
    </section>
  );
}
