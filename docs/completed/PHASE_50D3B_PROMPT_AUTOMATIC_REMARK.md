# Phase 50D3B — The Excel's three automatic Remark rules, writable in a report text block

## Model and effort
**Claude Opus 5.5 · Effort: High**
Two new names in the formula language, in `evaluator.ts` and `validator.ts`, which every formula of every
template goes through. The shape is settled and follows the 50D2 text-function pattern; the hard part is
that the two new functions take bare COLUMN names (like `col_sum`), not values, so they need their own
branch in both files. The failure mode is silent: a certificate sentence that is wrong by one character.
Task 1 pins every sentence against the Excel before anything is built. STOP if any existing test fails, if
a template that does not use the new functions evaluates differently than today, or if making a test pass
needs an edit to an existing test.

## Context for a fresh session
- ADR: `docs/adr/ADR-017-report-blocks.md` D6/D7 (report text). Previous phase: `docs/PHASE_50D3_RESULT.md`
  (moves to `docs/completed/` in Task 4). Status: `docs/PHASE_50_STATUS.md`.
- Excel source: `docs/reference/FORCE_RECORD_FINAL.xlsm`, sheet Report. Read by the planner 2026-10-16:
  - W142 (count): `COUNTIFS(points,">0",points,"<"&0.2*F_N)` — points in the reporting unit.
  - W143 (crossover): the first point equal to the point in the row before it whose standard differs in
    the first 11 characters of its name (= the equipment code, e.g. `CAL-FRC-003`).
  - W144–W146 (accredited minimum, count, list): MINIFS over the CMC sheet (1 N), compared with points in
    kN — a unit mismatch. The app does NOT copy this (owner decision Q3 below).
  - W147 (the sentence), parts joined then TRIM:
    1. `IF(AND(W142>=1,W142<5), "Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information. ")`
       (the dash is U+2013 EN DASH)
    2. `IF(ISNUMBER(W143), "In accordance with ISO 7500-1 multi-range verification, the two " & <point> & " " & <unit> & " calibration points define the crossover between the low-capacity and high-capacity load cells. ")`
    3. `IF(W145>0, "Measurement results at the " & <list joined ", "> & " " & <unit> & " point" & IF(W145>1,"s","") & " lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results. ")`
       (the apostrophe is the plain ASCII `'`)
  - A158 = `IF(W147="","","Remark:  "&W147)` — two spaces after the colon. Same for the 2nd direction
    (W235 → A247).
  - Cached values for the 49I golden data (both directions): W142 = W230 = 2, no crossover, 0 non-accredited;
    A158 = A247 =
    `Remark:  Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.`
