"use client";

import { BackLink, Card, DoctorLine, Field, Notice, PageTitle } from "@/components/ui";
import { SignaturePad } from "@/components/signature-pad";
import { el } from "@/lib/i18n/el";
import { MutationForm, MutationSubmit } from "@/components/mutation-form";
import { fmtDateTime } from "@/lib/format";
import { doctorFullName } from "@/lib/format";
import { useConsentQuery, useDoctorQuery } from "@/hooks/queries/customers";
import { useSaveConsentMutation } from "@/hooks/mutations/customers";
import { consentBodyFromFormData } from "@/lib/api/form-data";

export function ConsentView({ id }: { id: string }) {
  const { data: doctor } = useDoctorQuery(id);
  const { data: consentPack } = useConsentQuery(id);
  const saveConsent = useSaveConsentMutation(id);
  if (!doctor) return null;
  const existing = consentPack?.consent;
  const signedBy = consentPack?.signedBy;

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={`/customers/${id}`} />
      <PageTitle>{el.consent.title}</PageTitle>
      <DoctorLine name={doctorFullName(doctor)} />

      {existing && (
        <Card>
          <Notice tone="green">
            {el.customer.consentSigned}: {fmtDateTime(existing.signedAt)}
            {signedBy && (
              <>
                {" "}
                {el.consent.by} {signedBy}
              </>
            )}{" "}
            · {existing.signerName}
          </Notice>
          <div className="mt-3 flex items-start gap-4">
            <img src={existing.signaturePng} alt="Υπογραφή" className="h-24 border border-[var(--line)] rounded-lg bg-white" />
            {existing.channels && (
              <ul className="text-sm text-[var(--muted)]">
                <li>{el.consent.email}: {existing.channels.email ? el.app.yes : el.app.no}</li>
                <li>{el.consent.sms}: {existing.channels.sms ? el.app.yes : el.app.no}</li>
                <li>{el.consent.phone}: {existing.channels.phone ? el.app.yes : el.app.no}</li>
                <li>{el.consent.viber}: {existing.channels.viber ? el.app.yes : el.app.no}</li>
              </ul>
            )}
          </div>
        </Card>
      )}

      <MutationForm mutation={saveConsent} buildBody={consentBodyFromFormData} className="card p-4 flex flex-col gap-4">
        <input type="hidden" name="doctorId" value={id} />
        <p className="text-sm text-[var(--muted)]">{el.consent.gdprText}</p>
        <Field label={el.consent.signerName} required>
          <input name="signerName" className="input" defaultValue={existing?.signerName ?? doctorFullName(doctor)} />
        </Field>
        <div>
          <span className="label">
            {el.consent.signature}
            <span className="text-danger-500"> *</span>
          </span>
          <SignaturePad name="signature" />
        </div>
        <fieldset>
          <legend className="label">{el.consent.channels}</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["ch_email", el.consent.email, existing?.channels?.email ?? true],
                ["ch_sms", el.consent.sms, existing?.channels?.sms ?? false],
                ["ch_phone", el.consent.phone, existing?.channels?.phone ?? true],
                ["ch_viber", el.consent.viber, existing?.channels?.viber ?? false],
              ] as const
            ).map(([n, l, def]) => (
              <label key={n} className="chip">
                <input type="checkbox" name={n} defaultChecked={def} />
                <span>{l}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end">
          <MutationSubmit className="btn-primary">{el.app.save}</MutationSubmit>
        </div>
      </MutationForm>
    </div>
  );
}