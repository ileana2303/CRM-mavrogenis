"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { el } from "@/lib/i18n/el";
import { useLogoutMutation } from "@/hooks/mutations/auth";
import { ChangePasswordModal } from "./change-password-modal";
import { Icon } from "./icons";
import { clearAllOfferDrafts } from "@/lib/offer-clipboard";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/** Name + avatar in the top bar; opens a small menu with the account info, «Αλλαγή κωδικού» and «Αποσύνδεση». */
export function UserMenu({ name, role, compact = false }: { name: string; role: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const closePassword = useCallback(() => setPasswordOpen(false), []);
  const root = useRef<HTMLDivElement>(null);
  const logout = useLogoutMutation();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center gap-3 rounded-2xl pl-3 pr-1.5 py-1 min-h-11 transition-colors hover:bg-white/70 ${open ? "bg-white/80" : ""}`}
      >
        <span className="text-right leading-tight">
          <span className={`block font-semibold ${compact ? "text-xs" : "text-sm"}`}>{name}</span>
          <span className="block text-xs text-[var(--muted)]">{role}</span>
        </span>
        <span className="avatar" aria-hidden>
          {initials(name)}
        </span>
        <Icon.chevronDown size={16} className={`text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full mt-2 w-64 z-50 rounded-2xl border border-[var(--line)] bg-white/95 backdrop-blur-xl p-2 shadow-[0_18px_40px_-16px_rgba(16,36,70,0.45)]">
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="avatar shrink-0" aria-hidden>
              {initials(name)}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block font-semibold truncate">{name}</span>
              <span className="block text-xs text-[var(--muted)]">{role}</span>
            </span>
          </div>
          <div className="h-px bg-[var(--line)] my-1.5" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setPasswordOpen(true);
            }}
            className="w-full flex items-center gap-3 min-h-11 px-3 rounded-xl text-left font-medium hover:bg-slate-100"
          >
            <Icon.key size={18} />
            {el.password.title}
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={logout.isPending}
            onClick={() => {
              setOpen(false);
              clearAllOfferDrafts();
              logout.mutate({});
            }}
            className="w-full flex items-center gap-3 min-h-11 px-3 rounded-xl text-left font-medium text-danger-500 hover:bg-red-50"
          >
            <Icon.logout size={18} />
            {el.app.logout}
          </button>
        </div>
      )}

      <ChangePasswordModal open={passwordOpen} onClose={closePassword} />
    </div>
  );
}