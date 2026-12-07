# Phase 80I2 — Template Verification screen, part 2: hand values step by step (no signature)

## Model and effort
**Claude Opus 5.5 · Effort: High**
A new section of the 80I1 page over the settled 80H / 80H2 service (not changed), plus three small edits to the
existing page, which has 20 tests. The hard part is silent: (1) the screen must not show any app-calculated value of a
step, or of a later step, before the user has submitted that step's hand value (blind entry, V52), and nothing fails
if it does; (2) the values the user calculates from are shown rounded to 12 significant digits (V73), so the rounding
rule must be exactly the one the planner measured; (3) a hand value is permanent once submitted (V11), so the screen
must refuse, before submitting, a text that cannot be compared as a number. Task 1 is a gate (pure helpers + tests):
nothing else starts until it passes. STOP, do not work around, if: `laterStepReads` is not empty for a fixture plan; a
count in 1g differs; a service function behaves other than this prompt says; an existing test fails or would need a
change; or a fact in this prompt is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, sections "Owner rulings for 80I2" (V70-V74), "Owner rulings for 80I"
(V63-V69), "Owner rulings for 80H2" (V57-V60) and the redesign rulings V5, V7 (step by step: each step uses the app's
values of the steps before it, shown only after those steps are submitted), V11 (a submitted value is never
overwritten; a correction adds a new value with a reason), V46 (acceptance criterion), V52 (blind entry: the screen
hides the app value until the hand value is submitted). Previous RESULTs: `docs/completed/PHASE_80I1_RESULT.md`
(§5 the page, §6 blindness, §9 "What 80I2 needs") and `docs/completed/PHASE_80I1_CORRECTION_RESULT.md` (final 307
test files / 5578 tests, 0 failed, exit 0; tsc exit 0; HEAD 4cf4cb4). Firestore and Storage rules are deployed and
live = repo (80I1 Done-when, 2026-11-20); this phase changes no rule.

Owner rulings for this phase (2026-11-20, chat "เริ่มเฟส 80I2"):
- **V70** (Q43 A) 80I2 is split: 80I2 (THIS phase) = hand values step by step with the calculator photo, the reveal and
  comparison, corrections; 80I2B = calculator used and Platform Validation Report texts, the preparer's signature, a
  Technician's way to the page, the leftover-photo button, keeping unsaved set edits after a refused save.
- **V71** (Q44 A) for 80I2B: a side-menu item for holders of prepare or approve. Not in this phase.
- **V72** (Q45 B) The photo is put in by pasting (Ctrl+V of a screen capture) AND, as a fallback, by choosing a file.
- **V73** (Q46 B) Every value the screen shows for the hand calculation (the step's inputs, earlier steps' app values,
  the revealed app value) is shown at 12 significant digits, rule 1a. The comparison itself always uses the stored
  full-precision app value (compareHandValue, unchanged).
- **V74** (Q47 A) A correction may be entered for any step that has a hand value, while the record is a draft; a reason
  is required; a number step needs a new photo (V59).
- Screen text in English, as the rest of the app (80I1).

