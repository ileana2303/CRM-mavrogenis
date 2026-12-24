/**
 * Domain model of the Sales CRM.
 * These types are the contract between the UI/services and any data provider
 * (local JSON store today, SoftOne web services later – see docs/SOFTONE-SPEC.md).
 * Dates are ISO strings: "YYYY-MM-DD" for dates, full ISO 8601 for timestamps.
 */

export type Role = "SALESPERSON" | "MANAGER" | "SUPPORT";

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  fullName: string;
  role: Role;
  /** SoftOne SALESMAN code (role SALESPERSON) */
  salesPersonCode?: string;
  managerId?: string;
}

export type ActivityType = "PRIVATE" | "PUBLIC";
export type DoctorRank = "RESIDENT" | "CURATOR" | "DIRECTOR" | "PROFESSOR";

export interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
  mobile: string;
  email: string;
  activityType?: ActivityType;
  clinicAddress: string;
  city: string;
  postalCode: string;
  /** Linked hospitals (SoftOne detail CCCTRDTRDR: TRDREL = the hospital's TRDR) */
  hospitals: HospitalRef[];
  afm: string;
  rank?: DoctorRank;
  /** TRDR.SALESMAN = a PRSN id ("" = none); name from api.crm.customers/getData salesman_prsn_name(2) */
  salesmanId: string;
  salesmanName?: string;
  /** SoftOne TRDR id once synced */
  softoneTrdr?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Hospital {
  id: string;
  code?: string;
  name: string;
}

export interface HospitalRef extends Hospital {
  /** SoftOne detail line number (needed to update/delete the link) */
  lineNo?: number;
}

export interface ConsentChannels {
  email: boolean;
  sms: boolean;
  phone: boolean;
  viber: boolean;
}

export interface Consent {
  id: string;
  doctorId: string;
  signerName: string;
  /** PNG data URL */
  signaturePng: string;
  /** absent = not stored in SoftOne (the signature files carry no channels) – never shown as «Όχι» */
  channels?: ConsentChannels;
  signedAt: string;
  /** PRSN who saved it; absent = SoftOne does not record it on the signature file */
  byUserId?: string;
}

export type EquipmentCategory =
  | "OCT"
  | "PERIMETER"
  | "BIOMETER"
  | "TOPOGRAPHER"
  | "SLIT_LAMP"
  | "LENSMETER"
  | "FUNDUS_CAMERA"
  | "LASER"
  | "MICROSCOPE"
  | "OTHER";

export interface Equipment {
  id: string;
  doctorId: string;
  /** display name of the category (SoftOne machine category; legacy local rows hold an EquipmentCategory code) */
  category: string;
  manufacturer: string;
  model: string;
  /** SoftOne ids from api.crm/bootstrap → machine.{categories,marks,models} */
  categoryId?: string;
  markId?: string;
  modelId?: string;
  /** SoftOne detail LINENUM of the machine row (absent on new rows) */
  lineNum?: number;
  purchaseYear: number | null;
  serviceContract: boolean;
  serialNumber?: string;
  /** machine price (€) – CCCTRDMACHINES `price`; null when not set */
  price?: number | null;
}

/** One row of a machine master list (api.crm/bootstrap → machine.*). */
export interface MachineRef {
  id: string;
  code: string;
  name: string;
  /** models only: the mark (brand) they belong to, when SoftOne provides it */
  markId?: string;
}

/** which equipment list a «+ Νέα …» adds to → api.crm/setMachineCategories | setMachineMarks | setMachineModels */
export type MachineListKind = "category" | "mark" | "model";

export interface MachineCatalog {
  categories: MachineRef[];
  marks: MachineRef[];
  models: MachineRef[];
}

export type VisitContactMethod = "VISIT" | "PHONE" | "EMAIL";
export type VisitTopic = "GENERAL" | "EQUIPMENT" | "PROJECT" | "OFFER";
export type VisitOutcome = "NONE" | "CONTACT" | "SEND_MATERIAL" | "DEMO" | "OFFER";

export interface Visit {
  id: string;
  doctorId: string;
  userId: string;
  date: string;
  contactMethod: VisitContactMethod;
  topic: VisitTopic;
  outcome: VisitOutcome;
  nextActionDate?: string;
  comment: string;
  projectId?: string;
}

