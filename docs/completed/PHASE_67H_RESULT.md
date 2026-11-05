# Phase 67H — RESULT: Crosshead Speed data-record PDF template script

Date: 2026-11-03. Built, **not committed, not run against Firestore, nothing imported or published.**

New: `scripts/createCrossheadSpeedDataRecordPdfTemplate.ts` (760 lines),
`src/services/__tests__/phase67hCrossheadSpeedDataRecord.test.ts` (54 tests), this file.
Edited: `package.json` (one script line, plus the comma on the line before it), `docs/PHASE_67G_STATUS.md` (67H row only).

The script builds "Crosshead Speed ASTM E2658 Data Record": 7 pages, A4 landscape, scope `calibrationDataRecords`:
page 1 front (always); 2/3 Raw Data AS/DS; 4/5 Relative Error AS/DS; 6/7 Uncertainty Budget AS/DS. 340 elements.
It imports only `ascendingAndDescending`, `buildPdfTemplateDocument` and the types `ScriptDb`, `ScriptDocSnapshot`,
`ScriptOptions`, `ScriptOutcome` from the 64C script; the 65B layout code is copied, not imported. No Thai in the script;
the test checks that the script has no character above 0x7f outside comments (°, ±, √, × are String.fromCharCode).

No STOP condition was met. Every printed string equals the prompt's lists.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui` (also feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- `git status`: uncommitted work as usual (42 modified/deleted, 98 untracked); saved as `git status --short` before
  and after (§4).
- node processes (same at the start and when this RESULT was written):
  - 16036 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` — the dev server, from
    the project folder; its parent 29088 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`;
  - 22124, 27100, 29736 `"C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"`;
  - 35940, 31888, 32320 `"node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio`.
  - **Nothing runs from LIMS-New-Backup.** All edits went to `C:\Users\seela\Desktop\LIMS-New`, the folder the dev
    server serves (no edit here is an app file, so nothing changes on screen).

## 2. Test counts and checks

Run one after another, never at the same time. Scratchpad =
`C:\Users\seela\AppData\Local\Temp\claude\C--Users-seela-Desktop-LIMS-New\7c62a933-eb57-4e3b-b6f7-22744af16613\scratchpad`.

| Run | Result |
|---|---|
| Baseline `npx.cmd vitest run --testTimeout=30000` | **263 files / 4730 tests passed, exit 0** (no RPC timeout this time). Full output: scratchpad `suite_before.txt` (1972 lines) |
| New test before the script existed | **failed: module not found** (below). Output: scratchpad `test_first.txt` |
| New test with the script | **54 / 54 passed**, exit 0. Output: scratchpad `test_new.txt` |
| Full suite after | **264 files / 4784 tests passed, exit 0** (+1 file, +54 tests). Full output: scratchpad `suite_after.txt` (2381 lines) |
| `npx.cmd tsc --noEmit` | **exit 0**, no output |
| `npm.cmd run build` | **exit 0** (only the usual >500 kB chunk warning) |
| Scratch-tsconfig check of the script and the test | **exit 0** |

No test failed in either full run, so there is no failing test to name. phase65a2RecordDateFormat and
JobAssignmentModal passed in both. No existing test, fixture or script was edited.

Failing-first run (`npx.cmd vitest run src/services/__tests__/phase67hCrossheadSpeedDataRecord.test.ts --testTimeout=30000`):

```
 FAIL  src/services/__tests__/phase67hCrossheadSpeedDataRecord.test.ts [ src/services/__tests__/phase67hCrossheadSpeedDataRecord.test.ts ]
Error: Cannot find module '../../../scripts/createCrossheadSpeedDataRecordPdfTemplate' imported from
'C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase67hCrossheadSpeedDataRecord.test.ts'
 Test Files  1 failed (1)
      Tests  no tests
```

Scratch tsconfig (outside the repo, as 67G §2): scratchpad `tsconfig.phase67h.json` — extends the project
`tsconfig.json`, `"include": []`, `"exclude": []`, `"files"` = the new script, the new test,
`src/types/linebreak.d.ts`. `--listFilesOnly` shows it checked `createCrossheadSpeedDataRecordPdfTemplate.ts`,
`phase67hCrossheadSpeedDataRecord.test.ts`, the 64C script it imports (`createCrossheadCertificatePdfTemplate.ts`), and
both Speed fixtures.

## 3. The gate (Task 1)

