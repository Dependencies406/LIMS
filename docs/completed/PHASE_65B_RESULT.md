# Phase 65B — Script that creates the Crosshead data-record PDF template: RESULT

**Date:** 2026-10-26 · **Branch:** feature/trace-ui · **Nothing committed, nothing run against Firestore.**

The gate (§2) passed with nothing that contradicts the prompt, so the phase was built without a stop. The new test
prints the template with the SCS-CAL-26040 record. On the first run, every page's text equalled the prompt's lists:
all 11 Raw Data rows, all 11 Relative Error rows and all 11 Uncertainty Budget rows. No expectation was changed to
match the render.

## 1. Pre-work and test counts

- `git branch`: `* feature/trace-ui` (also feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):
  - the dev server: `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (PID 21844),
    started by `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
    (PID 9232);
  - the others (PIDs 7748, 20512, 32792, 21980, 16444) are `@modelcontextprotocol/server-pdf` from the npx cache
    `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\…`;
  - **nothing runs from LIMS-New-Backup.**
- `git status --short`: 82 lines before, 85 after (§3).

| | Before | After |
|---|---|---|
| `npx vitest run --testTimeout=30000` | 251 files / 4386 tests: **2 failed** in `phase65a2RecordDateFormat.test.ts` (the first `receivedDate` test timed out at 30 s; the next one then read the timed-out test's leftover text), plus 1 error (the known worker RPC timeout `Timeout calling "onTaskUpdate"`), exit 1 | **252 files / 4439 tests passed** (+1 file, +53 tests), no error, exit 0 — see §1a for the final run |
| That flaky file alone | `--testTimeout=30000`: 3 failed (the same timeout); `--testTimeout=60000`: **71 / 71 passed** (its first tests take 10-46 s each on this machine) | passed inside the full run |
| `npx tsc --noEmit` | — | **exit 0** |
| `npm.cmd run build` | — | **exit 0**, `✓ built in 43.84s` |
| Scratch-tsconfig check of the script and the test | — | **exit 0** |
| The new test alone | — | **53 / 53 passed** |

The suite, tsc and build were run one after another, never at the same time.

### 1a. Final run (after the last test edit)

After a last edit to the new test (test 4 now sets the metrics font size itself, so it no longer depends on test
order), the suite, tsc and the scratch tsconfig were run again, one after another:
- `npx vitest run --testTimeout=30000`: **252 files / 4439 tests passed**, none failed. Exit 1 on **2 unhandled
  errors**, neither from this phase's files:
  1. `ReferenceError: window is not defined` at `src/components/JobModal.tsx:795`. This is a `setTimeout` that fired
     after teardown, and vitest says it "originated in `src/components/__tests__/JobAssignmentModal.test.tsx`" (the
     prompt's known load-flaky file);
  2. the known worker RPC timeout `Timeout calling "onTaskUpdate"`.
- `npx tsc --noEmit`: exit 0. Scratch tsconfig: exit 0.
- `git status --short`: 85 lines; the diff against the 82 before is exactly the three new files in §3.

The build was not re-run, because the last edit touched only the test file, which the Vite build does not include.

**Scratch tsconfig.** `…\scratchpad\tsconfig.phase65b.json`, outside the repo. It extends the project's tsconfig and
lists `"files"`: the script, the test and `src/types/linebreak.d.ts`, with `"include": []` and `"exclude": []` (as 64C
§1). Exit 0. `--listFilesOnly` shows that the script, the test and the three Crosshead fixtures were checked.

**Mutation check.** Each change was made to the script alone, the new test was run, and the script was copied back from
a backup. SHA-256 before and after: `3f72ea998cec668767eabfb73769965c91ba2543ec60f93e512da44794186075`, identical.

| Single change in `scripts/createCrossheadDataRecordPdfTemplate.ts` | Tests failing |
|---|---|
| header `'Relative\nError 2'` → `'Felative\nError 2'` | 9 |
| `M_K: { decimals: 2 }` → `{ decimals: 3 }` | 7 |
| `DATE_COLUMN = 76` → `70` (the date box gets narrower than "September 30, 2026") | 2 |
| class row A `'0.013'` → `'0.012'` | 8 |

My first attempt at the first change did not apply (the shell ate the backslash: 0 bytes changed, 53 passed). I
re-applied it from a small script file (1 byte changed), and it then failed 9 tests.

## 2. Task 1 — the gate

The answers come from a scratch test outside the repo (`…\scratchpad\gate\gate.test.ts`, run with its own vitest
config: `root` = the project, `test.dir` = the scratch folder). jspdf is mocked by its resolved path, as in 64C. The
fake jsPDF measures every text with a real jsPDF that holds the real Sarabun (the 54C3 harness). The record is the 64C
record on `CROSSHEAD_REV2_TEMPLATE`: both directions, SPEC_INPUTS on CAL-DMN-001, r 0.01 mm, rounds 1-12 = 26.4, and
INS1-6 ticked.

**a. Keys, blocks and columns.**
- The committed record printed every frame key, every INS box, all 14 blocks (RES and DTS1-3 / DTE1-3 for AS and DS)
  and all three tables in both directions. `missingData` = `[]`.
  - The keys are read with plain dot notation by `pdfDataResolver.resolveDataSource`. The date keys are listed in
    `RECORD_DATE_KEYS` (`pdfDataResolver.ts:69-75`).
  - The blocks are read from `record.directions.<id>.reportText`. They printed `Machine Resolution: 0.01 mm` and
    `26.4` (×6 per direction).
- A draft that has not been reviewed (status `draft`, no `reviewerSignature`): `missingData` = `[]`.
  - The signature keys are skipped by `isRecordSignatureKey` (`pdfDataResolver.ts:45`).
  - The blank remark is skipped by `isRecordDirectionRemarkKey` (`pdfDataResolver.ts:58`).
- A draft with untouched INS boxes (`recordInputs: {}`): `missingData` = exactly `record.recordInputs.INS1 … INS6`.
- A draft preview has the same shape as a committed record (`calibrationRecordService.buildDraftPreview`, `:1704-1755`:
  the same rows, directions and snapshots, without the number or status).
- **The standard cell prints `CAL-DMN-001 - Digital Indicator`.** `equationName` (`recordStandardLabel.ts:16-20`) strips
  `"<equipmentName> — "` only when displayName starts with it. Here displayName = equipmentName = "Digital Indicator",
  so the name stays whole. This confirms the prompt's unverified fact.

**b. Formats on the 25 mm row.** All nine printed exactly as the prompt lists them:
`"3.40000E-03" "1.57198E-04" "1.00000E+06" "2.00" "0.14833" "0.36" "0.36" "0.01" "25"`
(USTD, USD, NU, K, UP, CMC, REPU, RESM, PT).
- The raw values are 0.0034, 0.000157197…, 1000000, 2.0000049…, 0.148328…, 0.36, 0.36, 0.01 and 25.
- CMC, PT, K and REPU have no `numberFormat` in Rev.2, so CMC and PT print as recorded.

**c. Dates.**
- A text element on `record.contextSnapshot.item.calibrationDate` with `dateFormat: 'MMMM D, YYYY'` printed
  `September 11, 2026`.
- The standards table (`columnsLayout: 'dataRecord'`, `dueDateFormat: 'MMMM D, YYYY'`) printed `December 4, 2026` for
  the thermometer and `December 16, 2026` for CAL-DMN-001.

**d. Header rows.** The renderer took both header sets as written and threw nothing (`placeRecordTableHeaderGrid`,
`renderRecordTable.ts:802`):
- the two-row Relative Error header, with `Class of\nMachine` rowSpan 2 (printed at the end of row 1, in grid order);
- the four-row Uncertainty Budget header.

**e. Widths (real Sarabun, 8 pt).**
- `"September 30, 2026"` = **70.19 pt** (normal), and so is `"September 11, 2026"`.
- A text element wraps at its own width (`pdfTemplateRenderer.ts:846-860`). Each date column is therefore **76 pt**, a
  72 pt box.
- Job-info columns: Request No. 60, **Cal. Date 76**, UUC Name 66, Manufact. 46, Model 34, S/N 40, ID 20, Accessory 100,
  Recorded by 66, **Recorded Date 76**, Reviewed By 64, **Reviewed Date 76**. Total **724 = 802 − 78**, so the signature
  sits at x 748, 74 × 30.
- Wraps checked: "UTM - Crosshead Displacement" in 62 pt → 2 lines; the Force accessory "Load Cell 50 kN, Model:
  Xforce K, Serial No.:834479" in 96 pt → 2 lines; "Nattawat Rooplor" 61.63 pt in 62 pt → 1 line.
- Bold labels: "Recorded Date" 53.04, "Reviewed Date" 53.23, "Reviewed By" 45.06 — each on one line.
- INS1-6 labels at 8 pt: 362, 328, 357, 336, **413**, 354 pt. Each is one line in its box.

**f. Relative Error page height (measured, 20 points, real Sarabun).**

| Part | y | Height |
|---|---|---|
| "Relative Error:" + direction (8 pt bold) | 70 | 11 |
| table: header 26 + 18, then 20 × 18 | 84 | **404** (drawn bottom 488.00) |
| class table: 2 header rows + A-D, 7 pt, rows of 10 | 492 | 60 (to 552) |
| Remark line, 7 pt | 556 | 10 |
| Reference line, 7 pt | 567 | 10 → **577** |

All of it sits above y 580 (3 pt to spare), and no text is under 7 pt. The other 20-point tables measured: Raw Data
**396** (header 18 + 18) and Uncertainty Budget **448** (header 18 + 26 + 26 + 18). All three stay at 7 pt, with no
shrink.

Nothing contradicted the prompt.

## 3. Files changed — exactly the allowed ones

| File | Change |
|---|---|
| `scripts/createCrossheadDataRecordPdfTemplate.ts` | new: the template builder, the checks and the run. It imports `ascendingAndDescending`, `buildPdfTemplateDocument`, `ScriptDb` and `ScriptDocSnapshot` from the 64C script, unchanged. It imports nothing from a Force script. |
| `src/services/__tests__/phase65bCrossheadDataRecordPdfTemplate.test.ts` | new: 53 tests |
| `package.json` | one line `"create:crosshead-data-record": "tsx scripts/createCrossheadDataRecordPdfTemplate.ts"`, plus the comma it needs after the `create:crosshead-certificate` line |
| `docs/PHASE_65B_RESULT.md` | new (this file) |
| `docs/PHASE_65A2_STATUS.md` | the 65B row only |

`git status --short`, before vs after: the only new entries are the following three.
- `?? docs/PHASE_65B_RESULT.md`
- `?? scripts/createCrossheadDataRecordPdfTemplate.ts`
- `?? src/services/__tests__/phase65bCrossheadDataRecordPdfTemplate.test.ts`

`package.json` (M) and `docs/PHASE_65A2_STATUS.md` (??) were already listed.

Nothing else changed: no app file, existing test or fixture, no dependency. Nothing was committed, imported, published
or run against Firestore. The gate probe, the measurement scripts, the scratch tsconfig and the rendered PDFs are in the
session scratchpad.

## 4. The template as built

- Name **"Crosshead Displacement ASTM E2309 Data Record"**, scope `calibrationDataRecords`, A4 **landscape**, 7 pages,
  **370 elements**.
  - Ids are `cd-p<page>-<name>` and pages are `cd-page-<n>`.
  - Top-level `elements` = page 1's.
- Element types: text, image, line, record-table and standards-table only.
- Every text element, every record-table style and the standards table use Sarabun.
- Every value text element has `dateFormat: 'MMMM D, YYYY'` (21 of them are on a record date key).
- Direction ids come from `ascendingAndDescending`.
- The six inspection texts are INS1-INS6's labels, read from `recordInputs` when the script runs (`inspectionTexts`
  throws, naming the missing ids).
- The script contains no Thai and no non-ASCII character outside comments. ° ± √ × are written with
  `String.fromCharCode`.
- Record tables: 802 wide, 7 pt, `columnWidthMode: 'custom'`, `overflowMode: 'wrap'` with 2 lines, border 0.5,
  Sarabun styles.

| Page | Rule | Elements | Body (y, height) |
|---|---|---|---|
| 1 | always | 50 | Preliminary 72 / inspection 86; INS1-6 at 72 + 14i (Normal/Abnormal box 42 wide; label 696 wide to the right margin); Condition of Machine "Normal" 158; Usage Standard Reference 178; standards table **192, 802 × 350**, 8 pt, `dataRecord`, `dueDateFormat 'MMMM D, YYYY'` |
| 2 / 3 | AS / DS performed | 46 / 46 | "Measurement Results:" + direction + RES block on one line at 72; Start Temp. (°C) + DTS1-3 at 86; **table 100, 400** (needs 396); End Temp. (°C) + DTE1-3 at **500**, directly under the box; Note/Remark 518 + `record.directions.<id>.remark` 40 high |
| 4 / 5 | AS / DS performed | 79 / 79 | "Relative Error:" + direction 70; **table 84, 404**; class table 492-552 (3 lines: 491, 511, 552); Remark 556; Reference 567 |
| 6 / 7 | AS / DS performed | 35 / 35 | "Uncertainty Budgets (let weighting factor (c) = 1)" + direction 70; **table 84, 452** (needs 448) |

Every page also carries the frame:
- logo 80 × 26;
- address, phone, website and "Page x of y", all from Company settings;
- 12 job-info labels (y 36) and values (y 46, two lines);
- the Reviewer's signature at 748, 36;
- an empty footer at 622, 582.

Column percents (of 802 pt):
- **Raw Data:** Position 10, Standard 26, Reading Position 1-3 and Average 16 each.
- **Relative Error:** Position 6, Machine Resolution 6.6, Reading 1-3 and Average 7.2 each, Relative Resolution 6.6,
  Relative Error 1-3 / Relative Error / Error 6.4 each, Read. Max. - Read. Min. 7, Relative Repeatability 7, Class 6.
- **Uncertainty Budget:** Position and U_std … v_eff 6.4 each (11 columns), k 5.4, U mm 6, U % 6, CMC 5.2, Report U 7.

Each table sums to 100. Every header label wider than its column at 7 pt breaks at a space, for example
`Read. Max. -\nRead. Min.` and `B,\nRectangular`, so no header font shrinks.

Class table: Class column 60 pt, then six columns of 84 pt. "Resolution", "Error" and "Repeatability" are centred over
their two columns.

## 5. What the test proves, and every difference from the Excel it asserts

`phase65bCrossheadDataRecordPdfTemplate.test.ts`, 53 tests. It uses the 54C3 harness (text capture, a real jsPDF and
the real Sarabun for measurement, `tableCells`, `tableBottoms`) and the 64C record evaluated on
`CROSSHEAD_REV2_TEMPLATE`. The expected rows are written out literally from the prompt.

**1. Both directions:**
- 7 pages, `missingData` [], and every page equals its list. The lists cover:
  - the frame, "Page x of 7", "September 11, 2026", "Nattawat Rooplor";
  - the standards table, Due Dates `December 4, 2026` / `December 16, 2026`;
  - `Machine Resolution: 0.01 mm`;
  - "26.4" six times per Raw Data page;
  - the class table and the two foot lines.
- Every font is Sarabun. The logo and the signature print on all 7 pages.
- No text contains `{DIR_UNIT}`, `::`, `…`, `Felative`, `Uncetainty` or ν. Every record-table text is 7 pt.

**1b. Each deliberate difference, cell by cell:**
- **Frame:** the company header and job-info rows on every page; the footer prints nothing.
- **Dates and people:**
  - dates in long form;
  - Recorded by = Job Staff;
  - Recorded Date = the calibration date;
  - Reviewed By / Reviewed Date come from the signature. A variant (calibration date 10 Sep, signature 12 Sep) prints
    `September 10, 2026`, `September 10, 2026`, `September 12, 2026`.
- **Raw Data:**
  - the Standard column (`CAL-DMN-001 - Digital Indicator` on every row);
  - Start Temp. sits four texts before the header and End Temp. four before Note/Remark;
  - no RH / Humidity / Round;
  - the RES line;
  - the Note/Remark label, with a blank remark printing nothing.
- **Relative Error:**
  - "Error" / "mm" is added;
  - `Relative\nError 2` (the Excel: "Felative");
  - the 25 mm row prints E1P..E3P `-0.00720 -0.00880 -0.00928` and the reported **-0.00928** (the Excel's signed MAX:
    -0.00720), with Error (mm) `-0.00232` from the same run;
  - the 175 mm Average is `174.95659` (the Excel's TRUNC would give 174.95658);
  - the full ASTM class table, in mm and %;
  - 15 columns only, no "Classify".
- **Uncertainty Budget:**
  - the header is the spec §5 list; no u_temp / u_int / u_rep;
  - the factors `√3`, `k=2`, `√3 ×√2`;
  - only row 175 is under the v_eff cap (`5.18660E+03`), every other row is `1.00000E+06`;
  - Report U = max(U %, CMC): 25 mm `0.14833` → `0.36`, 75 mm `0.07401` → `0.21`;
  - the title is "Uncertainty".

**2. One direction and drafts:**
- Ascending only and Descending only: 4 pages each, "Page 4 of 4".
- Varied rounds (26.4/26.5 ×3 for AS; 25.0, 25.1, 25.1, 25.2, 25.2, 25.6 for DS) print AS Start 26.4 ×3 / End 26.5 ×3
  and DS Start 25.0 25.1 25.2 / End 25.1 25.2 25.6. Each value's element and drawn x end at its Reading Position
  column's padding (`declaredRecordTableColumnWidths`).
- A remark typed on Descending prints only on page 3.
- A draft that is not reviewed: `missingData` [], and no Reviewed By, date or signature (logo only).
- Untouched INS boxes give exactly INS1 … INS6. An unticked INS5 prints "Abnormal".

**3. 20 points per direction:** still 7 pages and every page equals its list. Each of the 6 tables draws inside its box,
and its box ends at or above the first element under it.

**4. Real jsPDF and real Sarabun:**
- golden and 20 points: the same text on the same 7 pages;
- every text element drew all it resolved (checked = text elements − 7 footers − 2 blank remarks);
- no clip and no "…";
- every record-table text at 7 pt, no text under 7 pt;
- the standards table at 8 pt, with no clip;
- with calibration date and signature on 30 Sep, all 21 date boxes draw `September 30, 2026` in one `text()` call.

**5. Shape:**
- page order and rules (also with other ids in the other order);
- each table's id, direction, recorder template, columns, header rows, percents (sum 100), `columnNumberFormat`, x/y,
  size, 7 pt, wrap 2, border 0.5;
- the prompt's columns, header rows and formats, literally; no `{DIR_UNIT}`;
- each temperature inside its column;
- no overlap, every box inside the page, and the body ends at or above y 580;
- the job-info keys and widths (724 + signature);
- unique ids, Sarabun everywhere, only the listed element types;
- every date format;
- INS booleanText, and the labels equal `CROSSHEAD_RECORD_INPUTS` byte for byte;
- the labels are read at run time (a relabelled INS2 prints), and a missing INS throws, naming it;
- the header is from Company settings only;
- the class-table geometry;
- the blocks name their page's direction, and the full key list;
- wrong directions throw;
- createTemplate → getTemplate keeps everything, and the script's document = createTemplate's, key for key.

**6. The run:**
- report only by default, with its exact lines;
- `--apply` writes one document, and a second `--apply` stops;
- 0 or 2 recorder templates stop;
- the Force template (wrong directions) stops;
- DTE3, M_SD and INS4 missing each stop, naming it;
- the Phase 64A template stops, naming DTS1…DTE3 and M_RESM, M_SD;
- `parseArgs`.

**Other differences found:** none. Everything printed matches the lists, changed only by the differences above.

**My own choices, within the prompt:**
- ID `-` and the long Force accessory, so the Accessory box is shown to wrap to two lines.
- The 64C Reviewer, Test Reviewer / Quality Officer, signed 11 Sep 2026. Status `reviewed`, no approver.
- RES on the same line as "Measurement Results:" and the direction.
- INS label boxes widened from Force's 420 to 696 pt. The labels come from the database, so a longer label still fits.
- The class table and the foot lines at 7 pt, in rows of 10.

**Visual check: not done here.** The rendered PDFs (`…\scratchpad\pdf\golden.pdf`, `twenty.pdf`) could not be opened
in this session. The file reader reported the jsPDF output as password-protected, and the PDF viewer allows no local
folder. The text and geometry checks above stand in for it, and the owner's Draft preview (§6, step 3) is the visual
check.

## 6. ขั้นตอนสำหรับเจ้าของ (ภาษาไทย)

**(1) สร้างเทมเพลต PDF ด้วยสคริปต์** (Windows PowerShell ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New`; ใช้ path ของไฟล์ key ของคุณเอง ห้ามวางเนื้อหา key ลงในแชต)

ตั้งค่า key:
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```

รันแบบรายงานอย่างเดียว (ยังไม่เขียนอะไร):
```powershell
npm.cmd run create:crosshead-data-record -- --recorder-template "Crosshead Displacement ASTM E2309 Rev.2"
```
ต้องเห็นบรรทัดเหล่านี้ (id ของ recorder template คือ id ของเอกสารในฐานข้อมูล):
```
--recorder-template  'Crosshead Displacement ASTM E2309 Rev.2'
--apply              no

Report-only mode (add --apply to write).
This script never updates or deletes any document.

Recorder template: Crosshead Displacement ASTM E2309 Rev.2 (id ...)
Ascending:         id AS
Descending:        id DS
PDF template:      Crosshead Displacement ASTM E2309 Data Record (scope calibrationDataRecords, A4 landscape)
Pages:             7
Elements:          370
  page 1: 50 elements, always - Raw Data: preliminary inspection, usage standard reference
  page 2: 46 elements, only when Ascending (AS) was performed - Raw Data (Ascending)
  page 3: 46 elements, only when Descending (DS) was performed - Raw Data (Descending)
  page 4: 79 elements, only when Ascending (AS) was performed - Relative Error (Ascending), class table
  page 5: 79 elements, only when Descending (DS) was performed - Relative Error (Descending), class table
  page 6: 35 elements, only when Ascending (AS) was performed - Uncertainty Budget (Ascending)
  page 7: 35 elements, only when Descending (DS) was performed - Uncertainty Budget (Descending)
Report only - nothing written. Add --apply to write.
```
ถ้าขึ้น `STOPPED - nothing written.` แปลว่ายังไม่ได้เขียนอะไร ข้อความด้านบนจะบอกเหตุผล:
- ไม่พบชื่อ recorder template หรือพบ 2 อัน
- ทิศทางไม่ใช่ Ascending / Descending
- ไม่มีช่องตรวจสภาพ INS1–INS6
- ใช้เทมเพลตรุ่นเก่าที่ยังไม่มี text block DTS/DTE หรือคอลัมน์ RESM / SD
- มีเทมเพลต PDF ชื่อนี้อยู่แล้ว

สคริปต์ใช้ recorder template ได้ทุกสถานะ (Draft / Published / Archived) ขอให้มีชื่อนี้เพียงอันเดียว

จากนั้นรันจริง:
```powershell
npm.cmd run create:crosshead-data-record -- --recorder-template "Crosshead Displacement ASTM E2309 Rev.2" --apply
```
- ต้องเห็น `APPLY mode - one new PDF template 'Crosshead Displacement ASTM E2309 Data Record' WILL be written if every check passes.`
- ตามด้วยบรรทัดชุดเดียวกับด้านบน (ยกเว้นบรรทัด `--apply` เป็น `yes`)
- บรรทัดสุดท้ายคือ `Written: pdf_templates/...`
- ถ้ารัน `--apply` ซ้ำ จะหยุดด้วย `already exists` และไม่เขียนซ้ำ

**(2) ตรวจในแอป** (แอปเดียวกับที่ใช้ตรวจ 65A2): เปิด PDF Templates จะเห็น "Crosshead Displacement ASTM E2309 Data Record" อยู่ในหมวด "Calibration data record (Record)"

**(3) ดูตัวอย่างบน record ทดสอบ Rev.2** (record ที่สร้างตอนตรวจ 65A) → **Preview Data Record (Draft)** → เลือกเทมเพลต "Crosshead Displacement ASTM E2309 Data Record"
**ห้ามกด Commit record ทดสอบนี้**

ต้องเห็น:
- ลายน้ำ DRAFT และ 7 หน้า ถ้าติ๊กทั้ง Ascending และ Descending; 4 หน้า ถ้าติ๊กทิศทางเดียว
- ทุกหน้ามีหัวกระดาษบริษัท, "Page x of 7", แถวข้อมูลงาน (Request No., Cal. Date, UUC Name, …) และวันที่แบบ "September 11, 2026" อยู่บรรทัดเดียว
- Reviewed By / Reviewed Date และลายเซ็นยังว่าง (record ยังไม่ได้ Review)
- ตัวอักษรเป็น Sarabun ทั้งหมด (ภาษาไทยในข้อความตรวจสภาพแสดงถูกต้อง)

แต่ละหน้า (ตัวเลขด้านล่างตรงเมื่อพิมพ์ค่าตาม spec §9: CAL-DMN-001, r 0.01 mm, อุณหภูมิ 26.4 ทุกรอบ; ถ้าพิมพ์ค่าอื่น ตัวเลขจะต่างไป):
- **หน้า 1:**
  - "Preliminary inspection" และข้อตรวจ 6 ข้อ แต่ละข้อขึ้น "Normal" ตามด้วยข้อความอังกฤษ/ไทย
  - "Condition of Machine: Normal"
  - ตาราง "Usage Standard Reference" มี CAL-TMP-001 และ CAL-DMN-001 (Due Date "December 16, 2026" ถ้าวันครบกำหนดของเครื่องตรงกับที่ตั้งไว้)
- **หน้า 2 / 3 (Raw Data):**
  - "Measurement Results: Ascending  Machine Resolution: 0.01 mm"
  - แถว Start Temp. (°C) อยู่เหนือตาราง และแถว End Temp. (°C) อยู่ใต้กรอบตาราง ตัวเลขตรงกับคอลัมน์ Reading Position 1–3
  - แถว 25 mm: `25 | CAL-DMN-001 - Digital Indicator | 25.00180 | 25.00220 | 25.00232 | 25.00211`
  - "Note/Remark" (ว่าง ถ้าไม่ได้พิมพ์หมายเหตุ)
- **หน้า 4 / 5 (Relative Error):**
  - แถว 25 mm: `25 | 0.01 | 25.00180 | 25.00220 | 25.00232 | 25.00211 | 0.04000 | -0.00720 | -0.00880 | -0.00928 | -0.00928 | -0.00232 | 0.00052 | 0.00208 | A`
  - ใต้ตารางมีตารางชั้น A–D (± mm / ± %) และสองบรรทัด "Remark: Resolution is not criteria …" และ "Reference: ASTM E2309/E2309M"
- **หน้า 6 / 7 (Uncertainty Budget):**
  - หัวตาราง 4 แถว (ชื่อ / Distribution Type / Distribution Factor / หน่วย)
  - แถว 25 mm: `25 | 3.40000E-03 | 3.10000E-02 | 2.72274E-04 | 1.57198E-04 | 1.70000E-03 | 1.96299E-03 | 1.78979E-02 | 4.08248E-03 | 1.85410E-02 | 1.00000E+06 | 2.00 | 0.03708 | 0.14833 | 0.36 | 0.36`

กรุณาตรวจด้วยตาว่าไม่มีข้อความซ้อนกันหรือถูกตัด และตารางไม่ล้นลงไปทับข้อความด้านล่าง (การทดสอบตรวจเรื่องนี้แล้ว แต่ยังไม่ได้ดูด้วยตาในรอบนี้ — ดู §5)

## 7. What in this prompt proved wrong

- **The flaky test.** The prompt names JobAssignmentModal as the known load-flaky test. Today the baseline failure was a
  different file: `phase65a2RecordDateFormat.test.ts`.
  - 2 tests failed at the 30 s timeout. Alone, it also failed at 30 s (3 tests) and passed 71 / 71 at 60 s; its first
    font-loading tests take 10-46 s on this machine.
  - JobAssignmentModal had no failing test. In the final run it left a stray timer, which shows as an unhandled
    error (§1a).
  - Both full runs after the build passed every test.
- **Everything else checked out.** Every line anchor checked held, and so did every stated fact: the numbers, the
  standard's printed name, the formats, the dates, the class table values (spec §4) and u_c (spec §9).
- **Not checked.** The Excel-only statements could not be checked, because the prompt forbids opening the Excel: the
  S.D. values matching B15:B25, the Excel's signed MAX printing -0.00720, and its √(n−1) and k=1. They are recorded
  here as the planner's statements.

## 8. Not covered

- The script was not run against Firestore. The owner runs it (§6).
- No visual check of the rendered PDF in this session (§5).
- The DRAFT watermark on the Preview Data Record (Draft) path is the app's, and was not exercised by this test.
