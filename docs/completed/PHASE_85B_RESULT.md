# Phase 85B — RESULT: Backup button for Template Verifications with their calculator photos

Date: 2026-11-27 · Model: Claude Opus 5.5 · Prompt: `docs/PHASE_85B_PROMPT_BACKUP_TEMPLATE_VERIFICATIONS.md`
Not committed, not deployed. No rules, CORS, index or bucket change.

## 1. Pre-work

```
git branch            -> * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b [+, worktree],
                         feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
                         feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> f78d7d6
git worktree list
  C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
  C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 113
node.exe processes:
  38528  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
  788    "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
netstat :5173 -> LISTENING [::1]:5173, PID 788
```

- Expected state confirmed: branch feature/trace-ui at f78d7d6, two worktrees (the phase-75 worktree was not
  touched), 113 status lines (112 + the prompt).
- Dev server folder: **C:\Users\seela\Desktop\LIMS-New**. Established two ways: (1) PID 788's command line runs vite
  from `C:\Users\seela\Desktop\LIMS-New\node_modules`; (2) probe as in 85A:
  `GET http://localhost:5173/docs/PHASE_85B_PROMPT_BACKUP_TEMPLATE_VERIFICATIONS.md` -> **200, text/markdown, 20359
  bytes, content = this prompt** (the file does not exist in the phase-75 worktree: `Test-Path` False); control
  `GET /docs/NO_SUCH_FILE_85B.md` -> 200 text/html 1107 bytes (the SPA fallback), so the first 200 is the real file.
- Nothing runs from `LIMS-New-Backup` (the folder exists inside the project; no node process names it).

## 2. Baseline

HEAD f78d7d6 and the "changed since 81E RESULT" list (`$since` = 2026-11-27 10:43:26) was **empty** (count 0, no
lines). The suite was NOT run before the work; the baseline is the 81E final counts: **317 files / 5815 tests, 0
failed; tsc exit 0**.

## 3. Files

| File | Status | Lines | EOL | md5 |
|---|---|---|---|---|
| src/services/backupExportService.ts | edited (untracked since 85A) | 313 (was 173) | LF | defd35981549818aa70f4a141e34fd88 (was d426e54e45cabbea5e24257622c6576c) |
| src/components/DriveBackupModal.tsx | edited (M since 85A) | 470 (was 420) | LF | b2589160e8554b3481a3a7174e0e19b3 (was 54fff4d494a0108d6f4d9ab6026d1fc6) |
| src/services/__tests__/phase85bVerificationBackup.test.ts | new | 421 | LF | cc02ce23e40f9420b304bd45f6dcbdf8 |
| src/components/__tests__/phase85bDriveBackupModal.test.tsx | new | 192 | LF | e3bd5ce389072a4af80789866061e380 |
| docs/PHASE_85B_RESULT.md | new | this file | LF | — |

Diff stats. `backupExportService.ts` is untracked, so `git diff --stat` prints nothing for it; the stats are against a
copy of each file taken before the first edit (`git diff --no-index`):

```
backupExportService.ts | 142 ++++++++++++++++++++-     1 file changed, 141 insertions(+), 1 deletion(-)
DriveBackupModal.tsx   |  56 ++++++++++++++++++++--    1 file changed, 53 insertions(+), 3 deletions(-)
git diff --stat -- src/components/DriveBackupModal.tsx (vs HEAD, includes 85A): 152 insertions(+), 4 deletions(-)
```

Lines REMOVED (everything else is additions):

- backupExportService.ts (1): `  kind: 'templates' | 'records';` -> replaced by `... | 'templateVerifications';` (1b).
- DriveBackupModal.tsx (3):
  - `type BackupKind = 'jobs' | 'templates' | 'records';` -> adds `| 'templateVerifications'` (2a)
  - `  const handleExport = async (kind: 'templates' | 'records') => {` -> adds `| 'templateVerifications'` (2a)
  - `      const res = kind === 'templates'` -> `const res = kind === 'templateVerifications'` followed by two new
    lines (`? await downloadTemplateVerificationsBackup(onProgress)` / `: kind === 'templates'`); the Templates and
    Records branches below it are unchanged.

85A functions unchanged: the only removed line in backupExportService.ts is the `kind` type line, so
`readCollection`, `toDocuments`, `buildBackup`, `finish`, `buildTemplatesBackup`, `buildRecordsBackup`, `download`,
`downloadTemplatesBackup`, `downloadRecordsBackup` and both 85A constants are byte for byte as before. `handleDownload`
and the Jobs path in the window are unchanged. The 85A test files were not edited (md5 8c8fbf56… /
24efd479…, last written 2026-11-26).

What was added:
- Service: header line (85B, V189-V193); imports `getStorage, ref, getBytes` (firebase/storage) and `sha256HexOf`;
  `VERIFICATION_BACKUP_FILES`; `VerificationPhotoSummary`; `BackupManifest.photos?`; `buildTemplateVerificationsBackup`
  (+ three private helpers); `downloadTemplateVerificationsBackup` (file `LIMS_TemplateVerifications_<timestamp>.zip`).
- Window: import, third row "Download Template Verifications" with its description (same style, `disabled={status ===
  'running'}`), and under the collection lines of the existing Templates / Records success box: "Photos: X of Y
  written", plus yellow "Photos that could not be downloaded: n" / "Photos whose SHA-256 does not match: n" with one line
  per photo, only when that list is not empty.

