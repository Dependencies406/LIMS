# SPC-01 — Remove the unused Google Drive export function

## Model and effort
**Claude Sonnet 5 · Effort: High**
Small, fully specified edit over settled code. High effort because `functions/src/index.ts`
is shared by all six deployed Cloud Functions (including certificate- and job-number
allocation): a broken functions build blocks the next deploy of those. Claude Code changes
code only; the live deletions on Firebase are run by the owner himself after this session.
STOP (do not work around) if Task 1 finds any caller of `exportJobsToGoogleDrive`.

## Context for a fresh session
- ADR-019 (`docs/adr/ADR-019-certificate-number-allocation.md:80-86`) records that
  `exportJobsToGoogleDrive` is not referenced anywhere in `src` and that the Drive backup
  has never run successfully.
- `functions/src/index.ts:14` — `export { exportJobsToGoogleDrive } from './exportToDrive';`
- `functions/src/exportToDrive.ts:156-162` — v2 `onCall`, region `asia-southeast1`, uses
  3 Secret Manager secrets `DRIVE_CLIENT_ID`, `DRIVE_CLIENT_SECRET`, `DRIVE_REFRESH_TOKEN`
  (declared at `:33-35`).
- `functions/src/exportToDrive.ts:25,190` — the only uses of `googleapis` in `functions/src`
  and `src` (planner grep, 2026-10-30). `functions/package.json:17` — `"googleapis": "^144.0.0"`.
- The app's Backup button (`src/components/DriveBackupModal.tsx` →
  `src/services/driveBackupService.ts`) builds a ZIP and downloads it in the browser; it does
  NOT call any Cloud Function (header comment of `driveBackupService.ts:1-5`). It stays as is.

Problem: the unused function's secrets cost money every month (Secret Manager, ~6.67 THB in
October 2026). The owner decided (2026-10-30) to remove the feature; the ZIP download backup
replaces it.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/SPC-01_PROMPT_REMOVE_DRIVE_EXPORT.md — this file
  - functions/src/index.ts — the one line to remove
  - functions/package.json — the dependency to remove

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui (last reported in docs/PHASE_67C_RESULT.md:10).
Work ONLY in the local folder C:\Users\seela\Desktop\LIMS-New. Never GitHub or any cloud copy.
Do not commit, and do not ask the owner to commit.

## Task 1 — Gate: prove nothing calls it
Search the whole repo EXCLUDING node_modules, functions/node_modules, functions/lib, dist,
LIMS-New-Backup, docs/completed:
    exportJobsToGoogleDrive | exportToDrive | DRIVE_CLIENT_ID | DRIVE_CLIENT_SECRET |
    DRIVE_REFRESH_TOKEN | DRIVE_SERVICE_ACCOUNT | googleapis
Include src/, functions/src/, scripts/, firebase.json, .github/. Show the raw output.
Expected: hits only in functions/src/exportToDrive.ts, functions/src/index.ts:14,
functions/package.json, functions/package-lock.json, and docs. Any other hit (any caller,
any script, any workflow) → STOP and report. Nothing else starts until this passes.

## Task 2 — Show the diff, then edit
1. Show the owner, before changing anything: the exact line to remove from
   functions/src/index.ts, and that functions/src/exportToDrive.ts will be deleted whole.
   Wait for his OK (CLAUDE.md RULE 2/6).
2. Remove line 14 of functions/src/index.ts. No other edit to that file.
3. Delete functions/src/exportToDrive.ts.
4. In functions/: `npm uninstall googleapis` (updates package.json and package-lock.json only).

## Task 3 — Prove the functions build
In functions/: `npm run build`. Must exit 0. Show the output.
Then show the final contents of functions/src/index.ts — five exports remain:
pingFunctions, allocateCertificateNumber, lookupCustomerByPortalCode, allocateJobNumber,
listEquipmentTypeNames.
Also run the root `npm test` and `npx tsc --noEmit` and report counts — they must equal the
baseline you record before Task 2 (src/ is untouched).

## Task 4 — Report
Write docs/SPC-01_RESULT.md containing: pre-work output; Task 1 raw search output; the
diff of every changed file; build output; test/typecheck counts before and after; and the
"Owner steps" section below copied verbatim at the end.

Owner steps (the owner runs these himself, in this order, in PowerShell at the project root):
  1. firebase functions:delete exportJobsToGoogleDrive --region asia-southeast1
     → answer y. Deletes only this one function.
  2. firebase functions:secrets:prune
     → it should now list DRIVE_CLIENT_ID, DRIVE_CLIENT_SECRET, DRIVE_REFRESH_TOKEN; answer y.
  3. Google Cloud Console → Secret Manager → tick DRIVE_SERVICE_ACCOUNT → Delete.
     Do NOT touch the secret named B857E15F…507E.
  4. Screenshot the Functions list and the Secret Manager list and send them to the planner.

## Constraints
  - Touch ONLY: functions/src/index.ts, functions/src/exportToDrive.ts (delete),
    functions/package.json, functions/package-lock.json, docs/SPC-01_RESULT.md.
    Anything else, stop and ask.
  - Do NOT run firebase deploy, functions:delete, secrets:* or any command that changes the
    live Firebase project. Those are the owner's steps.
  - Do NOT touch src/ — including DriveBackupModal and driveBackupService (no renames).
  - Do NOT touch functions/lib (compiled output).
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/SPC-01_RESULT.md` shows: Task 1 search clean, functions build exit 0, test counts unchanged.
- After the owner steps: Firebase console → Functions has no `exportJobsToGoogleDrive`;
  Secret Manager lists only `B857E15F…507E`.
- The app's Backup button still downloads a ZIP.
- November 2026 "Non-Firebase Services" cost in Firebase Usage and billing is ฿0.00.
