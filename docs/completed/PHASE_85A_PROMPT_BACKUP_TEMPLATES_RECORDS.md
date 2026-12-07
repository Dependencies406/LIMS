# Phase 85A — Backup buttons for Templates and Calibration Records

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to two existing files with callers (the Settings backup window and its service) plus a new service and two new
test files. The failure mode is silent: a ZIP that downloads but leaves documents out, or leaves voided records in when
it must not. The hard part is Task 1 (the ZIP content, proved by tests before any screen work). STOP rather than work
around it if: any named collection does not exist under that exact name in `src/`, the fake Firestore cannot serve a
query the new code needs, or the existing Jobs backup would have to change behaviour.

## Context for a fresh session
Governing: ADR-022 open question 3 (`docs/adr/ADR-022-template-verification.md:270-271`, "Backup ... Not built yet");
owner rulings V53, V178-V183 (`docs/PHASE_81D_STATUS.md`, section "Owner rulings for 85"). Previous RESULT:
`docs/completed/PHASE_81D_RESULT.md` (full suite 315 files / 5800 tests, 0 failed, :211-214; repo tsc exit 0, :179).

Verified facts (planner, read only, 2026-11-26):
- F1 The backup window is Settings -> "Backup & Export" (`src/pages/SettingsPage.tsx:290`, :409-412) ->
  `src/components/DriveBackupModal.tsx` (322 lines). Its one download button (:297-317, label "Download Backup") calls
  `handleDownload` (:61-85) -> `downloadBackup({ includeDeleted, onProgress })`, then `saveBackupHistory`.
- F2 `src/services/driveBackupService.ts` (270 lines): `downloadBackup` (:145-270) reads `jobs` only (:153-155),
  drops `isDeleted === true` unless `includeDeleted` (:158-160), downloads Job attachments from Storage (:184-226),
  builds a JSZip ZIP and downloads it (:250-258). Private helpers: `serializeFirestore` (:79-97, Timestamp -> ISO
  string, recursive), `safeName` (:100-105), `triggerDownload` (:108-117), `fileTimestamp` (:120-126).
- F3 The tick box (`DriveBackupModal.tsx:142-154`) reads "Include deleted jobs" / "Jobs moved to the Recycle Bin".
- F4 Collection names (constants in `src/`): `recorderTemplates`, `recorderTemplateVersions`
  (`src/services/recorderTemplateService.ts`), `recorderTemplateActiveLocks` (`firestore.rules:354`), `pdf_templates`
  (`src/services/pdfTemplateService.ts:171`), `pdfTemplateVersions` (:31), `pdfTemplateArchive` (:32), `records`
  (`src/services/calibrationRecordService.ts:1090`), `recordNumberCounters` (:1091), `certificateLayouts`,
  `certificateLayoutEvents`, `dataRecordLayouts`, `dataRecordLayoutEvents`
  (`src/modules/pdf-template-builder/types.ts:765-768`). UNVERIFIED for `recorderTemplateActiveLocks`: the planner saw
  the name only in `firestore.rules`; Claude Code greps `src/` for it and reports where the app writes it (if the app
  never uses it, include it anyway: it is a collection in the rules).
- F5 Every collection in F4 is readable by any signed-in user (`firestore.rules` read lines :316, :343, :355, :1250,
  :1280, :1303, :706, :820, :833, :843, :856, :869). No rules change.
- F6 A record is voided by `status: 'voided'` (`src/types/index.ts:1283`, `calibrationRecordService.ts:2020`); it is
  not deleted.
- F7 Test fake: `src/services/__tests__/fakeFirestore.ts` — `getDocs` takes a QUERY (`q.__collection`, :102-103),
  returns direct children only (:108-110); `where` supports `==` only (:112-116). So the new code calls
  `getDocs(query(collection(db, name)))` and filters voided records in code, not with a `!=` clause. Example mock:
  `src/services/__tests__/phase50g1PdfTemplateVersions.test.ts:14-26`.
- F8 Only existing test touching the window: `src/pages/__tests__/SettingsPage.phase48g.test.tsx:41` (mocks it to null).
- F9 `vite.config.ts:16` test environment is `node`; component tests start with `/** @vitest-environment jsdom */`
  (e.g. `SettingsPage.phase48g.test.tsx:1`). `@testing-library/react` is a dependency (`package.json:47`).

The problem: the in-app backup holds Jobs only. Templates (Recorder and PDF) and calibration records are not backed up
anywhere the lab controls. This phase adds two buttons, each downloading its own ZIP (V181, V182). Template
Verifications and their photos are Phase 85B (V183).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_85A_PROMPT_BACKUP_TEMPLATES_RECORDS.md — this file
  - src/services/driveBackupService.ts — whole file (270 lines): helpers to share, Jobs logic NOT to change
  - src/components/DriveBackupModal.tsx — whole file (322 lines): the window to extend
  - src/services/__tests__/fakeFirestore.ts :46-145 and :296-321 — what the fake supports
  - src/services/__tests__/phase50g1PdfTemplateVersions.test.ts :1-40 — how a test mocks firebase/firestore
