# Phase 88F — Extensometer data record PDF: RESULT

Date: 2026-12-06. Folder: `C:\Users\seela\Desktop\LIMS-New` (local only). Nothing committed, nothing deployed, no
script run against Firestore, the Excel not opened.

## 0. In short

- Built: the layered fixture (40 report blocks), the gate test (16/16), the PDF script
  `scripts/createExtensometerDataRecordPdfTemplate.ts` (13 pages, 941 elements), the PDF test (43/43), one
  package.json line.
- Three owner rulings during the phase (all in chat, 2026-12-06):
  - **B**: an untouched optional checkbox is absent even after commit, so IND / GLMETH became two more text
    blocks: 33 new blocks, 40 in all (the prompt said 31 / 38).
  - **UNC split into two tables**: the 25-column table cannot print at 7 pt in 802 pt (see section 7).
  - **Two UNC pages per range**: two budget tables do not fit one page under the 67H frame, so each range has 5
    pages. Range 1 alone = 5 pages, all three = 13, Ranges 1 + 3 = 9 (the prompt said 4 / 10 / 7).
- Final suite: **335 / 335 files, 6159 / 6159 tests passed**, exit 0. tsc: exit 0. Build: exit 0.

## 1. Pre-work (start of the session)

```
git branch            * feature/trace-ui  (also claude/phase-75-email-code-login-5aad3b, master, ...)
git rev-parse HEAD    f78d7d6
git worktree list     C:/Users/seela/Desktop/LIMS-New                                   f78d7d6 [feature/trace-ui]
                      C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
netstat :5173         TCP [::1]:5173 LISTENING 19900
PID 19900             "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
PID 11196             npm-cli.js run dev
folder probe          C:\Users\seela\Desktop\LIMS-New : True   (LIMS-New-Backup : False, phase-75 worktree : False)
http://localhost:5173 HTTP 200
```

The dev server serves the main folder, the one edited. The leftover phase-75 worktree was only listed, not touched.

## 2. Baseline (before any edit)

- `npx vitest run --reporter=dot`: **Test Files 333 passed (333); Tests 6100 passed (6100); Errors 2 errors**;
  exit 1; 893.83 s. The 2 errors are vitest's own `[vitest-worker]: Timeout calling "onTaskUpdate"` (no test
  failed).
- `npx tsc --noEmit`: exit 0.
- The change list: 191 lines of `git status --porcelain` (the work of phases 71-88E, all uncommitted). It is
  unchanged by this phase; section 10 lists the only difference.

## 3. Task 1b — the gate, failing first, then passing

First run (the test written before the fixture):

```
FAIL  src/services/__tests__/phase88fExtensometerDataRecordBlocks.test.ts
Error: Cannot find module './fixtures/extensometerIso9513DataRecordTemplate'
Test Files  1 failed (1)
     Tests  no tests
```

With the fixture: **Test Files 1 passed (1), Tests 15 passed (15)**. After ruling B, with the IND / GLMETH case:
**Tests 16 passed (16)**.

Every pinned string of spec section 6 Range 1 prints exactly, through `evaluateMockup`:

| Block | Text |
|---|---|
| DIRN / GLT / TYPE | `Range 1: Increasing` / `Fixed (Le = 25 mm)` / `Contact` |
| CLS | `Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012` |
| COND / REM | `As-found; Normal` / empty |
| GLE1 / GLM1 | `25` / `25.20667` |
| GQ1A / GQ1B / GQ1C | `0.832` / `0.828` / `0.820` |
| GQM1 / GQX1 / GCL1 | `0.827` / `0.832` / `1` |
| sets 2 and 3 (Le 0) | all eight blocks of each `-` |
| RUSED | `1` |
| TS1-TE3 | from rounds 1-6 of Range 1 |
| IND / GLMETH | `Digital` / `Direct` |

The other cases:
- Range 3 of 88E's three-range case: `50`, `50.01000`, `0.020` (all three readings, the mean and the worst),
  class `0.2`, temperatures from rounds 13-18.
