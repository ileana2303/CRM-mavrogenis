import type { ReactNode } from "react";

const DOC_CODE_INLINE = /\b(?:ΠΡΦ|OFFCRM|ΠΑΡ)\d+\b|\b[A-Z]{2,}\d{4,}\b/;

function priceSpan(text: string, key: string) {
  return (
    <span key={key} className="whitespace-nowrap font-semibold tabular-nums text-brand-800">
      {text}
    </span>
  );
}

function codeSpan(text: string, key: string) {
  return (
    <span key={key} className="font-mono text-[0.8125rem] font-medium text-slate-700">
      {text}
    </span>
  );
}

/** Inline **bold**, *italic*, € amounts, and doc codes (safe text nodes only). */
function inlineFormat(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(\*\*.+?\*\*|\*.+?\*|(?:\d{1,3}(?:\.\d{3})*|\d+),\d{2}\s*€|\b(?:ΠΡΦ|OFFCRM|ΠΑΡ)\d+\b|\b[A-Z]{2,}\d{4,}\b)/g;
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) nodes.push(text.slice(last, idx));
    const tok = m[0];
    if (tok.startsWith("**") && tok.endsWith("**")) {
      nodes.push(
        <strong key={`${keyBase}-b${n++}`} className="font-semibold text-brand-900">
          {inlineFormat(tok.slice(2, -2), `${keyBase}-bi${n}`)}
        </strong>,
      );
    } else if (tok.startsWith("*") && tok.endsWith("*") && !tok.startsWith("**")) {
      nodes.push(<em key={`${keyBase}-i${n++}`}>{tok.slice(1, -1)}</em>);
    } else if (/(?:\d{1,3}(?:\.\d{3})*|\d+),\d{2}\s*€/.test(tok)) {
      nodes.push(priceSpan(tok, `${keyBase}-€${n++}`));
    } else if (DOC_CODE_INLINE.test(tok)) {
      nodes.push(codeSpan(tok, `${keyBase}-c${n++}`));
    } else {
      nodes.push(tok);
    }
    last = idx + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes.length ? nodes : [text];
}

const HEADING_CLASS: Record<"h3" | "h4" | "h5", string> = {
  h3: "mt-3 border-b border-[var(--line)] pb-1.5 text-base font-bold text-brand-800 first:mt-0",
  h4: "mt-3 text-[0.9375rem] font-bold text-brand-800",
  h5: "mt-1 text-sm font-semibold text-brand-800",
};

function markdownHeading(level: "h3" | "h4" | "h5", text: string, key: string) {
  const Tag = level;
  return (
    <Tag key={key} className={HEADING_CLASS[level]}>
      {inlineFormat(text, key)}
    </Tag>
  );
}

/** «Προσφορά OFFCRM0012 (Findoc: 36324)» → labeled card-style subheading. */
function commerceDocHeading(text: string, key: string) {
  const m = text.match(/^(Προσφορά|Παραγγελία)\s+(\S+)(?:\s*\(Findoc:\s*(\d+)\))?\s*$/i);
  if (!m) return markdownHeading("h5", text, key);

  const kind = m[1];
  const code = m[2];
  const findoc = m[3];
  const isOrder = /^παραγγελία/i.test(kind);

  return (
    <div
      key={key}
      className="mt-3 flex flex-wrap items-center gap-2 border-l-[3px] border-brand-400 bg-brand-50/70 py-2 pl-3 pr-2 first:mt-1"
    >
      <span
        className={`rounded-md px-2 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wide ${
          isOrder ? "bg-amber-100 text-amber-900" : "bg-brand-100 text-brand-900"
        }`}
      >
        {kind}
      </span>
      <span className="font-mono text-sm font-semibold text-brand-900">{code}</span>
      {findoc ? (
        <span className="text-xs text-[var(--muted)]">
          Findoc <span className="tabular-nums font-medium text-slate-600">{findoc}</span>
        </span>
      ) : null}
    </div>
  );
}

