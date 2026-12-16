import Link from "next/link";
import { LiveBoard } from "@/components/live-board";
import { Page } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { allStandards, currentCycle, cycleReviews, sentRatings } from "@/lib/data";

export default async function LivePage({ searchParams }: { searchParams: Promise<{ review?: string }> }) {
  await requireRole("hr");
  const cycle = await currentCycle();
  const reviews = cycle ? (await cycleReviews(cycle.id)).filter((review) => review.status !== "draft") : [];

  if (!cycle || reviews.length === 0) {
    return (
      <Page title="Live rating" intro="Managers have not sent any reviews yet.">
        <Link href="/hr" className="btn">Back to overview</Link>
      </Page>
    );
  }

  const [ratings, standards, { review }] = await Promise.all([sentRatings(cycle.id), allStandards(), searchParams]);
  const people = reviews.map(({ id, employee, job_title, manager_id, manager, manager_title, status, incident_count }) => ({
    id,
    employee,
    job_title,
    manager_id,
    manager,
    manager_title,
    incident_count,
    locked: status === "finalised",
    scores: Object.fromEntries(
      ratings.filter((rating) => rating.review_id === id).map((rating) => [rating.standard_id, rating.score]),
    ),
  }));

  return (
    <Page title="Live rating" intro="Tap a score and watch the team's pattern change.">
      <LiveBoard people={people} standards={standards} startWith={Number(review) || undefined} />
    </Page>
  );
}
