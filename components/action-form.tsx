"use client";

import { startTransition, useActionState, useRef } from "react";
import type { FormState } from "@/lib/types";
import { useFeedback } from "./feedback";

type Props = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  clearOnSuccess?: boolean;
};

// A form that runs a server action. Errors show under the form. A success shows
// as a message on the page and closes the panel the form is in, if any.
export function ActionForm({ action, children, className, clearOnSuccess }: Props) {
  const ref = useRef<HTMLFormElement>(null);
  const showMessage = useFeedback();
  const [state, run, pending] = useActionState(async (previous: FormState, form: FormData) => {
    const result = await action(previous, form);
    if (result.ok) {
      showMessage(result.ok, result.celebrate);
      if (clearOnSuccess) ref.current?.reset();
      ref.current?.closest("dialog")?.close();
    }
    return result;
  }, {});

  return (
    <form
      ref={ref}
      action={run}
      onSubmit={(event) => {
        // React empties a form after its action runs, even when the action
        // returns an error. Running it by hand keeps what the user typed.
        event.preventDefault();
        const form = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        startTransition(() => run(form));
      }}
    >
      <fieldset disabled={pending} className={`min-w-0 ${className ?? ""}`}>
        {children}
      </fieldset>
      <div role="alert">
        {state.error && !pending && (
          <p className="shake mt-4 rounded-xl bg-bad-soft px-4 py-3 text-sm font-semibold text-bad">{state.error}</p>
        )}
      </div>
    </form>
  );
}
