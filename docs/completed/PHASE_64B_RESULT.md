# Phase 64B — Result: two number displays for certificate record tables

Built 2026-10-26 on `C:\Users\seela\Desktop\LIMS-New`, branch `feature/trace-ui`. Nothing committed, nothing pushed, nothing deployed.

## 1. Pre-work

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]` |
| `git status --porcelain` | 59 lines before this phase (dirty from earlier phases, as expected) |
| Dev server | PID 11512 `npm-cli.js run dev`; PID 12840 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` — runs from the project folder |
| Other node processes | 6 × `@modelcontextprotocol/server-pdf` (npx cache under `C:\Users\seela\AppData\Local\npm-cache\_npx\…`) — not the app |
| LIMS-New-Backup | nothing runs from it |

Baseline: `npm.cmd test -- --testTimeout=30000` → **245 files / 4162 tests: 4161 passed, 1 failed**, plus 1 vitest worker RPC timeout ("Timeout calling onTaskUpdate", no test attached). The failing test was `src/components/__tests__/JobAssignmentModal.test.tsx > lists the person assigning, so they can assign the job to themselves` (`Unable to find role="option" … /Ann Smith/`). Re-run alone it passes 15/15 — a load flake, unrelated to this phase (no file it touches was edited). `npx.cmd tsc --noEmit` → exit 0.

## 2. Task 1 — gate

### a. Anchors (found by content; line numbers BEFORE the edit)

| Anchor | Prompt | Found |
|---|---|---|
| `types.ts` size | 31,785 bytes | 31,785 bytes ✓ |
| `RecordTableColumnNumberFormat` | :361-364 | :361-364 ✓ |
| `RecordTableElement.columnNumberFormat` | :506 | :506 ✓ |
| `excelNumberText.ts` | 70 lines | 70 lines, 3,158 bytes ✓ (`excelFixedText` :32-46, `excelScientificText` :54-70) |
| `renderRecordTable.ts` | 1357 lines, CRLF | 1357 lines, 1357 CR bytes (all CRLF), 61,826 bytes ✓ |
| entry lookup | :75-78 | :75-78 ✓ |
| `isUsableColumnNumberFormat` | :81-84 | :81-84 ✓ |
| `getRecordTableColumns` plan | :103-121 | :103-143 (plan built :111-128) ✓ — no record in reach |
| `recordTableSource` | :165-180 | :165-179 ✓ |
| `formatRecordValueForPdf` | :240-296 | :240-295, numberFormat branch :285-290 ✓ |
| its three calls | :955-960, :1201-1207, :1332-1338 | :955-959 (`computeRecordTableLayout`, receives column plans), :1201-1206, :1332-1337 ✓ |
| `renderRecordTable(pdf, element, jobData, …)` | :1048 | :1048, reads `jobData?.record` / `jobData?.recordTemplate` :1055-1056 ✓ |
| `pdfTemplateRenderer.ts` measure pass | `getRecordTableColumns` :1321, format :1424-1430 | :1321 ✓, `computeRecordTableLayout` :1366-1374, `formatRecordValueForPdf` :1424-1430 ✓ |
| `types/index.ts` `uucResolution` | :1308 | :1308 ✓ ; `contextSnapshot.item.resolution` :1276 ✓ |
| `effectiveDirectionUuc` | :232-240 | :232-240 ✓ |
| `parseUucResolution` | :319 | :319 ✓ |
| `DECIMALS(x)` | textFunctions :133 | :133 ✓ ; `asRecorded` :341-343 ✓ |
| Panel setters | :1702-1725 | :1702-1725 ✓ ; Decimals input + E checkbox :2005-2029 ✓ |

### b. Where a DRAFT certificate preview gets the Job item's resolution

