# Phase 63A correction — RESULT

Date: 2026-10-26. Nothing committed. Model: Sonnet 5.5.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)
- Branch: `feature/trace-ui` (other local branches exist; none checked out).
- Worktrees: one only, `C:/Users/seela/Desktop/LIMS-New` on `feature/trace-ui`.
- `git status`: 49 changed/untracked entries, the expected uncommitted 61A–63A work. Left alone.
- Dev server: `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (parent `npm run dev`, PID 21232 / 34232) — runs from the main project directory.
  Nothing runs from LIMS-New-Backup. The other node processes are the PDF-viewer MCP server.

## 2. Tests and checks

| | Test files | Tests | Pass | tsc | build |
|---|---|---|---|---|---|
| Before | 242 | 4132 | 4132 | exit 0 | not run |
| After | 243 | 4136 | 4136 | exit 0 | `npm run build` — "built in 27.90s" (only the usual >500 kB chunk warning) |

The +1 file / +4 tests are the new `phase63aCorrectionTexts.test.ts`. Run with `--testTimeout=30000`.

## 3. Files changed
- `src/pages/equipment/EquipmentDetailPage.tsx` (CRLF kept: 3083 CR / 3083 LF before and after)
  - label -> `ค่าความไม่แน่นอน (%)`
  - help -> `ค่าจากใบ certificate ของมาตรฐานอ้างอิง — เว้นว่างได้หากไม่ใช้`
- `src/services/referenceStandardVariables.ts` (LF kept)
  - `checkDivisorAgreement`: `so forces from this equation would be off` -> `so values from this equation would be off`
  - `checkOutputUnitRecognised`: new neutral message (exactly as the prompt)
- `src/services/__tests__/phase61aDisplacementStandards.test.ts` — line 196 only:
  - before: `... which is not a known force unit (N, kN, kgF, gF). Force cannot be converted until this is corrected.`
  - after:  `... which LIMS does not recognise. Values cannot be converted until this is corrected — choose an Output Unit from the list.`
- NEW `src/services/__tests__/phase63aCorrectionTexts.test.ts` (4 tests, jsdom; the UI check is built with
  `React.createElement` because the file is `.ts`):
  - `checkOutputUnitRecognised("kg")` gives the new text and no "force".
  - `checkDivisorAgreement` divisor 1000 contains "values from this equation", no "force" (any case).
  - divisor 1 / recognised unit still give `null`.
  - Real `EquipmentDetailPage`, Add Equation modal: both Thai texts render; "Stage D", "LCDB", "Uncertainty Budget" absent.
  The existing `phase63aEquationTexts.test.tsx` was copied for its setup, not edited.
- This RESULT file.

No calculation, unit list, warning `kind` or warning condition changed. The code comment on line 2100
(`Stage D — LCDB u_cal/A/B/C`) is left as the prompt said.

## 4. Task 1 grep (`Stage D|LCDB|force unit|cannot be converted|forces from this equation|off by a factor`, case-insensitive, `src`)
Non-test hits: `EquipmentDetailPage.tsx:1933` (comment), `:2100` (comment), `:2103` and `:2148` (changed),
`conversionRuleValidation.ts:86` (a different message, both-force-unit rule, not in scope),
`pdfTemplateRenderer.ts:1098` (unrelated), `forceUnits.ts:4`, `types/index.ts` (comments),
`recordingGridDocument.ts:226,230` (comments), `referenceStandardVariables.ts:195` (comment), `:559`, `:578` (changed).
Test hits: `phase61aDisplacementStandards.test.ts:5` (comment), `:196` (the one asserted message, updated);
`phase63aEquationTexts.test.tsx:58` (`OLD_TEXTS` "not-present" list — still true); `conversionRuleValidation.test.ts`,
`recordingGridDocument.test.ts`, `referenceStandardOptions.test.ts`, `phase63aReportUnitBox.test.tsx`,
`trace.test.ts:14` (titles/comments, no assertion on the changed texts).
A second grep on `not a known|Those disagree|stores a divisor|checkDivisorAgreement|checkOutputUnitRecognised`
found `unitScaling.test.ts:174-178`, which asserts only that the divisor message contains `1000` and `N`
— still true. No test other than the permitted line fails on the new texts (full suite green).

## 5. Statements in the prompt found wrong or loose
- "Existing test ... `phase61aDisplacementStandards.test.ts`" — that file is **untracked** in git (`??`), i.e. part of the uncommitted 61A work, not a committed test. The edit is still the one line allowed.
- "the only literal hit found by the planner" is correct; no pattern hit either.
- The prompt says the new test file is `.ts` and also wants a rendered-modal assertion; a `.ts` file cannot hold JSX, so `React.createElement` is used. No extra file was added (an extra `.tsx` I first wrote was deleted before the final run).

## 6. Owner check (Thai, 4 steps)
1. เปิด Equipment -> เลือกเครื่องมือ -> แท็บ Conversion Equations -> กด Add Equation
2. เลื่อนลงมาที่กลุ่มค่าความไม่แน่นอน: หัวข้อต้องเป็น "ค่าความไม่แน่นอน (%)" ไม่มีคำว่า Stage D
3. ข้อความใต้ช่อง u_cal / A / B / C ต้องเป็น "ค่าจากใบ certificate ของมาตรฐานอ้างอิง — เว้นว่างได้หากไม่ใช้" ไม่มีคำว่า LCDB
4. (ถ้ามีสมการที่ Output Unit เป็นหน่วยเก่า เช่น kg) การ์ดสมการต้องขึ้นคำเตือนว่า "...which LIMS does not recognise. Values cannot be converted..." โดยไม่มีคำว่า Force
