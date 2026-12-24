"use client";

import Link from "next/link";
import { el } from "@/lib/i18n/el";
import { Field } from "@/components/ui";
import { PasswordInput } from "@/components/password-input";
import { useResetPasswordMutation } from "@/hooks/mutations/auth";
import { passwordFieldErrorMessage } from "@/lib/auth-error-message";
import { appToast } from "@/lib/toast";

/** Set-a-new-password form reached from the email link. `cid` is the link's token, forwarded untouched. */
export function ResetForm({ cid }: { cid: string }) {
  const reset = useResetPasswordMutation();

  return (
    <form
      className="card w-full max-w-sm p-6 flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (reset.isPending) return;
        const fd = new FormData(e.currentTarget);
        const next = String(fd.get("next") ?? "");
        const confirm = String(fd.get("confirm") ?? "");
        if (next !== confirm) {
          appToast.error(el.password.mismatch);
          return;
        }
        const res = await reset.mutateAsync({ clientID: cid, password: next });
        if (!res.ok) {
          appToast.error(passwordFieldErrorMessage(res.error, el.reset));
          if (process.env.NODE_ENV === "development") appToast.error(res.error);
        }
      }}
    >
      <h1 className="text-xl font-bold text-brand-800">{el.reset.title}</h1>
      <p className="text-sm text-[var(--muted)]">{el.reset.intro}</p>
      <Field label={el.reset.next}>
        <PasswordInput name="next" autoComplete="new-password" required />
      </Field>
      <Field label={el.reset.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" required />
      </Field>
      <button className="btn-primary w-full" disabled={reset.isPending}>
        {reset.isPending ? el.app.loading : el.reset.submit}
      </button>
      <Link href="/forgot" className="text-sm text-brand-700 text-center hover:underline">
        {el.reset.requestNew}
      </Link>
    </form>
  );
}