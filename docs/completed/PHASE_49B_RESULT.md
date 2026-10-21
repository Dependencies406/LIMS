# Phase 49B — Result: STOPPED at Task 4 (3 existing tests fail)

**Date:** 2026-10-08 · **Branch:** `feature/trace-ui` · **HEAD:** 53d04b2 · Nothing committed or deployed.

Tasks 1–3 are built and both new test files pass (67 new tests). The full suite then
showed **3 existing tests failing**. The prompt says to STOP rather than work around it
if any existing test fails, and not to modify existing tests, so I stopped there. I did
**not** revert the edits; they are uncommitted in the working tree for the owner to
decide on (see "Decision needed" below). tsc stays at 0 errors.

---

## Pre-work output

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| `git merge-base --is-ancestor 53d04b2 HEAD` | exit 0 (passes) |
| `docs/completed/PHASE_49A_RESULT.md` | present |
| `git branch` | `* feature/trace-ui` (also: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status --short` line count | 81 before this phase (97 after: 14 newly modified files + 2 new test files) |
| node.exe processes | 6, all the PDF MCP server (`@modelcontextprotocol/server-pdf --stdio`, from `C:\Users\seela\AppData\Local\npm-cache\_npx\...`). **No dev server was running**, and nothing runs from LIMS-New-Backup. |

## Baselines

| | Before | After |
|---|---|---|
| `npm test` (vitest run) | 136 files / 2485 tests, all passing | 138 files / 2566 tests: **2563 pass, 3 fail** |
| `npx tsc --noEmit` errors | 0 | 0 |

The test counts reconcile: 2485 + 37 (`phase49bBuiltinsAndUuc.test.ts`) + 30
(`phase49bRecordUucVariables.test.ts`) = 2552. The other 14 come from existing
**generated** tests that grow on their own when the lists they loop over grow:
- `builtinDocs.test.ts` (+13): for INT and LOG10, it adds per-example parse tests (4),
  per-Bilingual-field tests (5), signature tests (2) and "has an example" tests (2).
- `templateIdRename.test.ts` (+1): `it.each(RESERVED_SECTION_IDS)` adds a case for `'UUC'`.

So "before + new = after" holds only once those 14 are counted.

## The 3 failing existing tests (why I stopped)

1. **`src/modules/recorder/formula/__tests__/builtins.test.ts:174`**, "exposes exactly the §3 general builtins".
   It pins the builtin list to the original 11 names. Adding INT and LOG10 (Task 2) cannot
   pass without editing this list. The prompt mentioned only `builtinDocs.test.ts`.
2. **`src/services/__tests__/formulaReferenceCoverage.test.ts:21`**, "mentions every BUILTIN_FUNCTIONS name".
   It reads **`docs/FORMULA_REFERENCE.md`** and fails with missing `['INT', 'LOG10']`. That
   doc is not on the touch list. (The prompt bans editing `docs/reference/FORMULA_GRAMMAR.md`,
   which is a different file.)
3. **`src/types/__tests__/recordColumnUnit.test.ts:48`**, the structural invariant that no
   evaluation-path file contains the text `.unit`. It fails on
   `src/services/recordEnvironment.ts:96`: `env.UUC_TO_N = forceUnitToNewtons(uuc.unit);`.
   That test guards against **column display units** (`RecordColumn.unit`,
   `columnUnits`) reaching a calculation. The Job item's unit is a different thing and
   reaching formulas is the point of Task 3. But the check is purely textual. Renaming
   the field (e.g. `uuc.uucUnit`, or destructuring) would make it pass without changing
   what it guards. That is exactly the workaround the prompt rules out, so I did not do it.

### Decision needed (owner)
- **(1) and (2)** are expected consequences of Task 2. Fix: add `'INT', 'LOG10'` to the
  list at `builtins.test.ts:176`, and add INT and LOG10 to `docs/FORMULA_REFERENCE.md`.
  Both are outside this phase's allowed edits.
- **(3)** needs a ruling: either (a) let the Job item's unit through. The test then needs
  a narrower pattern or an explicit exemption for the `UucItemText` shape, which is a
  test edit. Or (b) I rename the field so the grep no longer matches it, with the reason
  written beside it. I recommend (a). It keeps the guard honest about what it checks.

---

## Files changed (each with a one-line reason)

| File | Reason |
|---|---|
| `src/modules/recorder/formula/builtins.ts` | Task 2: INT (Math.floor) and LOG10 (error at x ≤ 0) |
| `src/modules/recorder/formula/builtinDocs.ts` | Task 2: en+th docs for INT and LOG10, incl. the sig-fig example |
| `src/modules/recorder/formula/validator.ts` | Task 3a: `UUC_VARIABLES`, `UUC_` reserved prefix, UUC_ name validation |
| `src/modules/recorder/formula/evaluator.ts` | Task 3a: resolve UUC_* from the env map in every context; new `'uuc'` resolve source |
| `src/modules/recorder/formula/variableDocs.ts` | Task 3a: `UUC_DOCS` (en+th) for UUC_RES and UUC_TO_N |
| `src/modules/recorder/formula/trace.ts` | Task 3a: UUC_* traced as `record-scalar`, the same as REPORT_TO_N |
| `src/modules/recorder/formula/index.ts` | Task 3a: export `UUC_VARIABLES` |
| `src/services/recordEnvironment.ts` | Task 3b: optional `uuc` arg adds UUC_RES/UUC_TO_N; `parseUucResolution` |
| `src/services/recordRecalculation.ts` | Task 3b: `recalculateRecord` takes the item text (default `{}`) |
| `src/modules/recorder/hooks/useLiveRecalculation.ts` | Task 3b/c: two primitive string params, object built inside `recalc` |
| `src/pages/RecordEntryPage.tsx` | Task 3b/c: pass item resolution/unit as strings; trace call; re-run effect |
| `src/services/calibrationRecordService.ts` | Task 3d: read the current Job item before the transaction; evaluate with it; freeze it |
| `src/services/recorderTemplateValidation.ts` | Task 1 + 3f: one-standard-column rule; `'UUC'` reserved section id |
| `src/pages/RecorderTemplateBuilderPage.tsx` | Task 3e: UUC resolution input + UUC unit dropdown in the preview |
| `src/modules/recorder/formula/__tests__/phase49bBuiltinsAndUuc.test.ts` (new) | Task 4: 37 tests |
| `src/services/__tests__/phase49bRecordUucVariables.test.ts` (new) | Task 4: 30 tests |
| `docs/PHASE_49B_RESULT.md` (new) | Task 5: this report |

Not touched: `RecordingGrid.tsx`, `forceUnits.ts`, `JobModal.tsx`, `firestore.rules`,
`FORMULA_GRAMMAR.md`, any existing test, any dependency, the dev server.

## Where each task landed (file:line, current working tree)

**Task 1: second standard column**
- `src/services/recorderTemplateValidation.ts:127-139`: in `validateStructure`, which runs
  first inside `verifyTemplate`. Counts `standard` columns across ALL sections, names every one, e.g.
  `Only one 'standard' column is allowed per template; found CAL.STD and RUN.STD2.`
- Publish gating, confirmed: the gate that actually blocks publish is
  `recorderTemplateService.publishTemplate` → `verifyTemplate` → `TemplateNotPublishableError`
  (`src/services/recorderTemplateService.ts:391-393`). The builder's `handlePublish`
  (`RecorderTemplateBuilderPage.tsx:~905`) shows `e.issues`, and Verify calls `verifyTemplate`
  directly. No other path was added. A new test proves `publishTemplate` refuses it.

**Task 2: LOG10 and INT**
- `src/modules/recorder/formula/builtins.ts:65-84`: `INT`, `LOG10`.
- `src/modules/recorder/formula/builtinDocs.ts:129-176`: docs. Examples: `INT(2.7)`=2,
  `INT(-0.3)`=-1, `LOG10(100)`=2, `ROUND(0.6123, 1-INT(LOG10(ABS(0.6123))))`=0.61.
  Each is evaluated against the real engine in the new test file.

**Task 3: UUC_RES and UUC_TO_N**
- a. `validator.ts:153-163` (`UUC_VARIABLES`), `:170-171` (reserved prefix), `:175-183`
  (prefix message), `:378-390` (name check, valid in row/summary/block);
  `evaluator.ts:191` (`'uuc'` source), `:406-417` (resolution; null → awaiting-input; missing key →
  invalid-computation, the same as REPORT_);
  `variableDocs.ts:211-248` (`UUC_DOCS`); `trace.ts:456` (`'uuc'` → `record-scalar`), `:512-518`
  (failed-name labelling); `index.ts:114`.
- b. `recordEnvironment.ts:75-121` (`environmentToEnvMap(environment, reportUnit, uuc?)`,
  `UucItemText`, `parseUucResolution`: trim, `Number()`, finite and > 0, otherwise null);
  `recordRecalculation.ts:15, 48-56`; callers: `useLiveRecalculation.ts:223`,
  `RecordEntryPage.tsx:377` (trace), `calibrationRecordService.ts:808-813` (commit),
  builder preview `RecorderTemplateBuilderPage.tsx:2631-2634`.
- c. `useLiveRecalculation.ts:183-192` (params `uucResolution?`, `uucUnit?`: strings),
  `:211-214` (object built inside `recalc`), `:223` (deps are the two strings);
  `RecordEntryPage.tsx:259-283` (strings passed), `:446-455` (re-run effect keyed on the two strings).
- d. `calibrationRecordService.ts:734-753`: pre-transaction read with `getJobOrThrow`.
  Refuses with "This record's item is no longer on job …" if the item is gone. It is
  skipped for an already-committed record, so an idempotent retry never needs the Job.
  `:808-813`: evaluate with those values. If the transaction sees a draft whose pre-read
  wasn't one, it fails closed. `:903-914`: writes `contextSnapshot` back from the
  stored document with only `item.resolution` and `item.unit` replaced, so `capturedAt` and
  every other key are written exactly as read.
- e. `RecorderTemplateBuilderPage.tsx:2582-2585` (state), `:2631-2634` (env), `:2700-2717`
  (UUC_RES number input and UUC_TO_N unit dropdown: FORCE_UNITS + blank).
- f. `recorderTemplateValidation.ts:28-33`: `RESERVED_SECTION_IDS = ['ENV','SUMMARY','STD','UUC']`.

## Choices made that the owner should know about

- **`environmentToEnvMap`'s `uuc` is an optional object.** The two keys are only added when
  the object is passed. Adding them always would have broken
  `recordEnvironment.test.ts:100` (`toEqual({ REPORT_TO_N: null })`). Every record caller passes
  the object, so in practice the keys are always present. A blank item still gives `null` →
  awaiting-input.
- **A committed record's display uses its frozen values, not the live Job.**
  `RecordEntryPage` reads `state.item` for a draft and `record.contextSnapshot.item` for anything
  past draft. This follows D1 and matches how standards work (live while drafting, frozen
  snapshots after commit). The design text only says "the Job item", so I'm flagging it here.
- **Reserved-prefix messages:** existing validator tests pin the exact text
  `cannot begin with 'ENV_', 'SUMMARY_', 'STD_' or 'REPORT_'`. A `UUC_` function name or
  parameter therefore gets its own sentence ("… cannot begin with 'UUC_'.") rather than a
  changed shared message.
- **Not visible in the Help modal or the variable picker yet.** `FormulaHelpModal.tsx` and
  `formulaVariableList.ts` read `REPORT_DOCS` only. Showing `UUC_DOCS` there needs those
  files, which are outside this phase. Formulas validate and evaluate. The names are just not listed.
- **Job item resolution text with a unit typed in** (e.g. `'0.01N'`, which the existing test
  fixture uses) gives `UUC_RES = null` → awaiting-input. That is what the design says.
  Real Job data may have this shape, so the owner should expect awaiting-input on such items
  until the Job field holds a bare number.
- `TRUNC(-0.3)` returns `-0` (existing behaviour, numerically 0). Not changed.

## Owner browser checks (unchanged from the prompt)

1. **Recorder Template Builder** → test template → add a second column of type *standard*.
   Publishing is refused, and the message names both columns.
2. Same template → add a formula column `INT(LOG10(0.61))` → preview shows **-1**.
3. Add a formula column `UUC_RES * UUC_TO_N` → preview shows *awaiting input* until you type
   resolution **0.01** and pick unit **kN**, then it shows **10**.
4. Discard the test changes; do not publish.

> Note for check 1: `handlePublish` calls `handleSave()` **before** it tries to publish, so
> clicking Publish **saves** the draft template with both standard columns, even though
> publish is refused. The **Verify** button shows the same message without saving anything.
> Check 3: the preview evaluates on the **Evaluate** button, not on each keystroke.

## Things in the prompt that proved wrong

1. "`builtinDocs.test.ts` … `:64` runs each doc example." It only **parses** each example
   (`parseExpression`). It never evaluates one. The new test file evaluates the INT/LOG10 examples.
2. "The builder already blocks publish on any verifyTemplate issue (**isTemplatePublishable, :325**)."
   `isTemplatePublishable` has **no** production caller. The real gate is
   `recorderTemplateService.publishTemplate` → `verifyTemplate` (`recorderTemplateService.ts:391`).
   The conclusion (publish is blocked) is right; the cited mechanism is not.
3. Task 3b lists "the builder preview" among `environmentToEnvMap`'s callers. It isn't one: the
   preview builds its env map inline. I added the two keys there with the same parser
   (`parseUucResolution`) rather than routing it through `environmentToEnvMap`.
4. The prompt names `builtinDocs.test.ts` as the test that constrains new builtins. Two more do
   (`builtins.test.ts:174`, `formulaReferenceCoverage.test.ts` via `docs/FORMULA_REFERENCE.md`).
   It also didn't foresee `recordColumnUnit.test.ts`'s textual `.unit` guard on
   `recordEnvironment.ts` / `useLiveRecalculation.ts`. These are the three failures above.
5. "If the existing tests have no such mock, STOP": they **do**. `calibrationRecordService.test.ts`
   uses the shared fake Firestore (`__tests__/fakeFirestore.ts`) and seeds `jobs/{id}`. The new
   commit tests use the same pattern. The fake doesn't support dotted field paths in `update()`,
   which is one reason the commit writes the whole `contextSnapshot` map back.

---

## Correction (2026-10-08): the three failing existing tests

### Pre-work output
- Working directory `C:\Users\seela\Desktop\LIMS-New`; `git merge-base --is-ancestor 53d04b2 HEAD` exit 0;
  `docs/PHASE_49B_RESULT.md` and `phase49bRecordUucVariables.test.ts` present.
- Branch `feature/trace-ui`; one worktree (`C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`);
  `git status --short` = 99 lines (not clean, as expected).

### Results
| | Tests | tsc errors |
|---|---|---|
| Before the correction | 2566 total, **3 failing** (exactly the three named) | 0 |
| After | 2566 total, **0 failing** (138 files) | **0** |

### Files changed
- `src/modules/recorder/formula/__tests__/builtins.test.ts:176`: C1, `'INT', 'LOG10'` added to the expected list. Nothing else in the file.
- `docs/FORMULA_REFERENCE.md:384` (`INT(value)`) and `:406` (`LOG10(value)`): C2, bilingual entries in the TRUNC style, with the error case (LOG10 of 0 or a negative) and the examples INT(2.7) → 2, INT(-0.3) → -1, LOG10(100) → 2, and the 0.61 significant-figure pattern. `FORMULA_GRAMMAR.md` untouched.
- `src/services/recordEnvironment.ts:112` (`UucItemText` now `uucResolution` / `uucUnit`, with the three-point comment), `:95-96` (reads).
- `src/services/recordRecalculation.ts:54`: unchanged text. It only references the `UucItemText` type, so it follows the rename.
- `src/modules/recorder/hooks/useLiveRecalculation.ts:188, :212`: builds `{ uucResolution, uucUnit }`.
- `src/pages/RecordEntryPage.tsx:377`: trace call passes `{ uucResolution, uucUnit }`.
- `src/services/calibrationRecordService.ts:741, :751, :813, :911-912`: the commit-time value uses the new field names. The two writes into `contextSnapshot.item` still use `resolution` / `unit`, which are the stored Job-item fields and keep their names.
- `src/services/__tests__/phase49bRecordUucVariables.test.ts:223, 229, 244, 245, 249, 264, 273, 282, 291`: nine `UucItemText` literals renamed. The `seedJob` / `editJobItem` calls keep `resolution` / `unit`: those are Job item fields.
- `phase49bBuiltinsAndUuc.test.ts`: does not use the renamed fields, not touched.
- Behaviour is unchanged. The builder preview is untouched.

### Confirmed
- **`src/types/__tests__/recordColumnUnit.test.ts` was NOT edited** (`git status` shows no change to it) and passes.

### One thing in the prompt that needed adjusting
Renaming the fields was not enough on its own. That test greps the *text* of `recordEnvironment.ts`, comments included, and my first version of the required comment spelled out the dotted field names, which tripped it. The comment now says the same three things without writing those tokens, and says why.

### Browser checks
Unchanged from the section above. For check 1 use **Verify**, not **Publish** (Publish saves the template before it refuses).
