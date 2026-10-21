# Phase 49B — Formula engine: one standard column, LOG10/INT, UUC resolution and unit

## Model and effort
**Claude Opus 5.5 · Effort: High**
Small edits, but to files with many callers and tests, and two of the three changes feed
numbers that end up on a certificate. The failure mode is silent (a wrong a or Class), so
effort stays High. STOP rather than work around it if: the new variables would need a
change to the grid component (`RecordingGrid.tsx`), or any existing test fails.

## Context for a fresh session
Previous phase: `docs/completed/PHASE_49A_RESULT.md` (read-only fit audit). This phase
closes its gaps 1, 2 and 4. Verified by the planner on 2026-10-08 against HEAD 53d04b2:

- **Gap 1, second standard column is ignored without warning.** `findStandardColumnKey`
  returns the first `standard` column only (`src/services/recorderTemplateMockup.ts:43-50`).
  `verifyTemplate` (`src/services/recorderTemplateValidation.ts:197`) has no rule against a
  second one.
- **Gap 2, no LOG10 or INT.** `BUILTIN_FUNCTIONS` (`src/modules/recorder/formula/builtins.ts:38-117`)
  has neither. The Force certificate rounds U to 2 significant figures with Excel's
  `ROUND(x, 1-INT(LOG10(ABS(x))))`. `TRUNC` is not a substitute: for 0.61, INT(LOG10) = -1
  and TRUNC = 0. `builtinDocs.test.ts:22-27` requires a doc entry for every builtin, and
  `:64` runs each doc example.
- **Gap 4, formulas cannot read the UUC's resolution or unit.** Both are free-text fields on
  the Job item (`Equipment.resolution?: string`, `src/types/index.ts:118`; inputs at
  `src/components/JobModal.tsx:3377-3380`). They are copied into
  `contextSnapshot.item.resolution/unit` when the draft is created
  (`src/services/calibrationRecordService.ts:442-443, 624`). Record-wide values reach formulas only
  through the env map (`src/services/recordEnvironment.ts:76-86`); today that is ENV_* and `REPORT_TO_N`.

**Owner decisions (2026-10-08):**
- **D1:** the person receiving the job sets resolution and unit in the Job. If they are
  corrected in the Job later, an uncommitted record must use the corrected values. At commit,
  the values used are frozen into the record.
- **D2:** at a shared CMC band edge the lower band applies. Rounding is Excel ROUND. (Not
  built here; this is why LOG10/INT must match Excel exactly.)

**Design (planner's decision, follow it):**
- Two new record-scoped variables, named and handled exactly like `REPORT_TO_N`:
  - `UUC_RES`: the item's resolution as a number in the UUC's unit. `null` when the text
    is blank or not a finite number > 0.
  - `UUC_TO_N`: `forceUnitToNewtons(item.unit)`. `null` for an unknown unit. No
    case-folding and no new units; `src/services/forceUnits.ts` is not touched.
  - `null` must surface as awaiting-input, never a default, exactly as `REPORT_TO_N` does
    (`src/modules/recorder/formula/evaluator.ts:390-400`).
- `UUC_` becomes a reserved prefix (`validator.ts:154-160`), and `'UUC'` joins
  `RESERVED_SECTION_IDS` (`recorderTemplateValidation.ts:29`). Without this, a section
  `UUC` with a column `RES` would also be named `UUC_RES`. The planner grepped `src/` and
  found no section id `'UUC'` (column ids `UUCR1` and `UUCRES` exist in tests; they are
  unaffected).
- Live display uses the Job item that `RecordEntryPage` already loads (`state.item`,
  `src/pages/RecordEntryPage.tsx:115, 213`). Commit re-reads the current Job item, evaluates
  with its values, and writes those two values into the stored
  `contextSnapshot.item.resolution` / `.unit`. Nothing else in the snapshot changes.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_49B_PROMPT_FORMULA_ENGINE_SMALL_FIXES.md — this file (Context, decisions, design)
  - src/modules/recorder/formula/builtins.ts, builtinDocs.ts — gap 2
  - src/modules/recorder/formula/validator.ts (:140-160, :336-356), evaluator.ts (:380-410),
    variableDocs.ts, trace.ts (:300-330), index.ts — how REPORT_TO_N is declared, resolved,
    documented and traced; mirror it for UUC_RES / UUC_TO_N
  - src/services/recordEnvironment.ts — environmentToEnvMap
  - src/services/recordRecalculation.ts, src/modules/recorder/hooks/useLiveRecalculation.ts
  - src/services/calibrationRecordService.ts (:421-447 buildContextSnapshot, :693-890 commitRecord)
  - src/services/recorderTemplateValidation.ts (:29, :53-136, :197-252)
  - src/pages/RecordEntryPage.tsx (:110-270, :355-370)
  - src/pages/RecorderTemplateBuilderPage.tsx (:2600-2700 preview inputs)

## STOP GATE: FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy: run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/completed/PHASE_49A_RESULT.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Do not run firebase-admin or any script that
touches Firestore. Work only in this local folder.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the
project). Expected branch: feature/trace-ui. The tree is NOT clean, and that is expected.
Then record the baselines: `npm test` (expected 136 files / 2485 tests, all passing) and
the error count of `npx tsc --noEmit`.

## Task 1: Reject a second standard column (gap 1)
In verifyTemplate, add an issue when the template has more than one column of type
'standard', counted across ALL sections. Name both columns in the message, e.g.
"Only one 'standard' column is allowed per template; found CAL.STD and RUN.STD2."
The builder already blocks publish on any verifyTemplate issue (isTemplatePublishable,
:325). Confirm that, and do not add another path.

