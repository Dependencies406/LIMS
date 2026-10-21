# Phase 53 — Result: grid cell borders and two-row temperature block

Date: 2026-10-20 · Branch: `feature/trace-ui` · Nothing committed.

Status: Tasks 1–4 done. Task 2 went ahead only after an owner ruling (section 6, item 1).
Browser checks from "Done when": **owner ran them and reported all passed (2026-10-20)**. See section 5.

## 1. Pre-work

- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`.
- `git status`: 332 lines of uncommitted changes from earlier phases (expected).
- node processes (full command lines):
  - 4208 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - 26232 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (the dev server)
  - 22568, 16748, 22212, 29652 `npx-cli.js -y @modelcontextprotocol/server-pdf --stdio`, and 24524, 7812, 13484
    `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...\@modelcontextprotocol\server-pdf\dist\index.js --stdio`
    (the PDF viewer tool, not the app).
- No process runs from `LIMS-New-Backup`. Vite runs from `C:\Users\seela\Desktop\LIMS-New`, the folder edited.

## 2. Task 1: do borders survive the delta:false rewrites? Yes, if they are re-applied

All paths are under `node_modules/@trebco/treb/`.

**(a) Where ApplyBorders stores borders, and in what colour.**
- `treb-embed/src/embedded-spreadsheet.ts:4877-4887`: the public `ApplyBorders(range, borders, width = 1)`
  calls `grid.ApplyBorders2(area, borders, {}, width)` (:4886). The colour passed is always an empty object `{}`.
- `treb-grid/src/types/grid.ts:2626-2645`: `ApplyBorders2` sends an `UpdateBorders` command.
- `treb-grid/src/types/grid_base.ts:2392-2530` `ApplyBordersInternal`:
  - It finds the sheet from the area's `sheet_id` (`FindSheet`, :2399; FindSheet at :2135-2150), so a
    Summary-sheet address lands on the Summary sheet.
  - `'all'` writes `border_top/_bottom/_left/_right = width` into each cell's own style with delta:true
    (:2454-2458), with `border_*_fill = {}` (:2432: `{}` is truthy, so the fill is a copy of `{}`).
  - It also clears the facing side of every cell around the area (the "mirror" clears, :2467-2530): the row
    above loses `border_bottom`, the row below `border_top`, the column to the left `border_right`, and the
    column to the right `border_left` **and `border_left_fill`**.
- Colour: the renderer resolves an empty fill to theme colour index 1 (`ResolveThemeColor(theme, fill, 1)`,
  `treb-grid/src/render/tile_renderer.ts:1397/1410`; default branch at `treb-base-types/src/theme.ts:355`).
  - `theme_colors[1]` is the grid cell text colour (`theme.ts:659-662`), read from `.grid-cells { color:
    var(--treb-grid-default-color, inherit) }` (`treb-embed/style/theme-defaults.scss:177-192`). The fallback
    when no colour is found is `rgb(51, 51, 51)`.
  - This app sets no `--treb-*` variable (grep of `src/`), so the borders take the grid container's inherited
    text colour: dark, much darker than TREB's grey gridlines (`stroke` `rgb(204, 204, 212)`).
  - The exact on-screen value was not measured in a browser.

**(b) Does ApplyStyle(range, style, false) remove the border keys? Yes.**
- The `UpdateStyle` command goes to `sheet.UpdateAreaStyle` → `UpdateCellStyle` (`grid_base.ts:4119-4135`;
  `treb-data-model/src/sheet.ts:1177-1203`, `:1099-1150`).
- Those call `Style.Merge(this.cell_style[column][row], properties, delta)` (`sheet.ts:1116`).
- `Style.Merge` with `delta = false` returns `{...src}` only (`treb-base-types/src/style.ts:367-370`), so every
  key the cell had before (borders included) is dropped.

**Conclusion:** the public API can keep the borders: call `ApplyBorders` again on the same cell after each
delta:false write. Because of the mirror clears, a re-border next to a section divider erases the divider on
that row, so the divider is put back after it too. The delta:false writes are unchanged.

## 3. Files changed (line numbers are the current file)

**`src/modules/recorder/components/RecordingGrid.tsx`**

| Lines | Change |
|---|---|
| 159 | `SECTION_DIVIDER_STYLE` (the existing divider style, now a constant) |
| 310-337 | helpers `applyGridBorders` (`ApplyBorders(area, 'all', 1)`), `applySectionDivider`, `sectionDividerColumns` |
| 547-553 | `applyLayout`: border over rows 0..totalRows-1 × all columns, BEFORE the section loop |
| 566-569 | the section divider now goes through `applySectionDivider` (same style, same range, delta:true) |
| 799-803 | Summary mount: border over both columns, every row, on the Summary sheet |
| 911, 950-958 | `writeFormulaColumnValues`: after each delta:false write, re-border that cell, then put back the divider if the cell is on a divider column or just left of one |
| 1057-1063 | `addRow`: border the new row, then put back its dividers |
| 1226-1230 | `updateSummaryValues`: re-border column 1 of that row after the delta:false write |

No fill, colour, formula, saved data or PDF code changed.

**`src/modules/recorder/components/EnvironmentBlock.tsx`**

| Lines | Change |
|---|---|
| 21-28 | Phase 53 doc comment |
| 100-109 | split drafts into Before (odd) and After (even) bands, After padded with null |
| 124-182 | table: one `<tbody data-band>` per band, holding a header row (`th scope="rowgroup" rowSpan=2` band label + `th scope="col"` label/R{n} per round) and an input row. An empty `td` fills each missing After cell. |

Unchanged:
- `drafts`, `handleTemperatureChange`, the `onChange` payload, `required` logic, grey/disabled rounds and read-only.
- The yellow input, the aria-label `${name} temperature`, the label block, `overflow-x-auto`.

**Tests**
- `__tests__/EnvironmentBlock.test.tsx` and `__tests__/phase49eEnvironmentBlock.test.tsx`: the layout
  assertions named in the prompt (diffs below).
- **Owner ruling (section 6, item 1):** an `ApplyBorders` entry was added to the fake TREB sheet in 4 more test
  files. No assertion changed. In the two typed fakes the interface line was added too.

  | File | Lines added |
  |---|---|
  | `__tests__/RecordingGrid.test.tsx` | :38 `ApplyBorders: ReturnType<typeof vi.fn>;`, :74 `ApplyBorders: vi.fn(),` |
  | `__tests__/RecordingGridSelection.test.tsx` | :28 and :57 (same two lines) |
  | `__tests__/phase49kCorrectionSummarySheet.test.tsx` | :104 `ApplyBorders: () => {},` |
  | `__tests__/phase49mSectionBand.test.tsx` | :93 `ApplyBorders: () => {},` |

- NEW `__tests__/phase53GridBorders.test.tsx` (8 tests). It uses the 49K/49M recording fake plus a style model
  that follows the TREB source above (delta:false replaces; `'all'` sets four sides and mirror-clears the
  neighbours). It checks that every edge is drawn and that the divider is on every row:
  - at mount;
  - after recalculation, including an invalid-computation cell on the divider column and its later clearing;
  - after Add Row, and after Add Row then recalculation;
  - on the Summary tab at mount and after `updateSummaryValues`.

  It also checks that fills are unchanged and that every post-mount border write names Sheet 1.
- Mutation check: with the divider re-application turned off, 2 of these tests fail. The file was then restored
  byte-for-byte (`cmp`).

### Diff — `EnvironmentBlock.test.tsx`
```diff
-  it('renders 3 rows and roundCount + 1 columns', () => {
+  it('renders two bands, Before and After, each with ceil(roundCount / 2) round columns', () => {
     const { container } = render(<EnvironmentBlock roundCount={3} value={[]} />);
-    const rows = container.querySelectorAll('tbody > tr');
-    expect(rows).toHaveLength(2); // Phase 49E: Round + Temperature only, no %RH row
-    rows.forEach((row) => {
-      expect(row.children).toHaveLength(4); // row label + 3 rounds
+    const bands = container.querySelectorAll('tbody');
+    expect(bands).toHaveLength(2); // Phase 53: Before + After
+    bands.forEach((band) => {
+      const [headerRow, inputRow] = Array.from(band.querySelectorAll(':scope > tr'));
+      expect(headerRow.children).toHaveLength(3); // band label + 2 round columns
+      expect(inputRow.children).toHaveLength(2); // the band label spans both rows
     });
   });
 
-  it('labels the three rows Round / Temperature (°C) / %RH', () => {
+  it('labels the two bands Before (°C) / After (°C)', () => {
     const { container } = render(<EnvironmentBlock roundCount={2} value={[]} />);
-    const rows = container.querySelectorAll('tbody > tr');
-    expect(rows[0].children[0].textContent).toBe('Round');
-    expect(rows[1].children[0].textContent).toBe('Temperature (°C)');
-    expect(rows[2]).toBeUndefined(); // Phase 49E: no %RH row
+    const labels = container.querySelectorAll('th[scope="rowgroup"]');
+    expect(Array.from(labels).map((l) => l.textContent)).toEqual(['Before (°C)', 'After (°C)']);
+    expect(container.textContent).not.toContain('%RH'); // Phase 49E: no %RH row
   });
@@
-  it('roundCount 10 still renders all 11 columns', () => {
+  it('roundCount 10 still renders all 10 rounds, five pairs across', () => {
     const { container } = render(<EnvironmentBlock roundCount={10} value={[]} />);
-    const rows = container.querySelectorAll('tbody > tr');
-    expect(rows).toHaveLength(2); // Phase 49E: no %RH row
-    rows.forEach((row) => {
-      expect(row.children).toHaveLength(11); // row label + 10 rounds
+    const bands = container.querySelectorAll('tbody');
+    expect(bands).toHaveLength(2);
+    bands.forEach((band) => {
+      const [headerRow, inputRow] = Array.from(band.querySelectorAll(':scope > tr'));
+      expect(headerRow.children).toHaveLength(6); // band label + 5 rounds
+      expect(inputRow.children).toHaveLength(5);
     });
     expect(screen.getAllByRole('spinbutton')).toHaveLength(10); // Phase 49E: 10 rounds x temperature only
   });
 
-  it('roundCount 1 renders a single round column', () => {
+  it('roundCount 1 renders a single round column, its After cell empty', () => {
     const { container } = render(<EnvironmentBlock roundCount={1} value={[]} />);
-    const rows = container.querySelectorAll('tbody > tr');
-    rows.forEach((row) => {
-      expect(row.children).toHaveLength(2); // row label + 1 round
-    });
+    const [before, after] = Array.from(container.querySelectorAll('tbody'));
+    expect(before.querySelectorAll('th[scope="col"]')).toHaveLength(1);
+    expect(before.querySelectorAll('input')).toHaveLength(1);
+    expect(after.querySelectorAll('th[scope="col"]')).toHaveLength(0);
+    expect(after.querySelectorAll('input')).toHaveLength(0);
+    const [afterHeaderRow, afterInputRow] = Array.from(after.querySelectorAll(':scope > tr'));
+    expect(afterHeaderRow.children).toHaveLength(2); // band label + one empty cell
+    expect(afterInputRow.children).toHaveLength(1);
+    expect(afterInputRow.textContent).toBe('');
   });
```

### Diff — `phase49eEnvironmentBlock.test.tsx`
```diff
   it('has no %RH row and no humidity input', () => {
     const { container } = render(<EnvironmentBlock roundCount={2} value={[]} />);
     expect(container.textContent).not.toContain('%RH');
-    expect(container.querySelectorAll('tbody > tr')).toHaveLength(2);
+    expect(container.querySelectorAll('tbody > tr')).toHaveLength(4); // Phase 53: Before + After, each a header row and an input row
     expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
     expect(screen.queryByLabelText(/relative humidity/)).toBeNull();
   });
 
-  it('shows each round\'s label with R{n} under it', () => {
+  it('shows each round\'s label with R{n} under it — odd rounds on Before, even rounds on After', () => {
     const { container } = render(<EnvironmentBlock roundCount={4} value={[]} roundSettings={SETTINGS} />);
-    const headers = Array.from(container.querySelectorAll('tbody > tr:first-child th[scope="col"]'));
-    expect(headers.map((h) => h.children[0].textContent)).toEqual(['Run 1 start', 'Run 1 end', '3′ start', '3′ end']);
-    expect(headers.map((h) => h.children[1].textContent)).toEqual(['R1', 'R2', 'R3', 'R4']);
+    const headersOf = (band: string) =>
+      Array.from(container.querySelectorAll(`tbody[data-band="${band}"] th[scope="col"]`));
+    const before = headersOf('before');
+    const after = headersOf('after');
+    expect(before.map((h) => h.children[0].textContent)).toEqual(['Run 1 start', '3′ start']);
+    expect(before.map((h) => h.children[1].textContent)).toEqual(['R1', 'R3']);
+    expect(after.map((h) => h.children[0].textContent)).toEqual(['Run 1 end', '3′ end']);
+    expect(after.map((h) => h.children[1].textContent)).toEqual(['R2', 'R4']);
   });
 
-  it('a round without a label shows "Round n"', () => {
+  it('a round without a label shows "Round n"; an odd count leaves the last After cell empty', () => {
     const { container } = render(
       <EnvironmentBlock roundCount={3} value={[]} roundSettings={[{ label: 'Start' }, { label: '  ' }]} />,
     );
-    const headers = Array.from(container.querySelectorAll('tbody > tr:first-child th[scope="col"]'));
-    expect(headers.map((h) => h.children[0].textContent)).toEqual(['Start', 'Round 2', 'Round 3']);
+    const headersOf = (band: string) =>
+      Array.from(container.querySelectorAll(`tbody[data-band="${band}"] th[scope="col"]`));
+    expect(headersOf('before').map((h) => h.children[0].textContent)).toEqual(['Start', 'Round 3']);
+    expect(headersOf('after').map((h) => h.children[0].textContent)).toEqual(['Round 2']);
+    const afterRows = container.querySelectorAll('tbody[data-band="after"] > tr');
+    expect(afterRows[0].children).toHaveLength(3); // band label + Round 2 + an empty cell
+    expect(afterRows[0].children[2].textContent).toBe('');
+    expect(afterRows[1].children).toHaveLength(2); // Round 2's input + an empty cell
+    expect(afterRows[1].children[1].querySelector('input')).toBeNull();
   });
```
Every other assertion in both files is unchanged.

## 4. Tests and tsc

| | Before | After |
|---|---|---|
| `npm test` | 213 files / 3676 tests, all passed | 214 files / 3684 tests, all passed (+1 file, +8 tests: phase53GridBorders) |
| `npx tsc --noEmit` | 0 errors | 0 errors |

Note: `tsconfig.json` excludes `src/**/__tests__/**`, so tsc does not type-check test files.

## 5. Owner checks — all passed (owner report, 2026-10-20)

The owner ran the checks below in the browser and reported that all of them passed ("Test แล้วผ่านทั้งหมด").
Claude did not see the screens itself.

1. A Force record on the record page:
   - every cell has a border, coloured cells included;
   - the borders are still there after typing a value and after Add Row;
   - the Summary tab has them too.
2. The temperature block shows two bands, "Before (°C)" (R1, R3 …) and "After (°C)" (R2, R4 …). A typed
   temperature saves to the same round as before.
3. The same two bands on the builder's Test Data screen (ENV_TEMP_R{n} under each label).
4. **Look at the section divider** (item 3 in section 6).

## 6. What in the prompt turned out to be wrong or incomplete

1. **"Touch ONLY … the two test files named in Task 3" could not hold.**
   - Four other test files fake the TREB sheet without `ApplyBorders`: RecordingGrid, RecordingGridSelection,
     phase49kCorrectionSummarySheet and phase49mSectionBand.
   - Any `ApplyBorders` call throws at mount in those tests.
   - I stopped and asked. **Owner ruling (2026-10-20): add `ApplyBorders` to those fakes** (section 3).
2. **":904-908 `updateComputedValues`"**: that write is in `writeFormulaColumnValues` (pre-edit :865), a helper
   used by `updateComputedValues` (:943) **and** `updateHeaders` (:1225, the unit picker). The border fix is in
   the helper, so it covers a unit change too.
3. **"heavier section divider `border_left: 2`" is not heavier on screen.**
   - TREB paints `border_left` as a 1-px line whatever its width: `tile_renderer.ts:1410-1413`. Only top and
     bottom have a width-2 path, at :1396-1408.
   - So the divider differs only by colour, `#4b5563`. The new borders are the grid's text colour, likely
     darker than that.
   - The divider is kept exactly as before, but it may no longer stand out next to the new borders, or may look
     lighter than they do.
   - Not measured in a browser. If it no longer reads as a divider, that is an owner decision (colour change),
     outside this phase.
4. **Not a prompt error, but it shaped Task 3:** `src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx:160`
   finds a round label with `.closest('th')`. So each round's label stays in a `<th>` above its input, in its own
   column, rather than label and input in one `<td>`. That test was not touched and passes.
5. Border colour: the public `ApplyBorders` cannot take a colour. TREB uses the grid's text colour (section 2a),
   not a light grey.

Other planner line numbers matched the pre-edit file: 131-150, 303, 512-516, 523, 530-534, 552, 573, 753-762,
970-1005, 1164-1168.

## 7. Small things to know

- A shared edge can carry two borders, one from each cell. Each tile paints left to right and the later cell
  wins (`tile_renderer.ts:683-712`). On a partial repaint, the cell just left of a divider can repaint that edge
  in the border colour. This is the same colour question as item 3 in section 6.
- With 16 rounds, Before/After now hold 8 columns each, half the old width. Labels still don't wrap
  (`whitespace-nowrap`, as before), so a narrow screen still scrolls sideways.
