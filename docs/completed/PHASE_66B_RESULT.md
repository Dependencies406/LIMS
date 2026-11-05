# Phase 66B — RESULT: Crosshead certificate Rev.2 with the Calibration Curve page

Built 2026-10-27, **uncommitted**, not run against Firestore (the owner runs the script).
Prompt: `docs/PHASE_66B_PROMPT_CROSSHEAD_CERTIFICATE_REV2.md`. One stop at the gate (the chart marker counts), resolved
by owner ruling A (§7).

## 1. Pre-work and test counts

| Check | Output |
|---|---|
| `git branch` | `* feature/trace-ui` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]` (one worktree) |
| Dev server | port 5173 = PID 21844, `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js"`; nothing runs from `LIMS-New-Backup` |
| Other node processes | two `@modelcontextprotocol/server-pdf` (not the project), `npm-cli.js run dev` (PID 9232) |
| Baseline `npx vitest run --testTimeout=60000` | **254 files / 4475 tests passed** (as the prompt expected) |
| After | **255 files / 4508 tests passed** (+1 file, +33 tests — all in the new test file) |
| `npx tsc --noEmit` | **exit 0** |
| `npm.cmd run build` | **exit 0**, `✓ built in 32.72s` (only the usual chunk-size warning) |
| Scratch-tsconfig type check of the script and the test | **exit 0** (see below) |
| The new test alone | **33 / 33 passed** |

The suite, tsc and build were run one after another, never together.

**Scratch tsconfig** `…\scratchpad\tsconfig.phase66b.json` (outside the repo): extends the project's tsconfig,
`"files"` = the new script, the new test and `src/types/linebreak.d.ts`, `"include": []`, `"exclude": []`.
- The first run gave one error in the new test: `(970,34) TS18048 'chart.height' is possibly 'undefined'`. The
  project's `tsc --noEmit` does not check test files, so it had passed.
- I changed that line to `chart.y + chart.height! + 16` (a type-only `!`). Then: **exit 0**. `--listFilesOnly` shows
  both scripts, `renderRecordChart.ts` and the three Crosshead fixtures were checked.
- This edit came after the full suite, tsc and build. I re-ran the new test alone (33/33) and the scratch check
  (exit 0). tsc and build do not include test files, so they are unaffected.

**Byte checks** (no byte > 127, no CR):

| File | Lines | Bytes | CR | Non-ASCII |
|---|---|---|---|---|
| `scripts/createCrossheadCertificateRev2PdfTemplate.ts` | 320 | 15,299 | 0 | 0 |
| `src/services/__tests__/phase66bCrossheadCertificateRev2.test.ts` | 1253 | 58,948 | 0 | 0 |

**Mutation check.** I changed one expected chart label (`'Machine Reading (mm)'` → `'Machine Reading (cm)'` in
`CHART_TEXTS`) and the long date (`LONG_DATE` → `'September 12, 2026'`). Six tests failed: describe 1 (7 pages),
describe 2 (all three), describe 3 and describe 4 (the clip test checks the resolved date). I restored the file from a
copy; the sha256 matched the original (`27008956…a6e36b`), and 33/33 passed again.

## 2. Task 1 — the gate

The answers come from a scratch test outside the repo (`…\scratchpad\gate66b\gate.test.ts`, run with its own vitest
config: `root` = the project, `test.dir` = the scratch folder, jspdf mocked by its resolved path, as 64C/65B did). It
is the 64C test's lines 158-578 (record, harness, expected text) with `TEMPLATE = CROSSHEAD_REV2_TEMPLATE`.

**a. Anchors.** All confirmed:
- 64C script: 696 lines, 36,109 B. Exports at the stated lines (:67, :81, :84-85, :124, :133, :138, :141, :162, :180,
  :292, :541, :565); `header` :331-342, `footer` :343-347, `value()` :310-311, the date elements :382-384 and :362,
  `cc-p2-standards` :426-428, `cc-p4-end` rule :486/:504, run :583-649, `main` :651-685, guard :688.
