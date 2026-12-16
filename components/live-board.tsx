"use client";

import { Lock, RotateCcw } from "lucide-react";
import { useState } from "react";
import { adjustScores } from "@/app/actions";
import { average, findFlags } from "@/lib/bias";
import type { Standard } from "@/lib/types";
import { ActionForm } from "./action-form";
import { Avatar } from "./avatar";
import { Flags } from "./flags";
import { Scale } from "./scale";
import { scoreColour, ScoreDots } from "./ui";

type Person = {
  id: number;
  employee: string;
  job_title: string;
  manager_id: number;
  manager: string;
  manager_title: string;
  incident_count: number;
  locked: boolean;
  scores: Record<number, number>;
};

type Props = { people: Person[]; standards: Standard[]; startWith?: number };

// HR changes scores here and sees the result at once. The same rules run in the
// browser as on the server, and nothing is stored until a change is saved.
export function LiveBoard({ people, standards, startWith }: Props) {
  const [selectedId, setSelectedId] = useState(
    () => (people.find(({ id }) => id === startWith) ?? people.find(({ locked }) => !locked) ?? people[0]).id,
  );
  // Only the scores HR has touched, by review and then by standard.
  const [changes, setChanges] = useState<Record<number, Record<number, number>>>({});

  const scoresOf = (person: Person) => ({ ...person.scores, ...changes[person.id] });
  const isChanged = (person: Person) =>
    Object.entries(changes[person.id] ?? {}).some(([standard, score]) => person.scores[Number(standard)] !== score);

  const person = people.find(({ id }) => id === selectedId) ?? people[0];
  const team = people.filter(({ manager_id }) => manager_id === person.manager_id);
  const managers = [...new Map(people.map((member) => [member.manager_id, member])).values()];

  const before = average(team.flatMap(({ scores }) => Object.values(scores)));
  const liveScores = team.flatMap((member) => Object.values(scoresOf(member)));
  const now = average(liveScores);
  const flags = findFlags(
    team.map((member) => ({
      employee: member.employee,
      incident_count: member.incident_count,
      scores: Object.values(scoresOf(member)),
    })),
  );
  const changed = isChanged(person);

  function pick(standardId: number, score: number) {
    setChanges({ ...changes, [person.id]: { ...changes[person.id], [standardId]: score } });
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="Line manager">
        {managers.map(({ manager_id: id, manager, manager_title }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === person.manager_id}
            onClick={() => {
              const members = people.filter(({ manager_id }) => manager_id === id);
              setSelectedId((members.find(({ locked }) => !locked) ?? members[0]).id);
            }}
            className={`relative flex items-center gap-3 rounded-2xl p-3 text-left transition duration-200 active:scale-[0.98] ${
              id === person.manager_id ? "bg-brand text-white" : "bg-white hover:bg-mint"
            }`}
          >
            <Avatar name={manager} />
            <span className="min-w-0">
              <span className={`block text-xs font-bold ${id === person.manager_id ? "text-lime" : "text-leaf"}`}>Line manager</span>
              <span className="block truncate font-bold">{manager}</span>
              <span className={`block truncate text-sm ${id === person.manager_id ? "text-white/80" : "text-muted"}`}>{manager_title}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="card space-y-4 lg:sticky lg:top-8 lg:order-last" aria-label="Live result">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2>Team average</h2>
              <p className="text-sm text-muted" aria-live="polite">
                {now.toFixed(1) === before.toFixed(1) ? "No change yet" : `Was ${before.toFixed(1)}`}
              </p>
            </div>
            <span key={now.toFixed(1)} className="pop font-display text-6xl leading-none font-bold tabular-nums">
              {now.toFixed(1)}
            </span>
          </div>
          <ScoreDots key={person.manager_id} scores={liveScores} />
          <Flags flags={flags} />
        </section>

        <div className="min-w-0 space-y-5">
          {/* On a phone the chart scrolls away, so the result follows along here. */}
          <p aria-hidden="true" className="sticky top-2 z-10 flex items-center justify-between rounded-2xl bg-brand px-5 py-3 font-semibold text-white lg:hidden">
            <span>
              Team average <span className="font-display text-xl font-bold text-lime">{now.toFixed(1)}</span>
            </span>
            {flags.length === 0 ? "Looks balanced" : `${flags.length} ${flags.length === 1 ? "flag" : "flags"}`}
          </p>
          <h2 className="text-lg">Reports to {person.manager}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="group" aria-label="Person">
            {team.map((member) => {
              const value = average(Object.values(scoresOf(member)));
              return (
                <button
                  key={member.id}
                  type="button"
                  aria-pressed={member.id === person.id}
                  onClick={() => setSelectedId(member.id)}
                  className={`flex items-center gap-3 rounded-2xl border-2 bg-white p-3 text-left transition duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
                    member.id === person.id ? "border-leaf" : "border-transparent"
                  }`}
                >
                  <Avatar name={member.employee} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{member.employee}</span>
                    <span className="flex flex-wrap items-center gap-1.5 font-display text-lg font-bold tabular-nums">
                      <span aria-hidden="true" className="size-3 rounded-full transition-colors" style={{ background: scoreColour(value) }} />
                      {value.toFixed(1)}
                      {isChanged(member) && <span className="rounded-full bg-lime px-2 font-sans text-xs">Changed</span>}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <ActionForm key={person.id} action={adjustScores.bind(null, person.id)} className="card space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2>{person.employee}</h2>
                <p className="text-sm text-muted">{person.job_title}</p>
              </div>
              {person.locked && (
                <span className="flex items-center gap-1.5 rounded-full bg-line px-3 py-1.5 text-sm font-semibold">
                  <Lock size={16} aria-hidden="true" />
                  Final
                </span>
              )}
              {changed && (
                <button
                  type="button"
                  className="btn-soft px-4"
                  onClick={() => setChanges({ ...changes, [person.id]: {} })}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  Undo
                </button>
              )}
            </div>
            <fieldset disabled={person.locked} className="space-y-4 disabled:opacity-60">
              {standards
                .filter((standard) => standard.id in person.scores)
                .map((standard) => (
                  <div key={standard.id}>
                    <p className="mb-2 font-semibold">{standard.name}</p>
                    <Scale
                      label={standard.name}
                      name={`score_${standard.id}`}
                      anchors={standard.anchors}
                      value={scoresOf(person)[standard.id]}
                      onPick={(score) => pick(standard.id, score)}
                    />
                  </div>
                ))}
            </fieldset>
            {changed && (
              <div className="pop space-y-3 rounded-2xl bg-paper p-4">
                <label className="block">
                  <span className="label">Why change it? {person.manager} and {person.employee} will read this.</span>
                  <textarea className="input" name="reason" rows={2} />
                </label>
                <button className="btn w-full">Save new scores</button>
              </div>
            )}
          </ActionForm>
        </div>
      </div>
    </>
  );
}
