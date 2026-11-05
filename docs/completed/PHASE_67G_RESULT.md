# Phase 67G — Crosshead Speed: certificate PDF template script — RESULT

Date: 2026-11-02. Built, awaiting planner verification. Nothing committed, the script was NOT run against Firestore,
nothing published.

Changes (the only ones besides this RESULT and one status cell):
- `scripts/createCrossheadSpeedCertificatePdfTemplate.ts` (new, 32,531 B, LF, ASCII only) — imports from the
  Displacement scripts only `ascendingAndDescending`, `buildPdfTemplateDocument`, the types `ScriptDb`,
  `ScriptDocSnapshot`, `ScriptOptions`, `ScriptOutcome` (64C) and `LONG_DATE_FORMAT` (66B). Everything else is copied.
- `src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts` (new, 65,759 B, LF, ASCII only) — 40 tests.
- `package.json` — one line after `create:crosshead-certificate-rev2` (that line gains its trailing comma):
  `"create:crosshead-speed-certificate": "tsx scripts/createCrossheadSpeedCertificatePdfTemplate.ts"`.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- `git status --short`: the existing uncommitted work only, saved whole in scratchpad `git-status-before.txt`.
- node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):
  - 37096 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - 17500 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` — the dev server, from the
    project folder
  - 29292, 14372, 2396, 33236, 12672, 7544 — `@modelcontextprotocol/server-pdf --stdio` (from
    `C:\Users\seela\AppData\Local\npm-cache\_npx\...`), not the app
  - Nothing runs from `LIMS-New-Backup`.

## 2. Test counts and checks

| Run | Result |
|---|---|
| Baseline `npx.cmd vitest run --testTimeout=30000` | **262 files / 4690 tests passed**, no failing test; exit 1 from 1 × `Error: [vitest-worker]: Timeout calling "onTaskUpdate"` |
| Gate: the new test alone, before the script | **fails**: module not found (§3) |
| The new test alone, after the script | **40 / 40 passed**, first run |
| After `npx.cmd vitest run --testTimeout=30000` | **263 files / 4730 tests passed** (+1 file, +40 tests), no failing test; exit 1 from 2 × the same RPC timeout |
| Scratch-tsconfig type check of the script and the test | **exit 0** |
| `npx.cmd tsc --noEmit` | **exit 0** |
| `npm.cmd run build` | **exit 0** (only the usual >500 kB chunk and dynamic-import warnings) |

Both full outputs kept whole (no `Select-Object -Last`): scratchpad `baseline.txt` (2457 lines) and `after.txt`
(2461 lines). No failing test in either, so there is no test to name. No existing test file was edited (§6).

Scratch tsconfig (outside the repo, as 67F):
`C:\Users\seela\AppData\Local\Temp\claude\C--Users-seela-Desktop-LIMS-New\e1ec111e-a7dd-4ac2-9fe5-29768acf7999\scratchpad\tsconfig.phase67g.json`
— extends the project tsconfig, `"include": []`, `"exclude": []`, `"files"` = the new script, the new test,
`src/types/linebreak.d.ts`. `--listFilesOnly` shows it checked `createCrossheadSpeedCertificatePdfTemplate.ts`,
`phase67gCrossheadSpeedCertificate.test.ts`, the two Displacement scripts it imports, and both Speed fixtures.

The suite, the gate, the type checks and the build were run one after another, never at the same time.

## 3. The gate (Task 1) — failing-first run

`npx.cmd vitest run src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts --testTimeout=30000`, before the
script existed:

```
 FAIL  src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts [ src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts ]
Error: Cannot find module '../../../scripts/createCrossheadSpeedCertificatePdfTemplate' imported from
'C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts'
 ❯ src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts:142:1
 Test Files  1 failed (1)
      Tests  no tests
