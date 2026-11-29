"use client";

import { useEffect, useRef, useState } from "react";

// Swagger UI (it has «Try it out»; Redoc only reads), from jsDelivr – this page only.
const SWAGGER_JS = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js";
const SWAGGER_CSS = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css";

type SwaggerRequest = { url: string };
declare global {
  interface Window {
    SwaggerUIBundle?: (opts: Record<string, unknown>) => unknown;
  }
}

function loadOnce(id: string, make: () => HTMLElement): Promise<void> {
  const existing = document.getElementById(id) as (HTMLElement & { _ready?: Promise<void> }) | null;
  if (existing) return existing._ready ?? Promise.resolve();
  const el = make() as HTMLElement & { _ready?: Promise<void> };
  el.id = id;
  el._ready = new Promise((resolve, reject) => {
    el.addEventListener("load", () => resolve());
    el.addEventListener("error", () => {
      el.remove();
      reject(new Error("Δεν φορτώθηκε το Swagger UI (χρειάζεται σύνδεση στο internet)."));
    });
  });
  document.head.appendChild(el);
  return el._ready;
}

/**
 * SoftOne requests go through our proxy (/api/docs/s1…), which adds the session's clientID: the browser cannot call
 * SoftOne itself. A /_actions/… «call» goes to a route that explains server actions have no URL.
 */
function intercept(req: SwaggerRequest): SwaggerRequest {
  const u = new URL(req.url, window.location.href);
  if (u.origin !== window.location.origin && u.pathname.startsWith("/s1services")) {
    req.url = `/api/docs/s1${u.pathname.slice("/s1services".length)}`.replace(/\/$/, "");
  } else if (u.origin === window.location.origin && u.pathname.startsWith("/_actions/")) {
    req.url = "/api/docs/server-action";
  }
  return req;
}

export function TryIt({ url, target, userName }: { url: string; target: "softone" | "backend"; userName: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await Promise.all([
          loadOnce("swagger-css", () => Object.assign(document.createElement("link"), { rel: "stylesheet", href: SWAGGER_CSS })),
          loadOnce("swagger-js", () => Object.assign(document.createElement("script"), { src: SWAGGER_JS, async: true })),
        ]);
        if (cancelled || !ref.current) return;
        window.SwaggerUIBundle!({
          url,
          domNode: ref.current,
          deepLinking: false,
          tryItOutEnabled: true,
          displayRequestDuration: true,
          docExpansion: "list",
          defaultModelsExpandDepth: -1,
          filter: true,
          requestInterceptor: intercept,
        });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <main className="docs-try">
      <div className="mx-auto max-w-[1460px] px-4 pt-4 sm:px-6">
        <p className="rounded-xl border border-[var(--line)] bg-[#f4f8fc] p-3 text-sm">
          {target === "softone" ? (
            <>
              Οι κλήσεις γίνονται με τη σύνδεσή σας (<b>{userName}</b>): το <code>clientID</code> μπαίνει αυτόματα – αφήστε το όπως είναι.{" "}
              <b className="text-red-700">Τα setData / setSignature / setMachine… γράφουν στο πραγματικό SoftOne.</b>
            </>
          ) : (
            <>
              Τα <b>HTTP routes</b> (<code>/api/…</code>) καλούνται με τη σύνδεσή σας (<b>{userName}</b>). Τα <b>server actions</b>{" "}
              (<code>/_actions/…</code>) δεν έχουν URL – δοκιμάζονται μόνο από την οθόνη τους.
            </>
          )}
        </p>
      </div>
      {error && (
        <p role="alert" className="m-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}
      <div ref={ref} />
    </main>
  );
}
