# Phase 68C — RESULT (2026-11-04)

Built after the owner chose **Option A** (§4) on 2026-11-04. Not committed, not deployed. No Firestore/Storage writes.
§1–§6 are the original gate report (written before the ruling); §7–§12 are the build.

## 7. Test first, then pass

- New `src/components/__tests__/InstrumentPickPopup.test.tsx`, run alone before any code:
  `Error: Failed to resolve import "../../utils/instrumentPick" ... Test Files 1 failed (1), Tests no tests`, exit 1.
- After the code: 1 file / 16 tests passed, exit 0. Covers prompt tests 1–11 plus 6b (filter in the popup), 6c (backdrop /
  Cancel), 7b (stored serial refused), 9b (failed save), 11b (row with values asks first; Cancel keeps, OK replaces).

## 8. Baseline vs final

| Check | Baseline | Final |
|---|---|---|
| Full suite (`npx.cmd vitest run --testTimeout=30000`) | 270 files / 4832 tests passed, 2 RPC-timeout errors, exit 1 | 271 files / 4848 tests passed (+1 / +16), 2 RPC-timeout errors (`Timeout calling "onTaskUpdate"`), exit 1 |
| Six JobModal files | 6 files / 60 tests, exit 0 | 6 files / 60 tests, exit 0 |
| `npx.cmd tsc --noEmit -p tsconfig.json` | — | exit 0 |
| `npm.cmd run build` | — | exit 0 (only the usual chunk-size warning) |

No failing test in either suite run; exit 1 is the known worker RPC timeout only.

## 9. Files changed (post-edit lines)

- `src/utils/instrumentPick.ts` (new, 1-77): `InstrumentFill`, `instrumentChoices` (buildEquipmentRows → this customer →
  newest first → `buildInstrumentList(...).items`, same as CustomerDetailPage), `fillFromInstrument`,
  `instrumentPickNeedsConfirm`, `filterInstrumentChoices`, `storedSerialClash`.
- `src/components/InstrumentPickPopup.tsx` (new, 1-278): list mode (filter, 4 columns, Incomplete badge) and register mode
  (10 fields from `INSTRUMENT_FIELDS`, checks a → b → c, `saveCustomerInstrument({...form, customerCode}, null)`, then
  `onPick(trimmed values, 'register')`).
- `src/components/__tests__/InstrumentPickPopup.test.tsx` (new, 1-565).
- `src/components/JobModal.tsx` — additions only (+99, 0 lines removed): imports 31-34; state, register subscription while the
  popup is open, `openInstrumentPick`, `applyInstrumentPick` 1387-1448; popup render 1851-1865; card "Register" button
  3085-3093; table "Register" button 3664-3672.
- `src/components/__tests__/ItemSearchPopup.test.tsx` — :362 and :406 only (owner ruling A): `getByTitle(X)` →
  `getAllByTitle(X).find((b) => b.textContent !== 'Register')`.
- `docs/PHASE_68C_RESULT.md` (new), `docs/PHASE_68D_STATUS.md` (68C row → "built, not verified"; R25–R28 added).

## 10. git status vs saved baseline

Only these differ: ` M src/components/JobModal.tsx`, ` M src/components/__tests__/ItemSearchPopup.test.tsx`,
`?? docs/PHASE_68C_RESULT.md`, `?? src/components/InstrumentPickPopup.tsx`,
`?? src/components/__tests__/InstrumentPickPopup.test.tsx`, `?? src/utils/instrumentPick.ts`
(plus `docs/PHASE_68D_STATUS.md`, edited after the comparison, as the prompt asks). All line endings LF, as before.

## 11. Facts in the prompt that were wrong

1. **Blocking (§4):** the "same tooltips" design breaks `ItemSearchPopup.test.tsx:362/:406` → owner ruling A.
2. Last suite "exit 0": today exit 1 from the RPC timeout (counts matched).
3. CustomerDetailPage list is at :105-130, not :112-130; `serialKeyOf` is :137-140, not :137-141.
4. Not in the prompt: `buildEquipmentRows` only makes rows for items with a valid calibration date or in a Completed job,
   so a serial typed only in an open, undated job does not appear in the list (same as the customer page).

