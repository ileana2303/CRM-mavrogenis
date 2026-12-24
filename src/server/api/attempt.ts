import { jsonErr } from "@/server/api/handler";

export async function apiAttempt(what: string, fn: () => Promise<unknown>): Promise<Response | null> {
  try {
    await fn();
    return null;
  } catch (e) {
    console.error(`[api] ${what} failed`, e);
    return jsonErr(e instanceof Error ? e.message : String(e));
  }
}