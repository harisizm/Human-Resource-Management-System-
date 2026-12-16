"use client";

import { useState } from "react";
import type { Standard } from "@/lib/types";
import { Scale } from "./scale";

export function StandardCard({ standard, children }: { standard: Standard; children?: React.ReactNode }) {
  const [score, setScore] = useState(3);
  return (
    <article className={`card flex flex-col gap-5 ${standard.active ? "" : "opacity-70"}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2>{standard.name}</h2>
          <p className="text-muted">{standard.active ? standard.description : "Not in use"}</p>
        </div>
        {children}
      </div>
      <Scale label={standard.name} anchors={standard.anchors} value={score} onPick={setScore} />
    </article>
  );
}
