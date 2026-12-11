"use client";

import { useState } from "react";
import { DateInput } from "./date-input";
import { el } from "@/lib/i18n/el";
import { athensDate } from "@/lib/athens";
import type { NextActionKind } from "@/server/domain/types";
import { Field } from "./ui";
import { OwnerSelect } from "./owner-select";
import { TrnDateField } from "./trn-date-field";
import { DictationTextarea } from "./dictation-textarea";

const nextHour = () => {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Athens", hour: "2-digit", hour12: false }).format(new Date())) % 24;
  return h >= 23 ? "23:30" : `${String(h + 1).padStart(2, "0")}:00`;
};

/**
 * Optional «Επόμενη ενέργεια» inside a form (call log, visit report): Καμία / Τηλέφωνο / Email / Συνάντηση, then date,
 * time and comments. Posts nextKind ("" = none), nextDate, nextTime, nextComments – read by readNextAction() on the server.
 */
export function NextActionFields({ commentsLabel }: { commentsLabel: string }) {
  const [kind, setKind] = useState<NextActionKind | "">("");
  return (
    <>
      <input type="hidden" name="nextKind" value={kind} />
      <div>
        <span className="label">{el.callLog.next}</span>
        <div role="radiogroup" aria-label={el.callLog.next} className="grid grid-cols-4 gap-2">
          {(
            [
              ["", el.callLog.nextNone],
              ["CALL", el.pending.nextCall],
              ["EMAIL", el.pending.nextEmail],
              ["MEETING", el.pending.nextMeeting],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k || "none"}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={`chip min-h-11 justify-center ${kind === k ? "bg-brand-600 text-white border-brand-600" : ""}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {kind && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label={el.pending.nextDate} required>
              <DateInput name="nextDate" required defaultValue={athensDate()} ariaLabel={el.pending.nextDate} />
            </Field>
            <Field label={el.pending.nextTime} required>
              <input name="nextTime" type="time" className="input" required defaultValue={nextHour()} />
            </Field>
          </div>
          <Field label={commentsLabel}>
            <DictationTextarea name="nextComments" rows={4} />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TrnDateField name="nextTrnDate" />
            <OwnerSelect name="nextOwnerId" />
          </div>
        </>
      )}
    </>
  );
}
