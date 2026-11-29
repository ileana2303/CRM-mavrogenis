/**
 * /api/docs is opened with a 4-digit PIN (DOCS_PIN), not with a SoftOne login. A correct PIN sets a signed cookie
 * for 12 h; the cookie carries a tag of the PIN, so changing DOCS_PIN locks every open session.
 * Node runtime only (node:crypto) – never import from middleware.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { secret } from "./jwt";

export const DOCS_PATH = "/api/docs";
const DOCS_COOKIE = "de_docs";
const MAX_AGE_SEC = 12 * 60 * 60;

const pin = () => process.env.DOCS_PIN ?? "";
export const docsPinConfigured = () => /^\d{4}$/.test(pin());
const pinTag = () => createHash("sha256").update(`de-docs:${pin()}`).digest("hex").slice(0, 16);

export function pinMatches(input: string): boolean {
  if (!docsPinConfigured() || !/^\d{4}$/.test(input)) return false;
  return timingSafeEqual(Buffer.from(input), Buffer.from(pin()));
}

export async function grantDocsAccess() {
  const token = await new SignJWT({ docs: 1, pin: pinTag() })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SEC}s`)
    .sign(secret());
  (await cookies()).set(DOCS_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: DOCS_PATH,
    maxAge: MAX_AGE_SEC,
  });
}

export async function revokeDocsAccess() {
  (await cookies()).delete({ name: DOCS_COOKIE, path: DOCS_PATH });
}

export async function hasDocsAccess(): Promise<boolean> {
  if (!docsPinConfigured()) return false;
  const token = (await cookies()).get(DOCS_COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.docs === 1 && payload.pin === pinTag();
  } catch {
    return false;
  }
}
