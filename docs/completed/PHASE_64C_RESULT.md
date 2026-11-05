# Phase 64C — Script that creates the Crosshead certificate PDF template: RESULT

**Date:** 2026-10-26 · **Branch:** feature/trace-ui · **Nothing committed, nothing run against Firestore.**

The gate passed (§2), so the phase was built without a stop. The new test prints the template with the
SCS-CAL-26040 record. Every page's text equals the lists in the prompt, including all 11 results rows and all 11
classification rows the planner computed. Nothing had to be changed to make them match.

## 1. Pre-work and test counts

- `git branch`: `* feature/trace-ui` (also feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):
  - the dev server: `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (PID 17224),
    started by `npm-cli.js run dev` (PID 25840);
  - the others (PIDs 30920, 13124, 27284, 16668, 9920, 8072) are `@modelcontextprotocol/server-pdf` from the npx cache
    `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\…`;
  - **nothing runs from LIMS-New-Backup.**
- `git status --short`: 68 lines before. After: 72 lines (§3).

| | Before | After |
|---|---|---|
| `npx vitest run --testTimeout=30000` | 247 files / 4241 tests passed, 1 error (the known worker RPC timeout `Timeout calling "onTaskUpdate"`), exit 1 | **248 files / 4276 tests passed** (+1 file, +35 tests), the same 1 error (worker RPC timeout `Timeout calling "onTaskUpdate"`), exit 1. No test failed; the error is the known one, as in the baseline |
| `npx tsc --noEmit` | — | **exit 0** |
| `npm.cmd run build` | — | **exit 0**, `✓ built in 29.80s` (only the usual chunk-size warning) |
| Scratch-tsconfig type check of the script and the test | — | **exit 0** |
| The new test alone | — | **35 / 35 passed** |

The suite, tsc and build were run one after another, never at the same time.

The scratch tsconfig is `…\scratchpad\tsconfig.phase64c.json`, outside the repo. It extends the project's tsconfig and
lists `"files"`: the script, the test and `src/types/linebreak.d.ts`, with `"include": []` and `"exclude": []`.
- The first run, without `linebreak.d.ts`, gave one error in an existing file: `pdfTextLayoutService.ts(2,25)
  TS7016 'linebreak'`. The empty `include` had dropped the project's own declaration for that module.
- With it added: **exit 0**. `--listFilesOnly` shows the script, the test and the two Crosshead fixtures were checked.

**Mutation check.** All 35 tests passed on the first run, so I checked that the test can fail. I changed one
expected classification cell (`0.040` → `0.041`) and the RES sentence (`0.01` → `0.02`) in the test. Three tests then
failed: describe 1 "6 pages…" and both describe-2 one-direction tests. I restored the file and confirmed both strings
were back.

## 2. Task 1 — the gate

The answers come from a scratch test outside the repo
(`…\scratchpad\gate\gate.test.ts`, run with its own vitest config: `root` = the project, `test.dir` = the scratch
folder). It prints what the real renderer draws for probe elements on a committed both-direction record (the first
two SPEC_INPUTS rows, r 0.01, rounds 26.4) and on a Draft-preview record. jspdf had to be mocked there by its resolved
path (`node_modules/jspdf/dist/jspdf.node.min.js`): from outside the repo the bare `'jspdf'` id does not match.

**a. Keys.** Every page-plan key resolves on a committed record and on a draft preview.
- The resolver reads each key with plain dot notation: `pdfDataResolver.resolveDataSource`, `pdfDataResolver.ts:102`,
  called from `pdfTemplateRenderer.ts:924`.
- The fields are on `RecordContextSnapshot`, `types/index.ts:1254-1284`: job `jobId, customerName, customerAddress,
  receivedDate, assignedStaffName`; item `name, manufacturer, model, serialNumber, accessories, machineLocation,
  certificateNumber, calibrationDate`.
- **`job.assignedStaffName`** (`types/index.ts:1265`) is written:
  - at commit: `calibrationRecordService.ts:1660-1661`;
  - on the draft preview: `calibrationRecordService.ts:1743-1744`.
  - The probe printed "Nattawat Rooplor" for it, and the resolver returned `isValid: true`.
- **Draft preview missingData** (no approval, no signatures, blank received date), from the probe:
  `["record.approvedAt","record.contextSnapshot.job.receivedDate"]`. Exactly the two, as Force. The committed probe:
  `[]`.
- Received Date is the Job's **Start Date**: `jobReceivedDate` returns `job.startDate || job.receivedDate`,
  `calibrationRecordService.ts:1209-1211`.

One note on my own gate run. The first probe output looked as if the staff name had **not** printed. The cause was my
filter: I dropped stack-trace lines with `grep -v "at "`, which also matches "Nattaw**at R**ooplor". The unfiltered
output shows it printed. No STOP was needed.

**b. Number formats.** The 25 mm row with `{ M_PT: {0,'uucResolution'}, M_REPU: {0,'significant2'}, M_B1: {decimals 5},
M_K: {decimals 2} }` printed, from the probe:

```
"25.00"  "25.00180"  "25.0022"  "25.00232"  "25.0021"  "2.00"  "0.36"
```

That is M_PT "25.00", M_B1 "25.00180", M_K "2.00" and M_REPU "0.36". M_B2, M_B3 and M_BAVG had no entry in the probe,
so they printed with the template's own format.
- The entry is looked up by the column key: `renderRecordTable.ts:76-80`.
- The mode check is at `:82-86`, and the formatting at `formatRecordValueForPdf`, `:289` (the mode branches follow the
  conversion block).
- r comes from the direction (`recordTableResolutionDecimals`, `:111`).

**c. Sentences with no directionId** (`certificateTextSource.ts:47-55`), both directions, from the probe:
- MODE `Ascending and Descending`;
- RANGE `Ascending: 25-50 mm; Descending: 25-50 mm` (two rows in the probe; 25-300 with all 11 in the test);
- ENV `Ascending: Temperature 26.4 ± 0.0 °C; Descending: Temperature 26.4 ± 0.0 °C`.

**d. Standards table with `showManufacturer: true`.**
- It prints the six headers `Standard Name, Manufacturer, Calibrated Range, Serial Number, Due Date, Traceability`
  (`renderStandardsTable.ts:105-112`).
- The thermometer line: `Thermo-Hygrometer | - | -20 to 70 C | S1 | 04/12/2026 | NIMT`. The frozen temperature
  instrument has no manufacturer, so it prints "-" (`renderStandardsTable.ts:121-145`, `line.manufacturer ??
  MISSING`).
- A displacement standard with no manufacturer also prints "-" (probe 3).

**e. Header rows.** Both header-row sets were given to the renderer as written, over exactly RESULTS_COLUMNS and
CLASS_COLUMNS. Neither threw (`placeRecordTableHeaderGrid`, `renderRecordTable.ts:802`). Both printed in grid order:
- results: `Machine, Verification Apparatus, Coverage, Expanded, Reading, Reading 1, Reading 2, Reading 3, Average,
  Factor-k, Uncertainty-U, mm ×5, C.F. 95.45%, %`;
- classification: `Machine, Error, Relative Error, Relative Resolution, Relative Repeatability, Class, Reading, of,
  mm, mm, % of Displacement, % of Reading, % of Displacement, Machine`.

Nothing contradicted the prompt.

## 3. Files changed — exactly the four allowed

| File | |
|---|---|
| `scripts/createCrossheadCertificatePdfTemplate.ts` | new, LF, ASCII only |
| `src/services/__tests__/phase64cCrossheadCertificatePdfTemplate.test.ts` | new, LF, ASCII only |
| `package.json` | one line: `"create:crosshead-certificate": "tsx scripts/createCrossheadCertificatePdfTemplate.ts"` (plus the comma on the line before) |
| `docs/PHASE_64C_RESULT.md` | this file |

`git status --short`:
- Before: 68 lines. `package.json` was not in it.
- After: 72 lines. A diff of the two lists shows exactly four new lines: ` M package.json`, `?? docs/PHASE_64C_RESULT.md`,
  `?? scripts/createCrossheadCertificatePdfTemplate.ts` and
  `?? src/services/__tests__/phase64cCrossheadCertificatePdfTemplate.test.ts`. Every other line is unchanged.

Byte checks: both new code files have 0 bytes above 127 and 0 CR bytes. Every non-ASCII character (±, ≈) is built
with `String.fromCharCode`; ×, ° and the en dash arrive only from the record's own sentences and standards.

## 4. The template as built

"Crosshead Displacement ASTM E2309 Certificate", scope `calibrationRecords`, A4 portrait, 6 pages, **190 elements**.
- Ids are `cc-p<page>-<name>`; pages are `cc-page-<n>`.
- Top-level `elements` = page 1's.
- Fonts: body 9 pt, headings 10 pt bold, title 14 pt bold, header/footer 8 pt. LEFT 28, BODY_WIDTH 539.
- Every text element and every table style is Sarabun.
- Header and footer are the Force ones (`:308-324` of the Force script), with the form number
  `LAB-FM-CP-03-002 Rev.01 Eff. 10-03-2026`.

| Page | Rule | Elements | Content (y in pt) |
|---|---|---|---|
| 1 | always | 59 (56 text, 3 image) | title 116; Customer 146-216; Equipment 222-408: Name, Manufacturer, Model/Type, Serial Number, Accessories, Mode (MODE), Range (RANGE), Condition "Normal", Location — **no ID row**; Calibration Details 414: Received `job.receivedDate`, Calibration `item.calibrationDate`, Issued `record.approvedAt`, Environmental (ENV) 477, **Calibrated by `job.assignedStaffName` 503 (text only)**; Reviewed by / Approved by 534-636 as Force |
| 2 | always | 57 (44 text, 11 line, 1 image, 1 standards-table) | Methodology 116; three bold labels with paragraphs (heights 48, 48, 36); class table 334-430 (4 columns x 6 rows of 16 pt, Force style: top rule, rule under the 2-row header and under each row, 5 full-height verticals); "Reference Standards:" 446; standards-table 462 (h 126, Sarabun, `showManufacturer: true`) |
| 3 | AS performed | 18 | Measurement Results 116; RES (AS) left / "Mode of Calibration:   Ascending" right 138; LLV (AS) 153; results record-table 172, **h 450** |
| 4 | AS performed | 19 | Machine Classification 116; RES (AS) / Mode 138; classification record-table 158, **h 450**; REM (AS) 616, **h 56**; End of Certificate 776 with `{ DS, notPerformed }` |
| 5 | DS performed | 18 | as page 3 for DS, "Descending" |
| 6 | DS performed | 19 | as page 4 for DS; End of Certificate, no rule |

**Tables.** Each table has `sections ['M']`, `recorderTemplateId` = the recorder template's id, and its direction. The
formats:
- `columns` RESULTS_COLUMNS, RESULTS_HEADER_ROWS, `columnNumberFormat` RESULTS_FORMAT = `M_PT {0,'uucResolution'}`,
  `M_B1 M_B2 M_B3 M_BAVG {decimals 5}`, `M_K {decimals 2}`, `M_REPU {0,'significant2'}`;
- `columns` CLASS_COLUMNS, CLASS_HEADER_ROWS, `columnNumberFormat` CLASS_FORMAT = `M_PT {0,'uucResolution'}`,
  `M_EMM {decimals 5}`, `M_EP M_RESP M_RP {0,'significant2'}`;
- the unit cells are the literal "mm", never `{DIR_UNIT}` (the test checks the whole template JSON).

**Heights.** I measured them with the renderer's own `measureRecordTableHeights` on a 20-point direction, with both
the fake font and the real Sarabun. Both tables give header 57 pt + 20 rows of 19 pt = **437 pt**, so I chose 450 pt.
Test 3 prints 20 points and still gets 6 pages.

**REM** is 56 pt: 5 Latin lines (line height 11) or 4 Thai lines (13.05). The test measures a 3-line free remark with
the real Sarabun: 3 lines, box holds 5, drawn whole.

**The run** follows the Force script:
- `parseArgs`, with the key check before connecting;
- exactly one recorder template with the name, **any status** (the test seeds it as `draft`);
- exactly "Ascending" and "Descending";
- every REQUIRED_BLOCK_IDS block and every table column present;
- no PDF template with the same name;
- report lines per page;
- `--apply` writes one `pdf_templates` document. It never updates or deletes.

## 5. What the test proves, and every difference from the Excel Report it asserts

`phase64cCrossheadCertificatePdfTemplate.test.ts`, 35 tests, copied from the 50H2 harness. The committed directions
come from `evaluateMockup(CROSSHEAD_CERT_TEMPLATE, …)`, with:
- SPEC_INPUTS on CAL-DMN-001, r 0.01 mm;
- rounds 1-12 at 26.4 °C;
- a blank remark;
- the Job and item as Excel Setup;
- Staff "Nattawat Rooplor";
- approver "Surasit Tungtaweekiat" / "Laboratory Manager"; reviewer "Test Reviewer" / "Quality Officer" (my choice);
- all dates 11/09/2026.

The tests:
1. **Both directions:** 6 pages, `missingData []`, and every page's text equals the literal lists. These include:
   - the page-1 values;
   - the class table;
   - the six standards headers;
   - all 11 results rows on pages 3 and 5, and all 11 classification rows on pages 4 and 6, **exactly the prompt's
     numbers**.

   Also: every font is Sarabun; the images are `[0,0,0,1,2,3,4,5]` (a logo per page and two signatures on page 1, no
   image for Calibrated by).
2. **One direction:**
   - Ascending only: 4 pages, "Page 4 of 4", End of Certificate on page 4, Mode "Ascending";
   - Descending only: 4 pages, Mode "Descending";
   - Draft preview: missingData exactly `record.approvedAt`, `record.contextSnapshot.job.receivedDate`, and
     Calibrated by still prints.
3. **20 points:** 6 pages; every point in the first column on pages 3-6; nothing after the table but End of
   Certificate (page 6) and the footer.
4. **No text clips,** fake font and real Sarabun. The only silent text elements are `cc-p4-rem`, `cc-p4-end` and
   `cc-p6-rem`. The 3-line free remark fits.
5. **Shape:**
   - rules, the End of Certificate rule, tables, header rows, the exact `columnNumberFormat` maps, `showManufacturer`;
   - ids, fonts, element types;
   - header only from Company settings;
   - no overlaps and every box inside A4;
   - no `{DIR_UNIT}`, and non-ASCII only ± ≈ × °;
   - Calibrated by straight after Environmental Condition, and no ID row;
   - wrong directions throw (Tension/Compression included);
   - `createTemplate` → `getTemplate` keeps everything, and the script's document = createTemplate's, key for key.
6. **The run:**
   - report only by default;
   - `--apply` writes one document, and a second `--apply` stops;
   - 0 or 2 recorder templates stop;
   - wrong directions stop, including the Force ones;
   - a missing block (REM) or column (M_EMM) stops and names it;
   - the Phase 63 template (no blocks) stops;
   - `parseArgs`.

**Deliberate differences from the Excel Report (owner decisions, listed in the test header):**
- dates DD/MM/YYYY, "Received Date:" spelled correctly, Issued Date = the approval date;
- "Calibrated by:" = the Job's Staff name, text only, as a line after Environmental Condition. Reviewed by /
  Approved by have name, Position and signed date, and no "Mr.";
- the header comes from Company settings, and the form number is LAB-FM-CP-03-002 Rev.01;
- Calibration Method names SCS-CP-03 (the Excel says LAB-CP-03) and adds the ASTM 15.1.12 sentence;
- the uncertainty paragraph cites GLA-26 / TISI;
- Condition of Machine is static "Normal"; there is no overall class line; Remark = the free remark only;
- "Mode of Calibration:   <direction>" on every direction page;
- the classification table adds Error (mm);
- the 64A sentences;
- Reference Standards has Manufacturer ("-" when none is frozen);
- no chart, no data record, no calibration curve.

**Other differences found:** none. Two layout facts the Excel cannot show:
- the classification header's "of" sits under "Class" (column 6), because columns 2-5 are taken by the rowSpans;
- the instrument capacity "℃" prints as "°C", as Force.

## 6. The owner's steps (ภาษาไทย)

**(1) สร้างเทมเพลต PDF ด้วยสคริปต์** (Windows PowerShell ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New`; ใช้ path ของไฟล์ key ของคุณเอง ห้ามวางเนื้อหา key ลงในแชต)

