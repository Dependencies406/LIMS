# Phase 85A — RESULT: Backup buttons for Templates and Calibration Records

Date: 2026-11-26. Model: Claude Opus 5.5. Not deployed, not committed.

## 1. Pre-work

```
git branch                -> * feature/trace-ui   (also: claude/phase-75-email-code-login-5aad3b [worktree], master, others)
git rev-parse --short HEAD -> f78d7d6
git worktree list
  C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
  C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 100
node processes
  9304   "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
  34512  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
netstat :5173 -> [::1]:5173 LISTENING 34512
```

Dev server folder: **C:\Users\seela\Desktop\LIMS-New** (main checkout). The command line cannot show vite's working
folder, so it was probed: `src/pages/TemplateVerificationListPage.tsx` exists in the main folder (True) and not in
`LIMS-New\LIMS-New-Backup` (False) or the phase-75 worktree (False); `GET http://localhost:5173/src/pages/TemplateVerificationListPage.tsx`
returned HTTP 200 with the Phase 81B code (`revalidationState`, `revalidationText`). Nothing runs from LIMS-New-Backup.
The phase-75 worktree was not touched.

All matched the expected state (f78d7d6, two worktrees, 100 status lines).

## 2. Baseline — carried

```
$since = 11/26/2026 15:41:53   (docs\completed\PHASE_81D_RESULT.md)
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | <newer than $since>
-> (empty list)
```

HEAD f78d7d6 and the list is empty, so the suite was not run for a baseline. Baseline = PHASE_81D_RESULT: 315 files /
5800 tests, 0 failed; tsc exit 0.

## 3. Files changed or added

| File | Status | Lines | EOL | md5 |
|---|---|---|---|---|
| src/services/driveBackupService.ts | edited (Task 1a) | 270 | LF | d6664161fcce096bbdeaac2321f36b9b |
| src/services/backupExportService.ts | new | 173 | LF | d426e54e45cabbea5e24257622c6576c |
| src/components/DriveBackupModal.tsx | edited | 420 | LF | 54fff4d494a0108d6f4d9ab6026d1fc6 |
| src/services/__tests__/phase85aBackupExport.test.ts | new | 218 | LF | 8c8fbf56d26f32e3276b2c746442c386 |
| src/components/__tests__/phase85aDriveBackupModal.test.tsx | new | 176 | LF | 24efd4790a22428b2a5d7f02f467970a |
| docs/PHASE_85A_RESULT.md | new | this file | LF | — |

Both edited files were LF at HEAD (0 CR bytes) and stay LF.

```
git diff --stat -- src/services/driveBackupService.ts src/components/DriveBackupModal.tsx
 src/components/DriveBackupModal.tsx | 106 ++++++++++++++++++++++++++++++++++--
 src/services/driveBackupService.ts  |   8 +--
 2 files changed, 106 insertions(+), 8 deletions(-)
```

Full diff of driveBackupService.ts — the 4 added `export` words only:

```diff
@@ -76,7 +76,7 @@
-function serializeFirestore(obj: unknown): unknown {
+export function serializeFirestore(obj: unknown): unknown {
@@ -97,7 +97,7 @@
-function safeName(name: string, fallback = 'unnamed'): string {
+export function safeName(name: string, fallback = 'unnamed'): string {
@@ -105,7 +105,7 @@
-function triggerDownload(blob: Blob, fileName: string): void {
+export function triggerDownload(blob: Blob, fileName: string): void {
@@ -117,7 +117,7 @@
-function fileTimestamp(): string {
+export function fileTimestamp(): string {
```

`downloadBackup` is unchanged byte for byte.

Lines removed from DriveBackupModal.tsx (everything else is added lines):

```
-                <span className="text-sm text-gray-700">Include deleted jobs</span>
-                <p className="text-xs text-gray-400">Jobs moved to the Recycle Bin</p>
-            onClick={handleDownload}
-            {status === 'running' ? (
```

## 4. F4 grep — recorderTemplateActiveLocks

```
src\services\recorderTemplateService.ts:9:   *   recorderTemplateActiveLocks  — one doc per equipmentTypeId; its existence
src\services\recorderTemplateService.ts:16:  * deterministic path (recorderTemplateActiveLocks/{equipmentTypeId}), which
src\services\recorderTemplateService.ts:45:  const LOCKS_COLLECTION = 'recorderTemplateActiveLocks';
firestore.rules:354:     match /recorderTemplateActiveLocks/{equipmentTypeId} {
```

The app does use it: `recorderTemplateService.ts:45` (LOCKS_COLLECTION, written by publishTemplate). The other 11 names
were confirmed as constants in `src/` at the lines F4 gives. Also checked: none of the 12 rules blocks contains a nested
`match` (no subcollections), so a top-level read of each collection covers all its documents.

## 5. Test runs

Task 1 file alone (first run):

```
npx vitest run src/services/__tests__/phase85aBackupExport.test.ts
 Test Files  1 passed (1)
      Tests  9 passed (9)
```

