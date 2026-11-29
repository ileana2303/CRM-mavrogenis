import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/app-shell";
import { Notice } from "@/components/ui";
import { docsPinConfigured, hasDocsAccess } from "@/server/auth/docs-access";
import { lockDocsAction } from "./actions";
import { DOCS, docByTab, fileUrl } from "./docs-list";
import { PinForm } from "./pin-form";
import { DocsViewer } from "./viewer";
import "./docs.css";

export const metadata: Metadata = { title: "API docs", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The integration docs (docs/*.md + docs/api/*.openapi.yaml), behind the DOCS_PIN code – no SoftOne login needed. */
export default async function DocsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  if (!docsPinConfigured()) {
    return (
      <PublicShell>
        <div className="card w-full max-w-sm p-6">
          <Notice tone="amber">Η σελίδα δεν έχει κωδικό: ορίστε <code>DOCS_PIN</code> (4 ψηφία) στο περιβάλλον του server.</Notice>
        </div>
      </PublicShell>
    );
  }
  if (!(await hasDocsAccess())) {
    return (
      <PublicShell>
        <PinForm />
      </PublicShell>
    );
  }

  const doc = docByTab((await searchParams).tab);
  return (
    <div className="docs-page min-h-dvh bg-white">
      <header id="docs-header" className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 pt-3 sm:px-6">
          <h1 className="text-lg font-bold text-brand-800">API docs</h1>
          <span className="text-sm text-[var(--muted)]">CRM-Mavrogenis</span>
          <form action={lockDocsAction} className="ml-auto">
            <button type="submit" className="btn-secondary !min-h-0 !py-1.5 text-sm">
              Κλείδωμα
            </button>
          </form>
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
        </nav>
      </header>
      <DocsViewer key={doc.tab} kind={doc.kind} url={fileUrl(doc)} />
    </div>
  );
}
