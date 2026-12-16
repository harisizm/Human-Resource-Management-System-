import { ThumbsDown, ThumbsUp } from "lucide-react";
import { notFound } from "next/navigation";
import { logIncident } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { Page, Timeline } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { allStandards, incidentsOf, teamMember } from "@/lib/data";

const KINDS = [
  { value: "positive", label: "Effective", Icon: ThumbsUp, colours: "has-checked:border-lime has-checked:bg-lime" },
  {
    value: "negative",
    label: "Needs work",
    Icon: ThumbsDown,
    colours: "has-checked:border-bad-soft has-checked:bg-bad-soft has-checked:text-bad",
  },
];

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("manager");
  const person = await teamMember(Number((await params).id) || 0, user.id);
  if (!person) notFound();
  const [incidents, standards] = await Promise.all([incidentsOf(person.id), allStandards()]);

  return (
    <Page
      title={person.name}
      intro={person.job_title}
      before={<Avatar name={person.name} large />}
      manager={{ name: user.name, jobTitle: user.job_title }}
    >
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section className="card order-last lg:order-none">
          <h2 className="mb-6">The year so far</h2>
          <Timeline incidents={incidents} empty="Nothing logged yet. Add the first entry when you see something worth recording." />
        </section>
        <section className="card lg:sticky lg:top-8">
          <h2 className="mb-5">Log an incident</h2>
          <ActionForm action={logIncident.bind(null, person.id)} clearOnSuccess className="space-y-4">
            <div role="radiogroup" aria-label="Kind of incident" className="grid grid-cols-2 gap-2">
              {KINDS.map(({ value, label, Icon, colours }) => (
                <label
                  key={value}
                  className={`relative flex h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-line font-bold transition duration-200 hover:-translate-y-0.5 has-focus-visible:outline-3 has-focus-visible:outline-leaf active:scale-95 ${colours}`}
                >
                  <input type="radio" name="kind" value={value} required className="sr-only" />
                  <Icon size={22} aria-hidden="true" />
                  {label}
                </label>
              ))}
            </div>
            <label className="block">
              <span className="label">What happened, and what was the result?</span>
              <textarea className="input" name="description" rows={3} required minLength={15} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="min-w-0">
                <span className="label">Date</span>
                <input className="input" type="date" name="happened_on" required />
              </label>
              <label className="min-w-0">
                <span className="label">Standard</span>
                <select className="input" name="standard_id" defaultValue="">
                  <option value="">General</option>
                  {standards.filter((standard) => standard.active).map((standard) => (
                    <option key={standard.id} value={standard.id}>{standard.name}</option>
                  ))}
                </select>
              </label>
            </div>
            <button className="btn w-full">Save incident</button>
            <p className="text-center text-sm text-muted">{person.name} sees this as soon as you save it.</p>
          </ActionForm>
        </section>
      </div>
    </Page>
  );
}
