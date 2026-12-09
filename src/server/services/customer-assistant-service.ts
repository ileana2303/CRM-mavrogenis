import type { Session } from "../auth/jwt";
import {
  buildCustomerAssistantSystemInstruction,
  CUSTOMER_ASSISTANT_BRIEFING_USER,
} from "../gemini/customer-assistant-prompt";
import { generateAssistantText } from "../gemini/client";
import { buildCustomerAssistantContext } from "./customer-assistant-context";
import { findocsFromUserMessages } from "./customer-assistant-emporiko";

export type AssistantMessage = { role: "user" | "assistant"; content: string };

async function contextJson(doctorId: string, extraFindocs?: string[]) {
  const ctx = await buildCustomerAssistantContext(doctorId, { extraFindocs });
  if (!ctx) throw new Error("customer_not_found");
  return JSON.stringify(ctx, null, 0);
}

function toGeminiContents(messages: AssistantMessage[]) {
  return messages.map((m) => ({
    role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
    parts: [{ text: m.content }],
  }));
}

export async function runCustomerAssistantBriefing(doctorId: string, session: Session, signal?: AbortSignal): Promise<AssistantMessage> {
  const json = await contextJson(doctorId);
  const text = await generateAssistantText({
    systemInstruction: buildCustomerAssistantSystemInstruction(session, json),
    contents: [{ role: "user", parts: [{ text: CUSTOMER_ASSISTANT_BRIEFING_USER }] }],
    signal,
  });
  return { role: "assistant", content: text };
}

export async function runCustomerAssistantChat(
  doctorId: string,
  session: Session,
  messages: AssistantMessage[],
  signal?: AbortSignal,
): Promise<AssistantMessage[]> {
  if (messages.length === 0 || messages[messages.length - 1]?.role !== "user") {
    throw new Error("invalid_messages");
  }
  const json = await contextJson(doctorId, findocsFromUserMessages(messages));
  const text = await generateAssistantText({
    systemInstruction: buildCustomerAssistantSystemInstruction(session, json),
    contents: toGeminiContents(messages),
    signal,
  });
  return [...messages, { role: "assistant", content: text }];
}