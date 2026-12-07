import type { ReactNode } from "react";

/** Inline **bold** and *italic* (safe text nodes only). */
function inlineFormat(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) nodes.push(text.slice(last, idx));
    if (m[1]) nodes.push(<strong key={`${keyBase}-b${n++}`}>{m[1]}</strong>);
    else if (m[2]) nodes.push(<em key={`${keyBase}-i${n++}`}>{m[2]}</em>);
    last = idx + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes.length ? nodes : [text];
}

const heading = (level: "h3" | "h4", text: string, key: string) => {
  const Tag = level;
  return (
    <Tag key={key} className="font-bold text-brand-800 first:mt-0 mt-1">
      {inlineFormat(text, key)}
    </Tag>
  );
};

/** Subset of Markdown for assistant replies (headings, lists, paragraphs; no raw HTML). */
export function AssistantMarkdown({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let para: string[] = [];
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
    const { ordered, items } = list;
    list = null;
    const Tag = ordered ? "ol" : "ul";
    blocks.push(
      <Tag key={`l${bi++}`} className={`${ordered ? "list-decimal" : "list-disc"} space-y-1 pl-5`}>
        {items.map((item, i) => (
          <li key={i}>{inlineFormat(item.trim(), `li${bi}-${i}`)}</li>
        ))}
      </Tag>,
    );
  };

  const flush = () => {
    flushPara();
    flushList();
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      flush();
      continue;
    }

    const mdHead = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (mdHead) {
      flush();
      blocks.push(heading("h3", mdHead[1], `h${bi++}`));
      continue;
    }

    const numberedHead = trimmed.match(/^\d+\.\s+(.+)$/);
    if (numberedHead && numberedHead[1].length < 80 && !numberedHead[1].includes(":")) {
      flush();
      blocks.push(heading("h4", numberedHead[1], `nh${bi++}`));
      continue;
    }

    const ul = trimmed.match(/^[-*•]\s+(.+)$/);
    if (ul) {
      flushPara();
      if (!list || list.ordered) {
        flushList();
        list = { ordered: false, items: [] };
      }
      list.items.push(ul[1]);
      continue;
    }

    const ol = trimmed.match(/^\d+\.\s+(.+)$/);
    if (ol) {
      flushPara();
      if (!list || !list.ordered) {
        flushList();
        list = { ordered: true, items: [] };
      }
      list.items.push(ol[1]);
      continue;
    }

    flushList();
    para.push(trimmed);
  }
  flush();

  return <div className="assistant-md flex flex-col gap-2 text-[0.9375rem]">{blocks}</div>;
}