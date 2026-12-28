import type { ReactNode } from "react";

/** Wider main slot: max-w-8xl (88rem) via globals.css `main:has([data-page="customer-offers"])`. */
export default function CustomerOffersLayout({ children }: { children: ReactNode }) {
  return (
    <div data-page="customer-offers" className="flex w-full min-w-0 flex-col">
      {children}
    </div>
  );
}