# Phase 95A — Form code / revision per Recorder Template (set in the Builder)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to four existing source files with many callers (the Recorder Template type is read by about 40 files) plus one
new test file. The work is small but the failure modes are silent: the service SAVES ONLY the fields it names
(`updateTemplate`), so a field left out of it is dropped without an error, and a template that never had the field
must be stored and published exactly as before (no new key, ADR-005 snapshots). STOP (do not work around) if: an
existing test fails because of the new fields; `diffTemplates` does not treat an absent-vs-present top-level leaf the
way Task 3 expects; or any anchor below is wrong.

## Context for a fresh session
- Series plan and owner rulings: `docs/PHASE_95_STATUS.md` (X13: Excel header = company data + form code / revision;
  X17: form code / revision set per Recorder Template in the Builder, counts as a Cosmetic template change).
- Previous RESULT: `docs/completed/PHASE_94_RESULT.md` (final 343 files / 6274 tests / 0 failed, tsc exit 0, build exit 0).
- Owner rulings for 95A (2026-12-08, choices):
  - **A1** Both fields are OPTIONAL. No Verify warning, no publish block.
  - **A2** Two fields only: form code and revision. No effective date.
  - **A3** Revision is free text (e.g. "Rev.03", "03", "A").
- Verified facts (planner, read only, HEAD 53b74df):
  - `RecorderTemplate` starts at `src/types/index.ts:1190`; `description?: string` is at :1193.
  - `src/services/recorderTemplateService.ts`:
    - `documentToTemplate` :123 (reads `description` at :128; the "absent stays absent" pattern of Phase 88C2 at :162-164).
    - `templateToDocument` :209 (writes `description` only when defined at :259-261). `createTemplate` (:391) and
      `publishTemplate` (:502, `snapshotDoc` at :539) both build their document with it, so it is what freezes a
      published version.
    - `updateTemplate` :426 copies ONLY named fields into `updateData` (:457-482; `description` at :458, the Phase
      88C2 fields at :479-481).
  - `src/services/templateVerification/templateImpact.ts:353-383` `TOP_RULES` is typed
    `{ [K in keyof RecorderTemplate]-?: ... }`: a new property of `RecorderTemplate` is a compile error until it is
    named there. `description: leaf(COSMETIC, 'description')` is at :355.
  - `src/pages/RecorderTemplateBuilderPage.tsx`: `EditableTemplate` pick :98-104; the load fills the draft at
    :633-659; `handleSave` :925-941 sends `{ ...draft, updatedBy }` to `updateTemplate`; the Description input of the
    "Template settings" card is at :2383-2387 (`disabled={readOnly}`).
  - `firestore.rules:315-319` `recorderTemplates`: admin write with no field list, so no rules change is needed.
  - The model test for a new optional top-level template field is
    `src/services/__tests__/phase88c2TemplateFields.test.ts` (fake Firestore via `vi.mock('../firebase', ...)` with
    `./fakeFirestore`; create / read / Builder-style save / publish / `getVersion`; `diffTemplates`).
- The problem: the Excel Recorder (95B) must print the lab's form code and revision in its header, and a Recorder
  Template has no place to hold them. 95A adds the two fields, the Builder boxes, and the save / publish path. Nothing
  reads them yet except the Builder and the template-impact comparison.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_95A_PROMPT_FORM_CODE.md — this file
  - src/types/index.ts lines 1185-1280 — RecorderTemplate (where the fields go)
  - src/services/recorderTemplateService.ts lines 120-270 and 391-560 — read, write, create, update, publish
  - src/services/templateVerification/templateImpact.ts lines 340-390 and from line 622 (diffTemplates) —
    the rule table and how a top-level leaf is compared
  - src/pages/RecorderTemplateBuilderPage.tsx lines 98-104, 625-665, 925-941, 2350-2400 — the only parts to edit
  - src/services/__tests__/phase88c2TemplateFields.test.ts — the pattern the new test file follows
Do not read other files unless a step below fails and you must; say which and why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui at 53b74df. Expected untracked:
docs/PHASE_95_STATUS.md and this prompt file.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_94_RESULT.md — final 343 files / 6274 tests,
0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_94_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now. The
baseline is 343 / 6274; say so in the RESULT and show the empty list. Otherwise:
report the list, then run npx vitest run --reporter=dot and npx tsc --noEmit once
and record those counts as the baseline.

## Task 1 — The type
In src/types/index.ts, directly after `description?: string;` (:1193), add:
  formCode?: string;      // Phase 95A (X13/X17). Lab form code, e.g. "FM-CAL-07". Optional (A1).
  formRevision?: string;  // Phase 95A. Free text, e.g. "Rev.03" (A3). Optional (A1).
With a short doc comment saying: printed in the Excel Recorder header (95B); absent and an empty string mean the
same thing (not set); never normalised, so a template without them is stored unchanged.

