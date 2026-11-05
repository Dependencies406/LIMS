# Phase 61B — Result: Manufacturer column, "None" for mm in the data record

Date: 2026-10-24 · Branch `feature/trace-ui` · last commit `b0a48b8` · nothing committed, pushed or deployed.
61A's uncommitted changes were left as they were.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch          → * feature/trace-ui   (others: feature/analysis-module, feature/calculation-trace,
                       feature/ci-test-gate, feature/data-recorder, master,
                       recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list   → C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]   (the only worktree)
git status          → 11 modified files (61A) + untracked 61A/60 docs and phase61aDisplacementStandards.test.ts
node.exe processes  → 3600, 16736: "C:\Program Files\nodejs\node.exe" ...\npx-cli.js -y @modelcontextprotocol/server-pdf --stdio
                       28696, 9840: "node" C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js --stdio
```
No dev server was running. Nothing runs from LIMS-New-Backup. All work went into C:\Users\seela\Desktop\LIMS-New.

## 2. Task 1 — Gate

- `npm test` (before any edit): **234 files / 4034 tests; 4033 passed, 1 failed by timeout**
  (`phase54c3ForceDataRecordPdfTemplate.test.ts` › "10 pages; each page prints exactly the Excel text…",
  "Test timed out in 5000ms" — no assertion failed). The same file run alone: 52/52 passed.
  So it was the machine's load, not the code. See §6, item 1.
- `npx tsc --noEmit`: clean (exit 0).
- Anchors: all found where the prompt says (file sizes identical: 17,930 / 6,263 / 31,340 / 150,798 / 39,017 B).
  renderStandardsTable.ts :37-43, :46, :54, :70-90, :93-95, :157-196, :181-185 (ruling comment :183), :427-479,
  :437-440, :442-478; certificateStandards.ts :20-27, :32-35, :111-121, :123-137, :143-159; forceUnits.ts :38-40;
  types.ts :551-567, :566; ElementPropertiesPanel.tsx :2651, select :2718-2733; PdfTemplateBuilderCanvas.tsx :93-127, :788-789.
- `git grep -n "columnsLayout" -- src scripts` (excluding __tests__):
  ```
  scripts/createForceDataRecordPdfTemplate.ts:521
  src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx:2726, :2727
  src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx:93, :95, :789
  src/modules/pdf-template-builder/types.ts:566
  src/services/pdf-renderers/renderStandardsTable.ts:21, :437
  ```
  Only the allowed files. No place copies standards-table fields one by one.
- Whole-line `toEqual` of a CertificateStandardLine built from a snapshot/instrument WITH a manufacturer: **none**.
  `phase49hCertificateStandards.test.ts` has an `equipment()` fixture with `manufacturer: 'Acme'` (:62), but it is used
  only with `toStandardSnapshot`, never with `certificateStandardsList`. `snap()` (:97), `instrument()` (:117),
  `seedStandard` (:355) and `seedThermometer` (:385) have no manufacturer.

## 3. Test counts

| Run | Files | Tests | Result |
|---|---|---|---|
| Before (default 5 s timeout) | 234 | 4034 | 4033 pass, 1 timeout (passes alone) |
| After, run 1 (tsc running at the same time) | 236 | 4057 | 4052 pass, 5 timeouts + 1 vitest worker RPC timeout; both files pass alone (54/54) |
| After, run 2 (nothing else running) | 236 | 4057 | 4056 pass, 1 timeout (`phase49hEquipmentTraceability.test.tsx`, passed alone just before) |
| After, `npx vitest run --testTimeout=30000` | **236** | **4057** | **all pass** |

Every failure in every run was "Test timed out in 5000ms", each run hit a different test, and each of those
files passes on its own. No existing test was edited. New: 2 files, 23 tests (16 + 7).

- `npx tsc --noEmit`: clean (before and after).
- `npm run build`: built in 37.8 s, exit 0 (only the existing ">500 kB chunk" warning).

## 4. Files changed

| File | Reason |
|---|---|
| `src/services/certificateStandards.ts` | `manufacturer?` on `CertificateStandardLine`; `instrumentLine` / `deviceLine` write it only when the trimmed value is non-empty (device: first snapshot in equation-id order). |
| `src/modules/pdf-template-builder/types.ts` | `showManufacturer?: boolean` on `StandardsTableElement` + one doc-comment line. |
| `src/services/pdf-renderers/renderStandardsTable.ts` | `STANDARDS_TABLE_MANUFACTURER_HEADERS`, `STANDARDS_TABLE_MANUFACTURER_PERCENTS` [22,16,18,16,12,16], `standardsTableManufacturerCells`; certificate path picks headers/widths/cells by `showManufacturer === true` (drawing code shared and unchanged); data record: a length output unit (`isLengthUnit`) prints "None". |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` | "Manufacturer column (ASTM E2309)" checkbox under "Column layout", Certificate layout only; ticked → `true`, unticked → `undefined`. Select unchanged. |
| `src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx` | `StandardsTablePreview` takes `showManufacturer`; certificate + on → six headers at their percents. |
| `src/services/pdf-renderers/__tests__/phase61bStandardsManufacturer.test.ts` | New: lines, six-column cells, drawing (absent/false = identical calls for a record that HAS manufacturers), data-record "None". |
| `src/modules/pdf-template-builder/components/__tests__/phase61bManufacturerControl.test.tsx` | New: panel checkbox show/hide/write, select still two options, canvas headers. |
| `docs/PHASE_61B_RESULT.md` | This report. |

No Force template, fixture, PDF script, record or certificate changed. No script was run against Firestore.
`showManufacturer` is set nowhere in data.

## 5. Docs moved

None. The docs root holds only CROSSHEAD_E2309_SPEC.md, FORMULA_REFERENCE.md, PHASE_61_STATUS.md and this
phase's files, which the prompt says to leave.

## 6. Statements in the prompt found wrong or incomplete

1. **"Baseline after 61A: 234 test files, 4034 tests, all pass."** Not reproducible on this machine with the default
   5 s timeout: the full run times out 1–5 random heavy tests (PDF renders, page tests), a different one each run.
   All pass with `--testTimeout=30000` and when each file runs alone. The counts (234 / 4034) are right.
2. **"Done when" step 1 has an order gap.** If the owner ticks the box and THEN switches the layout to Data record,
   the checkbox disappears but `showManufacturer: true` stays on the element. The data record ignores it, but switching
   back to Certificate shows it ticked, and saving at that point would store it. The safe order is: untick first, then
   switch layout (or close without saving). The prompt said not to change the select, so it does not clear the key.
3. Minor line anchors (not material): the data-record goldens are at `phase54c1StandardsDataRecord.test.ts:123-129`
   and the Unit Conversion block at :165-192 (prompt: :125-127, :179-192). `seedThermometer` starts at :385 (prompt :386).
4. Not mentioned in the prompt: phase49h's `equipment()` fixture HAS a manufacturer (§2). It does not reach any
   whole-line comparison, so it is harmless.

## 7. How to check by eye (owner, on the dev server)

1. PDF Template Builder → open any certificate template → click the Reference Standards element.
   Under "Column layout" (Certificate) there is a checkbox **"Manufacturer column (ASTM E2309)"**.
2. Tick it: the box on the canvas shows six headers, Manufacturer second. Untick it: back to five.
3. Switch Column layout to "Data record (RawData)": the checkbox disappears. **Untick before switching** (see §6, item 2).
4. **Do not save the Force template with it ticked.** Close without saving, or untick first.
5. A Force certificate preview looks exactly as before (no Manufacturer column).