Path, file:line:
1. `src/components/TemplateBasedRecordPdfGenerator.tsx:261` — a draft is previewed through `calibrationRecordService.buildDraftPreview(...)`.
2. `src/services/calibrationRecordService.ts:1704` `buildDraftPreview` → `readCommitInputs(draft)` reads the Job item **as it is now** (`:710-720`: `currentItemUuc = { uucResolution: item.resolution || '', … }`) → `evaluateForCommit(...)` (`itemUuc: currentItemUuc` :990).
3. In the evaluation each enabled direction runs `const uuc = effectiveDirectionUuc(jobItemUuc, data);` (:498) and is written with `uucResolution: uuc.uucResolution` (:576, comment "Frozen: the values this direction was just evaluated with").
4. `buildDraftPreview` returns the record with `directions: evaluation.directions` (:1734) and `contextSnapshot.item.resolution: evaluation.itemUuc.uucResolution` (:1748).
5. `src/hooks/useTemplatePdfWorkflow.ts:64` → `recordTemplatePrintService.generatePdfBlob` → `prepareRecordDataContext` (`recordTemplatePrintService.ts:85-118`) passes `record` unchanged as `jobData.record` → `renderRecordTable` / `measureRecordTableHeights`.

So the Job item resolution is in reach as **`jobData.record.contextSnapshot.item.resolution`** — no file outside the prompt's list was needed. No STOP.

