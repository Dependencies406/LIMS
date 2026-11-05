# Phase 63A — RESULT: neutral Conversion Equation texts; Reporting unit hidden when unused

**Date:** 2026-10-26 · **Model:** Claude Opus 5.5 · **Branch:** feature/trace-ui · **Not committed** (as instructed)

**History:** the first pass stopped at the Task 1 gate (§4). The owner then gave **ruling A** (2026-10-26):
*"you may edit phase49f2RecordEntryDirections.test.tsx and builderTabInventory.test.tsx so their templates use
REPORT_TO_N where the test is about the reporting unit. Keep the LCDB Thai text unchanged. Continue Phase 63A from
Task 2."* Tasks 2–5 were then done.

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one only: `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]` |
| `git status` | the expected uncommitted 61A/61B/62/63 work — left alone |
| Dev server | PID 34232 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent PID 21232 `npm run dev`) |
| LIMS-New-Backup | nothing runs from it. Other node processes are the PDF viewer MCP server (npx cache), not the project. |

## 2. Tests, tsc, build

| | Before | After |
|---|---|---|
| `npx vitest run --testTimeout=30000` | 239 files / 4110 tests / 4110 pass | **242 files / 4132 tests / 4132 pass** |
| `npx tsc --noEmit` | exit 0, no output | **exit 0, no output** |
| `npm run build` | — | **exit 0** (built in 1 m 8 s; the usual >500 kB chunk warning only) |

+3 files / +22 tests = the three new test files (12 + 8 + 2). The two existing test files edited under ruling A
pass (49F2: 10/10, builderTabInventory: 14/14).

## 3. Files changed or created

| File | Change |
|---|---|
| `src/pages/equipment/EquipmentDetailPage.tsx` | 4 strings only (§5). No logic, option list or layout change. |
| `src/services/recordingGridDocument.ts` | new exported `templateUsesReportUnit(template)` + `DIR_UNIT_PATTERN`, below `templateReferencesReportUnit` (unchanged) |
| `src/modules/recorder/components/DirectionPanel.tsx` | import; `usesReportUnit` memo; the Reporting unit block (label + select / read-only text) wrapped in `{usesReportUnit && (…)}` — same label, id, aria-label, options |
| `src/modules/recorder/components/TestDataRecordPreview.tsx` | import; `usesReportUnit` memo; no-direction box condition `!hasDirections && usesReportUnit` |
| `src/pages/RecordEntryPage.tsx` | import; `usesReportUnit` memo; no-direction box condition `!hasDirections && usesReportUnit` |
| `src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx` | **ruling A**: `templateInput` gains one column `{ id: 'F', label: 'Reading in N', order: 3, type: 'formula', expression: 'M_R * REPORT_TO_N' }` (both variants). No assertion changed. |
| `src/pages/__tests__/builderTabInventory.test.tsx` | **ruling A**: column ERR expression `READ_R1` → `READ_R1 / REPORT_TO_N`. No assertion changed. |
| `src/services/__tests__/phase63aReportUnit.test.ts` | NEW — Task 4a, 4d |
| `src/pages/__tests__/phase63aReportUnitBox.test.tsx` | NEW — Task 4b, 4c |
| `src/pages/equipment/__tests__/phase63aEquationTexts.test.tsx` | NEW — Task 4e |
| `docs/PHASE_63A_RESULT.md` | this file |

Line endings kept as they were (EquipmentDetailPage, recordingGridDocument, DirectionPanel CRLF; the others LF).
Not changed: any calculation, `REPORT_TO_N`, `FORCE_UNITS`, commit logic, templates, records, PDFs, service
messages, fixtures. The stored `reportUnit` of a record is never touched — only its control is not rendered.
`templateReferencesReportUnit` and the "no reporting unit set" hints that use it are unchanged.

## 4. Gate findings (Task 1) — kept for the record

### 4.1 Anchors
All anchors confirmed by content (sizes 139,069 / 24,140 / 33,509 / 84,534 B as stated), except the
TestDataRecordPreview box starts at :571, not :572.