export type ProjectType = "NEW_CLINIC" | "REPLACEMENT" | "PUBLIC_TENDER";
export type ProjectStage =
  | "INTEREST"
  | "OFFER"
  | "DEMO"
  | "NEGOTIATION"
  | "WON"
  | "LOST"
  | "PARTIAL";
export type ProjectStatus = "ACTIVE" | "CLOSED";

export interface ProjectLine {
  lineNo: number;
  productCode: string;
  qty: number;
  floorPrice: number;
  discountPct: number;
  specialDiscountPct: number;
  offerPrice: number;
  // Close-out (slide 18)
  won?: boolean | null;
  competitor?: string;
  competitorModel?: string;
  competitorPrice?: number | null;
  closeComments?: string;
}

export interface Project {
  id: string;
  /** PR-YYYY-NNNN */
  code: string;
  doctorId: string;
  userId: string;
  type: ProjectType;
  title: string;
  stage: ProjectStage;
  status: ProjectStatus;
  value: number;
  lastOfferDate?: string;
  notes: string;
  createdAt: string;
  closedAt?: string;
  lines: ProjectLine[];
}

/** A doctor's project as api.crm.customers/projects returns it (SoftOne PRJC) – list only, no stage/value yet. */
export interface ProjectSummary {
  id: string;
  code: string;
  title: string;
  /** PRJC isActive: selectable in SoftOne – not open/closed (that comes from the stage) */
  active: boolean;
  /** Στάδιο (PRJC prjState); empty when the project has none */
  state: { id?: string; name?: string };
  /** Τύπος (PRJC prjCategory); empty when the project has none */
  category: { id?: string; name?: string };
  createdAt: string;
  updatedAt: string;
}

/** A list order SoftOne applies: sent as `sort: "<field> <dir>"`, e.g. "updDate desc". The CRM never re-orders. */
export interface ListSort<F extends string = string> {
  field: F;
  dir: "asc" | "desc";
}

/** Columns api.crm.customers/projects can sort on: the row keys it returns */
export const PROJECT_SORT_FIELDS = ["code", "name", "prjCategory", "prjState", "insDate", "updDate"] as const;
export type ProjectSortField = (typeof PROJECT_SORT_FIELDS)[number];
export type ProjectSort = ListSort<ProjectSortField>;

/** Columns api.crm.offers/list can sort on: the row keys it returns */
export const OFFER_SORT_FIELDS = ["trnDate", "fincode", "netAmnt", "ccccrmstatusname"] as const;
export type OfferSortField = (typeof OFFER_SORT_FIELDS)[number];
export type OfferSort = ListSort<OfferSortField>;

/** An offer linked to a project (getData PRJC _CRM_ → VOPPOFFS) */
export interface ProjectOffer {
  id: string;
  number: string;
  series: string;
  type: string;
  date: string;
  net: number;
  approved: boolean;
  cancelled: boolean;
  remarks: string;
}

/** A brand offered in a project (CCCMTRMARK, same list as the equipment «Εταιρεία») */
export type ProjectMark = Pick<MachineRef, "id" | "name">;

/** One project as getData PRJC (form _CRM_) returns it */
export interface ProjectDetail extends ProjectSummary {
  doctorId: string;
  salesman: string;
  notes: string;
  /** PRJC.CCCMTRMARKS – the brands offered, in SoftOne's order */
  marks: ProjectMark[];
  offers: ProjectOffer[];
}

/** A product found by api.crm.products/list {q} for an offer line */
export interface ProductHit {
  mtrl: string;
  code: string;
  name: string;
  price: number;
}

/**
 * One line of a new offer → SALDOC ITELINES. `price` null = SoftOne prices it. Exactly one of discount %, discount €
 * or line value drives the line; SoftOne keeps the price and works out the other two (verified with calculate).
 */
export interface NewS1OfferLine {
  mtrl: string;
  qty: number;
  price: number | null;
  discountPct: number | null;
  discountValue: number | null;
  lineValue: number | null;
}