Do not survey the codebase beyond these and the greps named below.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at f78d7d6; two worktrees (the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b,
which you must not touch); 100 status lines (99 + this prompt); a dev server, if any, running from
C:\Users\seela\Desktop\LIMS-New.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_81D_RESULT.md — final 315 files / 5800 tests, 0 failed; tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_81D_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is f78d7d6 AND that list is empty: do NOT run the suite now; the baseline is the counts above; say so in the
RESULT and show the empty list. (Planner check with find -newer: nothing outside docs/ is newer.) Otherwise: report the
list, then run npx vitest run --reporter=dot and npx tsc --noEmit once and record those counts as the baseline.
Known: the vitest "[vitest-worker]: Timeout calling onTaskUpdate" Unhandled Error under load (no test named): rerun
the suite once. Any other failure: run it alone once, report, and STOP.

## Task 1 — The ZIP content (the gate: nothing else starts until its tests pass)
1a. driveBackupService.ts: add the word `export` to `serializeFirestore`, `safeName`, `triggerDownload` and
    `fileTimestamp` (:79, :100, :108, :120). Change nothing else in this file. `downloadBackup` stays byte for byte.
1b. New file src/services/backupExportService.ts. Header comment naming Phase 85A, V53, V178-V182. It exports:
    - TEMPLATE_BACKUP_COLLECTIONS = ['recorderTemplates', 'recorderTemplateVersions', 'recorderTemplateActiveLocks',
      'pdf_templates', 'pdfTemplateVersions', 'pdfTemplateArchive'] (in this order).
    - RECORD_BACKUP_COLLECTIONS = ['records', 'recordNumberCounters', 'certificateLayouts', 'certificateLayoutEvents',
      'dataRecordLayouts', 'dataRecordLayoutEvents'] (in this order).
    - buildTemplatesBackup(onProgress?) and buildRecordsBackup({ includeVoided, onProgress? }), each returning
      Promise<{ bytes: Uint8Array; manifest: BackupManifest }>, where the ZIP is generated with
      `type: 'uint8array'`, DEFLATE level 6 (as driveBackupService.ts:250-254). Contents of the ZIP, flat (no folders):
        * one file per collection, `<collection>.json`, ALWAYS present (an empty collection gives count 0):
          { "collection": "<name>", "count": n, "documents": [ { "_docId": "<id>", ...serializeFirestore(data) } ] }
          documents sorted by _docId ascending; JSON.stringify(..., null, 2).
        * manifest.json = BackupManifest: { kind: 'templates' | 'records', exportedAt (ISO), appVersion: 'LIMS',
          collections: { [name]: count } in the order above, includeVoided (records only, boolean),
          voidedLeftOut (records only: number of voided records not written; 0 when includeVoided) }.
    - Reads: for each collection, getDocs(query(collection(getFirestore(), name))) (F7). No where / orderBy.
      `records`: when includeVoided is false, leave out documents whose data().status === 'voided' (F6); every other
      collection is written in full, whatever includeVoided says (planner choice, agreed by the owner).
    - downloadTemplatesBackup(onProgress?) and downloadRecordsBackup({ includeVoided, onProgress? }): build, then
      triggerDownload(new Blob([bytes], { type: 'application/zip' }), name) with name
      `LIMS_Templates_${fileTimestamp()}.zip` / `LIMS_Records_${fileTimestamp()}.zip`; return
      { fileName, manifest, fileSizeKb } (fileSizeKb = Math.round(bytes.length / 1024)).
    - onProgress(step: string): called once per collection with `Reading <collection>…`, then `Compressing…`.
    - No Storage read, no write of any kind, no localStorage.
1c. New test file src/services/__tests__/phase85aBackupExport.test.ts (node environment, fakeFirestore as F7, a fake
    Timestamp with toDate). Unzip with JSZip.loadAsync(bytes). Tests:
    a. Templates: seed 2 docs in each of the 6 template collections plus 1 in `records` and 1 in `jobs` -> the ZIP
       holds exactly manifest.json + the 6 files; each count 2; no records.json, no jobs file.
    b. A Timestamp field (top level and nested in an array of objects) comes out as its ISO string.
    c. Each document carries _docId; documents are sorted by _docId.
    d. Records, includeVoided false: records draft / approved / voided -> records.json count 2, no voided status
       inside; manifest.voidedLeftOut 1, includeVoided false; the five other record collections complete.
    e. Records, includeVoided true: count 3, voidedLeftOut 0.
    f. An empty collection still has its file with count 0 and documents [].
    g. manifest: kind, appVersion 'LIMS', collections in the stated order, exportedAt parses as a date.
    h. Neither build function reads `jobs` or any collection outside its list (spy on collection names).
