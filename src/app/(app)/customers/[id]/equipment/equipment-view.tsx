"use client";

import { BackLink, DoctorLine, PageTitle } from "@/components/ui";
import { EquipmentEditor } from "@/components/equipment-editor";
import { el } from "@/lib/i18n/el";
import { MutationForm, MutationSubmit } from "@/components/mutation-form";
import { doctorFullName } from "@/lib/format";
import { useDoctorQuery, useEquipmentQuery } from "@/hooks/queries/customers";
import { useMachineCatalogQuery } from "@/hooks/queries/misc";
import { useSaveEquipmentMutation } from "@/hooks/mutations/customers";
import { equipmentBodyFromFormData } from "@/lib/api/form-data";
import type { MachineCatalog } from "@/server/domain/types";

export function EquipmentView({ id }: { id: string }) {
  const { data: doctor } = useDoctorQuery(id);
  const { data: rows = [] } = useEquipmentQuery(id);
  const { data: catalogRaw } = useMachineCatalogQuery();
  const saveEquipment = useSaveEquipmentMutation(id);
  if (!doctor) return null;
  const catalog = (catalogRaw ?? { categories: [], marks: [], models: [] }) as MachineCatalog;

  return (
    <MutationForm mutation={saveEquipment} buildBody={equipmentBodyFromFormData} className="flex flex-col gap-4">
      <input type="hidden" name="doctorId" value={id} />
      <BackLink href={`/customers/${id}`} />
      <PageTitle right={<MutationSubmit className="btn-primary min-w-36">{el.app.save}</MutationSubmit>}>{el.equipment.installed}</PageTitle>
      <DoctorLine name={doctorFullName(doctor)} />
      <EquipmentEditor initial={rows.map(({ id: _id, doctorId: _d, ...r }) => r)} catalog={catalog} />
    </MutationForm>
  );
}