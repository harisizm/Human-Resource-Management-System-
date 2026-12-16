import { Plus } from "lucide-react";
import { closeCycle, openCycle } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Dialog } from "@/components/dialog";
import { CountUp, formatDate, Page, ProgressBar } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { allCycles } from "@/lib/data";

export default async function CyclesPage() {
  await requireRole("hr");
  const cycles = await allCycles();
  const hasOpen = cycles.some((cycle) => cycle.status === "open");

  return (
    <Page
      title="Cycles"
      intro="Each cycle gives every employee one review."
      action={
        !hasOpen && (
          <Dialog title="Open a cycle" label={<><Plus size={18} aria-hidden="true" />Open a cycle</>}>
            <ActionForm action={openCycle} clearOnSuccess className="grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="label">Name</span>
                <input className="input" name="name" required placeholder="2027 Annual Review" />
              </label>
              <label>
                <span className="label">Starts</span>
                <input className="input" type="date" name="starts_on" required />
              </label>
              <label>
                <span className="label">Ends</span>
                <input className="input" type="date" name="ends_on" required />
              </label>
              <button className="btn sm:col-span-2">Open cycle</button>
            </ActionForm>
          </Dialog>
        )
      }
    >
      {cycles.map((cycle) => {
        const open = cycle.status === "open";
        return (
          <article key={cycle.id} className={open ? "rounded-3xl bg-brand p-6 text-white sm:p-8" : "card"}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl">{cycle.name}</h2>
                <p className={open ? "text-white/80" : "text-muted"}>
                  {formatDate(cycle.starts_on)} to {formatDate(cycle.ends_on)}
                </p>
              </div>
              {open ? (
                <Dialog title={`Close ${cycle.name}?`} className="btn-lime" label="Close cycle">
                  <ActionForm action={closeCycle.bind(null, cycle.id)} className="space-y-5">
                    <p>Drafts that were never sent can no longer be edited. This cannot be undone.</p>
                    <button className="btn w-full">Close this cycle</button>
                  </ActionForm>
                </Dialog>
              ) : (
                <span className="rounded-full bg-paper px-4 py-2 text-sm font-semibold text-muted">Closed</span>
              )}
            </div>
            <div className="mt-6 flex items-center gap-6">
              <div className="flex-1">
                <ProgressBar
                  parts={[
                    { value: cycle.finalised, colour: open ? "bg-lime" : "bg-leaf" },
                    { value: cycle.total - cycle.finalised, colour: open ? "bg-white/20" : "bg-line" },
                  ]}
                />
              </div>
              <p className="font-semibold whitespace-nowrap">
                <span className="font-display text-2xl font-bold"><CountUp value={cycle.finalised} /></span> of {cycle.total} final
              </p>
            </div>
          </article>
        );
      })}
    </Page>
  );
}