- Verified by the planner on 2026-10-16, read from `C:\Users\seela\Desktop\LIMS-New`:
  - `src/modules/recorder/formula/textFunctions.ts` (206 lines): `TEXT_FUNCTION_ARITY` :38 (FIXED, NUMTEXT,
    DECIMALS), `isTextFunction` :67, `textFunctionArity` :72, `textOnlyMessage` :81, `callTextFunction`
    :112 (takes already-evaluated args), `writeDecimal` :186 and `asRecorded` :191 (NUMTEXT's writing).
  - `src/modules/recorder/formula/evaluator.ts` (782 lines): Ternary evaluates only the chosen branch
    :379-387; text names :418; a bare column name in block context throws "is a measurement column" :537-546;
    `evaluateComparison` :583 (`==`/`!=` are `===`/`!==`, so `x != ""` works on text or number);
    `evaluateCall` :613, aggregate branch :622-632, text-function branch :652 (block context with
    `textPlaceholder`, not in a function body); `evaluateColumnAggregate` :705-757 (empty cell →
    awaitingInput, column absent from every row → invalidComputation, no rows → awaitingInput).
  - `src/modules/recorder/formula/validator.ts` (938 lines): `resolveExpression` :289;
    `namesHandledAsAggregateArguments` :298 (skipped at :400); aggregate branch :306-347 (bare Identifier,
    must be in `template.columns`); text-function branch :361-379; text names :423.
    The formula module is deliberately standalone and imports nothing from `services/` (comment :133-139).
  - `src/services/recorderTemplateMockup.ts`: text blocks filled :575-598 in block context with
    `rows: filledRowData` — the rows that hold data, in row order (:481-485, Phase 49K); a row's data starts
    as its typed cells, so the standard column holds the composite key (:421).
  - `src/services/referenceStandardVariables.ts`: the standard cell is `"<equipmentId>::<equationId>"`,
    `makeStandardKey` / `parseStandardKey` :222-240.
  - `src/services/reportBlockText.ts`: `interpolateBlockText` :95 returns each placeholder's value as
    `String(value)`, untrimmed; the expression between the braces is trimmed.
  - `src/services/__tests__/fixtures/forceIso7500Template.ts`: section M columns `PT` (number), `STD`
    (standard) :164-165; formula column `CMC` = `"-" if M_PT == 0 else cmc(DIR_IS_T, M_PT * REPORT_TO_N)`;
    summary `FN` = `col_max(M_PT)` :230; custom function `cmc` returns `"-"` when the force in newtons is
    below 1 or above 247000.
  - Test patterns: `src/services/__tests__/phase50d2CertificateText.test.ts` (Force golden inputs per
    direction, `forceEnv` :320 builds the env map incl. REPORT_TO_N), `phase50d3FreeRemark.test.ts`
    (text names per direction, `evaluateMockup(…, textNames)`).
  - Tests at start of phase (from 50D3 RESULT): 183 files, 3343 tests, tsc 0.

**The problem.** The owner wants the Excel's three automatic Remark sentences on the certificate, stored in
the template as editable conditions and wording (decision 2026-10-13). Rule 1 can already be written: a
0/1 helper column and `col_sum`. Rules 2 and 3 cannot: the language has no way to compare a row with the row
before it, and no way to write a list of points as text.

**Owner decisions (2026-10-16).**
- Q1. 20 % rule as the Excel: print when 1–4 points (excluding zero) are below 20 % of F_N; 5 or more → no
  sentence.
- Q2. Crossover as the Excel: the same calibration point in two consecutive rows, measured with two
  different load cells (different equipment). Same equipment with another equation does NOT count. Only the
  first crossover is named.
- Q3. Non-accredited = every point other than zero whose CMC column shows "-" (below 1 N or above 247,000 N,
  compared in newtons — not the Excel's unit mismatch).
- Agreed defaults: numbers print as recorded with a thousands comma (NUMTEXT); the Excel's "#,##0.###"
  differs only for a point with more than 3 decimals (e.g. 0.0005 prints "0.0005", Excel "0.001"). The free
  Remark (50D3) follows the automatic sentences in the same "Remark:" line. No owner screen check in this
  phase; the real Force template gets the sentences in 50H.

**The design (planner's).**
Two new report-text-only functions. Each takes two bare column names (like `col_sum`), reads the block
context's `rows`, and returns TEXT, `""` when there is nothing to print:
- `POINTS_WHERE(PT, FLAG)` — the PT value of every row whose FLAG cell is the number 1, in row order, each
  written as NUMTEXT writes it, joined with `", "`. FLAG 0 → skipped. FLAG empty in a row → awaitingInput;
  FLAG not a number → invalidComputation; PT empty / not a finite number in a flagged row → the same.
- `CROSSOVER_POINT(PT, STD)` — for rows 2…n in order, the first row whose PT equals the PT of the row before
  it (`===`) and whose STD equipment differs from the row before's; returns that PT written as NUMTEXT.
  None → `""`. Equipment = the text before the first `::` of the STD cell; written locally (the module is
  standalone), with a test asserting it agrees with `parseStandardKey`. In a compared pair: PT empty →
  awaitingInput; STD empty → awaitingInput ("No reference standard has been selected…"); STD not a
  `<equipment>::<equation>` key → invalidComputation.
- Both, like the aggregates: no rows → awaitingInput; a column absent from every row → invalidComputation
  "'X' is not a known column."; in a column formula, summary field or table block → refused by Verify with
  `textOnlyMessage`, and at run time fall through exactly as today (a custom function of that name keeps
  working, as for FIXED).
- Verify, in a text placeholder: exactly 2 arguments, each a bare Identifier naming a template column
  (messages worded like the aggregate ones); the arguments are added to the "handled" set so they are not
  reported as columns in block context.

How a template writes the three rules (this is the test text block `REM`; in a real template it is one line
with no line breaks — shown split here only for reading). Helper columns, added at the END of section M:
- `B20` = `1 if M_PT > 0 and M_PT < 0.2 * SUMMARY_FN else 0`
- `NA`  = `1 if M_PT > 0 and M_CMC == "-" else 0`

Let C20 = `col_sum(M_B20) >= 1 and col_sum(M_B20) < 5`, CX = `CROSSOVER_POINT(M_PT, M_STD) != ""`,
NA = `col_sum(M_NA) > 0`. The block text is these placeholders back to back, with nothing between them:
```
{"Remark: " if (C20) or (CX) or (NA) or REMARK != "" else ""}
{" Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information." if C20 else ""}
{" In accordance with ISO 7500-1 multi-range verification, the two " if CX else ""}{CROSSOVER_POINT(M_PT, M_STD)}{" " if CX else ""}{DIR_UNIT if CX else ""}{" calibration points define the crossover between the low-capacity and high-capacity load cells." if CX else ""}
{" Measurement results at the " if NA else ""}{POINTS_WHERE(M_PT, M_NA)}{" " if NA else ""}{DIR_UNIT if NA else ""}{" point" if NA else ""}{"s" if col_sum(M_NA) > 1 else ""}{" lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results." if NA else ""}
{" " if REMARK != "" else ""}{REMARK}
```
(C20, CX and NA are written out in full in the real text.) Each sentence starts with one space and "Remark:"
has one, so the result is "Remark:  " + the sentences joined by single spaces, with no trailing space —
the Excel's A158 after TRIM.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50D3B_PROMPT_AUTOMATIC_REMARK.md — this file (decisions Q1–Q3, the design, the expected
    sentences)
  - src/modules/recorder/formula/textFunctions.ts — whole file
  - src/modules/recorder/formula/evaluator.ts — :379-387, :412-420, :530-550, :583-590, :613-660, :705-757
  - src/modules/recorder/formula/validator.ts — :125-140, :289-400
  - src/services/recorderTemplateMockup.ts — :329-345, :414-485, :575-605
  - src/services/referenceStandardVariables.ts — :210-240
  - src/services/__tests__/fixtures/forceIso7500Template.ts — whole file
  - Test patterns to copy: src/services/__tests__/phase50d2CertificateText.test.ts (Force golden inputs,
    forceEnv), src/services/__tests__/phase50d3FreeRemark.test.ts (text names, evaluateMockup, verifyTemplate)
Locate every block by its content and report the lines you find. Do not re-survey anything else.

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
Copy every existing file you will edit to the session temp folder before editing.
Run `npm test` and `npx tsc --noEmit`; record the baseline (expected 183 files, 3343 tests,
0 tsc errors). Search src/ for POINTS_WHERE and CROSSOVER_POINT (as a custom function, column, input or
summary id in any fixture or code); any hit → STOP and report. Search src/ for every use of isTextFunction,
textFunctionArity and callTextFunction and report each hit (a list shown to users would not gain the new
names unless it reads TEXT_FUNCTION_ARITY — report it, do not change it).

## Task 1 — Gate: new tests, written first and failing
Create src/services/__tests__/phase50d3bAutomaticRemark.test.ts. Nothing else starts until it exists and
fails for the right reasons. Everything goes through evaluateMockup (block context), verifyTemplate and the
exported functions — never a private helper.

Strings used below (exact, copy them):
  S1 = "Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information."
  S2(p, u) = "In accordance with ISO 7500-1 multi-range verification, the two " + p + " " + u + " calibration points define the crossover between the low-capacity and high-capacity load cells."
  S3(list, u, s) = "Measurement results at the " + list + " " + u + " point" + s + " lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results."
  LINE(parts) = parts.length === 0 ? "" : "Remark:  " + parts.join(" ")
Assert the en dash in S1 is U+2013 and the apostrophe in S3 is U+0027.

REM = the text block of "The design", built in the test as one string with no line break, C20/CX/NA
written out in full. Standards: A = makeStandardKey('CAL-FRC-003', 'eq1'), A2 = makeStandardKey('CAL-FRC-003',
'eq2'), B = makeStandardKey('CAL-FRC-004', 'eq1'), C = makeStandardKey('CAL-FRC-005', 'eq1').

  A. A small test template WITH one direction (Tension), section M: PT (number), STD (standard),
     CMC (formula, as in the Force fixture), B20 and NA (as in "The design"), summary FN = col_max(M_PT),
     custom function cmc copied from the Force fixture, text block REM. Env carries REPORT_TO_N (1000 for kN,
     1 for N) and DIR_IS_T = 1; text names { DIR_NAME: 'Tension', DIR_UNIT: <unit>, UUC_UNIT: 'N',
     REMARK: <remark> }. Each case: rows as (point, standard); the REM text must EQUAL the expected string
     and have no unresolved marker.
      1. kN; 0A 20A 40A 60A 80A 100A; ""                 → ""
      2. kN; 0A 5A 10A 20A 50A 100A; ""                  → LINE([S1])
      3. kN; 0A 2A 4A 6A 8A 10A 50A 100A; ""             → ""   (5 points below 20 %)
      4. kN; 0A 20A 50A 100A; ""                         → ""   (20 is not below 20 % of 100)
      5. kN; 0A 20A 50A 50B 100B; ""                     → LINE([S2("50","kN")])
      6. kN; 0A 20A 50A 50A2 100A2; ""                   → ""   (same equipment, other equation)
      7. kN; 0A 20A 50A 50B 80B 80C 100C; ""             → LINE([S2("50","kN")])   (first only)
      8. N;  0A 1000A 2000A 2000B 5000B; ""              → LINE([S2("2,000","N")])
      9. N;  0A 0.9A 1A 2A 3A 4A; ""                     → LINE([S3("0.9","N","")])
     10. kN; 0A 100A 200A 250A 300A; ""                  → LINE([S3("250, 300","kN","s")])
     11. kN; 0A 0.0005A 2A 50A 50B 100B 250B; "Grip replaced."
                                                          → LINE([S1, S2("50","kN"), S3("0.0005, 250","kN","s"), "Grip replaced."])
     12. kN; rows of case 1; "Grip replaced."            → "Remark:  Grip replaced."
  B. Golden: the Force fixture plus B20 and NA appended to section M (in the test, not in the fixture file)
     and the REM block, 49I golden inputs per direction (as phase50d2CertificateText), REMARK "". Tension and
     Compression REM text each EQUALS the Excel's cached A158 / A247 (in "Context" above).
  C. The functions on their own (evaluate in block context with textPlaceholder):
     POINTS_WHERE: no flagged row → ""; FLAG empty in a row → awaiting-input; FLAG "x" → invalid-computation;
     no rows → awaiting-input; unknown column → invalid-computation.
     CROSSOVER_POINT: no equal neighbours → ""; equal PT with STD empty → awaiting-input; STD "no-key" in a
     compared pair → invalid-computation; the local equipment split agrees with parseStandardKey for
     "CAL-FRC-003::eq1", "X::a::b" and "::eq" (null from parseStandardKey ↔ invalid here).
  D. Verify (verifyTemplate): REM in a text block → no issue; POINTS_WHERE / CROSSOVER_POINT in a column
     formula, a summary field and a table block → "'<name>' can only be used inside report text."; in a text
     block with 1 argument, with an expression argument (M_PT * 2) and with a name that is not a column →
     an issue each (report the exact messages).
  E. Isolation: a custom function named POINTS_WHERE in a column formula still evaluates as the custom
     function (as for FIXED).
Run it: it must FAIL for the right reasons. Record the output.

## Task 2 — The two functions
  - textFunctions.ts: add POINTS_WHERE and CROSSOVER_POINT as their own set (they take column names, so
    they are NOT added to TEXT_FUNCTION_ARITY / callTextFunction). Export: a test for the name, their
    arity (2), and one pure function per name taking (rows, ptColumn, otherColumn) that returns the text or
    throws awaitingInput / invalidComputation as in "The design". Write numbers with the existing
    writeDecimal(asRecorded(x)). Update the header comment.
  - evaluator.ts: in evaluateCall, next to the text-function branch (:652) and under the same condition
    (block context, textPlaceholder, not in a function body), dispatch the two names with the BARE column
    names of their arguments and context.rows. Arguments that are not two Identifiers → invalidComputation.
    No probe event. Nothing else in the file changes.
  - validator.ts: in a text placeholder, exactly 2 Identifier arguments naming template columns, added to
    namesHandledAsAggregateArguments. Outside a text placeholder: textOnlyMessage, unless the template
    declares a custom function of that name (same rule as :367-378).
  - docs/FORMULA_REFERENCE.md: in "Report text only / ใช้เฉพาะในประโยครายงาน" append one line per function,
    English and Thai, each with a short example. Change nothing else in the file.
Run Task 1: all of it passes. Full suite: every old test passes unchanged.

## Task 3 — Isolation proof
Run unedited: blockContextIsolation.test.ts, standardNamespaceIsolation.test.ts, phase50d2CertificateText.test.ts,
phase50d3FreeRemark.test.ts, phase49iForceTemplate.test.ts. All pass.

## Task 4 — Housekeeping
Move docs/PHASE_50D3_PROMPT_FREE_REMARK.md and docs/PHASE_50D3_RESULT.md into docs/completed/ (50D3 is
closed: planner-verified and owner-checked 2026-10-16). If any other file of an already closed phase is in
the docs/ root, move it too and list it. Do NOT move PHASE_50_STATUS.md, FORMULA_REFERENCE.md or this
phase's files.

## Task 5 — Report
Write docs/PHASE_50D3B_RESULT.md containing:
  1. Pre-work output (full paths), baseline totals, and the search results from pre-work.
  2. Task 1 failing output, then passing output.
  3. Each source file changed, with line ranges and a one-line reason. Show in full: the two functions,
     the evaluator branch, the validator branch.
  4. The REM block text exactly as used in the test (one line), so 50H can paste it.
  5. `git diff --stat` for tracked files; the full content of the new test file.
  6. npm test totals after (0 failures, no existing test edited — list every test file changed, which must
     be only the new one) and tsc 0.
  7. Anything in this prompt that proved wrong.
  8. `git status`: each entry changed compared with the start; the files moved in Task 4.

## Constraints
  - Touch ONLY:
      - src/modules/recorder/formula/textFunctions.ts, evaluator.ts (evaluateCall only), validator.ts
        (resolveExpression only)
      - docs/FORMULA_REFERENCE.md (append only)
      - src/services/__tests__/phase50d3bAutomaticRemark.test.ts (new), docs/PHASE_50D3B_RESULT.md, and the
        moves under Task 4
    Anything else: stop and ask.
  - Do NOT edit builtins.ts, numeric.ts, trace.ts, reportBlockText.ts, recorderTemplateMockup.ts,
    calibrationRecordService.ts, any component or page, any PDF file, the Force fixture files, or any
    recorder template in Firestore.
  - Do NOT add the new names to BUILTIN_FUNCTIONS, COLUMN_AGGREGATES, TEXT_PLACEHOLDER_NAMES, help,
    autocomplete or the variable list.
  - Do NOT build: the Force template's sentences or helper columns in Firestore (50H), any PDF change, a
    change to commit / review / Approve, a new summary type, text joining with `+`.
  - Do NOT fix the 50D3 wording open items ("These six…", the TestDataRecordPreview comment,
    effectiveBlockText's comment).
  - Do NOT modify, skip or weaken any existing test. If one fails, stop and explain.
  - Do NOT add dependencies. Do NOT start the dev server, log in, use real Firestore, run admin scripts,
    commit a record, commit to git, stash, switch branches, or use GitHub / any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_50D3B_RESULT.md` shows:
- The new test failed first and passes after: all 12 cases give exactly the expected sentence (or nothing),
  and the Force golden data gives exactly the Excel's A158 and A247.
- All tests pass, no existing test edited, tsc 0, only the named files changed, 50D3 files in
  `docs/completed/`.

No screen check by the owner in this phase (agreed 2026-10-16); the sentences go into the real Force
template, and are seen on screen, in 50H.
