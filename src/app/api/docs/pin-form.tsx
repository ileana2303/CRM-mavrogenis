"use client";

import { useActionState } from "react";
import { Notice } from "@/components/ui";
import { unlockDocsAction, type PinState } from "./actions";

export function PinForm() {
  const [state, action, pending] = useActionState<PinState, FormData>(unlockDocsAction, {});
  return (
    <form action={action} className="card w-full max-w-sm p-6 flex flex-col gap-4">
      <h1 className="text-xl font-bold text-brand-800">API docs</h1>
      <p className="text-sm text-[var(--muted)]">Κλήσεις του CRM backend και του SoftOne. Πληκτρολογήστε τον 4ψήφιο κωδικό.</p>
      {state.error && <Notice tone="red">{state.error}</Notice>}
      <input
        name="pin"
        type="password"
        inputMode="numeric"
        pattern="\d{4}"
        maxLength={4}
        minLength={4}
        required
        autoFocus
        autoComplete="off"
        aria-label="Κωδικός"
        placeholder="••••"
        className="input text-center text-2xl tracking-[0.6em]"
      />
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "…" : "Άνοιγμα"}
      </button>
    </form>
  );
}
