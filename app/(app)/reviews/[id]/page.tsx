import { Activity, CircleCheck, Undo2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { acknowledgeReview, decideReview } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { Flags } from "@/components/flags";
import { ReviewForm } from "@/components/review-form";
import { formatDate, Page, ScoreRing, StatusBadge, Timeline } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { findFlags } from "@/lib/bias";
import { allStandards, cycleReviews, incidentsOf, ratingsOf, reviewById } from "@/lib/data";
import type { Rating, ReviewDetail, Standard, User } from "@/lib/types";

// Managers open their own team's reviews, employees open their own once it is
// final, and HR opens any of them.
function canOpen(user: User, review: ReviewDetail) {
  if (user.role === "hr") return true;
  if (user.role === "manager") return review.manager_id === user.id;
  return review.employee_id === user.id && review.status === "finalised";
}

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("hr", "manager", "employee");
  const review = await reviewById(Number((await params).id) || 0);
  if (!review || !canOpen(user, review)) notFound();

  const [ratings, standards, incidents] = await Promise.all([
    ratingsOf(review.id),
    allStandards(),
    incidentsOf(review.employee_id, review.starts_on, review.ends_on),
  ]);
  const editing = user.role === "manager" && review.status === "draft" && review.cycle_status === "open";

  return (
    <Page
      title={review.employee}
      intro={review.job_title}
      before={<Avatar name={review.employee} large />}
      action={<StatusBadge status={review.status} />}
      manager={{ name: review.manager, jobTitle: review.manager_title }}
    >
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          {editing && review.hr_note && (
            <p className="rounded-[1.25rem] bg-warn-soft p-5">
              <strong className="text-warn">HR returned this review.</strong> {review.hr_note}
            </p>
          )}
          {editing ? (
            <ReviewForm
              reviewId={review.id}
              employee={review.employee}
              summary={review.summary}
              ratings={ratings}
              standards={standards.filter((standard) => standard.active)}
            />
          ) : user.role === "hr" && review.status === "draft" ? (
            <p className="card text-muted">{review.manager} has not sent this review yet. You can read it once it is sent.</p>
          ) : (
            <ReadReview review={review} ratings={ratings} standards={standards} forEmployee={user.role === "employee"} />
          )}
        </div>
        <aside className="space-y-5 lg:sticky lg:top-8">
          {user.role === "hr" && review.status === "submitted" && <Decide review={review} />}
          {user.role === "employee" && !review.acknowledged_at && <Acknowledge review={review} />}
          <section className="card">
            <h2 className="mb-5">Evidence</h2>
            <Timeline incidents={incidents} empty="Nothing was logged in this cycle." />
          </section>
        </aside>
      </div>
    </Page>
  );
}

type ReadProps = { review: ReviewDetail; ratings: Rating[]; standards: Standard[]; forEmployee: boolean };

function ReadReview({ review, ratings, standards, forEmployee }: ReadProps) {
  return (
    <>
      <section className="card flex flex-wrap items-center gap-x-8 gap-y-5">
        {ratings.length > 0 && <ScoreRing scores={review.scores} />}
        <div className="min-w-56 flex-1 space-y-3">
          <p className="text-lg">{review.summary || "No summary was written."}</p>
          {review.finalised_at && (
            <p className="text-sm text-muted">Finalised by {review.finalised_by} on {formatDate(review.finalised_at)}.</p>
          )}
          {!forEmployee && review.hr_note && <p className="text-sm"><strong>HR note:</strong> {review.hr_note}</p>}
          {review.acknowledged_at && (
            <p className="text-sm">
              <strong>Acknowledged on {formatDate(review.acknowledged_at)}.</strong> {review.employee_comment}
            </p>
          )}
        </div>
      </section>
      {ratings.length > 0 && (
        <section className="card space-y-5">
          {ratings.map((rating, i) => {
            const standard = standards.find((item) => item.id === rating.standard_id)!;
            return (
              <div key={standard.id} className="flex gap-4">
                <span
                  className={`drop grid size-12 shrink-0 place-items-center rounded-2xl font-display text-xl font-bold ${rating.score === 5 ? "text-white" : ""}`}
                  style={{ background: `var(--color-score-${rating.score})`, animationDelay: `${i * 80}ms` }}
                >
                  {rating.score}
                </span>
                <div>
                  <h2 className="text-lg">{standard.name}</h2>
                  <p className="text-muted">{standard.anchors[rating.score - 1]}</p>
                  {/* The manager's reason was for their own score, so it goes once HR changes it. */}
                  {rating.manager_score === null ? (
                    rating.reason && <p className="mt-1">{rating.reason}</p>
                  ) : (
                    <p className="mt-2 rounded-xl bg-warn-soft px-4 py-2.5 text-sm">
                      <strong className="text-warn">
                        Adjusted by HR{!forEmployee && `, was ${rating.manager_score}`}.
                      </strong>{" "}
                      {rating.adjust_reason}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}

async function Decide({ review }: { review: ReviewDetail }) {
  const flags = findFlags(
    (await cycleReviews(review.cycle_id)).filter(
      (other) => other.manager_id === review.manager_id && other.status !== "draft",
    ),
  );
  return (
    <section className="card space-y-4">
      <h2>Your decision</h2>
      {flags.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-muted">Found across {review.manager}&rsquo;s reviews</p>
          <Flags flags={flags} />
        </div>
      )}
      <Link href={`/hr/live?review=${review.id}`} className="btn-soft w-full">
        <Activity size={18} aria-hidden="true" />
        Adjust scores live
      </Link>
      <ActionForm action={decideReview.bind(null, review.id)} className="space-y-4">
        <label className="block">
          <span className="label">{flags.length > 0 ? "Why is this fair, or what should change?" : "Note to the manager"}</span>
          <textarea className="input" name="note" rows={3} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-soft px-3" name="intent" value="return">
            <Undo2 size={18} aria-hidden="true" />
            Return
          </button>
          <button className="btn px-3" name="intent" value="finalise">
            <CircleCheck size={18} aria-hidden="true" />
            Finalise
          </button>
        </div>
      </ActionForm>
    </section>
  );
}

function Acknowledge({ review }: { review: ReviewDetail }) {
  return (
    <section className="rounded-[1.25rem] bg-brand p-6 text-white">
      <h2>Your response</h2>
      <p className="mt-1 mb-4 text-sm text-white/80">This shows you have read it, not that you agree.</p>
      <ActionForm action={acknowledgeReview.bind(null, review.id)} className="space-y-3">
        <textarea className="input text-ink" name="comment" rows={3} aria-label="Comment" placeholder="Add a comment (optional)" />
        <button className="btn-lime w-full">Acknowledge review</button>
      </ActionForm>
    </section>
  );
}
