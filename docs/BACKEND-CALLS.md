# Backend calls — what the CRM calls today

Every call that works today, read from the code on `main` (2026-11-29). Full request / response shapes:
[`crm-backend.openapi.yaml`](api/crm-backend.openapi.yaml) (our backend) and [`softone.openapi.yaml`](api/softone.openapi.yaml)
(SoftOne). In the app: **/api/docs** (logged-in users), with «Δοκιμή (Try it out)» to run calls.

```
iPad (browser) ──► Next.js server (our backend) ──► SoftOne  mavrogenis.oncloud.gr/s1services
                   · HTTP routes  /api/…                    · JS endpoints  /JS/api.crm*/…
                   · server actions (forms, buttons)        · standard services  login / getData / setData / calculate
                   · page loads (server components)     ──► Google Gemini (dictation, customer assistant)
```

The browser never talks to SoftOne. Every SoftOne call runs on our server with the user's own `clientID`, which is
kept in the session cookie `de_session` (a signed JWT). An expired SoftOne session sends the user to `/login?expired=1`.

---

## A. Our backend — what the browser calls

### A1. HTTP routes (`src/app/api/…`)

All need the session cookie (otherwise `401 {error:"unauthenticated"}`). SoftOne failures come back as `502 {error}`.

| route | used by | calls |
|---|---|---|
| `GET /api/customers/search?q=` | live search on «Πελάτες» | `api.crm.customers/list {q, page:1, pageSize:60}` |
| `GET /api/timeline/search?q1=&q2=&dateFrom=&dateTo=&page=` | timeline search on «Αναφορά Ημέρας» | `api.crm.projects/search {…, pageSize:30, withItems:false}` |
| `GET /api/timeline/search?unit=emporiko&findoc=` | document detail of the same search | `api.crm.projects/search {findoc, unit:"emporiko", withItems:true}` |
| `GET /api/speech/config` | dictation button | — (is `GEMINI_API_KEY` set) |
| `POST /api/speech/transcribe` (multipart `audio`, ≤ 15 MB) | dictation button | Gemini `generateContent` |
| `GET /api/assistant/config` | «Βοηθός AI» on customer hub | — (is `GEMINI_API_KEY` set) |
| `POST /api/customers/{id}/assistant` (`mode: briefing \| chat`) | customer hub assistant | Gemini `generateContent` + CRM context |

### A2. Server actions (forms and buttons)

Next.js Server Actions: a form posts to the page and Next.js runs the function on the server. They have no URL of their
own. Writes return `{ error }` when SoftOne refuses (the form keeps what was typed) and redirect when they succeed.

| action | screen | SoftOne calls |
|---|---|---|
| `loginAction` | `/login` | `login` → `authenticate` → `api.crm/me` |
| `logoutAction` | user menu | — |
| `saveDoctorAction` (new) | doctor form | `setData CUSTOMER _CRM_` → `api.crm.customers/getData` |
| `saveDoctorAction` (edit) | doctor form | `getData` → `setData CUSTOMER key _CRM_` (changed fields only) → `getData` |
| `saveConsentAction` | Συγκατάθεση | `api.crm.customers/setSignature` |
| `saveEquipmentAction` | Εξοπλισμός | `getData` + `bootstrap` → `setData CUSTOMER key _CRM_ {CCCTRDMACHINES}` |
| `createMachineRefAction` | «+ Νέα …» in the equipment pickers | `api.crm/setMachineCategories` · `setMachineMarks` · `setMachineModels` |
| `customerTimelineAction` | «Χρονολόγιο» on the customer | `api.crm.customers/getTimeline` |
| `logCallAction` | «Καταγραφή κλήσης» | `setData SOCALL` (done) [+ follow-up `setData SOCALL/SOEMAIL/SOMEETING`] |
| `checkInAction` | «Άφιξη» | `api.crm.actions/getPendingArrivals` → `setData SOMEETING` (2001) |
| `departWithReportAction` | «Αναχώρηση» + report | `getPendingArrivals` → `setData SOMEETING key` [+ follow-up] |
| `addTaskAction` | «Νέα εκκρεμότητα» | `setData SOTASK` (3000) |
| `toggleTaskAction` | «✓ Ολοκλήρωση» / reopen | `setData <SOTASK\|SOCALL\|SOEMAIL\|SOMEETING> key {ACTSTATUS}` |
| `nextActionAction` | «→ Επόμενη ενέργεια» | `setData SOCALL\|SOEMAIL\|SOMEETING` → `setData <source> key {ACTSTATUS 3}` |
| `taskTimelineAction` | tap on a task title | `api.crm.actions/getTimeline` |
| `createS1ProjectAction` | «Νέο Project» | `setData PRJC _CRM_` |
| `setProjectStateAction` | «Αλλαγή σταδίου» | `setData PRJC key _CRM_ {PRJSTATE}` |
| `projectTimelineAction` | «Χρονολόγιο» on the project | `api.crm.projects/getTimeline` |
| `searchProductsAction` | product search in the offer | `api.crm.products/list` |
| `calculateProjectOfferAction` | live totals in the offer | `calculate SALDOC _CRM_` |
| `createProjectOfferAction` | «Νέα προσφορά» | `setData SALDOC _CRM_` [→ close source item] [→ `setData PRJC key {PRJSTATE 1030}`] |