Committed record: `commitRecord` freezes the same evaluation (`:576` `uucResolution: uuc.uucResolution`), and the no-directions case freezes `contextSnapshot.item.resolution: evaluation.itemUuc.uucResolution` (:1665). So a committed direction always holds the EFFECTIVE r **text**. Note: that text is `''` when both the override and the Job item were blank and no formula needed `UUC_RES`; a template that uses `UUC_RES` (Crosshead's Res%) cannot commit then (`parseUucResolution` → null → awaiting input → commit issue). A blank frozen r takes today's path, as decided.

### c. tsx output (`npx.cmd tsx` on a scratch script calling `numeric.ts` and `callTextFunction('DECIMALS', …)`)

```
roundHalfAwayFromZero(0.0465, 3) = 0.047
roundHalfAwayFromZero(-0.0465, 3) = -0.047
roundHalfAwayFromZero(0.0995, 3) = 0.1
roundHalfAwayFromZero(2.675, 1) = 2.7
DECIMALS(0.01) = 2
DECIMALS(0.005) = 3
DECIMALS(1) = 0
DECIMALS(0.5) = 1
```

### d. Every reader of `RecordTableColumnNumberFormat` / `columnNumberFormat` (src/ and scripts/, non-test)

| File:line | What it does | Effect of a new optional `mode` |
|---|---|---|
| `renderRecordTable.ts` :75-84, :115/:121, :285-290 | lookup, usability check, formatting | updated in this phase |
| `ElementPropertiesPanel.tsx` :1704-1725 | setters; `setColumnDecimals` / `setColumnScientific` rebuild the entry from `decimals`/`scientific` only, so they WOULD drop `mode` | guarded: a column with a valid mode no longer renders those controls (Task 4) |
| `ElementPropertiesPanel.tsx` :2014, :2023-2024 | Decimals value, E checked/disabled | replaced by grey text for a mode entry |
| `templateIdRename.ts` :574-583 | moves the map's keys; copies each value object whole (`map[before[i]]`) | `mode` kept |
| `scripts/createForceDataRecordPdfTemplate.ts` :131-242, :480 | writes `{ decimals }` entries | writes no `mode`; unchanged |
| `types.ts` :361-364, :506 | type | field added |

`isUsableColumnNumberFormat` is called only in `renderRecordTable.ts` (:285 before the edit). Nothing else reads `.decimals` of this type (`recordingGridDocument.ts` :360/:435 and `RecorderTemplateBuilderPage.tsx` read the recorder column's own `numberFormat`, a different type).

## 3. Files changed (line ranges after the edit)

| File | Lines | Change |
|---|---|---|
| `src/modules/pdf-template-builder/types.ts` | 364-374 | `mode?: 'uucResolution' \| 'significant2'` with its comment |
| `src/services/pdf-renderers/excelNumberText.ts` | 9-10, 72-90 | header line; `decimalExponent`, `excelSignificantText` |
| `src/services/pdf-renderers/renderRecordTable.ts` | 13, 15-16, 82-125, 281-287, 295, 336-349, 968-969, 1021, 1146-1147, 1197, 1270, 1401 | imports; `columnNumberFormatMode`; `isUsableColumnNumberFormat` accepts a known mode; **`recordTableResolutionDecimals`** (exported, the one helper); `formatRecordValueForPdf` 6th parameter `resolutionDecimals` + mode branch; `computeRecordTableLayout` param `resolutionDecimals`; draw pass computes and passes it |
| `src/services/pdfTemplateRenderer.ts` | 34, 1362-1363, 1373, 1432 | measure pass imports and passes the same helper's value |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` | 2004-2038 | mode → grey text; otherwise the Decimals input and E box exactly as before |
| `src/services/pdf-renderers/__tests__/phase64bCertNumberDisplay.test.ts` | new, 383 lines | 76 tests |
| `src/modules/pdf-template-builder/components/__tests__/phase64bNumberFormatPanel.test.tsx` | new, 132 lines | 3 tests |

CRLF kept in `renderRecordTable.ts`: after the edit 1421 lines, 1421 CR bytes (65,490 bytes). All other edited files were LF and still are (0 CR bytes).

`textFunctions.ts` was **not** edited: `asRecorded` is reused through the already exported `callTextFunction('DECIMALS', [r])`, which is exactly `asRecorded(r).fraction.length` — the same call the certificate's DECIMALS() makes, so no second digit counter and no export was needed. `recordEnvironment.ts` was not edited (`effectiveDirectionUuc` and `parseUucResolution` were already exported and are called, not copied).

How r is resolved (`recordTableResolutionDecimals`, renderRecordTable.ts:110-125): template with directions → `effectiveDirectionUuc({ uucResolution: record.contextSnapshot.item.resolution }, record.directions[element.directionId])`; template without directions → the same call with no override, i.e. the Job item's. Then `parseUucResolution`; null → `undefined`; DECIMALS > 10 → `undefined`. `undefined` → the cell takes exactly the no-entry path.

## 4. Value → text, from the test run

Copied from `npx.cmd vitest run … --reporter=verbose` (durations removed). Each line is a passing test whose name carries the input and the exact string the code returned. Vitest prints numbers in shortest form, so the prompt's `-0.0092791388959104595` shows as `-0.00927913889591046` and `0.0157747705178800` as `0.01577477051788` (the same doubles).

```
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.04 → "0.040"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.008 → "0.0080"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > -0.00927913889591046 → "-0.0093"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.00096004493010273 → "0.00096"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.0133333333333333 → "0.013"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.0374629183355509 → "0.037"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.01577477051788 → "0.016"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.0465 → "0.047"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > -0.0465 → "-0.047"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.0995 → "0.10"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 9.96 → "10"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 2.675 → "2.7"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 1.3 → "1.3"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.36 → "0.36"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.21 → "0.21"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0.15 → "0.15"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 123 → "120"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 99.5 → "100"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > 0 → "0.00"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > -0 → "0.00"
✓ excelSignificantText: 2 significant figures, trailing zeros kept > NaN → "NaN"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=25 → "-0.0093" [ 25.0018, 25.0022, 25.00232 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=50 → "0.0053" [ 49.99736, 49.99778, 49.99784 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=75 → "0.052" [ 74.96082, 74.96098, 74.9612 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=100 → "0.072" [ 99.92809, 99.92852, 99.92866 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=125 → "0.066" [ 124.91779, 124.91833, 124.91866 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=150 → "0.047" [ 149.93011, 149.93142, 149.93154 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=175 → "0.030" [ 174.94715, 174.974749, 174.94786 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=200 → "0.028" [ 199.9436, 199.94444, 199.94462 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=225 → "0.037" [ 224.91574, 224.9159, 224.91608 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=275 → "0.048" [ 274.86736, 274.86789, 274.8678 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > E% A=300 → "0.039" [ 299.88228, 299.88244, 299.88326 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=25 → "0.0021" [ 25.0018, 25.0022, 25.00232 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=50 → "0.00096" [ 49.99736, 49.99778, 49.99784 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=75 → "0.00051" [ 74.96082, 74.96098, 74.9612 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=100 → "0.00057" [ 99.92809, 99.92852, 99.92866 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=125 → "0.00070" [ 124.91779, 124.91833, 124.91866 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=150 → "0.00095" [ 149.93011, 149.93142, 149.93154 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=175 → "0.016" [ 174.94715, 174.974749, 174.94786 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=200 → "0.00051" [ 199.9436, 199.94444, 199.94462 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=225 → "0.00015" [ 224.91574, 224.9159, 224.91608 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=275 → "0.00019" [ 274.86736, 274.86789, 274.8678 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > R% A=300 → "0.00033" [ 299.88228, 299.88244, 299.88326 ]
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=25 → "0.040"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=50 → "0.020"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=75 → "0.013"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=100 → "0.010"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=125 → "0.0080"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=150 → "0.0067"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=175 → "0.0057"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=200 → "0.0050"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=225 → "0.0044"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=275 → "0.0036"
✓ spec §9 (SCS-CAL-26040 Ascending): E%, R%, Res% at 2 significant figures > Res% A=300 → "0.0033"
✓ 'uucResolution': the machine reading prints r's decimals > committed, direction r "0.01": [25,2.675] → ["25.00","2.68"]
✓ 'uucResolution': the machine reading prints r's decimals > committed, direction r "0.005": [25] → ["25.000"]
✓ 'uucResolution': the machine reading prints r's decimals > committed, direction r "1": [300] → ["300"]
✓ 'uucResolution': the machine reading prints r's decimals > committed, direction r "0.5": [2.5] → ["2.5"]
✓ 'uucResolution': the machine reading prints r's decimals > the frozen direction r wins over a different Job item r on a committed record
✓ 'uucResolution': the machine reading prints r's decimals > draft: direction override "0.001" with Job item "0.01" → "25.000"
✓ 'uucResolution': the machine reading prints r's decimals > draft: blank override (absent or "  ") with Job item "0.01" → "25.00"
✓ 'uucResolution': the machine reading prints r's decimals > a template without directions uses the Job item r
✓ 'uucResolution': the machine reading prints r's decimals > no usable r (blank everywhere): prints exactly as a column with no entry
✓ 'uucResolution': the machine reading prints r's decimals > no usable r ("abc"): prints exactly as a column with no entry
✓ 'uucResolution': the machine reading prints r's decimals > no usable r ("0"): prints exactly as a column with no entry
✓ 'uucResolution': the machine reading prints r's decimals > no usable r (more than 10 decimals): prints exactly as a column with no entry
✓ 'uucResolution': the machine reading prints r's decimals > only the column with the entry changes; its neighbour keeps the recorder format
✓ 'uucResolution': the machine reading prints r's decimals > recordTableResolutionDecimals: the one helper both passes call
✓ both modes leave text, null and conversion behaviour unchanged > uucResolution: "-" and null
✓ both modes leave text, null and conversion behaviour unchanged > significant2: "-" and null
✓ both modes leave text, null and conversion behaviour unchanged > a failed conversion keeps " [!]" after the digits
✓ both modes leave text, null and conversion behaviour unchanged > 'significant2' in a table: 0 prints "0.00", negatives keep the sign
✓ both modes leave text, null and conversion behaviour unchanged > "uucResolution" with no resolutionDecimals passed equals the call with no entry
✓ both modes leave text, null and conversion behaviour unchanged > an unknown mode ('foo') with decimals 2 behaves as { decimals: 2 }
✓ measured row heights use the mode text > uucResolution: measured = drawn, and taller than without the entry
✓ measured row heights use the mode text > significant2: measured = drawn, and taller than without the entry
✓ record table: a mode set by the certificate script is shown, not editable > each mode column shows its text and title, with no Decimals or E control
✓ record table: a mode set by the certificate script is shown, not editable > the { decimals: 3 } column keeps its Decimals input showing 3, and its E box
✓ record table: a mode set by the certificate script is shown, not editable > changing other properties keeps both mode entries unchanged

Tests  79 passed (79)
```

## 5. Counts

| | Files | Tests | Result |
|---|---|---|---|
| Before (baseline) | 245 | 4162 | 4161 passed, 1 flaky failure (`JobAssignmentModal`, passes alone 15/15) + 1 worker RPC timeout |
| After | 247 | 4241 | **4241 passed, 0 failed** + 1 worker RPC timeout ("Timeout calling onTaskUpdate", no test attached), so vitest exit 1 |

Added: exactly the two new files, 76 + 3 = 79 tests (4162 + 79 = 4241). No existing test file was edited: the only modified test files in `git status` (`builderTabInventory.test.tsx`, `phase49f2RecordEntryDirections.test.tsx`) were already modified before this session began.

`npx.cmd tsc --noEmit` → exit **0**. `npm.cmd run build` → exit **0** (`✓ built in 24.36s`; only the existing chunk-size warning).

## 6. Force unchanged

All passed unedited in the full run (from `test-results/vitest-report.json`, tests passed / total):

| Test file | Passed |
|---|---|
| `src/services/__tests__/phase49iForceTemplate.test.ts` | 38 / 38 |
| `src/services/__tests__/phase50h1ForceCertificateText.test.ts` | 17 / 17 |
| `src/services/__tests__/phase50h2ForceCertificatePdfTemplate.test.ts` | 32 / 32 |
| `src/services/__tests__/phase50h2aCertificateFont.test.ts` | 11 / 11 |
| `src/services/__tests__/phase50h2aRecordTableHeader.test.ts` | 11 / 11 |
| `src/services/__tests__/phase54c2ForceRev3Template.test.ts` | 31 / 31 |
| `src/services/__tests__/phase54c3ForceDataRecordPdfTemplate.test.ts` | 52 / 52 |
| `src/services/__tests__/phase54c3aStandardLabelAndRemark.test.ts` | 18 / 18 |
| `src/services/pdf-renderers/__tests__/phase50d2bCertificateTextRender.test.ts` | 10 / 10 |
| `src/services/pdf-renderers/__tests__/phase54c1ExcelNumberText.test.ts` | 18 / 18 |
| `src/services/pdf-renderers/__tests__/phase54c1RecordTableNumberFormat.test.ts` | 19 / 19 |
| `src/services/pdf-renderers/__tests__/phase54c1StandardsDataRecord.test.ts` | 15 / 15 |
| `src/services/__tests__/phase54c1RenameNumberFormat.test.ts` | 3 / 3 |
| `src/services/__tests__/phase54c1BooleanText.test.ts` | 6 / 6 |
| `src/modules/pdf-template-builder/components/__tests__/phase54c1BuilderControls.test.tsx` | 9 / 9 |

No Force template, fixture or script was edited, and none writes `mode`, so every Force entry takes the unchanged `decimals`/`scientific` branch (`renderRecordTable.ts:344-348`). The "unknown mode" and "no usable r" tests show that anything other than the two known modes prints exactly what it printed before.

## 7. Facts in the prompt that turned out wrong or incomplete

No anchor was wrong. Two things the prompt did not say, both reported rather than worked around:

1. **A draft preview's direction already holds the effective r.** The prompt (Context, `uucResolution` :1308) describes the STORED draft: "the technician's override (blank = use the Job item's)". The record a draft certificate preview hands to the renderer is not the stored draft: `buildDraftPreview` replaces `directions` with `evaluateForCommit`'s output (calibrationRecordService.ts:1734), whose `uucResolution` is the effective value (:576), and refreshes `contextSnapshot.item.resolution` from the Job (:1748). The override-else-Job rule in `recordTableResolutionDecimals` therefore gives the same answer either way; the "draft" tests model a raw draft, which in the app always arrives already evaluated.
2. **`asRecorded` did not need exporting** — `callTextFunction('DECIMALS', …)` (exported) is the same rule (see §3).
3. **A plain-digit cell never wraps.** `layoutTextToLines` breaks only between segments, and a digit run like `25.0000000000` is one segment, so the "measured = drawn" tests use negative values (the minus sign is its own segment) to get a row that actually wraps. Not a defect introduced here — it is how the existing layout works.

Baseline also had one flaky failure (`JobAssignmentModal`, §1), not the clean "245 / 4162" the prompt names.

## Owner check (2 minutes)

PDF Template Builder → the Force certificate template → a record table → each printed column still shows its Decimals box and E tick exactly as before. Nothing changes on any certificate yet; the two displays first appear when the 64C script writes `mode` on the Crosshead certificate's columns.
