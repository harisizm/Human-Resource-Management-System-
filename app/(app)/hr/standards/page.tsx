import { Lock, Pencil, Plus } from "lucide-react";
import { saveStandard } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Dialog } from "@/components/dialog";
import { StandardCard } from "@/components/standard-card";
import { Page } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { allStandards, currentCycle } from "@/lib/data";
import type { Standard } from "@/lib/types";

export default async function StandardsPage() {
  await requireRole("hr");
  const [standards, cycle] = await Promise.all([allStandards(), currentCycle()]);
  const locked = cycle?.status === "open";

  return (
    <Page
      title="Standards"
      intro="What each score means, the same for every manager."
      action={
        locked ? (
          <span className="flex items-center gap-2 rounded-full bg-warn-soft px-4 py-2.5 text-sm font-semibold text-warn">
            <Lock size={16} aria-hidden="true" />
            Locked while a cycle is open
          </span>
        ) : (
          <Dialog title="Add a standard" label={<><Plus size={18} aria-hidden="true" />Add a standard</>}>
            <StandardForm />
          </Dialog>
        )
      }
    >
      <section className="grid gap-5 xl:grid-cols-2">
        {standards.map((standard) => (
          <StandardCard key={standard.id} standard={standard}>
            {!locked && (
              <Dialog title={`Edit ${standard.name}`} className="btn-soft" label={<><Pencil size={16} aria-hidden="true" />Edit</>}>
                <StandardForm standard={standard} />
              </Dialog>
            )}
          </StandardCard>
        ))}
      </section>
    </Page>
  );
}

function StandardForm({ standard }: { standard?: Standard }) {
  return (
    <ActionForm action={saveStandard.bind(null, standard?.id ?? null)} clearOnSuccess={!standard} className="space-y-4">
      <label className="block">
        <span className="label">Name</span>
        <input className="input" name="name" required defaultValue={standard?.name} />
      </label>
      <label className="block">
        <span className="label">Description</span>
        <input className="input" name="description" required defaultValue={standard?.description} />
      </label>
      {[1, 2, 3, 4, 5].map((score) => (
        <label key={score} className="flex items-center gap-3">
          <span
            className={`grid size-11 shrink-0 place-items-center rounded-xl font-display text-lg font-bold ${score === 5 ? "text-white" : ""}`}
            style={{ background: `var(--color-score-${score})` }}
          >
            {score}
          </span>
          <input
            className="input"
            name={`anchor_${score}`}
            aria-label={`What a ${score} looks like`}
            placeholder={`What a ${score} looks like`}
            required
            defaultValue={standard?.anchors[score - 1]}
          />
        </label>
      ))}
      {standard && (
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input type="checkbox" name="active" defaultChecked={standard.active} className="size-5 accent-leaf" />
          Use in reviews
        </label>
      )}
      <button className="btn w-full">Save standard</button>
    </ActionForm>
  );
}
