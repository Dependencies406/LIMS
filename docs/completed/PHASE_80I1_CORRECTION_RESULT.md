# Phase 80I1 correction — RESULT (Q42: storage rule so the calculator-photo folder can be listed)

Date: 2026-11-20. Model: Claude Sonnet 5.5.

## Pre-work (CLAUDE.md RULE 3/4/8)
- Branch: `feature/trace-ui`. HEAD: `4cf4cb4`. As expected.
- Worktrees:
  - `C:/Users/seela/Desktop/LIMS-New` 4cf4cb4 [feature/trace-ui]
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 [claude/phase-75-email-code-login-5aad3b] (not touched)
- `git status --short`: 184 lines, as expected.
- Node processes: the dev server (`npm run dev`, PID 12196; vite PID 21364) runs from
  `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`, i.e. the main folder. The other node
  processes are the PDF MCP server (npx cache). Nothing runs from LIMS-New-Backup.

## storage.rules before
- md5 `277C51135D249092BC501A689382BDCC`, 150 lines, 0 CR bytes (LF endings). As expected.
- `git diff --numstat HEAD -- storage.rules` before the edit: 49 added, 0 removed.

## Baseline
Not run. HEAD = 4cf4cb4 and the list of non-docs files newer than `docs/PHASE_80I1_RESULT.md`
(LastWriteTime 2026-11-19 13:03:49) was empty:

    (empty list)

## Change: storage.rules (8 lines added after line 143)

```diff
@@ -143,4 +143,12 @@ service firebase.storage {
     }
 
+    // Phase 80I1 correction (Q42): listing the calculator-photo folder of a verification. A list request is
+    // checked against a match one level below the listed folder, so deleteDraft and deleteLeftoverEvidence
+    // (listAll of templateVerifications/{verificationId}/evidence) need this match; listing evidence/{entryId}/
+    // is allowed by the read rule above. List only: no get and no write is allowed here.
+    match /templateVerifications/{verificationId}/evidence/{entryId} {
+      allow list: if request.auth != null;
+    }
+
     // Default: deny everything else
     match /{allPaths=**} {
```

(Diff taken with `git diff --no-index` against a copy made before the edit: exactly these 8 added lines, nothing removed.)

## storage.rules after
- md5 `2758CC5A6A456C6C6FDB29734690598F`, 158 lines, 0 CR bytes (line endings kept).
- `git diff --numstat HEAD -- storage.rules`: 57 added, 0 removed (49 + 8).

## Final checks
- `npx vitest run --reporter=dot`: 307 test files passed, 5578 tests passed, 0 failed, exit 0
  (duration 346 s; the stderr lines printed are the expected `RecordNotCommittableError` logs of phase49f2EmptyDirection).
- `npx tsc --noEmit`: exit 0.
- `npm run build`: not run (not required; storage.rules is not part of the build).

## Not done (as instructed)
- Nothing deployed, no firebase command run. firestore.rules, source files and tests unchanged.
- The rule is NOT verified live: no emulator or deployment was used. The claim that listing `evidence/` needs a
  match at `evidence/{entryId}` rests on the Firebase docs as the prompt reads them; the live check is Done-when 3.

## Anything in the prompt that was wrong
Nothing found. All stated facts (md5, line counts, 184 status lines, HEAD, worktrees, empty baseline list,
8-line diff, 158 lines, 57/0 numstat) matched.

## Next (owner, Done-when 3)
1. `firebase deploy --only storage` (PowerShell, one target).
2. Paste the latest Storage ruleset so the planner can md5-check it against the repo (expected md5 of the file: 2758CC5A6A456C6C6FDB29734690598F).
3. Dev server: Create verification draft -> Delete draft: the page should return to "Create verification draft" with no red sentence.
