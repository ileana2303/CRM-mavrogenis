"use client";

import { createContext, useContext, type ReactNode } from "react";
import { el } from "@/lib/i18n/el";
import type { Salesperson } from "@/server/domain/types";
import { Select } from "./select";
import { Field } from "./ui";
import { useSalespeopleQuery } from "@/hooks/queries/salespeople";

const MeId = createContext("");

export function MeIdProvider({ meId, children }: { meId: string; children: ReactNode }) {
  return <MeId.Provider value={meId}>{children}</MeId.Provider>;
}

/** Bootstrap salespeople (React Query) + logged-in PRSN from layout. */
export function usePeople() {
  const { data: people = [] } = useSalespeopleQuery();
  const meId = useContext(MeId);
  return { people, meId };
}

/** @deprecated Use MeIdProvider + useSalespeopleQuery */
export function PeopleProvider({ people: _people, meId, children }: { people: Salesperson[]; meId: string; children: ReactNode }) {
  return <MeIdProvider meId={meId}>{children}</MeIdProvider>;
}

export function OwnerSelect({ name = "ownerId" }: { name?: string }) {
  const { people, meId } = usePeople();
  if (people.length === 0) return null;
  const options = people.map((p) => ({ value: p.id, label: p.id === meId ? `${p.name} (${el.owner.me})` : p.name, hint: p.code }));
  options.sort((a, b) => (a.value === meId ? -1 : b.value === meId ? 1 : 0));
  return (
    <Field label={el.owner.label}>
      <Select name={name} defaultValue={people.some((p) => p.id === meId) ? meId : ""} options={people.some((p) => p.id === meId) ? options : [{ value: "", label: el.owner.me }, ...options]} searchable />
    </Field>
  );
}