# Phase 99D — RESULT: Equipment print buttons use the template picker; old drawing code removed

Date: 2026-12-17 · Branch feature/trace-ui · HEAD 53b74df · nothing staged, nothing committed.

## 1. Pre-work

```
PS> (Get-Location).Path
C:\Users\seela\Desktop\LIMS-New
PS> git branch
  claude/phase-75-email-code-login-5aad3b
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142
PS> git rev-parse --short HEAD
53b74df
PS> git worktree list
C:/Users/seela/Desktop/LIMS-New                                                     53b74df [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
PS> git status --short | Measure-Object -Line
210
PS> Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine
ProcessId   : 4496
CommandLine : "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
ProcessId   : 16400
CommandLine : "node"   "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
PS> netstat -ano | Select-String ":5173"
  TCP    [::1]:5173             [::]:0                 LISTENING       16400
```

- The dev server (PID 16400, port 5173) runs vite from `C:\Users\seela\Desktop\LIMS-New\node_modules\...`: the main
  project folder, the one edited. Nothing runs from LIMS-New-Backup.
- The worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` was left alone.

## 2. Baseline — carried

```
PS> $since = (Get-Item docs\completed\PHASE_99C_CORRECTION_2_RESULT.md).LastWriteTime
since: 12/17/2026 11:15:24
PS> git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | Where-Object { ... -gt $since }
count: 0          (empty list)
```

HEAD is 53b74df and the list is empty, so the suite was not run. Baseline carried from PHASE_99C_CORRECTION_2_RESULT:
**370 files / 6,849 tests, 0 failed; tsc exit 0.**

## 3. Task 1a outputs (verbatim)

`git grep -n "equipmentExportService" -- src scripts functions` (the command as written):

```
src/modules/pdf-template-builder/types.ts:913: * order. Labels of the visible columns are the heads equipmentExportService
src/pages/equipment/EquipmentDashboardPage.tsx:154:      const { generateEquipmentRegisterBytes } = await import('../../services/equipmentExportService');
src/pages/equipment/EquipmentDetailPage.tsx:2965:      const { generateEquipmentDatasheetBytes } = await import('../../services/equipmentExportService');
src/pages/equipment/UsageLogHistoryPage.tsx:85:      const { generateUsageLogReportBytes } = await import('../../services/equipmentExportService');
src/services/companyLogo.ts:20: * equipmentExportService's loadLogoBase64 (not exported), plus two checks it
```

This lists only 5 of the 9 files, because `git grep` searches only tracked files. The two tests, the script and the
renderer are untracked (`git status --short`: `?? scripts/createEquipmentPdfTemplates.ts`,
`?? src/services/__tests__/phase99aEquipmentPdf.test.ts`, `?? src/services/__tests__/phase99cEquipmentTemplates.test.ts`,
`?? src/services/pdf-renderers/renderLabEquipmentTable.ts`). With `--untracked`:

```
PS> git grep -n --untracked "equipmentExportService" -- src scripts functions
scripts/createEquipmentPdfTemplates.ts:3: * Equipment PDFs (src/services/equipmentExportService.ts), for the owner to
src/modules/pdf-template-builder/types.ts:913: * order. Labels of the visible columns are the heads equipmentExportService
src/pages/equipment/EquipmentDashboardPage.tsx:154:      const { generateEquipmentRegisterBytes } = await import('../../services/equipmentExportService');
src/pages/equipment/EquipmentDetailPage.tsx:2965:      const { generateEquipmentDatasheetBytes } = await import('../../services/equipmentExportService');
src/pages/equipment/UsageLogHistoryPage.tsx:85:      const { generateUsageLogReportBytes } = await import('../../services/equipmentExportService');
src/services/__tests__/phase99aEquipmentPdf.test.ts:5: * (equipmentExportService: Equipment Register, Equipment Control Record,
src/services/__tests__/phase99aEquipmentPdf.test.ts:109:} from '../equipmentExportService';
src/services/__tests__/phase99aEquipmentPdf.test.ts:257:// ─── Task 1: values pinned from equipmentExportService (HEAD 53b74df) ────────
src/services/__tests__/phase99cEquipmentTemplates.test.ts:5: * (equipmentExportService: Equipment Register, Equipment Control Record,
src/services/__tests__/phase99cEquipmentTemplates.test.ts:232:} from '../equipmentExportService';
src/services/companyLogo.ts:20: * equipmentExportService's loadLogoBase64 (not exported), plus two checks it
src/services/pdf-renderers/renderLabEquipmentTable.ts:17: * Cell texts are the ones equipmentExportService prints today (pinned in
src/services/pdf-renderers/renderLabEquipmentTable.ts:42:/** Text colours used today by equipmentExportService. */
```

These are exactly the 9 files the Context names (3 pages, 2 tests, 4 comment-only files). No other importer, so no STOP.

```
PS> git diff --stat -- src/services/equipmentExportService.ts
 src/services/equipmentExportService.ts | 18 +++++++++++++++---
 1 file changed, 15 insertions(+), 3 deletions(-)
```

This matches the expected 1 file, +15/−3 (app fix 28, which affects only the old drawing).

## 4. The gate

File: `src/pages/equipment/__tests__/phase99dEquipmentPrintButtons.test.tsx` (6 tests).

Mocking approach: **the page hooks `useEquipment` / `useEquipmentDetail` are mocked directly** (fixed rows, stable
references). firebase is the fake Firestore, as in phase49hEquipmentTraceability, so other services a page touches read
nothing. AuthContext (mutable `isAdmin`), usePermission and useToast (`error` captured) are mocked too.
`pdfTemplateService.getAllTemplates` returns 6 templates: one each of `equipmentRegister`, `equipmentControlRecord` and
`equipmentUsageLog`, one archived `equipmentRegister`, one `jobs`, and one with no scope ("Unassigned Form").
`equipmentTemplatePrintService.generatePdfBlob` resolves `{ blob: new Blob(['x']), missingData: [] }`. `window.open` is
stubbed (`vi.stubGlobal`), and `URL.createObjectURL` returns `blob:phase99d-1`.

Tests:
1. Print Register › Admin, sorted by Name: the picker lists Equipment Register; choosing it prints the rows in the
   on-screen order. Name ascending gives CAL-FRC-002, -003, -001, not the default id order. The test checks
   `generatePdfBlob(T_REGISTER, { kind: 'register', equipment: [EQ_B, EQ_C, EQ_A] })` and
   `window.open('blob:phase99d-1', '_blank')`. The picker shows "Unassigned Form" and none of: the archived template,
   'jobs', the other two Equipment forms.
2. Print Register › non-Admin: no "Print Register" button.
3. Print Register › generatePdfBlob rejects: toast "Failed to generate register PDF", window.open not called. (item d)
4. Print Register › the picker × closes it and calls nothing. (item e)
5. Preview Record › the picker lists Equipment Control Record; choosing it prints
   `{ kind: 'record', equipment: EQ_C, calibrationEvents: [CAL_1, CAL_2] }` (MFT-0363-24, MFT-0356-24).
6. Usage Log Preview PDF › with Date from 2026-02-01, the picker lists Equipment Usage Log; choosing it prints
   `{ kind: 'usageLog', equipment: EQ_C, logs: [LOG_MAR, LOG_FEB], dateFrom: '2026-02-01', dateTo: '' }`. Three logs in
   hook order (newest first); the January one is filtered out on screen.

**Run on today's code (before Tasks 2-4): 1 file failed, 5 failed | 1 passed (6).**

```
× Print Register › Admin, sorted by Name: ...                         → Unable to find an element with the text: Select PDF Template.
✓ Print Register › non-Admin: no "Print Register" button
× Print Register › generatePdfBlob rejects: ...                       → Unable to find an element with the text: Select PDF Template.
× Print Register › the picker × closes it and calls nothing           → Unable to find an element with the text: Select PDF Template.
× Preview Record › picker lists Equipment Control Record; ...         → Unable to find an element with the text: Select PDF Template.
× Usage Log Preview PDF › with Date from 2026-02-01: ...               → Unable to find an element with the text: Select PDF Template.
```

First failure message: `TestingLibraryElementError: Unable to find an element with the text: Select PDF Template.`
(phase99dEquipmentPrintButtons.test.tsx:233, the `picker()` helper). All 5 failures have this one reason. The sort
assertion before the click passed, as did the date filter before the click. The stderr lines "Error getting company
info" in that run come from the old service, which ran in the background when the old buttons were clicked. The
non-Admin test passes on today's code too, because the button was already Admin-only; it pins that this stays so.

**Run after Tasks 2-4: 6 passed (6).** In the same run phase49hEquipmentTraceability (2) and phase63aEquationTexts (2)
also passed. Both render EquipmentDetailPage, which now always renders the picker, and the picker's
`usePermissions()` falls back to the context default outside a provider.

## 5. Per page — lines changed

Line numbers "before" are the working tree at the start of 99D; "after" are the final file.

| File | Before | After | Change |
|---|---|---|---|
| EquipmentDashboardPage.tsx | :10 | :11-12 | + `import { TemplateSelectorModal }`, + `import type { PdfTemplate }` |
| EquipmentDashboardPage.tsx | :152-159 | :154-163 | + `showRegisterPicker` state; `printRegister(template)` closes the picker, dynamic-imports `equipmentTemplatePrintService`, `generatePdfBlob(template, { kind: 'register', equipment: sorted })`; opens the blob as before; catch and toast unchanged |
| EquipmentDashboardPage.tsx | :274 | :278 | button `onClick={() => setShowRegisterPicker(true)}`; still inside `{isAdmin && (...)}`; label, icon and classes unchanged |
| EquipmentDashboardPage.tsx | — | :404-410 | `<TemplateSelectorModal ... onSelect={printRegister} scope="equipmentRegister" />`, no `onCreateNew` |
| EquipmentDetailPage.tsx | :21 | :22-23 | the same two imports |
| EquipmentDetailPage.tsx | :2962-2967 | :2964-2972 | + `showRecordPicker` state; `handlePreviewRecord(template)` closes the picker, keeps `if (!equipment) return;`, `generatePdfBlob(template, { kind: 'record', equipment, calibrationEvents })`; toast unchanged |
| EquipmentDetailPage.tsx | :3053 | :3057 | "Preview Record" `onClick={() => setShowRecordPicker(true)}`; look unchanged |
| EquipmentDetailPage.tsx | — | :3205-3211 | `<TemplateSelectorModal ... scope="equipmentControlRecord" />` inside `EquipmentDetailPage`'s return only |
| UsageLogHistoryPage.tsx | :6 | :7-8 | the same two imports |
| UsageLogHistoryPage.tsx | :81-87 | :83-92 | + `showUsagePicker` state; `previewPdf(template)` closes the picker, keeps the guard and `setExportingPdf(true/false)`, `generatePdfBlob(template, { kind: 'usageLog', equipment, logs: filtered, dateFrom, dateTo })`; toast 'Failed to generate PDF' unchanged |
| UsageLogHistoryPage.tsx | :160 | :164 | "Preview PDF" `onClick={() => setShowUsagePicker(true)}`; disabled state and label unchanged |
| UsageLogHistoryPage.tsx | — | :357-363 | `<TemplateSelectorModal ... scope="equipmentUsageLog" />` |

The CSV exports, form codes, other components in EquipmentDetailPage, TemplateSelectorModal and
equipmentTemplatePrintService were not touched. Hunks of `git diff -U0` for Dashboard and UsageLog are only the ones
above. EquipmentDetailPage's diff against HEAD also holds earlier uncommitted work (app fixes); the 99D hunks are the
last six, all inside `EquipmentDetailPage`, plus the import hunk.

## 6. Task 5 — removal of the old drawing code

### 5a `src/services/__tests__/phase99aEquipmentPdf.test.ts` (870 → 808 lines)
- Removed :105-109, the import of `generateEquipmentRegisterBytes`, `generateEquipmentDatasheetBytes` and
  `generateUsageLogReportBytes` (5 lines).
- Removed :360-415 plus the blank line :416, the whole describe "Phase 99A Task 1 (GATE) — what the old equipment
  PDFs print today" (57 lines).
- **Removed: 5 tests**: "Equipment Register: head and body rows"; "Equipment Control Record: calibration history rows
  and every field"; "Equipment Control Record, all blank: "—" everywhere, no history table, no notes"; "Equipment Usage
  Log: head, body, summary and stats"; "Equipment Usage Log: period with an open end, and no logs".
- The PINNED_* constants and the Tasks 2-5 tests stay unchanged.

### 5b `src/services/__tests__/phase99cEquipmentTemplates.test.ts` (1584 → 1518 lines)
- Removed :228-232, the import of the three functions.
- Removed :719-743 plus the following blank line, the describe "Phase 99C Task 1 (GATE) - today's drawing against the
  Task 2 figures", including its local `gate` helper.
- Removed :1025-1029, `OLD_RUN`.
- Removed :1051-1071, the whole describe "4a - frame and body equal today's, within 0.5 pt, ...".
- In 4b (:1073-1091): removed `resetRecorder();`, `await OLD_RUN[p]();`, `const { head, body } = hoisted.autoTables[0];`,
  the `squash` line, the `expect(squash(...))` line, the head-label loop, and the two comments that described those
  lines ("// A cell may wrap: ..." and "// Every head label is drawn whole."). Kept: `hoisted.companyInfo = COMPANY_4A;`,
  `printForm`, `const drawn = textsOf(...)` (not in the removal list; now unused), the `table` lookup and the style
  `expect`. The describe was renamed to "4b - table style: Sarabun, black text, DD/MM/YYYY". Its 3 tests (er, ecr, eul)
  stay.
- **Removed: 7 tests**: Task 1 gate "Equipment Register (A4 landscape)", "Equipment Control Record (A4 portrait)",
  "Equipment Usage Log (A4 landscape)"; 4a "er", "ecr", "eul", "er without a logo: the company text at x40 (ruling 3),
  no logo drawn".
- The helpers (figures, differences, oldItems, compareWithToday, intendedDifferences, the autoTable recorder) and
  4c-4g / Task 4 setup stay unchanged.

**`git diff --stat` of the two test files is not possible.** Both files are untracked (`??`), so git has no earlier
version to compare with. What was changed is exactly the edits listed above. Each was made as an exact-text
replacement (the 99A describe as a line splice, guarded by checks on its first and last lines), and no other line was
touched.

### 5c
`Remove-Item src\services\equipmentExportService.ts`. `Test-Path` is False afterwards; `git status --short` shows
` D src/services/equipmentExportService.ts` (not staged).

### 5d
```
PS> git grep -n "equipmentExportService" -- src scripts functions
src/modules/pdf-template-builder/types.ts:913: * order. Labels of the visible columns are the heads equipmentExportService
src/services/companyLogo.ts:20: * equipmentExportService's loadLogoBase64 (not exported), plus two checks it
PS> git grep -n --untracked "equipmentExportService" -- src scripts functions
scripts/createEquipmentPdfTemplates.ts:3: * Equipment PDFs (src/services/equipmentExportService.ts), for the owner to
src/modules/pdf-template-builder/types.ts:913: * order. Labels of the visible columns are the heads equipmentExportService
src/services/__tests__/phase99aEquipmentPdf.test.ts:5: * (equipmentExportService: Equipment Register, Equipment Control Record,
src/services/__tests__/phase99aEquipmentPdf.test.ts:252:// ─── Task 1: values pinned from equipmentExportService (HEAD 53b74df) ────────
src/services/__tests__/phase99cEquipmentTemplates.test.ts:5: * (equipmentExportService: Equipment Register, Equipment Control Record,
src/services/companyLogo.ts:20: * equipmentExportService's loadLogoBase64 (not exported), plus two checks it
src/services/pdf-renderers/renderLabEquipmentTable.ts:17: * Cell texts are the ones equipmentExportService prints today (pinned in
src/services/pdf-renderers/renderLabEquipmentTable.ts:42:/** Text colours used today by equipmentExportService. */
```
No importer is left: every hit is a comment. Besides the four comment-only files, the two test files keep comments that
name the old service: the file headers at :5, and the 99A section heading at :252 (was :257). Task 5 allowed removing
only the named blocks, so those comments stay. The comments in the four files were not edited.

## 7. Final checks

| Check | Result |
|---|---|
| `npx vitest run` (whole suite) | **Test Files 371 passed (371) · Tests 6843 passed (6843) · 0 failed**, exit 0 (498.8 s) |
| `npx tsc --noEmit` | exit 0 (no output) |
| `npm run build` | exit 0 (`✓ built in 31.59s`; only the usual "chunks larger than 500 kB" warning plus the note below) |

Arithmetic: 6,849 − 12 removed (5 in 99A + 7 in 99C) + 6 added (gate) = **6,843** ✓. Files: 370 + 1 new gate file =
**371** ✓.

Chunk facts:
- **No chunk named equipmentExportService.** `dist/` has no file whose name contains `equipmentExport`, and no `.js`
  in `dist/assets` contains `generateEquipmentRegisterBytes` or `generateUsageLogReportBytes`.
- **equipmentTemplatePrintService has no chunk of its own.** It is in the main chunk
  **`dist/assets/index-CVP1EERZ.js`, 5,427.03 kB (gzip 1,433.75 kB; 5,427,025 bytes)**, which is the only chunk
  holding its error text "Failed to load equipment data for print.". Vite says why: *"equipmentTemplatePrintService.ts
  is dynamically imported by EquipmentDashboardPage.tsx, EquipmentDetailPage.tsx, UsageLogHistoryPage.tsx but also
  statically imported by src/components/PdfTemplateBuilderPreviewPanel.tsx, dynamic import will not move module into
  another chunk."* The builder's preview panel (99C) already put it in the main bundle, so the dynamic imports in the
  three pages split nothing out. This was not changed: PdfTemplateBuilderPreviewPanel is outside 99D's file list.

## 8. Where this prompt was wrong

1. **Task 1a / 5d `git grep` without `--untracked`.** The command searches tracked files only. Four of the nine files
   (both tests, `scripts/createEquipmentPdfTemplates.ts`, `renderLabEquipmentTable.ts`) are untracked, so the command
   lists 5 files, not the 9 the Context names. The underlying fact holds: with `--untracked` the importer set is
   exactly the one named, so I went on rather than stopping.
2. **5d "must now list only the four comment-only files".** After the removal, the two test files still hold comments
   naming the old service (both headers at :5, the 99A section heading at :252). Task 5 forbids touching them, so with
   `--untracked` 5d lists 6 files (all comments, no importer). Without `--untracked` it lists 2.
3. **Task 7.6 "`git diff --stat` of each" test file.** This is not possible: both files are untracked, with no git base
   to compare with (see 5b).
4. **4b removal list vs "Keep" list.** The list of 4b lines to remove does not name `hoisted.companyInfo = COMPANY_4A;`
   or `const drawn = ...`, and the Keep list does not name them either. I kept both, because the removal list is the
   explicit one; `drawn` is now unused.
5. **Task 6 "the chunk that holds equipmentTemplatePrintService".** No chunk of its own exists: the builder preview
   panel's static import puts it in the main bundle (see section 7).
6. Line numbers: every range given for the pages, the picker, StaffPage, the print service and both test files matched
   the working tree at the start of 99D.