- 64C test: 1187 lines, 55,732 B; 66A test: 628 lines; `ChartElement` / `RecordChartSeries` `types.ts:204-235`;
  `createPdfElement('chart')` `PdfElement.ts:210-225`; `dueDateFormat` `types.ts:605-609`; package.json :20-21.
- One small slip: the 64C `pages` array is :500-**507** (the prompt says :500-506).

**b. The 64C builder on the Rev.2 fixture** (`{ id: 'crosshead-astm-e2309-rev2', name: 'Crosshead Displacement ASTM
E2309 Rev.2', directions }`):
```
GATE66B pages 6
GATE66B elements 190
GATE66B perPage [59,57,18,19,18,19]
GATE66B exists cc-p4-end {"y":776,"directionRule":{"directionId":"DS","when":"notPerformed"}}
GATE66B exists cc-p6-end {"y":776}
GATE66B exists cc-p2-standards {"y":462}
GATE66B exists cc-p1-received {"y":432,"dateFormat":"DD/MM/YYYY"}
GATE66B exists cc-p1-calibrated {"y":447,"dateFormat":"DD/MM/YYYY"}
GATE66B exists cc-p1-issued {"y":462,"dateFormat":"DD/MM/YYYY"}
GATE66B exists cc-p1-reviewer-date {"y":622,"dateFormat":"DD/MM/YYYY"}
GATE66B exists cc-p1-approver-date {"y":622,"dateFormat":"DD/MM/YYYY"}
GATE66B missingFromRecorderTemplate {"blocks":[],"columns":[]}
GATE66B directions [{"id":"AS","label":"Ascending","enabledBy":"ASC"},{"id":"DS","label":"Descending","enabledBy":"DES"}]
```
(54 value elements carry `dateFormat 'DD/MM/YYYY'`; only these five hold dates.)

**c. The unchanged 64C template, both-direction Rev.2 record.** The 64C `committedDirection` evaluates on Rev.2, so the
66A one was not needed:
```
GATE66B pageCount 6
GATE66B missingData []
GATE66B page 1 equal true   … page 6 equal true
```
Pages 1-6 equal the 64C expected lists exactly.

