"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DOCS_PATH, docsPinConfigured, grantDocsAccess, pinMatches, revokeDocsAccess } from "@/server/auth/docs-access";

export interface PinState {
  error?: string;
}

// A 4-digit PIN is 10.000 guesses: 5 wrong tries per address, then 15 minutes locked (in memory, per server instance).
const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60_000;
const fails = new Map<string, number[]>();

async function clientKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

export async function unlockDocsAction(_prev: PinState, fd: FormData): Promise<PinState> {
  if (!docsPinConfigured()) return { error: "Ο κωδικός δεν έχει ρυθμιστεί (DOCS_PIN)." };
  const key = await clientKey();
  const now = Date.now();
  const recent = (fails.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= MAX_FAILS) {
    const mins = Math.ceil((WINDOW_MS - (now - recent[0])) / 60_000);
    return { error: `Πολλές λάθος προσπάθειες. Δοκιμάστε ξανά σε ${mins}′.` };
  }
  if (!pinMatches(String(fd.get("pin") ?? "").trim())) {
    fails.set(key, [...recent, now]);
    const left = MAX_FAILS - recent.length - 1;
    return { error: left > 0 ? `Λάθος κωδικός. Απομένουν ${left} προσπάθειες.` : "Λάθος κωδικός. Κλειδώθηκε για 15′." };
  }
  fails.delete(key);
  await grantDocsAccess();
  redirect(DOCS_PATH);
}

export async function lockDocsAction() {
  await revokeDocsAccess();
  redirect(DOCS_PATH);
}
