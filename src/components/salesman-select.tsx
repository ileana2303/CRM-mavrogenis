"use client";

import { el } from "@/lib/i18n/el";
import { usePeople } from "./owner-select";
import { Select } from "./select";
import { Field } from "./ui";

/**
 * «Πωλητής» on the customer form = TRDR.SALESMAN (a PRSN), from the api.crm/bootstrap `prsns` list. Editing: the
 * customer's current salesman, kept in the list even when bootstrap doesn't offer them. New customer: the logged-in
 * salesperson. Posts `salesmanId`; "" = none.
 */
export function SalesmanSelect({ current, className }: { current?: { id: string; name?: string }; className?: string }) {
  const { people, meId } = usePeople();
  const options = [
    { value: "", label: el.customer.salesmanNone },
    ...people.map((p) => ({ value: p.id, label: p.id === meId ? `${p.name} (${el.owner.me})` : p.name, hint: p.code })),
  ];
  if (current?.id && !people.some((p) => p.id === current.id)) options.splice(1, 0, { value: current.id, label: current.name ?? `#${current.id}`, hint: "" });
  const initial = current ? current.id : people.some((p) => p.id === meId) ? meId : "";
  return (
    <Field label={el.customer.salesman} className={className}>
      <Select name="salesmanId" defaultValue={initial} options={options} searchable />
    </Field>
  );
}
