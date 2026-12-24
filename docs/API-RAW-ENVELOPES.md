# REST GET: raw SoftOne responses

**GET** `/api/*` routes that call SoftOne should return the **full** JS answer (`success`, `page`, `pageSize`, `totalCount`, `data`, plus any extra keys such as `projects` on `getPendings`) with **no** `rowTo*` stripping at the boundary.

- Provider: `passEnvelope` / `passJsResponse` / `passPayload` in `src/server/data/softone/pass-through.ts`
- Mutations & server logic: `fromS1` in `src/server/services/from-s1.ts`
- UI on list rows: `src/lib/s1-pick.ts`, `offer-list-row.ts`, `project-list-row.ts`, `customer-row.ts`, `map-pending.ts`

## Migrated GET routes (SoftOne-shaped JSON)

| Route | Source |
|-------|--------|
| `GET /api/customers/[id]` | `api.crm.customers/getData` |
| `GET /api/customers/[id]/consent` | same getData (signatures on row) |
| `GET /api/customers/[id]/offers` | `api.crm.offers/list` |
| `GET /api/offers/[id]` | `api.crm.offers/getData` |
| `GET /api/customers/[id]/projects` | `api.crm.customers/projects` |
| `GET /api/customers/[id]/pending` | `api.crm.actions/getPendings` (+ `projects`) |
| `GET /api/customers/[id]/timeline` | `api.crm.customers/getTimeline` |
| `GET /api/customers/search` | `api.crm.customers/list` |
| `GET /api/customers/[id]/check-in` | `api.crm.actions/getPendingArrivals` |
| `GET /api/projects/[pid]` | PRJC `getData` (`passPayload`) |
| `GET /api/projects/[pid]/timeline` | `api.crm.projects/getTimeline` |
| `GET /api/projects/lookups` | bootstrap `prjc` |
| `GET /api/hospitals` | `api.crm/hospitals` |
| `GET /api/salespeople` | bootstrap `prsns` |
| `GET /api/machine-catalog` | bootstrap `machine` |
| `GET /api/products/search` | `api.crm.products/list` |
| `GET /api/dashboard/daily-report` | `api.crm/dashboard` |
| `GET /api/tasks/my-day` | `getPendings` (PRSN) |
| `GET /api/tasks/calendar` | `getPendings` (PRSN list + dates) |
| `GET /api/tasks/[taskId]/timeline` | `api.crm.actions/getTimeline` |
| `GET /api/timeline/search` (list) | `api.crm.projects/search` |

React Query `queryFn`s may still **map** envelopes into domain types for forms; open DevTools → Network on refetch to inspect the raw body.

## Not yet raw (computed, composite, or TODO)

- `GET /api/kpis` — aggregated CRM metrics (several sources)
- `GET /api/support/requests` — merged offer lists + name maps
- `GET /api/customers/results`, `GET /api/customers/[id]/visits`, `GET /api/customers/[id]/history`, `GET /api/check-ins`
- `GET /api/projects/[pid]/bundle` — multi-call bundle
- `GET /api/timeline/search?findoc=…` — single mapped `row` (use `projects/search` envelope when extended)

Convert these with the same `*Envelope` provider methods when you need the full payload there too.