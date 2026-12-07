# Phase 88C3 — Temporary grid size monitor (`?gridlog=1`), diagnosis only

## Model and effort
**Claude Opus 5 · Effort: High**
An edit to `RecordingGrid.tsx`, which every Record page, every Test Data page and every direction (range) panel of
every template uses, and which has existing tests (Phase 82 trim, Phase 83A key monitor). The work is small; the risk
is silent: a monitor that writes to the sheet, triggers a TREB layout, or changes a box size would itself change what
it is measuring. STOP rather than work around it if logging a value needs anything other than reading (e.g. a call
that makes TREB lay out, a SetRange, a style write on the container).

## Context for a fresh session
- Series status: `docs/PHASE_88C2_STATUS.md` (88C2 closed 2026-11-30). Previous RESULT:
  `docs/completed/PHASE_88C2_RESULT.md` — branch `feature/trace-ui` at **f78d7d6**; final **329 files / 6010 tests**,
  0 failed, tsc exit 0, build exit 0; its baseline change-list command worked as written.
- Pattern to copy: Phase 83A's key monitor — `src/modules/recorder/components/GridKeyMonitor.tsx` (header :1-21:
  only listens, `pointer-events: none`, no writes), wired in `RecordingGrid.tsx:84` (import), `:874-877` (flag read
  once at mount from `keylog=1`), `:1623-1626` (rendered after the container). Its test:
  `src/modules/recorder/components/__tests__/phase83aKeyMonitor.test.tsx` (TREB mock :69-, cases a / a2 / b :143-).
- Box sizing (Phase 82, `RecordingGrid.tsx`): `GRID_MAX_HEIGHT_PX = 500` :371; `fitBoxToExtent` :436-452;
  `fitBoxToSheet` :455-459; `trimActiveSheet` :465-; `refitActiveSheet(trim)` :958-975; mount fits :1089-1090
  (Summary) and :1100-1101 (Sheet 1); Subscribe :1123 — `view-change` :1126-1128 and `selection` with reason
  `sheet-change` :1131 call `refitActiveSheet(true)`; `updateComputedValues` :1277 (no resize by design, :570-575);
  `addRow` :1326, refit :1405; `deleteSelectedRow` :1407, box shrunk before `DeleteRows` :1474-1480, refit :1489.
- Owner rulings 2026-11-30 (88C3 planner chat): the symptoms are (1) the grid moves while recalculating and (2) the
  page froze twice after + Add Row / − Delete Selected Row. Both were seen ONLY by the planner through browser
  automation (88C); the owner has never seen either himself. All templates are in question, not only Extensometer.
  88C3 = a temporary monitor only, so the owner can try to reproduce by hand. The fix, plus starting Test Data with the
  template's Default rows and lowering the frame to at most 10 rows on every page and device, are 88C4 — NOT here.
- Verified facts that may explain symptom (2) — unverified as the cause, do not act on them:
  `deleteSelectedRow` opens native browser dialogs: `window.alert` at `RecordingGrid.tsx:1422, 1428, 1434, 1439, 1443`
  and `window.confirm` at `:1463`. Test Data starts with ONE row (`TestDataRecordPreview.tsx:101-109`), so Delete there
  shows "Cannot delete the last remaining row." A native dialog blocks browser automation. Possibly relevant to (1):
  the Test Data grid's React key includes `standardOptions.length` and `conversionRules.length`
  (`TestDataRecordPreview.tsx:786`), so the grid remounts when those load (unverified that this is visible).