## 12. Judgement calls for the owner

- **Card layout button shows the word "Register"** (the other card buttons are icons), so it can be found by name.
- **Confirm only for a list pick.** A just-registered instrument fills the row without asking (prompt: "no second confirm"),
  even if the row already had values — the form was pre-filled from that row.
- **Register is off while the register is loading or failed** (check (b) needs it). A failed job load only blocks the list,
  with "Could not load the instrument list."; reopening retries, like Item Search.
- **The open job's own saved items are included** in the list (the customer page includes them too). Item Search leaves the
  open job out.
- **Popup cannot be closed while saving** (backdrop, Cancel and Back are off), so a save never fills a row after the popup closed.
- **The job list is a snapshot** taken when the form loaded; the register part is live while the popup is open.
- **Picking does not resolve the equipment type** and never calls `getConfigByEquipmentName` — Name is untouched (R26).
- Register form messages: missing fields use the instrument page's text `Please fill in: <labels>.`

## 13. Owner browser checks (ไม่ต้อง deploy rules)

1. เปิด Job ใหม่ ยังไม่เลือกลูกค้า: ปุ่ม "Register" กดไม่ได้ และเมื่อชี้เมาส์ค้างไว้จะขึ้น "Pick the customer from the customer list first"
   (ดูทั้งมุมมองการ์ดและมุมมองตาราง)
2. เลือกลูกค้าจากรายชื่อ แล้วกด "Register" ที่รายการหนึ่ง: หน้าต่างแสดงเครื่องมือชุดเดียวกับหน้าลูกค้า มีป้าย Incomplete
   และพิมพ์ Serial บางส่วนในช่องค้นหาแล้วรายการถูกกรอง
3. เลือกเครื่องมือหนึ่งรายการ: Manufacturer, Model, S/N, Asset Tag และ Location ถูกเติม ส่วนประเภทการสอบเทียบ (ชื่อรายการ)
   ไม่เปลี่ยน ถ้ารายการนั้นมีค่าอยู่แล้ว ระบบจะถามก่อน
4. แก้ Location ใน Job แล้วบันทึก: หน้าเครื่องมือ (Instrument) ยังแสดง Location เดิม
5. กด "+ Register new instrument": เว้น Dossier No. ว่าง → ระบบไม่ยอมบันทึก; ใส่ Dossier No. ที่มีอยู่แล้ว → ไม่ยอมบันทึก
   และขึ้นข้อความเดียวกับหน้าเครื่องมือ; กรอกครบถูกต้อง → รายการใน Job ถูกเติม และเครื่องมือใหม่ขึ้นในหน้าลูกค้า
6. Item Search (ปุ่มแว่นขยาย / "Find") ยังทำงานเหมือนเดิม ทั้งมุมมองการ์ดและตาราง

## 1. Pre-work

- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`
- `git status --short`: 188 lines, saved to the session scratchpad as the baseline (dirty tree, as expected)
- node processes (full command lines):
  - 35904 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - 2364 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (the dev server, from LIMS-New)
  - 5104, 30940, 23824: `npx-cli.js -y @modelcontextprotocol/server-pdf --stdio`; 40864, 25632, 29408: the matching
    `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js --stdio` (PDF viewer tool, not the app)
- Nothing runs from LIMS-New-Backup.

## 2. Gate table (Task 1.1)

| Fact in Context | Real file:line | Match |
|---|---|---|
| `Equipment` is types/index.ts:103-133; `assetTag?` :110; `machineLocation` :114; has name, manufacturer, model, serialNumber | `src/types/index.ts:103-133`, :110, :114, :105-108 | yes |
| A job item has no machine-name field; `name` is the calibration type | `src/types/index.ts:103-133` (no other name field); `JobModal.tsx:1202-1213` | yes (see 1.2) |
| `INSTRUMENT_FIELDS` (10 labels of R2) | `src/services/customerInstrumentList.ts:46-57` | yes |
| `REQUIRED_INSTRUMENT_FIELDS` | `customerInstrumentList.ts:59` | yes |
| `dossierKeyOf` | `customerInstrumentList.ts:62-64` | yes |
| `missingRequiredFields` | `customerInstrumentList.ts:67-69` | yes |
| `buildInstrumentList(customerCode, rows, instruments)` → `{ items, noSerialRows }`; item has serialKey, instrument \| null, display, missing | `customerInstrumentList.ts:128-191`, item type :71-89 | yes |
| `subscribeToCustomerInstruments(customerCode, cb)` | `src/services/customerInstrumentService.ts:68-85` | yes (has a 3rd optional `onError`) |
| `findInstrumentByDossierKey(key, exceptId = null)` | `customerInstrumentService.ts:91-101` | yes |
| `saveCustomerInstrument(input, existingId)` sets createdAt/createdBy/updatedAt/updatedBy | `customerInstrumentService.ts:112-145` (created* only on create) | yes |
| `buildEquipmentRows` makes the rows; `serialKeyOf` :137-141 | `src/services/customerEquipmentHistory.ts:148`; `serialKeyOf` :137-140 (doc comment :137, function :138-140) | yes (one line off) |
| CustomerDetailPage builds the list at :112-130 | `src/pages/CustomerDetailPage.tsx:105-112` (rows), :114-125 (subscription), :127-130 (list) | lines stale: starts at :105 |
| Instrument page Dossier message | `src/pages/CustomerInstrumentPage.tsx:161` — `Dossier No. "${form.dossierNo.trim()}" is already used by serial ${clash.serialNumber} of customer ${clash.customerCode}.` | yes |
| customerInstruments create rule = signed-in + non-empty customerCode | `firestore.rules:110-121` (create :119-121) | yes |
| Item Search: `loadPreviousJobs` + effect via `jobService.getAllJobs` inside try/catch | `JobModal.tsx:1312-1316` (state), :1318-1341 (load), :1343-1347 (effect) | yes |
| `itemSearchBlockedReason` (two messages) | `JobModal.tsx:1354-1358` | yes |
| `openItemSearch` | `JobModal.tsx:1360-1363` (`applyPreviousCertificate` :1365-1381) | yes |
| `<ItemSearchPopup>` rendered when `itemSearchRow !== null` | `JobModal.tsx:1773-1783` | yes |
| Card layout magnifier before Duplicate | `JobModal.tsx:2992-3003`, Duplicate :3004-3015 | yes |
| Table layout "Find" before "Dup" | `JobModal.tsx:3565-3573`, Dup :3574-3585 | yes |
| JobModal rendered by five files + ItemSearchPopup.test.tsx; jobService mock in the five has no getAllJobs | phase48c, phase49c, phase50h3, CertificateNumberGenerateControl, JobAssignmentModal: `getAllJobs` count 0 each; ItemSearchPopup.test.tsx: 4 | yes |
| Last suite 270 files / 4832 tests, exit 0 | today: 270 / 4832 passed, **exit 1** (2 × `[vitest-worker]: Timeout calling "onTaskUpdate"`, the known RPC timeout) | counts yes; exit differs |
| The five existing JobModal tests never open the popup, so the new code does not affect them (design) | `ItemSearchPopup.test.tsx:362`, `:406` | **NO — see §4** |

## 3. Answers

**1.2** `Equipment` has no field for the machine's own name besides `name` (`src/types/index.ts:103-133`: no, manufacturer,
model, serialNumber, assetTag, calibrationPoint, calibrationMethods, accessories, machineLocation, remark, calibrationDate,
unit, resolution, id, certificateNumber, equipmentTypeId, spreadsheetData, attachments). `name` is the calibration type:
`handleEquipmentTypeNameChange` (`JobModal.tsx:1202-1213`) sets `name` and then calls
`certificateNumberConfigService.getConfigByEquipmentName(value)` with that same value to set `equipmentTypeId`. Both agree
with the prompt.

**1.3** Signatures as found:
- `buildEquipmentRows(jobs: Job[], today: Date): CustomerEquipmentRow[]` — note: it only makes a row for an item with a
  valid calibration date, or any item of a Completed job (`customerEquipmentHistory.ts:164-165`). Test fixtures must follow that.
- `buildInstrumentList(customerCode: string, rows: CustomerEquipmentRow[], instruments: CustomerInstrument[]): { items: InstrumentListItem[]; noSerialRows: CustomerEquipmentRow[] }`
- `subscribeToCustomerInstruments(customerCode: string, callback: (instruments: CustomerInstrument[]) => void, onError?: (error: Error) => void): () => void` — returns the unsubscribe function.
- `findInstrumentByDossierKey(key: string, exceptId: string | null = null): Promise<CustomerInstrument | null>` (returns null for key '').
- `saveCustomerInstrument(input: CustomerInstrumentInput, existingId: string | null): Promise<string>`, where
  `CustomerInstrumentInput = InstrumentFields & { customerCode: string }` (the 10 string fields + customerCode). Saves trimmed values; returns the document id.
- `missingRequiredFields(display: InstrumentFields): string[]` (labels of empty/whitespace required fields).

No signature mismatch.

**1.4 Baseline**
- Six JobModal files: 6 files / 60 tests passed, exit 0.
- Full suite (`npx.cmd vitest run --testTimeout=30000`): 270 files / 4832 tests passed, 2 errors (`Timeout calling "onTaskUpdate"`), exit 1.

## 4. STOP — a design decision in the prompt conflicts with an existing test

The prompt says: reuse `itemSearchBlockedReason` for the new button "with the same tooltips", put the new button directly
after the Item Search button in **both** layouts, and "Do NOT modify existing tests".

The card layout's Item Search button carries its blocked reason in `title`. Two existing wiring tests find that button by
title alone, in the card layout:

- `src/components/__tests__/ItemSearchPopup.test.tsx:362` — `screen.getByTitle(NO_CUSTOMER_TITLE)`
  ('Pick the customer from the customer list first')
- `src/components/__tests__/ItemSearchPopup.test.tsx:406` — `screen.getByTitle(HAS_CERT_TITLE)`
  ('This item already has a certificate number')

`getByTitle` throws "Found multiple elements" when two elements carry the title. A new card-layout button with the same
tooltip makes both tests fail. A wrapper element with the title would match too. So the design cannot be built as written
without changing those two lines. The table layout is not affected (tests use `getByText('Find')`).

The prompt's claim that the existing JobModal tests are not affected holds for the five files (none uses these titles) but
not for `ItemSearchPopup.test.tsx`, which the prompt counts among the six files that must stay green.

**Options for the owner:**
- **A (recommended)** — allow a two-line change in `ItemSearchPopup.test.tsx`: lines 362 and 406 select the Item Search
  button only (e.g. `getAllByTitle(...)` and pick the one that is not "Register"). Design, tooltips and Done-when check 1 stay
  exactly as written. The test's meaning does not change.
- **B** — keep the tests untouched; the new button's blocked tooltip gets a different text, e.g.
  `Pick the customer from the customer list first (register)`. Done-when check 1 would then show that text, which breaks
  "the same tooltips".

## 5. Other notes for the owner (not blocking)

- CustomerDetailPage gets its jobs from `useJobs()` (live list); the Job form will use the jobs Item Search loads once
  (`jobService.getAllJobs`). Both go through `buildEquipmentRows`, so the list is the same, but the Job form's list does not
  update live while it is open (the register part does, via the subscription).
- Card-layout buttons are icon buttons. The prompt asks for a button "Register"; I plan to show the word "Register" in the
  card layout too (small text button), so Done-when check 1 can find it. Say if you prefer an icon there.

## 6. git status

At the gate stop: only `docs/PHASE_68C_RESULT.md` (this file) was new. After the build, see §10.
