# Phase 99C (correction run) — RESULT: STOPPED at Task 4 e)

Date 2026-12-17. Prompts: `docs/PHASE_99C_CORRECTION_CONTROL_RECORD_ROWS.md` and, as corrected,
`docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md`. Model Claude Opus 5.5. `docs/PHASE_99C_RESULT.md` (the first run) is
left as it was.

**Status: STOPPED.** The Task 1 gate now passes, the script and the package.json line are written and Task 4 a) to g)
is written: 31 of 32 tests pass. The one that fails is the planner's own calculation for the Control Record value
box (Task 2 c, "planner's calculation, check it"). I checked it with the real Sarabun: **a two-line Thai value does
not fit between its row lines** — its marks below the line cross the row line under it, and marks stacked above the
first line touch the row line over it. No lineHeight fixes it inside a 7 mm row at 8 pt (section 4). The prompt says
"If a stated fact in this prompt turns out to be wrong, STOP and report it" and "STOP (do not work around)", so I
did not change the geometry, and Task 5 (the six PDFs) was not started. **The owner must not run the script yet.**

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `feature/trace-ui` (active). `git rev-parse --short HEAD`: `53b74df` — as expected.
- `git worktree list`: `C:/Users/seela/Desktop/LIMS-New` 53b74df [feature/trace-ui];
  `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 (detached) — left alone.
- `git status`: 204 lines of uncommitted changes from earlier phases plus this phase's new files (expected).
- node.exe: dev server `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 16400) — the main
  project, **not** LIMS-New-Backup. The other node processes are the PDF viewer MCP server (npx cache), unrelated.
- No other Claude session was running (ListAgents).

## 2. Baseline

The correction prompt's list command (files changed since `docs/completed/PHASE_99B_RESULT.md`, 16/12/2026
17:37:46) showed exactly one file, as the correction prompt expected:

    src/services/__tests__/phase99cEquipmentTemplates.test.ts

So the suite was not run first. Baseline carried: **369 files / 6,808 tests, 0 failed**, tsc exit 0.

## 3. Task 1 of the correction — the gate

In the gate test only: the Control Record figures corrected to section 1 tops 66 73 80 87 94, heading 2 b108,
rows 113 120 127, heading 3 b141, rows 146 153 160, heading 4 b174, history table y179; and two intended entries added,
each matched by its own entry (`eraseRect` — the white rectangle, ruling 2; `x40` — the company text at x40 without a
logo, ruling 3). Run alone: **1 file, 3 tests, 3 passed** (Register, Control Record, Usage Log; each with and without
a logo).

## 4. THE STOP: the field value box cannot hold two Thai lines (Task 2 c, Task 4 e)

Task 2 c): "Each value box must show TWO wrapped lines, Latin or Thai, above its row line, with a one-line value on
today's baseline (planner's calculation, check it: verticalAlign 'middle', height 19.84 pt, y = row top - 1.16 pt,
lineHeight 9.5)."

What I checked (implemented exactly as given; Task 4 e prints through `generatePdfBlob` with the real jsPDF and the
real Sarabun, and takes each drawn text's ink box from Sarabun's own glyph boxes):

- **One line**: baseline at row top + 12.76 pt = top + 4.5 mm. ✓ Today's baseline.
- **Two Latin lines** ("Hottinger Bruel and Kjaer GmbH, Darmstadt, Germany", Manufacturer): both print whole, inside
  the row, touching nothing. ✓
- **Two Thai lines** — both print whole, but the ink runs into the grey row lines:

| Value (row) | Line | Ink, pt | Row line, pt (0.57 wide) | Overlap |
|---|---|---|---|---|
| Location "ห้องปฏิบัติการสอบเทียบแรง อาคารวิศวกรรม ศูนย์ญี่ปุ่น" (s2 row 1, top 113 mm) | 2nd: "ศูนย์ญี่ปุ่น" | bottom 340.48 | line under, y 340.16 → top edge 339.88 | **0.60 pt** |
| Model "ที่นี่ญี่ปุ่นที่ศูนย์ทดสอบเครื่องมือ อาคารสองชั้นที่สี่" (s1 row 2, top 73 mm) | 1st | top 207.16 | line over, y 206.93 → lower edge 207.22 | **0.06 pt** |

Why no setting of this box fixes it (Sarabun, 8 pt; unitsPerEm 1000; deepest mark below the line ญ/ฐ/ุ −332, tallest
above ใ/ไ/stacked ี่ up to 982 → 2.66 pt below and 7.86 pt above a baseline):

- Between two row lines there are 19.84 − 0.57 = **19.27 pt** of clear space.
- Two Thai lines need 7.86 + lineHeight + 2.66 pt. That fits only with lineHeight ≤ **8.75**. The planner's 9.5 needs
  20.02 pt (0.75 too much).
