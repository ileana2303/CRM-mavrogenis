"use client";

import { createContext, useContext, type ButtonHTMLAttributes, type FormEvent, type ReactNode } from "react";
import type { UseMutationResult } from "@tanstack/react-query";
import type { ApiResponse } from "@/lib/api/http";
import { appToast } from "@/lib/toast";
import { el } from "@/lib/i18n/el";

const PendingCtx = createContext(false);

export function useMutationFormPending() {
  return useContext(PendingCtx);
}

/** Primary submit control for {@link MutationForm} — disabled while the API call runs. */
export function MutationSubmit({
  children,
  pendingLabel,
  className,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { pendingLabel?: string }) {
  const pending = useMutationFormPending();
  const busy = pending || !!disabled;
  return (
    <button type="submit" className={className} disabled={busy} aria-busy={pending || undefined} {...rest}>
      {pending ? (pendingLabel ?? el.app.loading) : children}
    </button>
  );
}

/** Form that submits JSON via a React Query mutation (replaces ActionForm + server actions). */
export function MutationForm<TBody>({
  mutation,
  buildBody,
  children,
  className,
  onDone,
}: {
  mutation: Pick<UseMutationResult<ApiResponse<unknown>, Error, TBody>, "mutateAsync" | "isPending">;
  buildBody: (fd: FormData, submitter: HTMLButtonElement | null) => TBody;
  children: ReactNode;
  className?: string;
  onDone?: () => void;
}) {
  const pending = mutation.isPending;

  return (
    <PendingCtx.Provider value={pending}>
      <form
        className={className}
        aria-busy={pending || undefined}
        onSubmit={async (e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          if (pending) return;
          const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          const fd = new FormData(e.currentTarget, submitter);
          try {
            const res = await mutation.mutateAsync(buildBody(fd, submitter));
            if (!res.ok) return;
            onDone?.();
          } catch (err) {
            appToast.error(err instanceof Error ? err.message : String(err));
          }
        }}
      >
        {children}
      </form>
    </PendingCtx.Provider>
  );
}