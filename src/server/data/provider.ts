/**
 * Data provider contract.
 * The UI never calls a provider directly; services (src/server/services) do.
 * Implemented by softone/ (SoftOne web services, see docs/SOFTONE-SPEC.md) – the only data source.
 */
import type { S1Envelope } from "./softone/client";

export type S1RawRow = Record<string, unknown>;
export type S1RawList = S1Envelope<S1RawRow[]>;
export type S1RawPayload = S1Envelope<unknown>;
import type {
  CheckIn,
  DailyReport,
  Hospital,
  MachineCatalog,
  Consent,
  Doctor,
  DoctorYearStat,
  Equipment,
  FollowUp,
  Offer,
  OfferSort,
  Product,
  Project,
  ProjectEvent,
  ProjectSort,
  ProjectSummary,
  ProjectDetail,
  ProjectEdit,
  NewS1Project,
  NewS1Offer,
  OfferCalc,
  ProductHit,
  ProjectLookups,
  SalesTurnover,
  Target,
  Task,
  TaskEdit,
  NewNextAction,
  NewCallLog,
  ActionKind,
  TimelineEntry,
  TimelineSearchHit,
  TimelineSearchPage,
  TimelineSearchUnit,
  MachineListKind,
  Salesperson,
  MachineRef,
  User,
  Visit,
} from "../domain/types";

export interface DoctorSearch {
  /** free text over every field (name, ΑΦΜ, κινητό, email, πόλη) – preferred */
  q?: string;
  firstName?: string;
  lastName?: string;
  afm?: string;
  mobile?: string;
}

export interface DateRange {
  from: string; // YYYY-MM-DD inclusive
  to: string; // YYYY-MM-DD inclusive
}

/** `api.crm.projects/search` — all filters optional and AND-combined. */
export interface TimelineSearchQuery {
  q1?: string;
  q2?: string;
  /** YYYY-MM-DD — same as dashboard Φίλτρα (`from` / `to` URL params) */
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
  withItems?: boolean;
  findoc?: number;
  /** CRM detail: filter by SOACTION id when findoc is absent */
  id?: number;
  unit?: TimelineSearchUnit;
}

export type NewEntity<T> = Omit<T, "id">;

