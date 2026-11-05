# Phase 65A — Crosshead recorder template Rev.2 (source data for the data record): RESULT

**Date:** 2026-10-26 · **Branch:** feature/trace-ui · **Nothing committed, nothing run against Firestore.**

No STOP condition was hit. `verifyTemplate` accepts Rev.2. No new block placeholder raises an error or leaves an
unresolved entry in cases c–e. Every value of the current template (CROSSHEAD_CERT_TEMPLATE) comes out identical on
Rev.2: all 37 original columns on every row, every summary field, and the six certificate sentences, both directions,
compared with `toEqual` (no tolerance). The new test passed on its first run against the written template, so I also
checked that it can fail (§2.3).

## 1. Pre-work and test counts

- `git branch`: `* feature/trace-ui` (also feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):
  - the dev server: `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (PID 17224),
    started by `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
    (PID 25840);
  - the others (PIDs 30920, 13124, 27560, 28704, 9332, 22252) are `@modelcontextprotocol/server-pdf`, from
    `C:\Program Files\nodejs\node_modules\npm\bin\npx-cli.js` and the npx cache
    `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js`;
  - **nothing runs from LIMS-New-Backup** (the folder exists at `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`; no
    process command line names it).
- `git status --short`: 73 lines before. After: see §5.

| | Before | After |
|---|---|---|
| `npx.cmd vitest run --testTimeout=30000` | 248 files / 4276 tests passed, 1 error (the known worker RPC timeout `Timeout calling "onTaskUpdate"`), exit 1 | **249 files / 4306 tests passed** (+1 file, +30 tests), the same 1 error (worker RPC timeout `Timeout calling "onTaskUpdate"`), exit 1. No test failed |
| `npx.cmd tsc --noEmit` | — | **exit 0** |
| Scratch-tsconfig type check of the two new files | — | **exit 0** |
| The new test alone | fails: module not found (§2.1) | **30 / 30 passed** |

The suite and tsc were run one after another, never at the same time. **Flaky test:** none failed in either run; the only
error both times is the known worker RPC timeout, which is not a test.

The scratch tsconfig is `C:/Users/seela/AppData/Local/Temp/claude/C--Users-seela-Desktop-LIMS-New/c9258b61-eccc-44f7-9826-8accbf3f7ded/scratchpad/tsconfig.phase65a.json`,
outside the repo, as in 64C. It extends the project's tsconfig, lists `"files"` (the new fixture, the new test and
`src/types/linebreak.d.ts`) and sets `"include": []` and `"exclude": []`. `--listFilesOnly` shows that the new fixture,
the new test and both base Crosshead fixtures were checked.

## 2. The gate (Task 1)

### 2.1 Failing-first run

The test was written first, importing `CROSSHEAD_REV2_TEMPLATE` from the file that did not yet exist.
`npx.cmd vitest run src/services/__tests__/phase65aCrossheadRev2Template.test.ts --testTimeout=30000`:

```
 FAIL  src/services/__tests__/phase65aCrossheadRev2Template.test.ts [ src/services/__tests__/phase65aCrossheadRev2Template.test.ts ]
Error: Cannot find module './fixtures/crossheadE2309Rev2Template' imported from 'C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase65aCrossheadRev2Template.test.ts'
 ❯ src/services/__tests__/phase65aCrossheadRev2Template.test.ts:36:1
Caused by: Error: Failed to load url ./fixtures/crossheadE2309Rev2Template (resolved id: ./fixtures/crossheadE2309Rev2Template) in C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase65aCrossheadRev2Template.test.ts. Does the file exist?

 Test Files  1 failed (1)
      Tests  no tests
```

### 2.2 With the template written

The same command, after Task 2: **30 / 30 passed** on the first run. No engine, renderer or script code was touched.

### 2.3 Mutation check (the test can fail)

All 30 tests passed on the first run, so I changed the new fixture three times (each change on its own), ran the test,
and restored the file from a byte copy. The SHA-256 prefix was `8cc773ae04e1a252` before and after; a re-run then
passed 30 / 30.

| Change to the fixture | Tests that failed |
|---|---|
| SD expression `STDEV(M_B1, M_B2, M_B3) * 1.0000001` | 5: b (columns), d SD vs Excel (AS, DS), d SD / √3 = USD (AS, DS) |
| Descending reads round `n + 5` instead of `n + 6` | 3: b (blocks), e Descending reads 7-12, e only-Descending (DTS1 then read the unrecorded round 6, so this case also shows the unresolved check works) |
| `CROSSHEAD_CERT_REPORT_BLOCKS[0].label = "x"` while building Rev.2 | 1: b "building Rev.2 mutates neither…" |

## 3. What was written (Task 2)

`src/services/__tests__/fixtures/crossheadE2309Rev2Template.ts` (3,448 bytes, LF, as the two base fixtures). It
exports `CROSSHEAD_REV2_COLUMNS`, `CROSSHEAD_REV2_REPORT_BLOCKS` and `CROSSHEAD_REV2_TEMPLATE`:

```ts
export const CROSSHEAD_REV2_TEMPLATE: RecorderTemplate = {
  ...CROSSHEAD_CERT_TEMPLATE,
  id: 'crosshead-astm-e2309-rev2',
  name: 'Crosshead Displacement ASTM E2309 Rev.2',
  sections: [{ ...CROSSHEAD_CERT_TEMPLATE.sections[0], columns: CROSSHEAD_REV2_COLUMNS }],
  reportBlocks: CROSSHEAD_REV2_REPORT_BLOCKS,
};
```

**Dates and authors:** left unchanged (createdAt/updatedAt 2026-10-24, createdBy/updatedBy 'phase63', as inherited
from CROSSHEAD_CERT_TEMPLATE), as Force Rev.3 did. The import script does not use them: `buildTemplateDocument` writes
the uid given by `--by` and server timestamps.

### 3.1 The two columns (section M, after LLD; `CROSSHEAD_COLUMNS` spread first, the same objects)

| order | id | label | type | expression |
|---|---|---|---|---|
| 37 | RESM | `Machine resolution (mm)` | formula | `UUC_RES` |
| 38 | SD | `S.D. of standard readings (mm)` | formula | `STDEV(M_B1, M_B2, M_B3)` |

No `numberFormat`. USD is unchanged (`STDEV(M_B1, M_B2, M_B3) / SQRT(3)`); the test checks it.

### 3.2 The six blocks (orders 6–11, kind 'text', columns [], defaultRowCount 0)