function headingFromHashes(count: number, text: string, key: string) {
  if (count <= 2) return markdownHeading("h3", text, key);
  if (count === 3) return markdownHeading("h4", text, key);
  return commerceDocHeading(text, key);
}

type ListNode = { ordered: boolean; items: ListItem[] };
type ListItem = { text: string; children: ListNode | null };

function renderList(list: ListNode, key: string): ReactNode {
  const Tag = list.ordered ? "ol" : "ul";
  return (
    <Tag key={key} className={`${list.ordered ? "list-decimal" : "list-disc"} space-y-1.5 pl-5`}>
      {list.items.map((item, i) => (
        <li key={i} className="leading-relaxed">
          {inlineFormat(item.text.trim(), `${key}-${i}`)}
          {item.children ? renderList(item.children, `${key}-${i}-sub`) : null}
        </li>
      ))}
    </Tag>
  );
}

function parsePipeRow(line: string): string[] | null {
  const trimmed = line.trim();
  if (trimmed.startsWith("#")) return null;

  let inner = trimmed;
  if (inner.startsWith("|")) inner = inner.slice(1);
  if (inner.endsWith("|")) inner = inner.slice(0, -1);
  const pipeCount = (inner.match(/\|/g) ?? []).length;
  if (pipeCount < 2) return null;

  const cells = inner.split("|").map((c) => c.trim());
  if (cells.length < 3) return null;
  return cells;
}

function isTableSeparator(cells: string[]): boolean {
  return cells.every((c) => /^:?-{2,}:?$/.test(c.replace(/\s/g, "")));
}

function looksLikeHeaderRow(cells: string[]): boolean {
  const joined = cells.join(" ").toLowerCase();
  if (/κωδικό|περιγραφ|ποσ\.|αξία|προσφορ|ημ\/ν|κατάσταση|σύνολο|τιμή/.test(joined)) return true;
  return cells.every((c) => !/(?:\d{1,3}(?:\.\d{3})*|\d+),\d{2}\s*€/.test(c) && !DOC_CODE_INLINE.test(c));
}

function tableCellClass(header: string, cell: string, ci: number, colCount: number, isHead: boolean) {
  const h = header.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const numericHeader = /^(ποσ|ποσοτητα|αξια|τιμη|συνολο|ποσο)$/.test(h) || /αξια|τιμη|συνολο|ποσ\.?/.test(h);
  const isEur = /(?:\d{1,3}(?:\.\d{3})*|\d+),\d{2}\s*€/.test(cell);
  const isQty = /^ποσ/.test(h) || (numericHeader && /^\d+$/.test(cell.trim()));
  if (isEur || (numericHeader && !isHead) || isQty || (ci === colCount - 1 && isEur)) {
    return `${isHead ? "font-semibold " : ""}text-right tabular-nums`;
  }
  return isHead ? "text-left font-semibold text-brand-800" : "text-left";
}

