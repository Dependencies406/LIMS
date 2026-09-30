# Phase 39A — repair the one broken test, and prove the lock actually holds

## Model and effort

**Claude Opus 5 · Effort: High** (the reasoning-effort setting — not ultracode)

Small and well specified, but the failure mode is silent: a UI test that renders,
asserts something trivially true and passes proves nothing, and nobody finds out.
Phase 39 shipped its whole safety property — an ID box you cannot type into —
with no test covering it at all. Writing a test that would not fail if the lock
were removed is the way to make that worse rather than better, which is why this
is High and why Task 3 exists.

**Stop and report rather than working around, if:**

- The rename dialog cannot be driven in jsdom after two honest attempts. Say so
  and leave Task 2 unfinished; do NOT weaken an assertion to get a green run.
- Repairing the broken test appears to need a change to
  `RecorderTemplateBuilderPage.tsx`. It does not. If it seems to, the diagnosis
  is wrong — report it instead.

## Context for a fresh session

Read `docs/PHASE_39_RESULT.md` §"The one existing test that now fails" first.
Governing decision record: `docs/adr/ADR-020-template-id-rename.md`.

Phase 39 made every ID box in the recorder-template builder read-only once it
holds a value, with a Rename button beside it. It left the suite at
**87 files / 1813 tests, 1812 passing** — one deliberate failure, described below.
Verify that count by running it before changing anything; do not trust it.

### Verified facts

Anchored by SYMBOL, with the line where it stood when this was written. If a
line has moved, trust the symbol and report the drift.

**One helper renders all five ID boxes.** `renderIdInput(...)` inside
`RecorderTemplateBuilderPage.tsx` (~`:1039`):

- Unlocked when `!args.value || editingIdKey === args.fieldKey` — so a newly
  added section/column/field is still free text while being typed, and locks on
  blur.
- Locked otherwise: `readOnly`, and it deliberately KEEPS its `placeholder`
  (comment at ~`:1064`) so existing tests can still find it by that handle.
- The locked branch renders a `Rename` button, only when `canEdit`.
- `openRename(args.rename)` is what the button calls.

**Placeholders, which are how these tests address controls:**

| Control | Placeholder | Line |
|---|---|---|
| Section ID | `e.g. CAL` | `:1390` |
| Section label | `e.g. Measurements` | `:1401` |
| Column label | `e.g. Indicated value` | `:1487` |
| Rename dialog, new name | `e.g. RES` | `:2406` |

**The broken test.** `src/pages/__tests__/builderTabInventory.test.tsx`:

- Its purpose is stated in its own header comment (lines 1-18): Phase 26 Task 6,
  every control from the pre-restructure inventory still EXISTS and is still
  WIRED. It exists because Phase 16 silently dropped a control and a typecheck
  cannot catch deleted JSX.
- `describe('test 12 — the controls are still WIRED, not just rendered')` at
  `:225`.
- `it('a Sections-tab edit still updates state')` at `:226` types into the
  EXISTING section's ID box (`getByPlaceholderText('e.g. CAL')`) and asserts the
  value becomes `NEW`. It now receives `READ`.
- That is the pre-Phase-39 contract and the exact behaviour ADR-020 removes. No
  implementation satisfies both. **The test's own name is about a Sections-tab
  edit updating state — not about the ID box specifically.**
- The file already mocks what a render needs: `services/firebase` via
  `createFakeFirestore`, `AuthContext` as an admin, `usePermission` as always
  true (lines 25-36). Reuse that pattern; do not invent a new harness.

**This is the only failing test.** Three sibling failures in the same file were
caused by the locked input having dropped its `placeholder`, and were fixed in
Phase 39 by restoring it. Do not go looking for them again.

## Prompt

