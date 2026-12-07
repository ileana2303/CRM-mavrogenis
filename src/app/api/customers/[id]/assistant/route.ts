import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/server/auth/session";
import { geminiConfigured } from "@/server/gemini/client";
import {
  runCustomerAssistantBriefing,
  runCustomerAssistantChat,
  type AssistantMessage,
} from "@/server/services/customer-assistant-service";

export const dynamic = "force-dynamic";

const MAX_MESSAGES = 20;
const MAX_USER_CHARS = 4000;

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(16000),
});

const bodySchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("briefing") }),
  z.object({
    mode: z.literal("chat"),
    messages: z.array(messageSchema).min(1).max(MAX_MESSAGES),
  }),
]);

function validateChatMessages(messages: AssistantMessage[]): string | null {
  if (messages[messages.length - 1].role !== "user") return "invalid_messages";
  for (const m of messages) {
    if (m.role === "user" && m.content.length > MAX_USER_CHARS) return "message_too_long";
  }
  return null;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  if (!geminiConfigured()) return NextResponse.json({ error: "assistant_unconfigured" }, { status: 503 });

  const { id: doctorId } = await params;
  if (!/^\d+$/.test(doctorId)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  try {
    if (body.mode === "briefing") {
      const msg = await runCustomerAssistantBriefing(doctorId, session, req.signal);
      return NextResponse.json({ messages: [msg] satisfies AssistantMessage[] });
    }
    const chatErr = validateChatMessages(body.messages);
    if (chatErr) return NextResponse.json({ error: chatErr }, { status: 400 });
    const messages = await runCustomerAssistantChat(doctorId, session, body.messages, req.signal);
    return NextResponse.json({ messages });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (message === "customer_not_found") return NextResponse.json({ error: message }, { status: 404 });
    if (message === "invalid_messages") return NextResponse.json({ error: message }, { status: 400 });
    return NextResponse.json({ error: message }, { status: 502 });
  }
}