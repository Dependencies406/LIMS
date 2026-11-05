# Phase 61B — Reference Standards: Manufacturer column, "None" for mm in the data record

## Model and effort
**Claude Opus 5.5 · Effort: High**
Small edits, but to the one renderer that prints the Reference Standards table on EVERY Force
certificate and data record. The hard part is keeping Force output byte-identical: the new column is
behind a new optional element setting, absent = exactly today. STOP rather than work around it if:
any EXISTING test fails or would need editing; `npx tsc --noEmit` reports an error in a file not named
below; or Task 1 finds a place that copies standards-table element fields one by one.

## Context for a fresh session
Governing documents: `docs/CROSSHEAD_E2309_SPEC.md` §7 ("Standards table adds Manufacturer (ASTM
15.1.5)") and §10; `docs/completed/PHASE_60_RESULT.md` item F and the split in §3;
`docs/completed/PHASE_61A_RESULT.md` (manufacturer now frozen in both snapshots at commit).
Baseline after 61A: **234 test files, 4034 tests, all pass**. Branch `feature/trace-ui`, last commit
`b0a48b8`; 61A's changes are UNCOMMITTED in the working tree — that is expected, leave them alone.

**Problem.**
1. ASTM E2309 15.1.5 needs the manufacturer of each verification device on the Crosshead
   certificate. The record now freezes it (61A), but the certificate's Reference Standards table has
   fixed columns and no Manufacturer.
2. In the data record layout, "Unit Conversion Used" prints `<outputUnit> → <reportingUnit>`. A
   displacement standard (output mm, no reporting unit) would print "mm → -", which is meaningless.

**Owner decisions (2026-10-24).**
- Manufacturer column goes straight after Standard Name:
  Standard Name | Manufacturer | Calibrated Range | Serial Number | Due Date | Traceability.
- It prints on EVERY line, the thermometer included. No manufacturer frozen (blank on the equipment,
  or a record committed before 61A) prints "-", like every other blank cell.
- Force certificates and data records must not change. The column appears only where a template
  author switches it on.

**Planner's design decision (deviates from Phase 60 §1 F).** Phase 60 proposed a third
`columnsLayout` value. That would break an existing test: `phase54c1BuilderControls.test.tsx:181-184`
asserts the "Column layout" select has exactly two options. So instead: a new optional boolean
`showManufacturer?: boolean` on `StandardsTableElement`, used only by the certificate layout, set by a
checkbox shown under "Column layout" only when the layout is Certificate. Absent/false = today.

**Verified anchors (read by planner 2026-10-24 from C:\Users\seela\Desktop\LIMS-New). Locate each by
CONTENT and report the lines you find.**
- `src/services/pdf-renderers/renderStandardsTable.ts` (17,930 B): `STANDARDS_TABLE_HEADERS` :37-43;
  `STANDARDS_TABLE_COLUMN_PERCENTS` [28,20,18,16,18] :46; `MISSING = '-'` :54;
  `standardsTableCells` :70-90; `columnWidths` :93-95; data-record `dataRecordStandardsTableCells`
  :157-196, the unit-conversion branch :181-185 (owner ruling comment :183);
  `renderStandardsTable` :427-479 — `dataRecord` branch :437-440, certificate path :442-478.
- `src/services/certificateStandards.ts` (6,263 B, edited by 61A): `CertificateStandardLine` :20-27;
  `textOrMissing` :32-35; `instrumentLine` :111-121; `deviceLine` :123-137 (takes `first` snapshot in
  equation-id order); `certificateStandardsList` :143-159.
- `src/services/forceUnits.ts`: `isLengthUnit` :38-40 (61A).
- `src/modules/pdf-template-builder/types.ts` (31,340 B): `StandardsTableElement` :551-567,
  `columnsLayout?: 'certificate' | 'dataRecord'` :566, doc comment above :533-549.
- `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` (150,798 B): standards-table
  block starts :2651; "Column layout" select :2718-2733 (writes `undefined` for Certificate).
