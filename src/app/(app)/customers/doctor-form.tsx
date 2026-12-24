"use client";

import Link from "next/link";
import { BackLink, Field, Notice, PageTitle, Radios, entries } from "@/components/ui";
import { MutationForm, MutationSubmit } from "@/components/mutation-form";
import { el } from "@/lib/i18n/el";
import type { Hospital } from "@/server/domain/types";
import { doctorQueryOptions } from "@/hooks/queries/customers";
import { useQuery } from "@tanstack/react-query";
import { useHospitalsQuery } from "@/hooks/queries/misc";
import { useSaveDoctorMutation } from "@/hooks/mutations/customers";
import { doctorBodyFromFormData } from "@/lib/api/form-data";
import { Select } from "@/components/select";
import { AfmField } from "@/components/afm-field";
import { HospitalPicker } from "@/components/hospital-picker";
import { SalesmanSelect } from "@/components/salesman-select";

export function DoctorForm({ doctorId, title, backHref }: { doctorId?: string; title: string; backHref: string }) {
  const { data: doctor } = useQuery({ ...doctorQueryOptions(doctorId ?? "_"), enabled: !!doctorId });
  const { data: hospitals = [] } = useHospitalsQuery();
  const saveDoctor = useSaveDoctorMutation();
  // master list + any linked hospital that is not in the list (inactive etc.)
  const options: Hospital[] = [...hospitals];
  for (const h of doctor?.hospitals ?? []) if (!options.some((o) => o.id === h.id)) options.push(h);
  if (doctorId && !doctor) return null;
  return (
    <MutationForm mutation={saveDoctor} buildBody={doctorBodyFromFormData} className="flex flex-col gap-4">
      {doctor && <input type="hidden" name="id" value={doctor.id} />}
      <BackLink href={backHref} />
      {/* actions live in the title row (top right) so they are reachable without scrolling the form */}
      <PageTitle
        right={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {/* on a phone «‹ Πίσω» above already cancels; three buttons would not fit one row */}
            {doctor && (
              <Link href={`/customers/${doctor.id}`} className="btn-ghost hidden sm:inline-flex">
                {el.app.cancel}
              </Link>
            )}
            <MutationSubmit name="intent" value="consent" className="btn-secondary">
              {el.customer.consent}
            </MutationSubmit>
            <MutationSubmit className="btn-primary">{el.app.save}</MutationSubmit>
          </div>
        }
      >
        {title}
      </PageTitle>

      <div className="card p-4 flex flex-col gap-4">
        <p className="text-sm font-semibold text-[var(--muted)]">{el.customer.doctorDetails}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label={el.customer.firstName} required>
            <input name="firstName" className="input" defaultValue={doctor?.firstName} placeholder="Μαρία" />
          </Field>
          <Field label={el.customer.lastName} required>
            <input name="lastName" className="input" defaultValue={doctor?.lastName} placeholder="Ιωάννου" />
          </Field>
          <Field label={el.customer.mobile} required>
            <input name="mobile" className="input" inputMode="tel" defaultValue={doctor?.mobile} placeholder="69…" />
          </Field>
          <Field label={el.customer.email} required>
            <input
              name="email"
              type="email"
              className="input"
              defaultValue={doctor?.email}
              placeholder="m.ioannou@example.com"
            />
          </Field>
        </div>

        <Field label={el.customer.activityType} required>
          <Radios name="activityType" options={entries(el.enums.activityType)} defaultValue={doctor?.activityType} />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label={el.customer.clinicAddress} required className="sm:col-span-2">
            <input
              name="clinicAddress"
              className="input"
              defaultValue={doctor?.clinicAddress}
              placeholder={el.customer.streetNumber}
            />
          </Field>
          <Field label={el.customer.city} required>
            <input name="city" className="input" defaultValue={doctor?.city} placeholder="Λιβαδειά" />
          </Field>
          <Field label={el.customer.postalCode} required>
            <input
              name="postalCode"
              className="input"
              inputMode="numeric"
              defaultValue={doctor?.postalCode}
              placeholder="32100"
            />
          </Field>
          <div className="sm:col-span-2">
            <span className="label">
              {el.customer.hospital}
              <span className="text-danger-500"> *</span>
            </span>
            <HospitalPicker options={options} defaultValue={doctor?.hospitals ?? []} />
          </div>
          <Field label={el.customer.afm} required className="sm:col-span-2">
            <AfmField defaultValue={doctor?.afm} />
          </Field>
          <Field label={el.customer.rank} required className="sm:col-span-2">
            <Select
              name="rank"
              defaultValue={doctor?.rank ?? ""}
              placeholder={el.customer.rankSelect}
              options={entries(el.enums.rank).map(([v, l]) => ({ value: v, label: l }))}
            />
          </Field>
          <SalesmanSelect className="sm:col-span-2" current={doctor ? { id: doctor.salesmanId, name: doctor.salesmanName } : undefined} />
        </div>
      </div>
    </MutationForm>
  );
}
