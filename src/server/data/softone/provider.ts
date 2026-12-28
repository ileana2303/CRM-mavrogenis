/**
 * SoftOne adapter. Implemented against the JS endpoints that exist today (docs/SOFTONE-API.md);
 * every other method throws NotImplemented so misconfiguration is loud.
 *
 * The per-user SoftOne clientID is taken from the CRM session cookie (login is per user).
 */
import { redirect } from "next/navigation";
import { getSession } from "../../auth/session";
import type { CheckIn, Doctor, MachineCatalog, MachineListKind, MachineRef, Salesperson, ProjectSummary, Task, TaskEdit, User } from "../../domain/types";
import type { DataProvider, DoctorSearch, TimelineSearchQuery } from "../provider";
import { S1Client, S1Error, s1ConfigFromEnv, type S1Envelope } from "./client";
import { passEnvelope, passJsResponse, passPayload } from "./pass-through";
import { sortParam } from "@/lib/sort";
import { CRM_FORM, arrivalToSetData, departureToSetData, doctorToSetData, rowToCheckIn, rowToConsent, rowToTask, taskPatchToSetData, taskEditToSetData, taskToSetData, NEXT_ACTION_OBJECT, ACTION_OBJECT, nextActionToSetData, callLogToSetData, rowToTimelineEntry, rowToDocTimelineEntry, rowToTimelineSearchHit, offerRowToTimelineSearchHit, type S1TimelineRow, type S1TimelineSearchRow, type S1PendingArrivalRow, type S1PendingRow, doctorUpdateDelta, rowToDoctor, rowToEquipment, rowToHospital, machinesToSetData, rowToOffer, rowToProduct, type S1CustomerRow, type S1HospitalRow, type S1ProjectRow, rowToProjectSummary, projectToSetData, projectEditToSetData, prjcToDetail, projectOfferToSetData, calcToOffer, saldocOfferHeaderFromGetData, type SaldocOfferHeader, type S1OfferRow, type S1ProductRow, dashboardToReport, type S1DashboardResponse } from "./mappers";

class NotImplemented extends Error {
  constructor(what: string) {
    super(`SoftOneProvider.${what}: the SoftOne endpoint is not built yet (see docs/SOFTONE-API.md)`);
  }
}
const todo = (what: string) => async (): Promise<never> => {
  throw new NotImplemented(what);
};

export const s1 = new S1Client(s1ConfigFromEnv());
const offerSeries = () => Number(process.env.S1_OFFER_SERIES ?? 7015);
const offerFprms = () => (process.env.S1_OFFER_FPRMS ? Number(process.env.S1_OFFER_FPRMS) : undefined);
const offerTfprms = () => (process.env.S1_OFFER_TFPRMS ? Number(process.env.S1_OFFER_TFPRMS) : undefined);

/** SALDOC header for a new FINDOC: SoftOne needs FPRMS/TFPRMS on calculate without `key`. */
async function resolveSaldocOfferHeader(cid: string, templateFindoc?: string): Promise<{ series: number; header: SaldocOfferHeader }> {
  const configuredSeries = offerSeries();
  if (templateFindoc && /^\d+$/.test(templateFindoc)) {
    const res = await s1.getData(cid, "SALDOC", Number(templateFindoc), undefined, CRM_FORM);
    const picked = saldocOfferHeaderFromGetData(res.data?.SALDOC?.[0] ?? {});
    const header: SaldocOfferHeader = {};
    if (picked.fprms != null) header.fprms = picked.fprms;
    if (picked.tfprms != null) header.tfprms = picked.tfprms;
    if (header.fprms != null && header.tfprms != null) {
      return { series: picked.series ?? configuredSeries, header };
    }
  }
  try {
    const res = await s1.getData(cid, "SALDOC", 0, `SERIES;${configuredSeries}`, CRM_FORM);
    const picked = saldocOfferHeaderFromGetData(res.data?.SALDOC?.[0] ?? {});
    if (picked.fprms != null && picked.tfprms != null) {
      return { series: configuredSeries, header: { fprms: picked.fprms, tfprms: picked.tfprms } };
    }
  } catch {
    // locateinfo defaults are optional — fall back to env overrides
  }
  const fprms = offerFprms();
  const tfprms = offerTfprms();
  if (fprms != null && tfprms != null) return { series: configuredSeries, header: { fprms, tfprms } };
  return { series: configuredSeries, header: {} };
}
const arrivalSeries = () => Number(process.env.S1_ARRIVAL_SERIES ?? 2001);
const taskSeries = () => Number(process.env.S1_TASK_SERIES ?? 3000);
const nextActionSeries = {
  CALL: () => Number(process.env.S1_CALL_SERIES ?? 1000),
  EMAIL: () => Number(process.env.S1_EMAIL_SERIES ?? 1003),
  MEETING: () => Number(process.env.S1_MEETING_SERIES ?? 2003),
};
/** statuses shown in the CRM: everything except 4 Ακυρώθηκε */
const TASK_STATUSES = "0,1,2,3,5,6";
/** not done, not cancelled */
const OPEN_STATUSES = "0,1,2,5,6";
const pendingSeries = () => ({ arrival: arrivalSeries(), email: nextActionSeries.EMAIL() });

