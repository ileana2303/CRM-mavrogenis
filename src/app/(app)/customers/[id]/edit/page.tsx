import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { getDoctor, listHospitals } from "@/server/services/customer-service";
import { DoctorForm } from "../../doctor-form";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions } from "@/lib/query/options/customers";
import { hospitalsQueryOptions } from "@/lib/query/options/misc";

export const metadata = { title: el.customer.editTitle };

export default async function EditDoctorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [doctor, hospitals] = await Promise.all([getDoctor(id), listHospitals()]);
  if (!doctor) notFound();
  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(hospitalsQueryOptions(undefined, () => Promise.resolve(hospitals))),
        ]);
      }}
    >
      <DoctorForm key={`${doctor.id}-${doctor.updatedAt}`} doctorId={id} title={el.customer.editTitle} backHref={`/customers/${id}`} />
    </QueryHydration>
  );
}