function renderTable(head: string[], body: string[][], key: number): ReactNode {
  const colCount = head.length;
  return (
    <div key={`t${key}`} className="my-1 overflow-x-auto rounded-xl border border-[var(--line)] bg-white shadow-sm">
      <table className="w-full min-w-[14rem] border-collapse text-[0.875rem]">
        <thead>
          <tr className="border-b border-[var(--line)] bg-slate-50/90">
            {head.map((cell, ci) => (
              <th key={ci} className={`px-3 py-2.5 align-bottom ${tableCellClass(cell, cell, ci, colCount, true)}`}>
                {inlineFormat(cell, `th${key}-${ci}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, ri) => (
            <tr key={ri} className="border-b border-[var(--line)] last:border-0 even:bg-slate-50/50">
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className={`px-3 py-2 align-top ${tableCellClass(head[ci] ?? "", cell, ci, colCount, false)}`}
                >
                  {inlineFormat(cell, `td${key}-${ri}-${ci}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Subset of Markdown for assistant replies (headings, lists, tables, paragraphs; no raw HTML). */
export function AssistantMarkdown({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let list: ListNode | null = null;
  let para: string[] = [];
  let tableRows: string[][] | null = null;
  let bi = 0;

  const flushPara = () => {
    if (!para.length) return;
    const body = para.join(" ").trim();
    para = [];
    if (!body) return;
    blocks.push(
      <p key={`p${bi++}`} className="leading-relaxed">
        {inlineFormat(body, `p${bi}`)}
      </p>,
    );
  };

  const flushList = () => {
    if (!list?.items.length) {
      list = null;
      return;
    }
    const current = list;
    list = null;
    blocks.push(renderList(current, `l${bi++}`));
  };

  const flushTable = () => {
    if (!tableRows?.length) {
      tableRows = null;
      return;
    }
    let rows = [...tableRows];
    tableRows = null;
    if (rows.length >= 2 && isTableSeparator(rows[1])) {
      rows = [rows[0], ...rows.slice(2)];
    }
    if (!rows.length) return;

    let head: string[];
    let body: string[][];
    if (looksLikeHeaderRow(rows[0])) {
      head = rows[0];
      body = rows.slice(1);
    } else {
      const n = rows[0].length;
      head =
        n === 4
          ? ["Έγγραφο", "Ημ/νία", "Κατάσταση", "Σύνολο"]
          : n === 3
            ? ["Κωδικός", "Περιγραφή", "Αξία"]
            : rows[0].map((_, i) => `Στήλη ${i + 1}`);
      body = rows;
    }
    if (!body.length) return;

    blocks.push(renderTable(head, body, bi++));
  };

  const flush = () => {
    flushPara();
    flushList();
    flushTable();
  };

  const pushListItem = (ordered: boolean, indent: number, itemText: string) => {
    flushPara();
    flushTable();
    const depth = Math.floor(indent / 2);
    if (!list || list.ordered !== ordered) {
      flushList();
      list = { ordered, items: [] };
    }
    if (depth === 0) {
      list.items.push({ text: itemText, children: null });
      return;
    }
    let parent = list.items[list.items.length - 1];
    if (!parent) {
      parent = { text: "", children: null };
      list.items.push(parent);
    }
    let sub = parent.children;
    for (let d = 1; d < depth; d++) {
      if (!sub?.items.length) {
        if (!sub) parent.children = sub = { ordered: false, items: [] };
        sub.items.push({ text: "…", children: { ordered: false, items: [] } });
      }
      const last = sub.items[sub.items.length - 1];
      if (!last.children) last.children = { ordered: false, items: [] };
      sub = last.children;
      parent = last;
    }
    if (!sub) {
      parent.children = sub = { ordered, items: [] };
    }
    sub.items.push({ text: itemText, children: null });
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      flush();
      continue;
    }

    const mdHead = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (mdHead) {
      flush();
      blocks.push(headingFromHashes(mdHead[1].length, mdHead[2], `h${bi++}`));
      continue;
    }

    const pipeCells = parsePipeRow(trimmed);
    if (pipeCells) {
      flushPara();
      flushList();
      if (!tableRows) tableRows = [];
      if (!(tableRows.length === 1 && isTableSeparator(pipeCells))) {
        tableRows.push(pipeCells);
      }
      continue;
    }
    if (tableRows) flushTable();

    const indent = raw.match(/^(\s*)/)?.[1].length ?? 0;
    const ul = line.match(/^(\s*)[-*•]\s+(.+)$/);
    if (ul) {
      pushListItem(false, ul[1].length, ul[2]);
      continue;
    }

    const numberedHead = trimmed.match(/^\d+\.\s+(.+)$/);
    if (numberedHead && numberedHead[1].length < 80 && !numberedHead[1].includes(":") && indent === 0) {
      flush();
      blocks.push(markdownHeading("h4", numberedHead[1], `nh${bi++}`));
      continue;
    }

    const ol = trimmed.match(/^\d+\.\s+(.+)$/);
    if (ol) {
      pushListItem(true, indent, ol[1]);
      continue;
    }

    flushList();
    flushTable();
    para.push(trimmed);
  }
  flush();

  return <div className="assistant-md flex flex-col gap-2.5 text-[0.9375rem]">{blocks}</div>;
}