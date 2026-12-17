# Phase 99C (Correction 2) — RESULT: DONE, waits for the planner's check

Date 2026-12-17. Prompt: `docs/PHASE_99C_CORRECTION_2_FIELD_VALUES.md`, with Tasks 5–7 and the Constraints of
`docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md`. Model Claude Opus 5.5. The two earlier RESULT files
(`docs/PHASE_99C_RESULT.md`, `docs/PHASE_99C_CORRECTION_RESULT.md`) are left as they were.

**Status: done.** Field values run on to the next page (C5). The 4e test now allows ruling A's 0.8 pt. The new tests
pass. I looked at all eight PDFs. Whole suite **370 files / 6,849 tests, 0 failed**; tsc, the scratch type check
and the build all exit 0. **The script was not run against Firestore.** The owner waits for the planner's check
(section 11).

Things the planner should read before the owner runs it: section 6 lists what I saw and did not fix, and
section 10 has three points. The most important one is **10.1**: on a form with more pages than a long value needs,
the default `repeatOnOverflowPages` prints the value's first two lines again.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `feature/trace-ui`. `git rev-parse --short HEAD`: **53b74df**, as expected.
- `git worktree list`: `C:/Users/seela/Desktop/LIMS-New` 53b74df [feature/trace-ui];
  `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 (detached HEAD), left alone.
- `git status`: 208 lines of uncommitted changes from earlier phases (expected), the same 208 at the end.
- node.exe: dev server PID 16400 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`
  (its parent PID 4496 `npm-cli.js run dev`), so it runs from the main project, **not** LIMS-New-Backup. The other node
  processes (PIDs 24140, 12472, 3504, 17260, 27368, 33008) are the PDF viewer MCP server from the npx cache, unrelated.
- ListAgents: one peer session, "Equipment templates prompt", idle.

## 2. Baseline

The phase prompt's list command (`$since` = `docs/completed/PHASE_99B_RESULT.md`, 16/12/2026 17:37:46) listed exactly
the three files named under "State on disk":

    scripts/createEquipmentPdfTemplates.ts                       17/12/2026 10:28:10
    src/services/__tests__/phase99cEquipmentTemplates.test.ts    17/12/2026 10:38:48
    package.json                                                 17/12/2026 10:28:15

So the suite was not run first. Baseline carried: before 99C 369 files / 6,808 tests, 0 failed; after the previous run
370 / 6,840 with 1 failed (the 4e test this correction settles).

Checked before changing anything: the C5 mechanism stated in the correction is true.
`pdfTemplateRenderer.ts` `planTextElement` :526 slices a dynamic text by `floor(height / lineHeight)` lines.
`renderElementInSubPageContext` :651-668 draws a text that fits (`splitCount <= 1`) on every page. It draws a split
text's slice `k` on page `k + 1`. On later pages it draws the whole text again when `repeatOnOverflowPages` is not
false (default true, :377), and `renderTextElement` :892-903 then cuts it to `floor(height / lineHeight)` lines. The
last part is the side effect in 10.1.

## 3. Task 1 — the script

`paginationMode: 'dynamic'` was added through a new text option `runOn` in `value()`, and only to:

- Control Record: `ecr-id` and the 20 field values of CONTROL_RECORD_SECTIONS;
- Usage Log: `eul-id`, `eul-name`, `eul-serial-number`, `eul-category`, `eul-location`, `eul-custodian`.

`repeatOnOverflowPages` is left out (default). The frame, the statistics, the notes and every position are unchanged.
The comment at FIELD_VALUE_BOX and the header's ruling list say what was ruled. Element counts are unchanged:

| Template | Elements | Dynamic texts |
|---|---|---|
| Equipment Register | 23 | 0 |
| Equipment Control Record | 98 | 22 (21 values + the notes, as before) |
| Equipment Usage Log | 47 | 6 |

(Counted with the builder alone, scratch `count.ts`; no Firestore.)

