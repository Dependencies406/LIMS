# Phase 46A — Result: share-token list lock

## Pre-work (2026-10-05)
- Working dir: `C:\Users\seela\Desktop\LIMS-New`; branch `feature/trace-ui` (HEAD 3158461).
- `git worktree list`: one worktree only (the main dir).
- Dev server: vite running from `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 16404, via `npm run dev` PID 8100).
- Uncommitted Phase 45 work present as expected; nothing committed, stashed, restored or cleaned.

## Task 1 — Gate: unauthenticated reads of `jobShareTokens`
Only `src/services/jobShareTokenService.ts` touches the collection (`COLLECTION = 'jobShareTokens'`). Only `CustomerSignPage.tsx` imports it.

| Function | Kind | Needs sign-in? | Called from |
|---|---|---|---|
| `getShareToken` (:136) | `getDoc` by id | No | CustomerSignPage:162 |
| `getShareTokenRaw` (:164) | `getDoc` by id | No | CustomerSignPage:171 |
| `signShareToken` (:187) | `updateDoc` by id | No | CustomerSignPage:205 |
| `getPendingSignatureForJob` (:210) | `getDocs` query (`where jobId`) | Staff | no caller in `src/` |
| `createShareToken` (:92), `deleteShareToken` (:241) | write | Staff | no importer other than the sign page |

Result: unauthenticated access is get-by-id only. No unauthenticated query exists. All prompt facts 1-5 matched the code. The catch-all `match /{document=**}` (deny) at the end of the file does not widen anything.

## Task 2 — Diff (`git diff firestore.rules`)
```diff
-    // Public read: the unauthenticated CustomerSignPage must be able to load the token.
+    // Public get, staff-only list: the unauthenticated CustomerSignPage opens ONE token by its
+    //   random id (get). Listing is restricted to signed-in staff, because every token carries a
+    //   jobSnapshot (customer, contact, equipment) and a public list would expose all of them.
...
-      // Anyone can read (needed for the public sign page)
-      allow read: if true;
+      // Anyone can fetch a single token by id (needed for the public sign page)
+      allow get: if true;
+      // Only authenticated users can list/query tokens
+      allow list: if request.auth != null;
```
Create, update and delete rules are untouched.

## Task 3 — Baseline
- `npm test`: 99 files / 2062 tests passed.
- `npx tsc --noEmit`: clean (exit 0).
- Rules are not covered by tests; this only shows nothing else moved.

## Rules Playground checklist for the owner
Firebase Console → Firestore → Rules → Rules Playground:
| | Request | Auth | Expected |
|---|---|---|---|
| a | get `/jobShareTokens/anyId` | unauthenticated | ALLOW |
| b | list `/jobShareTokens` | unauthenticated | DENY |
| c | list `/jobShareTokens` | authenticated | ALLOW |
| d | update `/jobShareTokens/anyId`, only `customerSignature` + `used` changed, token unused and unexpired | unauthenticated | ALLOW (unchanged) |

### Correction and owner verification
The Rules Playground has no `list` simulation (only get/create/update/delete), so checks b and c cannot run there. The owner verified after deploying via unauthenticated REST calls against project `scs-lims`:
- list `GET .../documents/jobShareTokens?pageSize=1` → 403 PERMISSION_DENIED (as expected)
- get `GET .../documents/jobShareTokens/doesNotExist123` → 404 NOT_FOUND, i.e. allowed by rules (as expected)

Both matched expectations (reported by the owner). Checks c and d were not run.

## Deploy
The change takes effect **only after** the owner runs:
```
firebase deploy --only firestore:rules
```
Nothing was deployed, committed or pushed. After deploying, open a real signing link to confirm it still loads.
