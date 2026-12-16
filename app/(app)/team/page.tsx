import { ArrowRight, NotebookPen } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Flags } from "@/components/flags";
import { ManagerRow } from "@/components/hierarchy";
import { Page, Score, ScoreDots, StatusBadge } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { findFlags } from "@/lib/bias";
import { currentCycle, cycleReviews } from "@/lib/data";

export default async function TeamPage() {
  const user = await requireRole("manager");
  const cycle = await currentCycle();
  const reviews = cycle ? (await cycleReviews(cycle.id)).filter((review) => review.manager_id === user.id) : [];
  const drafts = reviews.filter((review) => review.status === "draft").length;
  const scores = reviews.flatMap((review) => review.scores);

  return (
    <Page
      title="My team"
      intro={
        reviews.length === 0
          ? "HR has not opened a review cycle for your team yet."
          : drafts > 0
            ? `${drafts} ${drafts === 1 ? "review" : "reviews"} left to write.`
            : "Every review is with HR."
      }
    >
      {reviews.length > 0 && (
        <section className="rounded-3xl bg-white p-2" aria-label="Your team">
          <ManagerRow name={user.name} jobTitle={user.job_title} people={reviews.length} />
          <ul className="tree">
            {reviews.map((review) => (
              <li key={review.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-3">
                <div className="flex min-w-48 flex-1 items-center gap-3">
                  <Avatar name={review.employee} />
                  <div>
                    <h2 className="text-lg">{review.employee}</h2>
                    <p className="text-sm text-muted">{review.job_title}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  {review.scores.length > 0 && <Score scores={review.scores} />}
                  <StatusBadge status={review.status} />
                </div>
                <div className="grid w-full grid-cols-2 gap-2 sm:w-64">
                  <Link href={`/team/${review.employee_id}`} className="btn-soft px-3">
                    <NotebookPen size={18} aria-hidden="true" />
                    Log ({review.incident_count})
                  </Link>
                  <Link href={`/reviews/${review.id}`} className={`group px-3 ${review.status === "draft" ? "btn" : "btn-soft"}`}>
                    Review
                    <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {scores.length > 0 && (
        <section className="card grid items-center gap-x-10 gap-y-5 md:grid-cols-[1fr_20rem]">
          <div className="order-last space-y-3 md:order-none">
            <h2 className="text-2xl">Your scoring pattern</h2>
            <p className="max-w-md text-muted">Each dot is one score you gave. One tall pile is worth a second look.</p>
            <Flags flags={findFlags(reviews)} />
          </div>
          <ScoreDots scores={scores} />
        </section>
      )}
    </Page>
  );
}
