# Phase 49E: Temperature rounds (no RH, round labels, rounds skipped by an unticked box)

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase changes a template field, the record's commit gate and one formula variable
family (ENV_RH_ is retired). A round that is wrongly "not required" lets a record commit
without a temperature, and that failure is silent, so effort stays High. It follows the
49D pattern (`docs/completed/PHASE_49D_PROMPT_RECORD_INPUTS.md`). STOP if a needed change
touches a file not named here, `firestore.rules` or `RecordingGrid.tsx`.

## Context for a fresh session
Plan: 49A audit (gap C9/C17 = environment rounds), 49B formula fixes, 49C Record button,
49D record inputs. This is 49E. The direction model (49F) comes next. Verified by the
planner on 2026-10-09, on branch feature/trace-ui, HEAD 53d04b2 plus uncommitted work:

- **Round shape:** `RoundEnvironment { roundIndex; temperatureC; relativeHumidity }`
  (`src/types/index.ts:1109-1114`). `RecorderTemplate.roundCount` (`:1046-1047`),
  `recordInputs` (`:1072`), `RecordInputField` (`:1016-1026`),
  `CalibrationRecord.environment` (`:1171-1172`).
- **Template converters:** `documentToTemplate` reads `roundCount` (`recorderTemplateService.ts:107`)
  and `recordInputs` (`:125`); `templateToDocument` writes them (`:177`, `:192`);
  `updateTemplate` (`:356`, `:364`). Publish freezes `templateToDocument(...)`.
- **Environment logic:** `src/services/recordEnvironment.ts`. A round enters `environment`
  only when BOTH temperature and RH parse (`:45-54`). `isEnvironmentComplete` is
  `environment.length === roundCount` (`:57-59`). The env map emits `ENV_TEMP_R{n}` and
  `ENV_RH_R{n}` from the saved rounds only (`:94-97`).
- **Screen:** `src/modules/recorder/components/EnvironmentBlock.tsx` (132 lines). Header row
  shows the bare round number (`:79-87`); `%RH` row at `:107-124`. Drafts are seeded once
  from `value` (`:45`).
- **Record page:** `src/pages/RecordEntryPage.tsx`. `handleRecordInputChange` (`:606-616`),
  `environmentReady` (`:676`), `handleEnvironmentChange` (`:695-698`), RecordInputsBlock and
  EnvironmentBlock (`:911-924`), Commit button disabled while `!environmentReady`
  (`:1223-1224`).
- **Commit gate:** `calibrationRecordService.ts:808-812` issues "Environment data has n
  round(s) but the template requires m" when `environment.length !== snapshot.roundCount`.
  `snapshot` is the raw version document (`:794`), not passed through `documentToTemplate`,
  so a field missing on an old snapshot is `undefined` there. Env map built at `:831`.
  Revision copies environment at `:1181`.
- **ENV_RH_ references:** validator `ENV_PATTERN = /^ENV_(TEMP|RH)_R(\d+)$/`
  (`validator.ts:87`) and its message (`:354-368`); `ENV_PATTERN_DOCS` (`variableDocs.ts:266-284`),
  which `formulaVariableList.ts:41-50` expands per round; builder preview inputs
  (`RecorderTemplateBuilderPage.tsx:2645-2648`); help text (`FormulaHelpModal.tsx:153-154`);
  `docs/FORMULA_REFERENCE.md:68, :73`.
- **Builder:** `EditableTemplate` pick (`RecorderTemplateBuilderPage.tsx:89-94`), load
  (`:609-625`), Round count input (`:2286-2291`), Record inputs card (`~:2320-2375`).
- **Ternary is lazy** (`evaluator.ts:352`, "branch-skipped"), so a template can guard a
  skipped round with `… if REC_REV == 0 else …` and never read it.
- **Planner correction:** in the 49D check I said an empty environment might commit. That
  was wrong: both the Commit button (`RecordEntryPage.tsx:1223`) and the server (`:808`)
  already block it. No action needed beyond keeping the gate correct in Task 3.

**Owner decisions (2026-10-08):**
- **E1:** technicians record temperature only. No RH.
- **E2:** temperature is taken at the start and at the end of every run. One round = one
  temperature reading, so the author labels rounds, e.g. "Tension Run 1 start".
- **E3:** a round tied to a box that is not ticked is not required. The 3′ run is done only
  when the customer asks (the REV box). A direction not performed needs no temperatures
  (the "Tension performed" / "Compression performed" boxes from 49D).

