"use client";

import Link from "next/link";
import { el } from "@/lib/i18n/el";
import { Field } from "@/components/ui";
import { useForgotPasswordMutation } from "@/hooks/mutations/auth";
import { forgotErrorMessage } from "@/lib/auth-error-message";
import { appToast } from "@/lib/toast";

export function ForgotForm() {
  const forgot = useForgotPasswordMutation();

  return (
    <form
      className="card w-full max-w-sm p-6 flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (forgot.isPending) return;
        const fd = new FormData(e.currentTarget);
        const res = await forgot.mutateAsync({ email: String(fd.get("email") ?? "").trim() });
        if (res.ok) appToast.success(res.message ?? el.forgot.done);
        else {
          appToast.error(forgotErrorMessage(res.error));
          if (process.env.NODE_ENV === "development") appToast.error(res.error);
        }
      }}
    >
      <h1 className="text-xl font-bold text-brand-800">{el.forgot.title}</h1>
      <p className="text-sm text-[var(--muted)]">{el.forgot.intro}</p>
      <Field label={el.forgot.email}>
        <input name="email" type="email" className="input" autoComplete="email" autoCapitalize="none" required placeholder="name@example.com" />
      </Field>
      <button className="btn-primary w-full" disabled={forgot.isPending}>
        {forgot.isPending ? el.app.loading : el.forgot.submit}
      </button>
      <Link href="/login" className="text-sm text-brand-700 text-center hover:underline">
        {el.forgot.backToLogin}
      </Link>
    </form>
  );
}