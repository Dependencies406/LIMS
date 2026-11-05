# Phase 68E — Register an instrument from the customer page — RESULT

**Status: BUILT 2026-11-04, not verified by the owner. Uncommitted, nothing deployed (no rules change).**
The gate first stopped on two STOP conditions (§3). Owner ruling 2026-11-04: **"A and A, build"**:
STOP 1 → A (no customer-page summary; the dashboard gets the instruments from the Customers page),
STOP 2 → A (`customerName` '' when no job row names the customer). Build results start at §8.

## 1. Pre-work (2026-11-04)

```
git branch            → * feature/trace-ui
git worktree list     → C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]   (only one)
git status --short    → 195 lines, saved to the session scratchpad for the end comparison
node processes:
  35904  "C:\Program Files\nodejs\node.exe" "...\npm\bin\npm-cli.js" run dev
  2364   "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
  5104 / 23824 / 28048        npx -y @modelcontextprotocol/server-pdf --stdio  (PDF viewer tool, not the app)
  40864 / 29408 / 40064       C:\Users\seela\AppData\Local\npm-cache\_npx\...\server-pdf\dist\index.js --stdio
```
The dev server (vite) runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from `LIMS-New-Backup`.

## 2. Gate table (Task 1.1)

| Fact in the prompt | Real file:line | Match |
|---|---|---|
| CustomerDetailPage rows = `buildEquipmentRows` filtered by customerCode, newest first :105-112 | `src/pages/CustomerDetailPage.tsx:105-112` | yes |
| Instruments subscription :114-125 | `CustomerDetailPage.tsx:114-125` | yes |
| `buildInstrumentList` :127-130 | `CustomerDetailPage.tsx:127-130` | yes |
| Instruments table + "Equipment without Serial No." + empty message :225-327 | empty message :225-229, table :231-283, no-serial :285-327 | yes |
| "Edit customer" not permission-gated | `CustomerDetailPage.tsx:172-174` (no check; portal buttons :195 are gated by `customers.edit`) | yes |
| `buildInstrumentList` lists a stored instrument with no rows, status no-date | `customerInstrumentList.ts:151-185`; test `phase68CustomerInstruments.test.ts:148-167` | yes |
| `INSTRUMENT_FIELDS` :46-57 | `customerInstrumentList.ts:46-57` | yes |
| `REQUIRED_INSTRUMENT_FIELDS` :59 | `:59` | yes |
| `dossierKeyOf` :62-64 | `:62-64` | yes |
| `missingRequiredFields(display): string[]` :67-69 | `:67-69` | yes |
| `buildInstrumentList` :128-191 | `:128-191` | yes |
| `subscribeToCustomerInstruments(customerCode, cb, onError?)` :68-85 | `customerInstrumentService.ts:68-85` | yes |
| `findInstrumentByDossierKey(key, exceptId = null)` :91-101 | `:91-101` | yes |
| `saveCustomerInstrument(input, existingId)` :112-145, input = 10 fields + customerCode | `:103-105` (input type), `:112-145` | yes |
| `serialKeyOf` :137-140 | `customerEquipmentHistory.ts:137-140` | yes |
| `summarizeMachines` / `summarizeMachinesByCustomer` :292-361 | `Machine` :293-297, `machinesOf` :307-325, `summarizeMachines` :328-337, `summarizeMachinesByCustomer` :340-361 | yes |
| A machine = owner key + serialKey over isLatest rows; all 'no-date' → not counted | `machinesOf` uses `isCounted` (`:246-251`: isLatest and overdue/due-soon/not-due) | yes |
| `CustomersPage.tsx:30` → `summarizeMachinesByCustomer` | `CustomersPage.tsx:27-33` | yes |
| `CustomerCalibrationDashboard.tsx:18` → `summarizeMachines` | `CustomerCalibrationDashboard.tsx:18` | yes |
| **CustomerCalibrationDashboard is "the customer page summary"; CustomerDetailPage passes it instruments** | Rendered **only** at `CustomersPage.tsx:248` (it is the Customers list's "Instruments" stat card). `CustomerDetailPage.tsx` does not import or render it and has no summary at all. | **NO → STOP 1** |
| InstrumentPickPopup register mode: 10 fields, checks a → b → c, `Please fill in: <labels>.` | `InstrumentPickPopup.tsx:88-117` (a :92, b :95-96, c :102-107, save :110, failure :116) | yes |
| Popup uses the instrument page's Dossier message (`CustomerInstrumentPage.tsx:161`) | `CustomerInstrumentPage.tsx:146-163` (text at :161); popup `:103-106` — same text | yes |
| `storedSerialClash` (stored → clash; job-only → allowed) | `src/utils/instrumentPick.ts:74-77` | yes |
| `firestore.rules:110-121` customerInstruments; read = signed-in; create = signed-in + non-empty customerCode | Block is `:110-127` (68D added isAdminCaller/storedPhotoCount); read `:118`, create `:119-121` | yes (range moved) |
| Instrument page route `customers/:customerCode/instruments/:serialKey` | `src/App.tsx:117` | yes |
| "Edits to the customer page and the Customers list counts … covered by existing tests" | No test renders CustomerDetailPage, CustomersPage or CustomerCalibrationDashboard (§4) | **NO** (not a STOP condition) |

## 3. Answers to 1.2 and 1.3

**1.2 — Does the customer page list a stored instrument with no job rows today? YES.**
`buildInstrumentList` puts every stored instrument of the customer into `storedBySerial` (`customerInstrumentList.ts:151-156`) and makes one item per key in rows ∪ stored (`:158-185`); with no rows the status stays `'no-date'`. `CustomerDetailPage.tsx:231` renders the table whenever `instrumentItems.length > 0`. Proven by `phase68CustomerInstruments.test.ts:148-167` (test 3, the `ZZ-9` instrument).

**1.3 — Types and how the counts are shown.**
```ts
// customerEquipmentHistory.ts:49-54
export interface EquipmentSummary { total: number; overdue: number; dueSoon: number; notDue: number; }
// customerEquipmentHistory.ts:56-62
export interface CustomerEquipmentSummary { customerCode: string; customerName: string; total: number; overdue: number; dueSoon: number; }
```
- Three views: `CustomersPage.tsx:27-33` builds `Map<customerCode, CustomerEquipmentSummary>` from `summarizeMachinesByCustomer(equipmentRows)`; `:35-38` passes it as `calibrationCounts` (undefined on a jobs error) to List `:264-269`, Card `:272-277`, Grid `:280-285`. The views read only `.total`, `.dueSoon`, `.overdue` by `customerCode` (List `:93-99`, Card `:76-78`, Grid `:62-64`).
- Stat card: `CustomersPage.tsx:243-249` renders `<CustomerCalibrationDashboard rows={equipmentRows} />`, which computes `summarizeMachines(rows)` itself (`CustomerCalibrationDashboard.tsx:18`) — Total / Overdue / Due ≤ 60 days / Not due over **all** rows. It is NOT computed from the by-customer summary the views use: it also counts machines of jobs with no customer code (owner key `NAME:<name>`, `customerEquipmentHistory.ts:314`), which the views skip (`:343`). The design still covers the stat card (dashboard → `summarizeInstruments(rows, instruments)`), so this is not a STOP — but see judgement call J2.

### STOP 1 — "the customer page summary" does not exist
R31 says register-only instruments are counted in "the customer page summary", the design says *"CustomerDetailPage: … Pass the page's instruments to `CustomerCalibrationDashboard` as a new prop"*, and Done-when 4 says *"the summary's Instruments count went up by 1"*. But `CustomerDetailPage.tsx` has no summary and never renders `CustomerCalibrationDashboard` (grep: the only render is `CustomersPage.tsx:248`). The dashboard is the Customers **list** stat card.

Options:
- **A (recommended)** — No new summary on the customer page. On the customer page R31 is met by the list itself (the new instrument is a row in it). `CustomerCalibrationDashboard` gets the `instruments` prop from **CustomersPage** (the all-customers subscription), which is where R31's "stat card" lives. Done-when 4 becomes: "the instrument is in the list". Files touched: same allowed list.
- **B** — Add an "Instruments" summary card to the customer page by rendering `CustomerCalibrationDashboard` with this customer's rows and instruments (Total / Overdue / Due / Not due for this customer only). New UI on the customer page; the card's label and doc comment say "across all customers" today and would need wording for one customer.

### STOP 2 — `CustomerEquipmentSummary.customerName` cannot be filled for a register-only customer
`customerName` comes only from job rows (`machinesOf` copies `row.customerName`, `customerEquipmentHistory.ts:318-321`). A `CustomerInstrument` has no customer name (`customerInstrumentList.ts:30-43`). So `summarizeInstrumentsByCustomer` would create the entry for a customer with only register-only instruments with `customerName: ''`. This is exactly the STOP "a field a register-only customer cannot fill (e.g. a name only jobs carry)".

Evidence on impact: outside `customerEquipmentHistory.ts`, `customerName` of a `CustomerEquipmentSummary` is not read anywhere — the three views look the entry up by `customerCode` and read only total/dueSoon/overdue (§3 above; grep of `CustomerEquipmentSummary` finds only the three views and CustomersPage).

Options:
- **A (recommended)** — Fill `customerName: ''` for such an entry (a customer that also has job rows keeps the job name, as today). Nothing shows it, so nothing on screen changes. Test 5 asserts `customerName: ''`.
- **B** — Pass the Customers list into the count so the name comes from the customer document. Changes the pure function's signature beyond the design (three arguments) for a value no screen reads.

## 4. Task 1.4 — test files and baseline

Search by the four names in `src/**/__tests__/**`: only **`src/components/__tests__/InstrumentPickPopup.test.tsx`** (it mocks `customerInstrumentService`). Nothing renders CustomerDetailPage, CustomersPage or CustomerCalibrationDashboard.
I also ran `src/services/__tests__/phase68CustomerInstruments.test.ts` because it holds the `summarizeMachines*` and `buildInstrumentList` tests the new count must not disturb.

| Run | Files | Tests | Exit |
|---|---|---|---|
| InstrumentPickPopup.test.tsx + phase68CustomerInstruments.test.ts | 2 passed | 27 passed | 0 |
| Full suite `npx.cmd vitest run --testTimeout=30000` | 271 passed | 4848 passed | 1 — only the known `[vitest-worker]: Timeout calling "onTaskUpdate"` unhandled error; no failing test |

## 5. Judgement calls the owner should check (for when the build goes ahead)

- **J1** Serial message in the modal: the design's text is `Serial No. "<value>" is already in this customer's register.` — the Job popup adds "— pick it from the list." (`InstrumentPickPopup.tsx:96`). The modal has no list, so the design's shorter text is right; I would use it as written.
- **J2** Task 3 says for CustomersPage "Stat card from the same result". Read literally (stat card built from `summarizeInstrumentsByCustomer`), the stat card would lose Not due (the by-customer type has no `notDue`) and lose machines of jobs with no customer code, changing today's numbers. I would read it as: the stat card gets the **same instruments list** from the same subscription and computes `summarizeInstruments(rows, instruments)` in the dashboard (as the design's dashboard bullet says), with `[]` on a subscription error so it equals today's `summarizeMachines(rows)` exactly.
- **J3** A stored instrument whose only calibration is on a job saved **without** a customer code (counted today under `NAME:<name>`) is not matched by the design's rule ("same customerCode and serialKey"), so the stat card would count that machine twice (once from the job, once from the register). The views are not affected (they skip empty codes). Following the design as written; this is an old-data edge case.

## 6. Facts in the prompt that turned out wrong
1. `CustomerCalibrationDashboard` is not on the customer page; there is no customer page summary (STOP 1).
2. `CustomerEquipmentSummary.customerName` cannot be filled from the register (STOP 2 — the prompt named this as a possible blocker).
3. "covered by existing tests" — no existing test renders CustomerDetailPage, CustomersPage or CustomerCalibrationDashboard.
4. `firestore.rules` customerInstruments block is now `:110-127`, not `:110-121` (68D additions); the read/create rules are unchanged.

## 7. (gate-time git status — superseded by §12)
At the gate stop, nothing had changed except this new RESULT file.

## 8. Tests first (Task 2)
New `src/components/__tests__/phase68eCustomerRegister.test.tsx` (15 tests: the 12 of the prompt plus 8b "a serial known only
from job rows is allowed", a title/ten-empty-inputs check, and "Cancel and the overlay close when not saving").
Run alone before any code:
```
FAIL  src/components/__tests__/phase68eCustomerRegister.test.tsx
Error: Failed to resolve import "../customers/RegisterInstrumentModal" from "src/components/__tests__/phase68eCustomerRegister.test.tsx". Does the file exist?
Test Files  1 failed (1)    Tests  no tests
```
First run after the code: 14 passed, 1 failed — test 3 expected `customerName: 'Customer One'` for a customer whose only
rows are undated; the code gave `''`. Fixed in the **code**, not the test: a register-only entry takes its name from that
customer's job rows when there are any (what ruling A was offered as: "a customer that also has job rows keeps the job
name"), else `''`. Then **15 / 15 passed**.

## 9. Code (Task 3) — files and post-edit line ranges
| File | Change | Lines |
|---|---|---|
| `src/services/customerInstrumentList.ts` (additions) | imports `summarizeMachines`, `summarizeMachinesByCustomer`, `CustomerEquipmentSummary`, `EquipmentSummary` | 1-10 |
| | `registerOnlyCustomerCodes` (private), `summarizeInstruments`, `summarizeInstrumentsByCustomer` | 197-268 |
| `src/services/customerInstrumentService.ts` (addition) | `subscribeToAllCustomerInstruments(cb, onError?)` — `onSnapshot` on the whole collection | 87-103 |
| `src/components/customers/RegisterInstrumentModal.tsx` (new) | the modal | 1-150 |
| `src/pages/CustomerDetailPage.tsx` | import :7; state :26-29; subscription sets the button state :120-135; button :235-245; modal render :351-358 | as listed |
| `src/components/customers/CustomerCalibrationDashboard.tsx` | `instruments` prop; `summarizeMachines(rows)` → `summarizeInstruments(rows, instruments)`; doc comment | 1-22 |
| `src/pages/CustomersPage.tsx` | imports :21-24; subscription + fallback :31-54; dashboard prop :269 | as listed |
| `src/components/__tests__/phase68eCustomerRegister.test.tsx` (new) | tests | 1-376 |
| `docs/PHASE_68C_STATUS.md` | 68E row; R29–R31 heading; open request 5 "→ 68E" | — |

How the count works (`customerInstrumentList.ts:197-268`): a stored instrument adds 1 when no `isLatest` row of the same
customerCode + serialKey (`instrument.serialKey`, else `serialKeyOf(serialNumber)`) has a status other than 'no-date'. The
same customer + serial stored twice counts once; an instrument with an empty customer code or serial is left out.
Overdue / due-soon / not-due are `summarizeMachines`' values untouched. By customer: `summarizeMachinesByCustomer` entries
(copied), +1 to Total per register-only instrument, new entries `{total N, overdue 0, dueSoon 0}`, same sort.

CustomersPage: `allInstruments` is `null` until the first snapshot and after an error; while `null` the views use
`summarizeMachinesByCustomer(rows)` and the stat card gets `[]` (= `summarizeMachines(rows)`, test 6), so the numbers are
exactly today's. Unsubscribes on unmount (the effect returns the unsubscribe function).

## 10. Checks (Task 4)
| Check | Baseline | Final |
|---|---|---|
| New test file | fails (module not found) | 15 / 15 passed |
| Task 1.4 files (InstrumentPickPopup + phase68CustomerInstruments) | 2 files / 27 tests, exit 0 | 2 files / 27 tests, exit 0 (run together with the new file: 3 / 42, exit 0) |
| Full suite | 271 files / 4848 tests, exit 1 (known RPC timeout only) | **272 files / 4863 tests passed, exit 0** (+1 file / +15 tests; the RPC timeout did not occur this run) |
| `npx.cmd tsc --noEmit -p tsconfig.json` | — | exit 0, no output |
| `npm.cmd run build` | — | exit 0 (`✓ built in 46.82s`; only the usual >500 kB chunk warning) |

## 11. Judgement calls the owner should check
- **J1** Serial message is the design's shorter text: `Serial No. "<value>" is already in this customer's register.`
- **J2** Stat card = `summarizeInstruments(rows, instruments)` in the dashboard, with the same instruments list the views use
  (one subscription on CustomersPage). Not built from the by-customer result (that would drop Not due and the jobs with no
  customer code).
- **J3** A stored instrument whose only calibration is on a job saved without a customer code is counted twice in the stat
  card (once from the job under its name, once from the register). The views are not affected.
- **J4** Button off-state: the page already shows "Loading customer..." until the instruments subscription answers, so the
  button is never visible while loading. It can only be seen disabled when the subscription **fails**; then its title is
  `Instrument list could not be loaded` (the design's `Instrument list is still loading` is kept for the loading state,
  which the loading screen covers). Without the stored list the Serial No. check (b) cannot run, so registering stays off.
- **J5** Button style `btn btn-primary`, right-aligned directly above the instrument table / empty message.
- **J6** The instrument URL encodes the customer code too (`encodeURIComponent(customerCode)`), as the page's own row links
  do (`instrumentLink`, `CustomerDetailPage.tsx:270`); identical for codes without special characters.
- **J7** Test 3 fix (§8): a register-only entry is named from the customer's undated job rows when there are any. Nothing on
  screen reads this name today.
- **J8** The modal has no "← Back to list" (there is no list); Cancel closes it.
- **J9** Whole-collection read on every Customers page visit: one document per instrument. Fine at today's size; worth
  revisiting if the register grows to thousands.

## 12. git status --short vs the baseline
Baseline: 195 lines saved at pre-work. After: `diff` shows exactly three new lines, all allowed files:
```
> ?? docs/PHASE_68E_RESULT.md
> ?? src/components/__tests__/phase68eCustomerRegister.test.tsx
> ?? src/components/customers/RegisterInstrumentModal.tsx
```
The other files this phase edited were already ` M` (CustomerDetailPage.tsx, CustomersPage.tsx,
CustomerCalibrationDashboard.tsx) or `??` (customerInstrumentList.ts, customerInstrumentService.ts, PHASE_68C_STATUS.md)
in the baseline from earlier uncommitted phases, so their status line did not change. No other file changed.

## 13. Owner browser checks (ภาษาไทย)
ไม่ต้อง deploy rules (ไม่มีการแก้ rules ใน phase นี้) — เปิดแอปจาก dev server ได้เลย
1. เปิดหน้าลูกค้าใดก็ได้ → ต้องเห็นปุ่ม "+ Register instrument" อยู่เหนือรายการเครื่องมือ
   (ลองลูกค้าที่ยังไม่มีเครื่องมือเลยด้วย ปุ่มต้องขึ้นเหมือนกัน)
2. กดปุ่ม → หัวข้อหน้าต่างเป็น "Register instrument — ชื่อลูกค้า" และมีช่องว่าง 10 ช่อง
   - เว้นช่องบังคับ (มี *) ไว้ แล้วกด Save instrument → ต้องขึ้น "Please fill in: …" และไม่บันทึก
   - ใส่ Serial No. ที่ลูกค้ารายนี้มีอยู่แล้วในทะเบียน → ต้องขึ้น "Serial No. "…" is already in this customer's register." และไม่บันทึก
   - ใส่ Dossier No. ที่มีอยู่แล้ว (ของลูกค้ารายใดก็ได้) → ต้องขึ้นข้อความเดียวกับหน้าเครื่องมือ
     "Dossier No. "…" is already used by serial … of customer …." และไม่บันทึก
3. กรอกให้ครบและถูกต้อง แล้วกด Save instrument → หน้าของเครื่องมือใหม่ต้องเปิดขึ้นเอง
   ลองเพิ่มรูปภาพ และเพิ่มรายการใน History ได้ตามปกติ
4. กลับไปหน้าลูกค้า → เครื่องมือใหม่ต้องอยู่ในรายการ (สถานะ "No calibration date")
   (หน้าลูกค้าไม่มีกล่องสรุปจำนวน — ตามคำตัดสิน A)
5. ไปหน้า Customers → จำนวน Instruments ของลูกค้ารายนั้นต้องเพิ่มขึ้น 1 ในทั้ง 3 มุมมอง (List / Card / Grid)
   และ Total ในกล่อง "Instruments" ด้านบนต้องเพิ่มขึ้น 1 ด้วย — ส่วน Overdue, Due ≤ 60 days และ Not due ต้องไม่เปลี่ยน
6. เปิดฟอร์ม Job → ปุ่ม "Register" ข้างรายการ → "+ Register new instrument" ต้องยังใช้ได้เหมือนเดิม
