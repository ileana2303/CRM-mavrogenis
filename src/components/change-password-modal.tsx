"use client";

import { el } from "@/lib/i18n/el";
import { useChangePasswordMutation } from "@/hooks/mutations/auth";
import { Modal } from "./modal";
import { Field } from "./ui";
import { PasswordInput } from "./password-input";
import { passwordFieldErrorMessage } from "@/lib/auth-error-message";
import { appToast } from "@/lib/toast";

/** «Αλλαγή κωδικού» from the user menu. The form mounts only while open, so every opening starts empty. */
export function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={el.password.title} width="26rem">
      {open ? <ChangePasswordForm onClose={onClose} /> : null}
    </Modal>
  );
}

function ChangePasswordForm({ onClose }: { onClose: () => void }) {
  const change = useChangePasswordMutation();

  return (
    <form
      className="flex flex-col gap-4 px-5 pb-5 pt-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (change.isPending) return;
        const fd = new FormData(e.currentTarget);
        const next = String(fd.get("next") ?? "");
        const confirm = String(fd.get("confirm") ?? "");
        if (next !== confirm) {
          appToast.error(el.password.mismatch);
          return;
        }
        const res = await change.mutateAsync({ current: String(fd.get("current") ?? ""), next });
        if (res.ok) {
          onClose();
        } else {
          appToast.error(passwordFieldErrorMessage(res.error, el.password));
          if (process.env.NODE_ENV === "development") appToast.error(res.error);
        }
      }}
    >
      <Field label={el.password.current}>
        <PasswordInput name="current" autoComplete="current-password" required />
      </Field>
      <Field label={el.password.next}>
        <PasswordInput name="next" autoComplete="new-password" required />
      </Field>
      <Field label={el.password.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" required />
      </Field>
      <button className="btn-primary w-full" disabled={change.isPending}>
        {change.isPending ? el.app.loading : el.password.submit}
      </button>
    </form>
  );
}