# Phase 46H — Toast follow-ups and the last unused packages

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Small, contained edits plus one `npm uninstall`. STOP if a change would alter what is
saved, or if a package to remove turns out to be used.

## Context for a fresh session
Previous: `docs/completed/PHASE_46G_RESULT.md`. Its Task 3 and "Prompt errors" 5 list
what this phase fixes. Toasts became visible in 46G; the owner approved fixing the
problems that this exposed (2026-10-06).

Verified facts (read 2026-10-06; locate by CONTENT, report actual lines):
1. Company information, success raised twice and a false success on failure:
   - `CompanyInfoSettingsModal.tsx` `handleSave` (~:97-112) saves, awaits `onSave(saved)`,
     then raises success "Company information saved" and closes. Its catch raises
     "Failed to save company information".
   - The parent `SettingsPage.tsx` `handleCompanyInfoSave` (~:152-161) raises the same
     success, closes the modal, and on error raises the failure WITHOUT rethrowing. So
     the modal then also shows success.
2. `DocumentIndexEditorModal.tsx` save failure (~:388-392) sets the inline red box
   (`setSaveError(msg)`) AND raises `showError(msg)` with the same text.
3. `ServiceRequestModal.tsx`, public (standalone) mode:
   - `checkEquipmentBySerialNumber` (~:310-334) raises "Equipment information loaded from
     database" in both modes. That wording is meant for staff.
   - Submit (~:547) raises "Service request created successfully!". In standalone mode
     the page swaps to its own "Request Submitted!" view a second later.
   - Note: "New customer created automatically" (~:499) runs only when `!standalone`,
     so customers never see it. 46G's report was wrong on that point; leave it as is.
4. A stale comment at `JobAssignmentModal.tsx:55-56` says this component's toasts are
   never rendered. Since 46G that is false.
5. Unused after 46G:
   - `hot-formula-parser` (package.json:22) and its ambient declaration
     `src/types/hot-formula-parser.d.ts`;
   - `lz-string` (:28);
   - devDependency `@types/uuid` (:42).
   - No file in src/, scripts/ or functions/src imports them.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_46H_PROMPT_TOAST_FOLLOWUPS.md — this file
  - the files named in facts 1-4

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. GitHub is far behind (about Phase 37). All work from
Phase 38 to 46G exists ONLY as uncommitted changes on that PC. A cloud/web session or
a fresh clone is the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git log --oneline -1` does not start with 3158461
  - docs/completed/PHASE_46G_RESULT.md or src/hooks/__tests__/useToast.test.tsx is
    missing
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
Report each FULL path.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`, `npm run build`. Expected 104 files / 2160 tests, all clean.
Else STOP.

## Task 2 — Company information
Goal: exactly ONE green message on success; on failure ONLY the red one, and the modal
stays open so the user can retry.
  - SettingsPage.handleCompanyInfoSave: no toasts. Update the context, refresh, and let
    any error propagate (no swallowing catch). Keep closing the modal ONLY if the modal
    does not already close itself on success (it does, via onClose), so avoid a double
    close.
  - CompanyInfoSettingsModal.handleSave: unchanged in behaviour. It already raises one
    success after onSave resolves and one error if anything throws.
What is saved does not change.

## Task 3 — Document index save failure
DocumentIndexEditorModal: keep the inline red box; remove the duplicate `showError(msg)`
on save failure. Nothing else.

## Task 4 — Public request form
ServiceRequestModal, standalone mode ONLY (staff mode unchanged):
  - no toast when equipment details are filled from the database (the fields visibly
    fill in);
  - no "Service request created successfully!" toast (the page shows its own
    confirmation).
Errors keep showing as today.

## Task 5 — Comment
JobAssignmentModal.tsx:55-56: change the comment so it no longer claims toasts are never
rendered. Keep the inline error behaviour. Code unchanged.

## Task 6 — Packages
  - Grep once more: src/, scripts/, functions/ (do not touch its package.json) and root
    configs for `hot-formula-parser`, `lz-string`, `uuid` types.
  - If none is used: delete `src/types/hot-formula-parser.d.ts`, then run once in the
    repo root:
      `npm uninstall hot-formula-parser lz-string @types/uuid`
  - Report the package.json diff and the lockfile summary: removed, added, any version
    changes. Nothing else should change.

## Task 7 — Checks
`npm test`, `npx tsc --noEmit`, `npm run build`. All clean. No test modified. Add tests
only if a change has no coverage and a test is cheap (e.g. the standalone form raising
no success toast); report what you added.

## Task 8 — Report
docs/PHASE_46H_RESULT.md:
  - pre-work;
  - diffs;
  - the package results;
  - test counts before/after;
  - anything in this prompt that proved wrong;
  - owner deploy: hosting only, then reload LIMS tabs;
  - owner checks:
    (a) Settings -> Company information -> Save: one green message;
    (b) document index: a failed save shows the red box only (skip if you cannot cause
        a failure safely);
    (c) public request form: look up a serial number and submit; no toast, just the
        "Request Submitted!" page.

## Constraints
  - Touch ONLY: SettingsPage.tsx (handleCompanyInfoSave), DocumentIndexEditorModal.tsx,
    ServiceRequestModal.tsx (standalone toasts), JobAssignmentModal.tsx (comment),
    src/types/hot-formula-parser.d.ts (delete), package.json and package-lock.json (via
    npm uninstall), new tests if any, docs/PHASE_46H_RESULT.md.
  - Do NOT modify existing tests. No rules, functions or data changes.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_46H_RESULT.md` shows tests, tsc and the build clean, and only the listed
   changes.
2. After the hosting deploy: checks a–c pass.
