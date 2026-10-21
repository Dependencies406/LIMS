# Phase 50B — Record table prints one direction

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase edits files that other code calls and that existing tests cover: the record-table renderer, its
height measure, and the PDF builder's properties panel. The hard part is keeping three passes in step:
measure, plan slices, and draw. If they read different rows, pages slice wrongly and nothing errors. Stop
if any existing test would need changing. Also stop if measure and draw cannot be made to share one row
source.

## Context for a fresh session
- Audit this phase follows: `docs/PHASE_50A_RESULT.md` (§2, §4 rows 33–39, answer a, answer f, gap G3,
  gap G10). Status: `docs/PHASE_50_STATUS.md`. ADR-004 (record-table, slice plans), ADR-005 (pinned
  snapshot).
- Verified by the planner on 2026-10-12, read from `C:\Users\seela\Desktop\LIMS-New`:
  - `src/types/index.ts:1074-1085` `TemplateDirection { id, label, enabledBy }`; `:1158` template
    `directions?`; `:1252-1283` `RecordDirectionData { rows, reportUnit, uucResolution, uucUnit,
    inputs, summary, conversionSnapshots }`; `:1341-1347` a record of a template with directions keeps
    `rows: []` and holds its points in `directions[id]`. A committed record holds only ticked directions.
  - `src/modules/pdf-template-builder/types.ts:342-410` `RecordTableElement` has no direction field.
  - `src/services/pdf-renderers/renderRecordTable.ts`:
    - `:620` columns come from `getRecordTableColumns(element, template, record.columnUnits ?? {})`.
    - `:630-631` the rows are `record.rows`, and `if (rows.length === 0) return;`.
    - `:638-639` conversion snapshots are read from `record.conversionSnapshots`.
    - `:676-678` the layout is built over `record.rows`.
    - Font calls pass an empty sample with `'Helvetica'` at `:550, 554, 568, 579, 589, 702, 715, 727, 754,
      793, 821`, so Thai is never detected.
  - `src/services/pdfTemplateRenderer.ts`:
    - `:458-470` `planRecordTableElement` slices from `measureRecordTableHeights`.
    - `:581-599` is the record-table draw dispatch.
    - `:1263-1350` is `measureRecordTableHeights`. It reads `record.rows` at `:1304` and `:1343`, and
      `record.conversionSnapshots` at `:1305`. Its font calls with `''` are at `:1318, 1331, 1342`.
  - `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx:1464-1466` begins the
    record-table panel. `:1618-1619` is the recorder-template picker (it clears `sections`/`columns` on
    change).
  - Fixtures from 49I: `src/services/__tests__/fixtures/forceIso7500Template.ts` (directions `T`
    Tension / `C` Compression at `:73-74`, enabled by `TENS` / `COMP`) and `fixtures/forceIso7500Excel.ts`.
    `src/services/__tests__/phase49iForceTemplate.test.ts:46-110` shows how to build rows, standards and
    environment from the fixture and evaluate them with `recalculateRecord`.
  - Existing renderer tests: `src/services/pdf-renderers/__tests__/renderRecordTable.test.ts`.

**The problem.** A Force certificate needs a Tension results table and a Compression results table.
Today a record that has directions prints an empty table: the renderer reads `record.rows`, which is
always empty for such a record (50A §2). There is also no way to say which direction a table belongs to.

**Owner decisions for this phase (2026-10-12).**
- One certificate, one results table per direction.
- A direction that was not performed does not print. Whole-page hiding is 50D, not this phase.
- At most 20 points per direction.
- Thai typed in Jobs must print correctly.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50B_PROMPT_DIRECTION_RECORD_TABLE.md — this file
  - docs/PHASE_50A_RESULT.md — §4 rows 33–39 and answers a, f, i only
  - src/services/pdf-renderers/renderRecordTable.ts — the whole file (you will edit it)
  - src/services/pdfTemplateRenderer.ts — ONLY :458-470, :581-599, :1263-1350 and the
    applyContentFont / font-manager helpers they call. Do not read the rest of this 158 KB file.
  - src/modules/pdf-template-builder/types.ts:342-410 — RecordTableElement
  - src/types/index.ts:1074-1085, :1150-1160, :1245-1350 — directions on templates and records
  - src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx:1464-1800 — record-table panel only
  - src/services/pdf-renderers/__tests__/renderRecordTable.test.ts — its mock-pdf pattern, to reuse
  - src/services/__tests__/phase49iForceTemplate.test.ts:1-156 — how to build the fixture record
  - src/services/calibrationRecordService.ts — ONLY the part that writes committed direction rows
    (find it by searching for "directions" near the commit code; 50A cites :394-398, :455-457,
    :471-483, :494-504). Read it so the test record has the SAME shape commit stores.
Do not re-survey anything else. The map is above.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work only in
C:\Users\seela\Desktop\LIMS-New. Never use GitHub or any cloud copy. Do not commit,
do not stash, and do not ask the owner to commit. Uncommitted work is normal; leave
every file you are not told to edit exactly as it is.
Run `npm test` once and record the totals as the baseline. Also run `npx tsc --noEmit`
and record the error count as the baseline.

