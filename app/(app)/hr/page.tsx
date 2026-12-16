import { ArrowRight, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Flags } from "@/components/flags";
import { AverageBars, HighAndLow } from "@/components/graphs";
import { ManagerRow } from "@/components/hierarchy";
import { CountUp, Page, ProgressBar, scoreColour, ScoreDots } from "@/components/ui";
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
  const final = reviews.filter((review) => review.status === "finalised").length;
  const parts = [
    { label: "final", value: final, colour: "bg-leaf" },
    { label: "waiting for you", value: waiting.length, colour: "bg-lime" },
    { label: "with managers", value: reviews.length - waiting.length - final, colour: "bg-line" },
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

      {/* Each column is one team: the manager, then their people, then how the manager scores.
          The subgrid keeps those three parts level across the columns. */}
      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-label="Teams">
        {[...teams.values()].map((team) => {
          const sent = team.filter((review) => review.status !== "draft");
          const flags = findFlags(sent);
          return (
            <article key={team[0].manager_id} className="row-span-3 grid grid-rows-subgrid gap-y-0 rounded-3xl bg-white p-2">
              <ManagerRow name={team[0].manager} jobTitle={team[0].manager_title} people={team.length}>
                {flags.length > 0 && (
                  <span className="flex items-center gap-1 rounded-full bg-warn-soft px-2.5 py-1 text-sm font-bold text-warn">
                    <TriangleAlert size={15} aria-hidden="true" />
                    {flags.length}
                    <span className="sr-only">{flags.length === 1 ? "flag" : "flags"}</span>
                  </span>
                )}
              </ManagerRow>
              <ul className="tree">
                {team.map((review) => <PersonRow key={review.id} review={review} />)}
              </ul>
              <div className="space-y-4 px-4 pt-3 pb-4">
                <ScoreDots scores={sent.flatMap((review) => review.scores)} />
                {sent.length > 0 && <Flags flags={flags} />}
              </div>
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
    </Page>
  );
}

// The dots use the same colours as the progress bar at the top of the page.
const PROGRESS = {
  draft: { label: "With manager", colour: "bg-line" },
  submitted: { label: "Waiting for you", colour: "bg-lime" },
  finalised: { label: "Final", colour: "bg-leaf" },
};

function PersonRow({ review }: { review: ReviewRow }) {
  const { label, colour } = PROGRESS[review.status];
  const score = average(review.scores);
  return (
    <li>
      <Link
        href={`/reviews/${review.id}`}
        className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-paper"
      >
        <Avatar name={review.employee} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{review.employee}</span>
          <span className="flex items-center gap-1.5 text-sm text-muted">
            <span aria-hidden="true" className={`size-2.5 rounded-full ${colour}`} />
            {label}
          </span>
        </span>
        {/* A draft is the manager's own working copy until it is sent. */}
        {review.status !== "draft" && (
          <span className="flex items-center gap-2 font-display text-xl font-bold tabular-nums">
            <span aria-hidden="true" className="size-3 rounded-full" style={{ background: scoreColour(score) }} />
            {score.toFixed(1)}
          </span>
        )}
      </Link>
    </li>
  );
}