exit 1
```

After writing the script: 40 / 40 on the first run. **Every one of the 132 table body cells (11 rows × 12) printed
exactly as the prompt lists them**, on page 3 and on page 4: ASCII minus signs, trailing zeros kept (`0.090`, `0.0040`,
`0.040`, `0.60`), 5 decimals, `2.00` from r. Nothing was edited in the expected text; no STOP condition was met.

What the test proves (sections as Task 1):
1. Both directions: 5 pages, `missingData` [], page 1 / 2 / 3 / 4 text in full, page 5 the chart page; "Page n of 5" on
   every page; the table body row by row; 11 + 1 diamonds and 11 + 1 squares on page 5 only; "- End of Certificate -"
   drawn once, on page 5; no drawn text contains "…"; every font Sarabun; logo on all 5 pages, signatures on page 1.
2. Ascending only and Descending only: 4 pages, the chart with that line only (12 markers); Draft preview: missing =
   exactly `record.approvedAt`, `record.contextSnapshot.job.receivedDate` (66B's two), chart page still printed.
3. 20 points (SPEC_INPUTS + its first 9): 5 pages, all 20 Settings in order and all 20 rows on pages 3 and 4, 21 + 21
   markers, no "…".
4. Real Sarabun: every printed text element fits its box (only the two blank Remarks print nothing); the Remark box
   holds 4+ lines and a 3-line remark draws whole; the results table laid out with the real jsPDF + Sarabun (§4).
5. Shape, read-back through `pdfTemplateService`, script document = `createTemplate`'s key for key.
6. The run, as 66B §6 (report, one write, second apply stops, 0 / 2 matches, Tension/Compression, REM + M_REP named,
   parseArgs, USAGE).

Chart tick numbers are not in the prompt, so the test checks the chart's axis titles and legend exactly and the ticks
only as numbers (their values are the chart renderer's nice-number rule).

## 4. The results table with the real Sarabun (Task 1.4)

`computeRecordTableLayout` called with the real jsPDF, Sarabun Regular/Bold registered for that pdf (and added to
`pdfFontManager`'s registered set, so `applyFont` takes its own Sarabun path), and the parameters `renderRecordTable`
passes (read at `renderRecordTable.ts:1110-1202`: `rows: source.rows`, `standardLabels`, `resolutionDecimals`,
`totalWidth` = width, fontSize 9 / headerFontSize 9 / sectionHeaderFontSize 9, `showSectionHeaders: false` because a
printed header exists (:1158), `spans: []`, cellPadding 4, cellBold false, headerBold true, the three Sarabun fonts,
`headerGrid`, `columnWidthMode` / `columnWidthPercents` absent). Printed by the test:

```
[67G layout] cs-p3-results 11 rows: colWidths [40.77,46.05,46.05,46.05,46.05,37.51,36,36,55.18,51.76,57.23,40.37] (sum 539.00), cellFontSize 8.178, headerFontSize 7.731
[67G layout] cs-p4-results 11 rows: colWidths [40.77,46.05,46.05,46.05,46.05,37.51,36,36,55.18,51.76,57.23,40.37] (sum 539.00), cellFontSize 8.178, headerFontSize 7.731
[67G layout] cs-p3-results 20 rows: colWidths [40.77,46.05,46.05,46.05,46.05,37.51,36,36,55.18,51.76,57.23,40.37] (sum 539.00), cellFontSize 8.178, headerFontSize 7.731
[67G layout] cs-p4-results 20 rows: colWidths [40.77,46.05,46.05,46.05,46.05,37.51,36,36,55.18,51.76,57.23,40.37] (sum 539.00), cellFontSize 8.178, headerFontSize 7.731
```

Column order: S, V1, V2, V3, VAVG, E1P, E2P, E3P, REP, K, REPU, CLS. The 20-row record repeats rows, so its widest cells
are the 11-row record's and the layout is identical. E2P and E3P sit on the 36 pt floor. Cell font 8.178 pt and header
font 7.731 pt, both above the 6 pt floor; every body cell and every header cell (the spanning "Actual Speed" and
"Relative Error" over their columns) is no wider than its column minus padding at those sizes, so no ellipsis.

## 5. The template as built (printed from the template by a scratch script, not hand-copied)

Scratch script `...\scratchpad\print67g.ts` (outside the repo), output `asbuilt.txt`:

```
name: Crosshead Speed ASTM E2658 Certificate
description: Crosshead speed calibration certificate (ASTM E2658) with the Calibration Curve page, for 'Crosshead Speed ASTM E2658'. Created by script (Phase 67G).
scope: calibrationRecords, A4 portrait, pages: 5, elements: 169
page 1 (cs-page-1): 59 elements, directionRule null
page 2 (cs-page-2): 58 elements, directionRule null
page 3 (cs-page-3): 18 elements, directionRule {"directionId":"AS","when":"performed"}
page 4 (cs-page-4): 18 elements, directionRule {"directionId":"DS","when":"performed"}
page 5 (cs-page-5): 16 elements, directionRule null