Run in the scratchpad `gate\` folder (outside the repo): `gate.test.ts` = the 65B harness (fake jsPDF capturing every
text with page, position, size and element/table; widths measured with a real jsPDF holding the real Sarabun from
`public/fonts`) + the 67G speed record (`committedDirection` through the app's own `evaluateMockup` with the stopwatch
picked) + `recordInputs: { ...ALL_TICKED }`, status 'reviewed'; run with `vitest.gate.config.ts` (root = the project).
Output: scratchpad `gate\gate-out.txt`. The draft script the gate printed was then copied into `scripts/`; `diff`
shows only the 4 import lines changed (absolute → relative).

**a. Keys, blocks, columns resolve.**
- Committed record, both directions: 7 pages, `missingData` `[]`; fonts drawn only Sarabun; images by page
  `[0,0,1,1,2,2,3,3,4,4,5,5,6,6]` (logo + signature on each page); clips 0; record-table text 7/7 pt; standards table 8/8 pt;
  no "…".
- Draft preview: `calibrationRecordService.buildDraftPreview` (`src/services/calibrationRecordService.ts:1824`)
  returns the same shape as a committed record — `directions`, `standardSnapshots` and `recordStandardSnapshots`
  (`:1847-1876`), so the same keys resolve. Draft not reviewed: 7 pages, `missingData` `[]`.
- Draft with INS boxes never touched (`recordInputs: {}`): `missingData` = exactly `record.recordInputs.INS1` …
  `record.recordInputs.INS6`.
- Ascending only: 4 pages, `[]`.
- The standard cell prints `CAL-DMN-001 - Digital Indicator` (`formatRecordValueForPdf`,
  `src/services/pdf-renderers/renderRecordTable.ts:289-300`, standardLabels).

**b. The 2 mm/min row**, with the Task 2 formats, printed exactly:
S "2", ST2 "3.014456", TM1 "239.96", V3 "2.00830", RESM "0.01", RESP "0.50000", E1P "-0.04390", EMAX "0.41328",
USD "1.20322E-01", UCALT "9.00000E-07", NU "7.12092E+01", K "2.04", UP "0.59836", CMC "0.35", REPU "0.60";
on the 5 mm/min row TM3 "60.1".
- What the record holds: numbers — `M_TM3` = number `60.1`, `M_ST2` = number `3.014456`.
- A typed number column with no format entry prints `String(value)` (`renderRecordTable.ts:351-352` →
  `formatColumnValueForDisplay`, `src/services/recordingGridDocument.ts:449-459`, last line `return String(value)`):
  number 60.1 → "60.1"; a string "60.10" → "60.10" (`:454`).
- A technician's "60.10": the grid reads TREB with `sheet.GetRange(...)` (`src/modules/recorder/components/RecordingGrid.tsx:916-925`)
  and `extractInputRows` stores the raw value unchanged (`recordingGridDocument.ts:802`, `:816-822`). So it prints
  "60.10" only if TREB hands back the text, and "60.1" if TREB parses it to the number 60.1. **Not verified** — that
  needs a browser; owner step 3 has an optional check (type 60.10).

**c. Standards table** ('dataRecord', dueDateFormat 'MMMM D, YYYY'), after its 5 header cells, exactly:
```
CAL-TMP-001 | Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 °C | n/a | None | December 4, 2026
CAL-ELC-001 | Digital Stopwatch / S/N 2O0140 / 10 h | n/a | None | March 15, 2027
CAL-DMN-001 | Digital Indicator / S/N DMN-SN-001 / 0–300 mm | Digital Indicator: y=0.000E+00 + 1.000E+00x (mm→mm) | None | December 16, 2026
```

**d. Header rows.** Both rendered without a throw: the Relative Error 2-row header with `Class of\nMachine` rowSpan 2
(the renderer places spans in `layoutRecordTableHeader`, `renderRecordTable.ts:796-831`, `:875-933`) and the 4-row
Uncertainty Budget header. Header labels are split at "\n" before measuring (`headerParagraphs`, `:841`), so no
header shrinks.

**e. Widths, real Sarabun, 7 pt, 20 rows.** A text shrinks only if wider than the column's inner width (width − 8 pt
padding; `shrinkFontToFit`, `renderRecordTable.ts:542`). Every table draws its body and header at **7 pt**; no body
wrap, no "…". Widest text per column (pt and % of inner width):

Raw Data (percents 7.2, 13.6, then per run 6.8, 7, 5.6, 7; sum 100):

| Column | Width | Widest body | Widest header line |
|---|---|---|---|
| M_S | 57.74 | "100" 11.55 (23.2%) | "Speed Setting" 44.20 (88.9%) |
| M_STD | 109.07 | "CAL-DMN-001 - Digital Indicator" 97.76 (**96.7%**) | "Standard" 28.73 |
| M_ST1/2/3 | 54.54 | "20.059821" 32.56 (70.0%) | "Ini. Pos. n" 30.67 (65.9%) |
| M_EN1/2/3 | 56.14 | "200.99811" 32.56 (67.6%) | "End. Pos. n" 34.41 (71.5%) |
| M_TM1/2/3 | 44.91 | "239.96" 21.01 (56.9%) | "Time n" 21.34 (57.8%) |
| M_V1/2/3 | 56.14 | "100.33900" 32.56 (67.6%) | "Speed Rate n" 41.13 (85.4%) |

Relative Error (percents 6.8, 7.6, 7.8, 7.8, 7.8, 8.4, 7.6, 7.6, 7.6, 7.6, 7.6, 8.4, 7.4; sum 100):

| Column | Width | Widest body | Widest header line |
|---|---|---|---|
| M_S | 54.54 | "100" 11.55 | "Speed Setting" 44.20 (**95.0%**) |
| M_RESM | 60.95 | "0.01" 13.31 | "Resolution" 33.98 (64.2%) |
| M_V1/2/3 | 62.56 | "100.33900" 32.56 (59.7%) | "Actual Speed n" 47.13 (86.4%) |
| M_VAVG | 67.37 | "100.16262" 32.56 (54.9%) | "Speed Rate" 35.55 (59.9%) |
| M_RESP | 60.95 | "0.50000" 24.86 (47.0%) | "Resolution" 33.98 (64.2%) |
| M_E1P/2P/3P | 60.95 | "-0.04390" 27.24 (51.5%) | "Relative Error n" 49.72 (**93.9%**) |
| M_EMAX | 60.95 | "0.41328" 24.86 (47.0%) | "Largest \|Error\|" 45.76 (86.4%) |
| M_REP | 67.37 | "0.36938" 24.86 (41.9%) | "Repeatability" 42.37 (71.4%) |
| M_CLS | 59.35 | "A" 4.17 | "Machine" 26.47 (51.6%) |

Uncertainty Budget (percents 6.4, 6.2 ×11, 6.4, 5.2, 4.8, 4, 5; sum 100):

| Column | Width | Widest body | Widest header line |
|---|---|---|---|
| M_S | 51.33 | "100" 11.55 | "Distribution" 37.80 (87.2%) |
| M_SD … M_UC (11 columns) | 49.72 | "x.xxxxxE-xx" 38.81 (**93.0%**) | "Rectangular" 38.40 (92.0%) |
| M_NU | 51.33 | "7.12092E+01" 40.68 (**93.9%**) | "v_eff" 15.27 |
| M_K | 41.70 | "2.04" 13.31 | "at C.F. Lv." 32.02 (**95.0%**) |
| M_UP | 38.50 | "0.59836" 24.86 (81.5%) | "%" 6.78 |
| M_CMC | 32.08 | "0.35" 13.31 | "CMC" 14.39 |
| M_REPU | 40.10 | "0.60" 13.31 | "Report U" 27.96 (87.1%) |

**f. Heights with 20 points per direction** (data row at least 18 pt, `renderRecordTable.ts:1170`):

| Table | Box | Drawn |
|---|---|---|
| Raw Data (p2/p3) | y 100-500 | 100-496 (396 pt) |
| Relative Error (p4/p5) | y 84-488 | 84-488 (404 pt) |
| Uncertainty Budget (p6/p7) | y 84-536 | 84-532 (448 pt) |

Relative Error page, top to bottom: title line y 70-81, table 84-488, class table 492-572 (8 rows × 10 pt; lines at
491 / 511 / 572), Remark 492-502 and Reference 503-513 at x 300-822, beside it. Lowest bottom 572 < 580.
Measured: Remark at 7 pt normal = 273.97 pt (box 522 pt, one line); "September 30, 2026" at 8 pt = 70.19 pt (date box
76 pt, inner 72).

## 4. Files changed — git status before / after

`git status --short` saved before (scratchpad `status_before.txt`, written by PowerShell with a BOM and CRLF) and after
(`status_after.txt`). Compared after removing the BOM and CRs:

```
104a105
> ?? scripts/createCrossheadSpeedDataRecordPdfTemplate.ts
136a138
> ?? src/services/__tests__/phase67hCrossheadSpeedDataRecord.test.ts
```

- `package.json` was already ` M` before this phase (the four earlier `create:crosshead-*` lines are uncommitted).
  This phase added only the comma after `"create:crosshead-speed-certificate": …` and the line
  `"create:crosshead-speed-data-record": "tsx scripts/createCrossheadSpeedDataRecordPdfTemplate.ts"`.
- `docs/PHASE_67G_STATUS.md` was already `??`; only its 67H row changed. This RESULT is new (`??`).
- `test-results/vitest-report.json` (gitignored) was last written 2026-11-01, not by this phase.
- Nothing else changed.

## 5. The template as built

Printed from `buildCrossheadSpeedDataRecordPdfTemplate(CROSSHEAD_SPEED_CERT_TEMPLATE)` by the scratch script
`printTemplate.ts` (run with `npx.cmd tsx`; output scratchpad `template_as_built.txt`, 357 lines), pasted unchanged.
Columns: id | type | x | y | width | height | font size | bold | align | content (static text, data key, block@direction,
or table). Pages 3, 5 and 7 equal pages 2, 4 and 6 apart from the ids, AS → DS and the direction name (checked by
`diff` after normalising those three); they are printed too.

Drawn font sizes (gate, real Sarabun): every record-table text 7 pt (body and header, no shrink); standards table 8 pt;
text elements at their set size (8 pt frame and titles, 7 pt temperatures, class table, Remark and Reference). Table
percents: §3e.

```
name: Crosshead Speed ASTM E2658 Data Record
description: Crosshead Speed ASTM E2658 Data Record: the Excel Raw Data, Relative Error and Uncertainty Budget sheets, for 'Crosshead Speed ASTM E2658'. Created by script (Phase 67H).
scope: calibrationDataRecords | pageSize: A4 | orientation: landscape | pages: 7

## sd-page-1 (page 1) rule "always" - 50 elements
sd-p1-logo | image | 20 | 8 | 80 | 26 | - |  |  | key company.logo
sd-p1-address | text | 110 | 10 | 560 | 10 | 8 |  | left | key company.address
sd-p1-tel-label | text | 110 | 22 | 18 | 10 | 8 |  | left | "Tel.:"
sd-p1-phone | text | 128 | 22 | 110 | 10 | 8 |  | left | key company.phone
sd-p1-website | text | 242 | 22 | 180 | 10 | 8 |  | left | key company.website
sd-p1-counter | text | 672 | 22 | 150 | 10 | 8 |  | right | key page.counter
sd-p1-job-request-label | text | 20 | 36 | 56 | 10 | 8 | b | left | "Request No."
sd-p1-job-cal-date-label | text | 80 | 36 | 72 | 10 | 8 | b | left | "Cal. Date"
sd-p1-job-uuc-name-label | text | 156 | 36 | 62 | 10 | 8 | b | left | "UUC Name"
sd-p1-job-manufacturer-label | text | 222 | 36 | 42 | 10 | 8 | b | left | "Manufact."
sd-p1-job-model-label | text | 268 | 36 | 30 | 10 | 8 | b | left | "Model"
sd-p1-job-serial-label | text | 302 | 36 | 36 | 10 | 8 | b | left | "S/N"
sd-p1-job-id-label | text | 342 | 36 | 16 | 10 | 8 | b | left | "ID"
sd-p1-job-accessory-label | text | 362 | 36 | 96 | 10 | 8 | b | left | "Accessory"
sd-p1-job-recorded-by-label | text | 462 | 36 | 62 | 10 | 8 | b | left | "Recorded by"
sd-p1-job-recorded-date-label | text | 528 | 36 | 72 | 10 | 8 | b | left | "Recorded Date"
sd-p1-job-reviewed-by-label | text | 604 | 36 | 60 | 10 | 8 | b | left | "Reviewed By"
sd-p1-job-reviewed-date-label | text | 668 | 36 | 72 | 10 | 8 | b | left | "Reviewed Date"
sd-p1-job-request | text | 20 | 46 | 56 | 20 | 8 |  | left | key record.contextSnapshot.job.jobId
sd-p1-job-cal-date | text | 80 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p1-job-uuc-name | text | 156 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.item.name
sd-p1-job-manufacturer | text | 222 | 46 | 42 | 20 | 8 |  | left | key record.contextSnapshot.item.manufacturer
sd-p1-job-model | text | 268 | 46 | 30 | 20 | 8 |  | left | key record.contextSnapshot.item.model
sd-p1-job-serial | text | 302 | 46 | 36 | 20 | 8 |  | left | key record.contextSnapshot.item.serialNumber
sd-p1-job-id | text | 342 | 46 | 16 | 20 | 8 |  | left | key record.contextSnapshot.item.assetTag
sd-p1-job-accessory | text | 362 | 46 | 96 | 20 | 8 |  | left | key record.contextSnapshot.item.accessories
sd-p1-job-recorded-by | text | 462 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.job.assignedStaffName
sd-p1-job-recorded-date | text | 528 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p1-job-reviewed-by | text | 604 | 46 | 60 | 20 | 8 |  | left | key record.reviewerSignature.signerName
sd-p1-job-reviewed-date | text | 668 | 46 | 72 | 20 | 8 |  | left | key record.reviewerSignature.signedDate
sd-p1-reviewer-signature | image | 748 | 36 | 74 | 30 | - |  |  | key record.reviewerSignature
sd-p1-preliminary | text | 20 | 72 | 56 | 11 | 8 | b | left | "Preliminary"
sd-p1-inspection | text | 20 | 86 | 56 | 11 | 8 | b | left | "inspection"
sd-p1-ins1 | text | 80 | 72 | 42 | 13 | 8 |  | left | key record.recordInputs.INS1 Normal/Abnormal
sd-p1-ins1-text | text | 126 | 72 | 696 | 13 | 8 |  | left | "No cracks, severe rust, or loose mounting bolts. / ไม่มีรอยแตกร้าว สนิม หรือการหลวมของน็อตยึดเสาและคาน"
sd-p1-ins2 | text | 80 | 86 | 42 | 13 | 8 |  | left | key record.recordInputs.INS2 Normal/Abnormal
sd-p1-ins2-text | text | 126 | 86 | 696 | 13 | 8 |  | left | "Free of pronounced wear or cracks. / ไม่มีการสึกหรอรุนแรงหรือรอยแตกร้าวที่เห็นได้ชัดรอบตัวเครื่อง"
sd-p1-ins3 | text | 80 | 100 | 42 | 13 | 8 |  | left | key record.recordInputs.INS3 Normal/Abnormal
sd-p1-ins3-text | text | 126 | 100 | 696 | 13 | 8 |  | left | "Grips/platens visually centered and aligned / ปากจับ/แผ่นกดตั้งอยู่ตรงศูนย์กลางและได้แนวระดับด้วยสายตา"
sd-p1-ins4 | text | 80 | 114 | 42 | 13 | 8 |  | left | key record.recordInputs.INS4 Normal/Abnormal
sd-p1-ins4-text | text | 126 | 114 | 696 | 13 | 8 |  | left | "Smooth, uniform travel without jerking or noise. / การเคลื่อนที่เรียบสม่ำเสมอ ไม่กระตุก หรือมีเสียงดัง"
sd-p1-ins5 | text | 80 | 128 | 42 | 13 | 8 |  | left | key record.recordInputs.INS5 Normal/Abnormal
sd-p1-ins5-text | text | 126 | 128 | 696 | 13 | 8 |  | left | "Legible display, stable zero, responds to the speed setting. / หน้าจอแสดงผลชัดเจน อ่านง่าย ค่าศูนย์นิ่ง ตอบสนองต่อการตั้งค่าความเร็ว"
sd-p1-ins6 | text | 80 | 142 | 42 | 13 | 8 |  | left | key record.recordInputs.INS6 Normal/Abnormal
sd-p1-ins6-text | text | 126 | 142 | 696 | 13 | 8 |  | left | "Clean, stable room, no severe vibration/corrosion. / ห้องสะอาด ไม่มีแรงสั่นสะเทือนหรือสารกัดกร่อนรุนแรง"
sd-p1-condition-label | text | 20 | 158 | 100 | 11 | 8 | b | left | "Condition of Machine"
sd-p1-condition | text | 126 | 158 | 60 | 11 | 8 |  | left | "Normal"
sd-p1-standards-label | text | 20 | 178 | 200 | 12 | 8 | b | left | "Usage Standard Reference"
sd-p1-standards | standards-table | 20 | 192 | 802 | 350 | 8 |  |  | ""
sd-p1-footer | text | 622 | 582 | 200 | 10 | 8 |  | right | ""

