"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui";
import { Icon } from "@/components/icons";
import { MutationForm, MutationSubmit } from "@/components/mutation-form";
import { Select } from "@/components/select";
import { EmporikoDetailPanel } from "@/components/emporiko-detail-panel";
import { fmtDate, fmtEur } from "@/lib/format";
import { el } from "@/lib/i18n/el";
import { offerClosedBodyFromFormData } from "@/lib/api/form-data";
import { useSetOfferClosedMutation } from "@/hooks/mutations/customers";
import { withBackQuery } from "@/lib/timeline-search-return";
import { OfferEditDeleteActions } from "@/components/offer-edit-delete-actions";

const COL_SPAN = 10;

function OfferClosedForm({
  doctorId,
  offerId,
  defaultClosed,
}: {
  doctorId: string;
  offerId: string;
  defaultClosed: string;
}) {
  const mutation = useSetOfferClosedMutation(doctorId);
  return (
    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
    <MutationForm
      mutation={mutation}
      buildBody={offerClosedBodyFromFormData}
      className="flex items-center gap-1"
    >
      <input type="hidden" name="doctorId" value={doctorId} />
      <input type="hidden" name="offerId" value={offerId} />
      <Select
        name="closed"
        className="w-32"
        defaultValue={defaultClosed}
        ariaLabel={el.offers.setClosed}
        options={[
          { value: "", label: "—" },
          { value: "YES", label: el.app.yes },
          { value: "NO", label: el.app.no },
          { value: "PARTIAL", label: el.app.partial },
        ]}
      />
      <MutationSubmit className="btn-ghost min-h-9 text-sm">OK</MutationSubmit>
    </MutationForm>
    </div>
  );
}

export function OfferTableRow({
  doctorId,
  index,
  findoc,
  title,
  date,
  projectName,
  projectId,
  total,
  vatAmnt,
  statusName,
  closed,
  editable,
  offersReturnPath,
  doctorDisplayName,
}: {
  doctorId: string;
  /** CRM «Ιατρός» for this offers list (stored on copied drafts). */
  doctorDisplayName: string;
  index: number;
  findoc: string;
  title: string;
  date: string;
  projectName?: string;
  projectId: string;
  total: number;
  vatAmnt?: number;
  statusName?: string;
  closed?: string;
  editable?: boolean;
  offersReturnPath: string;
}) {
  const [open, setOpen] = useState(false);
  const canExpand = /^\d+$/.test(findoc);

  return (
    <>
      <tr className={open ? "bg-brand-50/60" : undefined}>
        <td className="w-11 px-1.5 py-1.5 align-middle">
          {canExpand ? (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? el.timeline.hideItems : el.timeline.showItems}
              title={open ? el.timeline.hideItems : el.timeline.showItems}
              className={`grid size-9 shrink-0 place-items-center rounded-lg border shadow-sm transition-colors ${
                open
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-brand-200 bg-brand-50 text-brand-700 hover:border-brand-400 hover:bg-brand-100"
              }`}
            >
              <Icon.chevronDown size={18} className={`transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
          ) : (
            <span className="sr-only">—</span>
          )}
        </td>
        <td className="tabular-nums hidden lg:table-cell">{index}</td>
        <td className="whitespace-nowrap">{date}</td>
        <td>
          <span className="font-medium text-brand-900">{title}</span>
        </td>
        <td className="max-w-[12rem]">
          {projectName ? (
            <span className="line-clamp-2" title={projectName}>
              {projectName}
            </span>
          ) : (
            <span className="text-[var(--muted)]">—</span>
          )}
        </td>
        <td className="text-right tabular-nums">
          <div className="font-semibold">{fmtEur(total, true)}</div>
          {vatAmnt !== undefined && (
            <div className="text-xs text-[var(--muted)] font-normal">+{fmtEur(vatAmnt, true)}</div>
          )}
        </td>
        <td>{statusName && <Badge tone="blue">{statusName}</Badge>}</td>
        <td>
          <OfferClosedForm doctorId={doctorId} offerId={findoc} defaultClosed={closed ?? ""} />
        </td>
        <td className="text-center" onClick={(e) => e.stopPropagation()}>
          {projectId ? (
            <Link
              href={withBackQuery(`/customers/${doctorId}/projects/${projectId}`, offersReturnPath)}
              className="inline-block text-brand-700 font-semibold hover:underline whitespace-nowrap"
            >
              {el.app.open}
            </Link>
          ) : (
            <span className="text-[var(--muted)]" title={el.offers.noProject}>
              —
            </span>
          )}
        </td>
        <td className="min-w-[8.5rem] px-1 py-1.5 text-center align-middle">
          {canExpand ? (
            <OfferEditDeleteActions
              doctorId={doctorId}
              findoc={findoc}
              title={title}
              editable={!!editable}
              doctorDisplayName={doctorDisplayName}
              editHref={`/customers/${doctorId}/offers/${findoc}/edit?back=${encodeURIComponent(offersReturnPath)}`}
              listHint={{
                projectName: projectName?.trim() || undefined,
                total: total + (vatAmnt ?? 0) > 0 ? total + (vatAmnt ?? 0) : undefined,
              }}
            />
          ) : (
            <span className="text-[var(--muted)]" aria-hidden>
              —
            </span>
          )}
        </td>
      </tr>
      {open && canExpand && (
        <tr>
          <td colSpan={COL_SPAN} className="!p-0 border-b border-[var(--line)] bg-slate-50/90">
            <div className="px-4 py-3 md:px-6">
              <EmporikoDetailPanel findoc={findoc} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}