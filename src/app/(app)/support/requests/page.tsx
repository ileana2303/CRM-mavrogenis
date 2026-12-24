import { el } from "@/lib/i18n/el";
import { requireUser } from "@/server/auth/current-user";
import { listOfferRequests } from "@/server/services/offer-service";
import { db } from "@/server/data";
import { doctorFullName } from "@/lib/format";
import { QueryHydration } from "@/components/query-hydration";
import { supportRequestsQueryOptions } from "@/lib/query/options/offers";
import { SupportRequestsView } from "./support-requests-view";

export const metadata = { title: el.supportArea.title };

export default async function RequestsPage() {
  await requireUser(["SUPPORT", "MANAGER"]);

  async function loadSupportRequests() {
    const requests = await listOfferRequests();
    const ids = [...new Set([...requests.pending, ...requests.answered].map((o) => o.doctorId))];
    const doctors = await db().doctors.findByIds(ids);
    const users = await db().users.list();
    const doctorNames = Object.fromEntries(doctors.map((d) => [d.id, doctorFullName(d)]));
    const userNames = Object.fromEntries(users.map((u) => [u.id, u.fullName]));
    return { requests, doctorNames, userNames };
  }

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await qc.prefetchQuery(supportRequestsQueryOptions(loadSupportRequests));
      }}
    >
      <SupportRequestsView />
    </QueryHydration>
  );
}