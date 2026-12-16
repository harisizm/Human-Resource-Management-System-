"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { saveReview } from "@/app/actions";
import { average } from "@/lib/bias";
import type { Rating, Standard } from "@/lib/types";
import { ActionForm } from "./action-form";
import { Scale } from "./scale";

type Props = { reviewId: number; employee: string; summary: string; ratings: Rating[]; standards: Standard[] };

export function ReviewForm({ reviewId, employee, summary, ratings, standards }: Props) {
  const [scores, setScores] = useState<Record<number, number>>(() =>
    Object.fromEntries(ratings.map((rating) => [rating.standard_id, rating.score])),
  );
  const given = standards.map((standard) => scores[standard.id] ?? 0).filter((score) => score > 0);

  return (
    <ActionForm action={saveReview.bind(null, reviewId)} className="space-y-5">
      {standards.map((standard) => {
        const score = scores[standard.id] ?? 0;
        const needsReason = score === 1 || score === 5;
        return (
          <section key={standard.id} className="card">
            <h2>{standard.name}</h2>
            <p className="mb-4 text-muted">{standard.description}</p>
            <Scale
              label={standard.name}
              name={`score_${standard.id}`}
              anchors={standard.anchors}
              value={score}
              onPick={(value) => setScores({ ...scores, [standard.id]: value })}
            />
            {/* Hidden rather than removed, so a typed reason is never lost. */}
            <label className={`mt-3 ${score > 0 ? "pop block" : "hidden"}`}>
              <span className="label">{needsReason ? `Why a ${score}? (required)` : "Reason (optional)"}</span>
              <textarea
                className="input"
                name={`reason_${standard.id}`}
                rows={needsReason ? 2 : 1}
                defaultValue={ratings.find((rating) => rating.standard_id === standard.id)?.reason}
              />
            </label>
          </section>
        );
      })}

      <label className="card block">
        <span className="mb-3 block font-display text-xl font-bold">Summary for {employee}</span>
        <textarea className="input" name="summary" rows={3} defaultValue={summary} placeholder="What went well, and what comes next?" />
      </label>

      <div className="sticky bottom-20 z-10 flex flex-wrap items-center gap-3 rounded-[1.25rem] bg-brand p-3 pl-5 text-white lg:bottom-4">
        <div className="min-w-36 flex-1">
          <p className="text-sm font-semibold">
            {given.length} of {standards.length} scored
            {given.length > 0 && `, average ${average(given).toFixed(1)}`}
          </p>
          <div aria-hidden="true" className="mt-1.5 h-2 max-w-56 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-lime transition-[width] duration-500 ease-spring"
              style={{ width: `${(given.length / standards.length) * 100}%` }}
            />
          </div>
        </div>
        <button className="min-h-11 rounded-xl px-4 font-bold transition hover:bg-white/15 active:scale-95" name="intent" value="draft">
          Save draft
        </button>
        <button className="btn-lime" name="intent" value="submit">
          <Send size={18} aria-hidden="true" />
          Send to HR
        </button>
      </div>
    </ActionForm>
  );
}
