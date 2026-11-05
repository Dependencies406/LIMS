# SPC-01 Result — Remove the unused Google Drive export function

Date: 2026-10-30. Nothing committed. Nothing deployed. No live Firebase command was run.

## Pre-work output
- Branch: `feature/trace-ui` (as expected). Other local branches exist but are not checked out.
- Worktrees: one only, `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- Port 5173: nothing listening (`netstat` found no match).
- `node.exe` processes: three, all the PDF MCP server (`npx @modelcontextprotocol/server-pdf --stdio`).
  Nothing runs from `LIMS-New-Backup` (the folder exists inside the project).
- `functions/` had no uncommitted changes before this task. The rest of the tree already had
  many uncommitted edits from earlier phases; none of them were touched.
- Edited folder: `C:\Users\seela\Desktop\LIMS-New` only.

## Task 1 — gate: nothing calls it (PASSED)
Search terms: `exportJobsToGoogleDrive | exportToDrive | DRIVE_CLIENT_ID | DRIVE_CLIENT_SECRET |
DRIVE_REFRESH_TOKEN | DRIVE_SERVICE_ACCOUNT | googleapis`.
Excluded: `node_modules`, `functions/lib`, `dist`, `LIMS-New-Backup`, `docs/completed`, `.git`.
Covered: `src/`, `functions/src/`, `scripts/`, `firebase.json`, `.github/` (searched separately,
because ripgrep skips hidden folders; 0 matches). A second ignore-independent `grep -rIl` gave the
same file list.

Raw hits (ripgrep, before the change):
```
docs\SPC-01_PROMPT_REMOVE_DRIVE_EXPORT.md  (this prompt: lines 9-104)
docs\adr\ADR-019-certificate-number-allocation.md:81:`functions/` contains exactly one function, `exportJobsToGoogleDrive` — a v2
docs\adr\ADR-019-certificate-number-allocation.md:82:callable in `asia-southeast1` using Secret Manager (`functions/src/exportToDrive.ts:154-159`).
functions\package-lock.json:11:        "googleapis": "^144.0.0"
functions\package-lock.json:1843:    "node_modules/googleapis": {
functions\package-lock.json:1845:      "resolved": "https://registry.npmjs.org/googleapis/-/googleapis-144.0.0.tgz",
functions\package-lock.json:1850:        "googleapis-common": "^7.0.0"
functions\package-lock.json:1856:    "node_modules/googleapis-common": {
functions\package-lock.json:1858:      "resolved": "https://registry.npmjs.org/googleapis-common/-/googleapis-common-7.2.0.tgz",
functions\package.json:17:    "googleapis": "^144.0.0"
functions\src\exportToDrive.ts:2,9,12,13,14,23,25,33,34,35,156,183,190  (the function itself)
functions\src\index.ts:14:export { exportJobsToGoogleDrive } from './exportToDrive';
index.html:9,11,12   fonts.googleapis.com (Google Fonts links; not the npm package)
src\services\__tests__\phase52aCompanyLogo.test.ts:88   firebasestorage.googleapis.com (a test URL string; not the npm package)
```
The last two are the substring `googleapis` inside web URLs, not a use of the package and not a
caller of the function. No caller, script, workflow or `firebase.json` entry exists.
`DRIVE_SERVICE_ACCOUNT` appears only in this prompt; it is not in any code, so it lives only in
Secret Manager (consistent with owner step 3).

## Baseline before Task 2 (recorded first)
- `npx tsc --noEmit`: exit 0
- `npm test`: 260 files passed, 4639 tests passed

## Task 2 — owner OK
Owner approved the plan in chat ("Yes, proceed") after seeing the exact line and the whole-file delete.

## Diff of every changed file
`git diff --stat -- functions`:
```
 functions/package-lock.json    |  54 ++-----
 functions/package.json         |   3 +-
 functions/src/exportToDrive.ts | 357 -----------------------------------------
 functions/src/index.ts         |   1 -
 4 files changed, 15 insertions(+), 400 deletions(-)
```

`functions/src/index.ts`:
```diff
@@ -11,7 +11,6 @@ if (!getApps().length) {
 }
 
 // Re-export all functions
-export { exportJobsToGoogleDrive } from './exportToDrive';
 export { pingFunctions } from './ping';
 export { allocateCertificateNumber } from './allocateCertificateNumber';
 export { lookupCustomerByPortalCode } from './customerPortal';
```

`functions/package.json`:
```diff
   "dependencies": {
     "firebase-admin": "^14.3.0",
-    "firebase-functions": "^7.3.2",
-    "googleapis": "^144.0.0"
+    "firebase-functions": "^7.3.2"
   },
```

`functions/src/exportToDrive.ts`: deleted whole (357 lines). Recoverable with
`git show HEAD:functions/src/exportToDrive.ts`.

`functions/package-lock.json` (`npm uninstall googleapis`, "removed 3 packages"):
- Removed: `node_modules/googleapis`, `node_modules/googleapis-common`, `node_modules/url-template`,
  and the `googleapis` line in the root `dependencies`.
- Added `"optional": true` to 11 existing entries (`gaxios`, `gcp-metadata`, `google-auth-library`,
  `google-logging-utils`, `gtoken`, `is-stream`, `node-fetch`, `tr46`, `uuid`, `webidl-conversions`,
  `whatwg-url`). These packages were previously reachable through googleapis; they are now reachable
  only through `@google-cloud/storage` (already `"optional": true` in the lockfile), so npm marks them
  optional. Checked: `git diff` shows 11 added `"optional": true` lines. This is npm's normal
  lockfile bookkeeping, not a version change. No version or integrity hash changed.

## Task 3 — build and checks
`functions/`, `npm run build` (`tsc`): **exit 0**, no output.

Final `functions/src/index.ts` — five exports remain:
```ts
export { pingFunctions } from './ping';
export { allocateCertificateNumber } from './allocateCertificateNumber';
export { lookupCustomerByPortalCode } from './customerPortal';
export { allocateJobNumber } from './allocateJobNumber';
export { listEquipmentTypeNames } from './equipmentTypes';
```

| Check | Before | After |
|---|---|---|
| `npx tsc --noEmit` (root) | exit 0 | exit 0 |
| `npm test` test files | 260 passed | 260 passed |
| `npm test` tests | 4639 passed | 4639 passed |

`src/` was not touched.

## Notes for the owner
- `functions/lib/` (gitignored, not touched as instructed) still holds the old compiled
  `exportToDrive.js` and `.map`. `lib/index.js` no longer references it (grep: no match), so it is
  never loaded and is not discovered as a function. It is harmless.
- `docs/adr/ADR-019-certificate-number-allocation.md:81-82` still says `functions/` contains
  "exactly one function, `exportJobsToGoogleDrive`". That is out of date (it was already out of date
  before this task: `index.ts` had six exports). Not edited, because the prompt limits edits to the
  listed files. The planner may want a follow-up doc fix.
- `npm uninstall` printed an `npm audit` warning (13 vulnerabilities, 1 critical). It was not
  investigated and nothing was changed for it; these are dependencies of the remaining packages.
- `npm test` rewrites `test-results/vitest-report.json`; that folder is gitignored.

## Owner steps
Owner steps (the owner runs these himself, in this order, in PowerShell at the project root):
  1. firebase functions:delete exportJobsToGoogleDrive --region asia-southeast1
     → answer y. Deletes only this one function.
  2. firebase functions:secrets:prune
     → it should now list DRIVE_CLIENT_ID, DRIVE_CLIENT_SECRET, DRIVE_REFRESH_TOKEN; answer y.
  3. Google Cloud Console → Secret Manager → tick DRIVE_SERVICE_ACCOUNT → Delete.
     Do NOT touch the secret named B857E15F…507E.
  4. Screenshot the Functions list and the Secret Manager list and send them to the planner.