## Task 2 — The service (recorderTemplateService.ts)
Rule for both fields everywhere: a value counts as SET only when it is a string whose trim() is not empty; the
stored / returned value is the trimmed string. Not set = the key is absent (no '', no null, no undefined key).
  a. documentToTemplate (:123): add each field only when set, the same spread pattern as :162-164.
  b. templateToDocument (:209): write each field only when set (next to the description block at :259-261).
     Because createTemplate and publishTemplate use this function, create and the version snapshot follow.
  c. updateTemplate (:426): when `updates.formCode !== undefined`, write `updates.formCode.trim()`; the same for
     formRevision. (So clearing a box in the Builder stores '' on the live template; Task 2a reads that as not set,
     and Task 2b leaves it out of the next published snapshot.) Place the lines after description (:458).
Do not touch any other function of this file.

## Task 3 — Template impact (templateImpact.ts)
In TOP_RULES (:353), directly after `description`, add:
  formCode: leaf(COSMETIC, 'form code'),
  formRevision: leaf(COSMETIC, 'form revision'),
Confirm by test (Task 5) that diffTemplates gives, for a snapshot pair differing only in formCode (changed, added
from absent, removed to absent): impact 'cosmetic', one change at path 'formCode' with rule 'form code'; the same
for formRevision. If an absent-vs-present top-level leaf is NOT reported this way, STOP and report it.

## Task 4 — The Builder (RecorderTemplateBuilderPage.tsx)
  a. Add 'formCode' | 'formRevision' to the EditableTemplate pick (:98-104).
  b. In the load (:633-659) add `formCode: tpl.formCode, formRevision: tpl.formRevision` (no normalising).
  c. In the "Template settings" card, directly after the Description block (:2383-2387), add two text inputs in the
     same markup style: label "Form code", label "Revision", value `draft.formCode || ''` / `draft.formRevision || ''`,
     `disabled={readOnly}`, onChange sets the draft. One small grey hint line under them (the class used at :2392):
     "Optional. Printed in the Excel Recorder header. Publish to apply it to new records."
  handleSave is NOT edited: it already spreads the draft (:925-941).

## Task 5 — New test file: src/services/__tests__/phase95aTemplateFormCode.test.ts
Follow the setup of phase88c2TemplateFields.test.ts (fake Firestore, a fixture with an equipment type). Cover:
  1. create with both set (with surrounding spaces) -> stored trimmed; getTemplateById returns them trimmed.
  2. create from a fixture WITHOUT them -> the stored document has no formCode / formRevision key; read has neither.
  3. Builder-style save (the EditableTemplate keys, now including the two) sets, changes, and clears ('' and '   ')
     them; after a clear, getTemplateById has no key.
  4. A Builder-style save of a template that never had them, with the two keys undefined in the draft -> the stored
     document still has no such key.
  5. publish -> the version snapshot (store and getVersion) carries the set values; after a clear and a second
     publish the new snapshot has no key; the first snapshot is unchanged.
  6. diffTemplates as in Task 3 (changed / added / removed, each field), and a pair with no change -> impact 'none'.

## Task 6 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always)
    npm run build                   (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both
results. Do not change them.

## Task 7 — Report
Write docs/PHASE_95A_RESULT.md containing:
  - the pre-work output with HEAD and every full path;
  - the baseline (carried 343 / 6274 with the empty change list shown, or run with its counts);
  - each task with the file:line of every edit;
  - the Task 3 confirmation with the test names that prove it;
  - final vitest / tsc / build results (counts and exit codes), expected 344 files and 6274 + new tests;
  - `git status` at the end and the md5 of each new or changed file;
  - any fact of this prompt that turned out wrong.

## Constraints
  - Touch ONLY: src/types/index.ts, src/services/recorderTemplateService.ts,
    src/services/templateVerification/templateImpact.ts, src/pages/RecorderTemplateBuilderPage.tsx,
    the new test file, and docs/PHASE_95A_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change firestore.rules, storage.rules, scripts/ (including scripts/importRecorderTemplate),
    test fixtures, recorderTemplateValidation.ts (no Verify warning: ruling A1), any PDF / certificate / record code.
  - Do NOT add an effective-date field (ruling A2) or any validation of the revision format (ruling A3).
  - Do NOT write any value into a real template; do NOT deploy; do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_95A_RESULT.md` shows: pre-work correct (feature/trace-ui, dev server path reported), the new tests
   green, whole suite 0 failed, tsc exit 0, build exit 0, only the six named files touched, no existing test changed.
2. Planner Chrome check (read only): on http://localhost:5173 the Recorder Template Builder of a template shows the
   "Form code" and "Revision" boxes after Description in the Template settings card.
3. Owner check (a write, so the owner does it): type a form code and revision in one template, press Save, reload
   the page: both values are still there. Then clear them (or leave them) as the lab wants. No deploy is needed.