### 4.2 Existing tests that touch the box (step 5)

| Test | Line | Template | Uses the reporting unit? |
|---|---|---|---|
| phase49f2RecordEntryDirections.test.tsx | :202, :273, :277, :328 | own template, no REPORT_TO_N | **No → the STOP**; fixed by ruling A |
| builderTabInventory.test.tsx | :228 | own template, no REPORT_TO_N | **No → the STOP**; fixed by ruling A |
| phase49jTestDataRecordPreview.test.tsx | :258 | FORCE_TEMPLATE | yes |
| phase50d2CertificateTextScreens.test.tsx | :408 / :465 | FORCE_TEMPLATE / own with `{DIR_UNIT}` in a text block | yes / yes |
| phase49f2RecordEntryDirections.test.tsx | :216, :326 | — | assert the box absent; unaffected |

`MockupHarness.test.tsx` uses the builder's old "Report unit" select in `MockupHarness`
(RecorderTemplateBuilderPage.tsx:2944), no longer mounted — out of scope, untouched.

## 5. Text table (Task 1 step 3 / Task 2) — EquipmentDetailPage.tsx

| Line | Before | After |
|---|---|---|
| :1909 | placeholder `e.g. Load Cell Calibration Curve` | `e.g. Calibration curve` |
| :1924 | placeholder `e.g. mV/V, kN, N` | `Unit of the standard's reading` |
| :1956 | option suffix `(not a known force unit)` | `(unknown unit)` |
| :1998 | placeholder `e.g. 1, 1000, 9.81` | `e.g. 1` |
| :2103 | `ค่าความไม่แน่นอน (%) — Stage D` | not changed — no force word |
| :2148 | `ค่าจาก LCDB ของมาตรฐานอ้างอิง …` | **not changed — owner ruling 2026-10-26** |
| Output Unit options | FORCE_UNITS + Length group | not changed — option list (out of scope) |
| card warning | `"…" has output unit "…", which is not a known force unit (N, kN, kgF, gF). Force cannot be converted until this is corrected.` | **not changed — from referenceStandardVariables.ts:578** (owner to decide) |
| card warning | `"…" stores a divisor of …, so forces from this equation would be off by a factor of …` | **not changed — from referenceStandardVariables.ts:556-560** (owner to decide) |

No test asserted any of the four old strings. `phase61aDisplacementStandards.test.ts:196` asserts the service
message above, which is unchanged.

## 6. Reporting-unit readers (Task 1 step 4) and the helper's rule

| Reader | Where | Triggered by the recorder template? |
|---|---|---|
| `env.REPORT_TO_N = forceUnitToNewtons(reportUnit)` | recordEnvironment.ts:157 | **Yes** — any expression naming REPORT_TO_N |
| `DIR_UNIT` text placeholder | calibrationRecordService.ts:546, :931; TestDataRecordPreview.tsx:401, :416; textFunctions.ts:55 | **Yes** — `{DIR_UNIT}` in a report text block (refused in summary warnings) |
| `findColumnUnitReportUnitMismatches` | recordingGridDocument.ts:221 | silent without a unit; force units only |
| `checkOptionWarnings` range check | referenceStandardOptions.ts:225 via useLiveRecalculation.ts:161 | STD_* force columns + a force-unit standard only; skipped for mm |
| `{DIR_UNIT}` in a PDF record-table cell | renderRecordTable.ts:684-770 | **No — PDF template**, invisible to the helper |
| Standards table "Unit conversion" column | renderStandardsTable.ts:175-232 | **No — PDF template**; mm standards print "None" regardless |
| Builder "Report unit" select | RecorderTemplateBuilderPage.tsx:3002-3150 (`MockupHarness`) | not mounted |
| Stored/copied field | calibrationRecordService.ts:276/297/340/574/1034/1116/1529 | storage only |

**`templateUsesReportUnit` is true when** `templateReferencesReportUnit` is true (REPORT_TO_N in a section formula
column or a summary-field expression), **or** REPORT_TO_N is in a summary-field `warning`, **or** a report-block
table formula column names REPORT_TO_N, **or** a report text block contains REPORT_TO_N or DIR_UNIT.
Custom functions are not scanned: their bodies may use parameters only (validator.ts:450-459).