| order | id | label | text |
|---|---|---|---|
| 6 | DTS1 | `Data record: start temp. Run 1` | `{FIXED(ENV_TEMP_R1 if DIR_IS_AS == 1 else ENV_TEMP_R7, 1)}` |
| 7 | DTE1 | `Data record: end temp. Run 1` | `{FIXED(ENV_TEMP_R2 if DIR_IS_AS == 1 else ENV_TEMP_R8, 1)}` |
| 8 | DTS2 | `Data record: start temp. Run 2` | `{FIXED(ENV_TEMP_R3 if DIR_IS_AS == 1 else ENV_TEMP_R9, 1)}` |
| 9 | DTE2 | `Data record: end temp. Run 2` | `{FIXED(ENV_TEMP_R4 if DIR_IS_AS == 1 else ENV_TEMP_R10, 1)}` |
| 10 | DTS3 | `Data record: start temp. Run 3` | `{FIXED(ENV_TEMP_R5 if DIR_IS_AS == 1 else ENV_TEMP_R11, 1)}` |
| 11 | DTE3 | `Data record: end temp. Run 3` | `{FIXED(ENV_TEMP_R6 if DIR_IS_AS == 1 else ENV_TEMP_R12, 1)}` |

All labels and texts are ASCII (tested). In the fixture they come from one helper,
`` temperature(n) = `{FIXED(ENV_TEMP_R${n} if DIR_IS_AS == 1 else ENV_TEMP_R${n + 6}, 1)}` ``. The test spells all
six out literally, so it does not share that helper. The only non-ASCII characters in the file are in comments (em
dash and the `──` rules, as in the base fixtures).

## 4. The test (Task 3) — what each part checks

`src/services/__tests__/phase65aCrossheadRev2Template.test.ts`, 30 tests:

- **a.** `verifyTemplate(CROSSHEAD_REV2_TEMPLATE)` is `[]`.
- **b.** The key set equals CROSSHEAD_CERT_TEMPLATE's. Every field except id, name, sections and reportBlocks is
  `toEqual`. Section M equals the old one apart from its columns. Columns 0–36 `toEqual` CROSSHEAD_COLUMNS and are the
  same objects (`toBe`). Columns 37–38 are exactly RESM and SD, with the key set checked so `numberFormat` is absent.
  USD is unchanged. Blocks 0–5 `toEqual` CROSSHEAD_CERT_REPORT_BLOCKS and 6–11 are exactly the six above. New labels
  and texts are ASCII with no line break.
  Mutation, done as the prompt asks ("a deep copy taken before import use"): `vi.resetModules()`, then the two base
  modules are imported dynamically and `structuredClone`d before the Rev.2 module is imported. After the Rev.2 import,
  both bases still equal their copies. The last test also compares the statically imported bases with copies taken
  when the file loaded, after every evaluation in the file has run.
- **c.** Both directions, SPEC_INPUTS on CAL-DMN-001, r 0.01 mm, rounds 1–12 = 26.4, via `recalculateRecord`.
  Checks: no error on any Rev.2 cell or summary field. Each row's key set is the current template's plus M_RESM and
  M_SD. Each formula key is present. All 37 original keys `toEqual` the current template's cell, on every row.
  `summary` `toEqual` (keys CLS, CLSN, LL, LLW, T3W). The six original blocks `toEqual` the current template's
  `{ text, unresolved }`, for the all-26.4 rounds and also for the 26.4/26.5 + 25.0…25.6 rounds.
- **d.** Both directions: RESM = 0.01 on every row; SD within 1e-12 of the Excel B15:B25 values in the prompt; SD /
  √3 within 1e-15 of USD.
- **e.** `textsOf` with the 12-id list (fails on any unresolved entry). All 26.4 gives "26.4" ×6 in both directions.
  The varied rounds give Ascending 26.4 / 26.5 / 26.4 / 26.5 / 26.4 / 26.5 and Descending 25.0 / 25.1 / 25.1 / 25.2 /
  25.2 / 25.6 ("25.0" keeps its zero). Two more cases use the same varied rounds and expect the same values: only
  Ascending ticked with rounds 7–12 not recorded, and only Descending ticked with rounds 1–6 not recorded. Nothing is
  unresolved, so the branch not taken is never read.
- **f.** `buildTemplateDocument(…, 'eqt', 'uid', () => 'ts')`: the Rev.2 name, 1 section of 39 columns ending RESM,
  SD, 12 report blocks (ids in order), 12 environment rounds, roundCount 12.

## 5. git status before and after

The only new lines are the three new files:

```
?? docs/PHASE_65A_RESULT.md
?? src/services/__tests__/fixtures/crossheadE2309Rev2Template.ts
?? src/services/__tests__/phase65aCrossheadRev2Template.test.ts
```

73 lines before, 76 after; `diff` of the two lists shows only those three. `docs/PHASE_64C_STATUS.md` is untracked (`??`)
both before and after, so its edit (row 65 replaced by rows 65A and 65B, nothing else) does not show as a new line. No
tracked file was edited: `git diff --stat` (28 files, 603 insertions, 88 deletions, all from earlier phases) was the same
when the new files were written and at the end. The two base fixtures are still 3,788 and 14,324 bytes.

<details><summary>Before (73 lines)</summary>

