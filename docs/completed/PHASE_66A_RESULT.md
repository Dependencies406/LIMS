# Phase 66A — Record Chart: RESULT

Built 2026-10-26 by Claude Code (Opus 5.5) on `C:\Users\seela\Desktop\LIMS-New`, branch `feature/trace-ui`.
Nothing committed, stashed, reset or switched. Nothing run against Firestore. No Force or Crosshead template,
script or fixture edited, re-run or re-created.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Output |
|---|---|
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]` |
| `git status` | 86 lines (the owner's uncommitted work, as expected) |
| node processes | dev server `npm run dev` (PID 9232) → `node "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (PID 21844); the rest are `@modelcontextprotocol/server-pdf` (npx cache). Nothing runs from LIMS-New-Backup. |

Baseline: `npx vitest run --testTimeout=60000` → **252 files / 4439 tests passed, 0 failed, exit 0** (no flake this run).

## 2. Task 1 — Gate

### a. Anchors (lines found before any edit)

| Anchor | Prompt | Found |
|---|---|---|
| types.ts size | 850 lines, 32,553 B | 850 lines, 32,553 B |
| `PdfElementType` | :11-23 | :11-23 (includes 'chart') |
| `PdfElement` | :41-71 | :41-71 (`directionRule?`, `[key: string]: any`) |
| `ChartElement` | :204-216 | :204-216 |
| `RecordTableElement` | :414 | :414 (`recorderTemplateId?` :426, `directionId?` :436) |
| pdfTemplateRenderer.ts | 3681 lines | 3681 lines |
| `applyContentFont` | :335 | :335 |
| `getPaginationMode` | :350-364 | :350-364 (chart → static) |
| `renderElement` switch | :664-705 | function :663, `switch` :669-711 |
| chart case | :686-688 | :686-688, `renderChartElement(pdf, element as ChartElement)` without jobData |
| `renderChartElement` | :1245-1261 | doc comment :1245-1248, function :1249-1261 (grey box + centred title) |
| record table draw | :1462-1468 | :1462-1469, call at :1468 |
| renderRecordTable.ts | 1421 lines | 1421 lines (CRLF) |
| imports | :11, :12 | `resolveColumnUnitMap` :11, `convertColumnDisplayValue` :12 |
| `getRecordTableColumns` | :145-185 | :145-185 |
| `recordTableSource` | :207-222 | :207-222 |
| `formatRecordValueForPdf` | :289-345, conversion :300-315 | :289, conversion branch :300-315 (`typeof value === 'number'` required) |
| `applyRecordTableFont` | :712-720 | :712-720 |
| `renderRecordTable` | :1110, reads :1117-1135 | :1110; record/template :1117-1119, conversionRules :1134 |
| `excelFixedText` | :33 | :33 |
| `prepareRecordDataContext` | :85-115 | :85; `recordTemplate` :87/:90, `conversionRules` :100, read :110, returned :112-114 |
| `removeUndefined` | :76-95 | :79-97 (comment :75-78) |
| addPanelCatalog.ts | 290 lines | 290 lines; `AddPanelItem` :27-34; 'record' :205-214, Approver block :212; `buildAddPanelPayload` :242, `standardsTable` case :286 (last) |
| `handleElementAdd` | :611-640 | :611; a ready element taken as given at :641 (`newElement = type as PdfElement`) |
| ElementPropertiesPanel.tsx | 3216 lines | 3216 lines; record-table panel :1605, `templateDirections` :1610-1611; Text Font :934-944; old chart panel :2419-2522 |
| jspdf | ^4.2.1 | package 4.2.1; `setLineDashPattern(dashArray, dashPhase)` :914; `angle?` :558 |
| 48H modal test | :222-232 | `describe` :222, `it` :223-232 |
| 48H renderer test | :112-122 | :112-122 |
| 50E test | :30-58 | :30-58 |
| 65B harness | :231-345 | characters :230-239, record :244-403 (`committedDirection` :287, `AS` :329, `goldenRecord` :338-403) |

