import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/auth/current-user";
import { DOCS, docByTab, fileUrl } from "./docs-list";
import { TryIt } from "./try-it";
import { DocsViewer } from "./viewer";
import "./docs.css";

export const metadata: Metadata = { title: "API docs", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The integration docs (BACKEND-CALLS.md + docs/api/*.openapi.yaml) – for logged-in CRM users (middleware sends others to /login). */
export default async function DocsPage({ searchParams }: { searchParams: Promise<{ tab?: string; mode?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const doc = docByTab(sp.tab);
  const trying = doc.kind === "openapi" && sp.mode === "try";
  return (
    <div className="docs-page min-h-dvh bg-white">
      <header id="docs-header" className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 pt-3 sm:px-6">
          <h1 className="text-lg font-bold text-brand-800">API docs</h1>
          <span className="text-sm text-[var(--muted)]">CRM-Mavrogenis</span>
          <Link href="/" className="btn-secondary ml-auto !min-h-0 !py-1.5 text-sm">
            ← Πίσω στο CRM
          </Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-0 pt-2 sm:px-5" aria-label="Έγγραφα">
          {DOCS.map((d) => (
            <Link
              key={d.tab}
              href={`/api/docs?tab=${d.tab}`}
              aria-current={d.tab === doc.tab ? "page" : undefined}
              className={`whitespace-nowrap rounded-t-lg border-b-2 px-3 py-2 text-sm font-medium ${
                d.tab === doc.tab ? "border-brand-600 text-brand-800" : "border-transparent text-[var(--muted)] hover:text-brand-700"
              }`}
            >
              {d.label}
            </Link>
          ))}
          {doc.kind === "openapi" && (
            <div className="ml-auto flex items-center gap-1 self-center pb-1 pl-4" role="group" aria-label="Προβολή">
              {[
                { label: "Ανάγνωση", href: `/api/docs?tab=${doc.tab}`, on: !trying },
                { label: "Δοκιμή (Try it out)", href: `/api/docs?tab=${doc.tab}&mode=try`, on: trying },
              ].map((m) => (
                <Link
                  key={m.label}
                  href={m.href}
                  aria-current={m.on ? "page" : undefined}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${m.on ? "bg-brand-600 text-white" : "text-brand-700 hover:bg-brand-50"}`}
                >
                  {m.label}
                </Link>
              ))}
            </div>
          )}
        </nav>
      </header>
      {trying ? (
        <TryIt key={`${doc.tab}-try`} url={fileUrl(doc)} target={doc.tab === "softone" ? "softone" : "backend"} userName={user.fullName || user.username} />
      ) : (
        <DocsViewer key={doc.tab} kind={doc.kind} url={fileUrl(doc)} />
      )}
    </div>
  );
}
