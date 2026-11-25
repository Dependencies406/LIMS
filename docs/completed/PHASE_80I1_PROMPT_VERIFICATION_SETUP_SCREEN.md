# Phase 80I1 — Template Verification screen, part 1: set-up and test data (no hand values)

## Model and effort
**Claude Opus 5.5 · Effort: High**
A new page over a settled service (80H / 80H2 API, not changed), plus small edits to two existing files with callers
and tests (`App.tsx`, `RecorderTemplatesListPage.tsx`). The hard part is silent: (1) an edit of the test data must
change exactly the value the user edited and keep the set's shape, or the stored audit trail (`setEdits`) and the
plan are wrong without any error; (2) the page must not show an app-calculated value before the hand calculation
(blind entry, V52), and nothing would fail if it did. Task 1 is a gate (pure helpers + tests): nothing else starts
until it passes. STOP, do not work around, if: a leaf of a generated set fits none of the rules in 1a; a count in
1f differs; a set key contains a "."; a service function behaves other than this prompt says; an existing test would
need a change; or a fact in this prompt is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, section "Owner rulings for 80I" (V63-V69; V69 is in this prompt only, see
below), and the earlier rulings it builds on: V5 (process), V7 (step order), V18 (full coverage), V43 / V49 (two
people, two permissions), V50 (ranges per template, the three approved sets as defaults), V52 (blind entry is a
procedural control: the screen hides the app value until the hand value is submitted), V55 (a draft may be deleted
until the preparer signs). Previous RESULT: `docs/completed/PHASE_80H2_CORRECTION_RESULT.md` (final run 2: 305 test
files / 5528 tests, 0 failed, exit 0; tsc exit 0; build exit 0; HEAD 4cf4cb4). The service API:
`docs/completed/PHASE_80H_RESULT.md` §5.3 (functions), §5.4 (refusal sentences), §9 "80I" (what the screen must do).

Owner rulings for this phase (2026-11-19):
- **V63** 80I is split: 80I1 (THIS phase) = entry, ranges, draft, test sets (view and edit), lock, sample
  confirmation, delete draft; 80I2 = hand values + calculator photo + preparer signature; 80I3 = formula confirmation
  against the CP + approval + correction.
- **V64** Before the lock the user may edit the values of the test sets in a table (stored as `setEdits` by
  `saveSets`); the lock re-checks full coverage (`lockSets` refuses otherwise).
- **V65** 80I is checked through the dev server on the PC (live Firebase). No hosting deploy (P1 stands).
- **V66** Entry: a new button "Verification" next to the existing "Validation" button on the Recorder Templates list,
  to a NEW page. The old validation page, its route, service and records are not touched.
- **V67** Ranges: the user picks one of the three approved default range sets and saves it for the template; the
  ranges are shown, not edited. No range editor in 80I.
- **V68** Editable before the lock: every typed or ticked value. Not editable: rows, sets or directions added or
  removed (the rules of 1a below make this exact).
