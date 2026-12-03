"use client";

import Link from "next/link";
import { useActionState } from "react";
import { el } from "@/lib/i18n/el";
import { Field, Notice } from "@/components/ui";
import { PasswordInput } from "@/components/password-input";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({ next, expired, passwordChanged }: { next?: string; expired?: boolean; passwordChanged?: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const message = state.error === "invalid" ? el.login.error : state.error === "no_role" ? el.login.noRole : state.error === "unavailable" ? el.login.unavailable : null;
  return (
    <form action={action} className="card w-full max-w-sm p-6 flex flex-col gap-4">
      <h1 className="text-xl font-bold text-brand-800">{el.login.title}</h1>
      {next && <input type="hidden" name="next" value={next} />}
      {expired && <Notice tone="amber">{el.login.expired}</Notice>}
      {passwordChanged && <Notice tone="green">{el.login.passwordChanged}</Notice>}
      <Field label={el.login.username}>
        <input name="username" className="input" autoComplete="username" autoCapitalize="none" required placeholder="SoftOne username" />
      </Field>
      <Field label={el.login.password}>
        <PasswordInput name="password" autoComplete="current-password" required placeholder="••••••••" />
      </Field>
      {message && (
        <Notice tone="red">
          {message}
          {state.detail && <span className="block text-xs opacity-80 mt-1 break-all">{state.detail}</span>}
        </Notice>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? el.app.loading : el.login.submit}
      </button>
      <Link href="/forgot" className="text-sm text-brand-700 text-center hover:underline">
        {el.forgot.link}
      </Link>
      <p className="text-xs text-[var(--muted)] text-center">{el.login.hintSoftOne}</p>
    </form>
  );
}