```
 M package.json
 M scripts/importRecorderTemplate.ts
 M src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx
 M src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx
 M src/modules/pdf-template-builder/types.ts
 M src/modules/recorder/components/DirectionPanel.tsx
 M src/modules/recorder/components/TestDataRecordPreview.tsx
 M src/modules/recorder/hooks/useLiveRecalculation.ts
 M src/pages/RecordEntryPage.tsx
 M src/pages/RecorderTemplateBuilderPage.tsx
 M src/pages/__tests__/builderTabInventory.test.tsx
 M src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx
 M src/pages/equipment/EquipmentDetailPage.tsx
 M src/services/certificateStandards.ts
 M src/services/forceUnits.ts
 M src/services/pdf-renderers/excelNumberText.ts
 M src/services/pdf-renderers/renderRecordTable.ts
 M src/services/pdf-renderers/renderStandardsTable.ts
 M src/services/pdfTemplateRenderer.ts
 M src/services/recordRecalculation.ts
 M src/services/recorderTemplateMockup.ts
 M src/services/recorderTemplateService.ts
 M src/services/recorderTemplateValidation.ts
 M src/services/recordingGridDocument.ts
 M src/services/referenceStandardOptions.ts
 M src/services/referenceStandardVariables.ts
 M src/services/templateIdRename.ts
 M src/types/index.ts
?? docs/CROSSHEAD_E2309_SPEC.md
?? docs/PHASE_64C_STATUS.md
?? docs/PHASE_65A_PROMPT_CROSSHEAD_REV2_TEMPLATE.md
?? docs/completed/PHASE_60_PROMPT_CROSSHEAD_AUDIT.md
?? docs/completed/PHASE_60_RESULT.md
?? docs/completed/PHASE_61A_PROMPT_DISPLACEMENT_STANDARDS.md
?? docs/completed/PHASE_61A_RESULT.md
?? docs/completed/PHASE_61B_PROMPT_STANDARDS_MANUFACTURER.md
?? docs/completed/PHASE_61B_RESULT.md
?? docs/completed/PHASE_62_PROMPT_RECORD_WARNINGS.md
?? docs/completed/PHASE_62_RESULT.md
?? docs/completed/PHASE_63A_CORRECTION_EQUATION_TEXT.md
?? docs/completed/PHASE_63A_CORRECTION_RESULT.md
?? docs/completed/PHASE_63A_PROMPT_EQUATION_TEXT_REPORT_UNIT.md
?? docs/completed/PHASE_63A_RESULT.md
?? docs/completed/PHASE_63_PROMPT_CROSSHEAD_TEMPLATE.md
?? docs/completed/PHASE_63_RESULT.md
?? docs/completed/PHASE_64A2_PROMPT_CROSSHEAD_RUN_TEMPERATURES.md
?? docs/completed/PHASE_64A2_RESULT.md
?? docs/completed/PHASE_64A2_STATUS.md
?? docs/completed/PHASE_64A_PROMPT_CROSSHEAD_CERTIFICATE_TEXT.md
?? docs/completed/PHASE_64A_RESULT.md
?? docs/completed/PHASE_64B_PROMPT_CERT_NUMBER_DISPLAY.md
?? docs/completed/PHASE_64B_RESULT.md
?? docs/completed/PHASE_64C_PROMPT_CROSSHEAD_CERTIFICATE_PDF.md
?? docs/completed/PHASE_64C_RESULT.md
?? "docs/reference/Example-Crosshead Displacement.xlsb"
?? scripts/createCrossheadCertificatePdfTemplate.ts
?? src/modules/pdf-template-builder/components/__tests__/phase61bManufacturerControl.test.tsx
?? src/modules/pdf-template-builder/components/__tests__/phase64bNumberFormatPanel.test.tsx
?? src/modules/recorder/components/__tests__/phase62WarningDisplay.test.tsx
?? src/pages/__tests__/phase63aReportUnitBox.test.tsx
?? src/pages/equipment/__tests__/phase63aEquationTexts.test.tsx
?? src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts
?? src/services/__tests__/fixtures/crossheadE2309Template.ts
?? src/services/__tests__/phase61aDisplacementStandards.test.ts
?? src/services/__tests__/phase62SummaryWarnings.test.ts
?? src/services/__tests__/phase63CrossheadTemplate.test.ts
?? src/services/__tests__/phase63aCorrectionTexts.test.ts
?? src/services/__tests__/phase63aReportUnit.test.ts
?? src/services/__tests__/phase64a2CrossheadRunTemperatures.test.ts
?? src/services/__tests__/phase64aCrossheadCertificateText.test.ts
?? src/services/__tests__/phase64cCrossheadCertificatePdfTemplate.test.ts
?? src/services/pdf-renderers/__tests__/phase61bStandardsManufacturer.test.ts
?? src/services/pdf-renderers/__tests__/phase64bCertNumberDisplay.test.ts
```
</details>

<details><summary>After (76 lines)</summary>

```
 M package.json
 M scripts/importRecorderTemplate.ts
 M src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx
 M src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx
 M src/modules/pdf-template-builder/types.ts
 M src/modules/recorder/components/DirectionPanel.tsx
 M src/modules/recorder/components/TestDataRecordPreview.tsx
 M src/modules/recorder/hooks/useLiveRecalculation.ts
 M src/pages/RecordEntryPage.tsx
 M src/pages/RecorderTemplateBuilderPage.tsx
 M src/pages/__tests__/builderTabInventory.test.tsx
 M src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx
 M src/pages/equipment/EquipmentDetailPage.tsx
 M src/services/certificateStandards.ts
 M src/services/forceUnits.ts
 M src/services/pdf-renderers/excelNumberText.ts
 M src/services/pdf-renderers/renderRecordTable.ts
 M src/services/pdf-renderers/renderStandardsTable.ts
 M src/services/pdfTemplateRenderer.ts
 M src/services/recordRecalculation.ts
 M src/services/recorderTemplateMockup.ts
 M src/services/recorderTemplateService.ts
 M src/services/recorderTemplateValidation.ts
 M src/services/recordingGridDocument.ts
 M src/services/referenceStandardOptions.ts
 M src/services/referenceStandardVariables.ts
 M src/services/templateIdRename.ts
 M src/types/index.ts
?? docs/CROSSHEAD_E2309_SPEC.md
?? docs/PHASE_64C_STATUS.md
?? docs/PHASE_65A_PROMPT_CROSSHEAD_REV2_TEMPLATE.md
?? docs/PHASE_65A_RESULT.md
?? docs/completed/PHASE_60_PROMPT_CROSSHEAD_AUDIT.md
?? docs/completed/PHASE_60_RESULT.md
?? docs/completed/PHASE_61A_PROMPT_DISPLACEMENT_STANDARDS.md
?? docs/completed/PHASE_61A_RESULT.md
?? docs/completed/PHASE_61B_PROMPT_STANDARDS_MANUFACTURER.md
?? docs/completed/PHASE_61B_RESULT.md
?? docs/completed/PHASE_62_PROMPT_RECORD_WARNINGS.md
?? docs/completed/PHASE_62_RESULT.md
?? docs/completed/PHASE_63A_CORRECTION_EQUATION_TEXT.md
?? docs/completed/PHASE_63A_CORRECTION_RESULT.md
?? docs/completed/PHASE_63A_PROMPT_EQUATION_TEXT_REPORT_UNIT.md
?? docs/completed/PHASE_63A_RESULT.md
?? docs/completed/PHASE_63_PROMPT_CROSSHEAD_TEMPLATE.md
?? docs/completed/PHASE_63_RESULT.md
?? docs/completed/PHASE_64A2_PROMPT_CROSSHEAD_RUN_TEMPERATURES.md
?? docs/completed/PHASE_64A2_RESULT.md
?? docs/completed/PHASE_64A2_STATUS.md
?? docs/completed/PHASE_64A_PROMPT_CROSSHEAD_CERTIFICATE_TEXT.md
?? docs/completed/PHASE_64A_RESULT.md
?? docs/completed/PHASE_64B_PROMPT_CERT_NUMBER_DISPLAY.md
?? docs/completed/PHASE_64B_RESULT.md
?? docs/completed/PHASE_64C_PROMPT_CROSSHEAD_CERTIFICATE_PDF.md
?? docs/completed/PHASE_64C_RESULT.md
?? "docs/reference/Example-Crosshead Displacement.xlsb"
?? scripts/createCrossheadCertificatePdfTemplate.ts
?? src/modules/pdf-template-builder/components/__tests__/phase61bManufacturerControl.test.tsx
?? src/modules/pdf-template-builder/components/__tests__/phase64bNumberFormatPanel.test.tsx
?? src/modules/recorder/components/__tests__/phase62WarningDisplay.test.tsx
?? src/pages/__tests__/phase63aReportUnitBox.test.tsx
?? src/pages/equipment/__tests__/phase63aEquationTexts.test.tsx
?? src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts
?? src/services/__tests__/fixtures/crossheadE2309Rev2Template.ts
?? src/services/__tests__/fixtures/crossheadE2309Template.ts
?? src/services/__tests__/phase61aDisplacementStandards.test.ts
?? src/services/__tests__/phase62SummaryWarnings.test.ts
?? src/services/__tests__/phase63CrossheadTemplate.test.ts
?? src/services/__tests__/phase63aCorrectionTexts.test.ts
?? src/services/__tests__/phase63aReportUnit.test.ts
?? src/services/__tests__/phase64a2CrossheadRunTemperatures.test.ts
?? src/services/__tests__/phase64aCrossheadCertificateText.test.ts
?? src/services/__tests__/phase64cCrossheadCertificatePdfTemplate.test.ts
?? src/services/__tests__/phase65aCrossheadRev2Template.test.ts
?? src/services/pdf-renderers/__tests__/phase61bStandardsManufacturer.test.ts
?? src/services/pdf-renderers/__tests__/phase64bCertNumberDisplay.test.ts
```
</details>

