"use client";

import Link from "next/link";
import { useActionState } from "react";
import { el } from "@/lib/i18n/el";
import { Field, Notice } from "@/components/ui";
import { forgotPasswordAction, type ForgotState } from "./actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState<ForgotState, FormData>(forgotPasswordAction, {});

  if (state.done) {
    return (
      <div className="card w-full max-w-sm p-6 flex flex-col gap-4">
        <h1 className="text-xl font-bold text-brand-800">{el.forgot.title}</h1>
        <Notice tone="green">{el.forgot.done}</Notice>
        <Link href="/login" className="btn-primary w-full text-center">
          {el.forgot.backToLogin}
        </Link>
      </div>
    );
  }

  const message = state.error === "required" ? el.forgot.required : state.error === "unavailable" ? el.forgot.unavailable : null;
  return (
    <form action={action} className="card w-full max-w-sm p-6 flex flex-col gap-4">
      <h1 className="text-xl font-bold text-brand-800">{el.forgot.title}</h1>
      <p className="text-sm text-[var(--muted)]">{el.forgot.intro}</p>
      <Field label={el.forgot.email}>
        <input name="email" type="email" className="input" autoComplete="email" autoCapitalize="none" required placeholder="name@example.com" />
      </Field>
      {message && (
        <Notice tone="red">
          {message}
          {state.detail && <span className="block text-xs opacity-80 mt-1 break-all">{state.detail}</span>}
        </Notice>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? el.app.loading : el.forgot.submit}
      </button>
      <Link href="/login" className="text-sm text-brand-700 text-center hover:underline">
        {el.forgot.backToLogin}
      </Link>
    </form>
  );
}
