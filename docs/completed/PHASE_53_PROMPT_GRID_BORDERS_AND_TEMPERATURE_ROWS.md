# Phase 53 — Grid cell borders and two-row temperature block

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to two files that have existing callers and tests. The hard part is in
RecordingGrid.tsx: two style writes use `delta: false` and will wipe any border
on recalculation, so the borders must survive them. The temperature block is a
layout change only. STOP (do not work around) if Task 1 shows that TREB's public
API cannot keep borders on cells rewritten with `delta: false`.

## Context for a fresh session
Previous series: docs/completed/PHASE_52_STATUS.md (closed, nothing in flight).
Grid library: TREB `@trebco/treb` 38.6.2 (package.json). Handsontable is not used.

Verified by the planner on 2026-10-20 (locate every block by its CONTENT and
report the line numbers you actually find):
- `src/modules/recorder/components/RecordingGrid.tsx`
  - :131-150 role/computed/invalid/conversion styles set `fill` only — no border.
  - :303 `HEADER_FILL`; :512-516 header rows 0-1 styled; :523 section tint;
    :530-534 heavier section divider `border_left: 2` (keep it).
  - :552 role tint per column; :573 conversion-failure style.
  - :753-762 Summary sheet created (`AddSheet('Summary')`), labels in column 0.
  - :904-908 `updateComputedValues` — `ApplyStyle(..., style, false)` (REPLACES the style).
  - :970-1005 `addRow` — new row gets role tint with `delta: true`.
  - :1164-1168 `updateSummaryValues` — `ApplyStyle(..., style, false)` on Summary column 1.
  - No `ApplyBorders` call exists anywhere in src/ (planner grep).
- `node_modules/@trebco/treb/dist/treb.d.ts:1028`
  `ApplyBorders(range, borders: "none"|"all"|"outside"|..., width?)` — no colour
  parameter; :1038 says "Don't use [ApplyStyle] to set borders, use ApplyBorders".
- `src/modules/recorder/components/EnvironmentBlock.tsx` — one table, rounds run
  across as columns (header row "Round" + row "Temperature (°C)"), wrapped in
  `overflow-x-auto`. Used by `src/pages/RecordEntryPage.tsx:1213` and
  `src/modules/recorder/components/TestDataRecordPreview.tsx:504`.
- Test fixture `__tests__/phase49eEnvironmentBlock.test.tsx` labels rounds
  "Run 1 start", "Run 1 end", "3′ start", "3′ end": odd round = start, even = end.

The problem:
1. In the recording grid, every coloured cell (yellow input, grey formula/header,
   indigo standard, red/amber error) shows no cell border — the fill covers TREB's
   gridlines. The owner wants every cell's border visible.
2. The temperature block is too wide for the screen. The owner wants two rows:
   odd rounds (R1, R3, R5 …) on a row labelled **"Before (°C)"**, even rounds
   (R2, R4, R6 …) on a row labelled **"After (°C)"**, each pair in one column:

       Before (°C) | [R1 label / R1 / input] | [R3 label / R3 / input] | ...
       After (°C)  | [R2 label / R2 / input] | [R4 label / R4 / input] | ...

   Odd round count → the last After cell is empty. Each cell keeps the round's
   label with R{n} (or ENV_TEMP_R{n} when `showVariableNames`) under it, as today.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_53_PROMPT_GRID_BORDERS_AND_TEMPERATURE_ROWS.md — this file
  - src/modules/recorder/components/RecordingGrid.tsx — the file being changed (only the blocks named above)
  - src/modules/recorder/components/EnvironmentBlock.tsx — the file being changed
  - src/modules/recorder/components/__tests__/EnvironmentBlock.test.tsx and
    __tests__/phase49eEnvironmentBlock.test.tsx — layout assertions to update (Task 3)
  - node_modules/@trebco/treb/dist/treb.d.ts — ApplyBorders / ApplyStyle / CellStyle border keys only

