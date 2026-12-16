import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { CountUp, Page, Timeline } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { average } from "@/lib/bias";
import { finalisedReviewsOf, incidentsOf, lineManagerOf } from "@/lib/data";

export default async function MyYearPage() {
  const user = await requireRole("employee");
  const [reviews, incidents, manager] = await Promise.all([
    finalisedReviewsOf(user.id),
    incidentsOf(user.id),
    lineManagerOf(user.id),
  ]);
  const good = incidents.filter((incident) => incident.kind === "positive").length;

  return (
    <Page
      title={`Hello, ${user.name.split(" ")[0]}`}
      intro="This is what your manager has recorded about your work."
      before={<Avatar name={user.name} large />}
      manager={manager && { name: manager.name, jobTitle: manager.job_title }}
    >
      {reviews.map((review) => (
        <Link
          key={review.id}
          href={`/reviews/${review.id}`}
          className="group flex flex-wrap items-center gap-x-8 gap-y-4 rounded-3xl bg-brand p-6 text-white transition-transform duration-300 hover:-translate-y-1 sm:p-8"
        >
          <span className="font-display text-6xl font-bold text-lime tabular-nums">{average(review.scores).toFixed(1)}</span>
          <span className="min-w-48 flex-1">
            <span className="block font-display text-2xl font-bold">{review.cycle}</span>
            <span className="text-white/80">
              {review.acknowledged_at ? "You have responded." : "Your review is ready. Read it and respond."}
            </span>
          </span>
          <span className="btn-lime">
            Open review
            <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      ))}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <section className="card">
          <h2 className="mb-6">Feedback as it happened</h2>
          <Timeline incidents={incidents} empty="Your manager has not logged anything yet." />
        </section>
        <section className="order-first grid grid-cols-2 gap-5 lg:order-none lg:grid-cols-1">
          <p className="rounded-[1.25rem] bg-lime p-5 font-semibold text-brand">
            <span className="block font-display text-5xl font-bold"><CountUp value={good} /></span> effective
          </p>
          <p className="rounded-[1.25rem] bg-bad-soft p-5 font-semibold text-bad">
            <span className="block font-display text-5xl font-bold"><CountUp value={incidents.length - good} /></span> to work on
          </p>
        </section>
      </div>
    </Page>
  );
}
