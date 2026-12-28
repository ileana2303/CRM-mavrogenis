"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useDoctorQuery } from "@/hooks/queries/customers";
import { projectQueryOptions } from "@/hooks/queries/projects";
import { doctorFullName } from "@/lib/format";
import { pickCol } from "@/lib/s1-pick";
import { MutationForm, MutationSubmit } from "./mutation-form";
import { useProjectOfferMutation } from "@/hooks/mutations/projects";
import { useUpdateOfferMutation } from "@/hooks/mutations/offers";
import { offerBodyFromFormData } from "@/lib/api/form-data";
import { OfferLinesEditor, type OfferLinesStatus } from "./offer-lines-editor";
import { ConfirmDialog } from "./confirm-dialog";
import { Icon } from "./icons";
import { fmtEur } from "@/lib/format";
import { el } from "@/lib/i18n/el";
import type {
  OfferClipboardLine,
  SavedOfferDraft,
} from "@/lib/offer-clipboard";
import { appToast } from "@/lib/toast";
import { PasteOfferDraftMenu } from "./paste-offer-draft-menu";

/** leaveTo value for «go back» (the confirm dialog only needs to know that the user is leaving) */
const BACK = "back";

/**
 * «Νέα προσφορά»: header (Άκυρο / Αποθήκευση top right), line cards, comments, and a bottom bar with SoftOne's totals
 * (always in sight, whatever the number of lines). «Αποθήκευση» waits for SoftOne: disabled while a calculate is
 * pending, so what is saved is what the screen shows. Leaving with something entered asks first – «Άκυρο», «Πίσω»,
 * any in-app link (sidebar…), and the browser's own reload / close / back (beforeunload).
 */