Task 2 file with the one existing test that touches the window:

```
npx vitest run src/components/__tests__/phase85aDriveBackupModal.test.tsx src/pages/__tests__/SettingsPage.phase48g.test.tsx
 Test Files  2 passed (2)
      Tests  8 passed (8)      (6 new + 2 existing)
```

Final:

```
npx tsc --noEmit                 -> exit 0
npm run build                    -> exit 0 ("built in 36.16s"; only the existing >500 kB chunk warning)
npx vitest run --reporter=dot    -> exit 0
 Test Files  317 passed (317)
      Tests  5815 passed (5815)
   Duration  354.77s
```

317 = 315 baseline + 2 new files; 5815 = 5800 + 15 new tests (9 + 6). 0 failed, first run, no reruns needed.

## 6. Status count at the end

```
git status --short | Measure-Object -Line -> 106
```

Expected 106 (100 + 2 edited + 3 new + this RESULT): matches. This phase's lines:

```
 M src/components/DriveBackupModal.tsx
 M src/services/driveBackupService.ts
?? docs/PHASE_85A_PROMPT_BACKUP_TEMPLATES_RECORDS.md   (already in the 100)
?? docs/PHASE_85A_RESULT.md
?? src/components/__tests__/phase85aDriveBackupModal.test.tsx
?? src/services/__tests__/phase85aBackupExport.test.ts
?? src/services/backupExportService.ts
```

`npm run build` rewrote `dist/`, which is not in git status (ignored), so it does not change the count.

## 7. Where the prompt was wrong, and choices the prompt did not fix

Prompt errors found:
- F4 says the planner saw `recorderTemplateActiveLocks` only in `firestore.rules`. It is also a constant in `src/`
  (`recorderTemplateService.ts:45`). This does not change the work; the collection is in the list either way.
- F7 / the Task 1c instructions say to use fakeFirestore "as F7", but the fake does not export `getFirestore`, which the
  new service calls (as Task 1b requires). The test's `vi.mock('firebase/firestore')` factory adds
  `getFirestore: () => fake.db` (the same way phase50g1 adds its own `Timestamp` and `setDoc`). fakeFirestore.ts was not
  changed. Not a STOP: the fake can serve every query the new code needs (`getDocs(query(collection(...)))`, no clauses).
- Task 2d ("the Jobs button stays as it is") and Task 2c ("lastKind decides which success box shows") cannot both hold
  word for word: the Jobs button has to set `lastKind = 'jobs'`. Resolved below without touching `handleDownload`.
- No other stated fact was wrong: F1 (SettingsPage.tsx:290, :409-412), F2, F3, F5 (all 12 read lines are
  `allow read: if request.auth != null;`), F6 (`RecordStatus` includes `'voided'`, set at calibrationRecordService.ts:2020),
  F7 line ranges, F8, F9 (vite.config.ts:16; package.json:35 jszip, :47 @testing-library/react) were all checked.

Choices the prompt did not fix:
1. **Jobs button**: `onClick` changed from `handleDownload` to
   `() => { setLastKind('jobs'); setExportResult(null); handleDownload(); }`. `handleDownload` itself is byte for byte
   as before. The Jobs success box condition is unchanged (`status === 'success' && result`); it can't show after a
   Templates/Records run because `handleExport` clears `result`.
2. **"Running…" label**: the Jobs button showed "Running…" whenever `status === 'running'`. It now shows it only when
   the running download is the Jobs one (`status === 'running' && lastKind === 'jobs'`). Otherwise clicking
   "Download Templates" would relabel the Jobs button "Running…", which is wrong, and test 2e-d could not find the
   button by its name. It is still disabled during any download.
3. **Progress**: Templates/Records use the existing progress box. Their onProgress sets only the step text; the
   attachment bar stays hidden (progressTotal stays 0).
4. **Templates/Records success box**: size is shown with the existing `formatSize`; the collection lines come from
   `manifest.collections` in manifest order.
5. **Sorting `_docId`**: plain code-unit comparison (`<`), not `localeCompare`, so the order is the same on every
   machine (uppercase before lowercase; test c checks `['Mid', 'alpha', 'zeta']`).
6. **Templates manifest** has no `includeVoided` / `voidedLeftOut` keys at all (the prompt marks both "records only").
7. **`new Blob([bytes as BlobPart])`**: the cast was added up front for TypeScript 5.8's `Uint8Array<ArrayBufferLike>`
   vs `BlobPart` typing. I did not check whether tsc passes without it.
8. **`safeName`** is exported as the prompt asks but not used by the new service (no folders in these ZIPs).
9. **Extra tests** beyond the listed ones: Task 1 has one more (onProgress order); test h also checks that Storage is
   never read (`firebase/storage` mocked, `getStorage`/`getBytes` not called). Task 2 has one more (labels of the tick
   box and the new section); test c also checks that the Jobs box, not the Records box, shows after "Download Backup".
10. `tsc --noEmit` does not type-check test files in this repo (known), so the two new test files are checked only
    by vitest.
