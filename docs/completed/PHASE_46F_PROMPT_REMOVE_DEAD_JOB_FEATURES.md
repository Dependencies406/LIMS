# Phase 46F — Remove the retired job features and the old spreadsheet recorder

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase only deletes code. A file deleted by mistake can break the PDF certificates,
which still use parts of the spreadsheet module. STOP if anything still reachable from the
app would be deleted.

## Context for a fresh session
Previous: `docs/completed/PHASE_46E_RESULT.md`.

Owner decisions (2026-10-05). These are the CLAUDE.md RULE 2 approvals for this phase.
- Remove:
  - the old job PDF settings modal;
  - JobRecordViewer;
  - the Excel job sync;
  - the old spreadsheet recording system (TREB / EquipmentSpreadsheetModal). The lab never
    recorded results with it. KEEP every spreadsheet piece the PDF certificate templates
    still use.
- Drop the remote customer-signing link feature. Staff open the job for the customer to
  sign on-site instead.

Verified facts (read 2026-10-06; locate by CONTENT, report actual lines):
1. Named roots, each with NO importer in src/:
   - `src/components/JobPdfSettingsModal.tsx` (1286 lines);
   - `src/components/JobRecordViewer.tsx` (173);
   - `src/services/excelSyncService.ts` (631);
   - `src/components/EquipmentSpreadsheetModal.tsx` (2598). Its name appears only in a
     comment in `modules/spreadsheet/components/SpreadsheetToolbar.tsx:4`.
2. Customer signing:
   - `src/pages/CustomerSignPage.tsx` (510) is imported only by `App.tsx:8`, route
     `/customer-sign/:token` at `App.tsx:89`.
   - `src/services/jobShareTokenService.ts` (257) is imported only by CustomerSignPage.
   - No other code in src/ or functions/src/ mentions `jobShareTokens`.
3. `firestore.rules` `match /jobShareTokens/{tokenId}` (~:847-880): public get, signed-in
   list and create, an unauthenticated signature update, signed-in delete.
4. The spreadsheet module (`src/modules/spreadsheet/**`) is still used by live code:
   - `services/pdfTemplateRenderer.ts:43-46` imports spreadsheetEngine, trebDocumentUtils
     and SpreadsheetModel.
   - Several other spreadsheet-named files already have no importer: SpreadsheetPage,
     SpreadsheetTemplateManagerModal, SpreadsheetViewerModal, TrebSpreadsheetTab,
     uncertaintyEngine.
   - So deciding what to delete needs the import graph, not names.
5. The only entry is `src/main.tsx` (`index.html:16`). There are 16 dynamic `import()` /
   `import.meta.glob` uses in src/; the graph must follow them.
6. No existing test imports any named root.
   `modules/spreadsheet/utils/__tests__/zeroCorrection.test.ts` tests a spreadsheet util.

## Prompt
```
Read first:
  - CLAUDE.md (RULE 2 especially)
  - docs/PHASE_46F_PROMPT_REMOVE_DEAD_JOB_FEATURES.md — this file
  - src/App.tsx, firestore.rules (ONLY the jobShareTokens block)

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. GitHub is far behind (about Phase 37). All work from
Phase 38 to 46E exists ONLY as uncommitted changes on that PC. A cloud/web session or
a fresh clone is the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git log --oneline -1` does not start with 3158461
  - any of these files is missing: docs/completed/PHASE_46E_RESULT.md,
    src/components/__tests__/JobAssignmentModal.test.tsx, src/utils/jobItemAttachments.ts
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
`npm test`, `npx tsc --noEmit`, `npm run build`. Expected 105 files / 2165 tests, all clean.
Else STOP.

## Task 2 — The deletion list (gate; delete nothing yet)
Build the import graph of src/ from src/main.tsx:
  - follow static imports, re-exports, dynamic import() and import.meta.glob;
  - ignore type-only imports for reachability, but list them.
Use a throwaway script OUTSIDE the repo (no new dependency, nothing added to the repo).
  a. ROOTS = the six files in facts 1-2.
  b. Remove the ROOTS and the `/customer-sign` route from the graph. Recompute what is
     reachable.
  c. DELETE LIST =
       - the ROOTS, plus
       - every file in the SPREADSHEET FAMILY that is unreachable after (b).
     SPREADSHEET FAMILY = files under src/modules/spreadsheet/, plus files in src/ whose
     name contains "Spreadsheet", "spreadsheet", "FormulaVerification" or
     "formulaVerification".
  d. A test file goes on the list only if EVERY non-test src module it imports is on the
     list. A test that imports a kept module stays.
  e. STOP and report if:
     - any file on the list is reachable after (b);
     - pdfTemplateRenderer.ts, or anything it imports, would be deleted;
     - a file outside the ROOTS and the SPREADSHEET FAMILY would be deleted.
  f. Also list, but DO NOT delete:
     - other files in src/ that are unreachable from main.tsx and not on the list;
     - package.json dependencies that no remaining file imports.

## Task 3 — Delete
  - Delete exactly the DELETE LIST, with plain file deletion (not git rm).
  - App.tsx: remove the CustomerSignPage import and the `/customer-sign/:token` route.
  - Where a kept barrel file (index.ts) re-exports a deleted file, remove only that line.
  - SpreadsheetToolbar.tsx:4, if kept: remove EquipmentSpreadsheetModal from the comment.
  - Change no other file.

## Task 4 — Close the signing-link collection
Replace the whole `match /jobShareTokens/{tokenId}` block with:
  `allow read, write: if false;`
Add a comment: the remote customer-signing link feature was removed in Phase 46F;
customers sign on-site in the job form; any remaining documents are kept but unreachable
from the app. Change nothing else in the file.

## Task 5 — Checks
`npm test`, `npx tsc --noEmit`, `npm run build`. All clean.
Test count: only the deleted test files may be missing. Name each one and its count.
Grep src/ for each deleted file's base name: no import remains.

## Task 6 — Report
docs/PHASE_46F_RESULT.md:
  - pre-work;
  - the Task 2 lists: the DELETE LIST with line counts, why each family file is
    unreachable, the type-only imports, and the "listed but kept" items from 2f;
  - test counts before/after, and the build;
  - the diff of every edited (not deleted) file;
  - anything in this prompt that proved wrong;
  - owner deploy steps:
    1. hosting (the usual way);
    2. then `firebase deploy --only firestore:rules`;
    3. optional, after deploy: delete the `jobShareTokens` collection in the Firebase
       console. It holds old job snapshots that nothing uses.
  - owner checks:
    (a) open a job, then Preview PDF / Generate PDF with a certificate template: it works
        as before;
    (b) `/customer-sign/anything` now shows the app's not-found or home page;
    (c) on-site customer signature in the job form still works.

## Constraints
  - Delete ONLY the DELETE LIST. Edit ONLY App.tsx, firestore.rules (that block), kept
    barrel files (re-export lines), SpreadsheetToolbar.tsx (the comment) and
    docs/PHASE_46F_RESULT.md.
  - No package.json change. No data change.
  - Do NOT modify kept tests.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_46F_RESULT.md` shows tests, tsc and the build clean, and only the listed
   files deleted or changed.
2. After the deploy: checks a–c pass.