- SPEC ticked with every set 0: all 24 gauge-length blocks `-`; GLT `Specimen-defined`.
- A negative case: `-0.040` / `-0.020` / `0.040`, mean `24.99833`, qLe mean `-0.007`, class `0.2`.
- Out of class: `2.400`, class `Out of class`. SPEC ticked with set 1 used: class `Exempt`.
- Ruling B: ticked boxes print `Analog` / `Indirect`; unticked or never touched boxes print `Digital` / `Direct`.

## 4. Task 1c — the data keys, committed and Draft (real renderer, the app's own services)

The records were made with the app's own `createDraftRecord`, `buildDraftPreview` and `commitRecord` on the fake
Firestore:

| Record | Result |
|---|---|
| Built as 88E builds it, ANALOG / INDIR unticked | all six keys print |
| ANALOG / INDIR ticked | `Analog` / `Indirect` |
| Draft preview, boxes touched then cleared | all six print; number inputs are still **text** (`'0.001'`) |
| `commitRecord`, boxes touched then cleared | all six print; number inputs are stored as **numbers** |
| ANALOG / INDIR **never touched**, Draft preview | absent, so reported as missing data, nothing drawn |
| ANALOG / INDIR **never touched**, committed | **still absent**, so still missing data |

The last row is why ruling B exists. The record page writes a checkbox only when it changes, and commit only
converts number inputs (88A). So `record.recordInputs.ANALOG` with booleanText would print nothing for a box
nobody touched. IND / GLMETH read `REC_ANALOG` / `REC_INDIR`, which treat an absent box as 0, the same way TYPE
reads `REC_NC`.

The Draft and committed records print the same text, because the record tables format numbers and text alike.

## 5. The recorderTemplateId render check

- `src/services/pdf-renderers/renderRecordTable.ts:1118`: the renderer reads
  `const template = jobData?.recordTemplate`, the record's pinned snapshot.
- `src/modules/pdf-template-builder/types.ts:437-445`: `recorderTemplateId` is "Authoring-time only ... NOT used by
  the renderer".

The script still writes the found draft's id into each record table's `recorderTemplateId`, as 67H does, so the
builder's panel opens on the right template. The printed columns always come from the record's pinned template.

## 6. The pages

| Page | Prints when | Elements | Of which |
|---|---|---|---|
| 1 | always | 74 | 71 text, 2 image, 1 standards table |
| 2-4 Raw Data (R1, R2, R3) | that range performed | 84 each | 72 text, 9 line, 2 image, 1 record table |
| 5-7 Relative Error | that range performed | 135 each | 105 text, 27 line, 2 image, 1 record table |
| 8-13 Uncertainty Budget, part 1 / 2 per range | that range performed | 35 each | 32 text, 2 image, 1 record table |
| **Total** | | **941** | |

What each page holds:
- Page 1:
  - preliminary inspection INS1-INS8, each `Normal` / `Abnormal` plus the recorder template's label, read when
    the script runs;
  - Condition (COND);
  - System Information (TYPE, IND, GLMETH);
  - Resolution, from the record inputs LMAX / LMIN / LD / AB / AA / AI;
  - the standards table.
- Raw Data:
  - Direction, Gauge-length type, Le used, r override, r used;
  - the gauge-length readings grid (sets 1-3);
  - the run start temperatures over each `UUC-Run-n li` column, and the end temperatures directly under the table;
  - Note/Remark.
- Relative Error:
  - the gauge-length error grid (24 blocks), with Classification (CLS) under it;
  - the ISO 9513 Table 2 class table beside the grid, at the top of the page;
  - the record table.
- Uncertainty Budget:
  - part 1 (14 columns): NOM, X, STD, Q1-Q3, QAVG, UB, UCAL, UA, UBS, UD, URS, USTDC;
  - part 2 (12 columns): NOM, ARES, UR, UAL, UL, UQ, NU, K, UP, UUM, REPU, CPT.
  - Nominal repeats, so each page reads alone. All 25 UNC columns are printed, in the prompt's formats.