### b. jsPDF calls used (node_modules/jspdf/types/index.d.ts)
`line(x1, y1, x2, y2, style?)` :804; `lines(lines, x, y, scale?, style?, closed?)` :811 (diamond, style 'F');
`rect(x, y, w, h, style?)` :855 ('S' border, 'F' square); `triangle(x1..y3, style?)` :931 ('F');
`setLineDashPattern(dashArray: number[], dashPhase: number)` :914; `setLineWidth` :918; `setDrawColor` :900;
`setFillColor` :904; `getLineWidth` :797, `getDrawColor` :788, `getFillColor` :790, `getTextColor` :802;
`getTextWidth` :1021; text option `angle?: number | Matrix` :558. Dash and rotated text are available.

### c. `series` / saved charts
- `grep -rnE "\bseries\b" src scripts`: no chart element carries `series` (hits are certificate-number series, a
  Lanczos series, Force "decreasing-force series" sentences, Python build scripts).
- `type: 'chart'` in src/scripts: the creators `PdfTemplateBuilderModal.tsx:635` (dataSource default),
  `SpreadsheetSection.tsx:56-68` (old component, hidden from the Add panel), `models/PdfElement.ts:214-222`, the
  type itself `types.ts:205/211`, the old panel `ElementPropertiesPanel.tsx:2514`, and two tests
  (`PdfTemplateBuilderModal.phase48h.test.tsx:78`, `pdfTemplateRenderer.phase48h.test.ts:114`). No JSON fixture holds
  `"type": "chart"`. None has `series` → nothing to stop for.

### d. The harness record (copied 65B `committedDirection`, Rev.2, spec §9 inputs)
`PHASE66A_GATE_1D [{"row":1,"PT":["number",25],"BAVG":["number",25.002106666666666]},{"row":11,"PT":["number",300],"BAVG":["number",299.88266]}]`
— both columns are numbers, M_PT 25 and 300 as expected (kept as the first test of the new file).

### e. Draft preview and final print put the same fields on jobData
`TemplateBasedRecordPdfGenerator.tsx` → `useTemplatePdfWorkflow({ mode: 'record' })` → for every status
`recordTemplatePrintService.generatePdfBlob` (`useTemplatePdfWorkflow.ts:64`) and `validateTemplate` (:103). Both
call `prepareRecordDataContext(record, recordTemplate)` (`recordTemplatePrintService.ts:135`, :146), which returns
`{ record, recordTemplate, conversionRules, company, footer }` (:112-114). A draft differs only in WHICH record goes
in: `calibrationRecordService.buildDraftPreview(getDraft())` (`TemplateBasedRecordPdfGenerator.tsx` handleStart)
replaces `record` before the picker opens; the context fields are the same ones `renderRecordTable` reads
(`jobData.record`, `jobData.recordTemplate`, `jobData.conversionRules`, renderRecordTable.ts :1117-1134).

### f. Which certificate template the preview uses
Nothing chooses it automatically. For a draft (and for committed / reviewed), `handleStart` opens
`TemplateSelectorModal` with `scope="calibrationRecords"`; the user clicks a template by name and that one prints
(`handleTemplateSelect`, `useTemplatePdfWorkflow.ts`). The list is every template that is not archived and whose
scope is 'calibrationRecords', 'global' or unset (`TemplateSelectorModal.tsx:57-62`), filtered by the search box.
There is no match on recorder template or equipment type. Only an Approved / Superseded certificate skips the picker
and prints its locked layout (Phase 50G2, `certificateLayoutService`). `pdfTemplateService.duplicateTemplate`
(`:401-436`) copies elements and pages, keeps `scope`, names the copy "<name> Copy" (then "Copy (1)" …), and the copy
is not archived, so it appears in the picker beside the original.

Owner steps to preview a duplicate (for the "Done when" check):
1. Settings → **PDF Templates**. On the card "Crosshead Displacement ASTM E2309 Certificate" click the **Duplicate
   template** icon (two squares). A card "Crosshead Displacement ASTM E2309 Certificate Copy" appears.
