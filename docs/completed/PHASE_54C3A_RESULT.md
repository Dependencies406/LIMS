# Phase 54C3A — RESULT: the record table prints the standard's name; a blank free Remark is not missing data

**Status: BUILT 2026-10-21, no STOP.** Owner rulings 1A and 4A on the 54C3 gate (`docs/PHASE_54C3_RESULT_STOPPED.md` §3).
**226 files / 3867 tests, all passed** (baseline 225 / 3849; +1 file, +18 tests). tsc 0. No existing test was edited.
Uncommitted and not deployed. No owner screen check in this phase: the owner checks both changes in the 54C3 re-run.

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `feature/trace-ui` |
| `git worktree list` | one: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status` | 366 entries before (earlier phases' uncommitted work, plus the 54C3 RESULT and this prompt) |
| node processes | `npm run dev` (PID 22540) and vite `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 23832); the rest are the PDF-viewer MCP server under `C:\Users\seela\AppData\Local\npm-cache\_npx\…`. **Nothing runs from `LIMS-New-Backup`** |
| Baseline `npm.cmd test` | 225 files / 3849 tests, all passed |
| Baseline `npx.cmd tsc --noEmit` | exit 0 |
| After | **226 files / 3867 tests, all passed; tsc exit 0** |

`git status` after: the same entries, plus two new untracked files (`recordStandardLabel.ts`, the new test) and
this RESULT. The four edited source files were already modified or untracked by earlier phases, so they don't
show as new entries.

---

## 2. Task 1 — gate answers (no STOP)

**a. Callers of `formatRecordValueForPdf`** (grep of all of `src/`). The non-test callers are exactly the four
in the facts:
`renderRecordTable.ts:959` (layout widths, was :940), `:1206` (draw row heights, was :1183), `:1337` (draw, was
:1314), and `pdfTemplateRenderer.ts:1430` (measure, was :1418). The builder canvas preview does **not** call it:
nothing under `src/modules/` does. Every other hit is a test (`renderRecordTable.test.ts`,
`phase54c1RecordTableNumberFormat.test.ts`, `phase50bDirectionRecordTable.test.ts:288`,
`phase51RecordTableColumns.test.ts:178`, `formulaColumnDecimals.test.ts`). None of them passes a `standard`
column with labels, and the new parameter is optional, so their results are unchanged.

**b. Existing tests whose expectations could change: none.**
- Of the test files that print a record table, five also mention a standard key or a Force template.
  - `phase50bDirectionRecordTable`: prints `TABLE_COLUMNS` (`:253`, no `M_STD`) and `['M_PT']`.
  - `phase50h2aRecordTableHeader`: prints `RESULTS_COLUMNS` / `CLASS_COLUMNS`.
  - `phase50h2aCertificateFont`: prints `['M_PT', 'M_CLS']`.
  - `phase50h2ForceCertificatePdfTemplate`: the certificate tables, without `M_STD`.
  - `formulaColumnDecimals`: has no standard column in its tables.
- No test asserts a missing-data list for a `record.directions.<id>.remark` key. The only `.remark` hits are the
  50D3 storage tests (`phase50d3FreeRemark.test.ts`, `phase50d3RemarkBox.test.tsx`), which do not print.
- Confirmed by the full suite: everything passed.

**c. `pdfTemplateRenderer.ts:1034-1035` (now :1036-1041)** is `renderImageElement`. An unresolved image prints
the missing-data label with Continue unless the key is a signature key. A blank remark reaches it only if
someone binds an image element to a remark key. I gave it the same exemption ("the same places") and tested it.

---

## 3. Files changed (exactly the allowed ones)

| File | Lines (after) | What |
|---|---|---|
| `src/services/pdf-renderers/recordStandardLabel.ts` (new, 37 lines, LF) | all | `equationName` (moved here unchanged) and `recordStandardLabels(record)` |
| `src/services/pdf-renderers/renderRecordTable.ts` (CRLF: 1338 lines / 1338 CR before, 1357 / 1357 after) | 14, 232-250, 906-907, 959, 1082-1083, 1133, 1206, 1337 | import; new optional 5th parameter + the label branch; `computeRecordTableLayout` param; the three call sites; labels built once in `renderRecordTable` |
| `src/services/pdfTemplateRenderer.ts` (LF) | 37-38, 980-982, 1036-1041, 1360-1361, 1371, 1430 | imports; text-path and image-path exemption; labels built once in `measureRecordTableHeights`, passed to its layout and row heights |
| `src/services/pdf-renderers/renderStandardsTable.ts` (LF) | 33 (import), local `equationName` (7 lines) removed | uses the moved function; its output is unchanged |
| `src/services/pdfDataResolver.ts` (LF) | 50-61, 585-587 | `isRecordDirectionRemarkKey`; used by `validateTemplate` |
| `src/services/__tests__/phase54c3aStandardLabelAndRemark.test.ts` (new, 544 lines) | all | 18 tests |
| `docs/PHASE_54C3A_RESULT.md` (new), `docs/PHASE_54_STATUS.md` (54C3A row) | | report |

No fixture, recorder template, Firestore rule, builder file, dependency or existing test was touched. Nothing
was committed or deployed.

---

## 4. What each change does

**Standard name (1A).**
- `recordStandardLabels(record)` maps each key of `record.standardSnapshots` to
  `` `${equipmentCode || equipmentId} - ${equationName(snapshot)}` `` (a blank or spaces-only code counts as
  missing). For the golden record that gives exactly the Excel's names, e.g. "CAL-FRC-003 - Tensile 2-20 kN".