async function clientId(): Promise<string> {
  const s = await getSession();
  if (!s?.s1ClientId) redirect("/login?expired=1");
  return s.s1ClientId;
}

/** PRSN of the logged-in SoftOne user (api.crm/me) – the salesman identity for ACTPRSN. */
async function sessionPrsn(): Promise<string> {
  const s = await getSession();
  const prsn = s?.s1Prsn ?? s?.userId;
  if (!prsn) redirect("/login?expired=1");
  return prsn;
}

/** Runs a JS call; an expired SoftOne session sends the user back to login. */
async function js<T>(script: string, fn: string, params: Record<string, unknown>) {
  const cid = await clientId();
  try {
    return await s1.js<T>(cid, script, fn, params);
  } catch (e) {
    if (e instanceof S1Error && /login|credentials|clientid/i.test(e.message)) redirect("/login?expired=1");
    throw e;
  }
}

async function customerGetData(id: string) {
  if (!/^\d+$/.test(id)) return passEnvelope<S1CustomerRow[]>({ success: true, data: [] });
  try {
    const res = await js<S1CustomerRow[]>("api.crm.customers", "getData", { trdr: Number(id) });
    return passEnvelope(res);
  } catch (e) {
    if (e instanceof S1Error && /no data/i.test(e.message)) return passEnvelope<S1CustomerRow[]>({ success: true, data: [] });
    throw e;
  }
}

/** Single doctor – read only through the owner's endpoint api.crm.customers/getData. */
async function customerById(id: string): Promise<Doctor | null> {
  const res = await customerGetData(id);
  const row = res.data?.[0];
  return row ? rowToDoctor(row as unknown as S1CustomerRow) : null;
}

/** api.crm/bootstrap master row: { id, code, name, isActive, mark? } */
type S1MasterRow = { id: string | number; code?: string; name?: string; isActive?: string | number; mark?: string | number; markId?: string | number };
/**
 * api.crm/set… {name, …} → { success, id, code?, name, existing? }: adds to a bootstrap list; an existing name
 * (case-insensitive) is returned, not duplicated.
 */
async function createBootstrapRef(fn: string, params: Record<string, unknown>): Promise<{ ref: MachineRef; existing: boolean }> {
  const res = (await js<never>("api.crm", fn, params)) as unknown as { id?: number | string; code?: string; name?: string; existing?: boolean };
  if (res.id === undefined || res.id === null || res.id === "") throw new Error(`api.crm/${fn}: no id in the answer: ${JSON.stringify(res).slice(0, 200)}`);
  return { ref: { id: String(res.id), code: String(res.code ?? res.id), name: res.name ?? String(params.name ?? "") }, existing: !!res.existing };
}

/** every row as a ref, selectable or not – for naming ids already stored */
const allRefs = (rows: S1MasterRow[] | undefined): MachineRef[] => (rows ?? []).map((r) => ({ id: String(r.id), code: String(r.code ?? r.id), name: r.name ?? "" }));
/** selectable rows as refs; sorted by name unless `keepOrder` (a pipeline like prjState keeps SoftOne's order) */
const toRefs = (rows: S1MasterRow[] | undefined, keepOrder = false): MachineRef[] =>
  (rows ?? [])
    .filter((r) => String(r.isActive ?? "1") !== "0")
    .map((r) => {
      const mark = r.markId ?? r.mark;
      return { id: String(r.id), code: String(r.code ?? r.id), name: r.name ?? "", ...(mark !== undefined && mark !== null && mark !== "" ? { markId: String(mark) } : {}) };
    })
    .sort((a, b) => (keepOrder ? 0 : a.name.localeCompare(b.name, "el")));

// api.crm/bootstrap: master lists (machine catalog, project states / categories, …)
type S1Bootstrap = {
  machine?: { categories?: S1MasterRow[]; marks?: S1MasterRow[]; models?: S1MasterRow[] };
  /** companies = MTRCOMPANY, the brands a project offers (PRJC.CCCMTRMARKS), owner 2026-12-14 */
  prjc?: { prjState?: S1MasterRow[]; prjCategory?: S1MasterRow[]; companies?: S1MasterRow[] };
  /** salespeople for ACTPRSN (owner, 2026-11-23): { prsn, code, name (first), name2 (surname) } */
  prsns?: Array<{ prsn: string | number; code?: string; name?: string; name2?: string }>;
};
async function bootstrap(): Promise<S1Bootstrap> {
  return (await js<never>("api.crm", "bootstrap", {})) as unknown as S1Bootstrap;
}
/** id → name for every row, inactive included: an old project may still point at a retired state */
const nameById = (rows: S1MasterRow[] | undefined) => new Map((rows ?? []).map((r) => [String(r.id), r.name ?? ""]));

