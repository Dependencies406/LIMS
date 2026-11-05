# Phase 66B — Script: Crosshead certificate Rev.2 with the Calibration Curve page

## Model and effort
**Claude Opus 5.5 · Effort: High**
A script over settled code: it reuses the Phase 64C builder unchanged and adds one page with the Phase 66A Record
Chart. The hard part is proving pages 1-6 are exactly 64C's apart from the listed changes, and that the chart page
prints with the real renderer. Stop the session (do not work around it) if Task 1 shows the 64C expected page text
does NOT come out of a Rev.2 record, or if the chart cannot be drawn by the existing renderer without a code change.

## Context for a fresh session
- Series status: `docs/PHASE_66A_STATUS.md` (66B row). Previous: `docs/completed/PHASE_64C_RESULT.md` (the
  certificate script this phase reuses), `docs/completed/PHASE_66A_RESULT.md` (the Record Chart).
- Owner rulings (2026-10-26/27): chart on the certificate only, on a new ALWAYS-printed last page; one chart, both
  directions; X = M_PT "Machine Reading (mm)", Y = M_BAVG "Verification Apparatus (mm)"; page heading
  "- Calibration Curve -"; "- End of Certificate -" moves under the chart (so 7 pages both directions, 5 for one);
  record dates and signed dates "MMMM D, YYYY"; Reference Standards Due Date also "MMMM D, YYYY" with the column
  width UNCHANGED (he accepts the text shrinking, min 6 pt — `renderStandardsTable.ts:62`, :116); the only hand edit
  he made to the old certificate template was the date format, so nothing else needs carrying over. He archives the
  old template "Crosshead Displacement ASTM E2309 Certificate" himself.
- Verified facts (read by the planner 2026-10-27):
  - `scripts/createCrossheadCertificatePdfTemplate.ts` — 696 lines, 36,109 B. Exports used here:
    `CROSSHEAD_CERTIFICATE_TEMPLATE_NAME` :67, `REQUIRED_BLOCK_IDS` :81, `RESULTS_COLUMNS`/`CLASS_COLUMNS` :84-85,
    `parseArgs` :141 (its USAGE :138 names the 64C npm script), `ascendingAndDescending` :162,
    `missingFromRecorderTemplate` :180, `buildCrossheadCertificatePdfTemplate` :292, `buildPdfTemplateDocument` :541,
    `ScriptDb`/`ScriptOptions` :124/:133, `ScriptOutcome` :565. The run function :583-649 and `main` :651-685 use the
    64C name constant. Importing the module never starts a run (guard :688).
  - Inside the builder (closures, not exported): `header` :331-342 (10 elements), `footer` :343-347 (3), `value()`
    gives EVERY value element `dateFormat: 'DD/MM/YYYY'` :310-311. The 5 date elements are `cc-p1-received` :382,
    `cc-p1-calibrated` :383, `cc-p1-issued` :384, `cc-p1-reviewer-date` and `cc-p1-approver-date` (:362).
    Standards table `cc-p2-standards` :426-428 (no `dueDateFormat`). End of Certificate: `cc-p4-end` (rule
    `{ DS, notPerformed }`) and `cc-p6-end` (no rule), both at y 776 (:486, :503-505). Pages :500-506; 190 elements.
  - Body: LEFT 28, BODY_WIDTH 539 (:197-198); footer starts at y 806 (:344).
  - `ChartElement` / `RecordChartSeries`: `src/modules/pdf-template-builder/types.ts:204-235` (`series` PRESENT =
    record chart; `label` = legend text). `createPdfElement('chart', …)`: `models/PdfElement.ts:210-225` (sets
    `chartType 'line'`, `dataSource` undefined unless given).
  - `StandardsTableElement.dueDateFormat` :605-609 (Phase 65A2).
  - 64C test `src/services/__tests__/phase64cCrossheadCertificatePdfTemplate.test.ts` — 1187 lines, 55,732 B: jspdf
    fake :64-101 (no `lines`, `triangle`, `setLineDashPattern`, `getLineWidth`, `getDrawColor`, `getFillColor`,
    `getTextColor`), harness :132-428, expected text :430-580 (dates '11/09/2026' :469-475, Due Dates '04/12/2026' and
    '16/12/2026' in PAGE_2), describes 1-6 :582-1187. It runs on the OLD fixture `CROSSHEAD_CERT_TEMPLATE` :140/:170.
  - 66A test `src/services/__tests__/phase66aRecordChart.test.ts` (628 lines): Rev.2 fixture
    `./fixtures/crossheadE2309Rev2Template` :89 (name 'Crosshead Displacement ASTM E2309 Rev.2', fixture :75), a
    Rev.2 `committedDirection` :138-172, a fake pdf with every chart call :216-258.
  - 66A RESULT §5: for the spec §9 record both axes are 0-300 step 50, 0 decimals; Ascending = solid line + 11 filled
    diamonds (`lines(…,'F')`), Descending = dashed + 11 filled squares (`rect(…,'F')`); legend lists each drawn line.
  - package.json :20-21 hold the two Crosshead script lines.