Run this file alone: all pass. STOP and report if any fails twice.

## Task 2 — The two buttons in the Backup & Export window
In DriveBackupModal.tsx only:
2a. Tick box (F3): label "Include deleted jobs and voided calibration records"; hint "Jobs moved to the Recycle Bin;
    records voided into the Recycle Bin". Same state `includeDeleted`.
2b. Below the Options block, a section "Other backups (separate ZIP files)" with two rows, each a button and one line:
    - button "Download Templates" — "Recorder Templates and PDF templates, with every version."
    - button "Download Calibration Records" — "Calibration records, record numbers and certificate / data record
      layouts."
    Calls downloadTemplatesBackup / downloadRecordsBackup({ includeVoided: includeDeleted, onProgress }).
2c. One shared `status`: while any download runs, all three download buttons, the tick box and both Close buttons are
    disabled (as now for the Jobs button). A new state `lastKind: 'jobs' | 'templates' | 'records'` decides which
    success box shows. The Jobs success box (:192-221) and history are unchanged and used only for Jobs.
    Templates / Records success box: "Backup downloaded successfully", file name, size, and one line per collection
    "<collection>: <count>"; for Records also "Voided records left out: <n>" when n > 0. Errors use the existing box.
2d. The Jobs button, handleDownload, the info box and the history stay as they are (label "Download Backup" kept).
2e. New test file src/components/__tests__/phase85aDriveBackupModal.test.tsx (jsdom; mock
    ../../services/driveBackupService and ../../services/backupExportService). Tests:
    a. "Download Templates" calls downloadTemplatesBackup once; the success box shows the file name and each
       collection count from the mocked manifest.
    b. "Download Calibration Records" passes includeVoided false, then true after ticking the box.
    c. "Download Backup" still calls downloadBackup with includeDeleted and saves history; the two new buttons never
       call saveBackupHistory.
    d. While a download is pending (unresolved promise), all three download buttons are disabled.
    e. An error from downloadRecordsBackup shows "Export failed" with its message.

## Task 3 — Final checks
    npx vitest run --reporter=dot      (whole suite)
    npx tsc --noEmit
    npm run build                      (required: two existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 4 — Report
Write docs/PHASE_85A_RESULT.md containing:
  1. Pre-work output with HEAD, worktrees, status count, the dev server folder.
  2. Baseline (carried with the empty list shown, or run with counts).
  3. Every file changed or added, with line count, LF/CRLF, md5; `git diff --stat` of the two edited files and the full
     diff of driveBackupService.ts (it must be the 4 added `export` words only).
  4. The F4 grep result for recorderTemplateActiveLocks.
  5. Task 1 file run alone, then final counts of the suite, tsc and build, each with exit code.
  6. `git status --short | Measure-Object -Line` at the end (expected 106: 100 + 2 edited + 3 new files + this RESULT;
     explain any difference).
  7. Every place this prompt was wrong, and every choice you made that the prompt did not fix.

## Constraints
  - Touch ONLY: src/services/driveBackupService.ts (Task 1a only), src/services/backupExportService.ts (new),
    src/components/DriveBackupModal.tsx, the two new test files, docs/PHASE_85A_RESULT.md. Anything else: stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies (JSZip is already one, package.json:35).
  - Do NOT change downloadBackup, the Jobs ZIP, the history format, firestore.rules, storage.rules, or any index.
  - Do NOT add Template Verifications, their photos or ranges (Phase 85B), and no other collection than F4.
  - Do NOT deploy and do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Planner VERIFY of `docs/PHASE_85A_RESULT.md` passes (suite 0 failed, tsc 0, build 0; only the named files changed;
   driveBackupService.ts diff = 4 `export` words).
2. Owner check on the dev server (http://localhost:5173, logged in as Admin):
   a. Settings -> "Backup & Export". The tick box reads "Include deleted jobs and voided calibration records"; a section
      "Other backups (separate ZIP files)" shows "Download Templates" and "Download Calibration Records".
   b. Leave the tick box empty. Click "Download Templates". A green box lists the collections and counts; a file
      `LIMS_Templates_....zip` is in Downloads. Open it (double-click in File Explorer): 7 files; open
      `recorderTemplates.json` in Notepad and find Force ISO 7500-1, Crosshead Displacement E2309 and Crosshead Speed
      E2658.
   c. Click "Download Calibration Records". A file `LIMS_Records_....zip`; the green box shows the count for
      `records`. Compare it with the number of records you see in the app (voided ones not counted).
   d. Tick the box, click "Download Calibration Records" again: the `records` count goes up by the number of voided
      records in the Recycle Bin (or stays the same if there are none).
   e. Click "Download Backup" once: the Jobs ZIP downloads as before and appears in Backup history.
3. No deploy (V143): the buttons go live with the batched hosting deploy. No rules change.