ตั้งค่า key:
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```

รันแบบรายงานอย่างเดียว (ยังไม่เขียนอะไร):
```powershell
npm.cmd run create:crosshead-certificate -- --recorder-template "Crosshead Displacement ASTM E2309"
```
ต้องเห็นบรรทัดเหล่านี้ (id ของ recorder template เป็นเลข id ของเอกสารในฐานข้อมูล):
```
--recorder-template  'Crosshead Displacement ASTM E2309'
--apply              no

Report-only mode (add --apply to write).
This script never updates or deletes any document.

Recorder template: Crosshead Displacement ASTM E2309 (id ...)
Ascending:         id AS
Descending:        id DS
PDF template:      Crosshead Displacement ASTM E2309 Certificate (scope calibrationRecords, A4 portrait)
Pages:             6
Elements:          190
  page 1: 59 elements, always - customer, equipment and calibration details, Calibrated by, Reviewed by / Approved by
  page 2: 57 elements, always - methodology, class table, reference standards
  page 3: 18 elements, only when Ascending (AS) was performed - measurement results (Ascending)
  page 4: 19 elements, only when Ascending (AS) was performed - machine classification (Ascending), End of Certificate only when Descending (DS) was NOT performed
  page 5: 18 elements, only when Descending (DS) was performed - measurement results (Descending)
  page 6: 19 elements, only when Descending (DS) was performed - machine classification (Descending), End of Certificate
