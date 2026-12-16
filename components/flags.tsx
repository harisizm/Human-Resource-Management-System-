"use client";

import { ChevronDown, TriangleAlert } from "lucide-react";
import { useState } from "react";
import type { Flag } from "@/lib/bias";

// Each rater error is a chip. Press one to read what was found.
export function Flags({ flags }: { flags: Flag[] }) {
  const [open, setOpen] = useState<string | null>(null);
  if (flags.length === 0) {
    return <span className="inline-block rounded-full bg-mint px-3.5 py-2 text-sm font-semibold text-brand">Looks balanced</span>;
  }
  const detail = flags.find((flag) => flag.title === open)?.detail;
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {flags.map((flag) => (
          <button
            key={flag.title}
            type="button"
            aria-expanded={open === flag.title}
            onClick={() => setOpen(open === flag.title ? null : flag.title)}
            className={`flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition duration-200 active:scale-95 ${
              open === flag.title ? "bg-warn text-white" : "bg-warn-soft text-warn hover:bg-score-2/40"
            }`}
          >
            <TriangleAlert size={16} aria-hidden="true" />
            {flag.title}
            <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${open === flag.title ? "rotate-180" : ""}`} />
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {detail && <p key={open} className="pop mt-3 origin-top text-sm">{detail}</p>}
      </div>
    </div>
  );
}
