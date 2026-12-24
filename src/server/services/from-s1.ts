/**
 * Map raw SoftOne rows to domain types for mutations and server logic.
 * REST GET handlers return {@link passEnvelope} instead — no mapping at the API boundary.
 */
import {
  rowToCheckIn,
  rowToConsent,
  rowToDoctor,
  rowToDocTimelineEntry,
  rowToEquipment,
  rowToHospital,
  rowToOffer,
  rowToProduct,
  rowToProjectSummary,
  rowToTask,
  rowToTimelineEntry,
  rowToTimelineSearchHit,
  prjcToDetail,
  dashboardToReport,
  type S1CustomerRow,
  type S1DashboardResponse,
  type S1HospitalRow,
  type S1OfferRow,
  type S1ProductRow,
  type S1ProjectRow,
  type S1TimelineRow,
} from "@/server/data/softone/mappers";
import type { MachineRef, ProjectLookups } from "@/server/domain/types";

export const fromS1 = {
  doctor: (row: S1RawRow) => rowToDoctor(row as unknown as S1CustomerRow),
  consent: (row: S1CustomerRow) => rowToConsent(row),
  offer: (row: S1RawRow) => rowToOffer(row as unknown as S1OfferRow),
  product: (row: S1ProductRow) => rowToProduct(row),
  hospital: (row: S1HospitalRow) => rowToHospital(row),
  projectSummary: (row: S1ProjectRow, lookups: { states: Map<string, string>; categories: Map<string, string> }) =>
    rowToProjectSummary(row, lookups),
  task: (...args: Parameters<typeof rowToTask>) => rowToTask(...args),
  timelineDoc: (row: S1TimelineRow, amount: "NET" | "TOTAL") => rowToDocTimelineEntry(row, amount),
  timelineEntry: (row: S1TimelineRow) => rowToTimelineEntry(row),
  timelineSearchHit: (row: Parameters<typeof rowToTimelineSearchHit>[0]) => rowToTimelineSearchHit(row),
  checkIn: (...args: Parameters<typeof rowToCheckIn>) => rowToCheckIn(...args),
  projectDetail: (data: Record<string, Array<Record<string, string>>>, companies: MachineRef[]) => prjcToDetail(data, companies),
  dashboard: (res: S1DashboardResponse) => dashboardToReport(res),
  equipment: (...args: Parameters<typeof rowToEquipment>) => rowToEquipment(...args),
};

type S1RawRow = Record<string, unknown>;