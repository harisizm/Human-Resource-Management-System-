"use client";

import { useState } from "react";

type Props = { label: string; anchors: string[]; value: number; onPick: (score: number) => void; name?: string };

// The 1 to 5 scale. Pointing at a score shows what it means before it is
// picked. With a `name` it works as a form field.
export function Scale({ label, anchors, value, onPick, name }: Props) {
  const [preview, setPreview] = useState(0);
  const shown = preview || value;

  return (
    <div>
      <div role="radiogroup" aria-label={label} className="relative grid grid-cols-5 gap-2" onMouseLeave={() => setPreview(0)}>
        {[1, 2, 3, 4, 5].map((score) => (
          <label
            key={score}
            onMouseEnter={() => setPreview(score)}
            className={`grid h-14 cursor-pointer place-items-center rounded-2xl font-display text-xl font-bold transition duration-300 ease-spring has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-leaf active:scale-90 ${
              score === value ? "-translate-y-1 scale-105" : "hover:-translate-y-1"
            } ${score <= value ? (value === 5 ? "text-white" : "text-ink") : "bg-paper text-muted hover:bg-line"}`}
            style={score <= value ? { background: `var(--color-score-${value})`, transitionDelay: `${score * 25}ms` } : undefined}
          >
            <input
              type="radio"
              className="sr-only"
              name={name ?? label}
              value={score}
              checked={score === value}
              aria-label={`${score}: ${anchors[score - 1]}`}
              onChange={() => onPick(score)}
            />
            <span aria-hidden="true">{score}</span>
          </label>
        ))}
      </div>
      <p className="mt-3 min-h-12 sm:min-h-6" aria-hidden="true">
        {shown ? <span key={shown} className="pop inline-block font-medium">{anchors[shown - 1]}</span> : <span className="text-muted">Point at a number to see what it means.</span>}
      </p>
    </div>
  );
}
