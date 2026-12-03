"use client";

import { useActionState } from "react";
import { el } from "@/lib/i18n/el";
import { changePasswordAction, type ChangePasswordState } from "@/app/(auth)/login/change-password-action";
import { Modal } from "./modal";
import { Field, Notice } from "./ui";

/** «Αλλαγή κωδικού» from the user menu. The form mounts only while open, so every opening starts empty. */
export function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={el.password.title} width="26rem">
      <ChangePasswordForm onClose={onClose} />
    </Modal>
  );
}

function ChangePasswordForm({ onClose }: { onClose: () => void }) {
  const [state, action, pending] = useActionState<ChangePasswordState, FormData>(changePasswordAction, {});

  if (state.done) {
    return (
      <div className="flex flex-col gap-4 px-5 pb-5 pt-2">
        <Notice tone="green">{el.password.done}</Notice>
        <button type="button" className="btn-primary w-full" onClick={onClose}>
          {el.password.close}
        </button>
      </div>
    );
  }

  const message = state.error ? el.password[state.error] : null;
  return (
    <form action={action} className="flex flex-col gap-4 px-5 pb-5 pt-2">
      <Field label={el.password.current}>
        <input name="current" type="password" className="input" autoComplete="current-password" required />
      </Field>
      <Field label={el.password.next}>
        <input name="next" type="password" className="input" autoComplete="new-password" required />
      </Field>
      <Field label={el.password.confirm}>
        <input name="confirm" type="password" className="input" autoComplete="new-password" required />
      </Field>
      {message && (
        <Notice tone="red">
          {message}
          {state.detail && <span className="block text-xs opacity-80 mt-1 break-all">{state.detail}</span>}
        </Notice>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? el.app.loading : el.password.submit}
      </button>
    </form>
  );
}
