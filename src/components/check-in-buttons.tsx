"use client";

import { useState } from "react";
import { el } from "@/lib/i18n/el";
import { fmtTime } from "@/lib/format";
import { MutationForm, MutationSubmit } from "./mutation-form";
import { useCheckInMutation, useDepartMutation } from "@/hooks/mutations/customers";
import { DictationTextarea } from "./dictation-textarea";
import { Modal } from "./modal";
import { NextActionFields } from "./next-action-fields";
import { Field } from "./ui";
import { recordFromFormData } from "@/lib/api/form-data";

function getGeo(): Promise<{ lat?: number; lng?: number }> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve({});
    const done = (g: { lat?: number; lng?: number }) => resolve(g);
    navigator.geolocation.getCurrentPosition(
      (p) => done({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => done({}),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 },
    );
  });
}

export function CheckInButtons({ doctorId, open }: { doctorId: string; open: { arrivedAt: string } | null }) {
  const checkIn = useCheckInMutation(doctorId);
  const depart = useDepartMutation(doctorId);
  const [state, setState] = useState<{ arrivedAt?: string; departedAt?: string | null }>(open ? { arrivedAt: open.arrivedAt } : {});
  const [reporting, setReporting] = useState(false);
  const [geo, setGeo] = useState<{ lat?: number; lng?: number }>({});
  const arrive = async () => {
    if (checkIn.isPending) return;
    const res = await checkIn.mutateAsync({ kind: "arrive", geo: await getGeo() });
    if (res.ok && res.data) setState({ arrivedAt: (res.data as { arrivedAt: string }).arrivedAt, departedAt: (res.data as { departedAt?: string | null }).departedAt ?? null });
  };
  const openReport = () => {
    setReporting(true);
    getGeo().then(setGeo);
  };

  const arrived = !!state.arrivedAt && !state.departedAt;

  return (
    <div className="card p-3 flex items-center gap-3">
      <div className="flex-1 text-sm">
        <div className="text-[var(--muted)]">{el.customer.arrivalTitle}</div>
        <div className="font-semibold tabular-nums">
          {el.customer.arrivalTime}: {state.arrivedAt ? fmtTime(state.arrivedAt) : "—"}
          {state.departedAt && (
            <>
              {" · "}
              {el.customer.departureTime}: {fmtTime(state.departedAt)}
            </>
          )}
        </div>
      </div>
      {!arrived ? (
        <button type="button" onClick={() => void arrive()} disabled={checkIn.isPending} className="btn-accent">
          {checkIn.isPending ? el.app.loading : el.customer.arrival}
        </button>
      ) : (
        <button onClick={openReport} className="btn-danger">
          {el.customer.departure}
        </button>
      )}

      <Modal open={reporting} onClose={() => setReporting(false)} title={el.visitReport.title} footer={el.visitReport.note} width="36rem">
        <MutationForm mutation={depart} buildBody={recordFromFormData} className="flex flex-col gap-4 overflow-y-auto px-5 pb-5 pt-2 text-left">
          <input type="hidden" name="doctorId" value={doctorId} />
          {geo.lat !== undefined && <input type="hidden" name="lat" value={geo.lat} />}
          {geo.lng !== undefined && <input type="hidden" name="lng" value={geo.lng} />}
          {state.arrivedAt && (
            <p className="text-sm text-[var(--muted)]">
              {el.customer.arrivalTime}: <span className="font-semibold tabular-nums text-slate-800">{fmtTime(state.arrivedAt)}</span>
            </p>
          )}
          <Field label={el.visitReport.notes}>
            <DictationTextarea name="notes" rows={4} placeholder={el.visitReport.notesPlaceholder} />
          </Field>
          <NextActionFields commentsLabel={el.visitReport.nextComments} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReporting(false)} className="btn-ghost">
              Άκυρο
            </button>
            <MutationSubmit className="btn-danger">{el.visitReport.save}</MutationSubmit>
          </div>
        </MutationForm>
      </Modal>
    </div>
  );
}