/** SoftOne's `calculate` on an offer draft: per line (same order as sent) and document totals */
export interface OfferCalc {
  /** DISC1PRC / DISC1VAL, LINEVAL, VATAMNT per line as SoftOne computed them */
  lines: Array<{ price: number; discountPct: number; discountValue: number; lineValue: number; vat: number; vatPct: number }>;
  net: number;
  vat: number;
  total: number;
}

/** «Νέα προσφορά» inside a project → setData SALDOC form _CRM_ (owner, 2026-11-16) */
export interface NewS1Offer {
  doctorId: string;
  /** "" = an offer without a project (no PRJC) */
  projectId: string;
  comments: string;
  lines: NewS1OfferLine[];
}

/** «Νέο Project» → setData PRJC form _CRM_ (owner, 2026-11-16) */
export interface NewS1Project {
  doctorId: string;
  title: string;
  /** PRJCATEGORY id (api.crm/bootstrap prjc.prjCategory) */
  categoryId: string;
  /** PRJSTATE id (api.crm/bootstrap prjc.prjState) */
  stateId: string;
  notes: string;
  /** MTRCOMPANY ids of the companies offered → PRJC.CCCMTRMARKS "3,7,12" */
  markIds: string[];
}

/** «Επεξεργασία» of a project: the fields of «Νέο Project»; only what changed is sent */
export type ProjectEdit = Omit<NewS1Project, "doctorId">;

/** Selectable (isActive) project states / categories from api.crm/bootstrap prjc */
export interface ProjectLookups {
  states: MachineRef[];
  categories: MachineRef[];
  /** «Προσφερόμενες εταιρείες» = api.crm/bootstrap prjc.companies (MTRCOMPANY) – what PRJC.CCCMTRMARKS holds (2026-12-14) */
  companies: MachineRef[];
}

export type ProjectEventType =
  | "CREATED"
  | "OFFER_REQUESTED"
  | "OFFER_SENT"
  | "FOLLOW_UP"
  | "REVISION"
  | "CLOSED"
  | "COMMENT";

export interface ProjectEvent {
  id: string;
  projectId: string;
  date: string;
  type: ProjectEventType;
  title: string;
  description: string;
  userId: string;
}

export interface OfferLine {
  lineNo: number;
  productCode: string;
  qty: number;
  floorPrice: number;
  prevPrice?: number | null;
  discountPct: number;
  specialDiscountPct: number;
  offerPrice: number;
}

export type OfferStatus = "REQUESTED" | "PRICED" | "SENT";
export type OfferClosed = "YES" | "NO" | "PARTIAL";

export interface Offer {
  id: string;
  projectId: string;
  doctorId: string;
  /** Q-YYYY-NNNN (same sequence as the project) */
  number: string;
  version: number;
  date: string;
  title: string;
  status: OfferStatus;
  /** CCCCRMSTATUSNAME as SoftOne sends it; absent on offers that carry no CRM status */
  crmStatusName?: string;
  total: number;
  revisionReason?: string;
  closed?: OfferClosed;
  requestedBy: string;
  requestedAt: string;
  answeredBy?: string;
  answeredAt?: string;
  /** Set when the salesperson has seen the priced offer */
  acknowledgedAt?: string;
  supportNotes?: string;
  lines: OfferLine[];
}

export type FollowUpContactMethod = "PHONE" | "VISIT" | "EMAIL" | "ONLINE";
export type FollowUpResult = "POSITIVE" | "NEGATIVE" | "WAITING" | "NO_ANSWER";
export type NextAction = "FOLLOWUP" | "DEMO" | "SEND_MATERIAL" | "OTHER" | "NONE";

export interface FollowUp {
  id: string;
  projectId: string;
  date: string;
  contactMethod: FollowUpContactMethod;
  result: FollowUpResult;
  comment: string;
  nextAction: NextAction;
  nextActionDate?: string;
  userId: string;
}

export type TaskStatus = "OPEN" | "DONE";
export type TaskSource = "MANUAL" | "VISIT" | "FOLLOW_UP" | "OFFER_REQUEST";

