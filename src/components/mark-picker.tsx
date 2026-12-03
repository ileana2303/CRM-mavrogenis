"use client";

import { useState } from "react";
import { Select } from "./select";
import { Icon } from "./icons";
import { el } from "@/lib/i18n/el";
import type { ProjectMark } from "@/server/domain/types";

/**
 * «Προσφερόμενες εταιρείες» of a project (PRJC.CCCMTRMARKS): the picked brands as removable chips, plus a searchable
 * dropdown to add another. Posts one `markId` per brand. Same pattern as HospitalPicker.
 */
export function MarkPicker({ options }: { options: ProjectMark[] }) {
  const [picked, setPicked] = useState<ProjectMark[]>([]);
  const taken = new Set(picked.map((m) => m.id));
  const add = (id: string) => {
    const m = options.find((o) => o.id === id);
    if (m && !taken.has(id)) setPicked((p) => [...p, m]);
  };

  return (
    <div className="flex flex-col gap-2">
      {picked.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {picked.map((m) => (
            <span key={m.id} className="chip !pr-1">
              <input type="hidden" name="markId" value={m.id} />
              <span>{m.name}</span>
              <button
                type="button"
                aria-label={`${el.projects.removeMark}: ${m.name}`}
                onClick={() => setPicked((p) => p.filter((x) => x.id !== m.id))}
                className="ml-1 grid h-7 w-7 place-items-center rounded-full text-[var(--muted)] hover:bg-black/5"
              >
                <Icon.x size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
      {options.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">{el.projects.noMarks}</p>
      ) : (
        <Select
          value=""
          onChange={add}
          searchable
          placeholder={el.projects.addMark}
          ariaLabel={el.projects.addMark}
          title={el.projects.marks}
          options={options.filter((o) => !taken.has(o.id)).map((o) => ({ value: o.id, label: o.name }))}
        />
      )}
    </div>
  );
}
