export const queryKeys = {
  salespeople: ["salespeople"] as const,
  hospitals: (term?: string) => ["hospitals", term ?? ""] as const,
  machineCatalog: ["machineCatalog"] as const,
  customers: {
    all: ["customers"] as const,
    search: (q: string) => ["customers", "search", q] as const,
    results: (q: string, page: number) => ["customers", "results", q, page] as const,
    detail: (id: string) => ["customers", id] as const,
    consent: (id: string) => ["customers", id, "consent"] as const,
    equipment: (id: string) => ["customers", id, "equipment"] as const,
    history: (id: string) => ["customers", id, "history"] as const,
    visits: (id: string) => ["customers", id, "visits"] as const,
    timeline: (id: string) => ["customers", id, "timeline"] as const,
    pending: (id: string) => ["customers", id, "pending"] as const,
    projects: (id: string, sort?: string) => ["customers", id, "projects", sort ?? ""] as const,
    offers: (id: string, sort?: string) => ["customers", id, "offers", sort ?? ""] as const,
    kpis: (id: string) => ["customers", id, "kpis"] as const,
    checkIn: (id: string) => ["customers", id, "checkIn"] as const,
  },
  tasks: {
    myDay: ["tasks", "myDay"] as const,
    calendar: (from: string, to: string, prsns: string[]) => ["tasks", "calendar", from, to, ...prsns] as const,
    timeline: (doctorId: string, taskId: string) => ["tasks", "timeline", doctorId, taskId] as const,
  },
  dashboard: {
    dailyReport: (userId: string, from: string, to: string) => ["dashboard", "dailyReport", userId, from, to] as const,
  },
  kpis: (userId: string, period: string) => ["kpis", userId, period] as const,
  checkIns: (from: string, to: string, userId?: string) => ["checkIns", from, to, userId ?? ""] as const,
  projects: {
    detail: (pid: string) => ["projects", pid] as const,
    bundle: (pid: string) => ["projects", pid, "bundle"] as const,
    lookups: ["projects", "lookups"] as const,
    timeline: (pid: string) => ["projects", pid, "timeline"] as const,
  },
  products: {
    search: (q: string) => ["products", "search", q] as const,
  },
  offers: {
    detail: (id: string) => ["offers", id] as const,
    supportRequests: ["offers", "supportRequests"] as const,
  },
  afm: (n: string) => ["afm", n] as const,
  timelineSearch: (q1: string, q2: string) => ["timelineSearch", q1, q2] as const,
  assistant: {
    config: ["assistant", "config"] as const,
  },
  speech: {
    config: ["speech", "config"] as const,
  },
} as const;