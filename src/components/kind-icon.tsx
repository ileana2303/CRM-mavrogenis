import type { ReactNode } from "react";
import { el } from "@/lib/i18n/el";
import type { TimelineKind } from "@/server/domain/types";
import { Icon } from "./icons";

/** colour + icon per timeline type */
const KIND: Record<TimelineKind, { icon: (p: { size?: number }) => ReactNode; bubble: string }> = {
  TASK: { icon: Icon.clipboard, bubble: "bg-amber-100 text-amber-700" },
  CALL: { icon: Icon.phone, bubble: "bg-emerald-100 text-emerald-700" },
  EMAIL: { icon: Icon.mail, bubble: "bg-sky-100 text-sky-700" },
  MEETING: { icon: Icon.users, bubble: "bg-violet-100 text-violet-700" },
  OFFER: { icon: Icon.file, bubble: "bg-brand-100 text-brand-700" },
  OTHER: { icon: Icon.calendar, bubble: "bg-slate-100 text-slate-600" },
};

/** Coloured round icon for pending rows and timeline entries. */
export function KindIcon({ kind, size = 36 }: { kind: TimelineKind; size?: number }) {
  const k = KIND[kind];
  return (
    <span className={`grid shrink-0 place-items-center rounded-full ${k.bubble}`} style={{ width: size, height: size }} title={el.timeline.kinds[kind]}>
      {k.icon({ size: Math.round(size * 0.48) })}
    </span>
  );
}

export function kindMeta(kind: TimelineKind) {
  return KIND[kind];
}