## 6. Owner steps (Task 4) — ภาษาไทย

แฟล็กของสคริปต์ คัดจาก `scripts/importRecorderTemplate.ts` (`USAGE` :74-75, `parseArgs` :78-113):
`--file`, `--export`, `--equipment-type`, `--by` และ `--apply` (ไม่บังคับ; ถ้าไม่ใส่ จะไม่เขียนอะไรเลย)
สคริปต์ npm คือ `"import:template": "tsx scripts/importRecorderTemplate.ts"` (package.json) ต้องพิมพ์ `npm.cmd` ไม่ใช่
`npm` เพราะ PowerShell จะทิ้ง `--` ไป

### ขั้นที่ 1 — นำเข้าเป็นแบบร่าง (draft)

เปิด Windows PowerShell ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New` ใช้ path ไฟล์ key ของคุณเอง และอีเมลที่คุณใช้
เข้าสู่ระบบ LIMS (ห้ามวางเนื้อหาไฟล์ key ลงในแชต):

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\scs-lims-service-account.json"
```

รันแบบรายงานอย่างเดียว (ยังไม่เขียนอะไร):

```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2309Rev2Template.ts --export CROSSHEAD_REV2_TEMPLATE --equipment-type "UTM - Crosshead Displacement" --by your.email@example.com
```

บรรทัดที่ควรเห็น (สคริปต์พิมพ์ตามโค้ด :270-285; บรรทัด Equipment type และ createdBy จะเป็นชื่อ/id จริงในฐานข้อมูล):

```
Template:          Crosshead Displacement ASTM E2309 Rev.2
Equipment type:    UTM - Crosshead Displacement (id ...)
createdBy:         ... (your.email@example.com)
Status / version:  draft / 0
Sections:          1
Columns:           39
Custom functions:  7
Summary fields:    5
Rounds:            12 (labelled settings: 12)
Record inputs:     8
Directions:        2
Direction inputs:  0
Report only - nothing written. Add --apply to write.
```

หมายเหตุ: สคริปต์**ไม่พิมพ์**จำนวน report blocks (ไม่มีบรรทัดนี้ในโค้ด) จำนวน 12 blocks พิสูจน์ด้วยการทดสอบ f แล้ว
และจะเห็นในขั้นที่ 2

ชื่อประเภทเครื่องมือ "UTM - Crosshead Displacement" เป็นชื่อที่คุณบอกไว้ (2026-10-26) Claude Code ตรวจสอบในฐานข้อมูลไม่ได้
ถ้าสคริปต์หยุดที่ `Equipment type '...': 0 active match(es)` ให้ใช้ชื่อประเภทเครื่องมือที่แสดงบนเทมเพลต Crosshead
ปัจจุบัน ("Crosshead Displacement ASTM E2309") แทน **ต้องเป็นประเภทเดียวกับเทมเพลตปัจจุบัน** เพราะการสลับในขั้นที่ 3
ทำงานผ่านล็อกของประเภทเครื่องมือ

เมื่อรายงานถูกต้อง ให้เขียนแบบร่างจริง:

```powershell
npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2309Rev2Template.ts --export CROSSHEAD_REV2_TEMPLATE --equipment-type "UTM - Crosshead Displacement" --by your.email@example.com --apply
```

ต้องจบด้วย `Written: recorderTemplates/... (draft). Not published.` สคริปต์ไม่ publish และไม่เขียนทับ ถ้ามีเทมเพลตชื่อ
เดียวกันอยู่แล้ว (รวมที่ archive แล้ว) สคริปต์จะหยุด

### ขั้นที่ 2 — ตรวจใน Test Data

Recorder Templates → "Crosshead Displacement ASTM E2309 Rev.2" (draft) → Test Data:
1. Resolution r = 0.01 mm ติ๊ก **Ascending performed** เท่านั้น
2. พิมพ์อุณหภูมิ round 1–6 (Ascending Run 1–3 start/end) เช่น 26.4, 26.5, 26.4, 26.5, 26.4, 26.5 **ถ้าไม่พิมพ์**
   block ENV เดิมและ DTS1…DTE3 ใหม่จะขึ้นสีแดง `[unresolved: …]` (เหมือนที่ 54C2 RESULT §6 ข้อ 1 พบกับ Force)
3. พิมพ์แถว 25 mm และ 50 mm ของ SCS-CAL-26040 (standard CAL-DMN-001):
   - A 25: B1 25.0018, B2 25.0022, B3 25.00232
   - A 50: B1 49.99736, B2 49.99778, B3 49.99784
4. สองคอลัมน์ใหม่ต่อท้ายตาราง หลัง "Below Lower Limit class D":
   - "Machine resolution (mm)" = **0.01** ทั้งสองแถว
   - "S.D. of standard readings (mm)" = **0.000272274371422641** (25 mm) และ **0.00026153393661069** (50 mm)
     (ไม่ได้ตั้งทศนิยม หน้าจออาจแสดงจำนวนหลักไม่เท่านี้ ผมไม่ได้เปิดหน้าจอดู ให้ดูว่าขึ้นต้นด้วย 0.00027227… และ
     0.00026153…)
   - Class = **A** และ Reported U (%) = **0.36** ทั้งสองแถว เหมือนเดิม
5. กด **Show certificate text** กล่อง Ascending ต้องมี **12 รายการ** ไม่มีสีแดง หกรายการหลังคือ DTS1 … DTE3 =
   26.4, 26.5, 26.4, 26.5, 26.4, 26.5 หกรายการแรกต้องเหมือนเทมเพลตปัจจุบัน (เช่น ENV "Ascending: Temperature 26.5 ± 0.1 °C")

### ขั้นที่ 3 — archive เทมเพลตปัจจุบันก่อน แล้วจึง publish Rev.2

ลำดับนี้โค้ดบังคับ (`src/services/recorderTemplateService.ts`):
- `publishTemplate` (:462) อ่านล็อกของประเภทเครื่องมือ (:481-485) ถ้าเทมเพลตอื่นถือล็อกอยู่ จะปฏิเสธด้วยข้อความ
  *"Equipment type "…" already has a different active template (…). Archive it first."* (:487-493) และไม่มีอะไรเปลี่ยน
- `archiveTemplate` (:546) ลบล็อกที่เทมเพลตนั้นถืออยู่ (:557-565) แล้วตั้งสถานะเป็น archived

