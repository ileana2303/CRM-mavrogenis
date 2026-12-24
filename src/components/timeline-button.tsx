"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { appToast } from "@/lib/toast";
import { el } from "@/lib/i18n/el";
import { apiGet, ApiError } from "@/lib/api/http";
import { timelineEntriesFromApiPayload, type TimelineApiKind } from "@/lib/timeline-api-parse";
import type { TimelineEntry } from "@/server/domain/types";
import { Modal } from "./modal";
import { Empty } from "./ui";

const Timeline = dynamic(() => import("./timeline").then((m) => m.Timeline), {
  loading: () => <TimelineSkeleton />,
});

export type TimelineResult = { entries: TimelineEntry[] } | { error: string };

/**
 * A trigger that opens a timeline in a modal, loaded on open (the page doesn't pay for it):
 *   – the task title on a pending row → api.crm.actions/getTimeline (the SOACTIONS chain), `currentId` = the task
 *   – «Χρονολόγιο» on the project screen → api.crm.projects/getTimeline
 */
export function TimelineButton({
  id,
  load,
  apiPath,
  timelineKind = "customer",
  title,
  currentId,
  className,
  label,
  onOpen,
  children,
}: {
  id: string;
  load?: (id: string) => Promise<TimelineResult>;
  /** When set, timeline is loaded from this GET path (React Query–friendly JSON API). */
  apiPath?: (id: string) => string;
  /** Raw SoftOne envelope vs legacy `{ entries }` — see timeline-api-parse. */
  timelineKind?: TimelineApiKind;
  title: string;
  currentId?: string;
  className: string;
  /** accessible name / tooltip when the trigger content isn't self-explanatory */
  label?: string;
  /** e.g. close a parent menu when the modal opens */
  onOpen?: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<TimelineResult | null>(null);
  const [pending, start] = useTransition();

  const fetchTimeline = async (): Promise<TimelineResult> => {
    if (load) return load(id);
    if (apiPath) {
      try {
        const data = await apiGet(apiPath(id));
        return { entries: timelineEntriesFromApiPayload(data, timelineKind) };
      } catch (e) {
        return { error: e instanceof ApiError ? e.message : String(e) };
      }
    }
    return { error: "No timeline loader" };
  };
  const reload = () => start(async () => setResult(await fetchTimeline()));
  const show = () => {
    onOpen?.();
    setOpen(true);
    setResult(null);
    reload();
  };

  useEffect(() => {
    if (result && "error" in result) appToast.error(`${el.timeline.error}: ${result.error}`);
  }, [result]);

  return (
    <>
      <button type="button" onClick={show} title={label} className={className}>
        {children}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        width="55rem"
      >
        <div className="overflow-y-auto px-5 pb-6 pt-2 text-left">
          {pending || !result ? (
            <TimelineSkeleton />
          ) : "error" in result ? (
            <Empty>{el.timeline.error}</Empty>
          ) : (result.entries?.length ?? 0) === 0 ? (
            <Empty>{el.timeline.empty}</Empty>
          ) : (
            <Timeline
              entries={result.entries}
              currentId={currentId}
              chain={!!currentId}
              onChanged={(change, changedId) => (change === "deleted" && changedId === currentId ? setOpen(false) : reload())}
            />
          )}
        </div>
      </Modal>
    </>
  );
}

function TimelineSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3" aria-busy>
      <div className="ml-[52px] h-3 w-32 rounded bg-slate-200" />
      {[0, 1].map((i) => (
        <div key={i} className="grid grid-cols-[40px_1fr] gap-3">
          <div className="size-10 rounded-full bg-slate-200" />
          <div className="h-20 rounded-2xl bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