## Task 2: LOG10 and INT builtins (gap 2)
  - LOG10(x): base-10 log. x <= 0 → invalidComputation (an error, never NaN or -Infinity).
  - INT(x): Excel INT, which rounds DOWN toward −∞: INT(-0.3) = -1, INT(2.7) = 2.
  - Add builtinDocs entries (en + th, signature, examples). Each example must be correct,
    because the doc test runs it. Include the significant-figure pattern as an example:
    ROUND(0.6123, 1-INT(LOG10(ABS(0.6123)))) = 0.61.

## Task 3: UUC_RES and UUC_TO_N (gap 4)
Follow the Design section exactly.
  a. Formula language: reserved prefix UUC_, a UUC_VARIABLES list next to REPORT_VARIABLES,
     resolution from the env map in BOTH row and summary/block context, a variableDocs entry
     for each (en + th), and the trace shows them as record-level values like REPORT_TO_N.
  b. environmentToEnvMap takes the item's resolution and unit text and adds UUC_RES and
     UUC_TO_N. Parse resolution as: trim; Number(); finite and > 0, otherwise null. Update
     every caller: recordRecalculation, useLiveRecalculation, the RecordEntryPage trace call
     (:362), commitRecord (:788) and the builder preview.
  c. RecordEntryPage: pass state.item.resolution and state.item.unit into the hook as
     PRIMITIVE strings. Do NOT pass a new object or array per render. A changing dependency
     in useLiveRecalculation's recalc can loop renders, which is the freeze class in
     docs/reference/BUG_REPORT_RECORD_LOAD_FREEZE.md.
  d. commitRecord: read the current Job item. getJobOrThrow / findItemOrThrow already exist;
     put the read before the transaction, the same as the conversion rules at :730. Evaluate
     with its resolution and unit, and write those two values into the committed record's
     contextSnapshot.item. If the item is gone from the Job, refuse the commit with a clear
     message. Nothing else in contextSnapshot changes.
  e. Builder preview: next to the REPORT_TO_N unit input (~:2684), add a UUC resolution
     number input and a UUC unit dropdown (FORCE_UNITS + blank), feeding the same env object
     at ~:2625. Blank → null.
  f. Add 'UUC' to RESERVED_SECTION_IDS.

## Task 4: Tests (NEW files only)
Create src/modules/recorder/formula/__tests__/phase49bBuiltinsAndUuc.test.ts and
src/services/__tests__/phase49bRecordUucVariables.test.ts covering at least:
  - LOG10(100) = 2; LOG10(0) and LOG10(-1) error; INT(-0.3) = -1; INT(2.7) = 2;
    ROUND(0.6123, 1-INT(LOG10(ABS(0.6123)))) = 0.61; the same for 2.675 → 2.7 and 0.0456 → 0.046.
  - verifyTemplate: one standard column passes; two (same or different sections) fail; a
    section id 'UUC' fails.
  - environmentToEnvMap: resolution '0.01' + 'kN' → UUC_RES 0.01, UUC_TO_N 1000; '' and 'abc'
    and '0' and '-1' → null; unit 'kgf' (lower-case f) → null.
  - evaluateMockup: UUC_RES * UUC_TO_N in a row formula and in a summary field gives the value;
    with null it gives awaiting-input, not 0 or 1. An unknown name such as UUC_FOO is a
    validation issue.
  - commitRecord uses the CURRENT Job values, not the draft's stale snapshot. Mock the job
    read the same way existing calibrationRecordService tests do. If the existing tests have
    no such mock, STOP and report instead of inventing one.

## Task 5: Report
Write docs/PHASE_49B_RESULT.md with:
  - the pre-work output;
  - test and tsc baselines before, and both after (tests: before + new = after, all
    passing; tsc errors must not increase);
  - every file changed, with a one-line reason each;
  - for each task, file:line of the change;
  - the owner's browser checks below, unchanged, so he can tick them;
  - anything in this prompt that proved wrong.

## Constraints
  - Touch ONLY: builtins.ts, builtinDocs.ts, validator.ts, evaluator.ts, variableDocs.ts,
    trace.ts, formula/index.ts, recordEnvironment.ts, recordRecalculation.ts,
    useLiveRecalculation.ts, calibrationRecordService.ts, recorderTemplateValidation.ts,
    RecordEntryPage.tsx, RecorderTemplateBuilderPage.tsx, the two new test files, and
    docs/PHASE_49B_RESULT.md. Anything else: stop and ask.
  - Do NOT touch RecordingGrid.tsx, forceUnits.ts, JobModal.tsx, or Firestore rules.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT start, restart or stop the dev server.
  - Do NOT update docs/reference/FORMULA_GRAMMAR.md (owner did not ask for it).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_49B_RESULT.md` shows the test count is the baseline plus the new tests, all
passing, and the tsc error count did not rise. Then the owner checks on the dev server:
1. **Recorder Template Builder** → test template → add a second column of type *standard*.
   Publishing is refused, and the message names both columns.
2. Same template → add a formula column `INT(LOG10(0.61))` → preview shows **-1**.
3. Add a formula column `UUC_RES * UUC_TO_N` → preview shows *awaiting input* until you type
   resolution **0.01** and pick unit **kN**, then it shows **10**.
4. Discard the test changes; do not publish.