### A3. Screens — SoftOne calls when they open

The app layout reads `api.crm/bootstrap` for the «Υπεύθυνος» picker (cached 5 min). `getData` below =
`api.crm.customers/getData {trdr}`.

| screen | SoftOne calls on open |
|---|---|
| `/dashboard` (Αναφορά Ημέρας) | `api.crm/dashboard`; own day: `api.crm.actions/getPendings {prsn, toDate}`; managers: `api.crm/users` |
| `/customers/results` | `api.crm.customers/list` |
| `/customers/new` | `api.crm/hospitals` |
| `/customers/[id]` | `getData`, `getPendingArrivals`, `getPendings`, `api.crm.customers/projects` |
| `/customers/[id]/edit` | `getData`, `api.crm/hospitals` |
| `/customers/[id]/consent` | `getData` |
| `/customers/[id]/equipment` | `getData`, `bootstrap` |
| `/customers/[id]/pending` | `getData`, `getPendings` |
| `/customers/[id]/offers` | `getData`, `api.crm.offers/list {trdr, sort?}` (`?sort=&dir=`), `api.crm.customers/projects` |
| `/customers/[id]/offers/new` | `getData` |
| `/customers/[id]/projects` | `getData`, `api.crm.customers/projects {trdr, sort?}` (`?sort=&dir=`) |
| `/customers/[id]/projects/new` | `getData`, `bootstrap` |
| `/customers/[id]/projects/[pid]` | `getData`, `getData PRJC _CRM_`, `bootstrap` |
| `/customers/[id]/projects/[pid]/offers/new` | `getData`, `getData PRJC _CRM_` |

---

## B. SoftOne — every call the server makes

Base URL `https://mavrogenis.oncloud.gr/s1services`. Answers are gzip + `windows-1253` and are decoded by charset.
`{success:false, error}` is raised as an error.

### B1. Standard services — `POST /s1services` (always with `appid: 1306` in the body)

| service | object / form | what for |
|---|---|---|
| `login` → `authenticate` | `COMPANY 1001, BRANCH 1000, REFID` from login | the user's clientID |
| `getData` | `PRJC` `_CRM_` | project header + offers (`VOPPOFFS`) |
| `setData` | `CUSTOMER` `_CRM_` | new doctor · changed fields · hospitals `CCCTRDTRDR` · equipment `CCCTRDMACHINES` |
| `setData` | `PRJC` `_CRM_` | new project · `PRJSTATE` |
| `calculate` / `setData` | `SALDOC` `_CRM_`, series 7015 | offer preview / new offer |
| `setData` | `SOTASK` 3000 | Εκκρεμότητα · `ACTSTATUS` |
| `setData` | `SOCALL` 1000 · `SOEMAIL` 1003 · `SOMEETING` 2003 | next action · logged call · `ACTSTATUS` |
| `setData` | `SOMEETING` 2001 | Άφιξη · Αναχώρηση |

### B2. JS endpoints — `POST /s1services/JS/<script>/<fn>` with `clientID` in the body

| endpoint | params | used for |
|---|---|---|
| `api.crm/me` | — | role + PRSN at login |
| `api.crm/users` | — | managers' salesperson picker |
| `api.crm/bootstrap` | — | machine catalog, project states / categories, salespeople |
| `api.crm/dashboard` | `prsn, fromDate, finalDate` | Αναφορά Ημέρας |
| `api.crm/hospitals` | — | hospital picker |
| `api.crm/setMachineCategories` · `setMachineMarks` · `setMachineModels` | `name, markId?` | «+ Νέα …» |
| `api.crm/setXtrDocBlobData` | `id, sosource, data, size, fileName, fileType` | attach a file to any record (not used by a screen yet) |
| `api.crm.customers/list` | `q \| name \| afm \| mobilePhone, page, pageSize` | customer search (every customer) |
| `api.crm.customers/getData` | `trdr` | every customer screen (hospitals, machines, signatures, files) |
| `api.crm.customers/setSignature` | `trdr, data, size, name` | consent signature |
| `api.crm.customers/projects` | `trdr, page, pageSize, sort?` | project list; `sort` = `"<name\|prjCategory\|prjState\|insDate\|updDate> <asc\|desc>"` |
| `api.crm.customers/getTimeline` | `trdr` | customer «Χρονολόγιο» |
| `api.crm.projects/getTimeline` | `prjc` | project «Χρονολόγιο» |
| `api.crm.projects/search` | `q1, q2, dateFrom, dateTo, findoc, unit, withItems, page, pageSize` | timeline search |
| `api.crm.actions/getPendings` | `trdr, actStatus` · `prsn, actStatus, toDate` | Εκκρεμότητες · «Η μέρα μου» |
| `api.crm.actions/getPendingArrivals` | `trdr, prsn` | open arrival |
| `api.crm.actions/getTimeline` | `soaction` | action chain |
| `api.crm.offers/list` | `trdr, page, pageSize, sort?` | «Προσφορές Πελάτη»; `sort` = `"<trnDate\|fincode\|netAmnt\|ccccrmstatusname> <asc\|desc>"` |
| `api.crm.products/list` | `q, page, pageSize` | product search |

### B3. Other

| service | call |
|---|---|
| Google Gemini | `models.generateContent` with `GEMINI_API_KEY` — dictation; customer-hub assistant |