cs-p3-results: x 28, y 158, width 539, height 450, directionId AS, sections ["M"]
  columns: M_S, M_V1, M_V2, M_V3, M_VAVG, M_E1P, M_E2P, M_E3P, M_REP, M_K, M_REPU, M_CLS
  header row 1: Setting | Actual Speed (colSpan 4) | Relative Error (colSpan 3) | Relative | Coverage | Expanded | Class
  header row 2: Speed | Run 1 | Run 2 | Run 3 | Average | Run 1 | Run 2 | Run 3 | Repeatability | Factor-k | Uncertainty-U | of
  header row 3: mm/min | mm/min | mm/min | mm/min | mm/min | % | % | % | % | C.F. 95.45% | % | Machine
  format M_S: {"decimals":0,"mode":"uucResolution"}
  format M_V1: {"decimals":5}
  format M_V2: {"decimals":5}
  format M_V3: {"decimals":5}
  format M_VAVG: {"decimals":5}
  format M_E1P: {"decimals":0,"mode":"significant2"}
  format M_E2P: {"decimals":0,"mode":"significant2"}
  format M_E3P: {"decimals":0,"mode":"significant2"}
  format M_REP: {"decimals":0,"mode":"significant2"}
  format M_K: {"decimals":2}
  format M_REPU: {"decimals":0,"mode":"significant2"}
  format M_CLS: "none"

cs-p4-results: (identical, directionId DS)

cs-p5-chart: y 140, height 460, X "Speed Setting (mm/min)", Y "Average Actual Speed (mm/min)", series [{"directionId":"AS","xColumn":"M_S","yColumn":"M_VAVG","label":"Ascending"},{"directionId":"DS","xColumn":"M_S","yColumn":"M_VAVG","label":"Descending"}]
cs-p2-standards: y 494, height 126, showManufacturer true, dueDateFormat MMMM D, YYYY
long dates: cs-p1-received, cs-p1-calibrated, cs-p1-issued, cs-p1-reviewer-date, cs-p1-approver-date
```

Element counts: page 1 = 64C's 59; page 2 = 22 (header, footer, headings, labels, paragraphs, standards) + 24 class
cells (3 × 8) + 12 rules (top, 7 under header/rows, 4 vertical) = 58; pages 3/4 = header 10 + heading + RES + mode +
table + REM + footer 3 = 18; page 5 = 66B's page 7 layout = 16.

Layout choices this prompt left to me: class table columns at x 123 / 213 / 343 / 473 (90 + 130 + 130 pt, centred as
64C's), rows 16 pt from y 334 to 462; Reference Standards label 478, table 494 (64C + 32). Ids `cs-p<page>-<name>`,
page ids `cs-page-<n>`. The missing-content stop ends with `Use the recorder template "Crosshead Speed ASTM E2658" with
its five certificate text blocks (Phase 67F).`

## 6. git status before / after

`git status --short` saved before and after (scratchpad `git-status-before.txt`, `git-status-after.txt`), compared with
`Compare-Object` after the build. The only lines added:

```
?? scripts/createCrossheadSpeedCertificatePdfTemplate.ts
?? src/services/__tests__/phase67gCrossheadSpeedCertificate.test.ts
```

`package.json` was already ` M` (earlier uncommitted script lines), so its new line does not add a status line;
`git diff package.json` shows the new line and the comma on the rev2 line, the other added lines in that diff were
there before this session. This RESULT adds `?? docs/PHASE_67G_RESULT.md`; `docs/PHASE_67F_STATUS.md` was already
untracked (`??`). Nothing else changed.

## 7. Owner steps (Task 5) — ภาษาไทย

ผมไม่ได้รันสคริปต์นี้กับ Firestore ทุกขั้นข้างล่างคุณทำเอง

### ขั้นที่ 1 — ตั้งไฟล์ key

เปิด Windows PowerShell ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New` ตั้ง path ไฟล์ key ของคุณเอง (ห้ามวางเนื้อหา
ไฟล์ key ลงในแชต):

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```

ต้องพิมพ์ `npm.cmd` ไม่ใช่ `npm` เพราะ PowerShell จะทิ้ง `--` ไป

### ขั้นที่ 2 — รันแบบรายงานอย่างเดียว

```powershell
npm.cmd run create:crosshead-speed-certificate -- --recorder-template "Crosshead Speed ASTM E2658"
```

บรรทัดที่ต้องเห็น (อ่านจากโค้ดสคริปต์ และการทดสอบ 6 ยืนยันแล้ว; `AS` / `DS` คือ id ทิศทางในฐานข้อมูล ส่วน id ของ
recorder template จะเป็น id จริงของแบบร่างที่คุณนำเข้าใน 67F):

```
--recorder-template  'Crosshead Speed ASTM E2658'
--apply              no

