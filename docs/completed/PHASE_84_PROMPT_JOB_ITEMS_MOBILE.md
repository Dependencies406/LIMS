# Phase 84 — Job > Items tab readable on a phone (two headings stop being squeezed)

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Two className strings in one large file with existing callers and tests, fully specified below, plus one new test.
The shape of the fix is settled; the risk is touching more than the two strings, or a CSS-order assumption that
is wrong (Task 1 proves it before anything is edited). The failure is visible, not silent: the owner checks it on
his phone. Stop, do not work around, if: Task 1 shows `basis-*` rules are NOT emitted after `flex-1` in the built
CSS; either target line does not hold the text quoted below; or an existing test fails after the edit and passes
before it.

## Context for a fresh session
Series status: `docs/PHASE_84_STATUS.md` (owner rulings M7, M9, M12-M14). Previous phase RESULT:
`docs/completed/PHASE_83A_RESULT.md` (baseline after 83A: 298 test files / 5301 tests, 0 failed — planner VERIFY in
`docs/PHASE_84_STATUS.md`, section "Phase 83A — planner VERIFY").

Owner's report (2026-11-16, two screenshots, Android phone, Chrome, portrait, live site scs-lims.web.app):
on the Job page, Items tab, (1) the section heading "Item Details *" is drawn one letter per line, in both the
Cards and the Table view; (2) in Cards view, the item title "Item 1" is squeezed and the green Excel button sits on
top of it ("Iter 1" visible).

Verified facts (planner read, 2026-11-16, owner's PC, branch `feature/trace-ui` at 4cf4cb4;
`src/components/JobModal.tsx` has no uncommitted change — `git diff --stat` on it was empty):
- The Job page (`src/pages/JobDetailPage.tsx:113-123`) renders `<JobModal layout="page" …>`. `JobModal` is also
  rendered by `src/pages/JobsPage.tsx` (grep `<JobModal`). Both get this change.
- The Items tab renders only when `activeJobTab === 'items'` (`JobModal.tsx:3050`); default tab is `'job'` (:290).
  Tabs are buttons with `role="tab"` and the label text, e.g. "Items" (:71-104, :2556-2577).
- Fault 1 — section header row, `JobModal.tsx:3052`:
  `<div className="flex flex-row items-start justify-between gap-3 mb-4 w-full min-w-0">`
  Left: `<h3 … flex items-center min-w-0 pr-2>` (:3053) with `<span className="min-w-0 break-words">Item Details …`
  (:3061). Right: `<div className="flex items-center gap-2 shrink-0">` (:3063) holding Cards / Table and the
  "Add Item Row" button (:3091). The row never wraps and the right group never shrinks, so the heading gets the
  leftover width and `break-words` lets it break after every letter.
- Fault 2 — item card header, `JobModal.tsx:3114` is already `flex flex-wrap items-center gap-2 …`. Its title
  button (:3118) is `flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left …`. `flex-1` = flex-basis 0%, so
  the title never forces a wrap; the six action buttons after it are all `shrink-0`, so the title is squeezed to
  almost nothing and "Item {index + 1}" (:3134-3137) overflows under the next button.
- Tailwind is 3.4.17 (`node_modules/tailwindcss/package.json`). Its plugin order lists `flex`, `flexShrink`,
  `flexGrow`, `flexBasis` in that order (`node_modules/tailwindcss/lib/corePluginList.js:42-45`), so a `basis-*`
  class should override the basis set by `flex-1`. Planner reading of the source only — Task 1 must prove it in the
  built CSS.
- Other section headings in JobModal (:2583, :2744, :2941, :3817, :4201) have no buttons beside them; not affected.
- No existing test asserts the classes of :3052 or :3118 (planner grep of `src/components/__tests__/JobModal*` and
  `phase70*` for `Item Details`, `toggleItemPanel`, `flex-wrap`, `toHaveClass`: no hits).
- Existing JobModal tests mock everything a render needs; `src/components/__tests__/JobModal.phase50h3.test.tsx:1-152`
  is the newest such file (mocks copied from phase48c; `savedJob` fixture at :120-133 with one item `eq-1`; render at :137).

The fix (owner ruling M12, option "ก"): below the `sm` breakpoint (640 px) the heading / item title takes its own
first line and the buttons move to the line below. At 640 px and wider the layout is exactly as today.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_84_PROMPT_JOB_ITEMS_MOBILE.md — this file
  - src/components/JobModal.tsx:3050-3063 and :3114-3137 — the only two places you edit
  - src/components/__tests__/JobModal.phase50h3.test.tsx:1-152 — mocks and fixture to copy for the new test
Do not read or survey anything else. This prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at 4cf4cb4; two worktrees (the main folder, and .claude/worktrees/phase-75-email-code-login-5aad3b,
which must not be touched or pruned). If a dev server runs, report the folder it serves from.
Then record the baseline:
    git status --short | Measure-Object -Line
    git diff --stat -- src/components/JobModal.tsx        (expected: empty)
    npx vitest run --testTimeout=30000                     (expected 298 files / 5301 tests, 0 failed)
    npx tsc --noEmit                                       (expected exit 0)
Known flaky under full-suite load: phase80dPlatformValidationField "Task 2d", and a Vitest
`Timeout calling "onTaskUpdate"` exit 1 with 0 failed tests. If either appears, run that file alone, report both
results, and continue. Any other difference: report and continue.

