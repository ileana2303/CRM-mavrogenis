import { el } from "@/lib/i18n/el";
import { listHospitals } from "@/server/services/customer-service";
import { DoctorForm } from "../doctor-form";
import { QueryHydration } from "@/components/query-hydration";
import { hospitalsQueryOptions } from "@/lib/query/options/misc";

export const metadata = { title: el.customer.createNew };

export default async function NewDoctorPage() {
  const hospitals = await listHospitals();
  return (
    <QueryHydration prefetch={async (qc) => qc.prefetchQuery(hospitalsQueryOptions(undefined, () => Promise.resolve(hospitals)))}>
      <DoctorForm title={el.customer.createNew} backHref="/customers" />
    </QueryHydration>
  );
}