## sd-page-2 (page 2) rule {"directionId":"AS","when":"performed"} - 46 elements
sd-p2-logo | image | 20 | 8 | 80 | 26 | - |  |  | key company.logo
sd-p2-address | text | 110 | 10 | 560 | 10 | 8 |  | left | key company.address
sd-p2-tel-label | text | 110 | 22 | 18 | 10 | 8 |  | left | "Tel.:"
sd-p2-phone | text | 128 | 22 | 110 | 10 | 8 |  | left | key company.phone
sd-p2-website | text | 242 | 22 | 180 | 10 | 8 |  | left | key company.website
sd-p2-counter | text | 672 | 22 | 150 | 10 | 8 |  | right | key page.counter
sd-p2-job-request-label | text | 20 | 36 | 56 | 10 | 8 | b | left | "Request No."
sd-p2-job-cal-date-label | text | 80 | 36 | 72 | 10 | 8 | b | left | "Cal. Date"
sd-p2-job-uuc-name-label | text | 156 | 36 | 62 | 10 | 8 | b | left | "UUC Name"
sd-p2-job-manufacturer-label | text | 222 | 36 | 42 | 10 | 8 | b | left | "Manufact."
sd-p2-job-model-label | text | 268 | 36 | 30 | 10 | 8 | b | left | "Model"
sd-p2-job-serial-label | text | 302 | 36 | 36 | 10 | 8 | b | left | "S/N"
sd-p2-job-id-label | text | 342 | 36 | 16 | 10 | 8 | b | left | "ID"
sd-p2-job-accessory-label | text | 362 | 36 | 96 | 10 | 8 | b | left | "Accessory"
sd-p2-job-recorded-by-label | text | 462 | 36 | 62 | 10 | 8 | b | left | "Recorded by"
sd-p2-job-recorded-date-label | text | 528 | 36 | 72 | 10 | 8 | b | left | "Recorded Date"
sd-p2-job-reviewed-by-label | text | 604 | 36 | 60 | 10 | 8 | b | left | "Reviewed By"
sd-p2-job-reviewed-date-label | text | 668 | 36 | 72 | 10 | 8 | b | left | "Reviewed Date"
sd-p2-job-request | text | 20 | 46 | 56 | 20 | 8 |  | left | key record.contextSnapshot.job.jobId
sd-p2-job-cal-date | text | 80 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p2-job-uuc-name | text | 156 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.item.name
sd-p2-job-manufacturer | text | 222 | 46 | 42 | 20 | 8 |  | left | key record.contextSnapshot.item.manufacturer
sd-p2-job-model | text | 268 | 46 | 30 | 20 | 8 |  | left | key record.contextSnapshot.item.model
sd-p2-job-serial | text | 302 | 46 | 36 | 20 | 8 |  | left | key record.contextSnapshot.item.serialNumber
sd-p2-job-id | text | 342 | 46 | 16 | 20 | 8 |  | left | key record.contextSnapshot.item.assetTag
sd-p2-job-accessory | text | 362 | 46 | 96 | 20 | 8 |  | left | key record.contextSnapshot.item.accessories
sd-p2-job-recorded-by | text | 462 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.job.assignedStaffName
sd-p2-job-recorded-date | text | 528 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p2-job-reviewed-by | text | 604 | 46 | 60 | 20 | 8 |  | left | key record.reviewerSignature.signerName
sd-p2-job-reviewed-date | text | 668 | 46 | 72 | 20 | 8 |  | left | key record.reviewerSignature.signedDate
sd-p2-reviewer-signature | image | 748 | 36 | 74 | 30 | - |  |  | key record.reviewerSignature
sd-p2-title | text | 20 | 72 | 84 | 11 | 8 | b | left | "Measurement Results:"
sd-p2-direction | text | 108 | 72 | 70 | 11 | 8 | b | left | "Ascending"
sd-p2-resolution | text | 182 | 72 | 300 | 11 | 8 |  | left | block RES@AS
sd-p2-start-temp-label | text | 81.74 | 86 | 101.07 | 11 | 7 |  | left | "Start Temp. (°C)"
sd-p2-start-temp-1 | text | 186.82 | 86 | 50.54 | 11 | 7 |  | right | block DTS1@AS
sd-p2-start-temp-2 | text | 398.54 | 86 | 50.54 | 11 | 7 |  | right | block DTS2@AS
sd-p2-start-temp-3 | text | 610.27 | 86 | 50.54 | 11 | 7 |  | right | block DTS3@AS
sd-p2-table | record-table | 20 | 100 | 802 | 400 | 7 |  |  | table dir=AS cols=M_S,M_STD,M_ST1,M_EN1,M_TM1,M_V1,M_ST2,M_EN2,M_TM2,M_V2,M_ST3,M_EN3,M_TM3,M_V3 rows=2
sd-p2-end-temp-label | text | 81.74 | 500 | 101.07 | 11 | 7 |  | left | "End Temp. (°C)"
sd-p2-end-temp-1 | text | 241.35 | 500 | 52.14 | 11 | 7 |  | right | block DTE1@AS
sd-p2-end-temp-2 | text | 453.08 | 500 | 52.14 | 11 | 7 |  | right | block DTE2@AS
sd-p2-end-temp-3 | text | 664.81 | 500 | 52.14 | 11 | 7 |  | right | block DTE3@AS
sd-p2-remark-label | text | 20 | 518 | 50 | 11 | 8 |  | left | "Note/Remark"
sd-p2-remark | text | 77.74 | 518 | 744.26 | 40 | 8 |  | left | key record.directions.AS.remark
sd-p2-footer | text | 622 | 582 | 200 | 10 | 8 |  | right | ""