- `formatRecordValueForPdf(value, column, conversion?, numberFormat?, standardLabels?)` returns the label only
  when all three hold: `column.type === 'standard'`, the value is a string, and the map has it. Every other case
  takes exactly the old path:
  - a key with no snapshot still prints the key, as the grid does;
  - null still prints '';
  - number, formula and text columns are unchanged.
- I made it a separate parameter, not part of `conversion`: a name is not a unit conversion, and callers that
  pass no conversion can still pass it.
- `renderRecordTable` and `measureRecordTableHeights` each build the map once per table from the record being
  printed. Both pass it to `computeRecordTableLayout` (widths) and to their row-height and draw calls.
- `equationName` now lives in `recordStandardLabel.ts`. `renderStandardsTable` imports it, so the standards
  table and the record table can never name an equation differently.

**Blank free remark (4A).**
- `isRecordDirectionRemarkKey(key)` is `/^record\.directions\.[^.]+\.remark$/`: one direction id, exactly
  `.remark`.
- It is used exactly where `isRecordSignatureKey` is: `validateTemplate` skips the key, the text path prints ''
  instead of the missing-data label, and so does the image path.
- A typed remark resolves and prints as before. Any other `directions` key (`remarkX`, `remark.text`) is
  checked as before.

---

## 5. Tests (`phase54c3aStandardLabelAndRemark.test.ts`, 18)

All of them print through `renderTemplateWithContext` or `renderRecordTable` / `measureRecordTableHeights`, on
the golden 49I Force record committed on `FORCE_REV3_TEMPLATE` with the 50H2 snapshots.

| # | What it proves |
|---|---|
| 1 (×2) | Tension and Compression tables `M_PT, M_STD`: each row prints its point and the Excel's own name (the fixture's `input.STD`), the names are the four Excel strings, and no printed text contains "::" |
| 1 | `recordStandardLabels` = one Excel name per frozen standard |
| 2 | A wrapping name (one snapshot made long, 160 pt table, wrap): measured row heights = drawn row heights, some taller than 18 pt, no "::" |
| 2 | Column widths come from the name: layout widths with names ≠ without, the drawn widths = with names, and measure agrees with the draw |
| 3 | `formatRecordValueForPdf`: name / key without a name / other key / text column unchanged / null and undefined '' |
| 3 | A row whose standard was not frozen prints its key; the other rows print names |
| 3 | No snapshots at all: every key prints as before; `recordStandardLabels(undefined)` is `{}` |
| 3 | No (or blank) equipment code → equipment id; an equipment code wins; no equipmentName → the whole displayName |
| 4 | `dataRecordStandardsTableCells` of the golden record equals, string for string, the cells measured in 54C3 before the move |
| 4 | `equationName` strips "Standard Load Cell — " |
| 5 | The key test is exact (10 negative keys, including `record.directions.T.rows`); signature keys unchanged |
| 5 (×2) | Remark absent / "": not in missingData; prints nothing. With Continue the three control keys print "-" and the remark and the unsigned signature print nothing |
| 5 (×2) | The same for an image bound to the remark key (only the control image draws "-") |
| 5 | A typed remark prints "Machine adjusted" |
| 5 | A signed signature still prints its name |

The 54C1 / 50E standards-table tests in the existing suite still pass, which covers the certificate layout too.

---

## 6. Mutation checks (each applied alone, the new test run, the file restored byte for byte)

| Mutation | New test |
|---|---|
| M1 draw site drops the names | 4 failed |
| M2 draw row-height site drops the names | 1 failed |
| M3 layout pass (`cellTextFor`) drops the names | 1 failed |
| M4 measure row heights drop the names | 1 failed |
| M5 measure layout drops the names | 1 failed |
| M6 the label branch disabled | 6 failed |
| M7 `validateTemplate` exemption removed | 4 failed |
| M8 text-path exemption removed | 2 failed |
| M9 image-path exemption removed | 2 failed |
| M10 the key regex not anchored at the end | 6 failed |

M2, M4 and M5 first survived: with the real names, the key and the name happened to wrap to the same line
counts. I made one snapshot's name much longer than its key in the wrap test, after which all three failed.
Every restore was checked equal to the original bytes (CRLF kept on `renderRecordTable.ts`).

---

## 7. What in this prompt proved wrong

- **Task 4.5 "record.directions.T.rows stay reported as missing"**: on a committed record `rows` exists (the
  direction's points), so it resolves and is never missing. I used `record.directions.T.remarkX`,
  `record.directions.T.remark.text` and `record.remark` as the "still missing" controls. `…T.rows` is in the
  key test as a negative instead.
- The line numbers moved with the edits (listed in §2a and §3). Every fact was otherwise as stated: the four
  callers, the key format, the snapshot fields, `equationName`, the remark storage, and the signature exemption
  at three places (the third is the image path).
- Not verified by a new test: that a Draft preview's record carries `standardSnapshots`
  (`calibrationRecordService.ts:1735`, read only). If it does not, a Draft preview prints the keys, as before.

---

## 8. What comes next

The planner rewrites the 54C3 prompt with the rulings: 2A (separate front pages, 10 pages / 6 for one
direction), 3A ("v_eff"), 5 and 6 accepted, and the RawData residual row's standard printed as "-". The owner's
screen check for this phase is part of that run: the Standard column prints "CAL-FRC-003 - Tensile 2-20 kN",
and a direction without a free Remark prints with no missing-data warning. Hosting must be deployed with or
before 54C3's template for the names to show in the app.