export interface UsersRepo {
  findByUsername(username: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  list(): Promise<User[]>;
}

/** SoftOne JS payload that may include arrays besides `data` (e.g. getPendings `projects`). */
export type S1RawJsResponse = Record<string, unknown> & { success?: boolean; data?: unknown };

export interface DoctorsRepo {
  search(q: DoctorSearch): Promise<Doctor[]>;
  /** api.crm.customers/getData – full envelope, row unmapped */
  getData(doctorId: string): Promise<S1RawList>;
  /** api.crm.customers/list – full envelope */
  searchEnvelope(q: DoctorSearch): Promise<S1RawList>;
  /** api.crm.customers/getTimeline – full envelope */
  timelineEnvelope(doctorId: string): Promise<S1RawList>;
  findById(id: string): Promise<Doctor | null>;
  findByIds(ids: string[]): Promise<Doctor[]>;
  create(d: NewEntity<Doctor>): Promise<Doctor>;
  update(id: string, patch: Partial<Doctor>): Promise<Doctor>;
  saveConsent(c: NewEntity<Consent>): Promise<Consent>;
  getConsent(doctorId: string): Promise<Consent | null>;
  /** api.crm.customers/getTimeline {trdr}: the customer's actions and documents, newest first */
  timeline(doctorId: string): Promise<TimelineEntry[]>;
}

export interface EquipmentRepo {
  listByDoctor(doctorId: string): Promise<Equipment[]>;
  replaceForDoctor(doctorId: string, rows: NewEntity<Equipment>[]): Promise<Equipment[]>;
}

export interface VisitsRepo {
  listByDoctor(doctorId: string): Promise<Visit[]>;
  listByUser(userId: string, range?: DateRange): Promise<Visit[]>;
  listAll(range?: DateRange): Promise<Visit[]>;
  create(v: NewEntity<Visit>): Promise<Visit>;
}

export interface ProjectsRepo {
  listByDoctor(doctorId: string): Promise<Project[]>;
  /** api.crm.customers/projects {trdr, sort?} – the doctor's PRJC rows, in SoftOne's order */
  summariesByDoctor(doctorId: string, sort?: ProjectSort): Promise<S1RawList>;
  /** getData PRJC form _CRM_ – full payload unmapped */
  detailEnvelope(id: string): Promise<S1RawPayload>;
  /** api.crm.projects/getTimeline {prjc}: actions and offers on the project, newest first */
  timeline(projectId: string): Promise<TimelineEntry[]>;
  timelineEnvelope(projectId: string): Promise<S1RawList>;
  /** api.crm.projects/search — unified CRM + sales timeline (CRM_TIMELINE) */
  search(params: TimelineSearchQuery): Promise<TimelineSearchPage>;
  searchEnvelope(params: TimelineSearchQuery): Promise<S1RawList>;
  /** setData PRJC (form _CRM_) → the new PRJC id */
  createForDoctor(p: NewS1Project, salesmanId?: string): Promise<{ id: string }>;
  /** getData PRJC form _CRM_ key = prjc; null when SoftOne has no such project */
  detail(id: string): Promise<ProjectDetail | null>;
  /** setData PRJC key = prjc, form _CRM_, header delta {PRJSTATE} */
  setState(id: string, stateId: string): Promise<void>;
  /** «Επεξεργασία»: setData PRJC key, form _CRM_, with the header fields that differ from `current` (none → no call) */
  edit(id: string, edit: ProjectEdit, current: ProjectDetail): Promise<void>;
  /** «Διαγραφή»: delData PRJC key, form _CRM_ – permanent */
  remove(id: string): Promise<void>;
  listByUser(userId: string): Promise<Project[]>;
  listAll(): Promise<Project[]>;
  findById(id: string): Promise<Project | null>;
  create(p: NewEntity<Project>): Promise<Project>;
  update(id: string, patch: Partial<Project>): Promise<Project>;
  /** Next number in the yearly PR/Q sequence */
  nextSequence(year: number): Promise<number>;
  listEvents(projectId: string): Promise<ProjectEvent[]>;
  addEvent(e: NewEntity<ProjectEvent>): Promise<ProjectEvent>;
  listFollowUps(projectId: string): Promise<FollowUp[]>;
  listFollowUpsByUser(userId: string, range?: DateRange): Promise<FollowUp[]>;
  addFollowUp(f: NewEntity<FollowUp>): Promise<FollowUp>;
}

export interface OffersRepo {
  /** api.crm.offers/list {trdr, sort?}: full SoftOne envelope, rows unmapped */
  listByDoctor(doctorId: string, sort?: OfferSort): Promise<S1RawList>;
  listByProject(projectId: string): Promise<S1RawList>;
  listByRequester(userId: string): Promise<S1RawList>;
  listAll(): Promise<S1RawList>;
  findById(id: string): Promise<S1RawList>;
  /** Live offer + lines when `projects/search` (CRM_TIMELINE) has no row yet. */
  findTimelineDocument(findoc: string): Promise<TimelineSearchHit | null>;
  create(o: NewEntity<Offer>): Promise<Offer>;
  update(id: string, patch: Partial<Offer>): Promise<Offer>;
  /** setData SALDOC form _CRM_: SERIES = offer series, TRDR, PRJC, SALESMAN + ITELINES → the new FINDOC */
  createForProject(o: NewS1Offer, salesmanId: string): Promise<{ id: string }>;
  /** calculate SALDOC form _CRM_ with the same payload as createForProject – nothing is saved */
  calculateForProject(o: NewS1Offer, salesmanId: string, findoc?: string, headerTemplateFindoc?: string): Promise<OfferCalc>;
  /** setData SALDOC form _CRM_ key = findoc (editable offers only) */
  updateForProject(findoc: string, o: NewS1Offer, salesmanId: string): Promise<{ id: string }>;
  /** delData SALDOC key = findoc, form _CRM_ */
  remove(findoc: string): Promise<void>;
}

export interface TasksRepo {
  listByDoctor(doctorId: string): Promise<Task[]>;
  /** api.crm.actions/getPendings – full JS response (`data`, `projects`, …) */
  pendingsEnvelope(doctorId: string): Promise<S1RawJsResponse>;
  /** api.crm.actions/getPendings {trdr}: the tasks (`data`) and the customer's projects (top-level `projects`) in one call */
  pendingsByDoctor(doctorId: string): Promise<{ tasks: Task[]; projects: ProjectSummary[] }>;
  /** the logged-in salesperson's open items across customers, dated up to `toDate` ("yyyy-mm-dd") when given */
  listByUser(userId: string, toDate?: string): Promise<Task[]>;
  /** the calendar: these salespeople's items (open and done, not cancelled) dated fromDate..toDate ("yyyy-mm-dd") */
  listForCalendar(prsns: string[], fromDate: string, toDate: string): Promise<Task[]>;
  create(t: NewEntity<Task>): Promise<Task>;
  /** header delta on the item's own object – SOTASK unless `kind` says otherwise */
  update(id: string, patch: Partial<Task>, kind?: ActionKind): Promise<Task>;
  /** «Επεξεργασία»: header delta (COMMENTS, DUEDATE or FROMDATE, ACTPRSN, PRJC) on the item's own object */
  edit(id: string, edit: TaskEdit, kind: ActionKind): Promise<void>;
  /** «Διαγραφή»: delData on the item's own object – permanent */
  remove(id: string, kind: ActionKind): Promise<void>;
  /** «Επόμενη ενέργεια»: new SOCALL / SOEMAIL / SOMEETING for the customer → its SOACTION id */
  createNextAction(a: NewNextAction): Promise<{ id: string }>;
  /** «Καταγραφή κλήσης»: a done SOCALL in the call series → its SOACTION id */
  logCall(c: NewCallLog): Promise<{ id: string }>;
  /** api.crm.actions/getTimeline {soaction}: the chain of actions linked to it, newest first */
  timeline(soaction: string): Promise<TimelineEntry[]>;
  timelineEnvelope(soaction: string): Promise<S1RawList>;
  listByUserEnvelope(userId: string, toDate?: string): Promise<S1RawList>;
  listForCalendarEnvelope(prsns: string[], fromDate: string, toDate: string): Promise<S1RawList>;
}

export interface CheckInsRepo {
  openForUser(userId: string, doctorId: string): Promise<CheckIn | null>;
  /** api.crm.actions/getPendingArrivals – full envelope */
  pendingArrivalsEnvelope(userId: string, doctorId: string): Promise<S1RawList>;
  create(c: NewEntity<CheckIn>): Promise<CheckIn>;
  update(id: string, patch: Partial<CheckIn>): Promise<CheckIn>;
  list(range?: DateRange, userId?: string): Promise<CheckIn[]>;
}

/** Master data that will come from SoftOne (items, targets, invoiced turnover). */
export interface StatsRepo {
  listProducts(term?: string): Promise<Product[]>;
  listProductsEnvelope(term?: string): Promise<S1RawList>;
  listHospitals(term?: string): Promise<Hospital[]>;
  listHospitalsEnvelope(term?: string): Promise<S1RawList>;
  /** machine categories / marks / models for the equipment editor */
  machineCatalog(): Promise<MachineCatalog>;
  /** api.crm/bootstrap `machine` subtree, unmapped */
  machineCatalogEnvelope(): Promise<S1RawJsResponse>;
  projectLookupsEnvelope(): Promise<S1RawJsResponse>;
  salespeopleEnvelope(): Promise<S1RawJsResponse>;
  /** «+ Νέα …» in the equipment pickers: adds to a catalog list (or returns the entry of the same name) */
  createMachineRef(kind: MachineListKind, name: string, markId?: string): Promise<{ ref: MachineRef; existing: boolean }>;
  projectLookups(): Promise<ProjectLookups>;
  /** «+ Νέα εταιρεία» on a project: api.crm/setMtrCompanies {name} → the new (or same-named existing) company */
  createProjectCompany(name: string): Promise<{ ref: MachineRef; existing: boolean }>;
  /** api.crm/bootstrap `prsns` – who an action can be assigned to (ACTPRSN) */
  salespeople(): Promise<Salesperson[]>;
  /** api.crm.products/list {q}: the first `limit` matches and how many there are in all */
  searchProducts(q: string, limit: number): Promise<{ total: number; items: ProductHit[] }>;
  searchProductsEnvelope(q: string, limit: number): Promise<S1RawList>;
  findProduct(code: string): Promise<Product | null>;
  doctorHistory(doctorId: string): Promise<DoctorYearStat[]>;
  target(userId: string, year: number, month: number): Promise<Target | null>;
  turnover(userId: string, year: number, month: number): Promise<SalesTurnover[]>;
  /** Αναφορά Ημέρας of one salesperson (PRSN) – a single SoftOne call */
  dailyReport(userId: string, range: DateRange): Promise<DailyReport>;
  /** api.crm/dashboard – full response unmapped */
  dailyReportEnvelope(userId: string, range: DateRange): Promise<S1RawJsResponse>;
}

export interface DataProvider {
  readonly name: "local" | "softone";
  users: UsersRepo;
  doctors: DoctorsRepo;
  equipment: EquipmentRepo;
  visits: VisitsRepo;
  projects: ProjectsRepo;
  offers: OffersRepo;
  tasks: TasksRepo;
  checkIns: CheckInsRepo;
  stats: StatsRepo;
}
