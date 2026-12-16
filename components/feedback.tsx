"use client";

import { Check } from "lucide-react";
import { createContext, useCallback, useContext, useState } from "react";

type Message = { id: number; text: string; celebrate?: boolean };

const FeedbackContext = createContext<(text: string, celebrate?: boolean) => void>(() => {});
export const useFeedback = () => useContext(FeedbackContext);

// Shows "saved" messages. It sits above every page, so a message survives when
// the form that caused it disappears.
export function Feedback({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState<Message | null>(null);

  const show = useCallback((text: string, celebrate?: boolean) => {
    const id = Date.now();
    setMessage({ id, text, celebrate });
    setTimeout(() => setMessage((current) => (current?.id === id ? null : current)), 4000);
  }, []);

  return (
    <FeedbackContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-40 flex justify-center lg:bottom-8">
        {message && (
          <p key={message.id} className="pop flex items-center gap-3 rounded-2xl bg-ink py-3 pr-5 pl-3 font-semibold text-white">
            <span className="grid size-7 place-items-center rounded-full bg-lime text-brand">
              <Check size={18} strokeWidth={3} aria-hidden="true" />
            </span>
            {message.text}
          </p>
        )}
      </div>
      {message?.celebrate && <Confetti key={message.id} />}
    </FeedbackContext>
  );
}

// Dots in the five score colours. Their places are worked out from the index,
// so it looks scattered without random values.
function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden motion-reduce:hidden">
      {Array.from({ length: 60 }, (_, i) => (
        <span
          key={i}
          className="confetti absolute -top-6 rounded-full"
          style={{
            left: `${(i * 37) % 100}%`,
            width: 10 + (i % 4) * 4,
            height: 10 + (i % 4) * 4,
            background: `var(--color-score-${(i % 5) + 1})`,
            animationDelay: `${(i * 53) % 600}ms`,
            "--drift": `${((i * 29) % 120) - 60}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