Inspection labels: **only INS6 takes two lines** (`TWO_LINE_INSPECTION_IDS = ['INS6']`, measured with the real
Sarabun at 8 pt in 696 pt). INS1-5 and INS7-8 take one line. The test proves every label prints whole.

## 7. Measured table widths and the smallest font

How the widths were measured:
- the app's own `formatRecordValueForPdf`;
- the real Sarabun at 7 pt;
- the rows: Range 1 with 20 points (the spec's 8 plus 12), Range 2 and Range 3.

"Room" = the column's inner width (its share of 802 pt, less 2 × 4 pt padding) ÷ its widest text (body cell or
header word).

| Table | Tightest column | Its widest text | Room |
|---|---|---|---|
| Raw Data (8 columns) | Standard 18 % | `CAL-DMN-001 - Digital Indicator` 97.8 pt in 136.4 | ×1.39 |
| Relative Error (15) | qb 5.6 % / ares 5.6 % | `105.900` / `0.00050` 24.9 pt in 36.9 | ×1.48 |
| Uncertainty part 1 (14) | Standard 18.7 % | 97.8 pt in 142.0 | ×1.45 |
| Uncertainty part 2 (12) | u_r 8.8 % | `5.774E-04` 31.1 pt in 62.6 | ×2.01 |

For comparison, the prompt's single 25-column UNC table needs 707.4 pt of text plus 200 pt of padding in 802 pt,
so the best uniform font would be 5.96 pt. That is below the 7 pt STOP, and is why ruling "split" was needed.

**Smallest font: 7 pt** (every record table cell, and the smallest free text). The standards table stays at its
8 pt. No cell wraps or prints "…", nothing is clipped, and every table ends inside its box, above the element under
it. The real-jsPDF case with 20 points on all three ranges proves this (section 8, case 4).

## 8. Task 3 — the PDF test, per case

`src/services/__tests__/phase88fExtensometerDataRecord.test.ts`: **43 passed (43)**. The harness is 67H's: a fake
jsPDF measuring with the real Sarabun, plus real-jsPDF runs. The record is built like 88E's.

| # | Case | Result |
|---|---|---|
| 1 | Range 1 only, spec section 6: 5 pages, every page's exact text; Sarabun only; logo + signature; tables 7 pt; the Task 1b strings on the Raw / Relative Error pages; the cross-check against spec section 6 (q1-q3, q mean, u_b, u_cal, u_std, u_q, ν_eff, k, U, Report U, Point class); INS6 two lines | 5 passed |
| 2 / 3 | All three ranges, 13 pages, each range its own values; Ranges 1 + 3 without 2, 9 pages; a free remark on Range 3 prints on its Raw Data page only | 3 passed |
| 4 | 20 points per range, 13 pages; every table at 7 pt inside its box; real jsPDF for the golden record and for 20 points (every text element whole except the Model box, nothing clipped); standards table never below 8 pt; `September 30, 2026` on one line in every date box | 5 passed |
| 5 | A Draft, not reviewed: ticked boxes give nothing missing, and Reviewed By / Date / signature print nothing; untouched boxes give exactly INS1-INS8 missing; unticked inspection prints `Abnormal`, ticked ANALOG / INDIR print `Analog` / `Indirect` | 3 passed |
| 6 | Specimen-defined gauge length: the grid prints the typed zeros, the error grid `-`, GLT `Specimen-defined` | 1 passed |
| 7a | The template: name, scope, A4 landscape, 13 pages and rules; tables, columns, widths, formats (all 25 UNC columns); run temperatures inside their li columns; no overlaps, inside the page, body ends at y 580; unique ids, listed types, Sarabun; the 67H frame; INS labels read at run time; blocks name their page's range; the static texts; wrong directions throw; `createTemplate` → `getTemplate` round trip; the script's document equals `createTemplate`'s | 13 passed |
| 7b | The run: report only by default; `--apply` writes one document; a second `--apply` stops; the stops (recorder template missing, not one match, wrong directions, blocks / columns missing, INS4 missing); `missingFromRecorderTemplate` (38 blocks, 33 columns); `parseArgs` | 13 passed |

