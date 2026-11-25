# Phase 78 — Reference Case + comparison engine

## Model and effort
**Claude Opus 5 · Effort: Maximum**

Only new files are written, but the failure mode is silent: a comparator that says "match" for a value that does not
match becomes signed validation evidence in Phases 79–80. The types written here are also what the Validation Dossier
will store. The hard part is Task 1: the comparator must compute through the same functions Commit uses, and Reference
Case no. 1 must pass on the unmodified Rev.3 template without anyone adjusting an expected value.

Stop the session, and do not work around it, if: (a) any line of Reference Case no. 1 fails on the unmodified template;
(b) the work seems to need an edit to an existing file; (c) a fact stated in this prompt is wrong.

## Context for a fresh session

Governing documents: `docs/adr/ADR-018-recorder-template-validation.md` (D5 :116-131, D6 :133-149, D7 :151, D12 :211),
`docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` § Validation (:211-249), `docs/PHASE_78_STATUS.md` (owner rulings R1–R9 and
the five agreed items). Previous RESULT: `docs/completed/PHASE_77_RESULT.md` (test baseline, §2).

Facts the planner read on 2026-11-11.

**How a record is computed**
- Commit evaluates a template that has directions one direction at a time, in `evaluateDirectionsForCommit`
  `src/services/calibrationRecordService.ts:457`. It is NOT exported. Per enabled direction (:467) it calls
  `effectiveDirectionUuc` (:503), `environmentToEnvMap` (:504-515), keeps only the rows that hold data (:529-531),
  normalises the remark (:540) and calls `evaluateMockup` (:541-553) with
  `{ DIR_NAME: direction.label, DIR_UNIT: data?.reportUnit ?? null, UUC_UNIT: uuc.uucUnit, REMARK: remark }`.
- The live record screen uses the same two functions: `recalculateRecord` `src/services/recordRecalculation.ts:52`
  calls `environmentToEnvMap` (:84) then `evaluateMockup` (:92), without the text names.
- `environmentToEnvMap` `src/services/recordEnvironment.ts:153`; `enabledDirections` :295; `effectiveDirectionUuc` :309;
  `UucItemText` :385.
- `evaluateMockup` `src/services/recorderTemplateMockup.ts:339`; `isRowEmpty` :84; `MockupCellResult` :95;
  `MockupResult` :100 (`rows`, `summary`, `blocks`, `texts?`, `warnings?`); `StandardsById` :55.
- `recordCheckboxIds` `src/services/recorderTemplateValidation.ts:515`; `directionIds` :219; `directionInputIds` :253.
- `normaliseRemark` `src/services/reportBlockText.ts:174`; `InterpolationResult { text, unresolved }` :73.

**How a value becomes printed text**
- A column value: `formatColumnValueForDisplay` `src/services/recordingGridDocument.ts:449`, documented at :441 as the
  single source of truth for rendering one column value. The certificate's record table calls it
  (`src/services/pdf-renderers/renderRecordTable.ts:352`).
- A report text block: `evaluateMockup(...).texts[blockId].text`. Commit freezes exactly that string
  (`frozenReportText`, `calibrationRecordService.ts:438`).
- A per-direction value such as a summary field reaches a PDF only through a report text block
  (`docs/completed/PHASE_54C2_PROMPT_FORCE_RECORDER_REV3.md:47-48`). So a summary field has no printed-text check of its own.
- The Force columns carry no unit or conversion fields (`src/services/__tests__/fixtures/forceIso7500Template.ts:163-223`,
  `forceIso7500Rev3Template.ts:61-74`), so no display conversion runs before the formatting.

**Golden data (all under `src/services/__tests__/`)**
- `fixtures/forceIso7500Excel.ts`: `EXCEL` (:10) — `job`, `standards`, `directions.Tension` (:78) and
  `directions.Compression` (:540), each with `rows[10]` of `{ input, excel }`, `residualZero`,
  `temperatures_run1_run2_run3_run3prime`, `summary`. An `excel` object has 27 keys; `null` or `"-"` means a dash.
- `fixtures/forceIso7500Rev3Template.ts`: `FORCE_REV3_TEMPLATE` (:123). 54 columns in section M and 32 report blocks
  (`phase54c2ForceRev3Template.test.ts:270-275`), every block of kind 'text' (`fixtures/forceIso7500CertificateTemplate.ts:159-167`,
  `fixtures/forceIso7500Rev3Template.ts:110-121`). Decimals: `DECIMALS` (:39).