ดังนั้น: **1. archive "Crosshead Displacement ASTM E2309"** แล้ว **2. publish "Crosshead Displacement ASTM E2309 Rev.2"**
ถ้า publish ก่อน จะถูกปฏิเสธ ระหว่างสองขั้นนี้ประเภทเครื่องมือนั้นไม่มีเทมเพลต active ให้ทำต่อกันทันที

### ขั้นที่ 4 — Job ทดสอบใหม่บน Rev.2

1. สร้าง Job ทดสอบใหม่ บนเครื่องมือประเภท UTM - Crosshead Displacement (ประเภทเดียวกับที่ใช้ในขั้นที่ 1)
2. สร้าง record ใหม่ (จะใช้ Rev.2 ซึ่งตอนนี้ active) พิมพ์ค่าของ SCS-CAL-26040 ทั้งสองทิศทาง (Ascending และ Descending)
   รวมอุณหภูมิ round 1–12
3. Preview Certificate (Draft) เลือก "Crosshead Displacement ASTM E2309 Certificate" ต้องอ่านได้เหมือนตอนตรวจ 64C ทุกหน้า

**หมายเหตุ:** record ทดสอบ SCS-CAL-26040 เดิมยังอยู่บนเทมเพลตปัจจุบัน (record ปักหมุด snapshot ของเวอร์ชันของตัวเอง)
ใบรับรองไม่ได้รับผลกระทบ: text element ของใบรับรองแต่ละตัวพิมพ์ block เดียวตาม id (REQUIRED_BLOCK_IDS
`scripts/createCrossheadCertificatePdfTemplate.ts:81` = MODE, RANGE, ENV, RES, LLV, REM) ตารางเลือกคอลัมน์ตาม id และ
`recorderTemplateId` ในตารางใช้ตอนออกแบบเท่านั้น ไม่ใช้ตอนพิมพ์ (`src/modules/pdf-template-builder/types.ts:418-426`)
กฎทิศทางของหน้าใช้ id ทิศทาง AS/DS ซึ่ง Rev.2 มีเหมือนเดิม คอลัมน์ใหม่อยู่ท้ายและ block ใหม่ไม่มี element ใดอ้างถึง
จึงไม่เปลี่ยนอะไรบนใบรับรอง

## 7. What in the prompt proved wrong or incomplete

1. **Task 4 step 1, "the expected report lines (Columns: 39, report blocks / rounds as printed)".** The script prints
   no report-block line. Its report (`importRecorderTemplate.ts` :270-285) has Template, Equipment type, createdBy,
   Status / version, Sections, Columns, Custom functions, Summary fields, Rounds, Record inputs, Directions and
   Direction inputs. The 12 blocks are proven by test f instead; the owner sees them in Test Data (§6 step 2.5). This
   affects only the owner text, not the build, so I did not stop.
2. **Task 4 step 2 is incomplete as written** (the same gap 54C2 RESULT §6.1 found for Force). Typing only the
   25 mm and 50 mm rows would leave ENV and the six new blocks unresolved, because they read rounds 1–6. §6 step 2
   tells the owner to type the temperatures. This comes from the code and test e; I did not open the builder screen.
3. Every anchor and size I checked matched: the base fixtures are 3,788 / 14,324 bytes;
   `pdf-template-builder/types.ts:418-426` (comment and field); TEXTS :45-71, report blocks :73-81, template :83-86, ENV helpers :29-34; rounds :88-101,
   FORMULAS :174-215 (LLD :214), columns :217-226, template :261-289; ReportBlock `src/types/index.ts:1023`;
   REQUIRED_BLOCK_IDS :81; USAGE :74-75; same-name stop :17 and :255-259; `publishTemplate` :462; `archiveTemplate` :546.
4. The prompt's "compare with a deep copy taken before import use" cannot be met with a static import alone: ES
   imports are evaluated before any line of the test runs, so the Rev.2 file would already have been built. The test
   uses `vi.resetModules()` and dynamic imports instead (§4 b).

5. **The equipment type name.** The prompt gives "UTM-Crosshead Displacement". The owner's first report-only run
   (2026-10-26) stopped with `0 active match(es)` / "Nothing has this exact name"; the builder shows the current
   Crosshead template on **"UTM - Crosshead Displacement"** (spaces around the dash). §6 now uses that name.

No expected value, string or rule in the prompt differed from what the code produced. The 11 Excel S.D. values all
agree within 1e-12.

## 8. Housekeeping — docs/ root

Files at the docs/ root: `.gitkeep`, `CROSSHEAD_E2309_SPEC.md`, `FORMULA_REFERENCE.md`, `PHASE_64C_STATUS.md`,
`PHASE_65A_PROMPT_CROSSHEAD_REV2_TEMPLATE.md` and this `PHASE_65A_RESULT.md`. Folders: `adr/`, `completed/`,
`reference/`, `validation-reports/`. Nothing else; nothing moved.

## 9. The test file in full

`src/services/__tests__/phase65aCrossheadRev2Template.test.ts`:

