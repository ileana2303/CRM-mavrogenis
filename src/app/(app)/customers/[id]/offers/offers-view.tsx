"use client";

import Link from "next/link";
import { Badge, BackLink, DoctorLine, Empty, PageTitle } from "@/components/ui";
import { el } from "@/lib/i18n/el";
import { MutationForm, MutationSubmit } from "@/components/mutation-form";
import { Select } from "@/components/select";
import { fmtDate, fmtEur, doctorFullName } from "@/lib/format";
import { NewOfferButton } from "@/components/new-offer-button";
import { SOON } from "@/lib/features";
import { SortTh } from "@/components/sort-th";
import type { OfferSort } from "@/server/domain/types";
import {
  projectRowActive,
  projectRowCode,
  projectRowId,
  projectRowStateName,
  projectRowTitle,
} from "@/lib/project-list-row";
import {
  offerRowClosed,
  offerRowDate,
  offerRowId,
  offerRowProjectId,
  offerRowProjectName,
  offerRowStatusName,
  offerRowTitle,
  offerRowTotal,
  offerRowVatAmnt,
} from "@/lib/offer-list-row";
import {
  useDoctorQuery,
  useCustomerOffersQuery,
  useCustomerProjectsQuery,
} from "@/hooks/queries/customers";
import { useSetOfferClosedMutation } from "@/hooks/mutations/customers";
import { offerClosedBodyFromFormData } from "@/lib/api/form-data";
import { withBackQuery } from "@/lib/timeline-search-return";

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
  );
}

export function OffersView({
  id,
  sort,
  sortProps,
  backHref,
}: {
  id: string;
  sort?: OfferSort;
  sortProps: {
    current?: OfferSort;
    basePath: string;
    keep?: { back?: string };
  };
  backHref: string;
}) {
  const { data: doctor } = useDoctorQuery(id);
  const { data: offersRaw } = useCustomerOffersQuery(id, sort);
  const { data: projectsRaw } = useCustomerProjectsQuery(id, undefined);
  if (!doctor) return null;
  const offers = ((offersRaw as { data?: Record<string, unknown>[] } | undefined)?.data ?? []) as Record<
    string,
    unknown
  >[];
  const projectRows = SOON.projectOffer
    ? []
    : (((projectsRaw as { data?: Record<string, unknown>[] } | undefined)?.data ?? []) as Record<string, unknown>[]);
  const offersReturnPath = (() => {
    const p = new URLSearchParams();
    if (sortProps.current) {
      p.set("sort", sortProps.current.field);
      p.set("dir", sortProps.current.dir);
    }
    if (sortProps.keep?.back) p.set("back", sortProps.keep.back);
    const qs = p.toString();
    return `/customers/${id}/offers${qs ? `?${qs}` : ""}`;
  })();

  const projectOptions = projectRows
    .filter((p) => projectRowActive(p))
    .map((p) => ({
      id: projectRowId(p),
      title: projectRowTitle(p),
      code: projectRowCode(p),
      state: projectRowStateName(p) ?? "",
    }));

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={backHref} />
      <PageTitle
        right={
          SOON.projectOffer ? null : (
            <NewOfferButton doctorId={id} projects={projectOptions} />
          )
        }
      >
        {el.offers.title}
      </PageTitle>
      <DoctorLine name={doctorFullName(doctor)} />

      {offers.length === 0 ? (
        <div className="card">
          <Empty>{el.offers.empty}</Empty>
        </div>
      ) : (
        <div className="card overflow-x-auto max-w-full">
          <table className="table min-w-[720px] [&_th]:align-middle [&_td]:align-middle">
            <thead>
              <tr>
                <th className="w-12 hidden lg:table-cell">{el.offers.no}</th>
                <SortTh field="trnDate" {...sortProps}>
                  {el.offers.date}
                </SortTh>
                <SortTh field="fincode" {...sortProps}>
                  {el.offers.offerTitle}
                </SortTh>
                <th>{el.offers.projectName}</th>
                <SortTh field="netAmnt" {...sortProps} className="text-right">
                  {el.offers.value}
                </SortTh>
                <SortTh field="ccccrmstatusname" {...sortProps}>
                  {el.offers.status}
                </SortTh>
                <th>{el.offers.closed}</th>
                <th className="text-center">{el.offers.view}</th>
              </tr>
            </thead>
            <tbody>
              {offers.map((o, i) => {
                const offerId = offerRowId(o);
                const projectId = offerRowProjectId(o);
                const statusName = offerRowStatusName(o);
                const projectName = offerRowProjectName(o);
                const vatAmnt = offerRowVatAmnt(o);
                return (
                <tr key={offerId || i}>
                  <td className="tabular-nums hidden lg:table-cell">{i + 1}</td>
                  <td className="whitespace-nowrap">{fmtDate(offerRowDate(o))}</td>
                  <td>
                    <span className="font-medium">{offerRowTitle(o)}</span>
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
                    <div className="font-semibold">{fmtEur(offerRowTotal(o), true)}</div>
                    {vatAmnt !== undefined && (
                      <div className="text-xs text-[var(--muted)] font-normal">
                        +{fmtEur(vatAmnt, true)}
                      </div>
                    )}
                  </td>
                  <td>
                    {statusName && (
                      <Badge tone="blue">{statusName}</Badge>
                    )}
                  </td>
                  <td>
                    <OfferClosedForm
                      doctorId={id}
                      offerId={offerId}
                      defaultClosed={offerRowClosed(o) ?? ""}
                    />
                  </td>
                  <td className="text-center">
                    {projectId ? (
                      <Link
                        href={withBackQuery(`/customers/${id}/projects/${projectId}`, offersReturnPath)}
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
                </tr>
              );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
