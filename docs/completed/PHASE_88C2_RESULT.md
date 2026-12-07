# Phase 88C2 — Result: Extensometer record layout (2026-11-30)

Built. The Extensometer range panel shows its 12 gauge-length boxes as a Set 1–3 table under "Le used" / "r override",
and has no Resolution / Unit boxes. Every other template's panel renders the same markup as before (md5 identical).
One STOP on the way (§3, F1): `templateImpact.ts` had to name the two new keys. The owner ruled that the table is
cosmetic and the hide flag is structural (2026-11-30). Nothing committed. No Firestore write. The import was not
run with `--apply`.

## 0. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui` (others: master, feature/*, recovery*, claude/phase-75-email-code-login-5aad3b).
- `git rev-parse --short HEAD`: **f78d7d6**.
- `git worktree list`: `C:/Users/seela/Desktop/LIMS-New f78d7d6 [feature/trace-ui]` and
  `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)` (left
  alone).
- `git status --short` saved to `$env:TEMP\p88c2_status_before.txt`: **163** lines (as expected: 88C's 162 + the prompt).
- node processes: the dev server is `npm run dev` (PID 10296) → `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (PID 35392). The others are the pdf MCP server (`@modelcontextprotocol/server-pdf`). Nothing runs from
  `LIMS-New-Backup` (the folder exists inside the project; no process command line names it).
- Work done only in `C:\Users\seela\Desktop\LIMS-New`.

## 1. Baseline

`$since` = LastWriteTime of `docs/completed/PHASE_88C_RESULT.md` = 2026-11-29 21:40:52. The list of modified/untracked
files outside `docs` newer than that: **empty** (count 0). HEAD = f78d7d6. So the suite was not run. The baseline is
88C's: **327 files / 5973 tests, 0 failed, tsc exit 0**.

## 2. Anchors from the prompt's Context

| Fact | Now | |
|---|---|---|
| Resolution / Unit boxes `DirectionPanel.tsx:343-372` | :343-375 before the edit (comment :343, Resolution :344-359, Unit :360-375) | moved by 3 lines (the Unit block ends at 375) |
| Reporting-unit block `{usesReportUnit && (...)}` (:297-317 at 63A) | :321-341 before the edit | moved |
| Direction inputs read in `DirectionPanel.tsx` (61A `:34`, `:158-159`) | `directionInputsKey` import :34; `declaredInputs` / `inputsKey` :178-182 | :34 confirmed, :158-159 moved to :178-182 |
| type `directionInputs` `types/index.ts:1141-1151` | :1244-1249 (doc comment + field) | moved |
| commit copies/freezes the Job value `calibrationRecordService.ts:282, 303, 346-347, 587` | :282-283, :303-304, :346-350, :587-588 | confirmed (each is a pair now); not touched |
| Test Data renders `DirectionPanel` | `TestDataRecordPreview.tsx:41` import, `:670` `<DirectionPanel`, `jobResolution`/`jobUnit` :682-683 | confirmed |
| `{ ...original, ...draft }` `RecorderTemplateBuilderPage.tsx:671-674` | :674 | confirmed |
| `documentToTemplate` :102-144 | :123-168 | moved |
| `templateToDocument` :182-235 | :206-263 | moved |
| `updateTemplate` :391-453 | :419-483 | moved |
| publish reads + writes the version :472, :499-504 | read :502, `templateToDocument` :529-534, `transaction.set` :536-542 | moved |
| import `buildTemplateDocument` `scripts/importRecorderTemplate.ts:156-192` | :156-194 | confirmed (end moved by 2) |
| Builder `EditableTemplate` pick :97-103, `handleSave` :924-931 | pick :98-104, `handleSave` :925, its `updateTemplate` :929 | moved by 1 |
| Fixture: 14 direction inputs, LEU 'Le used (mm)', RU 'r override (µm, 0 = use the record-head r)', LE/G<m>A-C | `extensometerIso9513Template.ts:132-141` | confirmed (µ built with `String.fromCharCode`) |
| CRLF in `types/index.ts`, `recorderTemplateValidation.ts`, `DirectionPanel.tsx` | all three CRLF. `recorderTemplateService.ts` is CRLF too (not named in the prompt); the import script, fixture and `templateImpact.ts` are LF | confirmed, plus one more CRLF file |

## 3. What in the prompt proved wrong

1. **F1 (STOP, now resolved): the Touch list missed `src/services/templateVerification/templateImpact.ts`.** Its
   `TOP_RULES` (:353) is typed `{ [K in keyof RecorderTemplate]-?: FieldRule | IgnoredRule }` (Phase 81A). Every
   template key must be named, so adding the two optional fields made `npx tsc --noEmit` exit 2
   (`TS2739 … missing … directionInputTable, hideDirectionUucBoxes`). The prompt's "every template path" list comes
   from 67A, which is older than 81A. I stopped and reported. **Owner ruling (2026-11-30): `directionInputTable` →
   cosmetic, `hideDirectionUucBoxes` → structural.** Two lines were added (§5). Without them, the keys would also have
   met the run-time "unknown field" rule, which is computational (re-verification required).
2. "Each cell holds the SAME box (same id / aria-label …)": the direction-input boxes have **no `id` attribute**, today
   or now. Their identity is the `aria-label` (`<range label> <input label>`) and, read-only, the `data-testid`
   `frozen-input-<dir>-<input>`. Both are unchanged in the table.
3. Not wrong, for the record: Task 1a names Force ISO 7500 only. Part A also pins Force Rev.3
   (`forceIso7500Rev3Template.ts`) and Crosshead Rev.2, because both fixtures exist.

## 4. Which save paths dropped the keys (evidence) and what changed

All five field-by-field paths named by 67A §2.2 still list the keys by name. So before this phase, each would drop
an unknown key:

| Path | Evidence (before the edit) | Change (only when present; Force/Crosshead get no key) |
|---|---|---|
| Read `documentToTemplate` (also published versions via `documentToVersion` :265-274) | builds the object key by key; `recordStandards` uses the 67A spread at :160 | `recorderTemplateService.ts:161-163`: `directionInputTable` when truthy, `hideDirectionUucBoxes` when a boolean |
| Create `templateToDocument` (also what publish freezes) | key by key, :210-250 | :249-252: each key only when `!== undefined` |
| Save `updateTemplate` | one `if` per known key, :451-472 | :479-481: one `if` each |
| Publish | `documentToTemplate` :502 → `templateToDocument` :529 | nothing else (covered by the two rows above) |
| Import `buildTemplateDocument` | key by key, :162-186 | `scripts/importRecorderTemplate.ts:182-184`: each only when `!== undefined` |
| Archive / restore | partial `update` of status/version only | none needed (test f confirms archive → restore → second publish keeps them) |
| Builder save | sends the `EditableTemplate` pick (:98-104), which has neither key | none: `updateTemplate` writes only the keys given, so the stored values stay (test f) |

## 5. What was built

- `src/types/index.ts:1250-1259` (on `RecorderTemplate`, after `directionInputs`): `directionInputTable?: { columns;
  rows: { label; inputIds }[] }` and `hideDirectionUucBoxes?: boolean`, with the comments as specified.
- `src/services/recorderTemplateValidation.ts`: `validateDirectionInputTable` (:160-207), called from
  `validateStructure` (:156) after `validateRecordStandards`. It runs only when the table is present. Messages:
  `Direction input table has no columns.` / `… has no rows.` / `… column N has no heading.` / `… row N has no label.` /
  `… row 'X' has n input(s) but the table has m column(s).` / `… row 'X': 'ID' is not a direction input.` /
  `Direction input table: 'ID' is placed more than once.`
- `recorderTemplateService.ts`, `scripts/importRecorderTemplate.ts`: §4.
- `src/modules/recorder/components/DirectionPanel.tsx`:
  - :316-358 `hideUucBoxes`, `inputTable`, `looseInputs` and `renderDirectionInputBox(input, inTable)`. The helper is
    the old per-input markup moved verbatim. With `inTable` it drops the visible `<label>` and adds `title=<label>` to
    the box (input or frozen span). The `aria-label`, `inputMode`, `aria-invalid`, red border, "not a number" mark,
    save-on-blur, `DIR_IN_<id>` tag and frozen `data-testid` are unchanged.
  - :366 the reporting-unit / Resolution / Unit row is rendered when `usesReportUnit || !hideUucBoxes`. For every
    template without the flag that is always true. :393 the Resolution and Unit blocks are wrapped in
    `{!hideUucBoxes && (<>…</>)}`.
  - :432 the old inputs row now lists `looseInputs`, which is every input when there is no table.
  - :440-475 the table. It sits in `<div class="overflow-x-auto">` (sideways scroll on a phone). The header is an
    empty corner `<th>` + `columns`. Each row is a `<th scope="row">` label + one `<td>` per id, holding the same box.
  - No new component file.
- `src/services/__tests__/fixtures/extensometerIso9513Template.ts:404-415`: `hideDirectionUucBoxes: true` and the
  table exactly as in the prompt. Nothing else changed (no formula, label, column or input).
- `src/services/templateVerification/templateImpact.ts:371-375` (owner ruling): `directionInputTable:
  leaf(COSMETIC, 'direction input table')`, `hideDirectionUucBoxes: leaf(STRUCTURAL, 'hide direction resolution / unit
  boxes')`, placed after `directionInputs` in table order.

## 6. Tests

### Part A (Task 1 gate) — `src/pages/__tests__/phase88c2ExtensometerLayout.test.tsx`

Written and run **before any edit**: **12 passed (12)**, 1 file. That is 6 fixtures × draft / read-only: Force ISO 7500,
Force Rev.3, Crosshead Displacement, Crosshead Displacement Rev.2, Crosshead Speed, and Extensometer. The Extensometer
entry is the fixture with the two new keys deleted (`withoutLayoutFields`), which was a no-op before the edit. Each
test asserts:
- the Resolution and Unit labels and boxes (draft: inputs with placeholder `Job: 0.01` / `Job: mm`; read-only: frozen
  text `0.001` / `mm`);
- every direction input with its current label (draft: the box by aria-label; read-only: the frozen value);
- no `<table>` in the panel.

After the edits: **12 passed**, unchanged.

### Markup md5 (scratch, outside the repo)

`renderToStaticMarkup` of each panel. The draft has a non-number in the first input, so the mark shows. The read-only
panel has a value in every input. Script and config:
`C:/Users/seela/AppData/Local/Temp/claude/d957671e014b068b/03cc8d31-6e8e-4e8f-bfb2-b0f8f390444e/scratchpad/p88c2/markup.scratch.tsx`
and `vitest.scratch.config.ts` there. Markup files are in `before/` and `after/`.

| panel | before (length, md5) | after |
|---|---|---|
| force.draft | 3588 ece7b5e620a1c26998f7bfce2bcef2d6 | identical |
| force.readOnly | 2147 b3e451fd6cbf767f2da733f03146e2a0 | identical |
| forceRev3.draft | 4030 da6d30609a43110ca1177b9cfd4f5796 | identical |
| forceRev3.readOnly | 2497 e1e2f90b8db494033b94fa5a92040895 | identical |
| crosshead.draft | 1563 edbdee95f9b1cc6a016c86ddd4e31ad8 | identical |
| crosshead.readOnly | 1042 d308599591e435203eaea93e5f689c39 | identical |
| crossheadRev2.draft | 2010 36badc7e619a622b4f64b10110373f70 | identical |
| crossheadRev2.readOnly | 1395 85c63e514caadac55b8c548d15dbdc60 | identical |
| speed.draft | 1563 edbdee95f9b1cc6a016c86ddd4e31ad8 | identical |
| speed.readOnly | 1042 d308599591e435203eaea93e5f689c39 | identical |
| extensometerStripped.draft | 7857 84635de794a7da10da00967bc60ed1ce | identical |
| extensometerStripped.readOnly | 5424 13ce9849bc31976a4cc1aeacc9234c8b | identical |
| extensometer.draft | 7857 84635de794a7da10da00967bc60ed1ce | **8257 c51c8c6c70c9fb6430ffe7a7c09e6a46** (expected) |
| extensometer.readOnly | 5424 13ce9849bc31976a4cc1aeacc9234c8b | **5995 2c38e42adeb287d3c7e832b7178448e3** (expected) |

Crosshead Displacement and Crosshead Speed give the same markup. Both have no direction inputs and the same first
direction label, so the panel HTML is the same.

### Part B — same file, 8 tests, all pass

- The fixture carries the two fields exactly as ruled.
- **Draft:** no Resolution / Unit label or box, and no `Job:` placeholder or text.
- LEU and RU, with labels, are alone in the wrapping inputs row, which comes before the table. The table wrapper has
  `overflow-x-auto`.
- Table: header `['', Nominal Le…, Reading 1…, Reading 2…, Reading 3…]`; rows Set 1–3; 12 boxes whose aria-labels
  are the existing `Range 1 <label>` in table order. Each box has `title` = its label and `inputmode="decimal"`, and
  the table has no `<label>`. The panel has 14 boxes in all.
- Typing `25.207` in G2B and blurring gives `onPatch('R1', { inputs: { LEU: '25', G2B: '25.207' } }, false)`, then
  `('R1', {}, true)`. The call list equals the one from the same panel without the 88C2 fields.
- `abc` in G1A gives `aria-invalid="true"`, a red border, and "not a number" in that cell (one on the panel).
- **Read-only:** the same table with the 12 frozen values (each with `title`). LEU / RU are frozen above it. No
  `frozen-resolution` / `frozen-unit`, no Resolution / Unit label, no `<input>`.
- **Test Data:** `TestDataRecordPreview` with the fixture, "Range 1 calibrated" ticked. The R1 panel has the table
  with 12 boxes, no `Job:` placeholder or text, and no Resolution / Unit box. No R2 panel.

### Service tests — `src/services/__tests__/phase88c2TemplateFields.test.ts`, 17 tests, all pass

- **e (9):** `verifyTemplate(EXTENSOMETER_TEMPLATE)` is `[]`. Force / Crosshead give no table message. Each rule gives
  exactly its message: unknown id, id twice, row of wrong length, blank heading, blank row label, no rows, and no
  columns (with that row's length message too).
- **f (4):** the Extensometer keeps both fields through create (stored), read, a Builder-style save (only the 17
  `EditableTemplate` keys + `updatedBy`), publish (version snapshot and `getVersion`), and archive → restore → second
  publish. `updateTemplate` writes both when given, and `false` is kept as `false`. `buildTemplateDocument` writes both,
  with no `undefined` / `null`.
- **f (2):** Force and Crosshead get no new key in the created document, the read template, the version snapshot,
  `getVersion` or the import document. No `undefined` / `null` anywhere, and a Builder-style save leaves the document's
  key set unchanged.
  - "Byte-identical" was checked this way: the code for an absent field spreads `{}` and adds nothing. A literal
    before/after byte comparison of a stored document was not possible inside one run.
- **Ruling (2):** `diffTemplates` classes adding the table as `cosmetic` "direction input table", and adding the flag
  as `structural` "hide direction resolution / unit boxes".

### g. 88C numbers

`phase88cExtensometerTemplate.test.ts`: **31 passed (31)** after the fixture change, unchanged. The existing tests
`phase81aTemplateImpact.test.ts` + `phase81bRevalidationColumn.test.tsx` pass **150 / 150** after the `templateImpact.ts`
edit. No existing test was modified.

## 7. Final checks

- `npx vitest run --reporter=dot` (whole suite): **Test Files 329 passed (329), Tests 6010 passed (6010)**, 0 failed, exit 0
  (88C's 327 / 5973 + 2 new files / 37 new tests: 20 in the layout test, 17 in the service test).
- `npx tsc --noEmit`: **exit 0** (it was exit 2 before the ruling's two lines, §3 F1).
- Scratch tsc:
  `C:/Users/seela/AppData/Local/Temp/claude/d957671e014b068b/03cc8d31-6e8e-4e8f-bfb2-b0f8f390444e/scratchpad/p88c2/tsconfig.phase88c2.json`
  extends the project tsconfig. Its `"files"` are the two new test files, the fixture and `src/types/linebreak.d.ts`,
  with `"include": []` and `"exclude": []`. Result: **exit 0**. `--listFilesOnly` shows that both new tests, the
  fixture, `DirectionPanel.tsx`, `templateImpact.ts` and `scripts/importRecorderTemplate.ts` were checked.
- `npm run build` (`vite build`): **exit 0**, `✓ built in 1m 13s`. Only the usual "chunks larger than 500 kB" warning.

## 8. Files touched

| File | Lines before → after | md5 before → after | Line endings |
|---|---|---|---|
| `src/types/index.ts` | 1880 → 1890 | 9817113fcd4294a371b52517491e70b2 → a015c1dfcd4ea893697b9aa3f3419739 | CRLF kept (1890/1890) |
| `src/services/recorderTemplateValidation.ts` | 851 → 901 | 95dc372e01e52010ed99e7e4d4a3ff59 → 2415ad40d73289dc90b87724f069edc7 | CRLF kept (901/901) |
| `src/services/recorderTemplateService.ts` | 942 → 952 | 539ba6f75a465824247fefc1986f0d62 → dc00fd54c8e70a13ed78ea96a58da9f6 | CRLF kept (952/952) |
| `scripts/importRecorderTemplate.ts` | 356 → 359 | 47914c42e424734d5194000d16ae772f → e2d7d2b5d096576f33070804b8ad8208 | LF kept |
| `src/modules/recorder/components/DirectionPanel.tsx` | 581 → 641 | 51de48e78de4df70901cdd2390b1d357 → fdb3309da2c96ff484b44c74c97fd430 | CRLF kept (641/641) |
| `src/services/__tests__/fixtures/extensometerIso9513Template.ts` | 412 → 424 | e8055a60e33fecd73d7e050f0988d4fb → f42f75cc09ce0e98927e755aea4c226d | LF kept |
| `src/services/templateVerification/templateImpact.ts` (owner ruling, §3 F1) | 675 → 680 | ef6bbe57bf0570e7cd08d9a44b204a0e → ee5e80145a6c528915815d31021325b5 | LF kept |
| `src/pages/__tests__/phase88c2ExtensometerLayout.test.tsx` (new) | — → 315 | — → e1e18e2be1eb642db66c715279b92119 | LF |
| `src/services/__tests__/phase88c2TemplateFields.test.ts` (new) | — → 247 | — → aaba8f8f0e2f7fcf81f94f0de5bc81eb | LF |
| `docs/PHASE_88C2_RESULT.md` (new) | this file | | |

Not touched: `TestDataRecordPreview.tsx`, `RecordEntryPage.tsx`, `RecorderTemplateBuilderPage.tsx`,
`calibrationRecordService.ts`, RecordingGrid, `useLiveRecalculation`, formulas, PDF templates, Firestore rules,
Firestore data, and `docs/PHASE_88C_STATUS.md` (the planner's file).

## 9. git status — before 163, after the code 166, after this RESULT 167

`Compare-Object` of `$env:TEMP\p88c2_status_before.txt` with the list taken after the code, before this file:
```
 M scripts/importRecorderTemplate.ts                           =>   was clean in git status before; my 3 lines (§4)
?? src/pages/__tests__/phase88c2ExtensometerLayout.test.tsx    =>   new test (Part A + B)
?? src/services/__tests__/phase88c2TemplateFields.test.ts      =>   new service test
```
No line was removed or changed. The other touched files already had a status line: `src/types/index.ts`,
`recorderTemplateValidation.ts`, `recorderTemplateService.ts` and `DirectionPanel.tsx` were ` M`; the fixture and
`templateImpact.ts` were `??`. This RESULT adds `?? docs/PHASE_88C2_RESULT.md` (→ 167). Scratch files (scripts,
config, tsconfig, markup, md5 lists, and a `node_modules` junction to the project's) are only in the session
scratchpad, outside the repo.

## 10. ขั้นตอนสำหรับเจ้าของ (ห้าม Publish เทมเพลต Extensometer จนกว่าจะเสร็จ 88D)

โค้ดชุดนี้อยู่ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New` ซึ่งเป็นโฟลเดอร์ที่ dev server (`npm run dev`) รันอยู่
ถ้าหน้าเว็บยังเป็นแบบเดิม ให้กด F5 หนึ่งครั้ง

**1. ลบฉบับร่างเดิม "Extensometer ISO 9513"**
Settings → Recorder Templates → หาแถว **Extensometer ISO 9513** ที่สถานะเป็น **draft** → กดปุ่ม **Delete** ของแถวนั้น
→ หน้าต่างถามว่า `Delete the draft "Extensometer ISO 9513"? This cannot be undone.` → กด OK
ต้องเห็นข้อความ `"Extensometer ISO 9513" deleted`. ปุ่ม Delete มีเฉพาะฉบับร่าง. ถ้าแถวนั้นไม่ใช่ draft
หรือมีบันทึก (record) ที่ใช้เทมเพลตนี้แล้ว ให้หยุดและแจ้ง planner.
(ต้องลบก่อน เพราะสคริปต์นำเข้าจะหยุดถ้ามีเทมเพลตชื่อเดียวกันอยู่แล้ว)

**2. นำเข้าใหม่ แบบเดียวกับ 88C RESULT §8 ขั้น 4**
เปิด PowerShell ที่โฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New` แล้วพิมพ์ทีละบรรทัด.
ตั้งคีย์ service account ด้วยบรรทัดเดียวกับ 88C (ถ้าชื่อไฟล์ต่างไป ให้แก้เป็นชื่อจริง):
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```
รอบแรกเป็นแบบรายงานอย่างเดียว ไม่เขียนอะไร. ให้แทน `your.email@example.com` ด้วยอีเมลที่ใช้เข้า LIMS:
```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513Template.ts --export EXTENSOMETER_TEMPLATE --equipment-type "Extensometer" --by your.email@example.com
```
ต้องเห็นตัวเลขเหมือน 88C ทุกบรรทัด: Sections 1, Columns 73, Custom functions 6, Summary fields 7,
Rounds 18 (labelled settings: 18), Record inputs 34, Directions 3, Direction inputs 14, และ
`Report only - nothing written. Add --apply to write.` (สคริปต์ไม่ได้พิมพ์สองช่องใหม่ จึงไม่มีบรรทัดเพิ่ม)
ถ้าตรงทุกบรรทัด ให้รันคำสั่งเดิมแต่เติม `--apply` ท้ายบรรทัด:
```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/extensometerIso9513Template.ts --export EXTENSOMETER_TEMPLATE --equipment-type "Extensometer" --by your.email@example.com --apply
```
ต้องจบด้วยบรรทัด `Written: recorderTemplates/... (draft). Not published.`

**3. ดูใน Test Data**
Recorder Templates → **Extensometer ISO 9513** (draft) → แท็บ **Test Data** → ติ๊ก **Range 1 calibrated**.
ในกรอบ **Range 1** ต้องเห็น:
- บรรทัดบนมี 2 ช่องเรียงกัน: **Le used (mm)** และ **r override (µm, 0 = use the record-head r)**
- ใต้บรรทัดนั้นเป็นตาราง: หัวคอลัมน์ **Nominal Le (mm, 0 = not used) | Reading 1 (mm) | Reading 2 (mm) | Reading 3 (mm)**,
  แถว **Set 1 / Set 2 / Set 3**, รวม 12 ช่อง (ชี้เมาส์ค้างที่ช่องจะเห็นชื่อเต็ม เช่น "Gauge-length set 1: reading 1 (mm)")
- **ไม่มี**ช่อง **Resolution** และ **Unit** (ที่เคยมีคำว่า "Job: ...") ในกรอบ Range นั้น
จากนั้นกรอกค่าตาม 88C RESULT §8 ขั้น 5 ทุกข้อ: ติ๊กช่องตรวจสภาพ 8 ข้อ; LD = 0.001 และ LMAX, LMIN, AB, AA, AI = 0;
Gauge-length instrument = CAL-DMN-001; Le used 25, r override 0; **Set 1**: Nominal Le 25, Reading 1–3 = 25.208 / 25.207 / 25.205;
**Set 2 และ Set 3** ใส่ 0 ทุกช่อง; อุณหภูมิ 6 ค่า 21.7, 22.4, 22.0, 22.3, 22.4, 22.1; แถว 50 และ 700 ตามเดิม (มาตรฐาน CAL-DMN-001).
ต้องเห็นผลเหมือน 88C:
- Reported U = **0.078** (แถว 50) และ **0.077** (แถว 700)
- Point class **0.2** ทั้งสองแถว, Range class **1**
- คำเตือนสีเหลือง 3 ข้อเดิม: fewer than 5 points; a gap between neighbouring points is more than 1/3 of the range width;
  largest / smallest nominal is more than 10: split this range (ISO 9513 8.3.3)
ถ้าพิมพ์ตัวอักษร (เช่น abc) ในช่องตาราง ต้องเห็นกรอบแดงและคำว่า "not a number" ใต้ช่องนั้น เหมือนช่องแบบเดิม.

**4. เทมเพลตอื่นต้องเหมือนเดิม**
- เปิดงาน (Job) ที่มีบันทึก **Crosshead Displacement** ที่ commit แล้ว → เปิดบันทึกนั้น: กรอบทิศทาง (เช่น Ascending)
  ต้องยังแสดง **Resolution** และ **Unit** เป็นข้อความเหมือนเดิม.
- เปิดบันทึก **Crosshead Speed** ที่ยังเป็น draft: ต้องยังมีช่อง **Resolution** และ **Unit** ที่มีคำว่า "Job: ..." เหมือนเดิม.
- **ห้าม Publish** เทมเพลต Extensometer (รอหลัง 88D).

ถ้าข้อไหนไม่ตรง ให้ถ่ายภาพหน้าจอแล้วนำไปให้ planner ดู.

## 11. Not verified here

- The browser check (steps 3–4) is for the owner. The app needs a signed-in user, and I did not sign in.
- Owner ruling R3 (grid row height / moving grid / Test Data freeze) is untouched, as instructed.
