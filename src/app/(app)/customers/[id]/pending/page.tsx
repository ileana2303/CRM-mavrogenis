import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { getDoctor } from "@/server/services/customer-service";
import { pendingsEnvelope } from "@/server/services/task-service";
import { pendingUiFromJs } from "@/lib/map-pending";
import { requireUser } from "@/server/auth/current-user";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions, pendingQueryOptions } from "@/lib/query/options/customers";
import { PendingView } from "./pending-view";

export const metadata = { title: el.pending.title };

type Filter = "open" | "overdue" | "done" | "all";

export default async function PendingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ filter?: string; object?: string }>;
}) {
  const session = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const filter = (["open", "overdue", "done", "all"].includes(sp.filter ?? "") ? sp.filter : "open") as Filter;
  const doctor = await getDoctor(id);
  if (!doctor) notFound();

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(
            pendingQueryOptions(id, async () => {
              const raw = await pendingsEnvelope(id);
              return pendingUiFromJs(raw, id, session.s1Prsn ?? session.userId);
            }),
          ),
        ]);
      }}
    >
      <PendingView id={id} session={session} filter={filter} object={sp.object} />
    </QueryHydration>
  );
}