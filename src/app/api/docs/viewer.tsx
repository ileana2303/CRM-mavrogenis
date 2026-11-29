"use client";

import { useEffect, useRef, useState } from "react";

// Renderers come from jsDelivr, loaded only on this page: no new npm dependency for a docs viewer.
const MARKED_JS = "https://cdn.jsdelivr.net/npm/marked@12/marked.min.js";
const REDOC_JS = "https://cdn.jsdelivr.net/npm/redoc@2/bundles/redoc.standalone.js";

declare global {
  interface Window {
    marked?: { parse: (md: string, opts?: Record<string, unknown>) => string };
    Redoc?: { init: (specUrl: string, options: Record<string, unknown>, el: HTMLElement | null, cb?: (err?: unknown) => void) => void };
  }
}

const loading = new Map<string, Promise<void>>();
function loadScript(src: string): Promise<void> {
  if (!loading.has(src)) {
    loading.set(
      src,
      new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = src;
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => {
          loading.delete(src);
          reject(new Error(`Δεν φορτώθηκε το ${new URL(src).pathname} (χρειάζεται σύνδεση στο internet).`));
        };
        document.head.appendChild(s);
      }),
    );
  }
  return loading.get(src)!;
}

export function DocsViewer({ kind, url }: { kind: "md" | "openapi"; url: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (kind === "md") {
          const [res] = await Promise.all([fetch(url, { cache: "no-store" }), loadScript(MARKED_JS)]);
          if (res.status === 401) return window.location.reload(); // PIN cookie expired → PIN screen
          if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
          const md = await res.text();
          if (cancelled || !ref.current) return;
          ref.current.innerHTML = window.marked!.parse(md, { gfm: true });
        } else {
          await loadScript(REDOC_JS);
          if (cancelled || !ref.current) return;
          await new Promise<void>((resolve, reject) =>
            window.Redoc!.init(
              url,
              {
                scrollYOffset: "#docs-header",
                hideDownloadButton: false,
                expandResponses: "200",
                jsonSampleExpandLevel: 3,
                pathInMiddlePanel: true,
                theme: {
                  colors: { primary: { main: "#0b5fa5" } },
                  typography: { fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", headings: { fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" } },
                  sidebar: { width: "260px" },
                },
              },
              ref.current,
              (err) => (err ? reject(err instanceof Error ? err : new Error(String(err))) : resolve()),
            ),
          );
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [kind, url]);

  return (
    <main>
      {busy && <p className="px-6 py-8 text-sm text-[var(--muted)]">Φόρτωση…</p>}
      {error && (
        <p role="alert" className="m-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}
      <div ref={ref} className={kind === "md" ? "docs-md mx-auto max-w-5xl px-4 py-6 sm:px-8" : ""} />
    </main>
  );
}
