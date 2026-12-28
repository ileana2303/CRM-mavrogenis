"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { Icon } from "./icons";
import { el } from "@/lib/i18n/el";
import { fmtDateTime, fmtEur, fmtNum, doctorFullName } from "@/lib/format";
import {
  clearAllOfferDrafts,
  listAllOfferDrafts,
  offerDraftLinePreview,
  OFFER_DRAFTS_CHANGED_EVENT,
  patchOfferDraftDoctorName,
  type SavedOfferDraft,
} from "@/lib/offer-clipboard";
import { doctorQueryOptions } from "@/hooks/queries/customers";
import { ConfirmDialog } from "./confirm-dialog";
import { appToast } from "@/lib/toast";

function draftDoctorProjectLine(d: SavedOfferDraft, doctorLabel?: string): string {
  const doctor = doctorLabel?.trim() || d.sourceDoctorName?.trim();
  const project = d.sourceProjectName?.trim();
  if (doctor && project) return `${el.customer.doctorPrefix}: ${doctor} · ${project}`;
  if (doctor) return `${el.customer.doctorPrefix}: ${doctor}`;
  if (project) return `${el.offers.projectName}: ${project}`;
  return "";
}

export function PasteOfferDraftMenu({
  onSelect,
  disabled,
}: {
  onSelect: (draft: SavedOfferDraft) => void;
  disabled?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [drafts, setDrafts] = useState<SavedOfferDraft[]>([]);

  const refresh = useCallback(() => {
    setDrafts(listAllOfferDrafts());
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onChanged = () => refresh();
    window.addEventListener(OFFER_DRAFTS_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(OFFER_DRAFTS_CHANGED_EVENT, onChanged);
  }, [refresh]);

  useEffect(() => {
    if (!open) return;
    refresh();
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
  }, [open, refresh]);

  const doctorIdsToResolve = useMemo(() => {
    const ids = new Set<string>();
    for (const d of drafts) {
      if (!d.sourceDoctorName?.trim()) ids.add(String(d.doctorId));
    }
    return [...ids];
  }, [drafts]);

  const doctorQueries = useQueries({
    queries: doctorIdsToResolve.map((id) => ({
      ...doctorQueryOptions(id),
      enabled: open && doctorIdsToResolve.length > 0,
    })),
  });

  const doctorNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of drafts) {
      const stored = d.sourceDoctorName?.trim();
      if (stored) map.set(String(d.doctorId), stored);
    }
    doctorIdsToResolve.forEach((id, i) => {
      const doc = doctorQueries[i]?.data;
      if (doc) map.set(id, doctorFullName(doc));
    });
    return map;
  }, [drafts, doctorIdsToResolve, doctorQueries]);

  useEffect(() => {
    if (!open) return;
    for (const d of drafts) {
      if (d.sourceDoctorName?.trim()) continue;
      const name = doctorNameById.get(String(d.doctorId));
      if (name) patchOfferDraftDoctorName(d.id, name);
    }
  }, [open, drafts, doctorNameById]);

  const empty = drafts.length === 0;

  const doClear = () => {
    clearAllOfferDrafts();
    setConfirmClear(false);
    setOpen(false);
    refresh();
    appToast.success(el.offers.pasteDraftCleared);
  };

  return (
    <>
      <ConfirmDialog
        open={confirmClear}
        title={el.offers.pasteDraftClearTitle}
        message={el.offers.pasteDraftClearMessage}
        confirmLabel={el.offers.pasteDraftClearConfirm}
        cancelLabel={el.app.cancel}
        danger
        onCancel={() => setConfirmClear(false)}
        onConfirm={doClear}
      />
      <div ref={root} className="relative w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          disabled={disabled}
          aria-haspopup="menu"
          aria-expanded={open}
          className="btn-ghost inline-flex w-full sm:w-auto items-center justify-center gap-2 min-h-11"
        >
          <Icon.clipboard size={16} className="shrink-0" />
          {el.offers.pasteDraft}
          <Icon.chevronDown
            size={16}
            className={`shrink-0 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute inset-x-0 sm:inset-x-auto sm:right-0 top-full z-50 mt-2 flex w-auto max-h-[min(32rem,75vh)] flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-white/95 shadow-[0_18px_40px_-16px_rgba(16,36,70,0.45)] backdrop-blur-xl sm:w-[min(26rem,calc(100vw-2rem))]"
          >
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {empty ? (
                <p className="px-3 py-3 text-sm text-[var(--muted)]" role="presentation">
                  {el.offers.pasteDraftNone}
                </p>
              ) : (
                drafts.map((d) => {
                  const label = d.sourceLabel ?? d.sourceFindoc ?? el.offers.pasteDraftUntitled;
                  const countLabel = el.offers.pasteDraftItemCount.replace("{count}", String(d.lines.length));
                  const totalLabel =
                    d.sourceTotal !== undefined && d.sourceTotal > 0 ? fmtEur(d.sourceTotal, true) : "";
                  const metaParts = [fmtDateTime(d.copiedAt), countLabel, totalLabel].filter(Boolean);
                  const doctorLabel = doctorNameById.get(String(d.doctorId));
                  const doctorProject = draftDoctorProjectLine(d, doctorLabel);
                  const preview = offerDraftLinePreview(d);
                  const more = d.lines.length - preview.length;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      role="menuitem"
                      className="mb-1 w-full rounded-xl border border-transparent px-3 py-2.5 text-left last:mb-0 hover:border-brand-100 hover:bg-brand-50 min-h-11"
                      onClick={() => {
                        setOpen(false);
                        onSelect(d);
                      }}
                    >
                      <span className="block truncate font-semibold text-brand-900">{label}</span>
                      {doctorProject ? (
                        <span className="mt-0.5 block truncate text-xs font-medium text-brand-800">
                          {doctorProject}
                        </span>
                      ) : null}
                      <span className="mt-0.5 block text-xs text-[var(--muted)] tabular-nums">{metaParts.join(" · ")}</span>
                      {preview.length > 0 ? (
                        <ul className="mt-1.5 space-y-0.5 border-t border-[var(--line)] pt-1.5 text-xs text-[var(--muted)]">
                          {preview.map((line, li) => (
                            <li key={`${line.mtrl}-${li}`} className="flex gap-2 min-w-0">
                              <span className="shrink-0 font-mono text-[11px]">{line.code}</span>
                              <span className="min-w-0 truncate">{line.name}</span>
                              <span className="ml-auto shrink-0 tabular-nums">×{fmtNum(line.qty)}</span>
                            </li>
                          ))}
                          {more > 0 ? (
                            <li className="text-[11px] text-[var(--muted)]">
                              {el.offers.pasteDraftMoreLines.replace("{count}", String(more))}
                            </li>
                          ) : null}
                        </ul>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
            {!empty && (
              <div className="shrink-0 border-t border-[var(--line)] p-2">
                <button
                  type="button"
                  role="menuitem"
                  className="btn-ghost w-full min-h-11 text-red-700 hover:bg-red-50 hover:text-red-800"
                  onClick={() => setConfirmClear(true)}
                >
                  {el.offers.pasteDraftClear}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}