2. On the Copy click **Edit template** (pencil). Go to page 2. Add tab → **Calibration Record → Record Chart**. Drag
   it to the empty area.
3. In "Record Chart Properties": Lines from = "Crosshead Displacement ASTM E2309 Rev.2". **Add line**: Direction
   Ascending, X column "Measurement › Machine reading A (mm) (M_PT)", Y column "Measurement › Average standard
   reading (mm) (M_BAVG)". **Add line** again: Direction Descending, the same X and Y. X axis title "Machine Reading
   (mm)", Y axis title "Verification Apparatus (mm)". Save.
4. Open the Rev.2 test record (status Draft) → **Preview Certificate (Draft)** → in the picker click
   "Crosshead Displacement ASTM E2309 Certificate **Copy**" (type "Copy" in the search box if needed). The chart is on
   page 2.
5. Close, Preview again and pick the ORIGINAL "Crosshead Displacement ASTM E2309 Certificate", and a Force record's
   certificate: both as before.
6. Settings → PDF Templates → the Copy's **Delete template** icon (bin) archives it (Phase 50G1: "Archive this
   template?"; nothing is deleted).
If the test record is no longer a draft the button reads "Print Certificate"; it still opens the picker unless the
record is Approved or Superseded (then it prints its locked layout and the copy cannot be chosen without Change
layout, which is Admin-only and changes that record's layout — do not use it for this check).

## 3. What was built

| File | Change |
|---|---|
| `src/modules/pdf-template-builder/types.ts` | `ChartElement` gains `recorderTemplateId?`, `series?: RecordChartSeries[]`, `font?`, `fontSize?` (each with a comment); new `RecordChartSeries` next to it. Nothing else. |
| `src/services/pdf-renderers/renderRecordChart.ts` (new) | `recordChartLines`, `recordChartAxis`, `renderRecordChart` (Task 3). Rows from `recordTableSource`; values as the table's (`resolveColumnUnitMap`, frozen snapshot, `convertColumnDisplayValue`); axis 1/2/5 × 10^n, ≤ 8 intervals, 0-anchoring rule; drawing with `line`, `lines` 'F', `rect`, `triangle` 'F', `text` (`angle: 90` for the Y title), dash `[3, 2]` / `[1, 1.5]`; dash reset to `[]` and line width + draw / fill / text colours restored in a `finally`. |
| `src/services/pdfTemplateRenderer.ts` | import of `renderRecordChart`; chart case passes `jobData`; `renderChartElement(pdf, element, jobData?)` calls `renderRecordChart` when `Array.isArray(element.series)`, else the old placeholder lines unchanged (a 4-line `if … return` in front of them + 2 doc-comment lines). Nothing else. |
| `src/modules/pdf-template-builder/addPanelCatalog.ts` | header comment line; `{ kind: 'recordChart'; id: 'recordChart'; name: 'Record Chart' }` in the union and as the last 'record' item; `buildAddPanelPayload` case returning the 5.1 element (`chart-<Date.now()>-<random>`). |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` | `RecordChartSeries` type import; in the chart branch, when `Array.isArray(chartEl.series)`, a new "Record Chart Properties" panel (recorder template, Lines with Direction / X / Y / Legend / Remove, Add line, Title, X/Y axis titles, Font (+ the current font when it is not one of the three), Font Size, X/Y position, `LockedDimensions`, the same pagination controls as the old panel). The old chart panel follows unchanged. |
| `src/services/__tests__/phase66aRecordChart.test.ts` (new) | 29 tests: gate 1d, tests 1-7. |
| `src/modules/pdf-template-builder/components/__tests__/phase66aRecordChartPanel.test.tsx` (new) | 7 tests: 8 and 9. |
| `src/components/__tests__/PdfTemplateBuilderModal.phase48h.test.tsx` | R1 only (diff below). |
| `src/modules/pdf-template-builder/__tests__/phase50eAddPanelItems.test.ts` | R2 only (diff below). |
| `docs/PHASE_66A_RESULT.md` | this file. |
| `docs/PHASE_65B_STATUS.md` | the 66A row's State only. |

Not touched: renderRecordTable.ts, `formatRecordValueForPdf`, pagination / measuring / missing-data code,
`models/PdfElement.ts`, the canvas, Layers, any template, script or fixture.

### R1 and R2 diffs (in full)

```diff
--- a/src/components/__tests__/PdfTemplateBuilderModal.phase48h.test.tsx
+++ b/src/components/__tests__/PdfTemplateBuilderModal.phase48h.test.tsx
@@ -220,14 +220,18 @@ describe('Phase 48H — Layers: the top row is the element on top', () => {
 });
 
 describe('Phase 48H — Chart hidden from the Add panel only', () => {
-  it('the catalogue and the Add panel have no Chart item; searching "chart" finds nothing', () => {
+  it('no basic Chart item; the only "chart" item is Record Chart (Phase 66A); searching "chart" finds only it', () => {
     const all = ADD_PANEL_CATEGORIES.flatMap((c) => c.items);
     expect(all.some((i) => i.kind === 'basic' && i.type === 'chart')).toBe(false);
-    expect(all.some((i) => i.name.toLowerCase().includes('chart'))).toBe(false);
+    expect(all.some((i) => i.name === 'Chart')).toBe(false);
+    const chartItems = ADD_PANEL_CATEGORIES.flatMap((c) =>
+      c.items.filter((i) => i.name.toLowerCase().includes('chart')).map((i) => ({ category: c.id, kind: i.kind, name: i.name })));
+    expect(chartItems).toEqual([{ category: 'record', kind: 'recordChart', name: 'Record Chart' }]);
 
     const { container } = render(<AddElementPanel onAdd={vi.fn()} />);
     fireEvent.change(screen.getByLabelText('Search elements'), { target: { value: 'chart' } });
-    expect(container.querySelectorAll('[data-category-id]')).toHaveLength(0);
+    expect(Array.from(container.querySelectorAll('[data-category-id]')).map((b) => b.getAttribute('data-category-id'))).toEqual(['record']);
+    expect(screen.getByTitle('Add Record Chart')).toBeTruthy();
     expect(screen.queryByTitle('Add Chart')).toBeNull();
   });
 
--- a/src/modules/pdf-template-builder/__tests__/phase50eAddPanelItems.test.ts
+++ b/src/modules/pdf-template-builder/__tests__/phase50eAddPanelItems.test.ts
@@ -41,11 +41,12 @@ describe('Phase 50E — the Calibration Record category', () => {
       'Approver Name',
       'Approver Position',
       'Approver Signed Date',
+      'Record Chart',
     ]);
   });
 
   it('every new item builds an element, each with a fresh id', () => {
-    const names = items.slice(2).map((i) => i.name);
+    const names = items.slice(2, 11).map((i) => i.name);
     expect(names).toHaveLength(9);
     for (const name of names) {
       const item = items.find((i) => i.name === name)!;
```

`pdfTemplateRenderer.phase48h.test.ts` (the placeholder test) is unchanged and green.

## 4. Test counts, tsc, build

| Run | Result | Exit |
|---|---|---|
| Baseline `npx vitest run --testTimeout=60000` | 252 files / 4439 tests passed | 0 |
| After `npx vitest run --testTimeout=60000` | **254 files / 4475 tests passed**, 0 failed (+2 files, +36 tests = 29 + 7, the new files only) | 0 |
| `npx tsc --noEmit` | no errors | 0 |
| Scratch tsconfig (the 2 new test files; outside the repo, extends the project's, `include`/`exclude` []) | no errors; `--listFilesOnly` lists both new tests, renderRecordChart.ts and the Rev.2 fixture | 0 |
| `npm run build` (`vite build`) | built in 28.46 s (the usual chunk-size warning only) | 0 |

Run one after another, never together. No flake in either suite run. Both runs print the same 108 "Error…" console
lines, all from existing tests that exercise refusals on purpose. Files changed in this session (git's change
list, each newer than the baseline log): exactly the 10 in §3 above plus the status row.

## 5. The spec §9 record on the chart

From the copied 65B record (Rev.2, both directions): X = M_PT 25 … 300 → axis **min 0, max 300, step 50**
(ticks 0, 50 … 300, 0 decimals). Y = M_BAVG 25.0021 … 299.8827 (Ascending) → **min 0, max 300, step 50**, the same.
With Descending typed 0.01 higher (as in the test) the Y axis is unchanged.

What it will look like, from the drawing code and the fake-jsPDF test (no real PDF was opened in this session; the owner check in the prompt's "Done when" is the visual check), 400 × 260 pt default box, 9 pt Helvetica: a square-cornered plot with a 0.5 pt black
border, light grey (#bfbfbf, 0.25 pt) gridlines at 50, 100 … 250 on both axes, tick labels "0" … "300" under the
plot and right-aligned to its left, "Machine Reading (mm)" centred under the X labels, "Verification Apparatus
(mm)" rotated up the left side. Ascending: a solid 0.75 pt black line through 11 filled diamonds; Descending: a
dashed (3-2) line through 11 filled squares. Because the machine reading and the average are nearly equal, both
lines run almost on the diagonal from (25, 25) to (300, 300) and overlap at this scale. Below the X title one
centred legend row: "— ◆ Ascending" and "- - ■ Descending". A record with one direction draws its line only, the
legend listing that one.

## 6. What in the prompt turned out wrong or imprecise

1. **3.1 conversion of strings.** The prompt converts any parsed value of a formula + conversionEnabled column, but
   `formatRecordValueForPdf` (:300) converts only when the stored value is a NUMBER; a string there prints
   unconverted. The prompt also says "exactly as formatRecordValueForPdf", so the chart follows the table: a string
   is read with Number() and NOT converted. Test 3 proves the table prints '2500' and the chart plots 2500.
2. **3.3 order of font and normalising.** "applyContentFont … then normalizePdfText as the record table does": the
   record table normalises first and passes the normalised text to the font (renderRecordTable.ts :1265-1272). The
   chart does the same as the table.
3. **Constraint "Do NOT … import … any Force or Crosshead … fixture"** vs Task 6, which builds the record on
   `CROSSHEAD_REV2_TEMPLATE`. Read as: no Firestore import (scripts/importRecorderTemplate.ts). The test reads the
   fixture with an ES `import`, as the 65B test does; the fixture is unchanged.
4. **Owner check column names.** In Rev.2 M_PT is "Machine reading A (mm)" and M_BAVG "Average standard reading
   (mm)" (not "Machine reading" / "Average"); the X/Y lists show "Measurement › Machine reading A (mm) (M_PT)".
5. **Line numbers** moved slightly (table above): `renderElement`'s switch is :669-711, `removeUndefined` :79-97,
   `prepareRecordDataContext` returns at :112-114, the 65B record spans :244-403, the 48H `it` is :223-232. No content differed.
6. Not wrong but worth knowing: `pdfTemplateService` gives every loaded element `repeatOnOverflowPages: true`, so a
   chart on a page whose record table overflows is drawn again on the continuation page, as every static element
   is today. 66B puts the chart on its own page, so this does not arise there.

## 7. Choices made inside the prompt's design

- An X or Y column select also lists "<key> (not in this template)" when the stored key is not in the chosen
  template (as the direction select does), so a stale key stays visible instead of looking blank.
- Changing the recorder template does not clear the lines (the prompt did not ask for it).
- A section without a label shows its id in the column list ("S › A value (S_A)").
- Diamond markers are drawn with one `lines(…, 'F', closed)` call, squares 4 × 4 pt, triangles 5 pt wide.
- If the box is too small to leave a plot area after titles, labels and legend, nothing is drawn (no error).