export interface Task {
  id: string;
  doctorId: string;
  projectId?: string;
  /** PRJC name/code as getPendings returns them (prjc_prjc_name / prjc_prjc_code) */
  projectName?: string;
  projectCode?: string;
  /** which SoftOne action it is – getPendings returns tasks, calls, emails and meetings (2026-11-19). Absent = TASK. */
  kind?: ActionKind;
  series?: string;
  /** "hh:mm" (Athens) for scheduled calls/emails/meetings (FROMDATE); tasks have only a due date */
  time?: string;
  /** meetings: "hh:mm" end (FINALDATE) when it is later the same day – the calendar block's length */
  endTime?: string;
  /** whose item it is (ACTPRSN) – a customer's list shows every salesperson's items */
  ownerName?: string;
  /** on create: ACTPRSN to assign it to; absent = the logged-in salesperson */
  ownerId?: string;
  /** on create: TRNDATE (ημ/νία καταχώρησης) "yyyy-mm-dd"; absent = today */
  trnDate?: string;
  /** customer name/code from the row – the cross-customer «Η μέρα μου» list shows them */
  doctorName?: string;
  doctorCode?: string;
  userId: string;
  title: string;
  dueDate: string;
  status: TaskStatus;
  doneAt?: string;
  source: TaskSource;
}

/**
 * «Επεξεργασία» of a pending item – only the fields that changed are sent (header delta on its own object).
 * TASK: `date` → DUEDATE. CALL/EMAIL/MEETING: `date` + `time` → FROMDATE "yyyy-mm-dd hh:mm".
 */
export interface TaskEdit {
  title?: string;
  date?: string;
  time?: string;
  /** ACTPRSN */
  ownerId?: string;
  /** PRJC; null = remove the link */
  projectId?: string | null;
}

/**
 * One step of a timeline, newest first (checked 2026-11-19):
 *   api.crm.actions/getTimeline {soaction} – the SOACTIONS chain of an action
 *   api.crm.projects/getTimeline {prjc}    – everything on a project (actions + offers)
 */
export type TimelineKind = "TASK" | "CALL" | "EMAIL" | "MEETING" | "OFFER" | "OTHER";
export interface TimelineEntry {
  id: string;
  kind: TimelineKind;
  /** SoftOne's own name for the document type (fprms) when it sends one; else the UI names it from `kind` */
  label?: string;
  /** SoftOne document code, e.g. ΕΚΚΡ000005 */
  code: string;
  /** ACTSTATUS 0–6 on CRM actions (getTimeline actions + the SOACTIONS chain) */
  status?: number;
  crmStatus?: string;
  crmStatusName?: string;
  salesmanName?: string;
  /** PRJC link when SoftOne sends it on getTimeline rows */
  projectId?: string;
  projectName?: string;
  projectCode?: string;
  /** ISO instant (Athens wall-clock converted) */
  at: string;
  fromDate?: string;
  finalDate?: string;
  comments: string;
  /** document amount (offers) */
  amount?: number;
  /** what `amount` is: the project timeline sends the net value, the customer timeline the total (his design, 2026-11-19) */
  amountBasis?: "NET" | "TOTAL";
  /** SALDOC FINDOC when `kind` is OFFER (emporiko row on getTimeline) */
  findoc?: string;
  /** action history only: the item itself when the logged-in salesperson may edit / delete it */
  task?: Task;
}

/** `api.crm.projects/search` — CRM action vs sales document (CRM_TIMELINE). */
export type TimelineSearchUnit = "emporiko" | "crm";

export interface TimelineSearchLineItem {
  linenum: number;
  mtrl?: number;
  itemCode: string;
  itemName: string;
  itemDescription?: string;
  qty: number;
  price: number;
  lineval: number;
}

/** One row from timeline search (list or detail). Amounts are parsed numbers. */
export interface TimelineSearchHit {
  unit: TimelineSearchUnit;
  id: string;
  findoc?: string;
  soaction?: string;
  trdr: string;
  trdrCode?: string;
  trdrName?: string;
  prjc?: string;
  prjcCode?: string;
  prjcName?: string;
  category?: string;
  typeName?: string;
  seriesName?: string;
  /** ISO instant */
  at: string;
  code: string;
  prjAmount?: number;
  docTotal?: number;
  salesman?: string;
  salesmanName?: string;
  comments?: string;
  remarks?: string;
  actStatus?: number;
  actStatusName?: string;
  actStage?: string;
  fromDate?: string;
  finalDate?: string;
  /** emporiko icon code 1–5 */
  image?: string;
  items?: TimelineSearchLineItem[];
}