export const softOneProvider: DataProvider = {
  name: "softone",

  users: {
    // Users are authenticated by SoftOne itself (auth-service → s1.login + api.crm/me).
    findByUsername: todo("users.findByUsername"),
    // no single-user endpoint: api.crm/users is small, so look the PRSN up in it
    async findById(id) {
      return (await softOneProvider.users.list()).find((u) => u.id === id) ?? null;
    },
    // api.crm/users → PRSN rows { prsn, name, crmRole, manager, isActive }; the PRSN id is the user id in the CRM
    async list(): Promise<User[]> {
      const res = await js<Array<{ prsn: string | number; name?: string; crmRole?: number | string; manager?: string | number; isActive?: string | number }>>("api.crm", "users", {});
      return (res.data ?? [])
        .filter((u) => String(u.isActive ?? "1") !== "0")
        .map((u) => ({
          id: String(u.prsn),
          username: "",
          passwordHash: "",
          fullName: u.name ?? "",
          role: String(u.crmRole) === "2" ? "MANAGER" : String(u.crmRole) === "3" ? "SUPPORT" : "SALESPERSON",
          salesPersonCode: String(u.prsn),
          managerId: u.manager !== undefined && u.manager !== null ? String(u.manager) : undefined,
        }));
    },
  },

  doctors: {
    getData: customerGetData,
    async timelineEnvelope(doctorId) {
      if (!/^\d+$/.test(doctorId)) throw new Error(`Μη έγκυρος πελάτης: ${doctorId}`);
      const res = await js<S1TimelineRow[]>("api.crm.customers", "getTimeline", { trdr: Number(doctorId) });
      return passEnvelope(res);
    },
    async timeline(doctorId) {
      const env = await softOneProvider.doctors.timelineEnvelope(doctorId);
      return (env.data ?? []).map((r) => rowToDocTimelineEntry(r as unknown as S1TimelineRow, "TOTAL"));
    },
    async searchEnvelope(q: DoctorSearch) {
      const params: Record<string, unknown> = { page: 1, pageSize: 60 };
      if (q.q?.trim()) params.q = q.q.trim();
      const name = [q.lastName, q.firstName].filter((s) => s && s.trim()).join(" ");
      if (name) params.name = name;
      if (q.afm?.trim()) params.afm = q.afm.trim();
      if (q.mobile?.trim()) params.mobilePhone = q.mobile.trim();
      if (!params.q && !params.name && !params.afm && !params.mobilePhone) return passEnvelope<S1CustomerRow[]>({ success: true, data: [] });
      const res = await js<S1CustomerRow[]>("api.crm.customers", "list", params);
      return passEnvelope(res);
    },
    async search(q: DoctorSearch) {
      // every customer (SODTYPE 13): no isDoctor filter – his decision 2026-11-29
      const params: Record<string, unknown> = { page: 1, pageSize: 60 };
      // api.crm.customers/list filters: name (NAME LIKE), afm, mobilePhone (TRDEXTRA.VARCHAR03), phone02
      // simple search: q over all fields (owner's endpoint, 2026-11-10); the separate fields stay as a fallback
      if (q.q?.trim()) params.q = q.q.trim();
      const name = [q.lastName, q.firstName].filter((s) => s && s.trim()).join(" ");
      if (name) params.name = name;
      if (q.afm?.trim()) params.afm = q.afm.trim();
      if (q.mobile?.trim()) params.mobilePhone = q.mobile.trim();
      const env = await softOneProvider.doctors.searchEnvelope(q);
      return (env.data ?? []).map((r) => rowToDoctor(r as unknown as S1CustomerRow));
    },
    findById: customerById,
    async findByIds(ids) {
      // at most 4 getData calls in flight – a full parallel burst makes SoftOne answer HTTP 503
      const queue = [...new Set(ids)];
      const out: Doctor[] = [];
      const worker = async () => {
        for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
          const d = await customerById(id);
          if (d) out.push(d);
        }
      };
      await Promise.all(Array.from({ length: Math.min(4, queue.length) }, worker));
      return out;
    },
    // Create/update go through the standard CUSTOMER object (setData) – decided 2026-10-25.
    async create(d) {
      const cid = await clientId();
      const session = await getSession();
      const payload = doctorToSetData(d);
      if (session?.s1Salesman) payload.CUSTOMER[0].SALESMAN = Number(session.s1Salesman); // decided 2026-11-10: owner = logged-in PRSN
      const res = await s1.setData(cid, "CUSTOMER", payload, undefined, CRM_FORM);
      const id = String(res.id);
      return (await customerById(id)) ?? { ...d, id };
    },
    async update(id, patch) {
      const cid = await clientId();
      const current = await customerById(id);
      if (!current) throw new S1Error(`CUSTOMER ${id} not found`);
      const delta = doctorUpdateDelta(patch, current); // header delta + full detail only if the links changed
      if (Object.keys(delta).length) await s1.setData(cid, "CUSTOMER", delta, Number(id), CRM_FORM);
      return (await customerById(id)) ?? current;
    },
    // Συγκατάθεση: signature PNG → api.crm.customers/setSignature { trdr, data (base64), size, name } – decided 2026-11-10.
    // Channels (email/sms/phone/viber) have no SoftOne field yet; the hybrid provider keeps them locally.
    async saveConsent(c) {
      const base64 = c.signaturePng.replace(/^data:image\/\w+;base64,/, "");
      const size = Buffer.from(base64, "base64").length;
      await js("api.crm.customers", "setSignature", { trdr: Number(c.doctorId), data: base64, size, name: c.signerName });
      return { ...c, id: `s1-${c.doctorId}` };
    },
    // read: the `signatures` array of api.crm.customers/getData (decided 2026-11-10)
    async getConsent(doctorId) {
      const env = await customerGetData(doctorId);
      const row = env.data?.[0];
      return row ? rowToConsent(row as unknown as S1CustomerRow) : null;
    },
  },

  equipment: {
    // read: machines[] of api.crm.customers/getData (owner, 2026-11-11); names from the bootstrap catalog
    async listByDoctor(doctorId) {
      if (!/^\d+$/.test(doctorId)) return [];
      const [res, catalog] = await Promise.all([
        js<S1CustomerRow[]>("api.crm.customers", "getData", { trdr: Number(doctorId) }),
        softOneProvider.stats.machineCatalog(),
      ]);
      return (res.data?.[0]?.machines ?? []).map((m, i) => rowToEquipment(m, doctorId, i, catalog));
    },
    // write: setData CUSTOMER / _CRM_ / CCCTRDMACHINES, line deltas against what SoftOne has now
    async replaceForDoctor(doctorId, rows) {
      const cid = await clientId();
      const current = await softOneProvider.equipment.listByDoctor(doctorId);
      const payload = machinesToSetData(rows, current);
      if (payload) await s1.setData(cid, "CUSTOMER", payload, Number(doctorId), CRM_FORM);
      return softOneProvider.equipment.listByDoctor(doctorId);
    },
  },
  visits: { listByDoctor: todo("visits.listByDoctor"), listByUser: todo("visits.listByUser"), listAll: todo("visits.listAll"), create: todo("visits.create") },
  projects: {
    listByDoctor: todo("projects.listByDoctor"),
    // api.crm.customers/projects {trdr, page, pageSize} → { totalCount, data: [{ prjc, code, name, isActive, prjState, prjCategory, insDate, updDate }] }
    // prjState / prjCategory = ids into api.crm/bootstrap prjc.{prjState, prjCategory} (owner, 2026-11-16)
    async createForDoctor(p, salesmanId) {
      const cid = await clientId();
      const res = await s1.setData(cid, "PRJC", projectToSetData(p, salesmanId), undefined, CRM_FORM);
      if (!res.id) throw new S1Error("setData PRJC returned no id");
      return { id: String(res.id) };
    },
    // getData PRJC form _CRM_ key = prjc: header + VOPPOFFS (owner, 2026-11-16: "everything is there");
    // CCCMTRMARKS = MTRCOMPANY ids, names from bootstrap prjc.companies – a bootstrap failure only costs the names (#id)
    async detailEnvelope(id) {
      const cid = await clientId();
      try {
        const res = await s1.getData(cid, "PRJC", Number(id), undefined, CRM_FORM);
        return passPayload({ success: true, ...res } as S1Envelope<Record<string, Array<Record<string, string>>>>);
      } catch (e) {
        if (e instanceof S1Error && /login|credentials|clientid/i.test(e.message)) redirect("/login?expired=1");
        if (e instanceof S1Error && /no data/i.test(e.message)) return passPayload({ success: true, data: {} as Record<string, Array<Record<string, string>>> });
        throw e;
      }
    },
    async detail(id) {
      const cid = await clientId();
      try {
        const [res, companies] = await Promise.all([
          s1.getData(cid, "PRJC", Number(id), undefined, CRM_FORM),
          // every company, selectable or not: a project may name one that is no longer offered
          bootstrap().then((b) => allRefs(b.prjc?.companies), () => []),
        ]);
        return prjcToDetail(res.data ?? {}, companies);
      } catch (e) {
        if (e instanceof S1Error && /login|credentials|clientid/i.test(e.message)) redirect("/login?expired=1");
        throw e;
      }
    },
    async edit(id, edit, current) {
      if (!/^\d+$/.test(id)) throw new Error(`Μη έγκυρο project: ${id}`);
      const data = projectEditToSetData(edit, current);
      if (!data) return;
      const cid = await clientId();
      await s1.setData(cid, "PRJC", data, Number(id), CRM_FORM);
    },
    async setState(id, stateId) {
      const cid = await clientId();
      await s1.setData(cid, "PRJC", { PRJC: [{ PRJSTATE: Number(stateId) }] }, Number(id), CRM_FORM);
    },
    async remove(id) {
      if (!/^\d+$/.test(id)) throw new Error(`Μη έγκυρο project: ${id}`);
      const cid = await clientId();
      await s1.delData(cid, "PRJC", Number(id), CRM_FORM);
    },
    async summariesByDoctor(doctorId, sort) {
      const all: Record<string, unknown>[] = [];
      let last = passEnvelope<S1ProjectRow[]>({ success: true, data: [] });
      for (let page = 1; ; page++) {
        const params = {
          trdr: Number(doctorId),
          page,
          pageSize: 100,
          ...(sort ? { sort: sortParam(sort) } : {}),
        };
        const res = await js<S1ProjectRow[]>("api.crm.customers", "projects", params);
        last = passEnvelope(res);
        const rows = res.data ?? [];
        all.push(...(last.data ?? []));
        if (rows.length === 0 || all.length >= Number(res.totalCount ?? 0)) return passEnvelope({ ...res, data: all });
      }
    },
    async timelineEnvelope(projectId) {
      if (!/^\d+$/.test(projectId)) throw new Error(`Μη έγκυρο project: ${projectId}`);
      const res = await js<S1TimelineRow[]>("api.crm.projects", "getTimeline", { prjc: Number(projectId) });
      return passEnvelope(res);
    },
    async timeline(projectId) {
      const env = await softOneProvider.projects.timelineEnvelope(projectId);
      return (env.data ?? []).map((r) => rowToDocTimelineEntry(r as unknown as S1TimelineRow, "NET"));
    },
    async searchEnvelope(params: TimelineSearchQuery) {
      const body: Record<string, unknown> = {
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 30,
        withItems: params.withItems ?? false,
      };
      if (params.q1?.trim()) body.q1 = params.q1.trim();
      if (params.q2?.trim()) body.q2 = params.q2.trim();
      if (params.dateFrom?.trim()) body.dateFrom = params.dateFrom.trim();
      if (params.dateTo?.trim()) body.dateTo = params.dateTo.trim();
      if (params.findoc !== undefined) body.findoc = params.findoc;
      if (params.unit) body.unit = params.unit;
      if (params.id !== undefined) body.id = params.id;
      const res = await js<S1TimelineSearchRow[]>("api.crm.projects", "search", body);
      return passEnvelope(res);
    },
    async search(params: TimelineSearchQuery) {
      const env = await softOneProvider.projects.searchEnvelope(params);
      const rows = (env.data ?? []).map((r) => rowToTimelineSearchHit(r as unknown as S1TimelineSearchRow));
      return {
        rows,
        page: Number(env.page ?? params.page ?? 1),
        pageSize: Number(env.pageSize ?? params.pageSize ?? 30),
        totalCount: Number(env.totalCount ?? rows.length),
      };
    },
    listByUser: todo("projects.listByUser"),
    listAll: todo("projects.listAll"),
    findById: todo("projects.findById"),
    create: todo("projects.create"),
    update: todo("projects.update"),
    nextSequence: todo("projects.nextSequence"),
    listEvents: todo("projects.listEvents"),
    addEvent: todo("projects.addEvent"),
    listFollowUps: todo("projects.listFollowUps"),
    listFollowUpsByUser: todo("projects.listFollowUpsByUser"),
    addFollowUp: todo("projects.addFollowUp"),
  },
  offers: {
    // Decided 2026-11-10: the doctor's tab shows offers of ALL series (read); the CRM writes only to series 7015.
    // With a sort SoftOne orders (before the 200-row page) and the CRM keeps that order; without one, newest first as before.
    async listByDoctor(doctorId, sort) {
      const params = { trdr: Number(doctorId), page: 1, pageSize: 200, ...(sort ? { sort: sortParam(sort) } : {}) };
      const res = await js<S1OfferRow[]>("api.crm.offers", "list", params);
      if (sort) return passEnvelope(res);
      const data = [...(res.data ?? [])].sort((a, b) =>
        String(b.trnDate ?? b.insDate ?? "").localeCompare(String(a.trnDate ?? a.insDate ?? "")),
      );
      return passEnvelope({ ...res, data });
    },
    async createForProject(o, salesmanId) {
      const cid = await clientId();
      const { series, header } = await resolveSaldocOfferHeader(cid);
      const res = await s1.setData(cid, "SALDOC", projectOfferToSetData(o, series, salesmanId, header), undefined, CRM_FORM);
      if (!res.id) throw new S1Error("setData SALDOC returned no id");
      return { id: String(res.id) };
    },
    async calculateForProject(o, salesmanId, findoc, headerTemplateFindoc) {
      const cid = await clientId();
      const key = findoc && /^\d+$/.test(findoc) ? Number(findoc) : undefined;
      let series = offerSeries();
      let header: SaldocOfferHeader = {};
      if (!key) {
        const resolved = await resolveSaldocOfferHeader(cid, headerTemplateFindoc);
        series = resolved.series;
        header = resolved.header;
      }
      const res = await s1.calculate(cid, "SALDOC", projectOfferToSetData(o, series, salesmanId, header), CRM_FORM, key);
      return calcToOffer(res.data ?? {}, o.lines.length);
    },
    async updateForProject(findoc, o, salesmanId) {
      const cid = await clientId();
      await s1.setData(cid, "SALDOC", projectOfferToSetData(o, offerSeries(), salesmanId), Number(findoc), CRM_FORM);
      return { id: String(findoc) };
    },
    async remove(findoc) {
      const cid = await clientId();
      await s1.delData(cid, "SALDOC", Number(findoc), CRM_FORM);
    },
    async listByProject(projectId) {
      const res = await js<S1OfferRow[]>("api.crm.offers", "list", { cccproject: Number(projectId), series: offerSeries(), page: 1, pageSize: 50 });
      return passEnvelope(res);
    },
    async listByRequester(userId) {
      const res = await js<S1OfferRow[]>("api.crm.offers", "list", { cccrequestedby: Number(userId), series: offerSeries(), page: 1, pageSize: 200 });
      return passEnvelope(res);
    },
    async listAll() {
      const res = await js<S1OfferRow[]>("api.crm.offers", "list", { series: offerSeries(), page: 1, pageSize: 500 });
      return passEnvelope(res);
    },
    async findById(id) {
      try {
        const res = await js<S1OfferRow[]>("api.crm.offers", "getData", { findoc: Number(id) });
        return passEnvelope(res);
      } catch (e) {
        if (e instanceof S1Error && /no data/i.test(e.message)) return passEnvelope({ success: true, data: [] });
        throw e;
      }
    },
    async findTimelineDocument(findoc) {
      if (!/^\d+$/.test(findoc)) return null;
      try {
        const res = await js<S1OfferRow[]>("api.crm.offers", "getData", { findoc: Number(findoc) });
        const row = res.data?.[0];
        return row ? offerRowToTimelineSearchHit(row) : null;
      } catch (e) {
        if (e instanceof S1Error && /no data/i.test(e.message)) return null;
        throw e;
      }
    },
    // setData SALDOC (series 7015) – enabled once the CCC fields exist on FINDOC/MTRLINES
    create: todo("offers.create"),
    update: todo("offers.update"),
  },
  // Εκκρεμότητες + calls/emails/meetings – api.crm.actions/getPendings (extended by him 2026-11-19)
  tasks: {
    async listByDoctor(doctorId): Promise<Task[]> {
      return (await this.pendingsByDoctor(doctorId)).tasks;
    },
    // with trdr and no prsn: every salesperson's items for the customer (his decision 2026-11-19), plus the customer's
    // projects as a top-level `projects` array – the picker for a new Εκκρεμότητα.
    async pendingsEnvelope(doctorId) {
      const res = await js<S1PendingRow[]>("api.crm.actions", "getPendings", { trdr: Number(doctorId), actStatus: TASK_STATUSES });
      return passJsResponse(res as unknown as Record<string, unknown>);
    },
    async pendingsByDoctor(doctorId) {
      const prsn = await sessionPrsn();
      const [raw, boot] = await Promise.all([softOneProvider.tasks.pendingsEnvelope(doctorId), bootstrap()]);
      const res = raw as S1Envelope<S1PendingRow[]>;
      const lookups = { states: nameById(boot.prjc?.prjState), categories: nameById(boot.prjc?.prjCategory) };
      const projectRows = (raw as { projects?: S1ProjectRow[] }).projects ?? [];
      return {
        tasks: (res.data ?? []).map((r) => rowToTask(r, doctorId, prsn, pendingSeries())).filter((t): t is Task => !!t),
        projects: projectRows.map((r) => rowToProjectSummary(r, lookups)),
      };
    },
    // without trdr: the logged-in salesperson's open items across customers, dated up to `toDate` («Η μέρα μου»)
    async listByUserEnvelope(userId, toDate) {
      const prsn = await sessionPrsn();
      const res = await js<S1PendingRow[]>("api.crm.actions", "getPendings", { prsn: Number(prsn), actStatus: OPEN_STATUSES, ...(toDate ? { toDate } : {}) });
      return passEnvelope(res);
    },
    async listByUser(userId, toDate): Promise<Task[]> {
      const env = await softOneProvider.tasks.listByUserEnvelope(userId, toDate);
      return (env.data ?? []).map((r) => rowToTask(r as unknown as S1PendingRow, "", userId, pendingSeries())).filter((t): t is Task => !!t);
    },
    // getPendings {prsn: "59,450", fromDate, finalDate} (script read 2026-12-14): prsn is an IN list; fromDate / finalDate
    // bound DUEDATE on tasks (series 3000) and FROMDATE's day on the rest, both inclusive. Not toDate: on calls / emails /
    // meetings it matches that one day only.
    async listForCalendarEnvelope(prsns, fromDate, toDate) {
      if (!prsns.length || prsns.some((p) => !/^\d+$/.test(p))) throw new Error(`Μη έγκυροι πωλητές: ${prsns.join(",")}`);
      const res = await js<S1PendingRow[]>("api.crm.actions", "getPendings", { prsn: prsns.join(","), actStatus: TASK_STATUSES, fromDate, finalDate: toDate });
      return passEnvelope(res);
    },
    async listForCalendar(prsns, fromDate, toDate) {
      const env = await softOneProvider.tasks.listForCalendarEnvelope(prsns, fromDate, toDate);
      return (env.data ?? []).map((r) => rowToTask(r as unknown as S1PendingRow, "", prsns[0], pendingSeries())).filter((t): t is Task => !!t);
    },
    async create(t) {
      const cid = await clientId();
      const prsn = await sessionPrsn();
      const res = await s1.setData(cid, "SOTASK", taskToSetData(t, t.ownerId || prsn, taskSeries()));
      return { ...t, id: String(res.id) };
    },
    // header delta on the item's own object (ACTSTATUS 3 on a SOCALL goes through SOCALL)
    async update(id, patch, kind = "TASK") {
      const cid = await clientId();
      await s1.setData(cid, ACTION_OBJECT[kind], taskPatchToSetData(patch), Number(id));
      return { id, doctorId: "", userId: "", title: "", dueDate: "", status: "OPEN", source: "MANUAL", ...patch } as Task;
    },
    async edit(id, edit: TaskEdit, kind) {
      if (!/^\d+$/.test(id)) throw new Error(`Μη έγκυρη ενέργεια: ${id}`);
      const cid = await clientId();
      await s1.setData(cid, ACTION_OBJECT[kind], taskEditToSetData(edit, kind), Number(id));
    },
    // delData on the item's own object (his choice 2026-12-14: a real delete, not ACTSTATUS 4)
    async remove(id, kind) {
      if (!/^\d+$/.test(id)) throw new Error(`Μη έγκυρη ενέργεια: ${id}`);
      const cid = await clientId();
      await s1.delData(cid, ACTION_OBJECT[kind], Number(id));
    },
    // Επόμενη ενέργεια = SOCALL 1000 / SOEMAIL 1003 / SOMEETING 2003 (his mapping 2026-11-19)
    async createNextAction(a) {
      const cid = await clientId();
      const prsn = await sessionPrsn();
      const res = await s1.setData(cid, NEXT_ACTION_OBJECT[a.kind], nextActionToSetData(a, a.ownerId || prsn, nextActionSeries[a.kind]()));
      return { id: String(res.id) };
    },
    // Καταγραφή κλήσης = a done SOCALL in the same call series (1000)
    async logCall(c) {
      const cid = await clientId();
      const prsn = await sessionPrsn();
      const res = await s1.setData(cid, "SOCALL", callLogToSetData(c, prsn, nextActionSeries.CALL()));
      return { id: String(res.id) };
    },
    async timelineEnvelope(soaction) {
      if (!/^\d+$/.test(soaction)) throw new Error(`Μη έγκυρη ενέργεια: ${soaction}`);
      const res = await js<S1TimelineRow[]>("api.crm.actions", "getTimeline", { soaction: Number(soaction) });
      return passEnvelope(res);
    },
    async timeline(soaction) {
      const env = await softOneProvider.tasks.timelineEnvelope(soaction);
      return (env.data ?? []).map((r) => rowToTimelineEntry(r as unknown as S1TimelineRow));
    },
  },
  // Άφιξη / Αναχώρηση = SOMEETING series 2001 (decided 2026-11-10): FROMDATE on arrival, FINALDATE on departure.
  checkIns: {
    async pendingArrivalsEnvelope(_userId, doctorId) {
      const prsn = await sessionPrsn();
      const res = await js<S1PendingArrivalRow[]>("api.crm.actions", "getPendingArrivals", { trdr: Number(doctorId), prsn: Number(prsn) });
      return passEnvelope(res);
    },
    async openForUser(userId, doctorId): Promise<CheckIn | null> {
      const env = await softOneProvider.checkIns.pendingArrivalsEnvelope(userId, doctorId);
      const row = env.data?.[0];
      return row ? rowToCheckIn(row as unknown as S1PendingArrivalRow, userId, doctorId) : null;
    },
    async create(c) {
      const cid = await clientId();
      const prsn = await sessionPrsn();
      const res = await s1.setData(cid, "SOMEETING", arrivalToSetData(c.doctorId, prsn, c.arrivedAt, arrivalSeries()));
      return { ...c, id: String(res.id), s1Id: String(res.id) };
    },
    async update(id, patch) {
      const cid = await clientId();
      if (patch.departedAt) await s1.setData(cid, "SOMEETING", departureToSetData(patch.departedAt, patch.notes), Number(id));
      return { id, doctorId: "", userId: "", arrivedAt: "", ...patch } as CheckIn;
    },
    // manager log: needs a list endpoint (api.crm.actions/list with series 2001) – not built yet
    list: todo("checkIns.list"),
  },
  stats: {
    async listProductsEnvelope(term) {
      const res = await js<S1ProductRow[]>("api.crm.products", "list", { q: term?.trim() || undefined, page: 1, pageSize: 200 });
      return passEnvelope(res);
    },
    async listProducts(term) {
      const env = await softOneProvider.stats.listProductsEnvelope(term);
      return (env.data ?? []).map((r) => rowToProduct(r as unknown as S1ProductRow));
    },
    async listHospitalsEnvelope(term) {
      const res = await js<S1HospitalRow[]>("api.crm", "hospitals", term?.trim() ? { q: term.trim() } : {});
      return passEnvelope(res);
    },
    // hospitals master: api.crm/hospitals → TRDR rows of the hospital category { trdr, code, name, isActive? }
    async listHospitals(term) {
      const env = await softOneProvider.stats.listHospitalsEnvelope(term);
      return (env.data ?? [])
        .filter((h) => String((h as unknown as S1HospitalRow).isActive ?? "1") !== "0")
        .map((r) => rowToHospital(r as unknown as S1HospitalRow));
    },
    // api.crm/bootstrap → machine: { categories, marks, models } (owner, 2026-11-11)
    async machineCatalogEnvelope() {
      const b = await bootstrap();
      return passJsResponse({ success: true, machine: b.machine ?? {} });
    },
    async machineCatalog() {
      const m = (await bootstrap()).machine ?? {};
      return { categories: toRefs(m.categories), marks: toRefs(m.marks), models: toRefs(m.models) };
    },
    // api.crm/setMachineCategories | setMachineMarks | setMachineModels {name, markId?} (owner, 2026-11-19) →
    // { success, id, code?, name, existing? } – an existing name (case-insensitive) is returned, not duplicated
    async createMachineRef(kind, name, markId) {
      const fn = { category: "setMachineCategories", mark: "setMachineMarks", model: "setMachineModels" }[kind];
      // no markId on the ref: setMachineModels doesn't store the company yet (it arrives via bootstrap once it does)
      return createBootstrapRef(fn, { name, ...(kind === "model" && markId ? { markId: Number(markId) } : {}) });
    },
    // api.crm/setMtrCompanies {name} – same contract as setMachineMarks (owner, 2026-12-14)
    async createProjectCompany(name) {
      return createBootstrapRef("setMtrCompanies", { name });
    },
    async salespeopleEnvelope() {
      const b = await bootstrap();
      return passJsResponse({ success: true, prsns: b.prsns ?? [] });
    },
    async salespeople() {
      const rows = (await bootstrap()).prsns ?? [];
      return rows
        .filter((r) => r.prsn !== undefined && r.prsn !== null && r.prsn !== "")
        .map((r) => ({ id: String(r.prsn), code: r.code ?? "", name: [r.name, r.name2].filter(Boolean).join(" ") || `#${r.prsn}` }))
        .sort((a, b) => a.name.localeCompare(b.name, "el"));
    },
  async projectLookupsEnvelope() {
      const b = await bootstrap();
      return passJsResponse({ success: true, prjc: b.prjc ?? {} });
    },
    // selectable (isActive = selectable in SoftOne) project states / categories for the «Νέο Project» form
    async projectLookups() {
      const prjc = (await bootstrap()).prjc ?? {};
      return { states: toRefs(prjc.prjState, true), categories: toRefs(prjc.prjCategory, true), companies: toRefs(prjc.companies) };
    },
    async searchProductsEnvelope(q, limit) {
      const res = await js<S1ProductRow[]>("api.crm.products", "list", { q: q.trim(), page: 1, pageSize: limit });
      return passEnvelope(res);
    },
    async searchProducts(q, limit) {
      const env = await softOneProvider.stats.searchProductsEnvelope(q, limit);
      const items = (env.data ?? []).map((r) => {
        const row = r as unknown as S1ProductRow;
        if (row.mtrl === undefined || row.mtrl === null || row.mtrl === "") throw new Error(`api.crm.products: row without mtrl: ${JSON.stringify(r).slice(0, 200)}`);
        const price = Number(row.floorPrice ?? row.pricew ?? 0);
        return { mtrl: String(row.mtrl), code: row.code ?? "", name: row.name ?? "", price: Number.isFinite(price) ? price : 0 };
      });
      return { total: Number(env.totalCount ?? items.length), items };
    },
    async findProduct(code) {
      const res = await js<S1ProductRow[]>("api.crm.products", "list", { code, page: 1, pageSize: 5 });
      const row = (res.data ?? []).find((r) => r.code === code) ?? res.data?.[0];
      return row ? rowToProduct(row) : null;
    },
    doctorHistory: todo("stats.doctorHistory"),
    target: todo("stats.target"),
    turnover: todo("stats.turnover"),
    // api.crm/dashboard (owner, 2026-11-12): appointments 2003, follow-ups 3001, overdue 3000, pending offers 7015
    async dailyReportEnvelope(userId, range) {
      const res = (await js<never>("api.crm", "dashboard", { prsn: Number(userId), fromDate: range.from, finalDate: range.to })) as unknown as Record<string, unknown>;
      return passJsResponse(res);
    },
    async dailyReport(userId, range) {
      const res = (await js<never>("api.crm", "dashboard", { prsn: Number(userId), fromDate: range.from, finalDate: range.to })) as unknown as S1DashboardResponse;
      return dashboardToReport(res);
    },
  },
};