export function NewOfferForm({
  doctorId,
  projectId,
  backHref,
  fromTask,
  offerId,
  initialComments,
  initialLines,
}: {
  doctorId: string;
  projectId: string;
  backHref: string;
  /** «Προσφορά» as next action: the item (Εκκρεμότητα / call / …) closed once this offer is saved */
  fromTask?: { id: string; kind: string };
  /** setData SALDOC key – edit mode */
  offerId?: string;
  initialComments?: string;
  initialLines?: OfferClipboardLine[];
}) {
  const isEdit = !!offerId;
  const router = useRouter();
  const { data: doctor } = useDoctorQuery(doctorId);
  const { data: project } = useQuery({
    ...projectQueryOptions(projectId, true),
    enabled: !!projectId,
  });
  const createMutation = useProjectOfferMutation(doctorId, projectId);
  const updateMutation = useUpdateOfferMutation(
    doctorId,
    offerId ?? "",
    projectId,
  );
  const offerMutation = isEdit ? updateMutation : createMutation;
  const [status, setStatus] = useState<OfferLinesStatus>({
    busy: false,
    dirty: false,
    count: 0,
    calc: null,
    calcError: null,
  });
  const [comments, setComments] = useState(initialComments ?? "");
  const [pasteGen, setPasteGen] = useState(0);
  const [pastedLines, setPastedLines] = useState<OfferClipboardLine[] | undefined>();
  const [headerTemplateFindoc, setHeaderTemplateFindoc] = useState<
    string | undefined
  >();
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const saving = useRef(false);
  const dirty = status.dirty || comments.trim() !== "";
  const { busy, calc, calcError, count } = status;
  const discount = calc
    ? calc.lines.reduce((s, l) => s + l.discountValue, 0)
    : 0;

  const onStatus = useCallback((s: OfferLinesStatus) => setStatus(s), []);
  // «Πίσω» / «Άκυρο» = the browser's back (the page the form was opened from: pending list, project, offers …);
  // only a form opened directly (new tab, no history) falls back to backHref
  const goBack = () =>
    window.history.length > 1 ? router.back() : router.push(backHref);
  const leave = () => (dirty ? setLeaveTo(BACK) : goBack());

  const applyPaste = (clip: SavedOfferDraft) => {
    const add = clip.comments.trim();
    if (add) {
      setComments((c) => {
        const cur = c.trim();
        return cur ? `${cur}\n\n${add}` : add;
      });
    }
    setPastedLines(clip.lines);
    setHeaderTemplateFindoc(clip.sourceFindoc);
    setPasteGen((g) => g + 1);
    appToast.success(el.offers.pasteDraftDone);
  };

  // browser reload / close / history back
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saving.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // any in-app link (sidebar, header…) goes through the same question
  useEffect(() => {
    if (!dirty) return;
    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      const a = (e.target as Element | null)?.closest?.(
        "a[href]",
      ) as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      setLeaveTo(url.pathname + url.search + url.hash);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [dirty]);

  if (!doctor) return null;
  const doctorName = doctorFullName(doctor);
  const prjcHeader = (
    project as { data?: Record<string, Record<string, unknown>[]> } | undefined
  )?.data?.PRJC?.[0];
  const projectTitle = prjcHeader
    ? (pickCol(prjcHeader, "name", "NAME") ?? "")
    : (project as { title?: string } | undefined)?.title;
  const projectCode = prjcHeader
    ? (pickCol(prjcHeader, "code", "CODE") ?? "")
    : (project as { code?: string } | undefined)?.code;

  return (
    <>
      <MutationForm
        mutation={{
          ...offerMutation,
          mutateAsync: async (body) => {
            saving.current = true;
            try {
              return await offerMutation.mutateAsync(body);
            } finally {
              saving.current = false;
            }
          },
        }}
        buildBody={offerBodyFromFormData}
        className="flex flex-col gap-4 pb-4"
      >
        <input type="hidden" name="doctorId" value={doctorId} />
        <input type="hidden" name="projectId" value={projectId} />
        {fromTask && (
          <input type="hidden" name="fromTask" value={fromTask.id} />
        )}
        {fromTask && (
          <input type="hidden" name="fromKind" value={fromTask.kind} />
        )}

        {/* header: stacked actions on phone so Αποθήκευση is never clipped */}
        <header className="flex flex-col gap-2">
          <button
            type="button"
            onClick={leave}
            className="btn-ghost -ml-2 self-start min-h-11 px-2 text-brand-700 sm:-ml-3"
          >
            {el.app.back}
          </button>
          <h1 className="text-xl font-bold text-brand-800 sm:text-2xl">
            {isEdit ? el.offers.editOffer : el.projects.newOffer}
          </h1>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-2">
            {!isEdit && (
              <PasteOfferDraftMenu onSelect={applyPaste} />
            )}
            <button
              type="button"
              onClick={leave}
              className="btn-ghost min-h-11 hidden sm:inline-flex"
            >
              {el.app.cancel}
            </button>
            <MutationSubmit
              className="btn-primary min-h-11 w-full sm:min-w-40 sm:w-auto"
              disabled={busy || count === 0}
              pendingLabel={el.projects.calculating}
              title={busy ? el.projects.waitCalc : undefined}
            >
              {busy ? el.projects.calculating : el.app.save}
            </MutationSubmit>
          </div>
          <div className="flex flex-col gap-2 text-sm sm:flex-row sm:flex-wrap sm:items-center">
            <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/70 px-3 py-1.5">
              <Icon.stethoscope size={14} className="shrink-0 text-brand-600" />
              <span className="shrink-0 text-[var(--muted)]">
                {el.customer.doctorPrefix}
              </span>
              <span className="truncate font-semibold">{doctorName}</span>
            </span>
            <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/70 px-3 py-1.5">
              <Icon.briefcase size={14} className="shrink-0 text-brand-600" />
              {projectId ? (
                <>
                  <span className="shrink-0 font-mono text-[var(--muted)]">
                    {projectCode}
                  </span>
                  <span className="truncate font-semibold">{projectTitle}</span>
                </>
              ) : (
                <span className="text-[var(--muted)]">
                  {el.offers.noProject}
                </span>
              )}
            </span>
          </div>
          {fromTask && (
            <p className="text-sm text-brand-700">{el.pending.fromTaskNote}</p>
          )}
        </header>

        <OfferLinesEditor
          doctorId={doctorId}
          projectId={projectId}
          offerId={offerId}
          initialLines={isEdit ? initialLines : undefined}
          headerTemplateFindoc={headerTemplateFindoc}
          onStatus={onStatus}
          seedKey={pasteGen}
          seedLines={pastedLines}
        />

        <section className="card p-3 sm:p-4">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              {el.projects.offerComments}
            </span>
            <textarea
              name="comments"
              className="input"
              rows={3}
              value={comments}
              placeholder="Π.χ. χρόνος παράδοσης, όροι πληρωμής, ειδικές συμφωνίες…"
              onChange={(e) => setComments(e.target.value)}
            />
          </label>
        </section>

        {/* totals: sticky at the bottom (above the phone tab bar), labels above figures so big amounts never push out */}
        <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 -mx-4 mt-2 px-4 sm:mx-0 sm:px-0">
          <div className="card !bg-white/95 shadow-[0_-8px_30px_-12px_rgba(16,36,70,0.35)] px-3 py-3 sm:px-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-3">
            <div className="min-w-0 sm:flex-1 sm:basis-40">
              <p className="text-sm font-semibold sm:text-base">
                {count === 0
                  ? "Κανένα είδος"
                  : count === 1
                    ? "1 είδος"
                    : `${count} είδη`}
                {calc && discount > 0 && (
                  <span className="font-normal text-[var(--muted)]">
                    <span className="hidden sm:inline"> · </span>
                    <span className="block sm:inline">
                      έκπτωση {fmtEur(discount, true)}
                    </span>
                  </span>
                )}
              </p>
              <p className="text-xs" aria-live="polite">
                {busy ? (
                  <span className="inline-flex items-center gap-1.5 text-brand-700">
                    <span
                      className="size-3 animate-spin rounded-full border-2 border-brand-600 border-t-transparent"
                      aria-hidden
                    />
                    Υπολογισμός στο SoftOne…
                  </span>
                ) : calcError ? (
                  <span className="text-red-700/90">Σφάλμα υπολογισμού</span>
                ) : calc ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <Icon.check size={12} /> Τιμές και σύνολα από το SoftOne
                  </span>
                ) : (
                  <span className="text-[var(--muted)]">
                    Προσθέστε είδη για υπολογισμό
                  </span>
                )}
              </p>
            </div>

            <dl
              className={`grid grid-cols-3 gap-2 tabular-nums transition-opacity sm:ml-auto sm:flex sm:items-end sm:gap-6 ${busy ? "opacity-50" : ""}`}
            >
              <Total
                label="Καθαρή αξία"
                value={calc ? fmtEur(calc.net, true) : "—"}
              />
              <Total label="ΦΠΑ" value={calc ? fmtEur(calc.vat, true) : "—"} />
              <Total
                label="Σύνολο"
                value={calc ? fmtEur(calc.total, true) : "—"}
                strong
              />
            </dl>
          </div>
        </div>
        <div className="h-4 shrink-0 md:hidden" aria-hidden />
      </MutationForm>

      <ConfirmDialog
        open={leaveTo !== null}
        title={el.projects.leaveTitle}
        message={el.projects.leaveMessage}
        confirmLabel={el.projects.leaveConfirm}
        cancelLabel={el.projects.leaveStay}
        danger
        onCancel={() => setLeaveTo(null)}
        onConfirm={() => {
          const to = leaveTo;
          setLeaveTo(null);
          setStatus((s) => ({ ...s, dirty: false }));
          setComments("");
          if (to) goBack();
        }}
      />
    </>
  );
}

function Total({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center text-center sm:items-end sm:text-right">
      <dt className="text-[10px] font-semibold uppercase leading-tight tracking-wide text-[var(--muted)] sm:text-[11px]">
        {label}
      </dt>
      <dd
        className={`truncate max-w-full ${strong ? "text-lg font-bold text-brand-800 sm:text-xl" : "text-sm font-semibold sm:text-base"}`}
      >
        {value}
      </dd>
    </div>
  );
}