- Directions `T` "Tension" (enabled by `TENS`) and `C` "Compression" (enabled by `COMP`); direction inputs `Z1`–`Z3`;
  checkbox `REV` (`fixtures/forceIso7500Template.ts:65-81`). Summary fields FN, F0, F0CLSN, WORSTN, CLSN, CLS, LLV (:229-247).
- How the existing tests build the inputs from `EXCEL`: `phase54c2ForceRev3Template.test.ts:115-209`
  (standards :127-132, rows :134-140, environment :143-154, all checkboxes ticked :156-157, zeros :159-162,
  `recalc` :165-180, `evaluateDirection` :191-209).
- The Phase 49I comparison rule: `phase49iForceTemplate.test.ts` tolerance :122-123 (relative 1e-9, absolute 1e-12),
  `mismatch` :126-139, keys compared exactly :43 (CLS, CMC, REPU), the summary list :207-216.
- The certificate prints 12 section-M columns: `scripts/createForceCertificatePdfTemplate.ts:82-83`.
- New in this phase: `docs/PHASE_78_WORKBOOK_VALUES.md` — 240 printed table strings (Report sheet), 240 UncBudget
  values, the 64 expected block texts and where each text comes from. Read by the planner from the workbook.

**Tests and repo**
- Baseline after Phase 77: 284 files, 5013 tests, 0 failed, with `npx vitest run --testTimeout=30000`
  (`docs/completed/PHASE_77_RESULT.md` §2). Unverified today — Task 1 measures it again.
