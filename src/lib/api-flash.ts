import { el } from "@/lib/i18n/el";

export type ApiFlashKind = "success" | "warning" | "error";

export type ApiFlashItem = { kind: ApiFlashKind; message: string };

/** Query params stripped after showing a flash toast (preserve sort, back, filters). */
export const API_FLASH_STRIP = new Set(["saved", "deleted", "stage", "task", "answered", "error", "sent", "expired", "changed"]);

function savedFlashMessage(saved: string, pathname: string): string | null {
  if (saved === "1") {
    if (pathname.includes("/projects") && !/\/projects\/\d+/.test(pathname)) return el.projects.created;
    if (pathname.includes("/support/")) return el.supportArea.answeredOk;
    return el.app.saved;
  }
  const map: Record<string, string> = {
    edit: el.projects.editSaved,
    state: el.projects.stateSaved,
    offer: el.offers.saved,
    consent: el.app.saved,
    equipment: el.app.saved,
    visit: el.visitReport.saved,
    call: el.callLog.saved,
    followup: el.app.saved,
    closed: el.projects.closed,
    sent: el.projects.requestSent,
  };
  return map[saved] ?? null;
}

/** Map redirect query params (post-mutation) to toast messages. */
export function apiFlashItems(params: URLSearchParams, pathname: string): ApiFlashItem[] {
  const out: ApiFlashItem[] = [];
  const saved = params.get("saved");
  if (saved) {
    const message = savedFlashMessage(saved, pathname);
    if (message) out.push({ kind: "success", message });
  }
  if (params.get("deleted") === "1") out.push({ kind: "success", message: el.projects.deleted });
  if (params.get("answered")) out.push({ kind: "success", message: el.supportArea.answeredOk });
  if (params.get("sent") === "1") out.push({ kind: "success", message: el.projects.requestSent });
  if (params.get("stage") === "failed") out.push({ kind: "warning", message: el.projects.offerStageFailed });
  if (params.get("task") === "failed") out.push({ kind: "warning", message: el.pending.taskCloseFailed });
  if (params.get("error") === "reason") out.push({ kind: "error", message: el.revise.reasonRequired });
  if (params.get("expired")) out.push({ kind: "warning", message: el.login.expired });
  if (params.get("changed")) out.push({ kind: "success", message: el.login.passwordChanged });
  return out;
}

export function pathnameWithoutFlashParams(pathname: string, params: URLSearchParams): string {
  const next = new URLSearchParams(params);
  for (const key of API_FLASH_STRIP) next.delete(key);
  const q = next.toString();
  return q ? `${pathname}?${q}` : pathname;
}

type ToastApi = { success: (m: string) => void; warning: (m: string) => void; error: (m: string) => void };

export function showApiFlashItems(items: ApiFlashItem[], toastApi: ToastApi) {
  for (const item of items) {
    if (item.kind === "success") toastApi.success(item.message);
    else if (item.kind === "warning") toastApi.warning(item.message);
    else toastApi.error(item.message);
  }
}