- The problem: the certificate has no chart. 66A built the generic Record Chart element; 66B creates the Rev.2
  certificate template that uses it, by script, without touching the 64C script or the old template.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_66B_PROMPT_CROSSHEAD_CERTIFICATE_REV2.md — this file
  - scripts/createCrossheadCertificatePdfTemplate.ts — the builder and run you reuse (whole file)
  - src/services/__tests__/phase64cCrossheadCertificatePdfTemplate.test.ts — the harness and expected text you copy
  - src/services/__tests__/phase66aRecordChart.test.ts :89, :138-172, :216-258 — Rev.2 record and chart pdf calls
  - src/modules/pdf-template-builder/types.ts :204-235 — ChartElement / RecordChartSeries
Do not survey anything else; this file is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in
C:\Users\seela\Desktop\LIMS-New on this PC — never a GitHub/cloud copy. Do not
commit, stash, reset or switch branch; the owner commits himself.
Baseline: npx vitest run --testTimeout=60000 (expected 254 files / 4475 tests).

## Task 1 — Gate (nothing else starts until every item is answered with output)
a. Confirm the anchors above (line counts, sizes, line numbers). Report any that moved.
b. From a scratch test OUTSIDE the repo (as 64C/66A did): build
   buildCrossheadCertificatePdfTemplate({ id, name, directions }) from CROSSHEAD_REV2_TEMPLATE and report:
   page count, element count, that cc-p4-end, cc-p6-end, cc-p2-standards and the 5 date ids exist, and each date
   element's dateFormat. Report missingFromRecorderTemplate(Rev.2 fixture) — must be no blocks, no columns.
c. Copy the 64C harness with TEMPLATE = CROSSHEAD_REV2_TEMPLATE and print the UNCHANGED 64C template with a
   both-direction Rev.2 record. If the 64C committedDirection does not evaluate on Rev.2, use the 66A one
   (:138-172) with SPEC_INPUTS for both directions. Pages 1-6 must equal the 64C expected lists EXACTLY.
   If any line differs → STOP and report (it would contradict Phase 65A).
