# Phase 88C2 — Extensometer record layout: gauge-length table, no per-range Resolution/Unit boxes

## Model and effort
**Claude Opus 5.5 · Effort: High**
Screen work in one shared component (`DirectionPanel.tsx`, used by every template on the record page AND by the
Builder's Test Data), plus two optional template fields that must survive every save / publish / import path.
The shape is settled (below). The risk is quiet: a Force / Crosshead panel that renders differently, or a Builder
save / publish that silently drops the new fields so the layout falls back. Task 1 pins today's panels before any
edit. STOP (do not work around) if: an existing test fails or seems to need changing; a type-check error demands an
edit in a file not named below; the Test Data tab turns out NOT to render `DirectionPanel`; or the anchors below do
not match the code in a way that changes the plan.

## Context for a fresh session
- Series status: `docs/PHASE_88C_STATUS.md` (88C CLOSED 2026-11-30). Spec: `docs/EXTENSOMETER_ISO9513_SPEC.md`.
- Previous RESULT: `docs/completed/PHASE_88C_RESULT.md` — HEAD f78d7d6; final 327 files / 5973 tests, 0 failed,
  tsc exit 0; build not run (88C added only a fixture and a test). Last build: 88A, exit 0.
- Owner rulings 2026-11-30 (planner chat, recorded in the status file):
  R1 — on the record page and in Test Data, each range's gauge-length inputs are shown as a TABLE: rows Set 1, Set 2,
       Set 3; columns Nominal Le, Reading 1, Reading 2, Reading 3. "Le used" and "r override" stay on ONE line above
       the table.
  R2 — the per-range "Resolution" and "Unit" boxes (placeholder "Job: ...") are hidden for the Extensometer template
       ONLY. Every other template stays exactly as it is.
  R3 — the grid row-height / freeze problem seen in Test Data is NOT in this phase (separate phase later).
- Planner design (owner agreed the scope): both rulings are carried by two OPTIONAL template fields, set only in the
  Extensometer fixture (script/fixture only, no Builder UI — the 67A `recordStandards` precedent). Absent = exactly
  today. The layout is then frozen with the template version (ADR-005); no special case on a template name or type.
- Facts from earlier RESULTs (read in the source then; lines have moved with later edits — confirm each before
  relying on it, and report the current lines):
  - The per-direction Resolution box and Unit box, blank = Job value, placeholder "Job: ...":
    `DirectionPanel.tsx:343-372` (88C RESULT §5). The Extensometer template never reads `UUC_RES` / `UUC_TO_N`;
    commit only copies and freezes the Job value (`calibrationRecordService.ts:282, 303, 346-347, 587`) — leave
    commit alone.
  - Precedent for hiding a box in this panel: the Reporting-unit block wrapped in `{usesReportUnit && (...)}`
    (63A RESULT, `DirectionPanel.tsx:297-317` at that time).
  - Direction inputs are read in `DirectionPanel.tsx` (61A: `:34`, `:158-159`); type `directionInputs`
    (`types/index.ts:1141-1151` at Phase 88).
  - The Builder's Test Data (`TestDataRecordPreview.tsx`) renders the same `DirectionPanel` (62 RESULT §"DirectionPanel
    is shared with Test Data"; 49J prompt :33). Test Data and Verify use `{ ...original, ...draft }`
    (`RecorderTemplateBuilderPage.tsx:671-674` at 67A), so they see a stored field once the read keeps it.
  - Every template path lists fields BY NAME and drops an unknown field (67A RESULT §2.2): read `documentToTemplate`
    (`recorderTemplateService.ts:102-144`, also used for published versions), create `templateToDocument`
    (:182-235), save `updateTemplate` (:391-453), publish reads + writes the version (:472, :499-504), import
    `buildTemplateDocument` (`scripts/importRecorderTemplate.ts:156-192`). Builder save sends only the
    `EditableTemplate` pick (`RecorderTemplateBuilderPage.tsx:97-103`, `handleSave` :924-931), so it never sends the
    new keys and a stored value is kept. 67A's fix: write the key ONLY WHEN PRESENT, so existing documents stay
    byte-identical.
  - Fixture: `src/services/__tests__/fixtures/extensometerIso9513Template.ts`. Direction inputs (14): LEU 'Le used
    (mm)'; RU 'r override (µm, 0 = use the record-head r)'; LE<m>, G<m>A, G<m>B, G<m>C for m = 1..3 (88C RESULT §3).
    Non-ASCII in values is built with `chars(...)` / `String.fromCharCode` — keep that rule.
  - Test harness examples: `src/pages/__tests__/phase63aReportUnitBox.test.tsx` (Test Data and a read-only
    DirectionPanel rendered for Force and Crosshead); `src/services/__tests__/phase67aRecordStandards.test.ts`
    (read / create / update / import keep a field only when present).
  - Line endings: CRLF in `types/index.ts`, `recorderTemplateValidation.ts`, `DirectionPanel.tsx` (88A RESULT §10).
    Keep each file's line endings as found.
- Problem: in an Extensometer range panel the 12 gauge-length boxes are a long list of labelled boxes, hard to fill;
  and the Resolution / Unit boxes invite a value that the template never uses.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88C2_PROMPT_EXTENSOMETER_RECORD_LAYOUT.md — this file (the map; do not re-survey)
  - docs/completed/PHASE_67A_RESULT.md §2.2 only — which template paths drop an unknown field, and the fix pattern
  - src/modules/recorder/components/DirectionPanel.tsx — the file this phase changes on screen
  - src/pages/__tests__/phase63aReportUnitBox.test.tsx — how to render Test Data / DirectionPanel in a test
  - the other files named in Tasks 2-3, only the parts they lead you to

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short > $env:TEMP\p88c2_status_before.txt
    (Get-Content $env:TEMP\p88c2_status_before.txt).Count
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at f78d7d6. Expected status count: about 163 (88C's final 162 + this prompt
file); the owner may have changed files since — report the number, do not touch lines that are not yours.
Work ONLY in C:\Users\seela\Desktop\LIMS-New on this PC. Never move work to GitHub, a cloud copy or the worktree
under .claude\worktrees. Do not commit; do not ask the owner to commit.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_88C_RESULT.md — final 327 files / 5973 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_88C_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD = f78d7d6 AND that list is empty: do NOT run the suite now; the baseline is 88C's counts (say so and show
the empty list). Otherwise report the list, run npx vitest run --reporter=dot and npx tsc --noEmit once, and record
those counts as the baseline.