- `src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx` (39,017 B):
  `StandardsTablePreview` :93-127 (picks headers/percents by layout); used at :788-789.
- Whole-line comparisons that must keep passing unedited:
  `src/services/__tests__/phase49hCertificateStandards.test.ts:162-180` and `:474-491`
  (`certificateStandardsList(...)` `toEqual`). Their standard and thermometer fixtures have NO
  manufacturer (`seedStandard` :355-368, `seedThermometer` :386-397, `snap()` / `instrument()`
  helpers). So a `manufacturer` key added to a line ONLY when one is frozen keeps them green.
- Data-record goldens: `src/services/pdf-renderers/__tests__/phase54c1StandardsDataRecord.test.ts`
  :125-127, :179-192 (force units only; must stay green).
- Test patterns to copy: `phase54c1StandardsDataRecord.test.ts` (mocks :20-32, fake jsPDF) and
  `src/modules/pdf-template-builder/components/__tests__/phase54c1BuilderControls.test.tsx`
  (panel + canvas preview helpers :158-215).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_61B_PROMPT_STANDARDS_MANUFACTURER.md — this file (anchors are in its Context)
  - the five source files named in Context, ONLY around the anchors given
  - the two test files named under "Test patterns to copy"
Do not survey anything else. Do not redraw the map; this prompt supplies it.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub or any cloud
copy. Do not commit, do not push, do not deploy; do not require a clean tree.
61A's uncommitted changes are expected in git status; do not touch them.

## Task 1 — Gate (nothing else starts until this passes)
1. `npm test` — record files / tests / pass (expect 234 / 4034 / all).
2. `npx tsc --noEmit` — record result.
3. Confirm the anchors in Context. If any is materially different, STOP and report.
4. Run (excluding __tests__): `git grep -n "columnsLayout" -- src scripts`
   Every hit must be one of: types.ts, ElementPropertiesPanel.tsx, PdfTemplateBuilderCanvas.tsx,
   renderStandardsTable.ts, scripts/createForceDataRecordPdfTemplate.ts:521. If any other place
   copies standards-table fields one by one (so a new key would be dropped on save/load/duplicate),
   STOP and report it.
5. Among existing tests, find any that compares a whole CertificateStandardLine (`toEqual`) built
   from a snapshot or instrument that HAS a manufacturer. If one exists, Task 2 would break it:
   STOP and report the test name; do not edit it.

## Task 2 — Manufacturer on the standards line
- `certificateStandards.ts`: add `manufacturer?: string` to `CertificateStandardLine` (comment:
  Phase 61B, ASTM E2309 15.1.5; absent when nothing was frozen).
- `instrumentLine`: from `instrument.manufacturer`; `deviceLine`: from `first.manufacturer`.
  Write the key ONLY when the trimmed value is non-empty (same spread pattern as `dueDate`).
  Every other key and the line order stay exactly as they are.

## Task 3 — Certificate layout with Manufacturer (opt-in)
- `types.ts` `StandardsTableElement`: add `showManufacturer?: boolean` with a comment: Phase 61B,
  certificate layout only; adds Manufacturer after Standard Name; absent/false = the five columns
  as before; ignored by 'dataRecord'. Update the doc comment above the interface in one line.
- `renderStandardsTable.ts`:
  - new exported `STANDARDS_TABLE_MANUFACTURER_HEADERS` =
    ['Standard Name','Manufacturer','Calibrated Range','Serial Number','Due Date','Traceability']
    and `STANDARDS_TABLE_MANUFACTURER_PERCENTS` = [22,16,18,16,12,16] (sum 100).
  - new exported `standardsTableManufacturerCells(record, formatDate)`: same as
    `standardsTableCells` but with `line.manufacturer ?? MISSING` as the second cell, padding rows
    of six empty strings, same "more than six" refusal.
  - in the certificate path of `renderStandardsTable`: when `element.showManufacturer === true`,
    use the new headers, percents and cells; otherwise the existing constants, `columnWidths` and
    `standardsTableCells` exactly as today. The drawing code itself (rects, `drawCellText`, row
    height, used-line count) is shared and must not change.
  - Do NOT change `standardsTableCells`, `STANDARDS_TABLE_HEADERS`,
    `STANDARDS_TABLE_COLUMN_PERCENTS` or anything in the dataRecord path except Task 4.