## sd-page-3 (page 3) rule {"directionId":"DS","when":"performed"} - 46 elements
sd-p3-logo | image | 20 | 8 | 80 | 26 | - |  |  | key company.logo
sd-p3-address | text | 110 | 10 | 560 | 10 | 8 |  | left | key company.address
sd-p3-tel-label | text | 110 | 22 | 18 | 10 | 8 |  | left | "Tel.:"
sd-p3-phone | text | 128 | 22 | 110 | 10 | 8 |  | left | key company.phone
sd-p3-website | text | 242 | 22 | 180 | 10 | 8 |  | left | key company.website
sd-p3-counter | text | 672 | 22 | 150 | 10 | 8 |  | right | key page.counter
sd-p3-job-request-label | text | 20 | 36 | 56 | 10 | 8 | b | left | "Request No."
sd-p3-job-cal-date-label | text | 80 | 36 | 72 | 10 | 8 | b | left | "Cal. Date"
sd-p3-job-uuc-name-label | text | 156 | 36 | 62 | 10 | 8 | b | left | "UUC Name"
sd-p3-job-manufacturer-label | text | 222 | 36 | 42 | 10 | 8 | b | left | "Manufact."
sd-p3-job-model-label | text | 268 | 36 | 30 | 10 | 8 | b | left | "Model"
sd-p3-job-serial-label | text | 302 | 36 | 36 | 10 | 8 | b | left | "S/N"
sd-p3-job-id-label | text | 342 | 36 | 16 | 10 | 8 | b | left | "ID"
sd-p3-job-accessory-label | text | 362 | 36 | 96 | 10 | 8 | b | left | "Accessory"
sd-p3-job-recorded-by-label | text | 462 | 36 | 62 | 10 | 8 | b | left | "Recorded by"
sd-p3-job-recorded-date-label | text | 528 | 36 | 72 | 10 | 8 | b | left | "Recorded Date"
sd-p3-job-reviewed-by-label | text | 604 | 36 | 60 | 10 | 8 | b | left | "Reviewed By"
sd-p3-job-reviewed-date-label | text | 668 | 36 | 72 | 10 | 8 | b | left | "Reviewed Date"
sd-p3-job-request | text | 20 | 46 | 56 | 20 | 8 |  | left | key record.contextSnapshot.job.jobId
sd-p3-job-cal-date | text | 80 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p3-job-uuc-name | text | 156 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.item.name
sd-p3-job-manufacturer | text | 222 | 46 | 42 | 20 | 8 |  | left | key record.contextSnapshot.item.manufacturer
sd-p3-job-model | text | 268 | 46 | 30 | 20 | 8 |  | left | key record.contextSnapshot.item.model
sd-p3-job-serial | text | 302 | 46 | 36 | 20 | 8 |  | left | key record.contextSnapshot.item.serialNumber
sd-p3-job-id | text | 342 | 46 | 16 | 20 | 8 |  | left | key record.contextSnapshot.item.assetTag
sd-p3-job-accessory | text | 362 | 46 | 96 | 20 | 8 |  | left | key record.contextSnapshot.item.accessories
sd-p3-job-recorded-by | text | 462 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.job.assignedStaffName
sd-p3-job-recorded-date | text | 528 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p3-job-reviewed-by | text | 604 | 46 | 60 | 20 | 8 |  | left | key record.reviewerSignature.signerName
sd-p3-job-reviewed-date | text | 668 | 46 | 72 | 20 | 8 |  | left | key record.reviewerSignature.signedDate
sd-p3-reviewer-signature | image | 748 | 36 | 74 | 30 | - |  |  | key record.reviewerSignature
sd-p3-title | text | 20 | 72 | 84 | 11 | 8 | b | left | "Measurement Results:"
sd-p3-direction | text | 108 | 72 | 70 | 11 | 8 | b | left | "Descending"
sd-p3-resolution | text | 182 | 72 | 300 | 11 | 8 |  | left | block RES@DS
sd-p3-start-temp-label | text | 81.74 | 86 | 101.07 | 11 | 7 |  | left | "Start Temp. (°C)"
sd-p3-start-temp-1 | text | 186.82 | 86 | 50.54 | 11 | 7 |  | right | block DTS1@DS
sd-p3-start-temp-2 | text | 398.54 | 86 | 50.54 | 11 | 7 |  | right | block DTS2@DS
sd-p3-start-temp-3 | text | 610.27 | 86 | 50.54 | 11 | 7 |  | right | block DTS3@DS
sd-p3-table | record-table | 20 | 100 | 802 | 400 | 7 |  |  | table dir=DS cols=M_S,M_STD,M_ST1,M_EN1,M_TM1,M_V1,M_ST2,M_EN2,M_TM2,M_V2,M_ST3,M_EN3,M_TM3,M_V3 rows=2
sd-p3-end-temp-label | text | 81.74 | 500 | 101.07 | 11 | 7 |  | left | "End Temp. (°C)"
sd-p3-end-temp-1 | text | 241.35 | 500 | 52.14 | 11 | 7 |  | right | block DTE1@DS
sd-p3-end-temp-2 | text | 453.08 | 500 | 52.14 | 11 | 7 |  | right | block DTE2@DS
sd-p3-end-temp-3 | text | 664.81 | 500 | 52.14 | 11 | 7 |  | right | block DTE3@DS
sd-p3-remark-label | text | 20 | 518 | 50 | 11 | 8 |  | left | "Note/Remark"
sd-p3-remark | text | 77.74 | 518 | 744.26 | 40 | 8 |  | left | key record.directions.DS.remark
sd-p3-footer | text | 622 | 582 | 200 | 10 | 8 |  | right | ""

## sd-page-4 (page 4) rule {"directionId":"AS","when":"performed"} - 64 elements
sd-p4-logo | image | 20 | 8 | 80 | 26 | - |  |  | key company.logo
sd-p4-address | text | 110 | 10 | 560 | 10 | 8 |  | left | key company.address
sd-p4-tel-label | text | 110 | 22 | 18 | 10 | 8 |  | left | "Tel.:"
sd-p4-phone | text | 128 | 22 | 110 | 10 | 8 |  | left | key company.phone
sd-p4-website | text | 242 | 22 | 180 | 10 | 8 |  | left | key company.website
sd-p4-counter | text | 672 | 22 | 150 | 10 | 8 |  | right | key page.counter
sd-p4-job-request-label | text | 20 | 36 | 56 | 10 | 8 | b | left | "Request No."
sd-p4-job-cal-date-label | text | 80 | 36 | 72 | 10 | 8 | b | left | "Cal. Date"
sd-p4-job-uuc-name-label | text | 156 | 36 | 62 | 10 | 8 | b | left | "UUC Name"
sd-p4-job-manufacturer-label | text | 222 | 36 | 42 | 10 | 8 | b | left | "Manufact."
sd-p4-job-model-label | text | 268 | 36 | 30 | 10 | 8 | b | left | "Model"
sd-p4-job-serial-label | text | 302 | 36 | 36 | 10 | 8 | b | left | "S/N"
sd-p4-job-id-label | text | 342 | 36 | 16 | 10 | 8 | b | left | "ID"
sd-p4-job-accessory-label | text | 362 | 36 | 96 | 10 | 8 | b | left | "Accessory"
sd-p4-job-recorded-by-label | text | 462 | 36 | 62 | 10 | 8 | b | left | "Recorded by"
sd-p4-job-recorded-date-label | text | 528 | 36 | 72 | 10 | 8 | b | left | "Recorded Date"
sd-p4-job-reviewed-by-label | text | 604 | 36 | 60 | 10 | 8 | b | left | "Reviewed By"
sd-p4-job-reviewed-date-label | text | 668 | 36 | 72 | 10 | 8 | b | left | "Reviewed Date"
sd-p4-job-request | text | 20 | 46 | 56 | 20 | 8 |  | left | key record.contextSnapshot.job.jobId
sd-p4-job-cal-date | text | 80 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p4-job-uuc-name | text | 156 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.item.name
sd-p4-job-manufacturer | text | 222 | 46 | 42 | 20 | 8 |  | left | key record.contextSnapshot.item.manufacturer
sd-p4-job-model | text | 268 | 46 | 30 | 20 | 8 |  | left | key record.contextSnapshot.item.model
sd-p4-job-serial | text | 302 | 46 | 36 | 20 | 8 |  | left | key record.contextSnapshot.item.serialNumber
sd-p4-job-id | text | 342 | 46 | 16 | 20 | 8 |  | left | key record.contextSnapshot.item.assetTag
sd-p4-job-accessory | text | 362 | 46 | 96 | 20 | 8 |  | left | key record.contextSnapshot.item.accessories
sd-p4-job-recorded-by | text | 462 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.job.assignedStaffName
sd-p4-job-recorded-date | text | 528 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p4-job-reviewed-by | text | 604 | 46 | 60 | 20 | 8 |  | left | key record.reviewerSignature.signerName
sd-p4-job-reviewed-date | text | 668 | 46 | 72 | 20 | 8 |  | left | key record.reviewerSignature.signedDate
sd-p4-reviewer-signature | image | 748 | 36 | 74 | 30 | - |  |  | key record.reviewerSignature
sd-p4-title | text | 20 | 70 | 60 | 11 | 8 | b | left | "Relative Error:"
sd-p4-direction | text | 84 | 70 | 120 | 11 | 8 | b | left | "Ascending"
sd-p4-table | record-table | 20 | 84 | 802 | 404 | 7 |  |  | table dir=AS cols=M_S,M_RESM,M_V1,M_V2,M_V3,M_VAVG,M_RESP,M_E1P,M_E2P,M_E3P,M_EMAX,M_REP,M_CLS rows=2
sd-p4-class-h1-0 | text | 22 | 492 | 56 | 10 | 7 | b | center | "Class of"
sd-p4-class-h1-1 | text | 82 | 492 | 96 | 10 | 7 | b | center | "Relative Error"
sd-p4-class-h1-2 | text | 182 | 492 | 96 | 10 | 7 | b | center | "Relative Repeatability"
sd-p4-class-h2-0 | text | 22 | 502 | 56 | 10 | 7 | b | center | "Machine"
sd-p4-class-h2-1 | text | 82 | 502 | 96 | 10 | 7 | b | center | "%"
sd-p4-class-h2-2 | text | 182 | 502 | 96 | 10 | 7 | b | center | "%"
sd-p4-class-r0c0 | text | 22 | 512 | 56 | 10 | 7 |  | center | "A"
sd-p4-class-r0c1 | text | 82 | 512 | 96 | 10 | 7 |  | center | "± 0.5"
sd-p4-class-r0c2 | text | 182 | 512 | 96 | 10 | 7 |  | center | "± 0.5"
sd-p4-class-r1c0 | text | 22 | 522 | 56 | 10 | 7 |  | center | "B"
sd-p4-class-r1c1 | text | 82 | 522 | 96 | 10 | 7 |  | center | "± 1.0"
sd-p4-class-r1c2 | text | 182 | 522 | 96 | 10 | 7 |  | center | "± 1.0"
sd-p4-class-r2c0 | text | 22 | 532 | 56 | 10 | 7 |  | center | "C"
sd-p4-class-r2c1 | text | 82 | 532 | 96 | 10 | 7 |  | center | "± 2.0"
sd-p4-class-r2c2 | text | 182 | 532 | 96 | 10 | 7 |  | center | "± 2.0"
sd-p4-class-r3c0 | text | 22 | 542 | 56 | 10 | 7 |  | center | "D"
sd-p4-class-r3c1 | text | 82 | 542 | 96 | 10 | 7 |  | center | "± 5.0"
sd-p4-class-r3c2 | text | 182 | 542 | 96 | 10 | 7 |  | center | "± 5.0"
sd-p4-class-r4c0 | text | 22 | 552 | 56 | 10 | 7 |  | center | "E"
sd-p4-class-r4c1 | text | 82 | 552 | 96 | 10 | 7 |  | center | "± 10.0"
sd-p4-class-r4c2 | text | 182 | 552 | 96 | 10 | 7 |  | center | "± 10.0"
sd-p4-class-r5c0 | text | 22 | 562 | 56 | 10 | 7 |  | center | "F"
sd-p4-class-r5c1 | text | 82 | 562 | 96 | 10 | 7 |  | center | "± 20.0"
sd-p4-class-r5c2 | text | 182 | 562 | 96 | 10 | 7 |  | center | "± 20.0"
sd-p4-class-line-top | line | 20 | 491 | 0.5 | - | - |  |  | (20,491)-(280,491)
sd-p4-class-line-header | line | 20 | 511 | 0.5 | - | - |  |  | (20,511)-(280,511)
sd-p4-class-line-bottom | line | 20 | 572 | 0.5 | - | - |  |  | (20,572)-(280,572)
sd-p4-remark | text | 300 | 492 | 522 | 10 | 7 |  | left | "Remark: Resolution is not criteria for classification when speed application only, is verified."
sd-p4-reference | text | 300 | 503 | 522 | 10 | 7 |  | left | "Reference: ASTM E2658"
sd-p4-footer | text | 622 | 582 | 200 | 10 | 8 |  | right | ""