### Diff of the script

The script is a new, untracked file, so git has no earlier copy. The "before" side is the previous run's version,
rebuilt by reversing each edit exactly once (scratch `revert.mjs`). It has 613 lines, the same count as the file
I read at the start.

```diff
@@ -20,5 +20,7 @@
  * Usage Log heads centred; C1 Pass green, Fail red, the other statistics
  * black; C2 every part that fits on one page prints on every page (the
- * renderer's default for static elements), only the notes run on instead.
+ * renderer's default for static elements), only the notes run on instead;
+ * C5 (Correction 2) a field value longer than its box is not cut: the rest
+ * prints in the same box on the next page (paginationMode 'dynamic').
  *
  * -- WHAT IT NEVER DOES ------------------------------------------------------
@@ -122,4 +124,10 @@ interface TextOptions {
   y?: number;
   dateFormat?: string;
+  /**
+   * paginationMode 'dynamic' (ruling C5): a value longer than its box is not
+   * cut; the rest prints in the same box on the next page. A value that fits
+   * still prints on every page. repeatOnOverflowPages stays at its default.
+   */
+  runOn?: boolean;
 }
 
@@ -148,4 +156,5 @@ const value = (id: string, xMm: number, bMm: number, wMm: number, key: string, o
     dataSource: { type: 'text', key },
     ...(o.dateFormat ? { dateFormat: o.dateFormat } : {}),
+    ...(o.runOn ? { paginationMode: 'dynamic' as const } : {}),
   });
 const line = (id: string, x1: number, y1: number, x2: number, y2: number, color: string, width: number): PdfElement =>
@@ -276,4 +285,10 @@ export const CONTROL_RECORD_SECTIONS: Array<{ id: string; heading: string; b: nu
  * baseline (top + 4.5 mm): verticalAlign 'middle', height 19.84 pt, y = row
  * top - 1.16 pt, line height 9.5 (prompt Task 2 c).
+ *
+ * Correction 2 rulings: the box stays as it is (choice A): a two-line Thai
+ * value may touch the grey #dcdcdc row line over or under it, by 0.8 pt at
+ * most. A value of three lines or more is not cut (C5): the value is
+ * paginationMode 'dynamic', so the renderer prints floor(19.84 / 9.5) = 2
+ * lines a page and the rest in the same box on the next page.
  */
 export const FIELD_VALUE_BOX = { height: 19.84, offset: -1.16, lineHeight: 9.5 } as const;
@@ -288,5 +303,5 @@ function controlRecordElements(info: FormInfo): PdfElement[] {
     fixed(`${p}-title`, 14, 44, 182, 'EQUIPMENT CONTROL RECORD', { size: 12, bold: true, align: 'center' }),
     fixed(`${p}-id-label`, 14, 49, centre - 1 - 14, 'Equipment ID:', { size: 8, color: DARK_GREY, align: 'right' }),
-    value(`${p}-id`, centre + 1, 49, 196 - (centre + 1), 'labEquipment.id', { size: 8, color: DARK_GREY }),
+    value(`${p}-id`, centre + 1, 49, 196 - (centre + 1), 'labEquipment.id', { size: 8, color: DARK_GREY, runOn: true }),
     line(`${p}-title-line`, 14, 51, 196, 51, GREY, LINE_03),
   ];
@@ -304,4 +319,5 @@ function controlRecordElements(info: FormInfo): PdfElement[] {
       lineHeight: FIELD_VALUE_BOX.lineHeight,
       verticalAlign: 'middle',
+      runOn: true,
       ...(f[3] ? { dateFormat: DATE_FORMAT } : {}),
     });
@@ -352,7 +368,7 @@ function usageLogElements(info: FormInfo): PdfElement[] {
     ...frame(p, W, 210, 'LAB-FM-QP-05-006', info),
     fixed(`${p}-title`, 14, 44, 269, 'EQUIPMENT USAGE LOG', { size: 12, bold: true, align: 'center' }),
-    value(`${p}-id`, 14, 49, centre - 2 - 14, 'labEquipment.id', { ...sub, align: 'right' }),
+    value(`${p}-id`, 14, 49, centre - 2 - 14, 'labEquipment.id', { ...sub, align: 'right', runOn: true }),
     fixed(`${p}-dot`, centre - 5, 49, 10, MIDDLE_DOT, { ...sub, align: 'center' }),
-    value(`${p}-name`, centre + 2, 49, 283 - (centre + 2), 'labEquipment.name', sub),
+    value(`${p}-name`, centre + 2, 49, 283 - (centre + 2), 'labEquipment.name', { ...sub, runOn: true }),
     line(`${p}-title-line`, 14, 51, 283, 51, GREY, LINE_03),
   ];
@@ -367,5 +383,5 @@ function usageLogElements(info: FormInfo): PdfElement[] {
     els.push(
       fixed(`${p}-${id}-label`, x, 59, 65.25, label, { size: 7, bold: true, color: GREY }),
-      value(`${p}-${id}`, x, 64, 65.25, `labEquipment.${key}`, { size: 8 }),
+      value(`${p}-${id}`, x, 64, 65.25, `labEquipment.${key}`, { size: 8, runOn: true }),
     );
   });
```