Do not survey the codebase. The map is above.
Work ONLY in the local folder C:\Users\seela\Desktop\LIMS-New. Never move work to
GitHub or any cloud copy. Do not commit and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Uncommitted work is normal — do
not require a clean tree.
Run `npm test` and `npx tsc --noEmit` once now and record the counts (baseline).

## Task 1 — Gate: do borders survive the delta:false rewrites?
Nothing else starts until this is answered with evidence.
From TREB's source in node_modules (cite file:line), establish:
  (a) where ApplyBorders stores borders (style keys border_top/_bottom/_left/_right?)
      and what colour it draws when none is given;
  (b) whether ApplyStyle(range, style, false) removes those border keys.
If (b) is yes, the fix is to re-apply the borders to the same cell right after each
delta:false write (RecordingGrid :904-908 and :1164-1168). Do NOT change those writes
to delta:true — delta:false is what clears an old red/amber error style.
If TREB's public API cannot keep the borders, STOP and report.

## Task 2 — Borders on the recording grid (RecordingGrid.tsx)
  - Main sheet: thin border ("all", width 1) on every cell of the table — header
    rows 0-1 and all data rows, all columns — in applyLayout, applied BEFORE the
    section divider so the divider's border_left: 2 still shows.
  - addRow: the new row gets the same borders.
  - updateComputedValues and updateSummaryValues: borders kept after each
    delta:false write (per Task 1). The section divider must also survive on its column.
  - Summary sheet: thin border on every cell of its two columns, all rows.
  - Fills/colours unchanged. One small helper for "apply grid borders to area" is fine.

## Task 3 — Two-row temperature block (EnvironmentBlock.tsx)
  - Layout exactly as in Context point 2. Row labels in English: "Before (°C)", "After (°C)".
  - Keep: `drafts`, `handleTemperatureChange`, `onChange` payload, `required` logic,
    grey/disabled not-required rounds, read-only mode, yellow input, each input's
    aria-label `${name} temperature`, the label block on the left, `overflow-x-auto`.
  - Presentation only: what is saved per roundIndex must not change.
  - Update ONLY the layout-structure assertions that lock the old single-row layout:
      EnvironmentBlock.test.tsx: "renders 3 rows and roundCount + 1 columns",
        "labels the three rows …", "roundCount 10 still renders all 11 columns",
        "roundCount 1 renders a single round column";
      phase49eEnvironmentBlock.test.tsx: the `tbody > tr` count in "has no %RH row…",
        "shows each round's label with R{n} under it",
        "a round without a label shows \"Round n\"".
    Rewrite them to assert the new layout: Before row holds R1, R3 …; After row holds
    R2, R4 …; labels and R{n} still shown; odd count leaves the last After cell empty.
    The owner approved changing these (2026-10-20). Every other assertion in both
    files stays exactly as it is — show the diff of both test files in the RESULT.

## Task 4 — Report
Run `npm test` and `npx tsc --noEmit` again.
Write docs/PHASE_53_RESULT.md containing:
  - pre-work output (branch, worktree, node processes with full paths);
  - Task 1 findings with TREB file:line, and the border colour TREB draws;
  - files changed with line ranges; diff of both test files;
  - test counts and tsc error count, before and after;
  - anything in this prompt that turned out to be wrong.

## Constraints
  - Touch ONLY: RecordingGrid.tsx, EnvironmentBlock.tsx, the two test files named
    in Task 3, and docs/PHASE_53_RESULT.md. Anything else, stop and ask.
  - Do NOT modify any other existing test. Adding new tests is allowed.
  - Do NOT add dependencies. Do NOT upgrade TREB.
  - Do NOT change saved data, formulas, PDF/certificate output, or any cell colour.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner opens a Force record on the record page and sees:
1. A border around every cell of the grid, coloured cells included; still there
   after typing a value (recalculation) and after Add Row; the Summary tab too.
2. The temperature block on two rows — "Before (°C)" with R1, R3 …, "After (°C)"
   with R2, R4 … — fitting the screen; a typed temperature saves to the same round as before.
3. The same two-row block on the builder's Test Data screen.
RESULT shows tests and tsc no worse than baseline, and only the named files changed.
