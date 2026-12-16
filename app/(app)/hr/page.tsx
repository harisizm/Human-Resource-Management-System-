import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Flags } from "@/components/flags";
import { AverageBars, HighAndLow } from "@/components/graphs";
import { CountUp, Page, ProgressBar, Score, ScoreDots, StatusBadge } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { average, findFlags } from "@/lib/bias";
import { currentCycle, cycleReviews, sentRatings } from "@/lib/data";
import type { ReviewRow } from "@/lib/types";

export default async function HrOverview() {
  await requireRole("hr");
  const cycle = await currentCycle();
  if (!cycle) {
    return (
      <Page title="No review cycle yet">
        <Link href="/hr/cycles" className="btn">Open the first cycle</Link>
      </Page>
    );
  }

  const [reviews, ratings] = await Promise.all([cycleReviews(cycle.id), sentRatings(cycle.id)]);
  const sentReviews = reviews.filter((review) => review.status !== "draft");
  const waiting = reviews.filter((review) => review.status === "submitted");
  const others = reviews.filter((review) => review.status !== "submitted");
  const final = others.filter((review) => review.status === "finalised").length;
  const parts = [
    { label: "final", value: final, colour: "bg-leaf" },
    { label: "waiting for you", value: waiting.length, colour: "bg-lime" },
    { label: "with managers", value: others.length - final, colour: "bg-line" },
  ];

  const teams = new Map<number, ReviewRow[]>();
  for (const review of reviews) teams.set(review.manager_id, [...(teams.get(review.manager_id) ?? []), review]);

  const byManager = [...teams.values()]
    .map((team) => ({
      label: team[0].manager,
      value: average(team.filter((review) => review.status !== "draft").flatMap((review) => review.scores)),
    }))
    .filter((bar) => bar.value > 0);
  const byStandard = [...new Set(ratings.map((rating) => rating.standard))].map((standard) => ({
    label: standard,
    value: average(ratings.filter((rating) => rating.standard === standard).map((rating) => rating.score)),
  }));

  return (
    <Page
      title={cycle.name}
      action={
        waiting.length > 0 && (
          <Link href={`/reviews/${waiting[0].id}`} className="btn group">
            Review next: {waiting[0].employee}
            <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
          </Link>
        )
      }
    >
      <section className="card grid items-center gap-x-8 gap-y-4 md:grid-cols-[1fr_auto]">
        <ProgressBar parts={parts} />
        <ul className="flex flex-wrap gap-x-7 gap-y-2">
          {parts.map(({ label, value, colour }) => (
            <li key={label} className="flex items-baseline gap-1.5 text-sm">
              <span className="font-display text-2xl font-bold"><CountUp value={value} /></span>
              {label}
              <span aria-hidden="true" className={`size-2.5 rounded-full ${colour}`} />
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-label="How each manager scores">
        {[...teams.values()].map((team) => {
          const sent = team.filter((review) => review.status !== "draft");
          return (
            <article key={team[0].manager_id} className="card space-y-4">
              <div className="flex items-center gap-3">
                <Avatar name={team[0].manager} />
                <div>
                  <h2 className="text-lg">{team[0].manager}</h2>
                  <p className="text-sm text-muted">{sent.length} of {team.length} reviews sent</p>
                </div>
              </div>
              <ScoreDots scores={sent.flatMap((review) => review.scores)} />
              {sent.length > 0 && <Flags flags={findFlags(sent)} />}
            </article>
          );
        })}
      </section>

      {ratings.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <AverageBars title="By manager" bars={byManager} line={average(ratings.map((rating) => rating.score))} />
          <AverageBars title="By standard" bars={byStandard} />
          <HighAndLow reviews={sentReviews} />
        </div>
      )}

      {waiting.length > 0 && <ReviewList title="Waiting for you" reviews={waiting} />}
      {others.length > 0 && <ReviewList title="Everyone else" reviews={others} />}
    </Page>
  );
}

function ReviewList({ title, reviews }: { title: string; reviews: ReviewRow[] }) {
  return (
    <section className="card">
      <h2 className="mb-2">{title}</h2>
      <ul>
        {reviews.map((review) => (
          <li key={review.id}>
            <Link
              href={`/reviews/${review.id}`}
              className="group -mx-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl px-3 py-2.5 transition-colors hover:bg-paper"
            >
              <Avatar name={review.employee} />
              <span className="min-w-40 flex-1">
                <span className="block font-bold">{review.employee}</span>
                <span className="block text-sm text-muted">{review.job_title}</span>
              </span>
              {/* A draft is the manager's own working copy until it is sent. */}
              {review.status === "draft" ? <StatusBadge status="draft" /> : <Score scores={review.scores} />}
              <span className="grid size-10 place-items-center rounded-xl bg-mint text-brand transition group-hover:bg-lime">
                <ArrowRight size={18} aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