**d. One chart (Task 2's fields) printed with the real renderer.** On a scratch copy, first on page 6, then on an
extra always-printed page 7 (page 6 is skipped when Descending is not performed). Fake pdf extended with 66A's chart
calls:
```
both    pageCount 7, missingData [], chart texts in order:
        ["0","50","100","150","200","250","300","0","50","100","150","200","250","300",
         "Machine Reading (mm)","Verification Apparatus (mm)","Ascending","Descending"]
        diamonds 12, squares 12 (4 x 4 filled), fonts ["Sarabun"]
AS only pageCount 5, missingData [], same texts with legend "Ascending"; diamonds 12, squares 0
DS only pageCount 5, missingData [], same texts with legend "Descending"; diamonds 0, squares 12
```
The chart draws, throws nothing and adds no missingData entry, so there is no stop there. But the counts are 12, not
the prompt's 11 (§7).

## 3. Files changed — exactly the allowed ones

`git status --short`, before vs after (`diff`):
```
68a69
> ?? scripts/createCrossheadCertificateRev2PdfTemplate.ts
90a92
> ?? src/services/__tests__/phase66bCrossheadCertificateRev2.test.ts
```
plus this RESULT and the 66B row of `docs/PHASE_66A_STATUS.md` (both written after the status snapshot).

- `package.json` was already `M` before the session, so its status line does not change. `git diff package.json`
  against HEAD shows the two uncommitted Crosshead lines from earlier phases plus this phase's change: a comma after
  `create:crosshead-data-record` and one new line
  `"create:crosshead-certificate-rev2": "tsx scripts/createCrossheadCertificateRev2PdfTemplate.ts"`. No CR in the file.
- Not touched: the 64C script (still 696 lines / 36,109 B), the 64C test (1187 / 55,732), the 66A test (628 / 27,483).
  These are untracked files, so `git diff` cannot show them; their sizes are unchanged. No renderer, type, fixture or
  Builder file was touched, and no existing test.

## 4. The template as built

`buildCrossheadCertificateRev2PdfTemplate(recorderTemplate)` = `structuredClone` of the 64C build, then only:
1. name **"Crosshead Displacement ASTM E2309 Certificate Rev.2"**, description "Crosshead displacement calibration
   certificate (ASTM E2309) with the Calibration Curve page, for '<recorder name>'. Created by script (Phase 66B)
   from the Phase 64C layout.";
2. `dateFormat 'MMMM D, YYYY'` on `cc-p1-received`, `cc-p1-calibrated`, `cc-p1-issued`, `cc-p1-reviewer-date`,
   `cc-p1-approver-date`;
3. `cc-p2-standards.dueDateFormat = 'MMMM D, YYYY'` (width 539, columns and font unchanged);
4. `cc-p4-end` and `cc-p6-end` removed;
5. page 7 added.

| Page | Rule | Elements | Holds |
|---|---|---|---|
| 1 | always | 59 | customer, equipment, calibration details (long dates), Calibrated by, Reviewed / Approved by |
| 2 | always | 57 | methodology, class table, reference standards (long Due Date) |
| 3 | Ascending performed | 18 | measurement results (Ascending) |
| 4 | Ascending performed | 18 | machine classification (Ascending) — no End of Certificate |
| 5 | Descending performed | 18 | measurement results (Descending) |
| 6 | Descending performed | 18 | machine classification (Descending) — no End of Certificate |
| 7 | **always** | 16 | Calibration Curve, End of Certificate |
| | | **204** | (190 − 2 + 16) |

**Page 7** (A4 portrait, `cc-page-7`, no `directionRule`), in this order:

| Element | x, y | w × h | Notes |
|---|---|---|---|
| `cc-p7-logo` … `cc-p7-certificate` (10) | as page 3 | as page 3 | copies of `cc-p3-*`, id changed only |
| `cc-p7-heading` | 28, 116 | 539 × 14 | copy of `cc-p3-heading`, "- Calibration Curve -" |
| `cc-p7-chart` | 28, 140 | 539 × 460 | `chartType 'line'`, `recorderTemplateId` = the recorder id, Sarabun 9 pt, X "Machine Reading (mm)", Y "Verification Apparatus (mm)", series Ascending (M_PT/M_BAVG) then Descending; no title, no dataSource |
| `cc-p7-end` | 28, 616 | 539 × 14 | copy of the 64C `cc-p6-end`, y 616 = 140 + 460 + 16, no rule |
| `cc-p7-footer-*` (3) | as page 3 (y 806 / 817) | as page 3 | copies of `cc-p3-*` |

The top-level `elements` is page 1's (as 64C).

**The run** (`createCrossheadCertificateRev2PdfTemplate`) is the 64C run restated with the Rev.2 name and builder:
- same checks in the same order, report-only by default, never updates or deletes;
- the missing-content stop ends with `Use the recorder template "Crosshead Displacement ASTM E2309 Rev.2" with its six
  text blocks.`;
- it does not stop on the old 64C template (a different name).

Its own `parseArgs`/`USAGE` name `create:crosshead-certificate-rev2`; `main` as 64C's; the guard matches
`createCrossheadCertificateRev2PdfTemplate.ts`. The 64C guard does not match this file name, so importing the 64C
module never starts the 64C run.

## 5. What the test proves

`src/services/__tests__/phase66bCrossheadCertificateRev2.test.ts`, 33 tests. The 64C harness and expected lists are
copied, with `TEMPLATE = CROSSHEAD_REV2_TEMPLATE`. The fake jsPDF also takes 66A's chart calls and records the page of
every filled diamond (`lines(…,'F')`) and filled 4 × 4 square (`rect(…,'F')`). Expected text = the 64C lists changed
only by: the 5 dates `'September 11, 2026'`; Due Dates `'December 4, 2026'`, `'December 16, 2026'`; no End of
Certificate on pages 4/6; "of 7" / "of 5"; the chart page.

1. **Both directions:**
   - 7 pages, missingData `[]`, and pages 1-6 exact.
   - Page 7 = header, "- Calibration Curve -", the chart texts, "- End of Certificate -", footer. The chart texts are
     compared sorted against ticks 0-300 × 2 + both titles + both legends.
   - Markers: 12 diamonds + 12 squares on page 7, none on pages 1-6.
   - Every font Sarabun. Images `[0,0,0,1,2,3,4,5,6]` (the logo on every page, the 2 signatures on page 1).
2. **One direction:** Ascending only = 5 pages, "Page 5 of 5", legend `['Ascending']`, 12 diamonds / 0 squares.
   Descending only = 5 pages, legend `['Descending']`, 0 / 12. Draft preview: missingData exactly `record.approvedAt`,
   `record.contextSnapshot.job.receivedDate`; Calibration Date still `September 11, 2026`; 7 pages, the chart page
   still prints with 12 + 12 markers.
3. **20 points:** still 7 pages; every point in pages 3-6 tables (each table followed by the footer only); page 7
   draws 21 + 21 markers.
4. **No clips** (fake and real Sarabun), copied from 64C describe 4: every text element that printed fits. The silent
   ones are exactly `cc-p4-rem`, `cc-p6-rem` (blank remarks). The 5 long dates, `cc-p7-heading`, `cc-p7-end` and
   `cc-p7-counter` were checked; the Remark box still holds a 3-line remark.
   **The chart's own texts (tick labels, axis titles, legend) are drawn by `renderRecordChart`, not by text elements,
   so they are outside this check.** Their content is checked in tests 1-3.
5. **Shape:**
   - pages 1-6 vs `buildCrossheadCertificatePdfTemplate(same source)`: the difference list is exactly the 5
     `dateFormat` changes, `cc-p2-standards.dueDateFormat undefined -> "MMMM D, YYYY"`, `cc-p4-end: removed`,
     `cc-p6-end: removed`; also as a deep equality. Building Rev.2 leaves the 64C build as it was.
   - page 7 ids/order; header, footer and heading = page 3's (id/text only); the chart field by field; end = the 64C
     `cc-p6-end` at y 616 = chart.y + chart.height + 16.
   - the chart is the only chart element; boxes inside A4, no overlaps (all 7 pages); ids `cc-p<page>-…`.
   - every font Sarabun (the chart included); the header keys on 7 pages; no `{DIR_UNIT}`.
   - name, description, scope, A4 portrait, 7 pages, 204 elements, page rules for both id orders; wrong directions
     throw.
   - `createTemplate → getTemplate` keeps the chart's series, the date formats and the rules; the script's document
     = createTemplate's, key for key, admin Timestamps.
6. **The run:**
   - the report lines, with 7 pages and their counts;
   - `--apply` writes ONE document (7 pages, page 7 no rule, chart with 2 series) and leaves the old 64C template
     document untouched;
   - a second `--apply` stops on the name; 0 or 2 recorder templates, UTM and Tension/Compression stop;
   - a missing REM block and M_BAVG column stop, naming both;
   - `parseArgs` and `USAGE`.

## 6. What the chart page shows for SCS-CAL-26040

- **Layout:** the company header and "Page 7 of 7", then "- Calibration Curve -". Under it is a 539 × 460 pt box with
  a square-cornered plot. Both axes run 0 to 300 mm in steps of 50 (labels 0, 50 … 300), with light gridlines.
- **Axis titles:** "Machine Reading (mm)" under the X axis, "Verification Apparatus (mm)" up the left side.
- **Ascending:** a solid black line through 11 filled diamonds, (25, 25.00211) … (300, 299.88266).
- **Descending:** a dashed line through 11 filled squares.
- **Overlap:** the average is within 0.14 mm of the machine reading, so each line is a near-perfect diagonal. In the
  test record both directions have the same inputs, so the two lines lie on top of each other.
- **Legend:** one centred row, "— ◆ Ascending" and "- - ■ Descending".
- **End:** "- End of Certificate -" 16 pt under the box, then the footer.
- **One direction:** a one-direction record draws only its line, and the legend lists only that direction.

## 7. What in this prompt proved wrong

1. **The marker counts (stopped at the gate, owner ruling A 2026-10-27).**
   - The prompt said page 7 draws 11 diamonds and 11 squares (both directions), 11/0 and 0/11 (one direction), and
     20 + 20 for 20 points.
   - The renderer also draws one marker in each legend sample (`renderRecordChart.ts:371`). The legend shows whenever
     `series.length >= 2` (`:263`), so the one-direction certificate gets it too.
   - Real counts: 12 + 12, 12/0, 0/12, 21 + 21. **Ruling A:** expect the real counts (11 data markers + 1 legend
     sample per printed line). The test does.
2. Minor: the 64C `pages` array runs :500-507, not :500-506.

Nothing else in the prompt was wrong. Every other anchor and count matched: 190 → 204 elements, y 616, the 64C texts
from a Rev.2 record, and the missingData pair.

## 8. The owner's steps (ภาษาไทย)

**(1) สร้างเทมเพลต PDF ด้วยสคริปต์** (Windows PowerShell ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New`; ใช้ path ของไฟล์ key ของคุณเอง ห้ามวางเนื้อหา key ลงในแชต)

ตั้งค่า key:
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```

รันแบบรายงานอย่างเดียว (ยังไม่เขียนอะไร):
```powershell
npm.cmd run create:crosshead-certificate-rev2 -- --recorder-template "Crosshead Displacement ASTM E2309 Rev.2"
```
ต้องเห็นบรรทัดเหล่านี้ (id ของ recorder template เป็นเลข id ของเอกสารในฐานข้อมูล):
```
--recorder-template  'Crosshead Displacement ASTM E2309 Rev.2'
--apply              no

Report-only mode (add --apply to write).
This script never updates or deletes any document.

Recorder template: Crosshead Displacement ASTM E2309 Rev.2 (id ...)
Ascending:         id AS
Descending:        id DS
PDF template:      Crosshead Displacement ASTM E2309 Certificate Rev.2 (scope calibrationRecords, A4 portrait)
Pages:             7
Elements:          204
  page 1: 59 elements, always - customer, equipment and calibration details, Calibrated by, Reviewed by / Approved by
  page 2: 57 elements, always - methodology, class table, reference standards
  page 3: 18 elements, only when Ascending (AS) was performed - measurement results (Ascending)
  page 4: 18 elements, only when Ascending (AS) was performed - machine classification (Ascending)
  page 5: 18 elements, only when Descending (DS) was performed - measurement results (Descending)
  page 6: 18 elements, only when Descending (DS) was performed - machine classification (Descending)
  page 7: 16 elements, always - Calibration Curve (Ascending and Descending chart), End of Certificate
Report only - nothing written. Add --apply to write.
```
ถ้าขึ้น `STOPPED - nothing written.` แปลว่ายังไม่ได้เขียนอะไร ข้อความด้านบนจะบอกเหตุผล เช่น:
- ไม่พบชื่อ recorder template หรือพบ 2 อัน (ชื่อต้องเป็น "Crosshead Displacement ASTM E2309 Rev.2" ตรงทุกตัวอักษร);
- ทิศทางไม่ใช่ Ascending / Descending;
- recorder template ขาด text block หรือคอลัมน์ที่ใบรับรองใช้;
- มีเทมเพลต PDF ชื่อ "Crosshead Displacement ASTM E2309 Certificate Rev.2" อยู่แล้ว.

เทมเพลตเดิม "Crosshead Displacement ASTM E2309 Certificate" ไม่ทำให้สคริปต์หยุด (คนละชื่อ) และสคริปต์ไม่แตะต้องมัน สคริปต์ไม่ต้องการให้ recorder template ถูก Publish ก่อน

จากนั้นรันจริง:
```powershell
npm.cmd run create:crosshead-certificate-rev2 -- --recorder-template "Crosshead Displacement ASTM E2309 Rev.2" --apply
```
- ต้องเห็น `APPLY mode - one new PDF template 'Crosshead Displacement ASTM E2309 Certificate Rev.2' WILL be written if every check passes.`
- ตามด้วยบรรทัดชุดเดียวกับด้านบน (Pages: 7, Elements: 204)
- บรรทัดสุดท้ายคือ `Written: pdf_templates/...`
- ถ้ารัน `--apply` ซ้ำ จะหยุดด้วย `already exists` และไม่เขียนซ้ำ

จากนั้นใน PDF Templates จะมี "Crosshead Displacement ASTM E2309 Certificate Rev.2"

**(2) ดูตัวอย่างใบรับรอง (Draft)**
1. เปิด record ทดสอบของ Rev.2 (record ที่สร้างจากเทมเพลต "Crosshead Displacement ASTM E2309 Rev.2")
2. กด Preview Certificate (Draft) แล้วเลือกเทมเพลต "Crosshead Displacement ASTM E2309 Certificate Rev.2"
3. ระบบจะเตือนว่าขาด Received Date และ Issued Date ถ้า Job ยังไม่มี Start Date / record ยังไม่ approve (เหมือนเดิม) กด Continue ได้
4. ต้องเห็น:
   - 7 หน้า เมื่อทำทั้งสองทิศทาง (ถ้าทำทิศทางเดียว 5 หน้า) และ "Page x of 7" ทุกหน้า
   - หน้า 1: วันที่เป็นแบบ "September 11, 2026" (Received Date, Calibration Date, Issued Date และวันที่ใต้ลายเซ็น Reviewed by / Approved by)
   - หน้า 2: Due Date ในตาราง Reference Standards เป็นแบบ "December 16, 2026" (ความกว้างคอลัมน์เท่าเดิม ตัวอักษรอาจย่อลง)
   - หน้า 4 และหน้า 6 ไม่มี "- End of Certificate -"
   - หน้าสุดท้าย: หัวข้อ "- Calibration Curve -", กราฟ Ascending (เส้นทึบ จุดข้าวหลามตัด) และ Descending (เส้นประ จุดสี่เหลี่ยม), แกนนอน "Machine Reading (mm)", แกนตั้ง "Verification Apparatus (mm)", คำอธิบายเส้น (legend) ใต้กราฟ และ "- End of Certificate -" ใต้กราฟ
   - ถ้าทำทิศทางเดียว กราฟมีเส้นเดียว และ legend มีชื่อทิศทางนั้นชื่อเดียว

**(3) Archive เทมเพลตเดิม** หลังจากเห็นว่า Rev.2 ถูกต้องแล้ว: PDF Templates → "Crosshead Displacement ASTM E2309 Certificate" → Archive (ก่อน archive ใบรับรองเดิมยังพิมพ์เหมือนเดิมทุกอย่าง เพราะ Phase นี้ไม่ได้แก้ไขมัน)

## 9. Not covered

- No real PDF was opened in this session: the chart page's look is from the drawing code and the fake-jsPDF counts.
  The owner's Draft preview (§8 step 2) is the visual check.
- The script was not run against Firestore (the owner runs it).
- The chart texts are outside the clip check (§5 item 4).
