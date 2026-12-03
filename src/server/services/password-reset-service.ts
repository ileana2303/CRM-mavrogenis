import { s1 } from "../data/softone/provider";
import { S1Error } from "../data/softone/client";

/**
 * Forgot-password flow.
 *   1. `mintResetClientId` — SoftOne `api.crm/getResetToken` (email → a server-minted reset token; the key never
 *      leaves SoftOne). WIRED.
 *   2. `sendResetEmail`    — SMTP: email the reset link. NOT WIRED yet — for now it only logs the link (server
 *      console) so the flow can be tested until the SMTP transport is connected.
 * The token is minted server-side; the app only ever consumes it (see HANDOFF.md).
 */

/** Where the email link lands; the reset token rides in the query string. */
const RESET_PATH = "/reset";

/**
 * SEAM 1 — email → reset token, or null when the email is unknown. Anti-enumeration: any SoftOne-level refusal
 * (unknown email answers `success:false`) returns null so the caller stays silent; only a transport outage throws.
 */
async function mintResetClientId(email: string): Promise<string | null> {
  try {
    const res = await s1.getResetToken(email);
    return res.clientID ?? null;
  } catch (e) {
    if (e instanceof S1Error) return null; // unknown email / error → never reveal which emails exist
    throw e; // SoftOne unreachable → surfaces to the user as «δεν είναι διαθέσιμη»
  }
}

/**
 * SEAM 2 — SMTP pending. For now it just logs the reset link to the server console so the flow can be tested
 * end to end; swap this body for the real transport once SMTP is connected. TEST-ONLY: the link carries a live
 * reset token — do not leave this logging in production.
 */
async function sendResetEmail(email: string, link: string): Promise<void> {
  console.log(`[password-reset] reset link for ${email}: ${link}`);
}

/**
 * Step 1–2: look the email up and, if it matches an account, email a reset link.
 * Once wired this must stay quiet about unknown emails (anti-enumeration): the caller shows the same message either way.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const clientID = await mintResetClientId(email);
  if (!clientID) return; // unknown email → say nothing
  const base = process.env.APP_BASE_URL ?? "";
  const link = `${base}${RESET_PATH}?cid=${encodeURIComponent(clientID)}`;
  await sendResetEmail(email, link);
}

/**
 * Step 3 (on landing at `/reset`): is this reset token still valid? Sends only the token to `challengeResetToken`.
 * SoftOne answers success true/false; a false (or any SoftOne-level refusal) means invalid/expired → `false`.
 * Only a transport outage propagates, so a genuine outage is not misreported as a broken link.
 */
export async function isResetTokenValid(clientID: string): Promise<boolean> {
  try {
    const res = await s1.challengeResetToken(clientID);
    return res.success === true;
  } catch (e) {
    if (e instanceof S1Error) return false; // success:false → token invalid or expired
    throw e;
  }
}

/** Step 4: set the new password with the clientID from the email link — no current password. */
export async function resetPassword(clientID: string, newPassword: string): Promise<void> {
  await s1.resetPassword(clientID, newPassword);
}
