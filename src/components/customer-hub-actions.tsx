"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { el } from "@/lib/i18n/el";
import { Icon } from "./icons";
import { AssistantButtonIcon, assistantTriggerClassName, CustomerAssistantButton } from "./customer-assistant-button";
import { TimelineButton, type TimelineResult } from "./timeline-button";

const menuItem =
  "w-full flex items-center gap-3 min-h-11 px-3 rounded-xl text-left font-medium text-brand-800 hover:bg-slate-100";

export function CustomerHubActions({
  doctorId,
  doctorName,
  editHref,
  loadTimeline,
}: {
  doctorId: string;
  doctorName: string;
  editHref: string;
  loadTimeline: (id: string) => Promise<TimelineResult>;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const assistantTitle = `${el.assistant.title} · ${doctorName}`;
  const timelineTitle = `${el.timeline.title} · ${doctorName}`;
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <CustomerAssistantButton doctorId={doctorId} title={assistantTitle}>
      {({ openAssistant, assistantAvailable }) => (
        <>
          <div className="hidden md:flex flex-wrap items-center justify-end gap-2">
            {assistantAvailable && (
              <button type="button" onClick={openAssistant} title={el.assistant.button} className={assistantTriggerClassName}>
                <AssistantButtonIcon />
                {el.assistant.button}
              </button>
            )}
            <TimelineButton id={doctorId} load={loadTimeline} title={timelineTitle} className="btn-secondary inline-flex items-center gap-2 whitespace-nowrap">
              <Icon.history size={18} />
              {el.timeline.title}
            </TimelineButton>
            <Link href={editHref} prefetch={false} className="btn-secondary inline-flex items-center gap-2 whitespace-nowrap">
              <Icon.pen size={18} />
              {el.customer.edit}
            </Link>
          </div>

          <div ref={root} className="relative md:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={el.app.actions}
              className="btn-secondary inline-flex min-h-11 min-w-11 items-center justify-center px-0"
            >
              <Icon.moreVertical size={20} />
            </button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-[var(--line)] bg-white/95 p-2 shadow-[0_18px_40px_-16px_rgba(16,36,70,0.45)] backdrop-blur-xl"
              >
                {assistantAvailable && (
                  <button
                    type="button"
                    role="menuitem"
                    className={`${menuItem} font-semibold bg-brand-50/90`}
                    onClick={() => {
                      closeMenu();
                      openAssistant();
                    }}
                  >
                    <AssistantButtonIcon size={20} />
                    {el.assistant.button}
                  </button>
                )}
                <TimelineButton
                  id={doctorId}
                  load={loadTimeline}
                  title={timelineTitle}
                  className={menuItem}
                  onOpen={closeMenu}
                >
                  <Icon.history size={18} />
                  {el.timeline.title}
                </TimelineButton>
                <Link href={editHref} prefetch={false} role="menuitem" className={menuItem} onClick={closeMenu}>
                  <Icon.pen size={18} />
                  {el.customer.edit}
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </CustomerAssistantButton>
  );
}