- `ElementPropertiesPanel.tsx`: directly under the "Column layout" select, and only when the
  layout is Certificate (absent or 'certificate'), a checkbox labelled
  "Manufacturer column (ASTM E2309)", id/htmlFor unique per element like the select's, checked =
  `showManufacturer === true`; ticking writes `{ showManufacturer: true }`, unticking writes
  `{ showManufacturer: undefined }`. The select and its two options stay byte-identical.
- `PdfTemplateBuilderCanvas.tsx`: `StandardsTablePreview` takes `showManufacturer` too; in the
  certificate layout with it true, show the six manufacturer headers at their percents. Pass it
  at :789. Data record layout unchanged.

## Task 4 — Data record: "None" for a length unit
- `dataRecordStandardsTableCells`: when the standard's output unit `isLengthUnit` (import from
  `../forceUnits`), "Unit Conversion Used" is 'None', whatever reporting unit is known.
  Every other unit follows the existing rule unchanged (including "kgF → -").
  Add a one-line comment (Phase 61B, displacement standards have no conversion).

## Task 5 — Tests (new file only)
Create `src/services/pdf-renderers/__tests__/phase61bStandardsManufacturer.test.ts` (and, if the
panel/canvas tests need a .tsx, `src/modules/pdf-template-builder/components/__tests__/phase61bManufacturerControl.test.tsx`).
At least:
  - certificateStandardsList: manufacturer on the thermometer line and the device line when frozen;
    key ABSENT when blank, whitespace or never frozen; other keys identical.
  - standardsTableManufacturerCells: six columns, manufacturer second, "-" when absent, padding rows,
    refusal above six.
  - renderStandardsTable with the fake jsPDF: element WITHOUT showManufacturer (and with false)
    draws exactly the same calls as before for a record whose snapshots HAVE a manufacturer (prove
    the Force path ignores it); with true, six header texts in the new order.
  - dataRecordStandardsTableCells: an mm standard prints 'None' with no reporting unit AND with a
    reporting unit 'kN'; a kgF standard with no reporting unit still prints 'kgF → -'.
  - Panel: checkbox shown for Certificate, hidden for Data record; tick/untick writes true/undefined;
    the select still has its two options. Canvas: six headers with it true, five without.
Run `npm test`, `npx tsc --noEmit`, `npm run build`.

## Task 6 — Report
Write docs/PHASE_61B_RESULT.md containing: pre-work output; Task 1 grep list; test counts before
and after (files / tests / pass); tsc and build results; every file changed with a one-line
reason; any statement in this prompt found wrong; and a short "How to check by eye" list for the
owner (see Done when). Then move any finished phase files still in docs/ root into docs/completed/
(leave CROSSHEAD_E2309_SPEC.md, FORMULA_REFERENCE.md, PHASE_61_STATUS.md and this phase's files).

## Constraints
  - Touch ONLY the files named above plus the new test file(s). Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change any Force template, fixture, PDF script, record or certificate, and do not run
    any create/import script against Firestore. Do NOT set showManufacturer anywhere in data.
  - Do NOT add a third option to the "Column layout" select.
  - Do NOT add Manufacturer to the data record layout.
  - Do NOT change the Calibrated Range text, the equation column, or the line order.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_61B_RESULT.md` shows all old tests passing unedited plus the new ones, tsc and build
clean, only the named files changed. And the owner sees, on the dev server:
1. PDF Template Builder → any certificate template → click the Reference Standards element →
   under "Column layout" (Certificate) there is a checkbox "Manufacturer column (ASTM E2309)".
   Tick it: the box on the canvas shows six headers with Manufacturer second. Untick it: back to
   five. Switch the layout to Data record: the checkbox disappears.
   **Do not save the Force template with it ticked** — close without saving, or untick first.
2. A Force certificate preview looks exactly as before.