## Task 1 — GATE: prove the CSS order (nothing else starts until this passes)
1a. Quote lines 3052 and 3118 of src/components/JobModal.tsx exactly. They must contain, respectively,
    `flex flex-row items-start justify-between gap-3 mb-4 w-full min-w-0` and
    `flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left`. If not, STOP.
1b. Make the two edits of Task 2 in the working tree, run `npm run build`, then in the built CSS under dist/assets/
    find the byte offsets of the rules `.flex-1{`, `.basis-full{`, `.flex-wrap{` and the escaped `.sm\:basis-0{`
    (inside an @media (min-width:640px) block). Report the four offsets and the @media line.
    Pass = all four exist, `.basis-full` comes after `.flex-1`, and `.sm\:basis-0` comes after `.basis-full`.
    If it fails, revert the two edits (git diff of JobModal.tsx must be empty again) and STOP.

## Task 2 — the two edits (className strings only, nothing else in the file)
2a. Line 3052: replace `flex-row` with `flex-wrap`. Result:
    `<div className="flex flex-wrap items-start justify-between gap-3 mb-4 w-full min-w-0">`
2b. Line 3118: insert `basis-full sm:basis-0` right after `flex-1`. Result starts:
    `className="flex min-w-0 flex-1 basis-full sm:basis-0 items-center gap-2 rounded-lg text-left …`
    (the rest of the string unchanged).
After the edits, `git diff -- src/components/JobModal.tsx` must show exactly 2 changed lines. Paste it in the RESULT.
Why this is enough (planner reasoning, Task 1 and the owner's phone confirm it): with flex-wrap, the heading's
natural width plus the right group no longer fit on a phone, so the right group moves to the next line; a wrap
only happens when they do not fit, so a PC is unchanged. At >= 640 px `sm:basis-0` gives back flex-basis 0 = today.

## Task 3 — new test src/components/__tests__/phase84JobItemsMobile.test.tsx
Copy the mocks and the `savedJob` fixture from JobModal.phase50h3.test.tsx:1-133 unchanged (note in the file header
that they are copied). Render `<JobModal job={savedJob} customers={[]} onClose={() => {}} onSuccess={() => {}} />`,
click the tab "Items" (role tab), then:
  a. the element that holds the h3 containing "Item Details" as a direct child has class `flex-wrap` and not
     `flex-row`;
  b. the button with aria-expanded that contains the text "Item 1" has classes `flex-1`, `basis-full` and
     `sm:basis-0`;
  c. switch to Table (button "Table"); the same header element as in (a) still has `flex-wrap`.
jsdom does no layout; these tests only guard the classes. Say so in the file header.
Mutation check: undo edit 2a -> (a) and (c) fail; restore. Undo edit 2b -> (b) fails; restore. Report each run.

## Task 4 — run everything
    npx vitest run --testTimeout=30000      (expected 299 files / 5301 + new tests, 0 failed)
    npx tsc --noEmit                         (exit 0)
    npm run build                            (exit 0)
    git status --short                       (vs the baseline: only JobModal.tsx changed further, plus the
                                              2 new files; list them)

## Task 5 — Report
Write docs/PHASE_84_RESULT.md containing:
  1. Pre-work output (branch, worktrees, status line count, node processes with full paths, dev server folder).
  2. Baseline counts (files / tests / failed, tsc exit) and any flaky rerun.
  3. Task 1: the two quoted lines, the four CSS offsets and the @media line, pass/fail.
  4. The full `git diff -- src/components/JobModal.tsx`.
  5. The new test file's test names; mutation results.
  6. Final counts, tsc exit, build exit, git status --short comparison.
  7. Anything in this prompt found wrong (file:line, what it says, what is true).
  8. The owner's hand check steps from "Done when", copied, unticked.

## Constraints
  - Touch ONLY: src/components/JobModal.tsx (lines 3052 and 3118, className text only),
    src/components/__tests__/phase84JobItemsMobile.test.tsx (new), docs/PHASE_84_RESULT.md (new).
    Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do not change tailwind.config or any CSS file.
  - Do not change any button, handler, text, order of elements, or the Table view's columns.
  - Do not commit, push or deploy (80E code is uncommitted; a deploy would ship it — ruling M8).
  - Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_84_RESULT.md` shows: the pre-work; Task 1 passed; a 2-line diff in `JobModal.tsx`; the new test
   file; 0 failed, tsc 0, build 0; no other file changed.
2. Owner hand check on the Android phone (ruling M14), app served by the PC dev server over Wi-Fi (ruling M9):
   start it with `npm.cmd run dev -- --host`, open the address it prints for "Network" on the phone, sign in,
   open the same Job as in the screenshots, tab Items. Only look; do not press the save (✓) button.
   - [ ] Cards view: "Item Details *" is one horizontal line; Cards / Table and + are on the line below it.
   - [ ] Cards view: each item shows "Item 1" (2, …) fully, nothing on top of it; the Excel, record sheet, search,
         Register, duplicate (and remove, when there are 2+ items) buttons are below it and each can be tapped.
   - [ ] Table view: "Item Details *" is one horizontal line; the table still scrolls sideways.
   - [ ] On the PC at full width the Items tab looks as before (heading and buttons on one line; "Item 1" and its
         buttons on one line).