- Branch `feature/trace-ui` at 4cf4cb4. 19 modified tracked files and many untracked ones (Phases 71–77, not committed).
  A second worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` exists. Leave all of it alone.
- No Tier 2 code exists: searching `src/`, `functions/src`, `scripts/` for `ReferenceCase` finds nothing (2026-11-11).

**The problem.** ISO/IEC 17025:2017 7.11.2 and 7.11.6 need retained evidence that a Recorder Template version computes
and prints correct values. Today that evidence exists only as developer tests. This phase builds the first piece of
ADR-018 Tier 2: a Reference Case (inputs + expected values) and a comparison engine that says, value by value, whether
the app's result matches, and for a mismatch whether the calculation or only the printed text is wrong (D5). No screen,
no storage, no PDF — those are Phases 79–80.

**Owner rulings that shape this phase** (2026-11-11): R6 the case comes from the fixed workbook, not from a hand
calculation, so it proves only that the app reproduces `FORCE_RECORD_FINAL.xlsm`; R7 printed text is checked for the
12 certificate columns and all 32 text blocks; R8 the 12 UncBudget columns of Rev.3 are checked against the workbook;
R9 where LIMS deliberately differs from the workbook the expected value is the owner's decision and is marked as a
deviation.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_78_PROMPT_REFERENCE_CASE_COMPARISON.md — this file
  - docs/PHASE_78_WORKBOOK_VALUES.md — the JSON block Task 1 copies, and what each part means
  - docs/adr/ADR-018-recorder-template-validation.md :116-149 — D5 and D6, the rules this engine implements
  - src/services/calibrationRecordService.ts :433-600 — the Commit wiring you mirror (READ ONLY)
  - src/services/recordEnvironment.ts :153-198 and :295-322 — environmentToEnvMap, enabledDirections, effectiveDirectionUuc
  - src/services/recorderTemplateMockup.ts :84-135 and :339-350 — isRowEmpty, the result types, evaluateMockup's parameters
  - src/services/recordingGridDocument.ts :395-460 — formatColumnValueForDisplay
  - src/services/reportBlockText.ts :73-78 and :174 — InterpolationResult, normaliseRemark
  - src/services/__tests__/phase49iForceTemplate.test.ts :38-139 and :207-224 — the comparison rule and the summary list
  - src/services/__tests__/phase54c2ForceRev3Template.test.ts :113-209 — how the inputs are built from EXCEL
  - src/services/__tests__/fixtures/forceIso7500Excel.ts :1-110 and :505-540 — the shape of EXCEL
  - src/services/__tests__/fixtures/forceIso7500Rev3Template.ts — the template under test (do NOT edit)
  - src/types/index.ts :1039-1062, :1114-1125, :1165-1245, :1273-1280, :1332-1375 — only the types you use
Do not survey anything else. Work only in the local folder C:\Users\seela\Desktop\LIMS-New; never GitHub or a cloud copy.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui (HEAD 4cf4cb4). Expected worktrees: the main folder and
.claude/worktrees/phase-75-email-code-login-5aad3b — do not touch, prune or delete the second one.
Expected: 19 modified tracked files before you start. Save the `git status --short` output; Task 4 compares against it.
Do not start or stop the dev server.

## Task 1 — the gate: Reference Case no. 1 passes on the unmodified template
Nothing in Task 2 or 3 starts until this passes.

1a. Baseline. Run `npx vitest run --testTimeout=30000` and `npx tsc --noEmit`. Record files / tests / failed and the
    tsc result. Do not use `npm test` (it rewrites test-results/).

1b. NEW src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts
      export const FORCE_WORKBOOK_78 = <the JSON block of docs/PHASE_78_WORKBOOK_VALUES.md> as const;
    Copy the block by script, not by hand. Prove it: extract the block from the doc and from your file and show that
    they are byte-identical. A short header comment says where the values come from. Do not retype, reformat or
    "correct" any value. Keep the \uXXXX escapes as they are.

1c. NEW src/services/referenceCaseComparison.ts — pure: no Firestore, no React, no dates, no randomness. It must not
    import anything from a __tests__ folder. Export these types (names and fields exactly; they become the dossier's
    stored shape in Phase 79, so every value in them must be plain JSON):

      /** ADR-018 D6. */
      export type ReferenceCaseSource = 'hand-calculation' | 'legacy-workbook' | 'published-example' | 'pt-ilc';

      export interface ExpectedValue {
        /** The full-precision value (D5, first rule). A string must be equal; a number uses the case tolerance. */
        stored?: number | string;
        /** Compare a stored NUMBER with ===, no tolerance (a class, the CMC, the 2-significant-figure U). */
        exact?: true;
        /** The text as printed (D5, second rule): an exact string. Columns only. */
        reported?: string;
        /** Present when this expected value deliberately differs from the case's source: what differs, whose decision. */
        deviation?: string;
      }
      export interface ExpectedText { text: string; deviation?: string }

      export interface ReferenceCaseDirectionInput {
        rows: RecordRow[];                    // every row must hold data
        reportUnit: string;
        inputs?: Record<string, string>;      // direction input boxes, as typed
        uucResolution?: string;               // override of the Job item's value, as RecordDirectionData
        uucUnit?: string;
        remark?: string;
      }
      export interface ReferenceCase {
        id: string;
        title: string;
        source: ReferenceCaseSource;
        sourceNote: string;
        /** D5: declared per case. A stored number passes when |app − expected| <= absolute OR <= relative × |expected|. */
        tolerance: { relative: number; absolute: number };
        inputs: {
          uucResolution: string;                    // the Job item's resolution text
          uucUnit: string;                          // the Job item's unit text
          recordInputs: Record<string, boolean>;    // checkbox record inputs; only true counts as ticked
          environment: RoundEnvironment[];
          standards: StandardsById;
          directions: Record<string, ReferenceCaseDirectionInput>;   // keyed by direction id
        };
        expected: Record<string, {                  // keyed by direction id
          rows: Array<Record<string, ExpectedValue>>;                // rows[i] = input row i; keys like 'M_F1'
          summary: Record<string, Pick<ExpectedValue, 'stored' | 'exact' | 'deviation'>>;   // keys like 'FN'
          texts: Record<string, ExpectedText>;                       // keys = text block ids
        }>;
      }

      export interface ComparisonLine {
        direction: string;
        kind: 'column' | 'summary' | 'text';
        row?: number;                         // kind 'column' only: index into the case's rows
        key: string;                          // 'M_F1', 'FN', 'OVERALL'
        check: 'stored' | 'reported';
        expected: number | string;
        actual: number | string | null;       // null when the app gave no value
        outcome: 'pass' | 'fail';
        defectClass?: 'calculation' | 'reported-text';   // failed lines only
        detail?: string;                      // failed lines only: why, with both values
        deviation?: string;                   // copied from the case
      }
      export interface NotCheckedEntry {
        direction: string;
        kind: 'column' | 'summary' | 'text';
        key: string;
        rows?: number[];                      // kind 'column' only: the rows with no stored expected value
      }
      export interface ReferenceCaseRun {
        caseId: string;
        templateId: string;
        templateName: string;
        templateVersion: number;
        source: ReferenceCaseSource;
        tolerance: { relative: number; absolute: number };
        lines: ComparisonLine[];
        notChecked: NotCheckedEntry[];
        counts: { stored: { pass: number; fail: number }; reported: { pass: number; fail: number } };
        /** Largest |app − expected| / |expected| among stored numbers compared with the tolerance; null when none. */
        worstRelativeDifference: { value: number; direction: string; row?: number; key: string } | null;
        passed: boolean;                      // true when no line failed (notChecked does not change it)
      }

      export function runReferenceCase(template: RecorderTemplate, referenceCase: ReferenceCase): ReferenceCaseRun

    Evaluation — mirror Commit (calibrationRecordService.ts:457-553) with the SAME functions, nothing of your own.
    For each direction of enabledDirections(template, inputs.recordInputs), in template order:
      data = inputs.directions[direction.id]
      uuc  = effectiveDirectionUuc({ uucResolution: inputs.uucResolution, uucUnit: inputs.uucUnit }, data)
      env  = environmentToEnvMap(inputs.environment, data.reportUnit, uuc,
               { checkboxIds: recordCheckboxIds(template), values: inputs.recordInputs },
               { directionIds: directionIds(template), current: direction.id,
                 inputs: { ids: directionInputIds(template), values: data.inputs } })
      result = evaluateMockup(template, data.rows, env, inputs.standards, {},
               { DIR_NAME: direction.label, DIR_UNIT: data.reportUnit ?? null, UUC_UNIT: uuc.uucUnit,
                 REMARK: normaliseRemark(data.remark ?? '') })
    No arithmetic, parsing, rounding or number formatting of your own anywhere in this file, except the tolerance test
    below.

    Refuse (throw an Error with a plain sentence) before comparing when:
      the template has no directions · the template declares recordStandards · the template has a report block of
      kind 'table' · no direction is enabled by the case · an enabled direction has no inputs or no expected entry ·
      the case has an expected entry for a direction that is not enabled · expected.rows and the input rows differ in
      length · an input row is empty (isRowEmpty).

    Lines, in this fixed order: directions in template order; within one, the rows in order, and for each row the
    expected keys in the template's column order (a key the template does not have goes last), `stored` before
    `reported`; then the summary fields in template order; then the texts in the template's reportBlocks order.

      stored line
        - no such cell, or the cell has an error  → fail, 'calculation'; detail = the error kind and message
        - expected is a string                    → pass only when the app's value === it (so "-" works both ways)
        - expected is a number, the app's is not  → fail, 'calculation'
        - exact                                   → pass only when ===
        - otherwise                               → pass when diff <= tolerance.absolute or diff <= tolerance.relative × |expected|
                                                    (the rule of phase49iForceTemplate.test.ts:136-137)
        A failed stored line is always 'calculation'.
      reported line (a column cell)
        - actual = formatColumnValueForDisplay(cell value, the template's column for that key); pass only when === expected
        - the cell has an error, or its value is a boolean, or the template has no such column → fail
        - defectClass: 'calculation' when that same cell has an error or its own stored line failed (the text is wrong
          because the number is wrong); otherwise 'reported-text'.
      text line
        - actual = result.texts[blockId].text; pass only when === expected.text AND that block's `unresolved` is empty
        - a failed text line is 'reported-text'. When the same direction also has a failed 'calculation' line, the
          detail ends with: "May follow from the calculation failures in this direction."
      Every failed line has defectClass and detail. No passed line has either.

    notChecked, per enabled direction, in template order: every formula column (type 'formula' with an expression) where
    at least one row has no `stored` expected value (with those row indexes); every summary field with no `stored`
    expected value; every text block with no expected text.

1d. NEW src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
      export const FORCE_REV3_REFERENCE_CASE_1: ReferenceCase
    Built in code from EXCEL and FORCE_WORKBOOK_78 — no value typed by hand:
      id 'force-iso-7500-1-rev3-case-1' · source 'legacy-workbook' · sourceNote = EXCEL.source plus the two doc names
      (docs/completed/PHASE_49I_EXCEL_VALUES.md, docs/PHASE_78_WORKBOOK_VALUES.md) · tolerance { relative: 1e-9, absolute: 1e-12 }
      inputs: exactly what phase54c2ForceRev3Template.test.ts:127-162 builds (standards; rows; the 16 environment rounds;
        every checkbox of the template ticked; reportUnit, uucResolution and uucUnit from EXCEL.job; Z1–Z3 as
        String(residualZero)). Direction T = EXCEL.directions.Tension, C = Compression. No remark, no UUC override.
      expected, per direction, row i:
        - every key of rows[i].excel as `M_<key>`: stored = the value, or "-" when it is null or "-";
          exact: true for CLS, CMC and REPU when the value is a number
        - M_DT: stored = summary.DT
        - the 12 keys of FORCE_WORKBOOK_78.uncBudget[direction][i] as `M_<key>`: stored = the value
        - the 12 keys of FORCE_WORKBOOK_78.printedTables[direction][i] as `M_<key>`: reported = the string
          (M_PT gets `reported` only: it is typed, not computed)
      expected summary: FN and F0 from summary.FN / summary.F0; F0CLSN = summary.F0_CLASS, WORSTN = summary.WORST_POINT_CLASS,
        CLS = summary.DIRECTION_CLASS, each exact: true; LLV = 0.001 with
        deviation "Not taken from the workbook (Report A77 prints '1 kN'). Owner decision 2026-10-11: r is converted to
        the reporting unit first; class 2 gives 100 x 0.00001 kN."
        (this is the list of phase49iForceTemplate.test.ts:207-216)
      expected texts: the 32 of FORCE_WORKBOOK_78.texts[direction]; deviation = textBasis[id].note where
        textBasis[id].basis is 'owner-decision', absent otherwise.
    The whole object must be plain JSON.

1e. NEW src/services/__tests__/phase78ReferenceCaseComparison.test.ts, group A (the gate):
      A1  run = runReferenceCase(FORCE_REV3_TEMPLATE, FORCE_REV3_REFERENCE_CASE_1): the failed lines are [] (print them
          readably when not), run.passed is true.
      A2  counts: stored { pass: 812, fail: 0 }, reported { pass: 304, fail: 0 }; 1116 lines.
          (planner's arithmetic: 40 stored values x 10 rows x 2 directions + 6 summary x 2 = 812;
           12 printed columns x 10 x 2 + 32 texts x 2 = 304)
      A3  notChecked is exactly, for T and then C: columns M_CLSN, M_B20, M_NA, M_PTNZ (rows 0–9 each) and summary CLSN
          — 10 entries. (planner's reading: these have no counterpart in the workbook)
      A4  worstRelativeDifference.value <= 1e-9.
      A5  same path: for each direction, the `actual` of every stored column and summary line equals what
          recalculateRecord (called as phase54c2ForceRev3Template.test.ts:165-180) returns for the same inputs, and the
          `actual` of every text line equals evaluateMockup's texts (called as :191-209).
      A6  the case and the run are unchanged by JSON.parse(JSON.stringify(x)); two runs are deep-equal.
    If A1–A4 do not hold exactly as written: STOP and report the lines. Never change an expected value, the tolerance,
    a fixture, the template or the counts above to make them hold. A wrong count in this prompt is a finding, not
    something to adjust quietly.

## Task 2 — one deliberate change, exactly that value reported (ACCEPTANCE 2)
Group B in the same test file. Each test works on its own copy of the case or of the template; the fixture files stay
unchanged.
  B1  Tension row 1 (2 kN) M_F1 stored × (1 + 1e-6) → exactly one failed line: T, column, row 1, M_F1, stored,
      'calculation'. Its reported line still passes.
  B2  Compression row 7 (30 kN) M_REPU reported "0.29" → "0.30" → exactly one failed line: C, row 7, M_REPU, reported,
      'reported-text'. Its stored line still passes.
  B3  Tension text OVERALL changed by one character → exactly one failed line: T, text, OVERALL, 'reported-text'.
  B4  Tension row 1 M_REPU stored + 1e-12 → fails (exact, no tolerance), 'calculation'.
  B5  the tolerance is the case's own: Tension row 1 M_F1 stored × (1 + 1e-10) still passes; with the case tolerance set to
      { relative: 0, absolute: 0 } at least one line fails and every failed line is a stored check of class 'calculation'.
  B6  a calculation defect in the TEMPLATE: column F1's expression becomes `(<original>) * 1.001`. M_F1 stored fails on
      rows 1–9 of both directions with 'calculation'; every failed reported line of a cell whose stored line failed is
      'calculation'; no line fails for M_F2, M_F3, M_UCERT, M_PCAL, M_STEMP, M_DSTD, M_VDRIFT, M_LIN, M_YLIN.
  B7  a display-only defect in the TEMPLATE: column REPU's numberFormat decimals 2 → 3. Every stored line passes; the
      failed lines are exactly the M_REPU reported lines of rows 1–9 in both directions (18 lines), all 'reported-text'.
  B8  a cell with an error: Tension row 1 input M_S1 = null. The M_F1 stored line of that row fails with 'calculation'
      and its detail carries the app's own error message. No line whose cell has an error is a pass.
  B9  dash rules: Tension row 0 M_QM stored "-" → 0 fails; Tension row 1 M_QM stored → "-" fails.
  B10 an unresolved placeholder: text block DFN becomes '{NUMTEXT(SUMMARY_NOPE)}' in a template copy → the DFN lines
      fail with 'reported-text' and the detail names what is unresolved.

## Task 3 — refusals
Group C: runReferenceCase throws, with a sentence that names the reason, for: a template with `directions: []`; a
template with a recordStandards entry; a template with a report block of kind 'table'; a case with every direction
checkbox false; a case missing `expected.C`; a case whose expected rows for T has 9 entries; a case with an empty
input row.

## Task 4 — Report
Run `npx vitest run --testTimeout=30000` and `npx tsc --noEmit` again. Write docs/PHASE_78_RESULT.md containing:
  1. the pre-work output, each full path, and the LIMS-New-Backup check;
  2. tests before and after (files / tests / failed, the command) and tsc before and after;
  3. the five new files; `git status --short` before and after, showing nothing else changed and no existing test or
     fixture has a new diff;
  4. the byte-identical proof of Task 1b;
  5. Reference Case no. 1: lines, pass/fail per check, the notChecked list, the worst relative difference and where;
  6. a table of B1–B10 and C: the change made, the lines that failed, their class;
  7. the import list of referenceCaseComparison.ts (it shows the functions used and that nothing is from Firebase);
  8. the exported types of referenceCaseComparison.ts, copied verbatim (Phase 79 is written from this);
  9. in writing: this case proves only that LIMS reproduces docs/reference/FORCE_RECORD_FINAL.xlsm (owner ruling R6),
     followed by the list of every expected value that carries a `deviation` (key and text);
  10. the known limit, in one paragraph: the engine repeats Commit's call sequence instead of calling
     evaluateDirectionsForCommit, because that function is not exported and this phase edits no existing file; if
     Commit's sequence changes, the engine does not follow by itself;
  11. everything in this prompt that proved wrong, and anything left open.

## Constraints
  - Touch ONLY these five files, all NEW:
      src/services/referenceCaseComparison.ts
      src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts
      src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
      src/services/__tests__/phase78ReferenceCaseComparison.test.ts
      docs/PHASE_78_RESULT.md
    Anything else, stop and ask. That includes src/types/index.ts (the new types live in the service file),
    calibrationRecordService.ts, every existing test and fixture, package.json, firestore.rules.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT build a screen, a Firestore collection or rules, a PDF, a badge, the record → certificate transfer check,
    any gate on publishing or recording (ADR-018 D7), a second signature (D12), or a hand-calculation case.
  - Do NOT change any workbook behaviour the template replicates (ADR-018 D6). This phase judges nothing; it compares.
  - Do NOT commit, push, deploy, touch Firestore, or start/stop the dev server. Do not delete or prune anything.
  - In the new .ts files write every character outside ASCII as a \uXXXX escape or with String.fromCharCode, as the
    existing fixtures do.
  - Scratch scripts live in the session's temp folder, not in the repo.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner can check each of these in `docs/PHASE_78_RESULT.md`:

1. Reference Case no. 1 on "Force ISO 7500-1 Rev.3": **1116 of 1116 values match** — 812 calculated values within the
   declared tolerance and 304 printed texts character for character — and the report lists the 10 values that were
   **not checked** (CLSN, B20, NA, PTNZ and summary CLSN, in both directions).
2. For each deliberate change B1–B10, the report names exactly the value(s) that failed and says whether the
   calculation or the printed text is wrong. A change to a number gives "calculation"; a change to decimals only gives
   "reported-text".
3. Tests: 5013 before (or the number measured in Task 1a), more after, 0 failed. No existing test or fixture changed.
   `git status` shows the five new files and nothing else new.
4. The report states in writing that this case proves only that LIMS reproduces `FORCE_RECORD_FINAL.xlsm` (R6), and
   lists the deviations (LLV and the 15 text blocks marked `owner-decision`).