The gate test (section 3) is 16/16, so both new files together are **59 passed (59)**.

Type check: `tsc` covers neither `scripts/` nor tests, so a scratch tsconfig outside the repo (extending the
project's) checked them:
- the new script, together with two sibling scripts: exit 0;
- the two new tests and the fixture: clean, apart from `linebreak` having no types. That comes from the scratch
  config not loading `src/types/linebreak.d.ts`; the app's own `tsc` is unaffected.
- The check found two type errors in my tests, both fixed: a readonly tuple, and `text` possibly undefined.

## 9. Final suite, tsc, build

- `npx vitest run --reporter=dot`: **Test Files 335 passed (335); Tests 6159 passed (6159)**; exit 0; 387.77 s.
  That is the baseline's 333 / 6100 plus the 2 new files and their 59 tests. No test failed, so no file needed a
  run alone. The baseline's 2 vitest-worker timeouts did not recur.
- The "Could not load the pop-up list ... No "getDocs" export" log lines are existing test noise: 184 in the
  baseline, 184 now.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0, built in 34.71 s. The only warning is the usual one about chunks over 500 kB.
- `dist/` is git-ignored; the build added nothing to `git status`.

## 10. git status, before and after

`git status --porcelain` at the start (191 lines) and at the end, compared line by line:

```
only before:   (none)
only after:    ?? scripts/createExtensometerDataRecordPdfTemplate.ts                          new script (Task 2)
               ?? src/services/__tests__/fixtures/extensometerIso9513DataRecordTemplate.ts   new fixture (Task 1a)
               ?? src/services/__tests__/phase88fExtensometerDataRecord.test.ts               new PDF test (Task 3)
               ?? src/services/__tests__/phase88fExtensometerDataRecordBlocks.test.ts         new gate test (Task 1b/1c)
```

Plus `docs/PHASE_88F_RESULT.md` (this file). `package.json` was already ` M` before, from 88E's
`create:extensometer-certificate` line. This phase changed it by 2 lines: the comma after that line, and
`"create:extensometer-data-record": "tsx scripts/createExtensometerDataRecordPdfTemplate.ts"`.

Every other line is the earlier phases' uncommitted work, identical before and after. No existing test or fixture
changed. All new files are LF; the code is ASCII only (non-ASCII through `String.fromCharCode`).

## 11. Anchors in the prompt that were off

| Prompt says | Actually (`extensometerIso9513Template.ts`) |
|---|---|
| M_T1..M_T6 formulas `:318-323` | `:319-324` (`:319` is the comment, `:320-324` the generator) |
| FORMULAS `:262-361` | `:262-351` (`:262` doc comment, `:263` the array, `:351` its end) |

## 12. What in the prompt proved wrong

1. **"Absent" is not only a Draft state.** An untouched optional checkbox (ANALOG / INDIR) stays absent after
   `commitRecord` too (section 4). That led to ruling B: 40 blocks, not 38. So done-when 3's "Report Blocks tab
   lists 38 blocks" should read **40**.
2. **The 25-column UNC table cannot print at 7 pt** (section 7, best 5.96 pt). That led to rulings "split" and
   "two UNC pages per range". So the page counts are 5 / 13 / 9, not 4 / 10 / 7.
3. **The import command lacks `--by`.** `scripts/importRecorderTemplate.ts` requires
   `--by <LIMS login email>` (usage line `:75`). The owner steps below add it.
4. **The class table** fits only beside the error grid at the top of the Relative Error page, not under the
   record table: with 20 points the record table's box runs from y 154 to y 554.
5. **The remark** is one line (13 pt) at y 567, because the 20-point table and the end temperatures fill the page
   down to it.

## 13. Findings for the planner (not changed: outside this phase, or a ruling is needed)

- **Model box clipped (inherited from 67H's frame).** The job-info frame's Model box is 30 pt high, room for
  2 lines. 88E's model `3542-050M-025-ST` wraps to 3 lines, so only `3542-050M-` prints. The frame is copied
  unchanged from 67H (`JOB_INFO_COLUMNS`); the test pins what prints today. A longer box, or a smaller font for that
  one field, is a planner's choice.
- **Spec section 6's ν_eff column is cut, not rounded.** Computed ν_eff values: 4216.53 at 50 mm (spec 4216,
  prints `4217`), 6417.73 at 300 mm (spec 6417, prints `6418`), and the known nit 8740.998 at 400 mm (spec 8741).
  k uses the cut ν_eff, so k and U are unaffected. The cross-check allows 1 on ν_eff and says why.

## 14. ขั้นตอนสำหรับเจ้าของ (ภาษาไทย) — ทำทีละขั้น ห้ามข้าม

ทุกคำสั่งพิมพ์ใน PowerShell ที่โฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New` และต้องตั้ง
`GOOGLE_APPLICATION_CREDENTIALS` ไว้แล้วเหมือนทุกครั้ง ใช้ `npm.cmd` เสมอ (ไม่ใช่ `npm`)

### ขั้นที่ 1 — ลบ draft เดิม "Extensometer ISO 9513"

1. เปิดแอป ไปที่ Settings → Recorder Templates
2. หาแถว "Extensometer ISO 9513" ตรวจว่าสถานะเป็น **Draft** และ id คือ `G9mIB4kXStx8iVJftnlT`
3. **ถ้าไม่ใช่ Draft (เช่น Published) หรือ id ไม่ตรง ให้หยุดทันที และแจ้ง planner — ห้ามลบ**
4. ถ้าเป็น Draft และ id ตรง ให้กดลบ แล้วยืนยัน
5. **ห้ามลบหรือสร้าง PDF template ใบรับรอง ("Extensometer ISO 9513 Certificate") ใหม่ — ไม่ต้องแตะเลย**

### ขั้นที่ 2 — นำเข้า recorder template ใหม่ (40 blocks)

ในคำสั่งด้านล่าง ให้เปลี่ยนคำว่า `YOUR_EMAIL` เป็นอีเมลที่ใช้ล็อกอิน LIMS ของคุณ (ถ้าลืมเปลี่ยน
สคริปต์จะหยุดเองและไม่เขียนอะไร)

2.1 รันแบบรายงานอย่างเดียวก่อน (ไม่เขียนอะไร):

```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513DataRecordTemplate.ts --export EXTENSOMETER_DATA_RECORD_TEMPLATE --equipment-type "Extensometer" --by YOUR_EMAIL
```

ผลที่ควรเห็น (นับจาก fixture; id และ uid จะเป็นของจริงในระบบ):

```
Report-only mode (add --apply to write).
This script never publishes and never updates an existing template.

Template:          Extensometer ISO 9513
Equipment type:    Extensometer (id ...)
createdBy:         ... (อีเมลของคุณ)
Status / version:  draft / 0
Sections:          1
Columns:           73
Custom functions:  6
Summary fields:    7
Rounds:            18 (labelled settings: 18)
Record inputs:     26
Directions:        3
Direction inputs:  14
Report only - nothing written. Add --apply to write.
```

หมายเหตุ: รายงานนี้ไม่แสดงจำนวน Report Blocks — fixture นี้มี 40 blocks (7 ของใบรับรองเดิม + 33 ใหม่)
ซึ่ง planner จะตรวจใน Chrome ภายหลัง

ถ้าเห็นข้อความ `A recorder template named 'Extensometer ISO 9513' already exists` แปลว่าขั้นที่ 1
ยังไม่ได้ลบ ให้กลับไปทำขั้นที่ 1 ก่อน ถ้าเห็น `STOPPED` แบบอื่น ให้หยุดและส่งข้อความทั้งหมดให้ planner

2.2 ถ้าผลตรงกับด้านบน ให้รันจริงด้วย `--apply`:

```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513DataRecordTemplate.ts --export EXTENSOMETER_DATA_RECORD_TEMPLATE --equipment-type "Extensometer" --by YOUR_EMAIL --apply
```

ผลที่ควรเห็น: บรรทัดเดียวกับด้านบน แต่บรรทัดแรกเป็น
`APPLY mode - one new draft template WILL be written if every check passes.` และบรรทัดสุดท้ายเป็น
`Written: recorderTemplates/<id ใหม่> (draft). Not published.` — จด id ใหม่นี้ไว้

### ขั้นที่ 3 — สร้าง PDF template บันทึกข้อมูล (13 หน้า)

3.1 รันแบบรายงานอย่างเดียวก่อน:

```powershell
npm.cmd run create:extensometer-data-record -- --recorder-template "Extensometer ISO 9513"
```

ผลที่ควรเห็น (id ในบรรทัดแรกต้องตรงกับ id ใหม่จากขั้นที่ 2.2):

```
Recorder template: Extensometer ISO 9513 (id <id ใหม่จากขั้นที่ 2.2>)
Ranges:            R1, R2, R3
PDF template:      Extensometer ISO 9513 Data Record (scope calibrationDataRecords, A4 landscape)
Pages:             13
Elements:          941
  page 1: 74 elements, always - Raw Data: preliminary inspection, condition, system information, resolution, usage standard reference
  page 2: 84 elements, only when Range 1 (R1) was performed - Raw Data (Range 1)
  page 3: 84 elements, only when Range 2 (R2) was performed - Raw Data (Range 2)
  page 4: 84 elements, only when Range 3 (R3) was performed - Raw Data (Range 3)
  page 5: 135 elements, only when Range 1 (R1) was performed - Relative Error (Range 1), gauge-length error, ISO 9513 Table 2
  page 6: 135 elements, only when Range 2 (R2) was performed - Relative Error (Range 2), gauge-length error, ISO 9513 Table 2
  page 7: 135 elements, only when Range 3 (R3) was performed - Relative Error (Range 3), gauge-length error, ISO 9513 Table 2
  page 8: 35 elements, only when Range 1 (R1) was performed - Uncertainty Budget (Range 1, 1 of 2)
  page 9: 35 elements, only when Range 1 (R1) was performed - Uncertainty Budget (Range 1, 2 of 2)
  page 10: 35 elements, only when Range 2 (R2) was performed - Uncertainty Budget (Range 2, 1 of 2)
  page 11: 35 elements, only when Range 2 (R2) was performed - Uncertainty Budget (Range 2, 2 of 2)
  page 12: 35 elements, only when Range 3 (R3) was performed - Uncertainty Budget (Range 3, 1 of 2)
  page 13: 35 elements, only when Range 3 (R3) was performed - Uncertainty Budget (Range 3, 2 of 2)
Report only - nothing written. Add --apply to write.
```

ถ้าเห็น `STOPPED` ให้หยุดและส่งข้อความทั้งหมดให้ planner (เช่น ถ้าบอกว่าขาด block หรือ column แปลว่า
ขั้นที่ 2 นำเข้าผิดไฟล์หรือผิด export)

3.2 ถ้าผลตรง ให้รันจริง:

```powershell
npm.cmd run create:extensometer-data-record -- --recorder-template "Extensometer ISO 9513" --apply
```

ผลที่ควรเห็น: บรรทัดเดียวกับ 3.1 แต่บรรทัดสุดท้ายเป็น `Written: pdf_templates/<id ใหม่>` แทน
`Report only ...` — รันครั้งเดียวพอ (ถ้ารันซ้ำ สคริปต์จะหยุดเพราะชื่อซ้ำ ไม่เขียนซ้ำ)

### ขั้นที่ 4 — แจ้ง planner

ส่งผลของขั้นที่ 2.2 และ 3.2 (บรรทัด `Written: ...` ทั้งสองบรรทัด) ให้ planner แล้วบอก planner ให้ทำการตรวจใน
Chrome (dev server, อ่านอย่างเดียว) — เจ้าของไม่ต้องตรวจเอง