```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_39A_PROMPT_RENAME_TEST_REPAIR.md — this file
  - docs/PHASE_39_RESULT.md — section "The one existing test that now fails"
  - docs/adr/ADR-020-template-id-rename.md — what the lock is for
  - src/pages/__tests__/builderTabInventory.test.tsx — the file to repair,
    header comment included; it states the file's purpose
  - src/pages/RecorderTemplateBuilderPage.tsx — renderIdInput and the rename
    dialog ONLY. Do not read or change anything else in this file.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui

The working tree is expected to be dirty: firestore.rules modified, and the
Phase 38/39 documents plus the Phase 39 source files untracked or modified. That
is deliberate — the owner has not committed yet. Report what you find, change
none of it, and do not git add, commit, stash or push at any point.

## Task 1 — establish the baseline
    npx vitest run
Report files/tests/passing/failing. Expected: 87 files, 1813 tests, 1812
passing, the single failure being
builderTabInventory.test.tsx > "a Sections-tab edit still updates state".
If the numbers differ, STOP and report — something changed since Phase 39.

## Task 2 — repair that one test (THE ONLY EXISTING TEST YOU MAY MODIFY)

Retarget its probe from the section ID box to the section LABEL box
(placeholder 'e.g. Measurements'), keeping the test's name and its intent: a
Sections-tab edit still reaches state.

Requirements:
  - Change as few lines as possible. Do not rename the test, do not move it,
    do not touch any other test in the file or in any other file.
  - Add a short comment above it saying WHY the probe moved — that the ID box
    is intentionally read-only under ADR-020 and that the label box proves the
    same wiring. A future reader must not "restore" the old probe.
  - Do NOT delete, skip, or `.todo` the test. Do NOT widen any vitest exclude.

## Task 3 — cover the lock that has no test at all

Phase 39's safety property is untested at the UI level: nothing fails if
renderIdInput's locked branch is deleted and free typing returns.

Create src/pages/__tests__/renameIdControl.test.tsx, reusing the mock setup
already at the top of builderTabInventory.test.tsx (fakeFirestore, admin
AuthContext, permissive usePermission). It must assert:

  1. The existing section's ID box is read-only, and typing into it does NOT
     change its value.
  2. A Rename button is rendered beside it.
  3. Pressing Rename opens the dialog and the new-name field
     (placeholder 'e.g. RES') is present.
  4. Cancelling the dialog leaves the section ID exactly as it was.
  5. A NEWLY ADDED section's ID box is still free text — the author can type
     an ID on a control nothing refers to yet. (The Sections tab's add-section
     control is already exercised by builderTabInventory.test.tsx's
     "adding a section from the Sections tab still works" — follow it.)

Then PROVE assertion 1 is real, the way Phase 37 proved its own test: comment
out the locked branch of renderIdInput so the box becomes free text again, run
ONLY this new file, and paste the failure. Restore the code immediately and
re-run to show it green. Report both outputs. A test that cannot be made to
fail is not evidence.

Do NOT drive the dialog's Confirm in this phase. Applying a rename is covered
by templateIdRename.test.ts; this file is about the control, not the engine.

## Task 4 — Report
Write docs/PHASE_39A_RESULT.md containing:
  - the pre-work output, verbatim
  - Task 1's baseline numbers, verbatim
  - the exact diff of the repaired test, and the comment added
  - Task 3's proof: the failing run with the lock removed, then the green run
    with it restored, both verbatim
  - final npx vitest run and npx tsc --noEmit output — the suite must be FULLY
    green, no failures
  - test counts before and after, per file and total
  - anything in this prompt that turned out to be wrong

## Constraints
  - Touch ONLY: src/pages/__tests__/builderTabInventory.test.tsx (the one test
    named in Task 2), src/pages/__tests__/renameIdControl.test.tsx (new),
    docs/PHASE_39A_RESULT.md (new). Anything else, stop and ask.
  - src/pages/RecorderTemplateBuilderPage.tsx may be edited ONLY as the
    temporary, reverted experiment in Task 3. It must be byte-identical when
    you finish — show that it is.
  - Do NOT add dependencies. Do NOT change vite.config.ts or any vitest config.
  - Do NOT weaken, skip or delete any assertion to obtain a green run. A test
    you cannot make pass honestly is a finding to report, not a line to soften.
  - Do NOT git add, commit, stash or push. The owner commits.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when

1. `npx vitest run` is fully green — no failing test, nothing skipped, and the
   count is 88 files with more tests than the 1813 it started at.
2. `docs/PHASE_39A_RESULT.md` shows the new lock test FAILING with the lock
   removed and PASSING with it restored — so you know the test would catch a
   future change that reopens the ID box.
3. `RecorderTemplateBuilderPage.tsx` is unchanged from where Phase 39 left it.

The owner can check 1 by running one command, and 2 by reading two pasted
outputs in the result file.
