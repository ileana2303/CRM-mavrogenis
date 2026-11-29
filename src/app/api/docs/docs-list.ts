/** The documents /api/docs shows: one tab each, served by /api/docs/files/<name>. */
export const DOCS = [
  { tab: "overview", label: "Επισκόπηση", file: "docs/BACKEND-CALLS.md", kind: "md" },
  { tab: "backend", label: "CRM backend", file: "docs/api/crm-backend.openapi.yaml", kind: "openapi" },
  { tab: "softone", label: "SoftOne", file: "docs/api/softone.openapi.yaml", kind: "openapi" },
] as const;

export type DocEntry = (typeof DOCS)[number];

export const fileName = (d: DocEntry) => d.file.split("/").pop()!;
export const fileUrl = (d: DocEntry) => `/api/docs/files/${fileName(d)}`;
export const docByTab = (tab: string | undefined): DocEntry => DOCS.find((d) => d.tab === tab) ?? DOCS[0];
