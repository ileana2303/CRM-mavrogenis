# Backend calls — every call, what is needed, what is not

State on **2026-11-29**, read from the code on `main`. The machine-readable version of the same calls is in
[`docs/api/`](api/) (OpenAPI 3.1): [`crm-backend.openapi.yaml`](api/crm-backend.openapi.yaml) for our backend and
[`softone.openapi.yaml`](api/softone.openapi.yaml) for SoftOne. Rules and payload history: [`SOFTONE-API.md`](SOFTONE-API.md).

```
iPad (browser) ──► Next.js server (our backend) ──► SoftOne  mavrogenis.oncloud.gr/s1services
                   · 4 HTTP routes  /api/…                  · JS endpoints  /JS/api.crm*/…
                   · 32 server actions (forms, buttons)     · standard services  login / getData / setData / calculate
                   · page loads (server components)     ──► ΑΑΔΕ RgWsPublic2 (ΑΦΜ lookup)
                                                        ──► Google Gemini (dictation)
```

The browser never talks to SoftOne. Every SoftOne call runs on our server with the user's own `clientID`, which is
kept in the session cookie (`crm_session`, a signed JWT). An expired SoftOne session sends the user to `/login?expired=1`.

**Status legend**

| | meaning |
|---|---|
| ✔ | used and working |
| ⚠ | reachable from a screen, but fails or shows nothing |
| ⏸ | behind a «Σύντομα διαθέσιμο» flag (`src/lib/features.ts` → `SOON`): waits for a SoftOne endpoint |
| ✖ | not needed: no screen calls it, or it belongs to the old data model. Delete it. |

---

## A. Our backend — what the browser calls

### A1. HTTP routes (`src/app/api/…`)

All four need the session cookie (otherwise `401 {error:"unauthenticated"}`). SoftOne failures come back as `502 {error}`.

| | route | used by | calls | status |
|---|---|---|---|---|
| 1 | `GET /api/customers/search?q=` | live search on «Πελάτες» (`customer-search.tsx`) | `api.crm.customers/list {q, isDoctor:1, page:1, pageSize:60}` | ✔ |
| 2 | `GET /api/timeline/search?q1=&q2=&dateFrom=&dateTo=&page=` | timeline search on «Αναφορά Ημέρας» | `api.crm.projects/search {…, pageSize:30, withItems:false}` | ✔ |
| 2b | `GET /api/timeline/search?unit=emporiko&findoc=` | document detail modal of the same search | `api.crm.projects/search {findoc, unit:"emporiko", withItems:true, pageSize:1}` | ✔ |
| 3 | `GET /api/speech/config` | dictation button (`dictation-textarea.tsx`) | none (checks `GEMINI_API_KEY`) | ✔ |
| 4 | `POST /api/speech/transcribe` (multipart `audio`, ≤ 15 MB) | dictation button | Gemini `generateContent` (`gemini-2.5-flash`) | ✔ |

### A2. Server actions (forms and buttons)

These are Next.js Server Actions: a form posts to the page and Next.js runs the function on the server. They have no
URL of their own and cannot be called with curl. Writes return `{ error }` when SoftOne refuses (the form keeps what was
typed), and redirect when they succeed.

**Login** — `src/app/(auth)/login/actions.ts`

| action | SoftOne calls | status |
|---|---|---|
| `loginAction` | `login` → `authenticate` → `api.crm/me` | ✔ |
| `logoutAction` | none (deletes the cookie) | ✔ |

**Customer (doctor)** — `src/app/(app)/customers/actions.ts`, `afm-actions.ts`

