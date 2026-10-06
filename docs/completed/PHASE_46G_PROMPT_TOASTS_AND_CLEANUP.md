# Phase 46G — Make toast messages visible; remove remaining dead files and packages

## Model and effort
**Claude Opus 5.5 · Effort: High**
Part A changes how every pop-up message in the app is shown. Part B deletes code and
packages. STOP if anything still reachable from the app, or used by scripts/ or tests of
kept code, would be deleted.

## Context for a fresh session
Previous:
- `docs/completed/PHASE_46E_RESULT.md` §7 item 2 (toasts are invisible);
- `docs/completed/PHASE_46F_RESULT.md` §"Listed but kept" (the 59 unreachable files and the
  6 unused packages).

The owner asked to fix all three (2026-10-06):
1. **Toasts** (the pop-up "saved" / "failed" messages) never show in most of the app.
2. **Delete** the remaining unreachable source files.
3. **Remove** the unused packages.

Verified facts (read 2026-10-06; locate by CONTENT, report actual lines):
1. `src/hooks/useToast.tsx`:
   - Each call keeps its OWN `useState<Toast[]>`.
   - The only renderers are `App.tsx:179` (`<ToastContainer toasts={toasts} .../>` from
     App's own `useToast()` at :81, after `</Routes>` inside AppContent) and
     `PublicServiceRequestPage.tsx:130` (its own useToast at :32).
   - So a toast raised by any other component (41 files call `useToast()`) is stored in
     that component's state and never drawn.
2. `src/components/Toast.tsx:45-56`: ToastContainer is `fixed top-4 right-4 z-50`.
   Modals in the app also use z-50 or higher, so a toast raised inside a modal can sit
   behind it.
3. Tests mock `hooks/useToast` with the same API (`success`, `error`, `info`, `warning`,
   `toasts`, `removeToast`, `showToast`). The API must not change.
4. 46F found 59 unreachable files in src/ (see that result). Exclusions:
   - `.md` files and ambient `.d.ts` files are not dead code;
   - `utils/equipmentIdBackfill.ts` and `utils/equipmentTypeNameReport.ts` are used by
     scripts/;
   - four files are used through type-only imports: `pdf-template-builder/components/
     sections/types.ts`, `modules/spreadsheet-templates/types.ts`,
     `services/pdf-renderers/rendererHelpers.ts` and `types/documentIndex.ts`.
5. One existing test covers an unreachable file:
   `src/utils/__tests__/validationHelpers.test.ts` -> `utils/validationHelpers.ts`.
6. `components/NotificationCenter.tsx` is unreachable. It carries uncommitted 46E edits;
   the bell (`NotificationBell.tsx`) is the live UI and uses `opensJob()` from
   notificationService.
7. Unused packages in root `package.json`: `@handsontable/react`, `handsontable`,
   `dompurify`, `uuid`, `zustand`, `@types/jszip`. `jszip` itself is used and stays.

## Prompt
```
Read first:
  - CLAUDE.md (RULE 2 especially)
  - docs/PHASE_46G_PROMPT_TOASTS_AND_CLEANUP.md — this file
  - docs/completed/PHASE_46F_RESULT.md — "Listed but kept"
  - src/hooks/useToast.tsx, src/components/Toast.tsx, src/App.tsx,
    src/pages/PublicServiceRequestPage.tsx

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. GitHub is far behind (about Phase 37). All work from
Phase 38 to 46F exists ONLY as uncommitted changes on that PC. A cloud/web session or
a fresh clone is the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git log --oneline -1` does not start with 3158461
  - docs/completed/PHASE_46F_RESULT.md is missing, or
    src/components/EquipmentSpreadsheetModal.tsx still exists
NEVER suggest, ask for or run: commit, push, pull, clone, stash, checkout/switch of a
branch, `git rm`, or moving the work to a cloud/remote session. The owner commits
himself. Uncommitted changes are expected and correct. Work on them as they are.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. If a Vite dev server is running, say so before Task 6.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`, `npm run build`. Expected 104 files / 2161 tests, all clean.
Else STOP.

## PART A — Toasts

## Task 2 — One shared toast list
useToast.tsx:
  - Keep a single module-level list with subscribe/notify, and read it with React's
    useSyncExternalStore.
  - useToast() keeps EXACTLY its current return shape (fact 3), but every call reads and
    writes the shared list.
  - Auto-dismiss, removeToast and ids behave as today.
  - No new dependency, no Context provider. This keeps every caller and every test mock
    unchanged.
Toast.tsx: raise ToastContainer above every modal and overlay. Find the highest z-index
in use (classes and inline styles) and go above it.
App.tsx: unchanged. Its one container now shows every toast.
PublicServiceRequestPage.tsx:
  - remove its own `<ToastContainer>` (it would now show each toast twice);
  - remove its now-unused toasts/removeToast destructuring.
  - Confirm that the `/request-service` route renders inside AppContent, so App's
    container covers it. If it does not, keep the page's container and remove App's
    from that route instead. Report which.
NEW src/hooks/__tests__/useToast.test.tsx:
  - two components using useToast: a toast raised in one appears in the other's list;
  - auto-dismiss after its duration (fake timers);
  - removeToast removes it for both;
  - a toast raised just before the raising component unmounts still shows.

## Task 3 — Report the new noise (do not change it)
Toasts that were invisible are now visible. List every place where a toast is raised
next to an inline message that says the same thing, so the user would now see it twice
(e.g. a page toast plus a modal's own success line). REPORT ONLY; change nothing.

## PART B — Cleanup

## Task 4 — Deletion list (gate; delete nothing yet)
Rebuild the import graph exactly as in Phase 46F (throwaway script outside the repo;
static, re-export, dynamic import(), import.meta.glob; type-only imports do not make a
file reachable but are listed).
  DELETE LIST = every `.ts`/`.tsx` file in src/ that is unreachable from src/main.tsx,
  EXCEPT:
    - `.d.ts` files;
    - files imported (any way, including type-only) by a reachable file;
    - files imported by scripts/ or by any config at the repo root;
    - files imported by a test whose other imports are kept.
  A test file goes on the list only if every non-test src module it imports is on the
  list (expected: validationHelpers.test.ts).
  STOP if:
    - the list differs from 46F's 59 minus the exclusions (fact 4) by more than the
      test file;
    - any listed file is reachable;
    - a kept test would import a listed file.
  Before deleting, list each listed file that has uncommitted changes (expected:
  NotificationCenter.tsx). Save a patch of those changes to the session scratchpad.

## Task 5 — Delete
Delete exactly the DELETE LIST (plain deletion, not git rm). Remove directories left
empty. Change no other file, except removing a re-export line in a kept barrel file
that points at a deleted file.

## Task 6 — Packages
  - For each package in fact 7, grep src/, scripts/, functions/ (it has its own
    package.json; do not touch it) and every root config file. Any package found in use
    there -> keep it and report.
  - Then run `npm uninstall <the rest>` ONCE, in the repo root.
  - Report the package.json diff and the package-lock.json diff summary (lines
    added/removed). Report any other package version that changed in the lockfile.
    Nothing else should change.

## Task 7 — Checks
`npm test`, `npx tsc --noEmit`, `npm run build`. All clean.
Test count: the new useToast tests added; validationHelpers.test.ts gone (name its
count). Grep src/ for each deleted base name: nothing imports them.

## Task 8 — Report
docs/PHASE_46G_RESULT.md:
  - pre-work;
  - Part A diff, and the Task 3 list;
  - the Task 4 list with line counts and the uncommitted-changes note;
  - the Task 6 results;
  - test counts before/after, and the build;
  - anything in this prompt that proved wrong;
  - owner deploy: hosting only (no rules, no functions), then reload open LIMS tabs;
  - owner checks:
    (a) save a job: a green "saved" message appears top-right;
    (b) cause an error you can reproduce safely (e.g. convert a request as a user
        without permission): a red message appears;
    (c) a message raised inside an open modal shows ON TOP of the modal;
    (d) the public request form still shows its messages once, not twice.

## Constraints
  - Part A touches ONLY useToast.tsx, Toast.tsx, PublicServiceRequestPage.tsx (and App.tsx
    only if Task 2's route check requires it), plus the new test.
  - Part B deletes ONLY the DELETE LIST and changes ONLY package.json and
    package-lock.json through npm uninstall.
  - Do NOT modify kept tests. No rules, functions or data changes.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_46G_RESULT.md` shows tests, tsc and the build clean, and only the listed
   changes.
2. After the hosting deploy: checks a–d pass.
