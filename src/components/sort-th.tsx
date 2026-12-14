import Link from "next/link";

/**
 * A table header that sorts through the URL (?sort=<field>&dir=asc|desc). The server sends it on to SoftOne, which
 * does the sorting: the CRM never re-orders rows itself. First click → ascending, next click on the same column flips.
 */
export function SortTh({
  field,
  current,
  basePath,
  keep,
  className,
  children,
}: {
  field: string;
  current?: { field: string; dir: "asc" | "desc" };
  basePath: string;
  /** other query params the link must carry over (e.g. ?back=) */
  keep?: Record<string, string | undefined>;
  className?: string;
  children: React.ReactNode;
}) {
  const active = current?.field === field;
  const nextDir = active && current.dir === "asc" ? "desc" : "asc";
  const query = new URLSearchParams({ ...Object.fromEntries(Object.entries(keep ?? {}).filter((e): e is [string, string] => !!e[1])), sort: field, dir: nextDir });
  const arrow = active ? (current.dir === "asc" ? "▲" : "▼") : "↕";
  return (
    <th className={className} aria-sort={active ? (current.dir === "asc" ? "ascending" : "descending") : "none"}>
      <Link
        href={`${basePath}?${query}`}
        scroll={false}
        className={`inline-flex min-h-9 items-center gap-1 hover:text-brand-700 ${active ? "text-brand-700" : ""}`}
      >
        {children}
        <span aria-hidden className={`text-[10px] ${active ? "" : "opacity-40"}`}>
          {arrow}
        </span>
      </Link>
    </th>
  );
}
