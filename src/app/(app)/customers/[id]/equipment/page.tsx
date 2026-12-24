import { notFound } from "next/navigation";
import { el } from "@/lib/i18n/el";
import { getDoctor, listEquipment, machineCatalog } from "@/server/services/customer-service";
import { QueryHydration } from "@/components/query-hydration";
import { doctorQueryOptions, equipmentQueryOptions } from "@/lib/query/options/customers";
import { machineCatalogQueryOptions } from "@/lib/query/options/misc";
import { EquipmentView } from "./equipment-view";

export const metadata = { title: el.equipment.title };

export default async function EquipmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const doctor = await getDoctor(id);
  if (!doctor) notFound();
  const [rows, catalog] = await Promise.all([listEquipment(id), machineCatalog()]);

  return (
    <QueryHydration
      prefetch={async (qc) => {
        await Promise.all([
          qc.prefetchQuery(doctorQueryOptions(id, () => Promise.resolve(doctor))),
          qc.prefetchQuery(equipmentQueryOptions(id, () => Promise.resolve(rows))),
          qc.prefetchQuery(machineCatalogQueryOptions(() => Promise.resolve(catalog))),
        ]);
      }}
    >
      <EquipmentView id={id} />
    </QueryHydration>
  );
}