| action | screen | SoftOne calls | status |
|---|---|---|---|
| `saveDoctorAction` (new) | doctor form | `setData CUSTOMER _CRM_` → `api.crm.customers/getData` | ✔ |
| `saveDoctorAction` (edit) | doctor form | `getData` → `setData CUSTOMER key _CRM_` (delta; skipped if nothing changed) → `getData` | ✔ |
| `lookupAfmAction` | ΑΦΜ field | ΑΑΔΕ `rgWsPublic2AfmMethod` (max 30 per user / 10 min) | ⚠ ΑΑΔΕ rejected the codes on 2026-11-17 (HANDOFF #9) |
| `saveConsentAction` | Συγκατάθεση | `api.crm.customers/setSignature` | ✔ — but the 4 channel ticks are sent nowhere (HANDOFF #12) |
| `saveEquipmentAction` | Εξοπλισμός | `getData` + `bootstrap` → `setData CUSTOMER key _CRM_ {CCCTRDMACHINES}` → `getData` + `bootstrap` | ✔ |
| `createMachineRefAction` | «+ Νέα …» in the equipment pickers | `api.crm/setMachineCategories` \| `setMachineMarks` \| `setMachineModels` | ✔ |
| `customerTimelineAction` | «Χρονολόγιο» on the hub | `api.crm.customers/getTimeline` | ✔ |
| `logCallAction` | «Καταγραφή κλήσης» | `setData SOCALL` (done) [+ `setData SOCALL/SOEMAIL/SOMEETING` follow-up] | ✔ |
| `checkInAction` (arrive) | «Άφιξη» | `api.crm.actions/getPendingArrivals` → `setData SOMEETING` (2001) | ✔ |
| `departWithReportAction` | «Αναχώρηση» + report | `getPendingArrivals` → `setData SOMEETING key` [+ follow-up] | ✔ |
| `setOfferClosedAction` | «Κλείστηκε» on «Προσφορές Πελάτη» | none: `offers.update` is not built | ⚠ always fails (HANDOFF #8) |
| `saveVisitAction`, `saveVisitThenProjectAction` | Καταγραφή επίσκεψης | none: `visits.create` is not built | ⏸ `SOON.visits` |

**Εκκρεμότητες / actions** — same file

| action | screen | SoftOne calls | status |
|---|---|---|---|
| `addTaskAction` | «Νέα εκκρεμότητα» | `setData SOTASK` (3000) | ✔ |
| `toggleTaskAction` | «✓ Ολοκλήρωση» / reopen | `setData <SOTASK\|SOCALL\|SOEMAIL\|SOMEETING> key {ACTSTATUS 3\|1}` | ✔ |
| `nextActionAction` | «→ Επόμενη ενέργεια» | `setData SOCALL\|SOEMAIL\|SOMEETING` → `setData <source> key {ACTSTATUS 3}` | ✔ |
| `taskTimelineAction` | tap on a task title | `api.crm.actions/getTimeline` | ✔ |

**Projects and offers** — `src/app/(app)/customers/[id]/projects/actions.ts`

| action | screen | SoftOne calls | status |
|---|---|---|---|
| `createS1ProjectAction` | «Νέο Project» | `setData PRJC _CRM_` | ✔ |
| `setProjectStateAction` | «Αλλαγή σταδίου» | `setData PRJC key _CRM_ {PRJSTATE}` | ✔ |
| `projectTimelineAction` | «Χρονολόγιο» on the project | `api.crm.projects/getTimeline` | ✔ |
| `searchProductsAction` | product search in the offer | `api.crm.products/list {q, pageSize:20}` | ✔ |
| `calculateProjectOfferAction` | live totals in the offer | `calculate SALDOC _CRM_` | ✔ |
| `createProjectOfferAction` | «Νέα προσφορά» (with or without project) | `setData SALDOC _CRM_` [→ `setData <source> key {ACTSTATUS 3}`] [→ `setData PRJC key {PRJSTATE 1030}`] | ✔ |
| `followUpAction`, `reviseAction`, `closeProjectAction` | old follow-up / revise / close screens | none: old project model | ⏸ `SOON.projects` — see C2 |
| `createProjectAction`, `createProjectRequestOfferAction`, `requestOfferAction`, `markOfferSentAction` | **no screen** | none: old project model | ✖ |

**Support** — `src/app/(app)/support/actions.ts`

| action | screen | SoftOne calls | status |
|---|---|---|---|
| `priceOfferAction` | support pricing | none: `offers.update` is not built | ⚠ throws to the error page (no `{error}` handling) |

### A3. Page loads — SoftOne calls a screen makes when it opens

The app layout (every page) reads `api.crm/bootstrap` for the «Υπεύθυνος» picker. Bootstrap is cached in memory for 5 min, so most page opens make no extra call for it.

| screen | SoftOne calls on open | status |
|---|---|---|
| `/login` | — | ✔ |
| `/dashboard` (Αναφορά Ημέρας) | `api.crm/dashboard {prsn, fromDate, finalDate}`; own day: `api.crm.actions/getPendings {prsn, actStatus, toDate}`; managers: `api.crm/users` | ✔ |
| `/my-day` | redirects to `/dashboard` | ✔ |
| `/customers` | — (search via route A1-1) | ✔ |
| `/customers/results` | `api.crm.customers/list` | ✔ |
| `/customers/new` | `api.crm/hospitals` | ✔ |
| `/customers/[id]` (hub) | `getData` **×2**, `getPendingArrivals`, `getPendings`, `customers/projects` (paged) | ✔ — see C3 |
| `/customers/[id]/edit` | `getData`, `api.crm/hospitals` | ✔ |
| `/customers/[id]/consent` | `getData` **×2** | ✔ — see C3 |
| `/customers/[id]/equipment` | `getData` **×2**, `bootstrap` | ✔ — see C3 |
| `/customers/[id]/pending` | `getData`, `getPendings` | ✔ |
| `/customers/[id]/offers` | `getData`, `api.crm.offers/list {trdr, pageSize:200}`, `customers/projects` | ✔ |
| `/customers/[id]/offers/new` | `getData` | ✔ |
| `/customers/[id]/projects` | `getData`, `customers/projects` | ✔ |
| `/customers/[id]/projects/new` | `getData`, `bootstrap` | ✔ |
| `/customers/[id]/projects/[pid]` | `getData`, `getData PRJC _CRM_`, `bootstrap` | ✔ |
| `/customers/[id]/projects/[pid]/offers/new` | `getData`, `getData PRJC _CRM_` | ✔ |
| `/support/requests` | `api.crm.offers/list {series:7015, pageSize:500}`, `getData` per doctor (4 at a time), `api.crm/users` | ⚠ always empty — see C2 |
| `/support/requests/[oid]` | `api.crm.offers/getData {findoc}`, then `projects.findById` | ⚠ always the error page — see C2 |
| `/customers/[id]/visit`, `/customers/[id]/history`, `/customers/[id]/kpis`, `/kpis`, `/manager/check-ins`, project `close` / `revise` / `follow-up` | at most `getData`, then «Σύντομα διαθέσιμο» | ⏸ |

`getData` on its own means `api.crm.customers/getData {trdr}`.

---

## B. SoftOne — every call the server makes

Base URL `https://mavrogenis.oncloud.gr/s1services`. Bodies are JSON. Answers are gzip + `windows-1253` and are decoded
by charset. `{success:false, error}` is raised as an error. Paths and params in detail: [`softone.openapi.yaml`](api/softone.openapi.yaml).

### B1. Standard services — `POST /s1services` (always with `appid: 1306` in the body)

| service | object / form | what for | status |
|---|---|---|---|
| `login` | — | user's username + password → temporary clientID | ✔ |
| `authenticate` | `COMPANY 1001, BRANCH 1000, REFID` from login | final clientID | ✔ |
| `getData` | `PRJC`, form `_CRM_`, key prjc | project header + `VOPPOFFS` offers | ✔ |
| `setData` | `CUSTOMER` `_CRM_` (no key / key) | new doctor · header delta · `CCCTRDTRDR` hospitals · `CCCTRDMACHINES` equipment | ✔ |
| `setData` | `PRJC` `_CRM_` (no key / key) | new project · `PRJSTATE` change | ✔ |
| `setData` | `SALDOC` `_CRM_`, series 7015 | new offer | ✔ |
| `calculate` | `SALDOC` `_CRM_` | offer preview (same body as the save, nothing stored) | ✔ |
| `setData` | `SOTASK` 3000 | new Εκκρεμότητα · `ACTSTATUS` | ✔ |
| `setData` | `SOCALL` 1000 | next action · logged call (done) · `ACTSTATUS` | ✔ |
| `setData` | `SOEMAIL` 1003 | next action · `ACTSTATUS` | ✔ (FROMDATE as its date field not confirmed by you) |
| `setData` | `SOMEETING` 2003 | next action · `ACTSTATUS` | ✔ |
| `setData` | `SOMEETING` 2001 | Άφιξη (new) · Αναχώρηση (key: FINALDATE, ACTSTATUS 3, COMMENTS) | ✔ |
| `delData` | — | in the client, never called | ✖ |

### B2. JS endpoints — `POST /s1services/JS/<script>/<fn>` with `clientID` in the body

| endpoint | params the app sends | used for | status |
|---|---|---|---|
| `api.crm/me` | — | role + PRSN at login | ✔ |
| `api.crm/users` | — | manager's salesperson picker, support queue names | ✔ |
| `api.crm/bootstrap` | — | machine catalog, project states / categories, `prsns` | ✔ (cached 5 min) |
| `api.crm/dashboard` | `prsn, fromDate, finalDate` | Αναφορά Ημέρας | ✔ |
| `api.crm/hospitals` | `q?` | hospital picker | ✔ |
| `api.crm/setMachineCategories` · `setMachineMarks` · `setMachineModels` | `name, markId?` | «+ Νέα …» | ✔ (`markId` ignored on your side) |
| `api.crm.customers/list` | `q \| name \| afm \| mobilePhone, isDoctor, page, pageSize` | customer search | ✔ |
| `api.crm.customers/getData` | `trdr` | every customer screen, signatures, machines | ✔ |
| `api.crm.customers/setSignature` | `trdr, data, size, name` | consent signature | ✔ |
| `api.crm.customers/projects` | `trdr, page, pageSize:100` | project list (paged until totalCount) | ✔ |
| `api.crm.customers/getTimeline` | `trdr` | customer «Χρονολόγιο» | ✔ |
| `api.crm.projects/getTimeline` | `prjc` | project «Χρονολόγιο» | ✔ |
| `api.crm.projects/search` | `q1, q2, dateFrom, dateTo, findoc, unit, withItems, page, pageSize` | timeline search | ✔ |
| `api.crm.actions/getPendings` | `trdr, actStatus` · or `prsn, actStatus, toDate` | customer's Εκκρεμότητες · «Η μέρα μου» | ✔ |
| `api.crm.actions/getPendingArrivals` | `trdr, prsn` | open arrival | ✔ |
| `api.crm.actions/getTimeline` | `soaction` | action chain | ✔ |
| `api.crm.offers/list` | `trdr` · `series` · `cccproject` · `cccrequestedby`, `page, pageSize` | customer offers ✔ · support queue ⚠ | ✔ / ⚠ |
| `api.crm.offers/getData` | `findoc` | support offer screen | ⚠ not in your «exists» list; [Guessing] it was never built |
| `api.crm.products/list` | `q \| code, page, pageSize` | product search | ✔ |

### B3. Built on the SoftOne side, not used by the app yet

| endpoint | params | why it is not used |
|---|---|---|
| `api.crm/setXtrDocBlobData` (2026-11-29) | `id, sosource (12 suppliers · 13 customers · 1351 SALDOC · 1251 PURDOC …), data (base64), size, fileName, fileType` | no attachments screen yet. Read back through each object's `getData` → `XTRDOCDATA` |
| `api.crm.prsnin/search` | `q?` | bootstrap `prsns` already has the 18 people; this endpoint's `q` is case-sensitive |

### B4. Other external services

| service | call | status |
|---|---|---|
| ΑΑΔΕ RgWsPublic2 | SOAP 1.2 `rgWsPublic2AfmMethod`, `GSIS_USERNAME/PASSWORD` | ⚠ codes rejected (HANDOFF #9) |
| Google Gemini | `models.generateContent`, `GEMINI_API_KEY`, prompt = Greek transcription | ✔ |

---

## C. What is needed, what is not

### C1. Needed from SoftOne (blocks a screen)

| # | what | unlocks | today |
|---|---|---|---|
| 1 | a way to store **visits** (object + fields: contact method, topic, outcome, next date, project) | `/customers/[id]/visit` | ⏸ |
| 2 | `api.crm.stats/history {trdr}` → `{year, offersvalue, turnover, visits}` | `/customers/[id]/history` | ⏸ |
| 3 | `api.crm.stats/target {salesman, year, month}` and `/turnover` | `/kpis`, `/customers/[id]/kpis` | ⏸ (also needs visits + projects per user) |
| 4 | a list of arrivals (`SOMEETING` 2001) per salesperson + date range | `/manager/check-ins` | ⏸ |
| 5 | **offer close** «Κλείστηκε Ναι / Όχι / Μερικώς»: which field on SALDOC | `setOfferClosedAction` | ⚠ |
| 6 | consent **channels** (+ the app user) in `setSignature` and `getData` | GDPR record | data is lost |
| 7 | `isClosed` / `isWon` on `bootstrap prjc.prjState` | won / lost counts, offer stage move | wrong counts |
| 8 | store `markId` in `setMachineModels` and return it in `bootstrap models[]` | models filtered by company | unfiltered |
| 9 | ΑΑΔΕ «Ειδικοί Κωδικοί» of Diagnostic Equipment's own ΑΦΜ (not a SoftOne item) | ΑΦΜ lookup | ⚠ |

### C2. Not needed — delete in the app (or decide first)

- **Old project model.** These were written before projects became PRJC. They call methods that will never get an
  endpoint in that shape (`projects.findById / create / update / addEvent / listFollowUps / nextSequence`,
  `offers.create / update`): `createProjectAction`, `createProjectRequestOfferAction`, `requestOfferAction`,
  `markOfferSentAction` (no screen at all), and `followUpAction`, `reviseAction`, `closeProjectAction` with their three
  screens (⏸). Follow-up, revision and close need decisions first (HANDOFF #4, #6, #7). Once those are made, they should be
  rebuilt on PRJC / SALDOC / SOACTION, not restored in the old shape.
- **Support queue** (`/support/requests`, `/support/requests/[oid]`, `priceOfferAction`). It is built on CRM fields
  on FINDOC that do not exist (`ccccrmstatus`, `cccansweredat`, `cccrequestedby` …). [Likely] the queue is always empty,
  because a missing status reads as «Στάλθηκε». [Certain] the detail page always fails, because it calls
  `projects.findById`. Open item #3 (support approval) decides whether this area exists at all. Until then, hide it.
- `S1Client.delData` and `offerToSetData` (old offer payload): no caller.
- The **NotImplemented** provider methods without a screen: `users.findByUsername`, `projects.listByDoctor / listByUser
  / listAll / listEvents / listFollowUpsByUser`, `visits.listByUser / listAll`.

### C3. Calls the app makes twice (cheap fixes)

- The hub, consent and equipment screens each call `api.crm.customers/getData` **twice for the same trdr** (doctor and
  consent, or doctor and machines). Every `getData` carries the full signature PNGs, so each screen downloads them twice.
  Fix: one `getData` per request (React `cache()` around `customerById`). This matters more once `XTRDOCDATA`
  attachments start coming back in `getData` too.
- `saveDoctorAction` and `saveEquipmentAction` read `getData` before and after the write. The read after the write
  is only used to redirect. It could be dropped, since the redirect target reloads anyway.
- Ask on your side: a `getData` flag (`withSignatures` / `withFiles`) so that list-like screens don't pull the blobs.