export interface TimelineSearchPage {
  rows: TimelineSearchHit[];
  page: number;
  pageSize: number;
  totalCount: number;
}

/** A salesperson an action can be assigned to (ACTPRSN) – api.crm/bootstrap `prsns` (2026-11-23) */
export interface Salesperson {
  id: string;
  code: string;
  /** «ΑΔΑΜΑΝΤΙΑ ΜΗΝΑ» */
  name: string;
}

/** «Καταγραφή κλήσης»: a call that already happened → SOCALL, ACTSTATUS 3 */
export interface NewCallLog {
  doctorId: string;
  /** when the call was placed – Athens wall-clock "yyyy-mm-dd hh:mm" */
  at: string;
  comments: string;
  /** TRNDATE (ημ/νία καταχώρησης) "yyyy-mm-dd"; absent = today */
  trnDate?: string;
}

/** «Επόμενη ενέργεια» after an Εκκρεμότητα: SOCALL / SOEMAIL / SOMEETING (series per kind, his mapping 2026-11-19). */
export type NextActionKind = "CALL" | "EMAIL" | "MEETING";
/** An action in SoftOne: SOTASK / SOCALL / SOEMAIL / SOMEETING */
export type ActionKind = "TASK" | NextActionKind;
export const NEXT_ACTION_KINDS: readonly NextActionKind[] = ["CALL", "EMAIL", "MEETING"];
export interface NewNextAction {
  kind: NextActionKind;
  doctorId: string;
  /** SOACTION of the Εκκρεμότητα this follows → SOACTION.SOACTIONS of the new action */
  fromTaskId: string;
  /** PRJC of the Εκκρεμότητα, carried to the new action */
  projectId?: string;
  /** ACTPRSN – who the new action is for; absent = the logged-in salesperson */
  ownerId?: string;
  /** on create: TRNDATE (ημ/νία καταχώρησης) "yyyy-mm-dd"; absent = today */
  trnDate?: string;
  /** Athens wall-clock "yyyy-mm-dd hh:mm" */
  at: string;
  comments: string;
}

export interface CheckIn {
  id: string;
  doctorId: string;
  userId: string;
  arrivedAt: string;
  departedAt?: string;
  arriveLat?: number;
  arriveLng?: number;
  departLat?: number;
  departLng?: number;
  /** SoftOne SOACTION id (SOMEETING series 2001) when the arrival was sent to SoftOne */
  s1Id?: string;
  /** «Τι έγινε στην επίσκεψη» – written with the departure into the same SOMEETING's COMMENTS (his choice, 2026-11-19) */
  notes?: string;
}

export interface Product {
  code: string;
  name: string;
  floorPrice: number;
  category: EquipmentCategory;
}

/** Yearly figures per doctor (turnover will come from SoftOne). */
export interface DoctorYearStat {
  doctorId: string;
  year: number;
  offersValue: number;
  turnover: number;
  visits: number;
}

export interface Target {
  userId: string;
  year: number;
  /** 0 = whole year */
  month: number;
  amount: number;
}

/** Invoiced turnover per salesperson per month (will come from SoftOne). */
export interface SalesTurnover {
  userId: string;
  year: number;
  month: number;
  amount: number;
}

// ---- Derived / view types -------------------------------------------------

export type TaskStatusView = "OPEN" | "OVERDUE" | "DONE";

export interface KpiPeriod {
  year: number;
  /** 0 = whole year */
  month: number;
}

export interface Kpis {
  target: number;
  turnover: number;
  coveragePct: number;
  uniqueDoctors: number;
  totalVisits: number;
  doctorsWithNewProject: number;
  winRatePct: number;
  wonProjects: number;
  closedProjects: number;
}

export interface DailyReportItem {
  kind: "APPOINTMENT" | "OFFER_FOLLOWUP" | "OVERDUE" | "PENDING_OFFER";
  date: string;
  doctorId: string;
  doctorName: string;
  projectId?: string;
  title: string;
  href: string;
}

export interface DailyReport {
  appointments: DailyReportItem[];
  offerFollowUps: DailyReportItem[];
  overdue: DailyReportItem[];
  pendingOffers: DailyReportItem[];
}
