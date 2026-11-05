# Phase 66A — Record Chart: a PDF chart drawn from a record's rows (generic; Force untouched)

## Model and effort
**Claude Opus 5.5 · Effort: High**
New drawing code inside the PDF renderer that every certificate and data record passes through, plus a new Builder
panel. A wrong point or a wrong axis prints silently on a certificate, so High. The solution shape is settled below.
STOP (do not work around) if: any Task 1 check fails or contradicts this prompt; any existing test other than the two
named in "Owner rulings" fails or would need editing; any Force or Crosshead template's printed output changes in any
way; or the work needs a file not named in Constraints.

## Context for a fresh session
- Status: `docs/PHASE_65B_STATUS.md` (rows 66A/66B). Spec: `docs/CROSSHEAD_E2309_SPEC.md` §10 ("Chart: last phase").
- Audit: `docs/completed/PHASE_60_RESULT.md` §1 row J (the chart element is a placeholder) and §3 row 66.
- Verified by the planner 2026-10-26 on `C:\Users\seela\Desktop\LIMS-New` (branch `feature/trace-ui`).
  Line numbers may have moved: locate each block by its CONTENT and report the lines you actually find.
  - `src/modules/pdf-template-builder/types.ts` (850 lines, 32,553 B): `PdfElementType` :11-23 includes 'chart';
    `PdfElement` :41-71 (has `[key: string]: any`, `directionRule?`); `ChartElement` :204-216 (chartType, title,
    xAxisLabel, yAxisLabel, `dataSource { type:'chart'; key; range? }`, condition); `RecordTableElement` :414
    (`recorderTemplateId?` authoring-only, `directionId?`, `columns` keyed `${sectionId}_${columnId}`).
  - `src/services/pdfTemplateRenderer.ts` (3681 lines): `applyContentFont` :335; `getPaginationMode` :350-364
    (chart defaults to static); `renderElement` switch :664-705, chart case :686-688 calls
    `renderChartElement(pdf, element)` WITHOUT jobData; `renderChartElement` :1245-1261 = grey box + centred title
    (the placeholder); record table drawn via `renderRecordTable(pdf, element, jobData, slice, this.getRendererHelpers())` :1462-1468.
  - `src/services/pdf-renderers/renderRecordTable.ts` (1421 lines): imports `resolveColumnUnitMap` :11 and
    `convertColumnDisplayValue` :12; `getRecordTableColumns` :145-185 (unit per key via `resolveColumnUnitMap(template,
    record.columnUnits ?? {})`); `recordTableSource(element, record, template)` :207-222 (the ONE place that decides a
    direction's rows; template without directions → `record.rows`); `formatRecordValueForPdf` :289-345, conversion
    branch :300-315 (formula + `conversionEnabled` + number: frozen `snapshot.convertedValue`, else
    `convertColumnDisplayValue`, failure → " [!]"); `renderRecordTable` :1110 reads `jobData.record`,
    `jobData.recordTemplate`, `jobData.conversionRules` :1117-1135; snapshots keyed `${rowIndex}:${columnKey}`;
    `applyRecordTableFont` :712-720 → `helpers.applyContentFont` (switches to the Thai font when text has Thai).
  - `src/services/pdf-renderers/excelNumberText.ts`: `excelFixedText(x, decimals)` :33.
  - `src/services/recordTemplatePrintService.ts`: `prepareRecordDataContext` :85-115 returns `recordTemplate` and
    `conversionRules` (:100, :110-114).
  - `src/services/pdfTemplateService.ts` :76-95 recursively removes undefined values before saving.
  - `src/modules/pdf-template-builder/addPanelCatalog.ts` (290 lines): `AddPanelItem` union :27-34; 'record' category
    :205-214 ends with the Approver signature block; `buildAddPanelPayload` :242, `standardsTable` case at its end.
  - `src/components/PdfTemplateBuilderModal.tsx` `handleElementAdd` :611-640 — a ready `PdfElement` is used as given.
  - `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` (3216 lines): record-table panel :1605
    (picker from `recorderTemplates`, `templateDirections` :1609-1611); Text "Font" select :932-944
    (Helvetica/Times/Courier); old chart panel :2419-2521.
  - `node_modules/jspdf/types/index.d.ts` (jspdf ^4.2.1): `setLineDashPattern(dashArray, dashPhase)` :914;
    text option `angle?` :558.
  - Tests that pin today's behaviour: `src/components/__tests__/PdfTemplateBuilderModal.phase48h.test.tsx` :222-232
    (no Chart in the Add panel); `src/services/__tests__/pdfTemplateRenderer.phase48h.test.ts` :112-122 (a saved chart
    still draws the placeholder box + title — MUST stay green unchanged); `src/modules/pdf-template-builder/__tests__/
    phase50eAddPanelItems.test.ts` :30-58 (exact list of the 'record' category, and "nine new items").
  - Record harness to COPY (not import): `src/services/__tests__/phase65bCrossheadDataRecordPdfTemplate.test.ts`
    :231-345 (`committedDirection`, `goldenRecord`, spec §9 inputs on `CROSSHEAD_REV2_TEMPLATE`, direction ids AS/DS,
    labels "Ascending"/"Descending", columns `M_PT` and `M_BAVG`).
  - Excel reference (planner read `docs/reference/FORCE_RECORD_FINAL.xlsm`, xl/charts/chart1.xml): one scatter chart
    per direction, `scatterStyle lineMarker`, diamond markers, straight lines, x = Report!V110:V129 "Machine Reading,
    R (kN)", y = W110:W129 "Standard Force, F (kN)", axis titles, major gridlines on both axes, no chart title, no
    legend, automatic axis scale, blanks shown as gaps. `docs/reference/Example-Crosshead Displacement.xlsb` has no chart.

The problem: the PDF chart element can only draw a grey placeholder. The Crosshead certificate needs a chart of
Machine reading against the Verification Apparatus average, and the owner wants the SAME element to serve Force
(R vs F) and future calibration types later. This phase builds the element only; no template gets a chart yet
(Phase 66B adds it to a new Crosshead certificate template by script).

Owner decisions (2026-10-26):
  - Chart content is chosen per template in the Builder: which recorder template, and a list of lines; each line =
    direction + X column + Y column (+ optional legend text). Generic — any recorder template, any number columns.
  - Look follows the Force Excel: straight lines through the points in row order, markers, major gridlines on both
    axes, automatic scale, no chart title unless typed. Black only, so it prints in black and white: line 1 solid with
    diamonds, line 2 dashed with squares, line 3 dotted with triangles, then repeat.
  - A direction not performed draws no line. A legend (direction names) is shown when the chart has 2 or more lines set.
  - Force: nothing changes now. No Force or Crosshead template is edited.

Owner rulings on existing tests (2026-10-26) — the ONLY existing-test edits allowed:
  R1. `PdfTemplateBuilderModal.phase48h.test.tsx`, ONLY the `it` at :222-232: replace its assertions so it checks that
      there is still no 'basic' chart item and no item named "Chart"; the only item whose name contains "chart" is
      `{ kind: 'recordChart', name: 'Record Chart' }` in category 'record'; searching "chart" shows only the 'record'
      category and the title "Add Record Chart"; `queryByTitle('Add Chart')` is still null. Retitle that `it` to match.
  R2. `phase50eAddPanelItems.test.ts`, two spots only: append 'Record Chart' to the expected name list; make the
      "nine new items" test take `items.slice(2, 11)` so it still counts the same nine.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_66A_PROMPT_RECORD_CHART.md — this file (facts, decisions, design)
  - src/modules/pdf-template-builder/types.ts — :200-216 and :414-440
  - src/services/pdfTemplateRenderer.ts — :330-364, :660-710, :1240-1262, :1455-1470
  - src/services/pdf-renderers/renderRecordTable.ts — :1-20, :145-222, :289-345, :705-720, :1110-1140
  - src/services/pdf-renderers/rendererHelpers.ts — whole file (the helpers type)
  - src/modules/pdf-template-builder/addPanelCatalog.ts — :20-40, :200-290
  - src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx — :925-960, :1600-1660, :2415-2525
  - src/services/__tests__/phase65bCrossheadDataRecordPdfTemplate.test.ts — :1-230 (mocks, setup) and :231-345
  - src/services/__tests__/pdfTemplateRenderer.phase48h.test.ts — whole file (the jsPDF mock pattern)
  - the two test files named in R1 and R2, only the lines named there
Do not survey the codebase beyond this list; the map above is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Work only in C:\Users\seela\Desktop\LIMS-New on this PC — never on GitHub or a
cloud copy. Do NOT commit, stash, reset or switch branch; the tree is already dirty with the owner's uncommitted
work and that is expected.

Baseline: run `npx.cmd vitest run --testTimeout=60000` (not `npm test`) and record files/tests passed/failed exactly.
Last known: 252 files / 4439 tests; known flakes: one worker RPC timeout, phase65a2RecordDateFormat font-loading
timeout (passes alone). Run the suite, tsc and build one after another, never at the same time.

## Task 1 — Gate (nothing else starts until every item is answered with evidence)
  a. The planner's anchors above: report the actual line ranges found for each.
  b. jsPDF: from node_modules/jspdf/types/index.d.ts show `setLineDashPattern`, the `angle` text option, `lines` or
     `line`, `circle`/`triangle`/`rect` with style 'F' — whatever the chart will call. If dash or rotated text is not
     available, STOP.
  c. grep src/ and scripts/ for `series` used on a chart element, and for any saved/fixture template that contains
     `type: 'chart'`. Expected: none with `series`; list what you find. If a chart already carries `series`, STOP.
  d. On a record built by the copied 65B harness, show `typeof` and value of `M_PT` and `M_BAVG` for AS row 1 and
     row 11 (expected numbers, 25 and 300 for M_PT).
  e. From recordTemplatePrintService.ts show that a DRAFT preview and a final print both put `record`,
     `recordTemplate` and `conversionRules` on jobData (the same fields renderRecordTable reads).
  f. Report, from the code (file:line), how "Preview Certificate (Draft)" on a record picks WHICH certificate PDF
     template when two exist for the same recorder template / equipment type (e.g. the owner duplicates the Crosshead
     certificate template to try the chart). Write the exact owner steps that make the preview use a duplicate into
     the RESULT. This is for the owner check only — change nothing about it.

## Task 2 — Types (`types.ts`)
Add, next to ChartElement:
    /** Phase 66A. One line of a record chart. */
    export interface RecordChartSeries {
      /** TemplateDirection.id; used only when the record's pinned template has directions (as RecordTableElement). */
      directionId?: string;
      /** `${sectionId}_${columnId}`, as RecordTableElement.columns. */
      xColumn: string;
      yColumn: string;
      /** Legend text. Blank/absent = the pinned template's direction label, else the Y column's label. */
      label?: string;
    }
and on ChartElement:
    recorderTemplateId?: string;   // authoring only, like RecordTableElement's; never read by the renderer
    series?: RecordChartSeries[];  // PRESENT (even []) = a record chart; ABSENT = the old placeholder, unchanged
    font?: string;                 // default 'Helvetica'
    fontSize?: number;             // default 9
Document each with a short comment as above. Change nothing else in the file.

## Task 3 — Data and axis (new file `src/services/pdf-renderers/renderRecordChart.ts`, pure functions exported)
  3.1 `recordChartLines(element, record, template, conversionRules)` → for each entry of `element.series`, in order:
      `{ index, label, points: Array<{ x: number; y: number } | null> }`.
      - Rows: `recordTableSource({ type:'record-table', id: element.id, x:0, y:0, directionId: s.directionId } as
        RecordTableElement, record, template)` — the SAME helper as the table, never a copy of its logic.
      - Column: find `${section.id}_${column.id}` in `template.sections`; unknown key or blank → the line has no points.
      - Value per cell: the number the table would print BEFORE formatting: a finite number, or a string that is a
        plain decimal number (trim; /^[-+]?\d*\.?\d+([eE][-+]?\d+)?$/) → Number(). Then, ONLY for
        `column.type === 'formula' && column.conversionEnabled`, the table's conversion exactly as
        formatRecordValueForPdf :300-315: frozen snapshot `conversionSnapshots[`${rowIndex}:${key}`].convertedValue`
        if present, else `convertColumnDisplayValue({ rawValue, column, targetUnit, rules: conversionRules })`
        with `targetUnit` from `resolveColumnUnitMap(template, record.columnUnits ?? {})[key]`; a conversion failure →
        null point. Anything else → null point. Do NOT refactor formatRecordValueForPdf; call the same imports.
      - A row whose x or y is null gives a null point (the line breaks there, as Excel "gap").
      - label: `s.label?.trim()` || the pinned template's direction label for `s.directionId` || the Y column's label.
      - A line with no non-null point is dropped from the result (direction not performed / not held / no data).
  3.2 `recordChartAxis(min, max)` → `{ min, max, step, decimals, ticks: number[] }`, Excel-like:
      - min === max: use min − 1 … max + 1 when the value is 0, else ± 10 % of |value|.
      - Start at 0 when every value ≥ 0 and min ≤ 5/6 × max; end at 0 when every value ≤ 0 and max ≥ 5/6 × min;
        otherwise floor/ceil to the step.
      - step = the smallest of {1, 2, 5} × 10^n with (ceil(max/step) − floor(min/step)) ≤ 8, computed against the
        chosen ends; axis ends = multiples of step covering the data. Guard float error (e.g. 0.1+0.2) by rounding
        each tick to `decimals` places.
      - decimals = number of decimals of step (50 → 0, 0.5 → 1, 0.02 → 2), max 10. Tick text = excelFixedText(tick, decimals).
  3.3 `renderRecordChart(pdf, element, jobData, helpers)`:
      - `record = jobData?.record`, `template = jobData?.recordTemplate`; either missing → draw NOTHING (e.g. a Job PDF).
      - lines = recordChartLines(...); none → draw nothing.
      - X axis from all lines' x values, Y axis from all y values (3.2).
      - Layout inside the element box (x, y, width ?? 400, height ?? 260), f = fontSize ?? 9, pad 4 pt:
        top: title (only if `title?.trim()`), centred, size f+1; bottom up: legend row (only when `series.length ≥ 2`,
        listing the drawn lines), X axis title (centred under the plot, only if non-blank), X tick labels; left: Y axis
        title rotated 90° (only if non-blank), Y tick labels right-aligned. The plot rectangle is what remains.
      - Plot: border 0.5 pt black; major gridlines 0.25 pt #bfbfbf at every tick on both axes (not on the border);
        tick labels at every tick.
      - Line style by `index % 3` (index = position in `element.series`, NOT among drawn lines, so Descending keeps
        its style when Ascending was not performed): 0 solid, filled diamond; 1 dash [3, 2], filled square;
        2 dot [1, 1.5], filled triangle. Line width 0.75 pt, black; marker about 5 pt across. Segments join
        consecutive non-null points only. Markers drawn solid (no dash). ALWAYS reset the dash to [] afterwards and
        restore line width / draw colour so later elements are unaffected.
      - Legend: one row, centred: a short line sample with its marker in that line's style + label; wrap to a second
        row only if one row does not fit.
      - Every text goes through `helpers.applyContentFont(pdf, text, element.font || 'Helvetica', 'normal', size)`
        then `helpers.normalizePdfText` as the record table does, so Thai and Sarabun work.
      - Points outside the axis cannot occur (the axis covers the data); do not clip.

## Task 4 — Renderer hook (`pdfTemplateRenderer.ts`)
  - Chart case :686-688 passes `jobData`; `renderChartElement(pdf, element, jobData)`: when
    `Array.isArray(element.series)` call `renderRecordChart(pdf, element, jobData, this.getRendererHelpers())`;
    otherwise run the existing placeholder code byte-for-byte unchanged.
  - No change to pagination, measuring, missing-data checks or any other element type.

## Task 5 — Builder: Add panel and Properties
  5.1 addPanelCatalog.ts: new union member `{ kind: 'recordChart'; id: 'recordChart'; name: 'Record Chart' }`,
      appended as the LAST item of the 'record' category. `buildAddPanelPayload` returns a ready element:
      `{ id: chart-<Date.now()>-<random as the certificateText case>, type: 'chart', x: 100, y: 100, width: 400,
      height: 260, series: [], font: 'Helvetica', fontSize: 9, xAxisLabel: '', yAxisLabel: '' }` — no chartType,
      no dataSource, no title. Update the file's header comment list with one line for it.
  5.2 ElementPropertiesPanel.tsx: in the chart branch, when `Array.isArray(chartEl.series)` render a NEW
      "Record Chart Properties" panel; otherwise the existing chart panel exactly as today. The new panel:
      - Recorder template select (same `recorderTemplates` list and option text as the record-table panel) → sets
        `recorderTemplateId`.
      - Title, X axis title, Y axis title (text inputs); Font (the Text element's three options; if the element's
        current font is another value, e.g. 'Sarabun' from a script, list it as an extra option so it is kept);
        Font size; position and size controls as the old chart panel.
      - "Lines": one block per series — Direction select (only when the chosen recorder template has directions;
        an id not in the template shows "<id> (not in this template)" as the record-table panel does), X column and
        Y column selects (every column of every section: "<section label> › <column label> (<KEY>)"), Legend text
        input (placeholder "direction name"), Remove button. "Add line" appends
        `{ xColumn: '', yColumn: '' }` plus `directionId` of the template's first direction when it has directions.
      - Never write a key whose value is undefined into a series object (omit the key instead).
      - No other panel changes. No change to the canvas or Layers.

## Task 6 — Tests (new files only, plus R1/R2)
  `src/services/__tests__/phase66aRecordChart.test.ts`:
   1. Lines on the copied 65B record (both directions; give DS its own inputs, e.g. each B +0.01, so the lines
      differ): series [{AS, M_PT, M_BAVG}, {DS, M_PT, M_BAVG}] → 2 lines of 11 points, each point equal (Object.is)
      to that row's M_PT / M_BAVG; labels "Ascending", "Descending"; a typed label wins; AS-only record → 1 line
      (index 1 dropped, the AS line keeps index 0); DS-only → 1 line with index 1.
   2. A template WITHOUT directions → points from `record.rows`.
   3. Conversion: a formula column with conversionEnabled — with a snapshot → snapshot value; without → the same
      number `convertColumnDisplayValue` gives; failure → null point; a null in the middle splits the line.
   4. Axis: (25, 300) → 0..300 step 50, ticks "0" … "300"; the spec §9 BAVG range → the same; (1000, 1010) does not
      start at 0; all negative; single value; (0.012, 0.048) → step and decimals as 3.2 gives (write the numbers out).
   5. Drawing with a mocked jsPDF (pattern of pdfTemplateRenderer.phase48h.test.ts): a template with one record
      chart, rendered on the record → the axis titles, every tick label and the legend texts are drawn; 10 segments
      and 11 markers per line; the dash is set for line 2 and reset to [] after; fonts passed to applyContentFont
      equal element.font ('Sarabun' case included).
   6. No record on jobData (a Job PDF) → nothing drawn. `series: []` → nothing drawn. A chart without `series` →
      exactly the old placeholder (rects and title as the 48H test).
   7. A Force-shaped check: a template with directions T and C, series on T only, prints only T's rows.
  `src/modules/pdf-template-builder/components/__tests__/phase66aRecordChartPanel.test.tsx`:
   8. The Add item builds the element of 5.1 (ignoring id) with a fresh id each time.
   9. The new panel: choose a recorder template with directions, Add line, set direction / X / Y / legend → the
      update carries exactly those keys and no undefined values; Remove works; an old chart (no `series`) still shows
      "Chart Element Properties".
  Then make R1 and R2, and nothing else in existing tests.

## Task 7 — Report
Write docs/PHASE_66A_RESULT.md containing:
  - pre-work output; Task 1 a-f answers with evidence (f = the owner's exact steps to preview a duplicate template);
  - files changed (full list, each with what changed) and the R1/R2 diffs shown in full;
  - test counts before and after (files and tests), tsc, build — each with its exit code;
  - the axis numbers for the spec §9 record (X and Y min, max, step) and a short description of what the chart will
    look like on that record;
  - anything in this prompt that turned out wrong.
Update ONLY the 66A row of docs/PHASE_65B_STATUS.md (State column: "Built, RESULT docs/PHASE_66A_RESULT.md").

## Constraints
  - Touch ONLY: src/modules/pdf-template-builder/types.ts, src/services/pdf-renderers/renderRecordChart.ts (new),
    src/services/pdfTemplateRenderer.ts (Task 4 only), src/modules/pdf-template-builder/addPanelCatalog.ts,
    src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx, the two new test files, the R1/R2 spots,
    docs/PHASE_66A_RESULT.md, the 66A row of docs/PHASE_65B_STATUS.md. Anything else: stop and ask.
  - Do NOT modify existing tests beyond R1 and R2. If you think you must, stop and explain.
  - Do NOT add dependencies (no Chart.js, no canvas library) — draw with jsPDF only.
  - Do NOT change renderRecordTable.ts, formatRecordValueForPdf, pagination, PdfElement.ts, the canvas or Layers.
  - Do NOT edit, import, re-run or re-create any Force or Crosshead recorder/PDF template, script or fixture.
  - Do NOT run any script against Firestore. Do NOT commit, stash or switch branches. Local folder only.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an
    error and find it.
```

## Done when
1. RESULT shows: pre-work correct; every Task 1 item answered with evidence; test count up only by the new files'
   tests, all old tests passing (known flakes named); only R1/R2 changed among existing tests, diffs shown; tsc and
   build exit 0; only the named files changed.
2. Owner check (steps from RESULT Task 1 f): in the PDF Template Builder, Duplicate "Crosshead Displacement ASTM
   E2309 Certificate"; on the copy add Calibration Record → Record Chart on page 2's empty area; choose recorder
   template "Crosshead Displacement ASTM E2309 Rev.2"; line 1 Ascending, X = Machine reading (M_PT), Y = Average
   (M_BAVG); line 2 the same for Descending; X axis title "Machine Reading (mm)", Y axis title
   "Verification Apparatus (mm)"; Save. Preview Certificate (Draft) on the Rev.2 test record using the copy: the chart
   shows two black lines (solid with diamonds, dashed with squares) of the record's points, axes from 0, a legend
   "Ascending / Descending". The original Crosshead and Force certificates preview exactly as before. Then archive
   the copy.
