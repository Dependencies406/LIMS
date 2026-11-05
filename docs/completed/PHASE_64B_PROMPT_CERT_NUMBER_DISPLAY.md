# Phase 64B — Two number displays for certificate record tables (resolution decimals, 2 significant figures)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to the PDF record-table formatter, which has callers in both the draw and the measure pass and is
used by every Force certificate and data record. A wrong digit prints silently on a certificate, so High.
STOP (do not work around) if: the Job item's resolution for a DRAFT preview cannot be reached from the
record-table code without touching files not named below (Task 1 b); any existing test fails or would
need editing; or a Force table's printed text changes in any way.

## Context for a fresh session
- Status: `docs/PHASE_64A2_STATUS.md` (row 64B). Spec: `docs/CROSSHEAD_E2309_SPEC.md` §7 and §9.
- Previous number-format work: `docs/completed/PHASE_54C1_RESULT.md` §3–§5 (per-column `columnNumberFormat`,
  `excelFixedText` / `excelScientificText`).
- Verified by the planner 2026-10-26 on `C:\Users\seela\Desktop\LIMS-New` (branch `feature/trace-ui`):
  - `src/modules/pdf-template-builder/types.ts` (31,785 bytes): `RecordTableColumnNumberFormat` :361-364
    (`decimals: number; scientific?: boolean`); `RecordTableElement.columnNumberFormat` :506.
  - `src/services/pdf-renderers/excelNumberText.ts` (70 lines): `excelFixedText` (half away from zero via
    `numeric.ts`, no "-0.00", no comma), `excelScientificText`.
  - `src/services/pdf-renderers/renderRecordTable.ts` (1357 lines, CRLF): entry lookup :75-78;
    `isUsableColumnNumberFormat` :81-84 (integer `decimals` 0–10); plan built in `getRecordTableColumns`
    :103-121 (no record in reach there); `recordTableSource` :165-180 (rows of `element.directionId`);
    `formatRecordValueForPdf` :240-296 (numberFormat branch :285-290); its three calls :955-960
    (`computeRecordTableLayout`, which receives column plans, not the element), :1201-1207, :1332-1338;
    `renderRecordTable(pdf, element, jobData, …)` :1048 reads `jobData.record` / `jobData.recordTemplate`.
  - `src/services/pdfTemplateRenderer.ts` measure pass: `getRecordTableColumns` :1321, `formatRecordValueForPdf` :1424-1430.
  - `src/types/index.ts` `RecordDirectionData.uucResolution` :1308 — Draft: the technician's override
    (blank = use the Job item's); committed: the EFFECTIVE value, frozen. `contextSnapshot.item.resolution` :1276.
  - `src/services/recordEnvironment.ts`: `effectiveDirectionUuc(jobItem, override)` :232-240 (the one place
    the override rule lives); `parseUucResolution` :319 (null unless finite and > 0).
  - `src/modules/recorder/formula/textFunctions.ts:133`: `DECIMALS(x)` = `asRecorded(x).fraction.length`
    (:341) — the decimals the certificate's LL and RES sentences already use for r.
  - `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx`: number-format setters
    :1702-1725; Decimals input and "E" checkbox per printed column :2005-2030.
  Line numbers may have moved: locate each block by its CONTENT and report the lines you actually find.

The problem: a record-table column can only print a FIXED number of decimals. The Crosshead certificate
(spec §7) needs two more displays, set per column by the 64C script:
  1. Machine reading: decimals of the record's resolution r for THAT direction (r 0.01 → "25.00").
  2. Relative % columns and U (%): rounded to 2 significant figures (Excel ROUND, half away from zero),
     trailing zeros kept.

Owner decisions (2026-10-26):
  - 2 s.f. keeps trailing zeros: 0.04 → "0.040", 0.008 → "0.0080".
  - A value of exactly 0 (or −0) prints "0.00".
  - U (%) also uses the 2 s.f. display (its value is already rounded UP by the template): 1.3 → "1.3", not "1.30".
  - Negative values keep the sign: −0.00927… → "-0.0093". Values ≥ 100 also 2 s.f., no exponent: 123 → "120", 99.5 → "100".
  - Set by the 64C script only; NO builder control to choose them. The builder must not be able to wipe
    them by accident (see Task 4).
  - DRAFT preview with no usable r (neither the direction override nor the Job item): the Machine reading
    prints exactly as a column without an entry prints today. A committed record always has r frozen.
  - Force: nothing changes. No Force template carries the new field.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_64B_PROMPT_CERT_NUMBER_DISPLAY.md — this file
  - src/services/pdf-renderers/excelNumberText.ts — whole file (70 lines)
  - src/services/pdf-renderers/renderRecordTable.ts — :18-30, :75-121, :165-180, :240-296, :899-960, :1048-1080, :1195-1210, :1320-1340
  - src/services/pdfTemplateRenderer.ts — :1300-1330, :1415-1435
  - src/modules/pdf-template-builder/types.ts — :355-366, :500-507
  - src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx — :1700-1726, :2000-2032
  - src/services/recordEnvironment.ts — :225-245, :315-330
  - src/modules/recorder/formula/numeric.ts — roundHalfAwayFromZero, shiftDecimal
  - src/modules/recorder/formula/textFunctions.ts — :125-134, :335-360 (asRecorded)
Do not survey anything else; this prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never commit, never push, never use a GitHub/cloud copy. The tree is dirty from earlier phases — that is expected.
Baseline: npm.cmd test -- --testTimeout=30000 (last known: 245 files / 4162 tests; vitest may exit 1 on one
worker RPC timeout with no failing test — report it, do not treat it as a failure) and npx.cmd tsc --noEmit.

## Task 1 — Gate (nothing else starts until every item is answered with evidence)
a. Confirm every anchor in "Context" by content; report actual line numbers and file sizes.
b. Where does a DRAFT certificate preview get the Job item's resolution for UUC_RES? Trace the path from the
   certificate preview to `renderRecordTable`'s `jobData` and report, with file:line, which value is in reach
   there (e.g. `jobData.record.contextSnapshot.item.resolution`, or a job object). Do a committed record's
   `directions[id].uucResolution` always hold the effective r (show the commit code line)?
   If the Job item resolution of a draft is NOT reachable from `jobData` without editing a file not named
   in this prompt, STOP and report.
c. Run with tsx and report: roundHalfAwayFromZero(0.0465, 3), (−0.0465, 3), (0.0995, 3), (2.675, 1),
   and DECIMALS of 0.01, 0.005, 1, 0.5 (via the same asRecorded rule).
d. List every place that reads `RecordTableColumnNumberFormat.decimals` or calls
   `isUsableColumnNumberFormat` (grep src/ and scripts/), so a new optional field cannot reach a reader that
   would misread it.

## Task 2 — Display rule and text function
1. types.ts: add to `RecordTableColumnNumberFormat` an optional
       mode?: 'uucResolution' | 'significant2';
   with a comment: set by the 64C script only; when present, `decimals` and `scientific` are ignored
   (the script writes decimals 0). Absent = exactly today's behaviour.
2. excelNumberText.ts: add `excelSignificantText(x: number)` — 2 significant figures, half away from zero
   through numeric.ts (no binary drift), trailing zeros kept, plain digits (no exponent, no comma),
   0 / −0 → "0.00", a carry moves to the next place (0.0995 → "0.10", 9.96 → "10", 99.5 → "100"),
   non-finite → String(x) as the other two functions.
3. renderRecordTable.ts:
   - An entry with a valid `mode` is usable whatever its `decimals`; an entry with an unknown `mode`
     value is treated as having no mode (today's decimals rule applies).
   - 'significant2': a finite number prints `excelSignificantText`, then any " [!]" marker.
   - 'uucResolution': a finite number prints `excelFixedText(value, d)` where d = DECIMALS of the direction's
     r (same asRecorded rule as textFunctions — reuse it, do not write a second digit counter; if it is not
     exported, export it, no behaviour change). r = `record.directions[element.directionId].uucResolution`
     when non-blank, else the Job item's resolution found in Task 1 b (the `effectiveDirectionUuc` rule —
     call it, do not copy it), parsed with `parseUucResolution`. A template without directions uses the
     Job item's resolution. No usable r, or d > 10 → the value takes exactly today's path (as if no entry).
   - ONE exported helper resolves r's decimals for an element and record; BOTH the draw pass
     (renderRecordTable / computeRecordTableLayout) and the measure pass (pdfTemplateRenderer.ts) use it,
     so a row is measured from the same text it is drawn with.
   - Text values ("-", "N/A"), null and conversion behaviour are unchanged.

## Task 3 — Tests (new files only)
src/services/pdf-renderers/__tests__/phase64bCertNumberDisplay.test.ts, exact strings:
  excelSignificantText:
    0.04 "0.040" · 0.008 "0.0080" · -0.0092791388959104595 "-0.0093" · 0.00096004493010273 "0.00096"
    0.0133333333333333 "0.013" · 0.0374629183355509 "0.037" · 0.0157747705178800 "0.016"
    0.0465 "0.047" · -0.0465 "-0.047" · 0.0995 "0.10" · 9.96 "10" · 2.675 "2.7"
    1.3 "1.3" · 0.36 "0.36" · 0.21 "0.21" · 0.15 "0.15" · 123 "120" · 99.5 "100"
    0 "0.00" · -0 "0.00" · NaN "NaN"
  Spec §9 (SCS-CAL-26040 Ascending, inputs as in the spec; compute E% = largest |(A−Bi)/Bi×100| with sign,
  R% = (max B − min B)/mean B × 100, Res% = 0.01/A×100 in the test from the raw inputs, then format):
    E%:  25 "-0.0093", 50 "0.0053", 75 "0.052", 100 "0.072", 125 "0.066", 150 "0.047", 175 "0.030",
         200 "0.028", 225 "0.037", 275 "0.048", 300 "0.039"
    R%:  25 "0.0021", 50 "0.00096", 75 "0.00051", 100 "0.00057", 125 "0.00070", 150 "0.00095",
         175 "0.016", 200 "0.00051", 225 "0.00015", 275 "0.00019", 300 "0.00033"
    Res%: 25 "0.040", 50 "0.020", 75 "0.013", 100 "0.010", 125 "0.0080", 150 "0.0067", 175 "0.0057",
         200 "0.0050", 225 "0.0044", 275 "0.0036", 300 "0.0033"
  formatRecordValueForPdf / record table with mode 'uucResolution' (committed direction r frozen on the record):
    r "0.01": 25 "25.00", 2.675 "2.68" · r "0.005": 25 "25.000" · r "1": 300 "300" · r "0.5": 2.5 "2.5"
    Direction override r "0.001" with Job item r "0.01" (draft): 25 "25.000"
    Draft with blank override and Job item r "0.01": 25 "25.00"
    r blank everywhere / "abc" / "0": prints the same text as a column with no entry
  Both modes: "-" and null unchanged; a failed conversion keeps " [!]"; the measured row height equals the
  drawn one (same pattern as phase54c1RecordTableNumberFormat.test.ts).
  Unknown mode ('foo') with decimals 2 behaves as { decimals: 2 }.
src/modules/pdf-template-builder/components/__tests__/phase64bNumberFormatPanel.test.tsx: see Task 4.

## Task 4 — Builder guard (ElementPropertiesPanel.tsx :2005-2030 only)
For a printed column whose entry has a valid `mode`, show grey text instead of the Decimals input and the
"E" checkbox: "Resolution (r)" for 'uucResolution', "2 sig. fig." for 'significant2', with a title
"Set by the certificate script". No control edits or removes that entry. Columns without a mode render
exactly as today. Test: a table element with one column of each mode and one { decimals: 3 } column —
the two show their text and no Decimals/E input; the third shows its Decimals input with 3; changing an
unrelated property keeps both mode entries unchanged.

## Task 5 — Report
Write docs/PHASE_64B_RESULT.md containing:
  1. Pre-work output (branch, worktree, status count, node processes, full paths).
  2. Task 1 answers a–d with file:line and tsx output.
  3. Files changed with line ranges after the edit; confirm CRLF kept in renderRecordTable.ts.
  4. The full value → text table produced by the new tests (copied from a test run, not retyped).
  5. Test counts before and after (files / tests), tsc exit code, `npm.cmd run build` exit code.
  6. Proof Force is unchanged: the existing Force certificate / data-record and 54C1 tests pass unedited
     (name them with their counts).
  7. Any fact in this prompt that turned out wrong.

## Constraints
  - Touch ONLY: src/modules/pdf-template-builder/types.ts, src/services/pdf-renderers/excelNumberText.ts,
    src/services/pdf-renderers/renderRecordTable.ts, src/services/pdfTemplateRenderer.ts,
    src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx, the two new test files, and
    docs/PHASE_64B_RESULT.md. Exporting the existing asRecorded rule from textFunctions.ts is allowed with
    no behaviour change (report it). Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT edit any Force or Crosshead template, fixture or script.
  - Do NOT change the on-screen recording grid, the data-record PDF layout, text-block functions
    (FIXED/NUMTEXT/DECIMALS behaviour) or any number outside record tables.
  - Do NOT write the 64C certificate script.
  - Do NOT commit, push, or work on any GitHub/cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/PHASE_64B_RESULT.md` §4 shows every string in Task 3 exactly, §5 shows all tests green with only the
  two new files added, tsc and build exit 0, and §6 names the Force tests passing unedited.
- Owner check (2 minutes): open PDF Template Builder → the Force certificate template → a record table →
  each column still shows its Decimals box and E tick exactly as before. Nothing visible changes on any
  certificate yet; the new displays first appear when the 64C script builds the Crosshead certificate.
