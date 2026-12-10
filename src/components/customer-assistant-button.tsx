"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { el } from "@/lib/i18n/el";
import { Icon } from "./icons";
import { AssistantMarkdown } from "./assistant-markdown";
import { Modal } from "./modal";

type Message = { role: "user" | "assistant"; content: string };

/** Shared hub trigger — primary styling so it stands out next to secondary actions. */
export const assistantTriggerClassName =
  "btn-primary inline-flex min-h-11 items-center gap-2.5 whitespace-nowrap pl-2 pr-4 text-sm font-bold shadow-[0_8px_20px_-8px_rgba(11,95,165,0.55)] ring-2 ring-white/40";

/** Gemini mark on white so colors stay vivid on the blue button. */
export function AssistantButtonIcon({ size = 22 }: { size?: number }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)] ring-1 ring-black/5">
      <Icon.gemini size={size} />
    </span>
  );
}

async function postAssistant(doctorId: string, body: { mode: "briefing" } | { mode: "chat"; messages: Message[] }) {
  const res = await fetch(`/api/customers/${doctorId}/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { messages?: Message[]; error?: string };
  if (!res.ok) throw new Error(data.error ?? el.assistant.errorDetail);
  if (!data.messages?.length) throw new Error(el.assistant.errorDetail);
  return data.messages;
}

export function CustomerAssistantButton({
  doctorId,
  title,
  children,
}: {
  doctorId: string;
  title: string;
  children?: (api: { openAssistant: () => void; assistantAvailable: boolean }) => ReactNode;
}) {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [pending, start] = useTransition();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void fetch("/api/assistant/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { assistant?: boolean } | null) => setAvailable(Boolean(body?.assistant)))
      .catch(() => setAvailable(false));
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  const loadBriefing = () => {
    setError(null);
    setMessages([]);
    start(async () => {
      try {
        setMessages(await postAssistant(doctorId, { mode: "briefing" }));
      } catch (e) {
        setError(e instanceof Error ? e.message : el.assistant.errorDetail);
      }
    });
  };

  const show = () => {
    setOpen(true);
    setDraft("");
    loadBriefing();
  };

  const send = () => {
    const text = draft.trim();
    if (!text || pending) return;
    setDraft("");
    setError(null);
    const prior = messages;
    const next: Message[] = [...prior, { role: "user", content: text }];
    setMessages(next);
    start(async () => {
      try {
        setMessages(await postAssistant(doctorId, { mode: "chat", messages: next }));
      } catch (e) {
        setMessages(prior);
        setError(e instanceof Error ? e.message : el.assistant.errorDetail);
      }
    });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const loadingBriefing = pending && messages.length === 0;
  const assistantAvailable = available === true;

  const modal = (
    <Modal open={open} onClose={() => setOpen(false)} title={title} width="55rem" maxHeight="88dvh">
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 pb-5 pt-1">
        {error && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            <p className="font-semibold">{el.assistant.error}</p>
            <p className="mt-0.5 break-words">{error}</p>
          </div>
        )}
        <div ref={scrollRef} className="flex min-h-[18rem] max-h-[min(68dvh,42rem)] flex-1 flex-col gap-3 overflow-y-auto">
          {loadingBriefing ? (
            <AssistantSkeleton />
          ) : (
            messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm ${
                  m.role === "user"
                    ? "ml-auto whitespace-pre-wrap leading-relaxed bg-brand-700 text-white"
                    : "mr-auto border border-[var(--line)] bg-slate-50 text-brand-900"
                }`}
              >
                {m.role === "assistant" ? <AssistantMarkdown text={m.content} /> : m.content}
              </div>
            ))
          )}
          {pending && messages.length > 0 && (
            <p className="text-xs text-[var(--muted)]" aria-live="polite">
              …
            </p>
          )}
        </div>
        <form onSubmit={onSubmit} className="flex flex-col gap-2 border-t border-[var(--line)] pt-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={el.assistant.placeholder}
            rows={2}
            disabled={pending || loadingBriefing}
            className="input min-h-[4rem] resize-y text-sm"
          />
          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={pending || loadingBriefing || !draft.trim()}>
              {el.assistant.send}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );

  if (children) {
    return (
      <>
        {children({ openAssistant: show, assistantAvailable })}
        {assistantAvailable && modal}
      </>
    );
  }

  if (!assistantAvailable) return null;

  return (
    <>
      <button type="button" onClick={show} title={el.assistant.button} className={assistantTriggerClassName}>
        <AssistantButtonIcon />
        {el.assistant.button}
      </button>
      {modal}
    </>
  );
}

function AssistantSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3" aria-busy>
      <div className="mr-auto h-24 w-[85%] rounded-2xl bg-slate-100" />
      <div className="mr-auto h-16 w-[70%] rounded-2xl bg-slate-100" />
      <p className="text-xs text-[var(--muted)]">{el.assistant.briefingLoading}</p>
    </div>
  );
}