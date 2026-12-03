import { s1 } from "../data/softone/provider";
import type { Session } from "../auth/jwt";
import { authenticate } from "./auth-service";

export type ChangePasswordResult =
  | { ok: true; session: Session }
  | { ok: false; reason: "refused"; detail: string }
  | { ok: false; reason: "relogin_failed"; detail?: string };

/**
 * SoftOne changePassword, then a fresh login with the new password so the session cookie gets a clientID that
 * belongs to the new credentials. A SoftOne refusal (e.g. wrong current password) is returned, never thrown.
 */
export async function changePassword(session: Session, current: string, next: string): Promise<ChangePasswordResult> {
  if (!session.s1ClientId) return { ok: false, reason: "refused", detail: "no SoftOne clientID in the session" };
  try {
    await s1.changePassword(session.s1ClientId, current, next);
  } catch (e) {
    return { ok: false, reason: "refused", detail: e instanceof Error ? e.message : String(e) };
  }
  const login = await authenticate(session.username, next);
  if (!login.ok) return { ok: false, reason: "relogin_failed", detail: login.detail ?? login.reason };
  return { ok: true, session: login.session };
}
