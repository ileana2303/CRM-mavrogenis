"use client";

import { Toaster } from "sonner";

export function AppToaster() {
  return (
    <Toaster
      position="bottom-center"
      richColors
      closeButton
      offset={56}
      toastOptions={{
        classNames: {
          toast: "font-sans text-base leading-snug",
        },
      }}
    />
  );
}