Report-only mode (add --apply to write).
This script never updates or deletes any document.

Recorder template: Crosshead Speed ASTM E2658 (id ...)
Ascending:         id AS
Descending:        id DS
PDF template:      Crosshead Speed ASTM E2658 Certificate (scope calibrationRecords, A4 portrait)
Pages:             5
Elements:          169
  page 1: 59 elements, always - customer, equipment and calibration details, Calibrated by, Reviewed by / Approved by
  page 2: 58 elements, always - methodology, class table, reference standards
  page 3: 18 elements, only when Ascending (AS) was performed - measurement results (Ascending)
  page 4: 18 elements, only when Descending (DS) was performed - measurement results (Descending)
  page 5: 16 elements, always - Calibration Curve (Ascending and Descending chart), End of Certificate
Report only - nothing written. Add --apply to write.
```

ถ้าเห็น `STOPPED - nothing written.` ให้ส่งข้อความทั้งหมดมา (เช่น ชื่อ recorder template ไม่ตรง 0 match / 2 match
หรือมี PDF template ชื่อนี้อยู่แล้ว)

### ขั้นที่ 3 — เขียนจริง

เมื่อรายงานตรงตามข้างบน:

```powershell
npm.cmd run create:crosshead-speed-certificate -- --recorder-template "Crosshead Speed ASTM E2658" --apply
```

ต้องจบด้วยบรรทัด `Written: pdf_templates/...` (id ของเอกสารใหม่) รันซ้ำจะหยุดเพราะมีชื่อนี้แล้ว — ไม่เขียนทับ

### ขั้นที่ 4 — ยังไม่ต้องทำอะไรต่อ

**ยังไม่ Publish recorder template, ยังไม่กด Preview Certificate (Draft), ยังไม่สร้าง record ทดสอบ** — ทั้งหมดทำหลัง
67H ตามที่คุณตัดสินไว้

## 8. What in the prompt proved wrong

No expected string, number or name was wrong: all 132 table cells, the page texts, the page counts and the font floor
held. Line anchors that are off (none blocked the work):

1. 64C `STATIC_TEXT.uncertainty` ":218-222" — the uncertainty text is **:219-223** (doc comment :219, text :220-223).
   Similarly STATIC_TEXT ":208-229" ends at **:228**, class table ":231-242" ends at **:241**, record table … pages
   ":432-490" end at **:488**, pages + direction rules ":492-519" start at **:490**.
2. 66B script "chart page :155-188" — the chart element and page 7 are **:147-176** (:178-188 is the return).
3. 66B test "HEADER/FOOTER :439-457" — **:438-456**; "chart page check :594-611" — **:593-609**.
4. 67F test "evaluate/textsOf :218-245" — **:218-243**.
5. `renderRecordTable` parameters "confirm by reading :1110-1194" — the call starts at :1194 and closes at **:1202**;
   `showSectionHeaders` is false when a printed header exists (:1158), which the test reuses.

Not wrong, worth noting:
- The prompt gives no job/item data for the test record. I kept 66B's golden record and changed only the item to
  `UTM - Crosshead Speed`, unit `mm/min`, method `SCS-CP-04` (Certificate No. stays 66B's `SCS-CHD-26023`; fixture data
  only, not in the template).
- The real-font layout check reaches `pdfFontManager`'s private `registeredPdfInstances` to mark the real pdf as
  Sarabun-ready (the only way to run `applyFont`'s own Sarabun branch without the network); no src file was changed.
- The 64C/66B/fixture file sizes stated in the prompt (36,109 / 15,299 / 5,694 B) are correct.