## sd-page-5 (page 5) rule {"directionId":"DS","when":"performed"} - 64 elements
sd-p5-logo | image | 20 | 8 | 80 | 26 | - |  |  | key company.logo
sd-p5-address | text | 110 | 10 | 560 | 10 | 8 |  | left | key company.address
sd-p5-tel-label | text | 110 | 22 | 18 | 10 | 8 |  | left | "Tel.:"
sd-p5-phone | text | 128 | 22 | 110 | 10 | 8 |  | left | key company.phone
sd-p5-website | text | 242 | 22 | 180 | 10 | 8 |  | left | key company.website
sd-p5-counter | text | 672 | 22 | 150 | 10 | 8 |  | right | key page.counter
sd-p5-job-request-label | text | 20 | 36 | 56 | 10 | 8 | b | left | "Request No."
sd-p5-job-cal-date-label | text | 80 | 36 | 72 | 10 | 8 | b | left | "Cal. Date"
sd-p5-job-uuc-name-label | text | 156 | 36 | 62 | 10 | 8 | b | left | "UUC Name"
sd-p5-job-manufacturer-label | text | 222 | 36 | 42 | 10 | 8 | b | left | "Manufact."
sd-p5-job-model-label | text | 268 | 36 | 30 | 10 | 8 | b | left | "Model"
sd-p5-job-serial-label | text | 302 | 36 | 36 | 10 | 8 | b | left | "S/N"
sd-p5-job-id-label | text | 342 | 36 | 16 | 10 | 8 | b | left | "ID"
sd-p5-job-accessory-label | text | 362 | 36 | 96 | 10 | 8 | b | left | "Accessory"
sd-p5-job-recorded-by-label | text | 462 | 36 | 62 | 10 | 8 | b | left | "Recorded by"
sd-p5-job-recorded-date-label | text | 528 | 36 | 72 | 10 | 8 | b | left | "Recorded Date"
sd-p5-job-reviewed-by-label | text | 604 | 36 | 60 | 10 | 8 | b | left | "Reviewed By"
sd-p5-job-reviewed-date-label | text | 668 | 36 | 72 | 10 | 8 | b | left | "Reviewed Date"
sd-p5-job-request | text | 20 | 46 | 56 | 20 | 8 |  | left | key record.contextSnapshot.job.jobId
sd-p5-job-cal-date | text | 80 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p5-job-uuc-name | text | 156 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.item.name
sd-p5-job-manufacturer | text | 222 | 46 | 42 | 20 | 8 |  | left | key record.contextSnapshot.item.manufacturer
sd-p5-job-model | text | 268 | 46 | 30 | 20 | 8 |  | left | key record.contextSnapshot.item.model
sd-p5-job-serial | text | 302 | 46 | 36 | 20 | 8 |  | left | key record.contextSnapshot.item.serialNumber
sd-p5-job-id | text | 342 | 46 | 16 | 20 | 8 |  | left | key record.contextSnapshot.item.assetTag
sd-p5-job-accessory | text | 362 | 46 | 96 | 20 | 8 |  | left | key record.contextSnapshot.item.accessories
sd-p5-job-recorded-by | text | 462 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.job.assignedStaffName
sd-p5-job-recorded-date | text | 528 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p5-job-reviewed-by | text | 604 | 46 | 60 | 20 | 8 |  | left | key record.reviewerSignature.signerName
sd-p5-job-reviewed-date | text | 668 | 46 | 72 | 20 | 8 |  | left | key record.reviewerSignature.signedDate
sd-p5-reviewer-signature | image | 748 | 36 | 74 | 30 | - |  |  | key record.reviewerSignature
sd-p5-title | text | 20 | 70 | 60 | 11 | 8 | b | left | "Relative Error:"
sd-p5-direction | text | 84 | 70 | 120 | 11 | 8 | b | left | "Descending"
sd-p5-table | record-table | 20 | 84 | 802 | 404 | 7 |  |  | table dir=DS cols=M_S,M_RESM,M_V1,M_V2,M_V3,M_VAVG,M_RESP,M_E1P,M_E2P,M_E3P,M_EMAX,M_REP,M_CLS rows=2
sd-p5-class-h1-0 | text | 22 | 492 | 56 | 10 | 7 | b | center | "Class of"
sd-p5-class-h1-1 | text | 82 | 492 | 96 | 10 | 7 | b | center | "Relative Error"
sd-p5-class-h1-2 | text | 182 | 492 | 96 | 10 | 7 | b | center | "Relative Repeatability"
sd-p5-class-h2-0 | text | 22 | 502 | 56 | 10 | 7 | b | center | "Machine"
sd-p5-class-h2-1 | text | 82 | 502 | 96 | 10 | 7 | b | center | "%"
sd-p5-class-h2-2 | text | 182 | 502 | 96 | 10 | 7 | b | center | "%"
sd-p5-class-r0c0 | text | 22 | 512 | 56 | 10 | 7 |  | center | "A"
sd-p5-class-r0c1 | text | 82 | 512 | 96 | 10 | 7 |  | center | "± 0.5"
sd-p5-class-r0c2 | text | 182 | 512 | 96 | 10 | 7 |  | center | "± 0.5"
sd-p5-class-r1c0 | text | 22 | 522 | 56 | 10 | 7 |  | center | "B"
sd-p5-class-r1c1 | text | 82 | 522 | 96 | 10 | 7 |  | center | "± 1.0"
sd-p5-class-r1c2 | text | 182 | 522 | 96 | 10 | 7 |  | center | "± 1.0"
sd-p5-class-r2c0 | text | 22 | 532 | 56 | 10 | 7 |  | center | "C"
sd-p5-class-r2c1 | text | 82 | 532 | 96 | 10 | 7 |  | center | "± 2.0"
sd-p5-class-r2c2 | text | 182 | 532 | 96 | 10 | 7 |  | center | "± 2.0"
sd-p5-class-r3c0 | text | 22 | 542 | 56 | 10 | 7 |  | center | "D"
sd-p5-class-r3c1 | text | 82 | 542 | 96 | 10 | 7 |  | center | "± 5.0"
sd-p5-class-r3c2 | text | 182 | 542 | 96 | 10 | 7 |  | center | "± 5.0"
sd-p5-class-r4c0 | text | 22 | 552 | 56 | 10 | 7 |  | center | "E"
sd-p5-class-r4c1 | text | 82 | 552 | 96 | 10 | 7 |  | center | "± 10.0"
sd-p5-class-r4c2 | text | 182 | 552 | 96 | 10 | 7 |  | center | "± 10.0"
sd-p5-class-r5c0 | text | 22 | 562 | 56 | 10 | 7 |  | center | "F"
sd-p5-class-r5c1 | text | 82 | 562 | 96 | 10 | 7 |  | center | "± 20.0"
sd-p5-class-r5c2 | text | 182 | 562 | 96 | 10 | 7 |  | center | "± 20.0"
sd-p5-class-line-top | line | 20 | 491 | 0.5 | - | - |  |  | (20,491)-(280,491)
sd-p5-class-line-header | line | 20 | 511 | 0.5 | - | - |  |  | (20,511)-(280,511)
sd-p5-class-line-bottom | line | 20 | 572 | 0.5 | - | - |  |  | (20,572)-(280,572)
sd-p5-remark | text | 300 | 492 | 522 | 10 | 7 |  | left | "Remark: Resolution is not criteria for classification when speed application only, is verified."
sd-p5-reference | text | 300 | 503 | 522 | 10 | 7 |  | left | "Reference: ASTM E2658"
sd-p5-footer | text | 622 | 582 | 200 | 10 | 8 |  | right | ""