```ts
/**
 * phase65aCrossheadRev2Template.test.ts
 *
 * Phase 65A — "Crosshead Displacement ASTM E2309 Rev.2"
 * (fixtures/crossheadE2309Rev2Template.ts, CROSSHEAD_REV2_TEMPLATE) is the
 * 64A/64A2 certificate template plus what the data record (Phase 65B) prints:
 * two section-M columns at the end (RESM, SD) and six text blocks (the run
 * temperatures of the direction). Written before the template, as the gate.
 *
 *   a. Verify accepts it
 *   b. its shape: everything else is CROSSHEAD_CERT_TEMPLATE's, and building it
 *      changes neither base template
 *   c. nothing moved: on SCS-CAL-26040 every original column, summary field and
 *      certificate sentence is exactly CROSSHEAD_CERT_TEMPLATE's, both directions
 *   d. the new columns: RESM = r; SD = the Excel's Uncertainty Budget B15:B25,
 *      and SD / SQRT(3) = USD
 *   e. the new blocks: this direction's six rounds, one decimal; the other
 *      direction's rounds are never read
 *   f. the import script's document
 *
 * The harness is phase63CrossheadTemplate's (STANDARDS, SPEC_INPUTS, rowsOf,
 * recalc, errorsOf) and phase64aCrossheadCertificateText's (Variation,
 * environment, evaluate, textsOf), copied, as test files export nothing.
 */

import { describe, it, expect, vi } from 'vitest';
import type { RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { CROSSHEAD_COLUMNS, CROSSHEAD_TEMPLATE } from './fixtures/crossheadE2309Template';
import { CROSSHEAD_CERT_REPORT_BLOCKS, CROSSHEAD_CERT_TEMPLATE } from './fixtures/crossheadE2309CertificateTemplate';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';

/** Taken at load; the last test compares again, after every evaluation below has run. */
const BASE_AT_LOAD = structuredClone(CROSSHEAD_TEMPLATE);
const CERT_AT_LOAD = structuredClone(CROSSHEAD_CERT_TEMPLATE);

// ── The expected additions ──────────────────────────────────────────────────

const ORIGINAL_BLOCK_IDS = ['MODE', 'RANGE', 'ENV', 'RES', 'LLV', 'REM'];
const NEW_BLOCK_IDS = ['DTS1', 'DTE1', 'DTS2', 'DTE2', 'DTS3', 'DTE3'];
const BLOCK_IDS = [...ORIGINAL_BLOCK_IDS, ...NEW_BLOCK_IDS];

const NEW_COLUMNS = [
  { id: 'RESM', label: 'Machine resolution (mm)', order: 37, type: 'formula', expression: 'UUC_RES' },
  { id: 'SD', label: 'S.D. of standard readings (mm)', order: 38, type: 'formula', expression: 'STDEV(M_B1, M_B2, M_B3)' },
];

/** Spelled out, not built: the test does not share the fixture's helpers. */
const NEW_BLOCKS = [
  ['DTS1', 'Data record: start temp. Run 1', '{FIXED(ENV_TEMP_R1 if DIR_IS_AS == 1 else ENV_TEMP_R7, 1)}'],
  ['DTE1', 'Data record: end temp. Run 1', '{FIXED(ENV_TEMP_R2 if DIR_IS_AS == 1 else ENV_TEMP_R8, 1)}'],
  ['DTS2', 'Data record: start temp. Run 2', '{FIXED(ENV_TEMP_R3 if DIR_IS_AS == 1 else ENV_TEMP_R9, 1)}'],
  ['DTE2', 'Data record: end temp. Run 2', '{FIXED(ENV_TEMP_R4 if DIR_IS_AS == 1 else ENV_TEMP_R10, 1)}'],
  ['DTS3', 'Data record: start temp. Run 3', '{FIXED(ENV_TEMP_R5 if DIR_IS_AS == 1 else ENV_TEMP_R11, 1)}'],
  ['DTE3', 'Data record: end temp. Run 3', '{FIXED(ENV_TEMP_R6 if DIR_IS_AS == 1 else ENV_TEMP_R12, 1)}'],
].map(([id, label, text], i) => ({ id, label, order: 6 + i, kind: 'text', columns: [], defaultRowCount: 0, text }));

/** Uncertainty Budget B15:B25 of docs/reference/Example-Crosshead Displacement.xlsb (planner, 2026-10-26). */
const EXCEL_SD: Array<[number, number]> = [
  [25, 0.000272274371422641],
  [50, 0.00026153393661069],
  [75, 0.000190787840286594],
  [100, 0.000297040962382734],
  [125, 0.000439203825122822],
  [150, 0.000793242291691968],
  [175, 0.0157333362747231],
  [200, 0.000544426303542739],
  [225, 0.000170098010959488],
  [275, 0.000283607710267868],
  [300, 0.000525737577140384],
];

// ── Inputs (phase63CrossheadTemplate.test.ts :30-52, :77-78, copied) ────────

const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');

const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
};

/** Spec §9 row inputs, A: B1, B2, B3 (row 175 reading 2 kept as in the Excel). */
const SPEC_INPUTS: Array<[number, number, number, number]> = [
  [25, 25.0018, 25.0022, 25.00232],
  [50, 49.99736, 49.99778, 49.99784],
  [75, 74.96082, 74.96098, 74.9612],
  [100, 99.92809, 99.92852, 99.92866],
  [125, 124.91779, 124.91833, 124.91866],
  [150, 149.93011, 149.93142, 149.93154],
  [175, 174.94715, 174.974749, 174.94786],
  [200, 199.9436, 199.94444, 199.94462],
  [225, 224.91574, 224.9159, 224.91608],
  [275, 274.86736, 274.86789, 274.8678],
  [300, 299.88228, 299.88244, 299.88326],
];

const rowsOf = (inputs: Array<[number, number, number, number]>, standard = DMN_001): RecordRow[] =>
  inputs.map(([PT, B1, B2, B3]) => ({ M_PT: PT, M_STD: standard, M_B1: B1, M_B2: B2, M_B3: B3 }));

// ── The column harness (phase63CrossheadTemplate.test.ts :84-117, copied; template a parameter) ──

type DirectionId = 'AS' | 'DS';
const DIRECTIONS: DirectionId[] = ['AS', 'DS'];

/** Rounds 1-12 all 26.4 °C. */
const ENVIRONMENT: RoundEnvironment[] = Array.from({ length: 12 }, (_, i) => ({ roundIndex: i + 1, temperatureC: 26.4 }));

/** ASC, DES and INS1-6 all ticked. */
function ticks(template: RecorderTemplate): Record<string, boolean> {
  const values: Record<string, boolean> = {};
  for (const id of recordCheckboxIds(template)) values[id] = true;
  return values;
}

function recalc(template: RecorderTemplate, current: DirectionId) {
  return recalculateRecord(
    template,
    rowsOf(SPEC_INPUTS),
    ENVIRONMENT,
    STANDARDS,
    null,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: recordCheckboxIds(template), values: ticks(template) },
    { directionIds: directionIds(template), current },
  );
}

/** Every awaiting-input or invalid-computation cell and summary field, as readable lines. */
function errorsOf(result: ReturnType<typeof recalc>): string[] {
  const lines: string[] = [];
  result.rowResults.forEach((cells, i) => {
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) lines.push(`row ${i} ${key}: ${cell.error.kind}: ${cell.error.message}`);
    }
  });
  for (const [id, cell] of Object.entries(result.summary)) {
    if (cell.error) lines.push(`SUMMARY_${id}: ${cell.error.kind}: ${cell.error.message}`);
  }
  return lines;
}

const value = (result: ReturnType<typeof recalc>, row: number, key: string) => result.rowResults[row][`M_${key}`]?.value;

// ── The block harness (phase64aCrossheadCertificateText.test.ts :103-154, copied; template a parameter) ──

const DIR_NAME: Record<DirectionId, string> = { AS: 'Ascending', DS: 'Descending' };

interface Variation {
  /** Rounds 1-12 (Ascending Run 1-3 start/end, then Descending Run 1-3 start/end), °C; default all 26.4. */
  temperatures?: number[];
  /** Rounds not recorded. */
  leaveOut?: number[];
  /** Checkboxes changed from "all ticked". */
  ticked?: Record<string, boolean>;
}

function environment(variation: Variation): RoundEnvironment[] {
  const temperatures = variation.temperatures ?? Array.from({ length: 12 }, () => 26.4);
  return temperatures
    .map((temperatureC, i) => ({ roundIndex: i + 1, temperatureC }))
    .filter((round) => !(variation.leaveOut ?? []).includes(round.roundIndex));
}

function evaluate(template: RecorderTemplate, current: DirectionId, variation: Variation = {}) {
  const env = environmentToEnvMap(
    environment(variation),
    null,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: recordCheckboxIds(template), values: { ...ticks(template), ...variation.ticked } },
    { directionIds: directionIds(template), current },
  );
  return evaluateMockup(template, rowsOf(SPEC_INPUTS), env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[current],
    DIR_UNIT: '',
    UUC_UNIT: 'mm',
    REMARK: '',
  });
}

/** Every Rev.2 block's filled text, with the test failing on any unresolved entry. */
function textsOf(current: DirectionId, variation: Variation = {}): Record<string, string> {
  const texts = evaluate(CROSSHEAD_REV2_TEMPLATE, current, variation).texts ?? {};
  expect(Object.keys(texts)).toEqual(BLOCK_IDS);
  for (const [id, { unresolved }] of Object.entries(texts)) {
    expect({ id, unresolved }).toEqual({ id, unresolved: [] });
  }
  return Object.fromEntries(Object.entries(texts).map(([id, { text }]) => [id, text]));
}

const pick = (texts: Record<string, string>, ids: string[]) => Object.fromEntries(ids.map((id) => [id, texts[id]]));

/** The template without the listed top-level keys. */
function without(template: RecorderTemplate, keys: Array<keyof RecorderTemplate>): Record<string, unknown> {
  const rest: Record<string, unknown> = { ...template };
  for (const key of keys) delete rest[key];
  return rest;
}

// ── a. Verify ───────────────────────────────────────────────────────────────

describe('a. Verify', () => {
  it('verifyTemplate(CROSSHEAD_REV2_TEMPLATE) is []', () => {
    expect(verifyTemplate(CROSSHEAD_REV2_TEMPLATE)).toEqual([]);
  });
});

// ── b. Shape ────────────────────────────────────────────────────────────────

describe('b. shape', () => {
  it('id and name are new; every other top-level field but sections and reportBlocks is CROSSHEAD_CERT_TEMPLATE', () => {
    expect(CROSSHEAD_REV2_TEMPLATE.id).toBe('crosshead-astm-e2309-rev2');
    expect(CROSSHEAD_REV2_TEMPLATE.name).toBe('Crosshead Displacement ASTM E2309 Rev.2');
    const changed: Array<keyof RecorderTemplate> = ['id', 'name', 'sections', 'reportBlocks'];
    expect(Object.keys(CROSSHEAD_REV2_TEMPLATE).sort()).toEqual(Object.keys(CROSSHEAD_CERT_TEMPLATE).sort());
    expect(without(CROSSHEAD_REV2_TEMPLATE, changed)).toEqual(without(CROSSHEAD_CERT_TEMPLATE, changed));
  });

  it('one section M, as before but for its columns', () => {
    expect(CROSSHEAD_REV2_TEMPLATE.sections).toHaveLength(1);
    const { columns: _rev2Columns, ...section } = CROSSHEAD_REV2_TEMPLATE.sections[0];
    const { columns: _certColumns, ...certSection } = CROSSHEAD_CERT_TEMPLATE.sections[0];
    expect(section).toEqual(certSection);
  });

  it('section M: the 37 columns of CROSSHEAD_COLUMNS (the same objects, the same order), then RESM and SD', () => {
    const columns = CROSSHEAD_REV2_TEMPLATE.sections[0].columns;
    expect(CROSSHEAD_COLUMNS).toHaveLength(37);
    expect(columns).toHaveLength(39);
    expect(columns.slice(0, 37)).toEqual(CROSSHEAD_COLUMNS);
    columns.slice(0, 37).forEach((column, i) => expect(column).toBe(CROSSHEAD_COLUMNS[i]));
    expect(CROSSHEAD_COLUMNS[36].id).toBe('LLD');
    expect(CROSSHEAD_COLUMNS[36].order).toBe(36);
    // toEqual ignores a key holding undefined: numberFormat is checked absent on its own.
    expect(columns.slice(37)).toEqual(NEW_COLUMNS);
    for (const column of columns.slice(37)) expect(Object.keys(column).sort()).toEqual(['expression', 'id', 'label', 'order', 'type']);
  });

  it('USD is unchanged (does not read M_SD)', () => {
    const usd = CROSSHEAD_REV2_TEMPLATE.sections[0].columns.find((column) => column.id === 'USD');
    expect(usd?.expression).toBe('STDEV(M_B1, M_B2, M_B3) / SQRT(3)');
  });

  it('report blocks: the six of CROSSHEAD_CERT_REPORT_BLOCKS, then DTS1, DTE1, DTS2, DTE2, DTS3, DTE3', () => {
    const blocks = CROSSHEAD_REV2_TEMPLATE.reportBlocks!;
    expect(blocks).toHaveLength(12);
    expect(blocks.slice(0, 6)).toEqual(CROSSHEAD_CERT_REPORT_BLOCKS);
    expect(blocks.slice(6)).toEqual(NEW_BLOCKS);
    expect(blocks.map((block) => block.id)).toEqual(BLOCK_IDS);
  });

  it('the new labels and texts are ASCII, with no line break', () => {
    for (const block of CROSSHEAD_REV2_TEMPLATE.reportBlocks!.slice(6)) {
      expect([...block.label, ...block.text!].filter((c) => c.charCodeAt(0) > 127)).toEqual([]);
      expect(block.text).not.toMatch(/[\r\n]/);
    }
    for (const column of CROSSHEAD_REV2_TEMPLATE.sections[0].columns.slice(37)) {
      expect([...column.label, ...column.expression!].filter((c) => c.charCodeAt(0) > 127)).toEqual([]);
    }
  });

  it('building Rev.2 mutates neither CROSSHEAD_CERT_TEMPLATE nor CROSSHEAD_TEMPLATE (copies taken before Rev.2 is built)', async () => {
    vi.resetModules();
    const base = await import('./fixtures/crossheadE2309Template');
    const cert = await import('./fixtures/crossheadE2309CertificateTemplate');
    const baseCopy = structuredClone(base.CROSSHEAD_TEMPLATE);
    const certCopy = structuredClone(cert.CROSSHEAD_CERT_TEMPLATE);
    const rev2 = await import('./fixtures/crossheadE2309Rev2Template');
    expect(rev2.CROSSHEAD_REV2_TEMPLATE.sections[0].columns).toHaveLength(39);
    expect(rev2.CROSSHEAD_REV2_TEMPLATE.sections[0].columns[0]).toBe(base.CROSSHEAD_COLUMNS[0]);
    expect(base.CROSSHEAD_TEMPLATE).toEqual(baseCopy);
    expect(cert.CROSSHEAD_CERT_TEMPLATE).toEqual(certCopy);
    expect(base.CROSSHEAD_TEMPLATE.sections[0].columns).toHaveLength(37);
    expect(base.CROSSHEAD_TEMPLATE.reportBlocks).toBeUndefined();
    expect(cert.CROSSHEAD_CERT_TEMPLATE.reportBlocks).toHaveLength(6);
  });
});

// ── c. Nothing moved ────────────────────────────────────────────────────────

describe.each(DIRECTIONS)('c. nothing moved, SCS-CAL-26040 on CAL-DMN-001, r 0.01 mm, rounds 1-12 = 26.4, direction %s', (current) => {
  const rev2 = recalc(CROSSHEAD_REV2_TEMPLATE, current);
  const cert = recalc(CROSSHEAD_CERT_TEMPLATE, current);

  it('no cell of Rev.2 and no summary field is awaiting input or invalid', () => {
    expect(errorsOf(rev2)).toEqual([]);
  });

  it('every row, every one of the 37 original column keys: exactly the current template value', () => {
    expect(rev2.rowResults).toHaveLength(SPEC_INPUTS.length);
    expect(cert.rowResults).toHaveLength(SPEC_INPUTS.length);
    rev2.rowResults.forEach((cells, row) => {
      expect(Object.keys(cells).sort()).toEqual([...Object.keys(cert.rowResults[row]), 'M_RESM', 'M_SD'].sort());
      for (const column of CROSSHEAD_COLUMNS) {
        const key = `M_${column.id}`;
        if (column.type === 'formula') expect({ row, key, present: key in cells }).toEqual({ row, key, present: true });
        expect({ row, key, cell: cells[key] }).toEqual({ row, key, cell: cert.rowResults[row][key] });
      }
    });
  });

  it('every summary field: exactly the current template value', () => {
    expect(Object.keys(rev2.summary).sort()).toEqual(['CLS', 'CLSN', 'LL', 'LLW', 'T3W']);
    expect(rev2.summary).toEqual(cert.summary);
  });

  it('the six original blocks: exactly the current template texts', () => {
    for (const variation of [{}, { temperatures: [26.4, 26.5, 26.4, 26.5, 26.4, 26.5, 25.0, 25.1, 25.1, 25.2, 25.2, 25.6] }]) {
      const rev2Texts = evaluate(CROSSHEAD_REV2_TEMPLATE, current, variation).texts ?? {};
      const certTexts = evaluate(CROSSHEAD_CERT_TEMPLATE, current, variation).texts ?? {};
      expect(Object.keys(certTexts)).toEqual(ORIGINAL_BLOCK_IDS);
      for (const id of ORIGINAL_BLOCK_IDS) {
        expect({ id, block: rev2Texts[id] }).toEqual({ id, block: certTexts[id] });
      }
    }
  });
});

// ── d. The new columns ──────────────────────────────────────────────────────

describe.each(DIRECTIONS)('d. the new columns, the same inputs, direction %s', (current) => {
  const result = recalc(CROSSHEAD_REV2_TEMPLATE, current);

  it('RESM = 0.01 on every row', () => {
    SPEC_INPUTS.forEach(([a], row) => expect({ a, RESM: value(result, row, 'RESM') }).toEqual({ a, RESM: 0.01 }));
  });

  it('SD = the Excel Uncertainty Budget B15:B25, |difference| <= 1e-12', () => {
    expect(EXCEL_SD.map(([a]) => a)).toEqual(SPEC_INPUTS.map(([a]) => a));
    EXCEL_SD.forEach(([a, excel], row) => {
      const sd = value(result, row, 'SD');
      expect(typeof sd, `A=${a}`).toBe('number');
      expect(Math.abs((sd as number) - excel), `A=${a}: app ${sd}, Excel ${excel}`).toBeLessThanOrEqual(1e-12);
    });
  });

  it('SD / SQRT(3) = USD within 1e-15 on every row', () => {
    SPEC_INPUTS.forEach(([a], row) => {
      const sd = value(result, row, 'SD') as number;
      const usd = value(result, row, 'USD') as number;
      expect(Math.abs(sd / Math.sqrt(3) - usd), `A=${a}`).toBeLessThanOrEqual(1e-15);
    });
  });
});

// ── e. The new blocks ───────────────────────────────────────────────────────

describe('e. the new blocks', () => {
  const VARIED = [26.4, 26.5, 26.4, 26.5, 26.4, 26.5, 25.0, 25.1, 25.1, 25.2, 25.2, 25.6];
  const ASCENDING = { DTS1: '26.4', DTE1: '26.5', DTS2: '26.4', DTE2: '26.5', DTS3: '26.4', DTE3: '26.5' };
  // "25.0" keeps its zero.
  const DESCENDING = { DTS1: '25.0', DTE1: '25.1', DTS2: '25.1', DTE2: '25.2', DTS3: '25.2', DTE3: '25.6' };

  it.each(DIRECTIONS)('rounds 1-12 all 26.4: every new block "26.4", direction %s', (current) => {
    expect(pick(textsOf(current), NEW_BLOCK_IDS)).toEqual(Object.fromEntries(NEW_BLOCK_IDS.map((id) => [id, '26.4'])));
  });

  it('rounds 1-6 = 26.4, 26.5, …; rounds 7-12 = 25.0, 25.1, …: Ascending reads 1-6', () => {
    expect(pick(textsOf('AS', { temperatures: VARIED }), NEW_BLOCK_IDS)).toEqual(ASCENDING);
  });

  it('the same rounds: Descending reads 7-12', () => {
    expect(pick(textsOf('DS', { temperatures: VARIED }), NEW_BLOCK_IDS)).toEqual(DESCENDING);
  });

  it('only Ascending ticked, rounds 7-12 not recorded: Ascending as above, nothing unresolved', () => {
    const texts = textsOf('AS', { temperatures: VARIED, ticked: { DES: false }, leaveOut: [7, 8, 9, 10, 11, 12] });
    expect(pick(texts, NEW_BLOCK_IDS)).toEqual(ASCENDING);
  });

  it('only Descending ticked, rounds 1-6 not recorded: Descending as above, nothing unresolved', () => {
    const texts = textsOf('DS', { temperatures: VARIED, ticked: { ASC: false }, leaveOut: [1, 2, 3, 4, 5, 6] });
    expect(pick(texts, NEW_BLOCK_IDS)).toEqual(DESCENDING);
  });
});

// ── f. The import script's document ─────────────────────────────────────────

describe('f. buildTemplateDocument', () => {
  it('the Rev.2 name, 39 section-M columns ending RESM, SD, 12 report blocks, 12 environment rounds', () => {
    const doc = buildTemplateDocument(CROSSHEAD_REV2_TEMPLATE, 'eqt', 'uid', () => 'ts');
    expect(doc.name).toBe('Crosshead Displacement ASTM E2309 Rev.2');
    expect(doc.sections).toHaveLength(1);
    expect(doc.sections[0].columns).toHaveLength(39);
    expect(doc.sections[0].columns.slice(-2).map((column: { id: string }) => column.id)).toEqual(['RESM', 'SD']);
    expect(doc.reportBlocks).toHaveLength(12);
    expect(doc.reportBlocks.map((block: { id: string }) => block.id)).toEqual(BLOCK_IDS);
    expect(doc.environmentRounds).toHaveLength(12);
    expect(doc.roundCount).toBe(12);
  });
});

// ── Last: the evaluations above changed neither base template ──────────────

describe('after every evaluation', () => {
  it('CROSSHEAD_TEMPLATE and CROSSHEAD_CERT_TEMPLATE equal their copies taken at load', () => {
    expect(CROSSHEAD_TEMPLATE).toEqual(BASE_AT_LOAD);
    expect(CROSSHEAD_CERT_TEMPLATE).toEqual(CERT_AT_LOAD);
  });
});
```
