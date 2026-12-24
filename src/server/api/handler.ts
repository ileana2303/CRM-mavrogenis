import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { getSession } from "@/server/auth/session";
import type { Session } from "@/server/auth/jwt";

export const dynamic = "force-dynamic";

type Ctx = { session: Session; req: Request };

export function jsonOk<T>(data?: T, extra?: { redirect?: string; message?: string }) {
  return NextResponse.json({ ok: true as const, data, redirect: extra?.redirect, message: extra?.message });
}

export function jsonErr(error: string, status = 422) {
  return NextResponse.json({ ok: false as const, error }, { status });
}

export function unauthorized() {
  return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
}

export function upstream(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  console.error("[api]", msg, e);
  return NextResponse.json({ error: msg }, { status: 502 });
}

/** Authenticated GET/POST handler with optional JSON body parse. */
export function withApi<TBody>(
  fn: (ctx: Ctx & { body: TBody }) => Promise<Response>,
  opts?: { parse?: ZodType<TBody> },
) {
  return async (req: Request, routeCtx?: { params?: Promise<Record<string, string>> }) => {
    const session = await getSession();
    if (!session) return unauthorized();
    let body = undefined as TBody;
    if (opts?.parse && req.method !== "GET" && req.method !== "HEAD") {
      let raw: unknown;
      try {
        raw = await req.json();
      } catch {
        return jsonErr("Invalid JSON body", 400);
      }
      const parsed = opts.parse.safeParse(raw);
      if (!parsed.success) return jsonErr(parsed.error.message, 400);
      body = parsed.data;
    }
    try {
      if (routeCtx?.params) await routeCtx.params;
      return await fn({ session, req, body: body as TBody });
    } catch (e) {
      return upstream(e);
    }
  };
}

export async function routeParams<P extends Record<string, string>>(params: Promise<P>): Promise<P> {
  return params;
}

export async function requireApiSession(): Promise<{ session: Session } | Response> {
  const session = await getSession();
  if (!session) return unauthorized();
  return { session };
}