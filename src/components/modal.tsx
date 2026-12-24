"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";
import { useDialogEscape } from "@/hooks/use-dialog-escape";

/**
 * Modal (`dialog.show()`, not `showModal()`): toasts stay on top; light blur overlay.
 * Portal to `<body>` so label bubbling does not reopen pickers after close.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  width = "32rem",
  maxHeight = "80dvh",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
  maxHeight?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useDialogEscape(open, onClose);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.show();
    if (!open && d.open) d.close();
  }, [open, mounted]);

  if (!mounted) return null;
  return createPortal(
    <dialog
      ref={ref}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className="filter-dialog app-dialog"
    >
      {open && (
        <div
          className="flex flex-col rounded-3xl border border-white/80 bg-white shadow-[0_30px_60px_-20px_rgba(16,36,70,0.45)]"
          style={{ width: `min(94vw, ${width})`, maxHeight }}
        >
          <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
            <h2 className="text-lg font-bold text-brand-800 truncate">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Κλείσιμο"
              className="grid size-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
            >
              <Icon.x size={20} />
            </button>
          </div>
          {children}
          {footer && <div className="border-t border-[var(--line)] px-5 py-2 text-xs text-[var(--muted)]">{footer}</div>}
        </div>
      )}
    </dialog>,
    document.body,
  );
}