Verified facts (planner, 2026-11-20, owner's PC, read only, `GIT_OPTIONAL_LOCKS=0`):
- Service object `templateVerificationService` `src/services/templateVerificationService.ts:1468-1490`. Used here:
  `getEntries(id)` :413-420 (all entries, sorted by stepNo then n); `submitEntry(id, stepNo, valueText, uid, evidence:
  Blob | null)` :1099-1140 (entry `s{stepNo}_1`; refuses a step that has a value, a step whose previous step has no
  value (V7), a number step without a photo (V58, `checkedPhoto` :1019-1036), a text failing `handValueTextIssue`; the
  photo is uploaded first and removed again if the write fails); `submitCorrection(id, stepNo, valueText, reason, uid,
  evidence)` :1146-1199 (entry n = latest + 1, `kind 'correction'`, `correctsEntryId`, reason trimmed, required).
  Both only on a draft whose sample is confirmed (`confirmedPlanOf`). Refusals are one sentence ending "Nothing was
  written." (80H RESULT §5.4). `MAX_VERIFICATION_TEXT_LENGTH` = 300 :133.
- Types `src/types/templateVerification.ts`: `VerificationEvidence` :103-112 (`path`, `fileName`, `contentType`,
  `bytes`, `sha256`); `HandEntry` :115-131 (`id`, `stepNo`, `n`, `kind`, `valueText`, `correctsEntryId`, `reason`,
  `enteredBy`, `enteredAt`, `evidence`).
- `src/services/templateVerification/verificationRecord.ts`: `handValueTextIssue` :372-381 (1-64 characters, no
  spaces before or after); `HAND_NUMBER_PATTERN` :383; `compareHandValue(valueText, appValue)` :399-431 (text:
  identical; number: the pattern, then relative <= 1e-8, hand 0 -> |app| <= 1e-8; throws for a boolean app value);
  `latestEntries` :435-446.
- `src/services/templateVerification/verificationEvidence.ts`: `isNumericStep` :46-48 (appValue a finite number);
  `evidenceIssue(file)` :79 (PNG / JPEG, 1 byte to 10 MiB, as `MAX_EVIDENCE_BYTES` :20, `EVIDENCE_CONTENT_TYPES` :23).
- `src/services/templateVerification/samplePlan.ts`: `StepRead` :80-89 (`name`, `label`, `source`, `value` = app
  value), `StepAggregate` :91-96 (`functionName`, `column`, `values`, `value`), `CandidateStep` :98-114 (`setId`,
  `directionId`, `rowIndex` (row of the set, null = a summary), `itemKey`, `functionsCalled`, `outcomes`, `reads`,
  `aggregates`, `appValue`), `SampleStep` :116-124 (+ `stepNo`, `label`, `readable`, `covers`).
- `src/services/templateVerification/calculationInventory.ts`: `InventoryItem` :52-74 (`kind` function / summary /
  column, `key`, `label`, `readable`, `params` for a function); `buildCalculationInventory(template)` :131.
- `src/services/templateVerification/verificationScreenModel.ts`: `planStepRows(template, plan)` :296-307 (direction
  label and "Row <r+1>" / "Direction summary").
- `src/services/firebase.ts` re-exports `storage` (:56), `storageRef` (`ref as storageRef` :37, :94) and
  `getDownloadURL` (:39, :96). `storage.rules` :119: any signed-in user may read a calculator photo.
- Page `src/pages/TemplateVerificationPage.tsx` (735 lines): imports :25-45; `TEXT.deleteConfirm` :69 (no existing test
  checks its words; `phase80i1TemplateVerificationPage.test.tsx` only mocks the confirm); `uid` :178; `userName`
  :181-187; `canPrepare` :176; the locked plan section `{locked && plan && (` ... `)}` ends at :487 (after "Sample
  confirmed ... by ..." :483); all of this sits inside `{record.status === 'draft' && snapshot && (` :420.
- The 80I1 page tests render confirmed drafts (`phase80i1TemplateVerificationPage.test.tsx` :545, :570, :594) with a
  mocked service that has NO `getEntries` (:65-75). The new section will run in those tests: it must catch the failure
  of its load and show it inside itself (not as `data-testid="action-error"`, which test j reads), and the page's
  existing checks must keep passing. If any of them fails, STOP.
- Planner measurements (2026-11-20; own scripts, esbuild, Linux VM outside the repo, a copy of src/; the three fixtures
  with their default ranges re-keyed to the fixture id, `buildDraftContent` then `planFromSets`):
  - Steps 103 / 77 / 60; steps that read or aggregate the cell of a LATER step (rule 1b): 0 / 0 / 0. Reads in total
    278 / 168 / 118 (at most 11 / 6 / 9 in one step); aggregates 2 / 6 / 2. Read values are numbers or texts only.
  - V73 check: every step re-evaluated from contexts whose numbers were rounded by rule 1a (12 significant digits),
    its result rounded to 10 significant digits (a calculator display), then `compareHandValue` with the app value:
    0 disagreements in all three; worst relative difference 3.3e-10 (Force step 23), 1.8e-10 (E2309 step 41), 3.1e-10
    (E2658 step 9). At 10 significant digits E2658 step 9 (`M_E2P`) already disagrees (2.9e-7); at 8 digits 5 / 4 / 13
    steps disagree. So 12 is safe for these plans with a margin of about 30x, and fewer digits is not.

The problem: after 80I1 a draft can be locked and its sample confirmed, but there is no way to enter a hand value. The
user must see one step at a time (the formula, the function bodies it calls, the values it uses), type the hand value,
paste the calculator photo, submit, and only then see the app's value and whether they agree; then the next step.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80I2_PROMPT_HAND_ENTRY.md — this file
  - docs/completed/PHASE_80I1_RESULT.md sections 5, 6 and 9 — the page, how blindness is kept, where 80I2 plugs in
  - src/services/templateVerificationService.ts :128-136, :413-420, :1019-1036, :1099-1199, :1468-1490
  - src/types/templateVerification.ts :100-131
  - src/services/templateVerification/verificationRecord.ts :366-446
  - src/services/templateVerification/verificationEvidence.ts :1-90
  - src/services/templateVerification/samplePlan.ts :80-136
  - src/services/templateVerification/calculationInventory.ts :33-80, :131
  - src/services/templateVerification/verificationScreenModel.ts :277-307
  - src/pages/TemplateVerificationPage.tsx (whole file: three edits, Task 4)
  - src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx :1-240 — mocks, record builders and the Toasts
    helper to follow; and :520-626 — the confirmed-draft tests that must keep passing
  - src/services/__tests__/phase80i1VerificationScreenModel.test.ts :1-60 — how the three fixture plans are built
  - src/services/firebase.ts :30-100 (exports only)
Do not read or survey anything else unless a step below cannot be done without it; list every extra file read and
why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    $env:GIT_OPTIONAL_LOCKS = "0"
    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at 4cf4cb4; worktrees: the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b
(do not touch it); `git status --short` 186 lines (185 after 80I1 + this prompt file; report any other count and the
lines that differ, do not stop for it). If the dev server runs, report the folder it serves.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_80I1_CORRECTION_RESULT.md — final 307 files / 5578 tests, 0 failed, exit 0;
tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80I1_CORRECTION_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 4cf4cb4 AND that list is empty: do NOT run the suite now (the planner's own check found no file newer
than that RESULT in src, public, scripts, functions/src, the root config or the rule files). Say so in the RESULT and
show the empty list. Otherwise: report the list, then run `npx vitest run --reporter=dot` and `npx tsc --noEmit` once
and record those counts.
Known flaky (pass alone; never edit them): phase79dCorrections "3c"; phase80dPlatformValidationField (whole file);
phase79cDeviationsSigning :757; phase77WorkEntryPage "summary -> Save ..."; the vitest worker RPC timeout
"onTaskUpdate" (Unhandled Error, no test named).

## Task 1 — The gate: pure helpers for blind step-by-step entry (nothing else starts until it passes)
New file src/services/templateVerification/handEntryModel.ts. Pure: no Firebase, no React, no clock, no Math.random.
Imports only types, verificationRecord.ts, verificationEvidence.ts (isNumericStep), calculationInventory.ts (types),
verificationScreenModel.ts (planStepRows) and the template / formula types.

1a. `SIGNIFICANT_DIGITS_SHOWN = 12` and `shownValue(value: number | string | boolean | null | undefined): string`
    (V73): a finite number -> `String(Number(value.toPrecision(12)))`, except that -0 and a result of -0 give "0"; a
    number that is not finite -> String(value); a text -> the text in double quotes (as the page's `shown()` :74-77);
    true / false -> "true" / "false"; null or undefined -> "(no value)". Nothing else rounds a value on this screen.
1b. `laterStepReads(plan: SamplePlan): Array<{ stepNo: number; laterStepNo: number; name: string }>` — for every pair
    of steps k < j with the same setId and directionId, one item when step k could show the value of step j's cell:
    (k.reads has a name equal to j.itemKey AND (j.rowIndex === k.rowIndex OR j.rowIndex === null OR k.rowIndex ===
    null)) OR (j.rowIndex !== null AND k.aggregates has a column equal to j.itemKey). Empty = the step order keeps
    every step blind (planner: 0 / 0 / 0).
1c. `nextStepNo(plan: SamplePlan, entries: readonly HandEntry[]): number | null` — the lowest stepNo of the plan with no
    entry; null when every step has one.
1d. `stepCard(template: RecorderTemplate, inventory: CalculationInventory, plan: SamplePlan, stepNo: number, entries:
    readonly HandEntry[]): StepCard` — throws (one sentence) when stepNo is not in the plan or when any step with a
    smaller stepNo has no entry. Returns an object with EXACTLY the keys
      { stepNo, setId, direction, row, label, readable, numeric, functions, inputs, aggregates }:
    direction and row as planStepRows gives them; label, readable from the step; numeric = isNumericStep(step);
    functions = for each name in step.functionsCalled, the inventory item of kind 'function' with that key:
    `{ name, params, body: item.readable }`; inputs = step.reads in order: `{ name, label (read.label), source,
    fromApp (true when an inventory item of kind 'column' or 'summary' has key === name), shown: shownValue(read.value) }`;
    aggregates = step.aggregates in order: `{ functionName, column, label (the inventory item's label whose key ===
    column, else column), shown: values.map(shownValue), result: shownValue(value) }`.
    Never appValue, outcomes, covers, or any value of another step except through reads / aggregates.
1e. `stepResults(plan: SamplePlan, entries: readonly HandEntry[]): StepResult[]` — one per plan step that has at
    least one entry, in stepNo order: `{ stepNo, chain (that step's entries sorted by n), latest (highest n), appShown:
    shownValue(step.appValue), comparison: compareHandValue(latest.valueText, step.appValue) }`. A step with no entry
    is NOT returned (so its app value never leaves this function). Also `resultTotals(results, plan)` ->
    `{ entered, total, disagree: stepNo[] }`.
1f. Tests, new file src/services/__tests__/phase80i2HandEntryModel.test.ts, plans of the three fixtures built as
    phase80i1VerificationScreenModel.test.ts does; entries built in the test (HandEntry objects, enteredAt a fixed
    Date, valueText String(appValue) unless stated):
      i.    shownValue: 5.399999999999999 -> "5.4"; -0.0011114999999999999 -> "-0.0011115"; 0 and -0 -> "0";
            123456789012345 -> "123456789012000"; 1.23456789012345e-9 -> "1.23456789012e-9"; 2.5 -> "2.5";
            "N/A" -> "\"N/A\""; true -> "true"; null -> "(no value)"; Infinity -> "Infinity".
      ii.   laterStepReads is [] for all three plans (else STOP and report the list).
      iii.  nextStepNo: 1 with no entries; k+1 with entries for 1..k; null with all; a correction (n = 2) of step 1
            does not change it.
      iv.   stepCard for EVERY step k of each plan with entries for 1..k-1: keys exactly the ten of 1d; JSON of the card
            has no "appValue", "outcomes" or "covers"; inputs[i].shown = shownValue(step.reads[i].value) for every i;
            functions match functionsCalled one to one.
      v.    stepCard refuses for step k when one earlier step has no entry (try k = 2 with none, and k = 5 with 1-3 only).
      vi.   stepResults with entries for steps 1..10 of Force: 10 results, no other step; latest of a step with n = 1 and
            n = 2 is n = 2; comparison deep-equals compareHandValue(latest.valueText, appValue); a wrong value gives
            agree false; resultTotals counts it.
      vii.  For each plan: across ALL cards (entries 1..k-1) and the results of steps 1..k-1, the text of shownValue of
            step k's own app value does not occur in card k, for every step whose shown app value has 8 or more
            characters AND does not occur as a shown input value of card k (a coincidence of two cells). Report how
            many steps were checked and how many skipped as coincidences.
1g. Run the new test file alone; it must pass. Expected counts: 103 / 77 / 60 steps; laterStepReads 0 / 0 / 0; reads
    278 / 168 / 118 inputs over all cards; aggregates 2 / 6 / 2. A different count -> STOP and report both. Then Task 2.

## Task 2 — The photo link helper
New file src/services/templateVerificationPhoto.ts: `verificationPhotoUrl(evidence: VerificationEvidence):
Promise<string>` = `getDownloadURL(storageRef(storage, evidence.path))`, imports from './firebase' only. A photo is
reached ONLY by `entry.evidence.path` (80H2 correction VERIFY). Nothing else in the file.

## Task 3 — The hand-entry section
New file src/pages/TemplateVerificationHandEntry.tsx, exporting `HandEntrySection` with props
`{ record: TemplateVerification; template: RecorderTemplate (the snapshot); canPrepare: boolean; uid: string;
userName: (id: string | null) => string }`. It is shown only for a draft whose sets are locked and sample confirmed
(the page decides, Task 4). Firestore / Storage only through templateVerificationService and verificationPhotoUrl.
3a. Load: `getEntries(record.id)` on mount and after every submission. A failed load shows its sentence inside the
    section (`data-testid="hand-entry-error"`), with a "Reload" button; never in the page's `action-error`.
    The plan: JSON.parse(record.planJson) in ONE place in this file, read only through the 1b-1e helpers and
    `plan.steps.length`. If laterStepReads(plan) is not empty: show "This plan cannot be entered blind: step <k>
    shows the value of step <j>." (each item) and no step card.
3b. Progress line: "<entered> of <total> steps have a hand value; <n> do not agree." (from resultTotals).
3c. The last result (after a submission in this visit): "Step <n>: your value <valueText>; app value <appShown>;
    Agrees" or "Does not agree (<reason>; relative difference <r.toExponential(2)> when there is one)".
3d. The step card (nextStepNo not null; canPrepare): heading "Step <n> of <total>"; set, direction, row, formula
    name; the formula (`readable`, monospace); each function called with its params and body; a table of inputs
    (label or name, the name, "app value" when fromApp else "test data", shown); each aggregate (function, column
    label, the shown values, the shown result). Note under it: "Values are shown to 12 significant digits."
    All steps entered: "All <total> steps have a hand value." and no card. Without prepare: no card and
    "You do not hold the permission 'templateVerification.prepare'." (the page's sentence).
3e. The value box: the text exactly as typed (never trimmed or changed). "Submit" is disabled with the reason written
    next to it when: handValueTextIssue gives an issue ("The value cannot be stored: <issue>."); the step is numeric
    and the text does not match HAND_NUMBER_PATTERN or Number(text) is not finite ("Not a number the app can compare:
    digits, one decimal point, an optional exponent such as 1.5E-3; no commas or spaces."); the step is numeric and no
    photo is attached ("A calculator photo is required for a number step."); a photo with an evidenceIssue (that
    sentence). A text step may be submitted with or without a photo. Show once, near the button: "A submitted value is
    kept for good; a later correction is added next to it, with its reason."
3f. The photo box (V72): a focusable area "Click here and press Ctrl+V to paste the calculator screen capture" that
    handles `paste`: the first clipboard item of kind 'file' whose type starts with "image/" (getAsFile()); no image
    -> "The clipboard holds no image. Copy a screen capture of the calculator (Windows + Shift + S), then paste it
    here."; and a file input (accept "image/png,image/jpeg") labelled "Or choose a file". Show the attached photo's type
    and size, a preview only when URL.createObjectURL exists (jsdom has none; revoke it when replaced or unmounted),
    and "Remove photo". evidenceIssue is checked at once and shown.
3g. Submit -> `submitEntry(record.id, stepNo, valueText, uid, photo ?? null)`, "Saving step <n>..." while it runs,
    every button of the section disabled. Success: a toast "Step <n> saved.", the box and photo cleared, entries
    reloaded, 3c shows the result, the card moves to the next step. Refusal: the sentence inside the section and in a
    toast (10 s, as the page does); the typed value and the photo are KEPT (80I1 RESULT §9: do not drop the user's
    input); entries reloaded.
3h. Results table (every step with an entry, from stepResults; for every user, also without prepare): step, set,
    direction, row, formula name, hand value (latest valueText), app value (appShown), result ("Agrees" / "Does not
    agree" + reason), photo ("View photo" -> verificationPhotoUrl(latest.evidence) then window.open(url, '_blank',
    'noopener'); "No photo" when null; a refusal shown in the section), entered by (userName) and when. The earlier
    entries of a step's chain under it: "Earlier value <valueText> (<entry id>), replaced by <entry id> on <when> by
    <name>: <reason>", each with its own "View photo".
3i. Correction (V74; canPrepare): a "Correct" button on each row opens a form under it: new value (rules of 3e), reason
    (required, trimmed length 1-300, MAX_VERIFICATION_TEXT_LENGTH), photo (box of 3f; required for a numeric step).
    Submit -> `submitCorrection(record.id, stepNo, valueText, reason, uid, photo ?? null)`; success and refusal as 3g
    (inputs kept on refusal). Only one form open at a time; "Cancel" closes it.
3j. BLIND (V52): no app value of a step without an entry is ever rendered — the section renders only stepCard,
    stepResults, resultTotals and laterStepReads output. Write in the file header where the plan is read and why.

## Task 4 — The page: three edits only (src/pages/TemplateVerificationPage.tsx)
4a. One import of HandEntrySection.
4b. Right after the `)}` that closes `{locked && plan && (` (:487), inside the draft block:
      {locked && record.sampleConfirmedAt !== null && record.planJson !== null && (
        <HandEntrySection record={record} template={snapshot} canPrepare={canPrepare} uid={uid} userName={userName} />
      )}
4c. `TEXT.deleteConfirm` (:69) becomes: 'Delete this verification draft? Its test data, edits, plan, hand values and
    calculator photos are deleted. This cannot be undone.' (V60: deleteDraft deletes the photos with it).
    The header comment lines :10-11 and :16-20 may be updated to say that hand values are in
    TemplateVerificationHandEntry.tsx and that it reads the plan only through handEntryModel. Nothing else changes.

## Task 5 — Section tests
New file src/pages/__tests__/phase80i2HandEntrySection.test.tsx (jsdom). Render HandEntrySection directly (not App),
with templateVerificationService (getEntries, submitEntry, submitCorrection), templateVerificationPhoto and the
firebase module mocked as phase80i1TemplateVerificationPage.test.tsx does, and its Toasts helper; the record a
confirmed Force draft built from the real fixture (planFromSets). Entries are kept in a test store that the mocked
submitEntry / submitCorrection append to. Tests:
  a. no entries: card "Step 1 of 103", its formula and inputs; for every step whose shownValue(appValue) has 8 or more
     characters and is not a shown input of card 1, that text is NOT in the section; no results table rows.
  b. a number step: Submit disabled without a photo, with "1,0", with " 1" (each reason shown); enabled with a valid
     number and a pasted PNG; calls submitEntry(RECORD_ID, 1, text, uid, the pasted file) once.
  c. paste: a paste event whose clipboardData holds an image/png file attaches it; one with text only shows the
     no-image sentence; a GIF and an 11 MiB PNG show the evidenceIssue sentence and keep Submit disabled; "Or choose
     a file" attaches a JPEG.
  d. entries for steps 1-5 (one wrong): results show 5 rows with appShown and "Agrees" / "Does not agree"; the progress
     line "5 of 103 steps have a hand value; 1 do not agree."; the card is step 6; shown app values of steps 6-103
     (8+ characters, not a shown input of card 6) are not in the section.
  e. after a successful submit: the toast, the 3c line with the app value, the box and photo cleared, the card on the
     next step.
  f. submitEntry refuses with a sentence: the sentence shown in the section and a toast; the typed value and the
     photo are still there.
  g. a text step (find the first in the Force plan): Submit enabled with no photo; submitEntry called with null.
  h. correction: "Correct" on step 3, reason empty -> disabled; with reason and photo -> submitCorrection(RECORD_ID, 3,
     text, reason, uid, file); the chain line "Earlier value ..." with the reason appears.
  i. without prepare: no card, no Correct button, the permission sentence; the results table still shown.
  j. all 103 entered: "All 103 steps have a hand value." and no card.
  k. "View photo" calls verificationPhotoUrl with the entry's evidence and window.open with the returned URL.
  l. getEntries rejects: the sentence in `hand-entry-error`, a Reload button; no `action-error` element.

## Task 6 — Final checks
    npx vitest run --reporter=dot     (whole suite — always)
    npx tsc --noEmit                  (always)
    npm run build                     (required — an existing source file is edited and imports a new file)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them. Also type-check the two new test files with
a scratch tsconfig outside the repo, as 80I1 Task 4 did (tsconfig.json excludes __tests__).

## Task 7 — Report
Write docs/PHASE_80I2_RESULT.md containing:
  1. pre-work output with HEAD, worktrees, status count, node processes;
  2. the baseline (carried with the empty list, or run);
  3. files created / changed with line counts, LF / CRLF kept as found; the full diff of TemplateVerificationPage.tsx;
  4. Task 1: the gate run, the 1g counts as measured, 1f vii checked / skipped counts;
  5. the section: each state (loading, load refused, blind-check failure, card, all entered, no permission, correction
     form) and what it shows and offers; every sentence it writes;
  6. how blindness is kept (where planJson is read, what is rendered);
  7. final counts of every run, tsc, build, test-file type check;
  8. where this prompt was wrong, and choices it did not decide;
  9. what 80I2B needs (signing with signPrepared, the two texts, the menu item, leftover photos, the 80I1 Save-edits
     refusal);
  10. files read beyond the list, and why.

## Constraints
  - Touch ONLY: src/services/templateVerification/handEntryModel.ts (new), src/services/templateVerificationPhoto.ts
    (new), src/pages/TemplateVerificationHandEntry.tsx (new), src/services/__tests__/phase80i2HandEntryModel.test.ts
    (new), src/pages/__tests__/phase80i2HandEntrySection.test.tsx (new), src/pages/TemplateVerificationPage.tsx (Task 4
    only), docs/PHASE_80I2_RESULT.md. Anything else, stop and ask.
  - Do NOT change templateVerificationService.ts, any other file under src/services/templateVerification/, the types,
    firestore.rules, storage.rules, firestore.indexes.json, roleService.ts, App.tsx, Layout.tsx,
    RecorderTemplatesListPage.tsx.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT deploy anything (no firebase deploy of any kind) and do NOT write to the live Firestore or Storage.
  - Do NOT render any app value of a step that has no entry (3j). Do NOT round any shown value other than by shownValue.
  - No signature, calculator / Platform Validation Report texts, menu item, leftover-photo button, CP confirmation,
    approval, or change to the 80I1 set editing in this phase (80I2B / 80I3).
  - Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80I2_RESULT.md` shows the pre-work as expected, the Task 1 gate passed with the 1g counts, only the
   named files touched, no existing test changed, the final full run with no failure other than a known flaky item
   that passes alone, tsc exit 0, build exit 0.
2. Planner VERIFY: the files newer than the prompt are exactly the named ones; the page diff is only the three edits;
   the section renders no app value of a step without an entry (read in the code, not only in the tests); the gate and
   the V73 check re-run outside the repo give the same counts.
3. Owner check on the dev server (`npm run dev`), Force template, a user holding `templateVerification.prepare`:
   a. Create the draft, lock it, confirm the sample: the hand-entry section shows "Step 1 of 103", and no app value
      anywhere on the page.
   b. Step 1: type a value, take a screen capture (Windows + Shift + S), click the photo box, Ctrl+V: the photo is
      attached. Submit: the app value and "Agrees" / "Does not agree" appear; the card moves to step 2.
   c. On a later step, type a deliberately wrong value: "Does not agree". Then "Correct" with a reason and a new photo:
      the earlier value stays listed with the reason.
   d. "View photo" opens the pasted picture.
   e. Delete the draft (it now has hand values and photos): no red sentence, and in the Firebase console, Storage,
      the folder templateVerifications/<record id>/evidence no longer holds files.
   f. A user without the permission: no step card, the permission sentence; the results are visible.
   Then the owner closes 80I2, and 80I2B (signing and the rest of V70) is interrogated.