## Task 1 — Gate: pin today's panels (nothing else starts until this passes on UNCHANGED code)
New test file src/pages/__tests__/phase88c2ExtensometerLayout.test.tsx, Part A, written and run BEFORE any edit:
  a. For each shipped fixture — Force ISO 7500 (forceIso7500Template.ts), Crosshead Displacement
     (crossheadE2309Template.ts; Rev.2 too if a Rev.2 fixture exists), Crosshead Speed (crossheadE2658Template.ts)
     and Extensometer — render the DirectionPanel for one enabled direction, draft AND read-only (as
     phase63aReportUnitBox does). Assert: the Resolution box and the Unit box are present (draft: inputs; read-only:
     their text), every direction input of that template is present with its current label, and no <table> element
     is in the direction-input area.
  b. Scratch script OUTSIDE the repo (session scratchpad): render the same panels with renderToStaticMarkup and save
     the markup + md5 per fixture/mode. Keep the before set.
Run Part A alone: all pass on unchanged code. Record the count and the md5 list in the RESULT.

## Task 2 — Two optional template fields (types, validation, every save path)
  1. src/types/index.ts, on RecorderTemplate, next to directionInputs, both optional, with a one-line comment each:
       directionInputTable?: {
         columns: string[];                               // column headings
         rows: { label: string; inputIds: string[] }[];   // one direction-input id per column
       };
       hideDirectionUucBoxes?: boolean;   // true = per-direction Resolution and Unit boxes not shown
  2. src/services/recorderTemplateValidation.ts, called from validateStructure like validateRecordStandards:
     only when directionInputTable is present — at least 1 column and 1 row; no blank column heading or row label;
     every row has exactly columns.length ids; every id names an existing direction input; no id appears twice.
     One clear error message per problem (English, like the neighbouring messages).
  3. src/services/recorderTemplateService.ts (read / create / update / publish) and
     scripts/importRecorderTemplate.ts (buildTemplateDocument): keep each key ONLY WHEN PRESENT (67A pattern).
     A Force or Crosshead document must come out byte-identical (no new keys, no `undefined`, no `null`).
     First confirm in the code which of these paths really drop an unknown key today; touch only those, and list
     them in the RESULT with the evidence.

## Task 3 — DirectionPanel draws them; the Extensometer fixture turns them on
  1. src/modules/recorder/components/DirectionPanel.tsx, targeted edits only:
     - hideDirectionUucBoxes === true: the Resolution and the Unit boxes (draft input and read-only text, with their
       labels) are not rendered. Anything else in the panel is unchanged.
     - directionInputTable present: direction inputs NOT named in the table render first, in their current order and
       with their current markup, side by side on one line (wrapping on a narrow screen). Below them, a table:
       header row = an empty corner cell + `columns`; one row per `rows` entry = `label` + one cell per id. Each cell
       holds the SAME box that input has today (same id / aria-label, same save-on-blur, same "not a number" mark,
       same read-only frozen value); only the visible per-box label is dropped (the input's label stays as
       aria-label / title). Wrap the table so it scrolls sideways on a phone instead of overflowing.
     - Neither field present: render exactly as today. Reuse the existing box code (an inner helper in this same
       file is fine); do NOT create a new component file.
  2. src/services/__tests__/fixtures/extensometerIso9513Template.ts: add to EXTENSOMETER_TEMPLATE only
       hideDirectionUucBoxes: true,
       directionInputTable: {
         columns: ['Nominal Le (mm, 0 = not used)', 'Reading 1 (mm)', 'Reading 2 (mm)', 'Reading 3 (mm)'],
         rows: [ { label: 'Set 1', inputIds: ['LE1', 'G1A', 'G1B', 'G1C'] },
                 { label: 'Set 2', inputIds: ['LE2', 'G2A', 'G2B', 'G2C'] },
                 { label: 'Set 3', inputIds: ['LE3', 'G3A', 'G3B', 'G3C'] } ],
       },
     No other fixture change (no formula, label, column or input). If any of the 31 tests in
     src/services/__tests__/phase88cExtensometerTemplate.test.ts fails after this, STOP and report — do not edit it.

