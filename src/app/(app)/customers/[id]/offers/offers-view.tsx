"use client";

import { BackLink, DoctorLine, Empty, PageTitle } from "@/components/ui";
import { OfferTableRow } from "@/components/offer-table-row";
import { el } from "@/lib/i18n/el";
import { fmtDate, doctorFullName } from "@/lib/format";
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
  offerRowEditable,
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
        <div className="card overflow-x-auto">
          <table className="table w-full min-w-[68rem] [&_th]:align-middle [&_td]:align-middle">
            <thead>
              <tr>
                <th className="w-11" scope="col">
                  <span className="sr-only">{el.timeline.showItems}</span>
                </th>
                <th className="w-12 hidden lg:table-cell">{el.offers.no}</th>
                <SortTh field="trnDate" {...sortProps}>
                  {el.offers.date}
                </SortTh>
                <SortTh field="fincode" {...sortProps} className="min-w-[9rem]">
                  {el.offers.offerTitle}
                </SortTh>
                <th className="min-w-[12rem]">{el.offers.projectName}</th>
                <SortTh field="netAmnt" {...sortProps} className="min-w-[7rem] text-right">
                  {el.offers.value}
                </SortTh>
                <SortTh field="ccccrmstatusname" {...sortProps} className="min-w-[10rem]">
                  {el.offers.status}
                </SortTh>
                <th className="min-w-[11rem]">{el.offers.closed}</th>
                <th className="text-center">{el.offers.view}</th>
                <th className="min-w-[8.5rem] whitespace-nowrap text-center">{el.offers.offerActions}</th>
              </tr>
            </thead>
            <tbody>
              {offers.map((o, i) => {
                const findoc = offerRowId(o);
                return (
                  <OfferTableRow
                    key={findoc || i}
                    doctorId={id}
                    index={i + 1}
                    findoc={findoc}
                    title={offerRowTitle(o)}
                    date={fmtDate(offerRowDate(o))}
                    projectName={offerRowProjectName(o)}
                    projectId={offerRowProjectId(o)}
                    total={offerRowTotal(o)}
                    vatAmnt={offerRowVatAmnt(o)}
                    statusName={offerRowStatusName(o)}
                    closed={offerRowClosed(o)}
                    editable={offerRowEditable(o)}
                    offersReturnPath={offersReturnPath}
                    doctorDisplayName={doctorFullName(doctor)}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
