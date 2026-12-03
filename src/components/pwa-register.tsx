"use client";

import { useEffect } from "react";

const CHUNK_RELOAD_KEY = "de-crm.chunk-reload";

export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    sessionStorage.removeItem(CHUNK_RELOAD_KEY);

    const chunkFailed = (msg: string) => /Loading chunk .* failed/i.test(msg) || /ChunkLoadError/i.test(msg);

    const reloadOnce = () => {
      if (sessionStorage.getItem(CHUNK_RELOAD_KEY)) return;
      sessionStorage.setItem(CHUNK_RELOAD_KEY, "1");
      window.location.reload();
    };

    const onError = (event: ErrorEvent) => {
      if (chunkFailed(event.message ?? "")) reloadOnce();
    };
    const onReject = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const msg = reason instanceof Error ? reason.message : String(reason ?? "");
      if (chunkFailed(msg)) reloadOnce();
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onReject);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onReject);
    };
  }, []);
  return null;
}