d. Add one chart element (Task 2's fields) to page 6 of that scratch copy and print it with the fake pdf extended
   by 66A's chart calls: report the texts the chart draws (in order), the diamond and square counts, and
   missingData. If the chart draws nothing, throws, or adds a missingData entry → STOP and report.

## Task 2 — The script: scripts/createCrossheadCertificateRev2PdfTemplate.ts (new, LF, ASCII only)
Import from '../scripts/createCrossheadCertificatePdfTemplate' (path as fits); do NOT edit that file.
- export CROSSHEAD_CERTIFICATE_REV2_TEMPLATE_NAME = 'Crosshead Displacement ASTM E2309 Certificate Rev.2'.
- export buildCrossheadCertificateRev2PdfTemplate(recorderTemplate): start from
  buildCrossheadCertificatePdfTemplate(recorderTemplate) (deep copy) and change ONLY:
  1. name = the Rev.2 name; description = "Crosshead displacement calibration certificate (ASTM E2309) with the
     Calibration Curve page, for '<recorder name>'. Created by script (Phase 66B) from the Phase 64C layout."
  2. dateFormat 'MMMM D, YYYY' on cc-p1-received, cc-p1-calibrated, cc-p1-issued, cc-p1-reviewer-date,
     cc-p1-approver-date. No other element's dateFormat changes.
  3. cc-p2-standards: dueDateFormat 'MMMM D, YYYY'. Nothing else on it (width, columns, font unchanged).
  4. Remove cc-p4-end and cc-p6-end. Nothing else on pages 3-6 changes; page rules unchanged.
  5. Add page 7 (id cc-page-7, pageNumber 7, A4 portrait, NO directionRule = always printed), elements in this order:
     - the 13 header/footer elements copied from page 3 (ids cc-p3-<name> → cc-p7-<name>, nothing else changed);
       put the 10 header ones first, then the content, then the 3 footer ones (same order as page 3);
     - cc-p7-heading: a copy of cc-p3-heading with staticText '- Calibration Curve -';
     - cc-p7-chart: createPdfElement('chart', 28, 140, { id: 'cc-p7-chart', width: 539, height: 460,
       recorderTemplateId: <recorder id>, font: 'Sarabun', fontSize: 9,
       xAxisLabel: 'Machine Reading (mm)', yAxisLabel: 'Verification Apparatus (mm)',
       series: [ { directionId: <ascending>, xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Ascending' },
                 { directionId: <descending>, xColumn: 'M_PT', yColumn: 'M_BAVG', label: 'Descending' } ] })
       — no title, no dataSource;
     - cc-p7-end: a copy of the removed cc-p6-end at y 616 (16 pt under the chart), no directionRule.
  `elements` (top level) stays page 1's. Result: 7 pages, 204 elements (190 - 2 + 16).
- export createCrossheadCertificateRev2PdfTemplate(db, options): the 64C run (:583-649) restated with the Rev.2
  name and builder — same checks and order, same "never updates or deletes", same report-only default; the
  missing-blocks stop names 'Crosshead Displacement ASTM E2309 Rev.2'; the report lists 7 pages with their element
  counts and what each holds (page 4 and 6 no longer mention End of Certificate; page 7 "always - Calibration Curve
  (Ascending and Descending chart), End of Certificate").
- own parseArgs/USAGE naming 'create:crosshead-certificate-rev2' (same flags as 64C), own main (as :651-685) and a
  guard that matches THIS file's name.

## Task 3 — package.json: ONE line
"create:crosshead-certificate-rev2": "tsx scripts/createCrossheadCertificateRev2PdfTemplate.ts"
(after the two Crosshead lines :20-21, with the needed comma). Nothing else in package.json.

## Task 4 — Test: src/services/__tests__/phase66bCrossheadCertificateRev2.test.ts (new, LF, ASCII only)
Copy the 64C harness and expected lists (do not import from the 64C test), TEMPLATE = CROSSHEAD_REV2_TEMPLATE,
recorder source { id 'crosshead-astm-e2309-rev2', name 'Crosshead Displacement ASTM E2309 Rev.2', directions }.
Extend the jspdf fake with 66A's chart calls and count, per page, filled diamonds (lines … 'F') and filled
squares (rect … 'F'). Expected text = the 64C lists with ONLY these changes:
'11/09/2026' → 'September 11, 2026' (5 dates and signed dates); Due Dates '04/12/2026' → 'December 4, 2026',
'16/12/2026' → 'December 16, 2026'; no '- End of Certificate -' on the classification pages; the page counter
"of 7" (both) / "of 5" (one direction). CHART_PAGE(n, of, legends) = HEADER(n, of), '- Calibration Curve -',
<chart texts>, '- End of Certificate -', FOOTER, where the chart texts, SORTED, equal the sorted list
'0','50','100','150','200','250','300' (X) + the same 7 (Y) + 'Machine Reading (mm)', 'Verification Apparatus (mm)'
+ legends. If the printed chart texts differ from this list, STOP and report — do not change the expectation.
1. Both directions: 7 pages, missingData []; pages 1-6 as above; page 7 = CHART_PAGE(7, 7, ['Ascending',
   'Descending']); page 7 draws 11 diamonds and 11 squares; every font Sarabun.
2. Ascending only: 5 pages, "Page 5 of 5", page 5 = CHART_PAGE(5, 5, ['Ascending']), 11 diamonds, 0 squares.
   Descending only: 5 pages, legend ['Descending'], 0 diamonds, 11 squares. Draft preview: missingData exactly the
   64C pair (record.approvedAt, record.contextSnapshot.job.receivedDate); the chart page still prints.
3. 20 points per direction: still 7 pages; every point in the tables (as 64C test 3); page 7 draws 20 + 20 markers.
4. No text clips, fake and real Sarabun (copy 64C describe 4; the chart's own texts are drawn by renderRecordChart,
   not text elements — say so in the RESULT if they are outside this check).
5. Shape: pages 1-6 deep-equal buildCrossheadCertificatePdfTemplate(same source).pages 1-6 except exactly the
   Task-2 changes 2-4 (assert the differences, nothing more); page 7 ids/order/fields exactly as Task 2; the chart
   is the ONLY chart element in the template; page 7 boxes inside A4, no overlaps, end.y = chart.y + chart.height
   + 16; name, scope calibrationRecords, A4 portrait, 7 pages, 204 elements; no '{DIR_UNIT}'; createTemplate →
   getTemplate keeps the chart's series, and the script's document = createTemplate's, key for key (as 64C).
6. The run (copy 64C describe 6 with the Rev.2 names): report only by default (lines incl. 7 pages); --apply writes
   ONE document; a second --apply stops on the name; 0 or 2 recorder templates stop; Tension/Compression stop; a
   missing block (REM) or column (M_BAVG) stops and names it; parseArgs.
Mutation check: change one expected chart label and one expected long date, show the tests fail, restore, show
they pass.

## Task 5 — Report: docs/PHASE_66B_RESULT.md
- Pre-work output; Task 1 a-d answers with output; files changed (git status --short before/after, diffed);
  test counts before/after (files/tests), npx tsc --noEmit, npm.cmd run build, a scratch-tsconfig type check of the
  script and the test (outside the repo; include src/types/linebreak.d.ts as 64C §1 did); byte checks (no byte
  > 127, no CR) of the 2 new files; the template as built (pages, elements per page, page 7 coordinates); what the
  chart page shows for SCS-CAL-26040; anything in this prompt that proved wrong.
- Owner steps in Thai (as 64C RESULT §6): key, report run, --apply run with the exact command
  npm.cmd run create:crosshead-certificate-rev2 -- --recorder-template "Crosshead Displacement ASTM E2309 Rev.2"
  and the lines he must see; then Preview Certificate (Draft) on his Rev.2 test record, picking the Rev.2
  template; then archiving the old "Crosshead Displacement ASTM E2309 Certificate".
- Update ONLY the 66B row's State in docs/PHASE_66A_STATUS.md.

## Constraints
  - Touch ONLY: the new script, the new test, package.json (one line), docs/PHASE_66B_RESULT.md, the 66B row of
    docs/PHASE_66A_STATUS.md. Anything else, stop and ask.
  - Do NOT edit scripts/createCrossheadCertificatePdfTemplate.ts, any renderer, types, fixture or Builder file.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT run the script against Firestore (the owner runs it).
  - Do NOT change the Reference Standards column widths (owner ruling) or any Force template/script.
  - Run the suite, tsc and build one after another, never together.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
ผ่านทั้งหมดนี้:
1. RESULT แสดง Task 1 ผ่าน, ไฟล์ที่เปลี่ยนมีแค่ที่อนุญาต, จำนวนเทสต์เพิ่มเฉพาะไฟล์ใหม่ และไม่มีเทสต์เดิมถูกแก้, tsc และ build ผ่าน
2. คุณรันสคริปต์ (รายงานก่อน แล้ว --apply) จะมีเทมเพลต "Crosshead Displacement ASTM E2309 Certificate Rev.2" ใน PDF Templates
3. เปิด record ทดสอบ Rev.2 → Preview Certificate (Draft) → เลือก Rev.2 แล้วเห็น:
   - 7 หน้า (ถ้าทำทิศทางเดียว 5 หน้า)
   - หน้า 4 และหน้า 6 ไม่มี "- End of Certificate -"
   - หน้าสุดท้าย: หัวข้อ "- Calibration Curve -", กราฟเส้น Ascending (เส้นทึบ) และ Descending (เส้นประ),
     แกนนอน "Machine Reading (mm)", แกนตั้ง "Verification Apparatus (mm)", ใต้กราฟคือ "- End of Certificate -"
   - วันที่ทุกตัวเป็นแบบ "September 11, 2026" รวมถึง Due Date ในตาราง Reference Standards (ตัวอักษรย่อลงได้)
4. ใบรับรองเดิม "Crosshead Displacement ASTM E2309 Certificate" ยังพิมพ์เหมือนเดิม จากนั้นคุณ archive เอง