- The problem this phase exists to fix: nobody can yet say what happens to the grid's box, the page scroll and the
  main thread when the symptoms appear. The monitor makes that visible on the owner's own PC.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88C3_PROMPT_GRID_SIZE_MONITOR.md — this file
  - src/modules/recorder/components/GridKeyMonitor.tsx — the pattern to copy (whole file)
  - src/modules/recorder/components/RecordingGrid.tsx — only :82-90, :365-480, :870-880, :955-1170, :1270-1290,
    :1320-1500, :1610-1634
  - src/modules/recorder/components/__tests__/phase83aKeyMonitor.test.tsx — the test pattern (TREB mock, URL setup)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short > $env:TEMP\p88c3_status_before.txt ; (Get-Content $env:TEMP\p88c3_status_before.txt).Count
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at f78d7d6. Expected git status: 167 lines (88C2's) + this prompt file = 168; explain any other
difference before going on. Work ONLY in C:\Users\seela\Desktop\LIMS-New — never GitHub or a cloud copy.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_88C2_RESULT.md — final 329 files / 6010 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_88C2_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals f78d7d6 AND that list is empty: do NOT run the suite now; the baseline is 329 / 6010 — say so in the
RESULT and show the empty list. Otherwise report the list, then run npx vitest run --reporter=dot and
npx tsc --noEmit once and record those counts as the baseline.

## Task 1 — Gate: the monitor off changes nothing (nothing else starts until this passes)
In a NEW test file src/modules/recorder/components/__tests__/phase88c3GridSizeMonitor.test.tsx (TREB mock copied
from phase83aKeyMonitor.test.tsx), write and run on the UNCHANGED code:
  a. mount with no gridlog in the URL, call addRow() twice and deleteSelectedRow() once (stub window.confirm /
     window.alert); record every call the mock sheet received (method name + arguments, in order) and the
     container's inline style (height, width, max-width) after each step.
  b. the same with ?gridlog=0.
Save those recordings as the expected values in the test. Then, after Task 2, the same steps WITH ?gridlog=1 must
produce the identical sheet-call list and identical inline styles (Task 3 case c). If the mock cannot record the
sheet calls, STOP and report.

## Task 2 — The monitor
New file src/modules/recorder/components/GridSizeMonitor.tsx, header like GridKeyMonitor.tsx:1-21 (TEMPORARY,
diagnosis only, "Phase 88C4 removes this file"). RecordingGrid renders it ONLY when the URL has gridlog=1, read once at
mount like :874-877 (a second useState next to the keylog one; keylog stays as it is).
  - Box: fixed, small, pointer-events: none, data-testid="grid-size-monitor", last 30 lines, a "copy" is NOT needed.
    One box per page: if several grids are on the page (direction panels), each grid's lines go into ONE shared list,
    tagged "grid #<n>" (n = mount order on the page, 1-based). Only the first mounted grid renders the box.
  - Every line also goes to console.info with the prefix "[gridlog]", so lines written before a freeze can still be
    read in DevTools.
  - Each line: time (ms since page load, 1 decimal), grid #n, event label, then read-only values: container
    offsetWidth x offsetHeight and its inline style height; .treb-grid clientWidth x clientHeight; the active sheet's
    rows x columns from SerializeDocument({ shrink: false }) (the same read serializedSheets() does — confirm it does
    not lay out; if it does, log "-" instead and say so in the RESULT); window.scrollY; container
    getBoundingClientRect().top.
  - Event labels, logged by one-line calls added in RecordingGrid at these points only: "mount" (after the mount fits,
    :1101), "unmount" (in the effect cleanup, :1166), "refit trim=<bool> reason=<view-change|sheet-change|addRow|
    deleteSelectedRow>" (inside refitActiveSheet, after fitBoxToSheet), "addRow start" / "addRow end" (:1326 / after
    :1405), "deleteRow start" / "deleteRow before-dialog" (just before the window.alert / window.confirm calls) /
    "deleteRow end" (after :1489), "recalc start" / "recalc end" (updateComputedValues :1277 entry / exit, including
    the early returns).
  - Observers (monitor side only): a ResizeObserver on the container and on .treb-grid — log "resize <which>
    <w>x<h>"; a heartbeat every 250 ms — when the gap since the last beat exceeds 1000 ms, log "blocked <gap> ms
    (last event: <label>)". If more than 50 lines arrive within 1 s, log once "burst: <n> lines in 1 s".
  - The logging function must be a no-op when the flag is off (no observers, no timers, no console output).
  - The monitor only reads. It never calls a sheet method other than SerializeDocument, never writes the container's
    style, never calls preventDefault, never writes to the record, Firestore or localStorage.

## Task 3 — Tests (same new file)
  c. ?gridlog=1 with Task 1's steps: identical sheet-call list and inline styles to Task 1's recording.
  d. ?gridlog=1: the box is rendered; lines "mount", "addRow start", "addRow end", "refit trim=false reason=addRow",
     "deleteRow start", "deleteRow before-dialog" appear in order; console.info received "[gridlog]" lines.
  e. no gridlog / gridlog=0: no box, no "[gridlog]" console output, no extra ResizeObserver and no interval set
     by the monitor (RecordingGrid already creates its own ResizeObserver — count against that, do not change it).
  f. heartbeat: with fake timers, a 1500 ms gap gives one "blocked" line.
  g. two grids mounted: one box, lines tagged grid #1 and grid #2.
phase83aKeyMonitor.test.tsx and phase82GridTrim.test.tsx must pass unchanged.

## Task 4 — Final checks
    npx vitest run --reporter=dot      (whole suite)
    npx tsc --noEmit
    npm run build                      (required — an existing source file is edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 5 — Report
Write docs/PHASE_88C3_RESULT.md containing: pre-work output with HEAD and the status count (before and after, every
new line explained); the baseline (run, or carried with the empty change list); Task 1's recording summary and gate
result; each line added to RecordingGrid.tsx with its line number; whether SerializeDocument lays out (with the TREB
source file:line you read); the new test counts; final counts; build result; files touched with line counts and md5;
and a short "How to read the monitor" section in plain English for the owner (what each label means).

## Constraints
  - Touch ONLY: src/modules/recorder/components/GridSizeMonitor.tsx (new),
    src/modules/recorder/components/RecordingGrid.tsx (the flag, the render, the one-line log calls — nothing else),
    src/modules/recorder/components/__tests__/phase88c3GridSizeMonitor.test.tsx (new), docs/PHASE_88C3_RESULT.md.
    Anything else, stop and ask.
  - Do NOT change how the box is sized, trimmed or refitted; do NOT change the starting rows; do NOT remove or change
    the native dialogs, GridKeyMonitor or the keylog flag; do NOT change TestDataRecordPreview, DirectionPanel or
    RecordEntryPage.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT upgrade anything.
  - Do NOT commit, push, deploy, or work on GitHub / a cloud copy. Do not require a clean tree.
  - If a stated fact in this prompt turns out to be wrong (a line number, a call site, the 1-row start), STOP and
    report it. Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_88C3_RESULT.md` shows: pre-work OK, Task 1 gate passed, the whole suite 0 failed, tsc 0, build 0, no
   existing test changed, only the four named files touched.
2. Owner check on the dev server (planner gives the step-by-step):
   a. Test Data of the Extensometer draft and of a Force template WITHOUT `?gridlog=1` — looks and works as before.
   b. The same pages WITH `?gridlog=1` — the small box appears; typing a value, + Add Row and − Delete Selected Row
      each add lines.
   c. The owner then tries to make the grid move or freeze by hand (also on a Record draft) and sends a screenshot of
      the box, plus the DevTools Console "[gridlog]" lines if the page froze. If nothing moves or freezes, that is a
      valid result too. Either way 88C3 closes and 88C4 is planned from what was seen.