**Design (planner's decision, follow it):**
- `RoundEnvironment.relativeHumidity` becomes optional. Saved data that has it still loads;
  new code never writes it.
- `RecorderTemplate.environmentRounds?: EnvironmentRoundSetting[]`, where
  `EnvironmentRoundSetting { label?: string; requiredWhen?: string[] }` and entry i
  describes round i+1. Absent, shorter than roundCount, or an empty entry ≡ no label and
  always required. Entries beyond roundCount are ignored but kept, so lowering and raising
  Round count loses nothing.
- **Required rule:** a round is required when every id in its `requiredWhen` is ticked
  (`recordInputs[id] === true`). Empty list ≡ always required. One pure helper,
  `requiredRoundIndexes(template, recordInputs): number[]` in `recordEnvironment.ts`, used by
  the screen, the Commit button and commitRecord. Never two copies of the rule.
- **Round display name:** `label` trimmed, else `Round n`. One helper, used by the screen
  and the commit messages.
- **ENV_RH_ retired:** validator accepts `ENV_TEMP_R{n}` only. For `ENV_RH_R{n}` give
  `'ENV_RH_R1' is no longer available: relative humidity is not recorded. Use ENV_TEMP_R{n}.`
  The env map stops emitting `ENV_RH_*`.
- **Unticking a box clears its rounds:** when a checkbox change makes a round not required,
  that round is dropped from `environment` and saved through the existing
  `handleEnvironmentChange` path. Remount EnvironmentBlock with a `key` built from the
  required round list (e.g. "1,2,5") so its drafts re-seed. Do NOT add a useEffect that
  writes state from derived values; that is the freeze class
  (`docs/reference/BUG_REPORT_RECORD_LOAD_FREEZE.md`).

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_49E_PROMPT_ENVIRONMENT_ROUNDS.md — this file
  - docs/completed/PHASE_49D_RESULT.md — the recordInputs pattern to mirror
  - src/types/index.ts (:1016-1026, :1039-1075, :1109-1114, :1171-1172)
  - src/services/recorderTemplateService.ts (:101-200 converters, :350-370 updateTemplate)
  - src/services/recorderTemplateValidation.ts (:150-180 validateRecordInputs, recordCheckboxIds)
  - src/services/recordEnvironment.ts (whole file)
  - src/modules/recorder/components/EnvironmentBlock.tsx (whole file)
  - src/pages/RecordEntryPage.tsx (:600-630, :672-700, :905-925, :1215-1230)
  - src/services/calibrationRecordService.ts (:790-840 commit gate)
  - src/modules/recorder/formula/validator.ts (:87, :350-370), variableDocs.ts (:249-285)
  - src/components/FormulaHelpModal.tsx (:150-156)
  - src/pages/RecorderTemplateBuilderPage.tsx (:89-94, :605-626, :2280-2380, :2640-2660)
  - docs/FORMULA_REFERENCE.md (:60-80)

## STOP GATE: FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy: run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/completed/PHASE_49D_RESULT.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Do not touch Firestore. Work only in this folder.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Expected branch: feature/trace-ui. The tree is NOT clean, and that is expected. Record the
baselines: `npm test` (49D left 2628, 0 failing) and the error count of `npx tsc --noEmit`
(expected 0).

## Task 1: Types, converters, validation, helpers
  a. Make relativeHumidity optional. Add EnvironmentRoundSetting and
     RecorderTemplate.environmentRounds (optional, absent ≡ []).
  b. Add environmentRounds to documentToTemplate, templateToDocument and updateTemplate,
     the same way as recordInputs. A template without it loads exactly as before.
  c. verifyTemplate: every id in requiredWhen must be a checkbox record input of this
     template. Otherwise: "Round n: 'X' is not a checkbox record input." Only rounds
     1..roundCount are checked.
  d. recordEnvironment.ts: a round counts as entered when its temperature parses. Add
     requiredRoundIndexes and the round display-name helper. Change isEnvironmentComplete to
     take the required round list: true when every required round is in environment. Drop
     ENV_RH_ from the env map.

## Task 2: Retire ENV_RH_
Validator, variableDocs, builder preview inputs, FormulaHelpModal text and
docs/FORMULA_REFERENCE.md :68/:73: temperature only, as designed. Add one dated line at the
top of docs/adr/ADR-006-rounds-and-environment.md and ADR-009-environment-references.md:
"Amended by Phase 49E (2026-10-09): RH is no longer recorded; rounds carry labels and may be
skipped by an unticked record-input checkbox."

## Task 3: Commit gate
Replace calibrationRecordService.ts:808-812. Compute required rounds from the snapshot and
record.recordInputs with requiredRoundIndexes (old snapshot without environmentRounds ≡
every round required). Issues:
  - required round with no temperature: "Environment: '<name>' has no temperature."
  - a saved round that is not required: "Environment: '<name>' has a temperature, but its
    box is not ticked. Reopen the record and try again."
Keep the rest of the commit path unchanged.

## Task 4: Screens
  a. EnvironmentBlock: delete the %RH row. New prop requiredRounds. Header = display name,
     with a small grey "R{n}" under it. A round that is not required: input disabled, grey,
     placeholder "–", and excluded from what the block emits. Status line counts required
     rounds only. Read-only behaviour unchanged.
  b. RecordEntryPage: compute required rounds once per render from template +
     record.recordInputs (memoised, stable). Pass them and the remount key to
     EnvironmentBlock. environmentReady uses them. In handleRecordInputChange, when a
     checkbox change makes rounds not required, drop them from environment through
     handleEnvironmentChange.
  c. Builder, Settings tab, directly under Round count: a table with one row per round
     (1..roundCount): "Round n" | Label (text) | "Needed only when ticked" (one small
     checkbox per checkbox record input; none ticked = always needed). Load and save it in
     EditableTemplate like recordInputs. Follow the Record inputs card's styling.

## Task 5: Tests and report
New test files only, covering at least:
  - converters round-trip environmentRounds; an old template without it still loads;
  - verifyTemplate: unknown or text id in requiredWhen is an issue; a checkbox id is not;
  - requiredRoundIndexes: no settings → all; REV unticked → its rounds out; two ids → both
    must be ticked;
  - a temperature-only round counts as entered; ENV_RH_R1 gives the new validation message;
  - commit: missing required round refused with the round's name; not-required round
    absent → commits; not-required round present → refused; old snapshot → all required;
  - EnvironmentBlock: no %RH row; label shown; a not-required round is disabled and not
    emitted.
Existing tests: only assertions about RH (relativeHumidity, ENV_RH_, the %RH row) or the old
isEnvironmentComplete(environment, roundCount) signature may change. List every changed
assertion in the result with before and after. Any other failing existing test: STOP and
report it.
Write docs/PHASE_49E_RESULT.md with: pre-work output; tests and tsc errors before and after;
every file changed with file:line and a one-line reason; the changed existing assertions;
anything in this prompt that proved wrong; and the owner's checks below, unchanged.

## Constraints
  - Touch ONLY the files named in "Read first", plus ADR-006, ADR-009, formulaVariableList.ts
    (only if it needs a change after variableDocs), the changed existing tests (as above),
    new test files and docs/PHASE_49E_RESULT.md. Anything else: stop and ask.
  - Do NOT touch firestore.rules, RecordingGrid.tsx, JobModal.tsx, recordRecalculation.ts,
    useLiveRecalculation.ts or the PDF module.
  - Not in this phase: the direction model (49F), the standards list (49G), requiring at
    least one measurement row, Test Data column order, revision reportUnit copy.
  - Do NOT add dependencies. Do not start or stop the dev server.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_49E_RESULT.md` shows tests = baseline + new tests, 0 failing (changed existing
assertions listed), and tsc 0 errors. Then the owner checks on the dev server:
1. **Template builder → template "test" → Settings:** set Round count to 4. Labels: "Run 1
   start", "Run 1 end", "3′ start", "3′ end". For rounds 3 and 4, tick REV under "Needed only
   when ticked". Press **Verify**: no issues. Publish.
2. Open a **new** record for a Compression Testing Machine item (the old draft keeps the old
   template version). Environment shows only a Temperature row with the 4 labels. Rounds 3
   and 4 are grey. Commit stays disabled until rounds 1 and 2 have temperatures.
3. Tick REV: rounds 3 and 4 open and Commit is disabled again until they are filled. Type
   values, then untick REV: the two values clear and the rounds turn grey. **Do not commit.**
4. Open each other recorder template and press **Verify**. A template that used ENV_RH_
   now shows the "no longer available" message; remove that reference there.