## 7. New tests (Task 4)

| | File | What it proves |
|---|---|---|
| a | phase63aReportUnit.test.ts | FORCE_TEMPLATE, FORCE_CERT_TEMPLATE, FORCE_REV3_TEMPLATE → true; CROSSHEAD_TEMPLATE → false; plain template → false; `{DIR_UNIT}` in a text block only → true (and `templateReferencesReportUnit` stays false); block formula / summary warning / section formula / summary field with REPORT_TO_N → true; a table block without `columns` does not throw |
| b | phase63aReportUnitBox.test.tsx | Test Data, Force, tick Tension → "Tension reporting unit" select with kN; Test Data, Crosshead, tick Ascending → no label, no select (Resolution still there); DirectionPanel read-only: Force shows "Reporting unit" + "kN", Crosshead shows neither even with `reportUnit: 'kN'` stored |
| c | phase63aReportUnitBox.test.tsx | TestDataRecordPreview and RecordEntryPage (real page, 49F2 harness, draft), no directions: shown with a REPORT_TO_N column, hidden without. RecordEntryPage needed no new mocks. |
| d | phase63aReportUnit.test.ts | Crosshead golden case-b rows, AS and DS: `null`, `'kN'` and `'N'` give identical rowResults, summary and warnings (and the case computes: class A, LL 4) |
| e | phase63aEquationTexts.test.tsx | real EquipmentDetailPage → Conversion Equations → Add Equation shows the three new placeholders; Edit of an equation with output unit "kg" shows "kg (unknown unit)"; none of the four old strings is in any text or placeholder. `conversionEquationService.subscribe` is spied because the fake Firestore's onSnapshot never calls back. |

## 8. Statements in the prompt found wrong or incomplete

1. **Task 3 premise:** hiding the box broke 4 assertions in 2 existing tests (§4.2) — resolved by ruling A.
2. The `DIR_UNIT` file list calls `renderRecordTable.ts` "report text". It is the **PDF template's** record-table cell
   marker, which a recorder-template helper cannot see. A PDF template for Crosshead that prints `{DIR_UNIT}` prints
   blank (as it does today when no unit is chosen).
3. The `DIR_UNIT` list is incomplete: TestDataRecordPreview.tsx, evaluator.ts, textFunctions.ts, validator.ts also use it.
4. Readers missing from the prompt: the `checkOptionWarnings` range check and the PDF standards table "Unit conversion"
   column. Neither affects Crosshead (mm).
5. The TestDataRecordPreview box starts at :571, not :572.

Not checked in a browser: the app needs the owner's sign-in. The owner check below covers it.

## 9. Owner check (ตรวจด้วยตา)

1. เปิด Equipment → เลือกเครื่องใดก็ได้ → แท็บ **Conversion Equations** → กด **Add Equation**
2. ช่อง Equation Name แสดง `e.g. Calibration curve`, ช่อง Input Unit แสดง `Unit of the standard's reading`,
   ช่อง Divisor แสดง `e.g. 1` — ไม่มีคำว่า Load Cell, kN, mV/V, 9.81
3. ปิดหน้าต่าง (Cancel)
4. Recorder Templates → เปิด template **Crosshead** → แท็บ **Test Data** → ติ๊ก **Ascending performed**
5. ในกล่อง Ascending: **ไม่มีช่อง Reporting unit** (ยังมีช่อง Resolution และ Unit ตามเดิม)
6. เปิด template **Force** (หรือ record Force ที่เป็น draft) → Test Data → ติ๊ก **Tension performed**
7. ในกล่อง Tension: **ช่อง Reporting unit ยังอยู่** เลือก kN ได้เหมือนเดิม
8. ทำ owner check ของเฟส 63 (PHASE_63_RESULT §6 ข้อ 5–10) ต่อจนจบ: ได้ Class A, Reported U 0.36 / 0.36, LL 4