- **V69** The new page is open to every signed-in user (NOT under `AdminRoute`); every action is enabled only for a
  user holding its permission. (A Technician's way to reach the page, e.g. a menu item, is 80I2.)
- Five statements agreed by the owner 2026-11-19 11:20 ("ตกลง"). Screen text in English, as the rest of the app.

Verified facts (planner, 2026-11-19, owner's PC, read only, `GIT_OPTIONAL_LOCKS=0`):
- Service object `templateVerificationService` `src/services/templateVerificationService.ts:1468-1490`. Used here:
  `getRanges(templateId)` :432-436 (null when none); `saveRanges(templateId, ranges, uid)` :724-750 (refuses
  `ranges.templateId !== templateId`); `createDraft(templateId, version, uid)` :754-776 (id
  `${templateId}_v${version}`; refuses an existing record and missing stored ranges; runs the generator, about 2 s in
  80H's test); `saveSets(id, sets, uid)` :833-870 (whole sets list; `diffSets` + `orderLikeGenerated`; keeps an
  earlier SetEdit of the same value); `lockSets(id, uid)` :872-903 (plan built by `planFromSets`, refused without full
  coverage); `confirmSample(id, uid)` :905-930; `deleteDraft(id, uid)` :1370-1420; `get` (= `getVerification`
  :392-396); `listForTemplate(templateId)` :405-411 (sorted by version, then correctionNo). Every refusal is one
  sentence `<subject> <action>: <why>. Nothing was written.` (80H RESULT §5.4).
- Record type `TemplateVerification` `src/types/templateVerification.ts:51-89` (all computed content is JSON text:
  `snapshotJson`, `rangesJson`, `generatedReportJson`, `setsJson`, `planJson`; `setEdits` :38-46 entries
  `{ setId, path, originalJson, valueJson, editedBy, editedAt }`; `status` draft / prepared / approved).
- `diffSets(generated, edited)` `src/services/templateVerification/verificationRecord.ts:296-311`, `diffValue`
  :253-286: refuses another set list, a key added or removed, a list of another length, a change of kind; a number
  may become null and back. Paths are keys joined with "." (`joinPath` :62-64). `orderLikeGenerated` :327-329.
  `HAND_NUMBER_PATTERN` :383. `buildDraftContent` :195, `planFromSets` :341.
- `MockInputSet` `src/services/templateVerification/mockupInputSet.ts:48-62`. `SampleStep` / `SamplePlan`
  `src/services/templateVerification/samplePlan.ts:98-136`: a step holds `appValue`, `reads[].value` (app values),
  `aggregates[].values` / `.value` (app values) next to `stepNo`, `setId`, `directionId`, `rowIndex` (null = a summary),
  `itemKey`, `label`, `readable`, `functionsCalled`, `outcomes`, `covers`; `plan.totals` `{ items, outcomes, steps }`.
- `DEFAULT_TEMPLATE_RANGES` `src/services/templateVerification/defaultRanges.ts:393-397`: labels "Force ISO 7500-1
  Rev.3", "Crosshead Displacement ASTM E2309 Rev.2", "Crosshead Speed ASTM E2658"; their `ranges.templateId` are the
  fixtures' ids (80H RESULT §9: save `{ ...ranges, templateId: <published template id> }`).
- Permissions: `templateVerification.prepare` / `.approve` (`src/types/index.ts:20`; `roleService.ts:102-103`).
  Rules: records need `templateVerification.prepare` (`firestore.rules:483`); ranges need `recorderTemplates.edit`
  (:700-705). `usePermission(action)` returns `{ hasPermission, loading }` (`src/hooks/usePermission.tsx:14-20`).
- `App.tsx` (226 lines): the validation page is lazy (:38-43) and its route sits under `AdminRoute` (:179-187);
  routes for every signed-in user sit directly under the `ProtectedRoute` + `Layout` route (:99-114, e.g. the
  recording sheet :114). List page: the Validation button `RecorderTemplatesListPage.tsx:207-215`, shown when
  `template.version > 0`. Existing tests that render the list page find that button by its exact name 'Validation'
  (`phase79bDossierScreen.test.tsx:389-390`); `phase77WorkEntryPage.test.tsx` renders the real `App`.
- The latest published version: `recorderTemplateService.getAllVersions(templateId)` (sorted by version) and
  `getTemplateById`, as `TemplateValidationPage.tsx:166-173` does (R20: the highest version number). Display helpers
  there: `shown()` :76-79 (full precision, never rounded), `when()` :81-83. `environmentRoundName(template, roundIndex)`
  `src/services/recordEnvironment.ts:89-95`. Direction labels: `template.directions` (`types/index.ts:1231`,
  `TemplateDirection` :1127-1131).
- Planner measurement (2026-11-19; own script, esbuild, Linux VM outside the repo, a copy of src/): for each fixture
  (`FORCE_REV3_TEMPLATE`, `CROSSHEAD_REV2_TEMPLATE`, `CROSSHEAD_SPEED_CERT_TEMPLATE`) with its default ranges re-keyed
  to the fixture id, `buildDraftContent` then `planFromSets`: sets 11 / 8 / 4; steps 103 / 77 / 60; totals items 57 /
  46 / 45, outcomes 104 / 84 / 42. No step reads (`reads` of a formula column of its own row, or a summary) or
  aggregates the cell of a LATER step: 0 / 0 / 0 (relevant for 80I2). Leaf counts of the generated sets under the rules
  of 1a: Force 866 leaves = 661 editable + 205 read-only (S01: 86 / 66); E2309 414 = 270 + 144 (S01: 54 / 35); E2658
  288 = 200 + 88 (S01: 72 / 50).

The problem: 80H / 80H2 store a verification, but nothing on screen creates one. A user cannot pick ranges, start a
draft, see or correct the generated test data, lock it, or look at the hand-calculation sample before confirming it.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80I1_PROMPT_VERIFICATION_SETUP_SCREEN.md — this file
  - docs/completed/PHASE_80H_RESULT.md sections 5.3, 5.4 and 9 ("80I" only) — the API and its refusal style
  - src/services/templateVerificationService.ts :128-160, :392-437, :720-930, :1370-1420, :1468-1490 — what the page calls
  - src/types/templateVerification.ts :33-100 — the record
  - src/services/templateVerification/verificationRecord.ts :55-68, :222-339, :383 — diffSets and the number pattern
  - src/services/templateVerification/mockupInputSet.ts :41-62 and samplePlan.ts :80-136 — set and plan shapes
  - src/services/templateVerification/defaultRanges.ts :390-397
  - src/App.tsx :30-50, :88-120, :160-190; src/pages/RecorderTemplatesListPage.tsx :1-40, :195-216 — the two edits
  - src/pages/TemplateValidationPage.tsx :70-84, :130-205 — the load pattern and display helpers to follow (not edited)
  - src/hooks/usePermission.tsx; src/services/recordEnvironment.ts :88-95
  - src/services/__tests__/phase79bDossierScreen.test.tsx :1-60 and :375-395 — the mock pattern for a page test
  - src/pages/__tests__/phase77WorkEntryPage.test.tsx :1-80 — the mock pattern for rendering App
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
(do not touch it); `git status --short` 179 lines (178 after 80H2 + this prompt file; report any other count and the
lines that differ, do not stop for it). If the dev server runs, report the folder it serves.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_80H2_CORRECTION_RESULT.md — final 305 files / 5528 tests, 0 failed, exit 0;
tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80H2_CORRECTION_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 4cf4cb4 AND that list is empty: do NOT run the suite now (the planner's own check found no file newer
than that RESULT outside docs/, node_modules, .git, .claude). Say so in the RESULT and show the empty list. Otherwise:
report the list, then run `npx vitest run --reporter=dot` and `npx tsc --noEmit` once and record those counts.
Known flaky (pass alone; never edit them): phase79dCorrections "3c"; phase80dPlatformValidationField (whole file);
phase79cDeviationsSigning :757; phase77WorkEntryPage "summary -> Save ..."; the vitest worker RPC timeout
"onTaskUpdate" (Unhandled Error, no test named).

## Task 1 — The gate: pure helpers for editing and for the blind plan view (nothing else starts until it passes)
New file src/services/templateVerification/verificationScreenModel.ts. Pure: no Firebase, no React, no clock, no
Math.random. Imports only types, verificationRecord.ts, recordEnvironment.ts (environmentRoundName) and the template
types.

1a. `editableLeaves(template: RecorderTemplate, set: MockInputSet): SetLeaf[]` — every leaf (a value that is not an
    object or a list) of the set, in key order, as `{ setId, keys: string[], path: string (keys joined with "."),
    kind: 'number' | 'boolean' | 'text', editable: boolean, blankAllowed: boolean, value, where: string }`.
    Exactly these are editable (V68):
      - every number, except `environment.<i>.roundIndex`;
      - every null at `directions.<d>.rows.<r>.<column>` (a blank number cell; kind 'number');
      - every boolean;
      - the strings `uucResolution` and `directions.<d>.inputs.<box>` (kind 'text', stay strings).
    Everything else is read-only (editable false): `setId`, `uucUnit`, `environment.<i>.roundIndex`,
    `standards.<id>.outputUnit`, `directions.<d>.rows.<r>.<column>` strings (the standard id, e.g. M_STD),
    `directions.<d>.reportUnit`, `recordStandards.*` strings, `addedRowsFor.*`. blankAllowed is true only for a number
    leaf under `directions.<d>.rows`. A leaf matching none of these (e.g. a null outside the rows, a string elsewhere)
    -> STOP and report it with its path.
    `where`: a readable place, built from the template — row cells "<Direction label>, row <r+1>, <column label>
    (<column key>)" (column label from the template's section columns); `recordInputs.<id>` the record input's label
    and id; `environment.<i>.temperatureC` the round name (environmentRoundName) and "temperature (°C)"; direction
    inputs "<Direction label>, <box label or id>"; `standards.<id>.<field...>` "Standard <id>, <field path>";
    `uucResolution` "UUC resolution". Fall back to the path when a label is missing; never throw for a missing label.
1b. `applyLeafEdit(sets: MockInputSet[], setId: string, keys: string[], input: string | boolean)` ->
    `{ sets: MockInputSet[] } | { issue: string }`. A new list (the input is never mutated). Number leaf: trimmed text
    matching HAND_NUMBER_PATTERN -> Number(text), finite; empty text -> null only when blankAllowed; else an issue
    sentence naming `where` and the text. Boolean leaf: only a boolean input. Text leaf: the string as typed, not
    blank, at most 64 characters. A read-only leaf, an unknown set or an unknown path -> an issue (never an edit).
1c. `planStepRows(template: RecorderTemplate, plan: SamplePlan)` -> one row per step, with EXACTLY the keys
    `{ stepNo, setId, direction (the label), row ("Row <r+1>" or "Direction summary"), label, readable,
    functionsCalled }`. Never `appValue`, `reads`, `aggregates`, `outcomes`, `covers` or any value derived from them.
1d. Tests, new file src/services/__tests__/phase80i1VerificationScreenModel.test.ts, on the three fixtures (import
    them from src/services/__tests__/fixtures/; build each draft with `buildDraftContent(fixture, { ...DEFAULT_TEMPLATE_
    RANGES[i].ranges, templateId: fixture.id })`, sets = JSON.parse(setsJson), plan = planFromSets(JSON.parse(
    snapshotJson), sets, JSON.parse(generatedReportJson))):
      i.   no key of any generated set contains "." (else STOP: paths would be ambiguous);
      ii.  1f counts, per template and for S01;
      iii. for EVERY editable leaf of S01 of each template: an edit to a different valid value (number: value + 1, or
           1 for a null; boolean: negated; text: a different digit string such as "7") gives sets for which
           `diffSets(generated, edited)` returns exactly one difference, at that path, with originalJson = the
           generated value and valueJson = the new one;
      iv.  every read-only leaf refuses (an issue, the sets unchanged); a blank on a non-row number refuses; "1,0",
           " ", "abc", "1e400" refuse;
      v.   an unedited list through `orderLikeGenerated` and JSON.stringify equals setsJson byte for byte;
      vi.  planStepRows: 103 / 77 / 60 rows; every row's keys are exactly the seven of 1c; JSON.stringify of the rows
           contains none of the strings "appValue", "reads", "aggregates", "outcomes", "covers".
1e. Run the new test file alone; it must pass. Then Task 2.
1f. Expected counts (planner measurement above): Force 866 = 661 + 205 (S01 86 / 66); E2309 414 = 270 + 144
    (S01 54 / 35); E2658 288 = 200 + 88 (S01 72 / 50). A different count -> STOP and report both.

## Task 2 — The page, the route and the list button
2a. New page src/pages/TemplateVerificationPage.tsx (export `TemplateVerificationPage`), route
    `recorder-templates/:templateId/verification`, lazy-loaded with a Suspense fallback as :38-43 / :182-185 do, placed
    with the routes for every signed-in user (NOT inside AdminRoute; V69). App.tsx gets only the lazy constant and the
    route. Heading "Template Verification" and the template name and latest version.
2b. RecorderTemplatesListPage.tsx: one button "Verification" right after the Validation button, shown under the same
    condition (`template.version > 0`), navigating to the new route. Nothing else in the file changes.
2c. Load: template and versions as TemplateValidationPage :166-173; latest = highest version; then
    `listForTemplate(templateId)` and `getRanges(templateId)`. No published version -> "This template has no published
    version yet." and no actions. The record shown = the latest version's record with the highest correctionNo; other
    records are listed (id, status) without actions. Names of users as TemplateValidationPage :135-143 (useUsers).
2d. Permissions (usePermission): prepare = `templateVerification.prepare`; ranges = `recorderTemplates.edit`. A button
    the user may not use is disabled and the reason is written next to it ("You do not hold the permission
    'templateVerification.prepare'."). The page itself is readable by every signed-in user.
2e. Ranges (V67): if stored, show "Ranges stored <when> by <name>" and a read-only view of them (a table or a
    preformatted JSON block). Always offer a select of the three DEFAULT_TEMPLATE_RANGES labels + "Save ranges"
    (ranges permission), saving `{ ...chosen.ranges, templateId: <this template's id> }` with saveRanges; when ranges
    are already stored, ask with window.confirm before replacing them.
2f. Create (prepare permission; ranges stored; no record of the latest version exists): "Create verification draft"
    -> createDraft(templateId, latestVersion, uid); show "Generating test data..." while it runs and disable the page's
    buttons.
2g. Draft, sets not locked: every set (setId as heading) as tables of its leaves from editableLeaves: editable leaves
    as inputs (number / text: a text box showing the value with `shown()` precision; boolean: a checkbox), read-only
    leaves as plain text; each edit goes through applyLeafEdit and its issue is shown next to the field. "Save edits"
    -> saveSets(id, editedSets, uid); "Discard edits" restores the stored sets. The stored setEdits are listed (set,
    where, original -> new, by whom, when). "Lock test data" (prepare) is disabled while edits are unsaved (reason
    shown) and asks with window.confirm ("After locking, the test data cannot be changed.") -> lockSets.
2h. Draft, sets locked: the sets read-only (same tables, no inputs); the plan from planJson shown ONLY through
    planStepRows (step, set, direction, row, formula name, formula) and plan.totals ("<items> formulas, <outcomes>
    branch outcomes, <steps> steps"); "Confirm sample" (prepare) -> confirmSample. After confirmation: "Sample confirmed
    <when> by <name>." and no further action in 80I1.
    BLIND (V52): the page never renders appValue, reads, aggregates, conclusionJson, or any value computed from a
    plan step. generatedReportJson is not rendered.
2i. "Delete draft" (prepare; status draft) with window.confirm -> deleteDraft; then reload. A prepared or approved
    record: its status, preparer / approver names and dates only; no action buttons.
2j. Every service refusal is shown as it is (the sentence) on the page and in a toast (useToast); after a refusal the
    page reloads the record. No retry loops.

## Task 3 — Page tests
New file src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx (jsdom). Mock the services
(templateVerificationService, recorderTemplateService), AuthContext, usePermission and useUsers the way
phase79bDossierScreen.test.tsx :1-60 does; records built from the real Force fixture as in 1d. Tests:
  a. list page: "Verification" shown for a published template, absent for a never published one, navigates to
     /recorder-templates/<id>/verification; the existing 'Validation' button still there.
  b. route: the page renders for a signed-in NON-admin user (App rendered as phase77WorkEntryPage.test.tsx :1-80 does).
  c. ranges: Save calls saveRanges with the chosen default re-keyed to the template id; disabled with the reason when
     the user lacks recorderTemplates.edit; confirm asked when ranges exist.
  d. create: createDraft(templateId, latest version, uid); disabled without prepare (reason shown) and without
     stored ranges.
  e. edit: change one number cell and one tick box, Save -> saveSets called once with sets for which diffSets against
     the generated sets gives exactly those two differences; an invalid number shows the issue and Save is disabled.
  f. lock: disabled while edits are unsaved; after save, confirm -> lockSets.
  g. blind: a locked record (planJson from planFromSets on Force): 103 plan rows; for every step whose
     String(appValue) has 8 or more characters, that string is NOT in the page's text; totals text shown.
  h. confirm sample -> confirmSample; afterwards the confirmed line and no Confirm button.
  i. delete draft -> deleteDraft after confirm; a prepared and an approved record show no action buttons.
  j. a refusal from lockSets is shown with its exact sentence.

## Task 4 — Final checks
    npx vitest run --reporter=dot     (whole suite — always)
    npx tsc --noEmit                  (always)
    npm run build                     (required — an existing source file is edited and App imports a new page)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them. Also type-check the two new test files with
a scratch tsconfig outside the repo, as 80H2 §8.2 did (tsconfig.json excludes __tests__).

## Task 5 — Report
Write docs/PHASE_80I1_RESULT.md containing:
  1. pre-work output with HEAD, worktrees, status count, node processes;
  2. the baseline (carried with the empty list, or run);
  3. files created / changed with line counts, LF / CRLF kept as found; the full diff of App.tsx and
     RecorderTemplatesListPage.tsx;
  4. Task 1: the gate run, the 1f counts as measured, every leaf pattern and its rule;
  5. the page: each state (no version, no ranges, ranges, draft unlocked, locked, confirmed, prepared, approved) and
     what it shows and offers; every permission check; every sentence the page itself writes;
  6. how blindness is kept (where planJson is read, what is rendered);
  7. final counts of every run, tsc, build, test-file type check;
  8. where this prompt was wrong, and choices it did not decide;
  9. what 80I2 needs (e.g. where the hand-entry part plugs in, a Technician's way to the page);
  10. files read beyond the list, and why.

## Constraints
  - Touch ONLY: src/services/templateVerification/verificationScreenModel.ts (new),
    src/pages/TemplateVerificationPage.tsx (new), src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx (new),
    src/services/__tests__/phase80i1VerificationScreenModel.test.ts (new), src/App.tsx (lazy constant + route only),
    src/pages/RecorderTemplatesListPage.tsx (one button only), docs/PHASE_80I1_RESULT.md. Anything else, stop and ask.
  - Do NOT change templateVerificationService.ts, any file under src/services/templateVerification/ other than the new
    one, the types, firestore.rules, storage.rules, firestore.indexes.json, roleService.ts.
  - Do NOT touch TemplateValidationPage.tsx, its route, or anything under src/services/validationReport/.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT deploy anything (no firebase deploy of any kind) and do NOT write to the live Firestore or Storage.
  - Do NOT render any app-calculated value of a plan step (2h).
  - No hand-value entry, photo, signature, CP confirmation, approval or correction in this phase (80I2 / 80I3).
  - Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80I1_RESULT.md` shows the pre-work as expected, the Task 1 gate passed with the 1f counts, only the
   named files touched, no existing test changed, the final full run with no failure other than a known flaky item
   that passes alone, tsc exit 0, build exit 0.
2. Planner VERIFY: the files newer than the prompt are exactly the named ones; the two diffs are only the route and
   the button; the page renders no plan value (read in the code, not only in the tests); the gate re-run outside the
   repo gives the same counts.
3. Rules deploy (the owner; Claude Code deploys nothing): BEFORE deploying, paste the live Firestore rules and the live
   Storage rules from the Firebase console into the planner chat for a diff against the repo (R18). Then
   `firebase deploy --only firestore:rules,storage`. Both files compile for the first time here; a compile error
   changes nothing live and is brought back to the planner.
4. In Settings -> Roles (on the dev server), tick `templateVerification.prepare` for the role that will test, and keep
   `recorderTemplates.edit` for saving ranges.
5. Owner check on the dev server (`npm run dev`), Force template:
   a. Recorder Templates -> "Verification" opens the new page; "Validation" still opens the old one.
   b. Save the "Force ISO 7500-1 Rev.3" ranges; create the draft: 11 sets appear.
   c. Change one value, save: the edit is listed with original and new value, your name and the time.
   d. Lock: the plan shows its steps (103 if the edit did not change the plan) and NO app-calculated value anywhere.
   e. Confirm sample: the confirmed line appears.
   f. Delete the draft: the page returns to "Create verification draft".
   g. With a user that lacks the permission: the buttons are disabled and say why.
