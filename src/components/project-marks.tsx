import { el } from "@/lib/i18n/el";
import type { ProjectMark } from "@/server/domain/types";
import { Badge } from "./ui";

/** «Προσφερόμενες εταιρείες» on the project screen: the brands of PRJC.CCCMTRMARKS as tags, "—" when none. */
export function ProjectMarks({ marks }: { marks: ProjectMark[] }) {
  return (
    <div className="mt-4">
      <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{el.projects.marks}</p>
      {marks.length === 0 ? (
        <p className="mt-0.5 font-medium">—</p>
      ) : (
        <div className="mt-1.5 flex flex-wrap gap-2">
          {marks.map((m) => (
            <Badge key={m.id} tone="teal">
              {m.name}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
