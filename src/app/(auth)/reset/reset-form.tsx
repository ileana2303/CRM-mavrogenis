"use client";

import Link from "next/link";
import { useActionState } from "react";
import { el } from "@/lib/i18n/el";
import { Field, Notice } from "@/components/ui";
import { PasswordInput } from "@/components/password-input";
import { resetPasswordAction, type ResetState } from "./actions";

/** Set-a-new-password form reached from the email link. `cid` is the link's token, forwarded untouched. */
export function ResetForm({ cid }: { cid: string }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPasswordAction, {});

  const message = state.error ? el.reset[state.error] : null;
  return (
    <form action={action} className="card w-full max-w-sm p-6 flex flex-col gap-4">
      <input type="hidden" name="cid" value={cid} />
      <h1 className="text-xl font-bold text-brand-800">{el.reset.title}</h1>
      <p className="text-sm text-[var(--muted)]">{el.reset.intro}</p>
      <Field label={el.reset.next}>
        <PasswordInput name="next" autoComplete="new-password" required />
      </Field>
      <Field label={el.reset.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" required />
      </Field>
      {message && (
        <Notice tone="red">
          {message}
          {state.detail && <span className="block text-xs opacity-80 mt-1 break-all">{state.detail}</span>}
        </Notice>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? el.app.loading : el.reset.submit}
      </button>
      <Link href="/forgot" className="text-sm text-brand-700 text-center hover:underline">
        {el.reset.requestNew}
      </Link>
    </form>
  );
}
