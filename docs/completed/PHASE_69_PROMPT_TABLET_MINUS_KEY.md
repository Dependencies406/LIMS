# Phase 69 — Record grid: minus sign on phone/tablet keyboards

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
One value changes in one file (in two places), and the expected value changes in one existing test file (owner-approved).
The work is fully specified; High because the file has two callers and existing tests. The real proof is the owner's test
on physical iOS and Android devices, because jsdom cannot show a keyboard.
STOP if RecordingGrid.tsx no longer sets inputMode the way "Context" says, or if any test other than the named 58A
assertions fails.

## Context for a fresh session
Governing: `docs/completed/PHASE_58A_PROMPT_TABLET_KEYBOARD.md` (D2: readings can be negative, so the keyboard must allow a
minus sign; D4: 'decimal' on number cells — "a follow-up correction would switch to 'text' if needed") and
`docs/completed/PHASE_58A_RESULT.md` §1 (owner ruling 2026-10-22: number → 'decimal'; text/selection → 'text'; formula,
standard, header rows, Summary tab, multi-cell range, no selection → 'none'), §4 and §5.

Facts from the 58A RESULT (post-edit lines, 2026-10-22). Later phases may have moved the lines — Task 1 finds each by content:
- `src/modules/recorder/components/RecordingGrid.tsx` :517-572 — comment block, type `EditorInputMode`,
  `setEditorInputMode(container, mode)`, `editorInputModeForSelection(sheet, layout, summarySheetId)`; the role comes from
  `columnRoleFor`, and `column.type` picks 'decimal' (number) or 'text' (text/selection) inside the input role.
- :878-880 — after the Summary-tab setup: `if (!isReadOnly) setEditorInputMode(container, 'decimal');` (mount time).
- :899-904 — `selection` branch: after the unchanged `onCellSelect` call, sets inputMode for the selected cell when `!isReadOnly`.
- `src/modules/recorder/components/__tests__/phase58aTabletKeyboard.test.tsx` — 8 tests; **a** (draft mount → decimal) and
  **c** (number → decimal; formula / header / multi-cell → none) expect 'decimal'.
- `RecordingGrid` is used by `DirectionPanel.tsx` (Record page) and `TestDataRecordPreview.tsx` (Builder Test Data). Both get
  this change; that is intended.

**Problem (owner, 2026-11-04).** On iOS and Android, tapping a yellow number cell in Record opens a number pad with no minus
key, so a negative reading cannot be typed. The 'decimal' pad has no '-' on iPhone and on some Android keyboards
(unverified per device — the owner's report is the evidence).

**Owner rulings (2026-11-04):**
- R1 Number input cells open the full keyboard ('text'), the same as text/selection cells. The technician taps "123" to reach
  digits, '.' and '-'. No ± button, no other UI change.
- R2 The 58A test's expectations may change from 'decimal' to 'text' — only those.
- Unchanged: every 'none' case above; read-only grids keep TREB's own 'none'.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_69_PROMPT_TABLET_MINUS_KEY.md — this file
  - src/modules/recorder/components/RecordingGrid.tsx — ONLY the 58A inputMode block and its two call sites;
    find them by searching for "inputMode" and "setEditorInputMode"
  - src/modules/recorder/components/__tests__/phase58aTabletKeyboard.test.tsx
Do not read or survey other files.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui (last reported in 67H; report what you find).
Save `git status --short` to your scratchpad (outside the repo) as status_before.txt.

## Task 1 — Gate (nothing else starts until this table is filled)
Table: prompt fact | real line(s) | match — for every fact under "Context for a fresh session".
Also list every line in RecordingGrid.tsx that contains 'decimal'.
STOP and report if: the mount-time call does not use 'decimal'; editorInputModeForSelection does not return
'decimal' for a number input cell; or the 'none' cases differ from 58A §1.
Then run the baseline suite: npx.cmd vitest run --testTimeout=30000 (save output in scratchpad).
Known: exit 1 can come from a worker RPC timeout only; name any failing test.

## Task 2 — Test first
In phase58aTabletKeyboard.test.tsx change ONLY: the expected value 'decimal' → 'text' where a test expects it for a
draft mount or a number input cell, and the word "decimal" in those tests' titles. Nothing else in the file.
Run the file alone; record that those tests now FAIL (expected 'text', received 'decimal').

## Task 3 — The change
In RecordingGrid.tsx:
  - editorInputModeForSelection: a number input cell → 'text';
  - the mount-time call → 'text';
  - in the 58A comment block, replace the sentence(s) that say number cells get 'decimal' with one line:
    "Phase 69 R1: number cells use 'text' — the 'decimal' pad has no minus key on iPhone / some Android keyboards."
Leave the EditorInputMode type as it is. No other change: no TREB options, styles, write paths, read-only
behaviour or 'none' cases.
Run the test file alone: all 8 pass.

## Task 4 — Suite, tsc, build (one after another, never at the same time)
    npx.cmd vitest run --testTimeout=30000
    npx.cmd tsc --noEmit
    npm.cmd run build

## Task 5 — Report
Write docs/PHASE_69_RESULT.md containing: pre-work output; the Task 1 table; the 'decimal' lines before and after;
the test-file output failing first, then passing; suite files/tests before and after, failing tests (must be none)
and exit codes; tsc and build exit codes; the exact changed lines of both files (post-edit line numbers);
git status --short compared with status_before.txt; prompt facts found wrong; what is not verified (device keyboards).
In docs/PHASE_69_STATUS.md set the 69 row State to "built, RESULT written, not verified". Do not rename or move it.

## Constraints
  - Touch ONLY: RecordingGrid.tsx, phase58aTabletKeyboard.test.tsx (Task 2 changes only),
    docs/PHASE_69_RESULT.md, docs/PHASE_69_STATUS.md (69 row only). Anything else, stop and ask.
  - Do NOT modify any other existing test. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT touch node_modules / TREB. Handsontable stays on v12.
  - Do NOT delete any file.
  - Work only in C:\Users\seela\Desktop\LIMS-New on this PC. Never move work to GitHub or a cloud copy.
    Do not commit, do not ask the owner to commit, do not require a clean tree.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows pre-work, the gate table, the test failing first then passing, the suite with no failing test,
   tsc and build exit 0, and git status showing only the allowed files.
2. On **an iOS device and an Android device**, in a draft record:
   a. Tap a yellow number cell (Android may need a double-tap). The full keyboard appears; after tapping "123" the
      minus key is there.
   b. Type `-0.5`, confirm (Enter or tap another cell), Save Draft, reopen: the value is still `-0.5`
      (the minus is not lost or turned into another dash).
   c. Tap a grey formula cell or the blue standard cell: no keyboard appears.
   d. Open a committed record and tap a cell: no keyboard, nothing can be typed.
   e. On the PC, typing into the grid works as before.
   f. Builder → Test Data grid shows the same keyboard as Record (expected).
