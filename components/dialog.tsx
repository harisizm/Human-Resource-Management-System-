"use client";

import { X } from "lucide-react";
import { useRef } from "react";

type Props = { label: React.ReactNode; title: string; className?: string; children: React.ReactNode };

// A button that opens a panel. The browser's own <dialog> handles the Escape
// key and keeps the keyboard inside the panel.
export function Dialog({ label, title, className = "btn", children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={ref}
        aria-label={title}
        onClick={(event) => event.target === ref.current && ref.current.close()}
        className="m-auto max-h-[90dvh] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl bg-white text-ink"
      >
        <div className="p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-2xl">{title}</h2>
            <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="grid size-11 place-items-center rounded-xl transition hover:bg-paper active:scale-90">
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