## 4. Task 2 — the tests (`phase99cEquipmentTemplates.test.ts` only)

Run alone: **1 file, 41 tests, 41 passed** (32 before + 9 new).

a) **4e, the two-line value test only.** `collisions()` takes an optional `rowLineAllowance`. Only that test passes it
   (0.8 pt). Then the ink of a Control Record field value (an id in CONTROL_RECORD_SECTIONS) may overlap a #dcdcdc row
   line by at most 0.8 pt (vertical overlap of ink box and line band). Text against text, any other line, any box
   edge, or more than 0.8 pt still fails. The other three 4e tests call `collisions(draws)` without it, so they stay
   strict. The test also asserts that exactly the two known overlaps are allowed, both on #dcdcdc lines:
   - `ecr-model` line 1 (Thai, stacked marks) into the row line above (y 206.93): **0.06 pt**;
   - `ecr-location` line 2 (Thai, marks below) into the row line under it (y 340.16): **0.57 pt**. That is the whole
     line width; the ink ends 0.60 pt past the line's top edge, as the previous RESULT said.
   The Latin value touches nothing.
b) **New (inside 4d):**
   - The set of dynamic texts in each template is exactly the Task 1 list (and `ecr-notes`). `repeatOnOverflowPages`
     is undefined on each value.
   - Control Record, a three-line **Latin** Manufacturer and, separately, a three-line **Thai** Location: 2 pages.
     Lines 1–2 are on page 1 between the row top and the row line at x52. Line 3 is on page 2 at x52 on today's
     one-line baseline (row top + 4.5 mm, ±0.5 pt). The joined lines equal the whole value (white space left out).
     Every other part is whole on both pages, page numbers are right, and nothing is below the footer line
     (`checkPages`).
   - Usage Log, a two-line **Latin** and a two-line **Thai** Location: 2 pages, line 1 on page 1 and line 2 on page 2,
     both at x148.5 / b64. The joined lines equal the value, and every other part is whole on both pages.
c) **New: page counts with ordinary values.** "Before Task 1" means the same template with `paginationMode` removed
   from the Task 1 elements; that is the only difference between the two script versions (diff above).

   | Data | Before Task 1 | After |
   |---|---|---|
   | Control Record, equipment A, its 2 events | 1 | 1 |
   | Usage Log, equipment A, its 3 logs | 1 | 1 |
   | Usage Log, 60 logs | 4 | 4 |
   | Control Record, 30 events | 4 | 4 |

d) The logo ruling is on the intended list (`logo-contain`, Correction 2 ruling 3). It is marked `exercised: false`
   because the 4a fixture is a 2:1 logo, which fills the box both ways. Task 3 below shows a 1:1 logo.