## 4. Runs

| Run | Files | Tests | Failed | Exit |
|---|---|---|---|---|
| Task 1: phase85bVerificationBackup + phase85aBackupExport | 2 | 20 (11 + 9) | 0 | 0 (first try) |
| Task 2: phase85bDriveBackupModal + phase85aDriveBackupModal + phase85aBackupExport | 3 | 22 (7 + 6 + 9) | 0 | 0 (first try) |
| Whole suite `npx vitest run --reporter=dot` | 319 | 5833 | 0 | 0 |
| `npx tsc --noEmit` | — | — | — | 0 |
| `npm run build` (as `npm.cmd run build`) | — | — | — | 0 (only the existing >500 kB chunk warning) |

Suite counts = baseline + 2 files / + 18 tests (11 + 7). No flake appeared; no rerun was needed.

F9 confirmed: the 85A window test (its backupExportService mock has only the two 85A functions) passes with the window
now importing `downloadTemplateVerificationsBackup`.

Test 1f-c check used: **the raw ZIP central directory** (read from the bytes in the test: End-of-central-directory
record -> each central directory header): the photo has compression method **0 (STORE)** and compressedSize =
uncompressedSize = the stored byte count; `manifest.json` and the entries JSON have method 8 (DEFLATE). JSZip's
`options.compression` after `loadAsync` was not used (JSZip does not carry the method into `options` on load).

## 5. Mutation check

Mutation: `if (actual !== evidence.sha256) {` -> `if (actual !== actual) {` (line 259; comparison always "equal").

```
× ... f. stored bytes that do not hash to evidence.sha256: written anyway, listed in sha256Mismatch, not in failed
  AssertionError: expected [] to deeply equal [ { verificationId: 'v1', …(4) } ]
Test Files  1 failed (1)   Tests  1 failed | 10 passed (11)   exit 1
```
Only test f failed. Restored (line 259 again `if (actual !== evidence.sha256) {`):
```
Test Files  1 passed (1)   Tests  11 passed (11)   exit 0
```
After the restore the diff against the pre-85B copy is again 141 insertions / 1 deletion with the same removed line.

## 6. Status count

`git status --short | Measure-Object -Line` before this RESULT: **115**; with this RESULT: **116**.
The prompt expected 117 (113 + "3 new files" + RESULT). The difference: only **2** source files are new (the two test
files). `backupExportService.ts` was already untracked (`??`, from 85A) and `DriveBackupModal.tsx` already `M`, so both
were in the 113. `dist/` (from the build) is git-ignored (`.gitignore:15`).

## 7. Where the prompt was wrong, and choices the prompt did not fix

Prompt errors (none blocked the work):
1. Section 6 expected 117 status lines; the correct figure is 116 (see section 6).
2. F2: ":183" is the tick box's `disabled`, not a download button. The download buttons' `disabled={status ===
   'running'}` are at :201, :213 and the footer "Download Backup" at :398 (pre-85B numbering).
3. Section 3 "everything else must be additions" cannot hold literally: 1b and 2a change existing lines; the 4 removed
   lines are listed in section 3.
4. Not an error, but stale: the 85A header of backupExportService.ts says "Reads only: no Storage" and names
   `docs/PHASE_81D_STATUS.md`; kept as instructed ("keep everything 85A wrote"). The added 85B line says this build is
   the only Storage reader in the file.

Facts checked and found as stated: F1 (173 lines and line numbers), F3 constants (:134-137) and statuses (:31), F4
(:107-135), F5 (:32-39, header :1-15, one type-only import :17), F6 (firestore.rules :511/:569/:602/:642 and
storage.rules :125 all `allow read: if request.auth != null;`), F7 (driveBackupService :9, :214-215, :220-223;
templateVerificationPhoto :13 via `./firebase`), F9 (fakeFirestore :55-58, :102-110; 85A mocks). F8 (CORS on the bucket)
remains UNVERIFIED — not testable in jsdom; the owner's dev-server check decides.

Choices I made:
1. "evidence is not null": `null` **and a missing key (undefined)** both count as "no photo" (no download, not in
   named, not in failed). Every entry should have the key; this only avoids a `ref(undefined)` on an odd document.
2. `getStorage()` is called inside the per-photo `try` (as `getBytes(ref(getStorage(), evidence.path))`), so a Storage
   initialisation error is listed per photo instead of stopping the ZIP; no Storage call at all when no entry names a
   photo.
3. A non-Error throw is listed as `String(err)`.
4. Photo order = the order of the entries file (sorted by _verificationId, then _docId).
5. The subcollection names are string literals in the service (comment points to the constants): importing
   `templateVerificationService.ts` would load the Firebase app module into the backup service and its node test.
6. The test's `getBytes` mock returns an ArrayBuffer copy of the Map's Uint8Array (the real API resolves ArrayBuffer);
   the service converts with `new Uint8Array(...)` either way.
7. In the window, the photo lines sit under the collection lines in the same green box; list items are keyed
   `<verificationId>/<entryId>` and use `break-all` for long errors.
8. Extra tests beyond the list: service — the onProgress sequence; window — the third row and its description show;
   test f (window) also checks that the call carries only `onProgress` (the tick box does not reach it).
9. No browser check was run by me: the button downloads a real ZIP from the live Firestore/Storage under an Admin
   login, which is the owner's check ("Done when" 2). The dev server (main folder, HMR) already serves the change.