## sd-page-6 (page 6) rule {"directionId":"AS","when":"performed"} - 35 elements
sd-p6-logo | image | 20 | 8 | 80 | 26 | - |  |  | key company.logo
sd-p6-address | text | 110 | 10 | 560 | 10 | 8 |  | left | key company.address
sd-p6-tel-label | text | 110 | 22 | 18 | 10 | 8 |  | left | "Tel.:"
sd-p6-phone | text | 128 | 22 | 110 | 10 | 8 |  | left | key company.phone
sd-p6-website | text | 242 | 22 | 180 | 10 | 8 |  | left | key company.website
sd-p6-counter | text | 672 | 22 | 150 | 10 | 8 |  | right | key page.counter
sd-p6-job-request-label | text | 20 | 36 | 56 | 10 | 8 | b | left | "Request No."
sd-p6-job-cal-date-label | text | 80 | 36 | 72 | 10 | 8 | b | left | "Cal. Date"
sd-p6-job-uuc-name-label | text | 156 | 36 | 62 | 10 | 8 | b | left | "UUC Name"
sd-p6-job-manufacturer-label | text | 222 | 36 | 42 | 10 | 8 | b | left | "Manufact."
sd-p6-job-model-label | text | 268 | 36 | 30 | 10 | 8 | b | left | "Model"
sd-p6-job-serial-label | text | 302 | 36 | 36 | 10 | 8 | b | left | "S/N"
sd-p6-job-id-label | text | 342 | 36 | 16 | 10 | 8 | b | left | "ID"
sd-p6-job-accessory-label | text | 362 | 36 | 96 | 10 | 8 | b | left | "Accessory"
sd-p6-job-recorded-by-label | text | 462 | 36 | 62 | 10 | 8 | b | left | "Recorded by"
sd-p6-job-recorded-date-label | text | 528 | 36 | 72 | 10 | 8 | b | left | "Recorded Date"
sd-p6-job-reviewed-by-label | text | 604 | 36 | 60 | 10 | 8 | b | left | "Reviewed By"
sd-p6-job-reviewed-date-label | text | 668 | 36 | 72 | 10 | 8 | b | left | "Reviewed Date"
sd-p6-job-request | text | 20 | 46 | 56 | 20 | 8 |  | left | key record.contextSnapshot.job.jobId
sd-p6-job-cal-date | text | 80 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p6-job-uuc-name | text | 156 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.item.name
sd-p6-job-manufacturer | text | 222 | 46 | 42 | 20 | 8 |  | left | key record.contextSnapshot.item.manufacturer
sd-p6-job-model | text | 268 | 46 | 30 | 20 | 8 |  | left | key record.contextSnapshot.item.model
sd-p6-job-serial | text | 302 | 46 | 36 | 20 | 8 |  | left | key record.contextSnapshot.item.serialNumber
sd-p6-job-id | text | 342 | 46 | 16 | 20 | 8 |  | left | key record.contextSnapshot.item.assetTag
sd-p6-job-accessory | text | 362 | 46 | 96 | 20 | 8 |  | left | key record.contextSnapshot.item.accessories
sd-p6-job-recorded-by | text | 462 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.job.assignedStaffName
sd-p6-job-recorded-date | text | 528 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p6-job-reviewed-by | text | 604 | 46 | 60 | 20 | 8 |  | left | key record.reviewerSignature.signerName
sd-p6-job-reviewed-date | text | 668 | 46 | 72 | 20 | 8 |  | left | key record.reviewerSignature.signedDate
sd-p6-reviewer-signature | image | 748 | 36 | 74 | 30 | - |  |  | key record.reviewerSignature
sd-p6-title | text | 20 | 70 | 184 | 11 | 8 | b | left | "Uncertainty Budgets (let weighting factor (c) = 1)"
sd-p6-direction | text | 208 | 70 | 120 | 11 | 8 | b | left | "Ascending"
sd-p6-table | record-table | 20 | 84 | 802 | 452 | 7 |  |  | table dir=AS cols=M_S,M_SD,M_USD,M_UCALD,M_UDRD,M_UBSD,M_UCALT,M_UDRT,M_UBST,M_URSS,M_URST,M_UC,M_NU,M_K,M_UP,M_CMC,M_REPU rows=4
sd-p6-footer | text | 622 | 582 | 200 | 10 | 8 |  | right | ""

