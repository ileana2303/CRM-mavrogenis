"use client";

import Link from "next/link";
import { el } from "@/lib/i18n/el";
import { Field } from "@/components/ui";
import { PasswordInput } from "@/components/password-input";
import { useLoginMutation } from "@/hooks/mutations/auth";
import { loginErrorMessage } from "@/lib/auth-error-message";
import { appToast } from "@/lib/toast";

export function LoginForm({ next }: { next?: string }) {
  const login = useLoginMutation();

  return (
    <form
      className="card w-full max-w-sm p-6 flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (login.isPending) return;
        const fd = new FormData(e.currentTarget);
        const res = await login.mutateAsync({
          username: String(fd.get("username") ?? ""),
          password: String(fd.get("password") ?? ""),
          next: String(fd.get("next") ?? "") || undefined,
        });
        if (!res.ok) {
          const msg = loginErrorMessage(res.error);
          appToast.error(process.env.NODE_ENV === "development" && res.error !== msg ? `${msg} (${res.error})` : msg);
        }
      }}
    >
      <h1 className="text-xl font-bold text-brand-800">{el.login.title}</h1>
      {next && <input type="hidden" name="next" value={next} />}
      <Field label={el.login.username}>
        <input name="username" className="input" autoComplete="username" autoCapitalize="none" required placeholder="SoftOne username" />
      </Field>
      <Field label={el.login.password}>
        <PasswordInput name="password" autoComplete="current-password" required placeholder="••••••••" />
      </Field>
      <button className="btn-primary w-full" disabled={login.isPending}>
        {login.isPending ? el.app.loading : el.login.submit}
      </button>
      <Link href="/forgot" className="text-sm text-brand-700 text-center hover:underline">
        {el.forgot.link}
      </Link>
      <p className="text-xs text-[var(--muted)] text-center">{el.login.hintSoftOne}</p>
    </form>
  );
}