Report only - nothing written. Add --apply to write.
```
ถ้าขึ้น `STOPPED - nothing written.` แปลว่ายังไม่ได้เขียนอะไร ข้อความด้านบนจะบอกเหตุผล เช่น:
- ไม่พบชื่อ recorder template หรือพบ 2 อัน;
- ทิศทางไม่ใช่ Ascending / Descending;
- recorder template ยังไม่มี text block ทั้ง 6 ของ Phase 64A;
- มีเทมเพลต PDF ชื่อนี้อยู่แล้ว.

สคริปต์ไม่ต้องการให้ recorder template ถูก Publish ก่อน

จากนั้นรันจริง:
```powershell
npm.cmd run create:crosshead-certificate -- --recorder-template "Crosshead Displacement ASTM E2309" --apply
```
- ต้องเห็น `APPLY mode - one new PDF template 'Crosshead Displacement ASTM E2309 Certificate' WILL be written if every check passes.`
- ตามด้วยบรรทัดชุดเดียวกับด้านบน
- บรรทัดสุดท้ายคือ `Written: pdf_templates/...`
- ถ้ารัน `--apply` ซ้ำ จะหยุดด้วย `already exists` และไม่เขียนซ้ำ

จากนั้นใน PDF Templates จะมี "Crosshead Displacement ASTM E2309 Certificate"

**(2) Publish recorder template:** Settings → Recorder Templates → "Crosshead Displacement ASTM E2309" → Publish

**(3) ทำ Job ทดสอบ** (แบบที่ทำกับ Force):
1. สร้าง Job ทดสอบ ใส่ Staff และ Start Date (ใช้เป็น Received Date) = 11/09/2026
2. เพิ่มเครื่องมือประเภท "UTM-Crosshead Displacement" ใส่ Resolution 0.01, Unit mm, Certificate No. และ Calibration Date
3. เริ่ม record จากเทมเพลต "Crosshead Displacement ASTM E2309"
4. ติ๊กช่องตรวจสภาพเครื่องทั้ง 6 ช่อง แล้วติ๊ก "Ascending performed" เท่านั้น (ไม่ติ๊ก Descending)
5. ใส่อุณหภูมิ 26.4 ทั้ง 6 รอบของ Ascending
6. ใส่ 11 แถวตาม SPEC_INPUTS (Standard = CAL-DMN-001):

| Machine reading A | Reading 1 | Reading 2 | Reading 3 |
|---|---|---|---|
| 25 | 25.0018 | 25.0022 | 25.00232 |
| 50 | 49.99736 | 49.99778 | 49.99784 |
| 75 | 74.96082 | 74.96098 | 74.9612 |
| 100 | 99.92809 | 99.92852 | 99.92866 |
| 125 | 124.91779 | 124.91833 | 124.91866 |
| 150 | 149.93011 | 149.93142 | 149.93154 |
| 175 | 174.94715 | 174.974749 | 174.94786 |
| 200 | 199.9436 | 199.94444 | 199.94462 |
| 225 | 224.91574 | 224.9159 | 224.91608 |
| 275 | 274.86736 | 274.86789 | 274.8678 |
| 300 | 299.88228 | 299.88244 | 299.88326 |

7. ช่อง Remark เว้นว่างไว้
8. **ห้าม Commit record ทดสอบนี้**

**(4) ตรวจ Preview:** กด Preview Certificate (Draft) → เลือก "Crosshead Displacement ASTM E2309 Certificate"
- จะมีหน้าต่างแจ้งข้อมูลที่ขาด: **Issued Date** (ยังไม่อนุมัติ) และ **Received Date** ถ้า Job ไม่มี Start Date
- กด **Continue** แล้วช่องนั้นจะพิมพ์ "-"

ต้องเห็น **4 หน้า**:
- **ทุกหน้า:**
  - ลายน้ำ DRAFT;
  - โลโก้ซ้ายบน และที่อยู่ / "Tel.: …" / เว็บไซต์จาก Company settings ทางขวา;
  - "Page x of 4";
  - Request No. (เลข Job) และ Certificate No.;
  - footer 3 บรรทัด ลงท้าย `LAB-FM-CP-03-002 Rev.01 Eff. 10-03-2026`;
  - ตัวอักษรทั้งหมดเป็น Sarabun.
- **หน้า 1:**
  - ข้อมูลลูกค้าและเครื่อง (ไม่มีบรรทัด "ID:");
  - Mode of Calibration "Ascending";
  - Calibration Range "Ascending: 25-300 mm";
  - Condition of Machine "Normal";
  - วันที่แบบ DD/MM/YYYY;
  - Environmental Condition "Ascending: Temperature 26.4 ± 0.0 °C";
  - **Calibrated by: ชื่อ Staff ของ Job** (ไม่มีลายเซ็น);
  - "Reviewed by:" / "Approved by:" ยังว่าง.
- **หน้า 2:**
  - Calibration Method (SCS-CP-03 และประโยค "It is recommended …");
  - Measurement Uncertainty (GLA-26 / TISI);
  - Machine Classification Basis;
  - ตาราง class A-D;
  - Reference Standards ที่มี **คอลัมน์ Manufacturer** (เครื่องวัดอุณหภูมิ และ CAL-DMN-001).
- **หน้า 3:**
  - "Machine Resolution: 0.01 mm" ซ้าย และ "Mode of Calibration:   Ascending" ขวา;
  - "The Lower Limit of Verification = r × 400 = 4 mm for class A";
  - ตารางผล 11 แถว เช่น:
    - `25.00 | 25.00180 | 25.00220 | 25.00232 | 25.00211 | 2.00 | 0.36`
    - `150.00 | 149.93011 | 149.93142 | 149.93154 | 149.93102 | 2.00 | 0.21`
    - `300.00 | 299.88228 | 299.88244 | 299.88326 | 299.88266 | 2.00 | 0.21`
- **หน้า 4:**
  - "Machine Resolution: 0.01 mm" / "Mode of Calibration:   Ascending";
  - ตาราง classification 11 แถว เช่น:
    - `25.00 | -0.00232 | -0.0093 | 0.040 | 0.0021 | A`
    - `175.00 | 0.05285 | 0.030 | 0.0057 | 0.016 | A`
    - `300.00 | 0.11772 | 0.039 | 0.0033 | 0.00033 | A`
  - ไม่มี Remark (เว้นว่างไว้);
  - "- End of Certificate -".

## 7. What in this prompt proved wrong

I checked every stated fact I used. None was wrong in a way that changed the build:
- the line and byte counts: Force script 677 lines / 37,269 bytes, its test 1201 lines;
- the 50H2 harness lines (:66-133, :243, :288, :363, :421, :434, :457-475, :661-1201, :793);
- the 64A harness lines (:64-72, :78, :84, :98, :123, :130);
- the fixture lines;
- the `types.ts` lines (:361-374, :414, :517, :535-539, :563, :585);
- `renderRecordTable.ts:76-80`, `renderStandardsTable.ts:105-112`, `certificateTextSource.ts:47-55` and
  `types/index.ts:1265`;
- every expected sentence and table number.

Small inaccuracies:
- "header and footer exactly as the Force script `:308-325`": the header is `:308-319` and the footer `:320-324`.
- "formulas `:174-218`": the FORMULAS array is `:174-215`; `:217-226` builds the columns.
- "Draft preview: missingData exactly as Task 1a" is true for a Job with no **Start Date**. Received Date is read from
  the Job's Start Date (`calibrationRecordService.ts:1209-1211`). So on the owner's test Job with a Start Date, the
  dialog lists only Issued Date. The owner steps (§6 step 4) say so.

## 8. Not covered
- "Every font Sarabun" in test 1 covers the fonts the fake jsPDF was asked to set while drawing, as in 50H2. The
  element and table-style fonts are checked separately in test 5.
- The real Firestore run and the in-app screen check are the owner's.
- The test logo and signatures are a 1-pixel image, so the real logo's look was not judged.
- The CAL-DMN-001 standard snapshot in the test (name "Digital Indicator", manufacturer "Mitutoyo", serial
  "DMN-SN-001", range 0-300 mm) is test data of my choice. On the owner's preview this line shows whatever the real
  standard holds.
