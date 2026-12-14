"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * The calendar page exactly as tall as the room left on screen (from its top edge to the bottom, minus the page's
 * bottom padding – which on phones is the bottom nav's space), so the page itself never scrolls: only the calendar
 * panel does. Measured, not guessed: the toolbar's height changes with the view, the people picked and the width.
 * Below 420px of room (tiny landscape phones) the page scrolls again rather than squeeze the panel to nothing.
 */
export function CalendarFrame({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  useLayoutEffect(() => {
    const fit = () => {
      const box = ref.current;
      if (!box) return;
      const main = box.closest("main");
      const padBottom = main ? parseFloat(getComputedStyle(main).paddingBottom) || 0 : 0;
      const top = box.getBoundingClientRect().top + window.scrollY;
      const room = (window.visualViewport?.height ?? window.innerHeight) - top - padBottom;
      setHeight(Math.max(420, Math.floor(room)));
    };
    fit();
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <div ref={ref} className="flex min-h-0 flex-col gap-4 md:gap-5" style={{ height: height ?? "calc(100dvh - 10rem)" }}>
      {children}
    </div>
  );
}