- Keeping today's one-line baseline (top + 12.76) with 'middle' makes it tighter: the second line clears the row line
  below only with lineHeight ≤ **8.27**.
- But the two lines' own ink stops overlapping only with lineHeight ≥ 2.66 + 7.86 = **10.52** (the renderer's own safe
  Thai line height is 1.45 × 8 = 11.6).

So with 8 pt values in 7 mm rows, two Thai lines either cross the row lines or run into each other. Not a renderer
error: the planner's figures hold for Latin, not for Thai.

The test is left red on purpose: `4e … control record: a two-line Latin and a two-line Thai value print whole, above
their row line` (it lists the two overlaps above).

### Choices for the planner (none applied)

- **A (my recommendation). Keep the box as it is.** Accept that a below mark of a two-line Thai value may cover the
  light-grey (#dcdcdc) row line by up to 0.6 pt, and that a stacked mark may touch the line above. Only values that
  need two lines are affected. Today's form does not wrap at all: a long value runs on, past its column and into the
  label on the right. Task 4 e) would be ruled: "no drawn text runs into another element's text or a line, except a
  two-line field value and the grey row lines".
- **B. lineHeight 8.2 in the same box.** No row line is touched, and the one-line baseline stays. But in two-line Thai,
  the first line's below marks and the second line's above marks overlap by up to about 2.3 pt.
- **C. 7 pt values** (today 8 pt), with the box worked out again. Thai fits only if the one-line baseline moves off
  today's (from top + 4.5 mm). It is a visible change to the form.