## sd-page-7 (page 7) rule {"directionId":"DS","when":"performed"} - 35 elements
sd-p7-logo | image | 20 | 8 | 80 | 26 | - |  |  | key company.logo
sd-p7-address | text | 110 | 10 | 560 | 10 | 8 |  | left | key company.address
sd-p7-tel-label | text | 110 | 22 | 18 | 10 | 8 |  | left | "Tel.:"
sd-p7-phone | text | 128 | 22 | 110 | 10 | 8 |  | left | key company.phone
sd-p7-website | text | 242 | 22 | 180 | 10 | 8 |  | left | key company.website
sd-p7-counter | text | 672 | 22 | 150 | 10 | 8 |  | right | key page.counter
sd-p7-job-request-label | text | 20 | 36 | 56 | 10 | 8 | b | left | "Request No."
sd-p7-job-cal-date-label | text | 80 | 36 | 72 | 10 | 8 | b | left | "Cal. Date"
sd-p7-job-uuc-name-label | text | 156 | 36 | 62 | 10 | 8 | b | left | "UUC Name"
sd-p7-job-manufacturer-label | text | 222 | 36 | 42 | 10 | 8 | b | left | "Manufact."
sd-p7-job-model-label | text | 268 | 36 | 30 | 10 | 8 | b | left | "Model"
sd-p7-job-serial-label | text | 302 | 36 | 36 | 10 | 8 | b | left | "S/N"
sd-p7-job-id-label | text | 342 | 36 | 16 | 10 | 8 | b | left | "ID"
sd-p7-job-accessory-label | text | 362 | 36 | 96 | 10 | 8 | b | left | "Accessory"
sd-p7-job-recorded-by-label | text | 462 | 36 | 62 | 10 | 8 | b | left | "Recorded by"
sd-p7-job-recorded-date-label | text | 528 | 36 | 72 | 10 | 8 | b | left | "Recorded Date"
sd-p7-job-reviewed-by-label | text | 604 | 36 | 60 | 10 | 8 | b | left | "Reviewed By"
sd-p7-job-reviewed-date-label | text | 668 | 36 | 72 | 10 | 8 | b | left | "Reviewed Date"
sd-p7-job-request | text | 20 | 46 | 56 | 20 | 8 |  | left | key record.contextSnapshot.job.jobId
sd-p7-job-cal-date | text | 80 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p7-job-uuc-name | text | 156 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.item.name
sd-p7-job-manufacturer | text | 222 | 46 | 42 | 20 | 8 |  | left | key record.contextSnapshot.item.manufacturer
sd-p7-job-model | text | 268 | 46 | 30 | 20 | 8 |  | left | key record.contextSnapshot.item.model
sd-p7-job-serial | text | 302 | 46 | 36 | 20 | 8 |  | left | key record.contextSnapshot.item.serialNumber
sd-p7-job-id | text | 342 | 46 | 16 | 20 | 8 |  | left | key record.contextSnapshot.item.assetTag
sd-p7-job-accessory | text | 362 | 46 | 96 | 20 | 8 |  | left | key record.contextSnapshot.item.accessories
sd-p7-job-recorded-by | text | 462 | 46 | 62 | 20 | 8 |  | left | key record.contextSnapshot.job.assignedStaffName
sd-p7-job-recorded-date | text | 528 | 46 | 72 | 20 | 8 |  | left | key record.contextSnapshot.item.calibrationDate
sd-p7-job-reviewed-by | text | 604 | 46 | 60 | 20 | 8 |  | left | key record.reviewerSignature.signerName
sd-p7-job-reviewed-date | text | 668 | 46 | 72 | 20 | 8 |  | left | key record.reviewerSignature.signedDate
sd-p7-reviewer-signature | image | 748 | 36 | 74 | 30 | - |  |  | key record.reviewerSignature
sd-p7-title | text | 20 | 70 | 184 | 11 | 8 | b | left | "Uncertainty Budgets (let weighting factor (c) = 1)"
sd-p7-direction | text | 208 | 70 | 120 | 11 | 8 | b | left | "Descending"
sd-p7-table | record-table | 20 | 84 | 802 | 452 | 7 |  |  | table dir=DS cols=M_S,M_SD,M_USD,M_UCALD,M_UDRD,M_UBSD,M_UCALT,M_UDRT,M_UBST,M_URSS,M_URST,M_UC,M_NU,M_K,M_UP,M_CMC,M_REPU rows=4
sd-p7-footer | text | 622 | 582 | 200 | 10 | 8 |  | right | ""
```

## 6. Deliberate differences from the Excel (test 1b asserts each)

Owner decisions 2026-11-03; anything else that differed would fail test 1.

1. **Frame:** the 65B Displacement frame replaces the Excel's sheet header (Job Info / UUC Info / Reference Standard
   Info and the Timing Device block): company header from Company settings, "Page x of y", the job-info rows with
   Cal. Date on every page, the Reviewer's signature image, an empty footer. The stopwatch (CAL-ELC-001) and the DMN are
   in the page-1 standards table; no later page names the stopwatch.
2. **Raw Data:** a Standard column is added (each row "CAL-DMN-001 - Digital Indicator"); the run temperatures sit in a
   "Start Temp. (°C)" row over Ini. Pos. 1-3 and an "End Temp. (°C)" row under End. Pos. 1-3 (the Excel: a Round 1-3
   block); no %RH; the "Machine Resolution: 0.01 mm/min" line; "Note/Remark" with the direction's free remark;
   positions and times as typed (row 2 "3.014456", row 5 Time 3 "60.1"); speed rates 5 decimals.
3. **Relative Error:** the Excel's single signed-MAX "Relative Error" is replaced by "Largest |Error|" and
   "Relative Repeatability" (row 100 mm/min: 0.33785 and 0.33243); "Resolution / % of Reading" becomes
   "Relative Resolution / %"; the Excel's Classify column is not printed; the class table is ASTM E2658 Table 1 A-F in %
   (Class of Machine | Relative Error | Relative Repeatability, ± 0.5 … ± 20.0), with no Resolution column; the
   "Reference: ASTM E2658" line is added; the Remark line is the Excel's text unchanged.
4. **Uncertainty Budget:** the 17 spec §5 columns, every component in %; u_temp-D, u_temp-t, u_rep dropped; u_bias-D,
   u_bias-t, CMC added; u_res-D is named u_res-S; u_sd with √3; u_cal-D k=2; k from v_eff truncated (150 mm/min:
   v_eff 3.01399 → k 3.31); Report U = max(U, CMC) rounded up to 2 s.f. (row 2: u_c "2.93915E-01", Report U "0.60";
   30 mm/min: U 0.13509 → Report U 0.35); the title's "Uncetainty" is corrected to "Uncertainty"; "v_eff" stands for ν
   (Sarabun has no ν).

Also, not from the Excel: the test record's ID (asset tag) is "-" (the 65B record's), because the 67G record's is ""
and the prompt gives none; it is test data only, not in the template.

## 7. Mutation check

Each change was made alone to `scripts/createCrossheadSpeedDataRecordPdfTemplate.ts`, the new test was run, then the
file was restored by copying back the saved original. SHA-256 before and after every restore:
`480e8fe33164d240e1c7f50560fb6a9673ddf4164ac858a69c063a4d9484bdb6`; `cmp` with the saved copy: byte-identical.

| # | Change | Result |
|---|---|---|
| M1 | `FIXED_5 = { decimals: 5 }` → `{ decimals: 4 }` (line 141) | **12 failed** / 42 passed (page texts, 1b Raw Data / Relative Error / Uncertainty, test 2, 3, 4 …) |
| M2 | M_REPU `mode: 'significant2'` → `'uucResolution'` (line 243) | **1 failed** (5: columns and number formats) |
| M3 | Start temperatures over columns `[2, 6, 10]` → `[2, 6, 9]` (line 517) | **2 failed** (2: varied rounds x check; 5: text inside its column) |
| M4 | `'Reference: ASTM E2658'` → `'Reference: ASTM E2658-15'` (line 320) | **8 failed** (1, 1b class table, 2, 3, 4, 5 static texts) |

M2 is caught only by the shape test: on this record 'significant2' and 'uucResolution' (r 0.01 → 2 decimals) print the
same text for every Report U (0.35 … 0.74). A record with a Report U ≥ 1 or r ≠ 0.01 would tell them apart in print.

## 8. ขั้นตอนสำหรับเจ้าของ (Task 5) — ภาษาไทย

ผมไม่ได้รันสคริปต์นี้กับ Firestore ทุกขั้นข้างล่างคุณทำเอง

1. **ตั้งไฟล์ key แล้วรันแบบรายงานอย่างเดียว**
   เปิด Windows PowerShell ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New` แล้วตั้ง path ไฟล์ key ของคุณเอง
   (ห้ามวางเนื้อหาไฟล์ key ลงในแชต):

   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
   ```

   ต้องพิมพ์ `npm.cmd` ไม่ใช่ `npm` เพราะ PowerShell จะทิ้ง `--` ไป

   ```powershell
   npm.cmd run create:crosshead-speed-data-record -- --recorder-template "Crosshead Speed ASTM E2658"
   ```

   บรรทัดที่ต้องเห็น (อ่านจากโค้ดสคริปต์ และการทดสอบ 6 ยืนยันแล้ว; `(id ...)` คือ id จริงของ recorder template
   ที่คุณนำเข้าใน 67F):

   ```
   --recorder-template  'Crosshead Speed ASTM E2658'
   --apply              no

   Report-only mode (add --apply to write).
   This script never updates or deletes any document.

   Recorder template: Crosshead Speed ASTM E2658 (id ...)
   Ascending:         id AS
   Descending:        id DS
   PDF template:      Crosshead Speed ASTM E2658 Data Record (scope calibrationDataRecords, A4 landscape)
   Pages:             7
   Elements:          340
     page 1: 50 elements, always - Raw Data: preliminary inspection, usage standard reference
     page 2: 46 elements, only when Ascending (AS) was performed - Raw Data (Ascending)
     page 3: 46 elements, only when Descending (DS) was performed - Raw Data (Descending)
     page 4: 64 elements, only when Ascending (AS) was performed - Relative Error (Ascending), class table
     page 5: 64 elements, only when Descending (DS) was performed - Relative Error (Descending), class table
     page 6: 35 elements, only when Ascending (AS) was performed - Uncertainty Budget (Ascending)
     page 7: 35 elements, only when Descending (DS) was performed - Uncertainty Budget (Descending)
   Report only - nothing written. Add --apply to write.
   ```

   ถ้าเห็น `STOPPED - nothing written.` ให้ส่งข้อความทั้งหมดมา (เช่น ชื่อ recorder template ไม่ตรง 0 match / 2 match,
   ขาดคอลัมน์หรือ block, หรือมี PDF template ชื่อนี้อยู่แล้ว)

   เมื่อรายงานตรงตามข้างบน ให้เขียนจริง:

   ```powershell
   npm.cmd run create:crosshead-speed-data-record -- --recorder-template "Crosshead Speed ASTM E2658" --apply
   ```

   บรรทัดบนจะเป็น `--apply              yes` และ
   `APPLY mode - one new PDF template 'Crosshead Speed ASTM E2658 Data Record' WILL be written if every check passes.`
   ส่วนรายงานเหมือนข้างบน แต่บรรทัดสุดท้ายเป็น `Written: pdf_templates/...` (id ของเอกสารใหม่)
   รันซ้ำจะหยุดเพราะมีชื่อนี้แล้ว — ไม่เขียนทับ

2. **ตรวจหน้า PDF Templates**
   เปิดหน้า PDF Templates ในแอป ต้องเห็น "Crosshead Speed ASTM E2658 Data Record" อยู่ในกลุ่ม
   "Calibration data record (Record)" (A4 แนวนอน 7 หน้า) ไม่ต้องแก้อะไรในตัว builder

3. **Publish recorder template แล้วทำ record ทดสอบ (ห้าม Commit)**
   1. Publish recorder template "Crosshead Speed ASTM E2658" (ยังเป็น draft ตั้งแต่ 67F)
   2. ในงาน (Job) Crosshead Speed หนึ่งงาน สร้าง record ใหม่ด้วย template นี้:
      - ติ๊ก Ascending อย่างเดียว (ไม่ติ๊ก Descending)
      - ติ๊กช่องตรวจสภาพเบื้องต้นทั้ง 6 ช่อง (INS1–INS6) ถ้าไม่ติ๊ก ตอน Preview จะมีหน้าต่างแจ้งว่าขาดข้อมูล
        record.recordInputs.INS1 … INS6
      - Resolution ของเครื่อง (r) = 0.01 หน่วย mm/min
      - เลือก Stopwatch = CAL-ELC-001
      - อุณหภูมิ 6 รอบ ตามลำดับ: 26.7, 26.1, 26.1, 26.1, 26.1, 26.1
      - ทุกแถวใช้ Standard = CAL-DMN-001 แล้วพิมพ์ค่าตาม spec §8 (S, แล้ว Ini. Pos. / End. Pos. / Time ของรอบ 1, 2, 3):

        | S | Ini 1 | End 1 | Time 1 | Ini 2 | End 2 | Time 2 | Ini 3 | End 3 | Time 3 |
        |---|---|---|---|---|---|---|---|---|---|
        | 2 | 3.01774 | 11.01992 | 239.96 | 3.014456 | 11.01755 | 239.94 | 3.01482 | 11.01823 | 239.11 |
        | 5 | 2.0392 | 7.07658 | 60.18 | 2.03551 | 7.08992 | 60.44 | 2.03499 | 7.06692 | 60.1 |
        | 10 | 3.07234 | 13.10254 | 59.98 | 3.07781 | 13.0081 | 59.29 | 3.08899 | 13.09822 | 60.01 |
        | 20 | 10.13618 | 30.15438 | 60.08 | 10.11121 | 30.19982 | 60.01 | 10.23445 | 30.29981 | 60.11 |
        | 30 | 10.13558 | 40.21818 | 60.1 | 10.14482 | 40.182 | 59.98 | 10.14802 | 40.22833 | 60.12 |
        | 40 | 20.04398 | 60.24241 | 60.41 | 20.042221 | 60.29928 | 60.32 | 20.059821 | 60.11022 | 60.22 |
        | 60 | 20.40928 | 80.44776 | 60.01 | 20.5221 | 80.27731 | 59.71 | 20.279 | 80.8727 | 60.44 |
        | 100 | 34.13596 | 134.65808 | 60.31 | 34.12228 | 135.0001 | 60.44 | 34.0018 | 134.5582 | 60.13 |
        | 150 | 50.28044 | 200.4994 | 60.09 | 50.281111 | 200.99811 | 60.16 | 50.44822 | 200.11332 | 59.89 |
        | 200 | 80.08182 | 280.37382 | 60.11 | 80.088111 | 280.11822 | 59.99 | 80.08621 | 281.0011 | 60.25 |
        | 250 | 80.66004 | 330.4241 | 59.96 | 80.23492 | 331.4422 | 60.2 | 80.49111 | 330.1103 | 59.99 |

        (ไม่บังคับ: ที่แถว 5 ช่อง Time 3 ลองพิมพ์ `60.10` แทน `60.1` — ค่าตัวเลขเท่ากัน ตัวเลขอื่นไม่เปลี่ยน
        แล้วดูใน Raw Data ว่าพิมพ์ "60.10" หรือ "60.1" บอกผลกลับมา ข้อนี้ผมตรวจไม่ได้โดยไม่มีเบราว์เซอร์)
   3. **Preview Certificate (Draft)** เลือก "Crosshead Speed ASTM E2658 Certificate": ต้องเห็นใบรับรองของ 67G
      (Ascending อย่างเดียว 4 หน้า) แถว 2 mm/min ได้ Class A และ U 0.60
   4. **Preview Data Record (Draft)** เลือก "Crosshead Speed ASTM E2658 Data Record": ต้องเห็น
      - ลายน้ำ DRAFT และ 4 หน้า ("Page 4 of 4" ที่หน้าสุดท้าย) ตัวอักษร Sarabun ทุกหน้า
      - ทุกหน้า: หัวกระดาษจาก Company settings, แถวข้อมูลงาน วันที่แบบ "September 11, 2026" (วันที่ของงานคุณ),
        Recorded by = ชื่อ Job Staff, ช่อง Reviewed By / Reviewed Date ว่าง และไม่มีลายเซ็น (ยังไม่ Review)
      - หน้า 1: "Preliminary inspection" ทั้ง 6 ข้อขึ้น "Normal" พร้อมข้อความของ template, "Condition of Machine Normal",
        ตาราง "Usage Standard Reference" เรียง เทอร์โมมิเตอร์, CAL-ELC-001 Digital Stopwatch (n/a | None | วันครบกำหนด),
        CAL-DMN-001 (ข้อมูลจริงของเครื่องคุณ)
      - หน้า 2 Raw Data: "Measurement Results:" "Ascending" "Machine Resolution: 0.01 mm/min";
        แถว "Start Temp. (°C)" = 26.7 26.1 26.1 อยู่เหนือ Ini. Pos. 1, 2, 3; แถว "End Temp. (°C)" = 26.1 26.1 26.1
        อยู่ใต้ End. Pos. 1, 2, 3; แถว 2 mm/min:
        `2 | CAL-DMN-001 - Digital Indicator | 3.01774 | 11.01992 | 239.96 | 2.00088 | 3.014456 | 11.01755 | 239.94 | 2.00127 | 3.01482 | 11.01823 | 239.11 | 2.00830`
        (ถ้าชื่อ CAL-DMN-001 ในระบบไม่ใช่ "Digital Indicator" ช่องที่ 2 จะเป็นชื่อจริง)
      - หน้า 3 Relative Error: "Relative Error:" "Ascending"; แถว 2 mm/min:
        `2 | 0.01 | 2.00088 | 2.00127 | 2.00830 | 2.00348 | 0.50000 | -0.04390 | -0.06365 | -0.41328 | 0.41328 | 0.36938 | A`;
        ใต้ตารางมีตาราง Class A–F (± 0.5 … ± 20.0) และทางขวามี "Remark: Resolution is not criteria …" กับ
        "Reference: ASTM E2658"
      - หน้า 4 Uncertainty Budget: "Uncertainty Budgets (let weighting factor (c) = 1)" "Ascending"; แถว 2 mm/min:
        `2 | 4.17534E-03 | 1.20322E-01 | 2.12423E-02 | 2.45285E-02 | 2.23642E-01 | 9.00000E-07 | 1.03923E-06 | 1.93990E-03 | 1.44338E-01 | 1.70338E-03 | 2.93915E-01 | 7.12092E+01 | 2.04 | 0.59836 | 0.35 | 0.60`
   5. **ห้าม Commit record ทดสอบนี้** ปิดหน้าได้เลย (หรือลบ draft ทิ้งถ้าต้องการ)

   ตัวเลขแถว 2 mm/min ข้างบนไม่ขึ้นกับอุณหภูมิ: ผมคำนวณ record ด้วย `evaluateMockup` ทั้งแบบ 26.4 ทุกรอบ และแบบ
   26.7 / 26.1 ×5 (Ascending อย่างเดียว) ทุกคอลัมน์ของทุกแถวเท่ากัน; block ได้ DTS1 "26.7", DTE1–DTE3 และ DTS2–DTS3 "26.1",
   RES "Machine Resolution: 0.01 mm/min" (scratch run `gate\temps.test.ts`) ลายน้ำ DRAFT มาจาก
   `src/services/recordTemplatePrintService.ts:52-56` (draft → 'DRAFT')

## 9. What in the prompt proved wrong

No expected string, number or name was wrong: all 2 × 11 rows of all three tables, the standards table, the page
counts, the headers and the static texts printed exactly as listed. Every line anchor I checked held (64C `:119`,
`:124`, `:133`, `:162`, `:541`, `:565`; 67G script `:71-78`, `:222`, `:227`; 65B script `:93`, `:96`, `:108`, `:143`,
`:242`, `:254`, `:275-286`, `:289`, `:316`, `:339`, `:363`, `:605`, `:613`, `:627`, `:700`, `:737`; 67G test `:166`
… `:374`; 65B test `:338-348`).

The error found:

1. **"A column with no entry prints the stored value as recorded" (Context, Number formats) is true only for typed
   columns.** A *formula* column with a number and no entry (and no format of its own in the recorder template) is
   rounded to 4 decimals: `renderRecordTable.ts:351-352` → `formatColumnValueForDisplay`
   (`recordingGridDocument.ts:457`, `if (column.type === 'formula') return roundToMaxDecimals(value)`;
   `DEFAULT_FORMULA_MAX_DECIMALS = 4`, `:395`). Here the only formula columns without an entry are M_CMC (0.35, prints
   "0.35") and M_CLS (text), so nothing printed differs and no STOP applied. Ruling 1 ("as typed") concerns typed
   columns only, so it holds.

Not wrong, worth noting:

2. Task 1b "what a technician's '60.10' would print" cannot be settled from code: the record keeps whatever TREB's
   `GetRange` returns (number → "60.1", text → "60.10"). Owner step 3 has an optional check.
3. The prompt gives no ID (asset tag) for the test record; the 67G record has `''`, so I used 65B's `'-'` (§6).
4. "package.json (one line)": JSON also needs the comma on the line before; `package.json` was already modified
   before this phase (§4).
5. The Excel facts in 1b (CAL-EXT-001 named once, Excel u_c 0.260764 / Report U 0.52, row 100 signed MAX 0.0) were not
   checked: the prompt forbids opening the Excel. They appear only in test comments, not in assertions about the Excel.

## 10. Files read outside the prompt's list (and why)

- `src/services/pdf-renderers/renderRecordTable.ts` — how a column with/without a format entry prints (1b), header
  span/break handling (1d), shrink rule and minimum row height (1e/1f).
- `src/services/recordingGridDocument.ts` — `formatColumnValueForDisplay`, `roundToMaxDecimals`, `extractInputRows`
  (1b, §9).
- `src/modules/recorder/components/RecordingGrid.tsx` `:916-925` — where typed grid values are read (1b, "60.10").
- `src/services/calibrationRecordService.ts` `:1824-1876` — the Draft preview's record shape (1a).
- `src/services/recordTemplatePrintService.ts` `:40-60` — the DRAFT watermark the owner step promises.
- `vite.config.ts` — the test include pattern (so the test sits under `src/`).
- `docs/completed/PHASE_65B_RESULT.md`, `docs/completed/PHASE_67G_RESULT.md` — named in the prompt's context; RESULT
  format and owner-step format.