## 5. Task 3 — the PDFs (Task 5 of the phase prompt)

A scratch vitest config and test outside the repository
(`C:\Users\seela\AppData\Local\Temp\claude\s\536943784772\scratchpad\look99c\`) printed the old forms
(`equipmentExportService`) and the templates (`generatePdfBlob`) with the real jsPDF, jspdf-autotable and Sarabun.
They used the fixture of the test file (equipment A; the register with A and B), **12 logs** for the Usage Log,
DOC_INDEX for the form values, and a real PNG logo: a blue box with a white circle, so stretching shows.
pdftoppm turned the PDFs into pictures, and I zoomed in on the value rows at 400 dpi.

| # | File | Logo | Pages |
|---|---|---|---|
| 1 / 2 | old / template Register | 2:1 | 1 / 1 |
| 3 / 4 | old / template Control Record | **1:1** | 1 / 1 |
| 5 / 6 | old / template Usage Log, 12 logs | 2:1 | 2 / 2 |
| 7 | template Control Record, three-line Latin Manufacturer + three-line Thai Location + two-line Thai Model | 2:1 | 2 |
| 8 | template Usage Log, 60 logs | 2:1 | 4 |
| 9 (extra) | as 7, with 30 events | 2:1 | 4 |
| 10 (extra) | old Control Record with the values of 7 | 2:1 | 1 |

missingData was empty for every template PDF.

### Register (1 vs 2)
- Same: frame, form column, logo, table columns and cell contents, footer line.
- Intended differences seen: address with ", Thailand"; Tel and Email on two lines at b33.3 / b36.7, so there is a gap
  under a one-line address; Eff. Date 01/06/2025; "Page 1 of 1" without its label; footer date only.
- Table (intended "table borders, stripes and row heights", and Task 2's border #c8c8c8 and black text): today's
  table has no visible cell lines and grey body text. The template has #c8c8c8 cell lines, black text, and the
  second row tinted.

### Control Record (3 vs 4, 1:1 logo)
- Same: title, section headings and their lines, every label and value on today's baseline, row lines, history
  table contents, signatures' look.
- Logo: today stretches the square logo into a wide ellipse. The template shows it undistorted (10 × 10 mm) in the
  middle of the 20 × 10 mm box (ruling 3, intended).
- Intended: "Equipment ID:" and the id joined at the page centre; dates DD/MM/YYYY; no stray "—" beside Usage Criteria
  and Authorized Users; "5. NOTES", the note and the signatures at the fixed place (b240 and below), so the template
  has a blank band between the history table and the notes that today does not have; history table with grey
  #9ca3af cell lines, tinted second row and lower rows.

### Usage Log (5 vs 6, 12 logs)
- Same: title, id · name, the four summary columns, statistics (12 / 8 / 4 / 67% / All dates), table heads and
  contents, page 2 for the 12th log on both.
- Intended: 67% black (C1; today red), Overall not bold (B1), "Page 1 of 2" in the header.
- **Today's page 2 is broken:** its header frame is drawn over the continued table rows, and its header says
  "Page: 2 of 1" (today's page 1 header also says "1 of 1" while its footer says "Page 1 of 2"). The template's
  page 2 repeats the whole frame, summary and statistics (C2), with the 12th log under the table head and
  "Page 2 of 2" in both places. This is a fault of today's form, not of the template.
- Table differences, not fixed (see 6.1): body text is at the top of each cell (today it is centred up and down in a
  tall row). Column alignment is the same as today's (Date, Linked Job and the check columns centred, Operator,
  Abnormal Details and Notes left). The Thai "Linked Job" text wraps at a word (เครื่อง / ทดสอบ) where today breaks
  inside a word (เครื่องท / ดสอบ).

### Long values (7, 9, 10)
- 7, page 1: the three-line Latin Manufacturer shows lines 1–2 ("Hottinger Bruel and Kjaer GmbH," / "Darmstadt,
  Germany, sold by"), the Thai Location lines 1–2, the two-line Thai Model both lines. At 400 dpi the Thai marks under
  line 2 of Location sit on the grey row line, as ruled (A). Nothing touches a label or another value.
- 7, page 2: "Measurement Asia" alone in the Manufacturer box and "บางนา-ตราด กิโลเมตรที่สิบเอ็ด" alone in the Location
  box, each on today's one-line baseline. Everything else is as on page 1, including the two-line Model, which fits.
  Page 2 of 2. Good, as ruled. A reader of page 2 alone sees only the end of each value.
- 10 (today, same values): each value runs on one line over the label and the value on its right ("Registration
  Date" and "05 Mar 2024" are written over). The template is clearly better here.
- 9 (30 events, 4 pages): page 1 lines 1–2, page 2 line 3 and history rows, **pages 3 and 4 show lines 1–2 of
  Manufacturer and Location again** (10.1).
- Seen in both old and new, not from this phase: a Thai tone mark above an upper vowel is hidden (ที่นี่ prints as
  ทีนี), because jsPDF draws Thai without shaping. When a Thai value wraps, line 2 starts with the space it was
  broken at (" ศูนย์ญี่ปุ่น…" is indented by one space): renderer `wrapTextForCell`.

### Usage Log, 60 logs (8)
4 pages; on each, the frame, the summary, the statistics (60 / 40 / 20 / 67%) and the table head; logs once each,
note-55 to note-60 on page 4; Page n of 4 in the header and the footer; nothing below the footer line.

## 6. Differences seen and not fixed

Nothing was changed after looking. Each item below is either on the intended list, follows from Task 2's table
instructions, or needs another file.

1. **Table body cells are top-aligned** (renderer `renderLabEquipmentTable.ts` :423 always draws from the top; there is
   no setting). Today's autoTable centres short cells in a tall row. I counted this under the intended "table borders,
   stripes and row heights". If the planner rules it is not, it needs a renderer change (STOP-type, not done).
2. Column alignment comes from the source's default columns (Task 2). I saw no column aligned differently from today's
   in the three forms.
3. **Leading space on a wrapped line** and **hidden stacked Thai tone marks**: renderer and jsPDF, as above. Today
   does not wrap values at all.
4. **jspdf-autotable warns** "Of the table content, 15 units width could not fit page" for today's Register (old
   code, printed on the console only).

## 7. Files touched

| File | Why |
|---|---|
| `scripts/createEquipmentPdfTemplates.ts` | Task 1: `runOn` → `paginationMode: 'dynamic'` on the listed values; comments. |
| `src/services/__tests__/phase99cEquipmentTemplates.test.ts` | Task 2: 4e allowance (that test only), FIELD_VALUE_IDS, `printTemplate`, the logo entry on the intended list, 9 new tests. |
| `docs/PHASE_99C_CORRECTION_2_RESULT.md` (new) | This report. |

`package.json` was not changed in this run (it keeps the one line from the previous run). Not touched: the renderer,
the Builder, the Equipment pages, `equipmentExportService.ts`, `firestore.rules`, any other test, the two earlier RESULT
files. Firestore was not accessed; no template was created any other way; nothing was committed. `docs/PHASE_99B_STATUS.md`,
this correction prompt and `docs/PHASE_99C_CORRECTION_RESULT.md` show times of 10:49–10:51 today, before this run's
first edit (10:55). They were not written by this session.

Read beyond the prompt's list, because a step needed it: `pdfTemplateRenderer.ts` :200-740 and :850-1033 (C5 mechanism,
text layout), `pdfTextLayoutService.ts` :65-70 (default line height, to see that a Usage Log value prints one line a
page), `PdfElement.ts` (createPdfElement keeps paginationMode), `renderLabEquipmentTable.ts` (cell text placement, 6.1),
`equipmentExportService.ts` :1-150 and `equipmentTemplatePrintService.ts` (to write the PDFs), `thaiPdfFontService.ts`
head, `vite.config.ts`, `tsconfig.json`, `docs/completed/PHASE_88E_RESULT.md` section 11 (the owner-steps form).

## 8. Final checks (Task 6 of the phase prompt)

| Check | Result |
|---|---|
| `npx vitest run src/services/__tests__/phase99cEquipmentTemplates.test.ts` | 1 file, 41 tests, **41 passed** |
| `npx vitest run` (whole suite) | **370 files / 6,849 tests passed, 0 failed, exit 0** (6,808 before 99C + 41) |
| `npx tsc --noEmit` | **exit 0** |
| Scratch-tsconfig type check of the script and the test (`…\scratchpad\tsconfig.99c.json`, outside the repo; `--listFilesOnly` shows both files, `src/types/vitest.d.ts` left out as before) | **exit 0** |
| `npm run build` | **exit 0** (only the usual chunk-size warning) |

## 9. Anything in the prompt that was wrong

Nothing stated in the correction prompt proved false. I checked the C5 mechanism (section 2), the State on disk, HEAD
and the baseline list, the previous suite counts and the overlap sizes (both ≤ 0.8 pt). Notes:
- "lines 1-2 on page 1, line 3 in the same box on page 2" holds for a value that is the only reason for a second page.
  When the form has more pages for another reason, the value's later pages repeat lines 1–2 (10.1).
- The three-line Thai test value had to be longer than first planned. The 51 mm box takes about 40 Thai characters a
  line, and the test asserts exactly three lines.

## 10. For the planner

1. **Repeat on later pages (C5 with the default repeatOnOverflowPages).** A value split over k pages is followed, on
   every page after page k, by its first lines again (PDF 9: lines 1–2 on pages 1, 3 and 4, line 3 on page 2). The
   choices:
   - keep it as ruled;
   - set `repeatOnOverflowPages: false` on the values, so the box is empty after the value's last part (then C2's
     "every part on every page" no longer holds for such a value);
   - a renderer change.
   This only happens to a value of three lines or more (Control Record) or two lines or more (Usage Log summary, id,
   name) on a form that also runs over for its table or notes.
2. Table body cells top-aligned (6.1): keep, or a renderer phase.
3. Page 2 of a run-on value shows only the end of each value ("Measurement Asia" in Manufacturer). That is what C5 asks.

## 11. ถึงเจ้าของ (OWNER STEPS)

**รอให้ผู้วางแผน (planner) ตรวจรายงานนี้ก่อน ยังไม่ต้องรันอะไรทั้งสิ้นจนกว่าผู้วางแผนจะแจ้งว่าตรวจแล้ว**
(สคริปต์นี้ยังไม่เคยรันกับ Firestore เลย)

**1. ตั้งคีย์** — เปิด PowerShell ที่ `C:\Users\seela\Desktop\LIMS-New` ตั้งคีย์แบบเดียวกับครั้งก่อน
(ถ้าชื่อไฟล์คีย์ต่างไป ให้แก้เป็นชื่อจริง):
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```

**2. รันแบบรายงานอย่างเดียว (ไม่เขียนอะไร)**
```powershell
npm.cmd run create:equipment-templates
```
ต้องเห็นบรรทัดเหล่านี้ (บรรทัด Form Name / Revision / Eff. Date ของแต่ละแบบฟอร์มจะเป็นค่าจริงจาก Documents ดูขั้น 3):
```
--apply  no

Report-only mode (add --apply to write).
This script never updates or deletes any document.

PDF template:  Equipment Register
  scope:       equipmentRegister
  page:        1 page, A4 landscape
  elements:    23
  Form Name:   (ชื่อฟอร์มของ LAB-FM-QP-05-003)
  Form No:     LAB-FM-QP-05-003
  Revision:    (Rev. และเลข revision ของ LAB-FM-QP-05-003)
  Eff. Date:   (วันที่มีผลของ LAB-FM-QP-05-003 แบบ DD/MM/YYYY)
PDF template:  Equipment Control Record
  scope:       equipmentControlRecord
  page:        1 page, A4 portrait
  elements:    98
  Form Name:   (ชื่อฟอร์มของ LAB-FM-QP-05-005)
  Form No:     LAB-FM-QP-05-005
  Revision:    (Rev. และเลข revision ของ LAB-FM-QP-05-005)
  Eff. Date:   (วันที่มีผลของ LAB-FM-QP-05-005 แบบ DD/MM/YYYY)
PDF template:  Equipment Usage Log
  scope:       equipmentUsageLog
  page:        1 page, A4 landscape
  elements:    47
  Form Name:   (ชื่อฟอร์มของ LAB-FM-QP-05-006)
  Form No:     LAB-FM-QP-05-006
  Revision:    (Rev. และเลข revision ของ LAB-FM-QP-05-006)
  Eff. Date:   (วันที่มีผลของ LAB-FM-QP-05-006 แบบ DD/MM/YYYY)
Document index: all three codes found.
Report only - nothing written. Add --apply to write.
```
ส่วนที่อยู่ในวงเล็บคือค่าที่ต้องตรวจในขั้น 3 ส่วนอื่นต้องตรงทุกตัวอักษร

**3. ตรวจค่าฟอร์มสี่ค่าของแต่ละแบบฟอร์ม** — เปิด LIMS → Documents (Document index) แล้วดูรหัส LAB-FM-QP-05-003,
LAB-FM-QP-05-005 และ LAB-FM-QP-05-006 (revision ล่าสุดที่ไม่อยู่ใน Recycle Bin) เทียบกับรายงาน:
- Form Name = ชื่อเอกสาร (Document name)
- Form No = รหัสเอกสาร
- Revision = "Rev. " ตามด้วยเลข revision
- Eff. Date = วันที่มีผล แบบ วัน/เดือน/ปี ค.ศ.

ค่าเหล่านี้จะถูกพิมพ์ลงใน template ครั้งเดียวตอนสร้าง (เปลี่ยนภายหลังได้ใน Builder) ถ้าค่าใดไม่ตรง หรือเห็น "—"
หรือแทนบรรทัด `Document index: all three codes found.` เห็นบรรทัด `Document index:` ตามด้วยรายการรหัสที่ไม่พบ/ว่าง
ให้หยุดและส่งข้อความทั้งหมดให้ผู้วางแผน ห้ามรัน `--apply`

**4. ถ้าตรงทั้งหมด ให้รันจริง (เขียน 3 template ในครั้งเดียว)**
```powershell
npm.cmd run create:equipment-templates -- --apply
```
บรรทัดแรกต้องเป็น `--apply  yes` และ
`APPLY mode - three new PDF templates WILL be written (one batch) if every check passes.`
ตามด้วยรายงานชุดเดิม (ไม่มีบรรทัด "Report only") แล้ว**ต้องจบด้วยสามบรรทัด**:
```
Written: pdf_templates/(id ใหม่ของ Equipment Register)
Written: pdf_templates/(id ใหม่ของ Equipment Control Record)
Written: pdf_templates/(id ใหม่ของ Equipment Usage Log)
```
จด id ทั้งสามไว้ แล้วแจ้งผู้วางแผนเพื่อตรวจหน้าจอ PDF Templates ใน Chrome

**ถ้าเห็นคำว่า STOPPED** (เช่น มี template ชื่อนี้อยู่แล้ว หรือคีย์ไม่ได้ตั้ง) สคริปต์จะไม่เขียนอะไรเลย
ให้คัดลอก**ข้อความทั้งหมด**ในหน้าต่าง PowerShell ส่งให้ผู้วางแผน ห้ามรันซ้ำหรือแก้เอง

หมายเหตุ: ไม่ต้อง deploy และไม่ต้อง commit ในขั้นนี้
