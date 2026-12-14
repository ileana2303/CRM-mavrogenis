import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, BackLink, DoctorLine, Empty, Notice, PageTitle } from "@/components/ui";
import { el } from "@/lib/i18n/el";
import { ActionForm } from "@/components/action-form";
import { Select } from "@/components/select";
import { fmtDate, fmtEur } from "@/lib/format";
import { doctorFullName, getDoctor } from "@/server/services/customer-service";
import { listOffersForDoctor } from "@/server/services/offer-service";
import { listProjectSummaries } from "@/server/services/project-service";
import { NewOfferButton } from "@/components/new-offer-button";
import { SOON } from "@/lib/features";
import { setOfferClosedAction } from "../../actions";
import { safeDashboardBackHref } from "@/lib/timeline-search-return";
import { SortTh } from "@/components/sort-th";
import { parseSort } from "@/lib/sort";
import { OFFER_SORT_FIELDS } from "@/server/domain/types";

export const metadata = { title: el.offers.title };

export default async function OffersPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; task?: string; back?: string; sort?: string; dir?: string }> }) {
  const { id } = await params;
  const { saved, task, back, sort: sortField, dir } = await searchParams;
  // only known columns reach SoftOne; anything else → newest first, as before
  const sort = parseSort(OFFER_SORT_FIELDS, sortField, dir);
  const sortProps = { current: sort, basePath: `/customers/${id}/offers`, keep: { back } };
  const backHref = safeDashboardBackHref(back) ?? `/customers/${id}`;
  const doctor = await getDoctor(id);
  if (!doctor) notFound();
  const [offers, projects] = await Promise.all([listOffersForDoctor(id, sort), SOON.projectOffer ? [] : listProjectSummaries(id)]);
  // selectable (isActive) projects only – the same rule as the project pickers elsewhere
  const projectOptions = projects.filter((p) => p.active).map((p) => ({ id: p.id, title: p.title, code: p.code, state: p.state.name }));

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={backHref} />
      <PageTitle right={SOON.projectOffer ? null : <NewOfferButton doctorId={id} projects={projectOptions} />}>{el.offers.title}</PageTitle>
      <DoctorLine name={doctorFullName(doctor)} />
      {saved === "offer" && <Notice tone="green">{el.offers.saved}</Notice>}
      {task === "failed" && <Notice tone="amber">{el.pending.taskCloseFailed}</Notice>}

      {offers.length === 0 ? (
        <div className="card">
          <Empty>{el.offers.empty}</Empty>
        </div>
      ) : (
        <div className="card overflow-x-auto max-w-full">
          <table className="table min-w-[640px]">
            <thead>
              <tr>
                <th className="w-10 hidden lg:table-cell">{el.offers.no}</th>
                <SortTh field="trnDate" {...sortProps}>{el.offers.date}</SortTh>
                <SortTh field="fincode" {...sortProps}>{el.offers.offerTitle}</SortTh>
                <SortTh field="netAmnt" {...sortProps} className="text-right">{el.offers.value}</SortTh>
                <SortTh field="ccccrmstatusname" {...sortProps}>{el.offers.status}</SortTh>
                <SortTh field="cccclosed" {...sortProps}>{el.offers.closed}</SortTh>
                <th>{el.offers.view}</th>
              </tr>
            </thead>
            <tbody>
              {offers.map((o, i) => (
                <tr key={o.id}>
                  <td className="tabular-nums hidden lg:table-cell">{i + 1}</td>
                  <td className="whitespace-nowrap">{fmtDate(o.date)}</td>
                  <td>
                    <span className="font-medium">{o.title}</span>
                    <span className="block text-xs text-[var(--muted)] font-mono">
                      {o.number}/V{o.version}
                    </span>
                  </td>
                  <td className="text-right tabular-nums font-semibold">{fmtEur(o.total)}</td>
                  {/* CCCCRMSTATUSNAME from api.crm.offers/list; offers outside the CRM flow have none */}
                  <td>{o.crmStatusName && <Badge tone="blue">{o.crmStatusName}</Badge>}</td>
                  <td>
                    <ActionForm action={setOfferClosedAction} className="flex items-center gap-1">
                      <input type="hidden" name="doctorId" value={id} />
                      <input type="hidden" name="offerId" value={o.id} />
                      <Select
                        name="closed"
                        className="w-32"
                        defaultValue={o.closed ?? ""}
                        ariaLabel={el.offers.setClosed}
                        options={[
                          { value: "", label: "—" },
                          { value: "YES", label: el.app.yes },
                          { value: "NO", label: el.app.no },
                          { value: "PARTIAL", label: el.app.partial },
                        ]}
                      />
                      <button className="btn-ghost min-h-9 text-sm">OK</button>
                    </ActionForm>
                  </td>
                  <td>
                    {/* an offer without a project has no screen of its own yet */}
                    {o.projectId ? (
                      <Link href={`/customers/${id}/projects/${o.projectId}`} className="text-brand-700 font-semibold hover:underline whitespace-nowrap">
                        {el.app.open}
                      </Link>
                    ) : (
                      <span className="text-[var(--muted)]" title={el.offers.noProject}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