- **D. One line only, cut with "…"** (no height for the text box: the renderer's ellipsis). Nothing touches, but a
  long value loses its end.

## 5. Also found — prompt facts and side effects to know about (no STOP on their own)

1. **A value of three lines or more is cut without warning.** In the first run the Latin
   "… Germany, sold by Measurement Asia" printed two lines and "Measurement Asia" was not drawn, with no "…" (the
   prompt's own verified fact: lines past floor(height / lineHeight) are not drawn). Today the whole value prints on
   one line, running past the column. Any choice in section 4 keeps this unless the planner rules otherwise.
2. **Revision order is plain string order**, as today (`documentIndexService.list` orderBy revisionNumber desc): "10"
   sorts below "9". Today's form would pick the same entry. The run prints the revision it picked, so the owner can
   check it.
3. **The logo is "contain"** (Task 2 a). Today the logo is stretched to exactly 20 × 10 mm (`addImage(…, lx, …, 20,
   10)`, :140). A logo that is not 2:1 prints smaller than today, undistorted. It is not on the intended list, but it is
   what Task 2 asks for; 4a used a 2:1 logo, so it does not show.
4. **The table's empty-state text** ("No calibration events recorded.", "No usage logs.", "No equipment.") is drawn by
   the renderer in Helvetica grey, not Sarabun. It is English, so it prints correctly.
5. **Line 1 of the prompt's Task 7** names `docs/PHASE_99C_RESULT.md`. The correction prompt names this file instead;
   I followed the correction prompt.

## 6. What is built (kept as it is for the next run)

### Script `scripts/createEquipmentPdfTemplates.ts` (new)

`buildEquipmentPdfTemplates(formInfo)` returns three one-page templates, every text and table in Sarabun, ids
er- / ecr- / eul-. The Control Record rows use the corrected tops (66 … 160), the history table runs from y179 to y233,
and the notes are dynamic with `repeatOnOverflowPages: false`. Its own `EquipmentScriptDb` has `batch()` (the imported
`ScriptDb` has none). The run reads `document_index` per code (`isDeleted === true` left out; highest revisionNumber as
a string), stops on any existing name (it lists id and scope), reports, and writes only with `--apply` in ONE batch.
Any argument other than `--apply` stops it. It checks the credentials before connecting and has the `invokedDirectly`
guard. **It was not run against Firestore** (C4).

Element count per template (the report line `elements:`):

| Template | Elements |
|---|---|
| Equipment Register | 23 |
| Equipment Control Record | 98 |
| Equipment Usage Log | 47 |

### Test `src/services/__tests__/phase99cEquipmentTemplates.test.ts` — 32 tests

The jsPDF mock now gives the REAL jsPDF when a Task 4 test asks for it, wrapped to record every text (with its ink box
from Sarabun's glyph boxes), line, rectangle and image in pt, with the element that drew it. The gate keeps the
recording mock. The fonts are fetched from `public/fonts`, and `Image` is stubbed so that a 2:1 logo fills its box.

| Test | Result |
|---|---|
| Task 1 gate (3) | 3 passed |
| 4a frame and body vs today, ±0.5 pt, the intended list written out (each entry with its Task 2 figures and the properties it must keep) — er, ecr, eul, er without a logo | 4 passed |
| 4b table cells vs the old autoTable head and body — er, ecr, eul | 3 passed |
| 4c equipment B: "—", every line drawn, no labEquipment missing-data | 3 passed |
| 4d long data: 60 register rows, 60 logs, 30 events, a 10-line note — each once, the rest on every page, page numbers, nothing below the footer line but the footer texts | 4 passed |
| 4e real Sarabun: fixed texts whole on one line, nothing runs into anything (er, ecr, eul) | 3 passed |
| 4e two-line Latin and Thai values | **1 failed — the STOP (section 4)** |
| 4f the run with a fake db: args, report-only, one batch of three, second run stops, one name stops all, deleted / highest revision / missing code, effective date forms, createTemplate key for key with admin Timestamps | 7 passed |
| 4g every data key in buildContext's result — er, ecr, eul | 3 passed |
| ids, Sarabun, one page each, CONTROL_RECORD_SECTIONS | 1 passed |

## 7. Files touched

| File | Why |
|---|---|
| `src/services/__tests__/phase99cEquipmentTemplates.test.ts` (new, from the first run) | Gate corrected (correction Task 1) and Task 4 a)–g) added. **One test is red on purpose** (section 4). While it is red, `npm test`, and so the hosting predeploy, fails. |
| `scripts/createEquipmentPdfTemplates.ts` (new) | Task 2 and Task 3. |
| `package.json` | One script line, `"create:equipment-templates": "tsx scripts/createEquipmentPdfTemplates.ts"`, after `create:extensometer-data-record`. A comma had to be added to the end of that previous line. |
| `docs/PHASE_99C_CORRECTION_RESULT.md` (new) | This report. |

Not touched: the renderer, the Builder, the Equipment pages, `equipmentExportService.ts`, `firestore.rules`, any
existing test, `docs/PHASE_99C_RESULT.md`. Firestore was not accessed. No template was created any other way. Nothing
was committed.

Read beyond the prompt's list, because a step needed it: `pdfTemplateRenderer.ts` (text layout, pagination),
`renderLabEquipmentTable.ts`, `PdfElement.ts`, `equipmentTemplatePrintService.ts`, `pdfFontManager.ts`,
`documentIndexService.ts`, `types.ts`, `pdfDataResolver.ts` :175-200, the 88E test (the real-Sarabun and createTemplate
patterns), `vite.config.ts`, `tsconfig.json`, `src/types/*.d.ts`.

## 8. Checks

| Check | Result |
|---|---|
| `npx vitest run src/services/__tests__/phase99cEquipmentTemplates.test.ts` | 1 file, 32 tests: 31 passed, **1 failed** (the STOP) |
| `npx tsc --noEmit` | **exit 0** |
| Scratch-tsconfig type check of the script and the new test (outside the repo, `…\scratchpad\tsconfig.99c.json`) | **exit 0** |
| `npx vitest run` (whole suite) | 370 files / 6,840 tests: 369 files and 6,839 tests passed, **1 failed** — only the STOP test (section 4); exit 1. Baseline 369 / 6,808 + 1 new file / 32 new tests. No existing test failed. |
| `npm run build` | not run (stopped before Task 6) |
| Task 5 (six PDFs side by side) | not started (stopped) |

Scratch-tsconfig note: it extends the project's tsconfig and adds `src/**/*.d.ts`, apart from
`src/types/vitest.d.ts`. That old shim declares `module 'vitest'` with only describe / it / expect, so with it
included, `vi` "does not exist" in any test file (the existing `fakeFirestore.ts` fails the same way). Without it:
exit 0.

## 9. What the planner must rule

1. The two-line value box (section 4): A, B, C, D or something else. Then 4 e) is worded to match.
2. Optional: a value of three lines or more is cut silently (5.1). Keep it, or ask for an ellipsis.
3. Optional: logo "contain" vs today's stretch (5.3).

## 10. ถึงเจ้าของ (OWNER STEPS)

งานนี้หยุดที่ Task 4 e) เพราะตัวเลขของผู้วางแผนสำหรับช่องค่าในแบบฟอร์ม Equipment Control Record
ใส่ข้อความภาษาไทยสองบรรทัดไม่พอดี (สระล่าง/วรรณยุกต์แตะเส้นแบ่งแถวสีเทา)

- **ยังไม่ต้องรันสคริปต์** `create:equipment-templates` และไม่ต้องทำอะไรกับ Firestore
- กรุณาส่งข้อความทั้งหมดของรายงานนี้ (ไฟล์ `docs/PHASE_99C_CORRECTION_RESULT.md`) ให้ผู้วางแผน
- ระหว่างรอ มีการทดสอบหนึ่งรายการในไฟล์ `phase99cEquipmentTemplates.test.ts` ที่ไม่ผ่าน (ตั้งใจ)
  จึงยังไม่ควร deploy hosting
