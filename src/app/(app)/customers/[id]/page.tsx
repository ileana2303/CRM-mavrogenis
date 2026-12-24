import { notFound } from "next/navigation";
import { safeDashboardBackHref } from "@/lib/timeline-search-return";
import { el } from "@/lib/i18n/el";
import { requireUser } from "@/server/auth/current-user";
import { getDoctor } from "@/server/services/customer-service";
import { getConsent } from "@/server/services/customer-service";
import { pendingArrivalsEnvelope } from "@/server/services/checkin-service";
import { pendingsEnvelope } from "@/server/services/task-service";
import { pendingUiFromJs } from "@/lib/map-pending";
import { listProjectSummaries } from "@/server/services/project-service";
import { SOON } from "@/lib/features";
import { QueryHydration } from "@/components/query-hydration";
import { getQueryClient } from "@/lib/query/query-client";
import { doctorQueryOptions, consentQueryOptions, checkInQueryOptions, pendingQueryOptions, customerProjectsQueryOptions } from "@/lib/query/options/customers";
import { HubView } from "./hub-view";

export const metadata = { title: el.hub.title };

export default async function HubPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; back?: string }> }) {
  const session = await requireUser();
  const { id } = await params;
  const { saved, back } = await searchParams;
  const fromTimeline = safeDashboardBackHref(back);
  const backHref = fromTimeline ?? "/customers";
  const doctor = await getDoctor(id);
  if (!doctor) notFound();

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(consentQueryOptions(id, async () => ({ consent: await getConsent(id), signedBy: null }))),
          qc.prefetchQuery(
            checkInQueryOptions(id, () =>
              pendingArrivalsEnvelope(id, session).catch((e: unknown) => ({
                success: false,
                data: [],
                error: e instanceof Error ? e.message : String(e),
              })),
            ),
          ),
          qc.prefetchQuery(
            pendingQueryOptions(id, async () => {
              const raw = await pendingsEnvelope(id);
              return pendingUiFromJs(raw, id, session.s1Prsn ?? session.userId);
            }),
          ),
          ...(SOON.projectList ? [] : [qc.prefetchQuery(customerProjectsQueryOptions(id, undefined, () => listProjectSummaries(id)))]),
        ]);
      }}
    >
      <HubView id={id} session={session} backHref={backHref} />
    </QueryHydration>
  );
}