## Task 1 — Gate: the test, written first
Create src/services/pdf-renderers/__tests__/phase50bDirectionRecordTable.test.ts.
Build a committed-shaped record from the 49I fixtures: template FORCE_TEMPLATE, directions T and C,
each holding its evaluated rows (the shape commit stores; confirm it from calibrationRecordService).
The record has `rows: []`. Use the existing mock-pdf pattern to capture the drawn text. Prove:
  1. An element with direction T draws, row by row in order, the formatted committed values of T's
     rows (expected text = formatRecordValueForPdf of the same stored cell, the same way the renderer
     formats it). The row count equals T's row count. Also check one absolute value: the first row's
     cal-point text equals the Excel fixture's first Tension point.
  2. The same for C. No text drawn for T's table comes from C's data, and the reverse. Pick a value that
     exists in only one direction and assert it.
  3. A record whose `directions` holds only T: the C element draws nothing (no header, no grid).
  4. A template with directions and an element with NO direction chosen: draws nothing.
  5. measureRecordTableHeights (through the renderer's plan, the way existing tests reach it) returns
     one row height per row of the chosen direction, and zero rows for an absent direction.
  6. A template WITHOUT directions renders exactly as before, whether or not the element has a
     direction id. Use an existing fixture from renderRecordTable.test.ts.
  7. A column label containing Thai (e.g. "จุดสอบเทียบ") reaches the font helper with that text, so the
     Thai font is selected. A Latin-only label still uses Helvetica.
Run it: it must FAIL before Task 2 for the right reasons (empty table, no direction field). Record that
output. Nothing else starts until this file exists and fails as expected.

## Task 2 — The renderer reads the chosen direction
  a. src/modules/pdf-template-builder/types.ts: add `directionId?: string` to RecordTableElement, with a
     doc comment: the TemplateDirection id this table prints. It is used only when the pinned template has
     directions; absent there means the table draws nothing.
  b. renderRecordTable.ts: add ONE exported helper, e.g.
       recordTableSource(element, record, template) → { rows, conversionSnapshots }
     - Template without directions → { record.rows, record.conversionSnapshots }, unchanged behaviour.
     - Template with directions → record.directions?.[element.directionId]. If it is missing (or no
       directionId), return empty rows.
     Use it at :630, :638-639 and :676-678 in place of the direct record reads. Leave columns and units
     as today (:620).
  c. pdfTemplateRenderer.ts measureRecordTableHeights (:1263-1350): use the SAME helper for its rows and
     snapshots (:1304, :1305, :1343). Measure, plan and draw must read one source.

## Task 3 — Thai text in the record table
Replace each empty-sample font call in renderRecordTable.ts (:550, 554, 568, 579, 589, 702, 715, 727,
754, 793, 821) and in measureRecordTableHeights (:1318, 1331, 1342) so the font is chosen from the real
text being measured or drawn. Do this by calling the helper with that text right before it is measured or
drawn. Keep the family 'Helvetica' for non-Thai text. The width, wrap and height of Latin-only tables must
not change: every existing renderRecordTable / pdfTemplateRenderer test must pass unchanged.

## Task 4 — Choosing the direction in the PDF builder
In ElementPropertiesPanel.tsx, record-table panel only:
  - When the selected recorder template (`selectedRecorderTemplate`, :1466) has directions, show a
    "Direction" dropdown under the template picker. Options: "— choose a direction —" plus one per
    direction, using its label (e.g. "Tension"). The value is `directionId`.
  - Changing the recorder template (:1618-1619) also clears `directionId`.
  - When the template has no directions, the dropdown is not shown.
  - When the template has directions and none is chosen, show a short amber note: "Pick a direction —
    this table prints nothing until one is chosen."
Add a test for this panel in a NEW file next to the existing panel test
(src/modules/pdf-template-builder/components/__tests__/phase50bDirectionPicker.test.tsx), following the
existing test's setup.

## Task 5 — Report
Write docs/PHASE_50B_RESULT.md containing:
  1. Pre-work output (full paths); baseline npm test totals and tsc error count.
  2. The Task 1 failing output before the change, and the passing output after.
  3. Each file changed, with the line ranges and a one-line reason. Include `git diff --stat` for the
     tracked files and the full content of new files.
  4. npm test totals after the change: baseline + only the new tests, and 0 failures. Also the tsc error
     count, which must be no higher than the baseline.
  5. How the owner checks Task 4 on screen: the exact clicks in the PDF builder.
  6. Anything in this prompt that proved wrong.
  7. `git status`: list each entry that changed compared with the start.

## Constraints
  - Touch ONLY: src/modules/pdf-template-builder/types.ts, src/services/pdf-renderers/renderRecordTable.ts,
    src/services/pdfTemplateRenderer.ts (only measureRecordTableHeights and nothing else),
    ElementPropertiesPanel.tsx (only the record-table panel), the two new test files, and the RESULT
    file. Anything else: stop and ask.
  - Do NOT modify, skip or weaken existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change column/unit resolution, number formatting, decimals, unit conversion, watermarks,
    printing-by-status, or page/element visibility. Those belong to later phases.
  - Do NOT touch the fixtures in src/services/__tests__/fixtures/. Import them only.
  - Do NOT start the dev server, log in, read/write Firestore, or run admin scripts. Never commit a
    record.
  - Do NOT commit, stash, switch branches, or use GitHub / any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_50B_RESULT.md` shows:
- The new test failed before the change and passes after.
- All the old tests pass unchanged, and the total is the baseline plus the new tests only.
- No new type errors.
- Only the named files were changed.

The owner can also open a Record Table element in the PDF builder and pick a template that has
directions (the Force template). He then sees a **Direction** dropdown listing Tension and Compression,
with an amber note until one is chosen.