## Task 4 — Tests (Part B, same new file; plus a service test file if the harness needs it:
## src/services/__tests__/phase88c2TemplateFields.test.ts)
  a. Part A again after the edits: Force / Crosshead panels pass unchanged, and the scratch markup md5 for every
     Force / Crosshead panel (draft and read-only) equals the before set. Extensometer's md5 is expected to change.
  b. Extensometer draft panel: no Resolution / Unit box; LEU and RU above the table; a table with headings as the
     fixture, rows Set 1-3, 12 boxes with the existing ids; typing in a table box and blurring saves to the same
     direction-input key as before (as the existing box test does); a non-number shows the same mark.
  c. Extensometer read-only panel: the same table with frozen values; no Resolution / Unit text.
  d. Test Data (TestDataRecordPreview) with the Extensometer fixture, Range 1 ticked: the table shows and no
     "Job:" placeholder appears in that range.
  e. Validation: the fixture verifies clean; each rule of Task 2.2 gives its error (unknown id, id twice, row of
     wrong length, blank heading, no rows).
  f. Save paths: read / create / update / publish-version / import keep both fields when present and add no key
     when absent (Force document byte-identical); a Builder save of the Extensometer draft keeps the stored fields.
  g. Re-run the Extensometer numbers: phase88cExtensometerTemplate.test.ts 31/31 unchanged.

## Task 5 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always; note it skips __tests__ — also run the scratch-tsconfig check of the
                                     new test files and the fixture, as 88C §6 did)
    npm run build                   (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 6 — Report
Write docs/PHASE_88C2_RESULT.md containing:
  - pre-work output with HEAD and the status count; the baseline (run, or carried from 88C with the empty list);
  - the current line anchors for every "fact from earlier RESULTs" in this prompt's Context, marked confirmed or
    moved / wrong;
  - which save paths dropped the keys (evidence) and what changed in each;
  - Part A count before; md5 list before and after; Part B results; final counts; tsc, scratch tsc, build exit codes;
  - every file touched: lines before -> after, md5 before -> after, line endings kept;
  - git status after: Compare-Object with $env:TEMP\p88c2_status_before.txt, every new line explained;
  - owner steps IN THAI, step by step (where to click, what to type, what to see):
      1. Settings -> Recorder Templates: delete the draft "Extensometer ISO 9513" (draft only, no records).
      2. Import again exactly as 88C RESULT §8 step 4 (credentials line, dry run first, counts, then --apply).
      3. Recorder Templates -> "Extensometer ISO 9513" -> Test Data, the 88C §8 step 5 inputs: see the table, no
         Resolution / Unit boxes, Reported U 0.078 / 0.077, range class 1, the same 3 warnings.
      4. Open a committed Crosshead Displacement record and a draft Crosshead Speed record: Resolution and Unit
         still shown as before. Do NOT publish the Extensometer template (after 88D).
  - anything in this prompt that proved wrong.

## Constraints
  - Touch ONLY: src/types/index.ts, src/services/recorderTemplateValidation.ts,
    src/services/recorderTemplateService.ts, scripts/importRecorderTemplate.ts,
    src/modules/recorder/components/DirectionPanel.tsx,
    src/services/__tests__/fixtures/extensometerIso9513Template.ts, the new test file(s) named above, and
    docs/PHASE_88C2_RESULT.md. Anything else (TestDataRecordPreview.tsx, RecordEntryPage.tsx,
    RecorderTemplateBuilderPage.tsx, calibrationRecordService.ts, RecordingGrid, useLiveRecalculation): stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Handsontable / TREB untouched.
  - No Builder UI for the new fields. No change to formulas, commit, PDF templates, template verification,
    Firestore rules or Firestore data. Do NOT run the import with --apply (the owner does).
  - Do NOT work on the grid row height / moving grid / Test Data freeze (owner ruling R3 — separate phase).
  - Do NOT touch Settings -> Equipment Types (separate phase).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows: Part A passed on unchanged code; Force / Crosshead panel markup md5 identical before and after;
   Part B and 88C's 31 tests pass; whole suite 0 failed, tsc 0, build 0; only the named files touched.
2. Owner check (steps in the RESULT, in Thai): after deleting the old draft and importing again, Extensometer Test
   Data shows each range's gauge-length inputs as a Set 1-3 table with Le used / r override above it, no Resolution
   / Unit boxes, and the 88C test inputs still give Reported U 0.078 / 0.077 and range class 1; a committed Crosshead
   Displacement record and a draft Crosshead Speed record still show Resolution and Unit as before.
