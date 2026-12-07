# Phase 91 — Result: SCS Firebase fallback removed

Date: 2026-12-07 · Branch `feature/trace-ui` · Nothing committed, deployed or pushed.

## Summary
- `src/config/firebase.ts` now reads every Firebase setting from `.env` only. No SCS value is left in `src/`.
- `vite.config.ts` stops `npm run dev` and `npm run build` with `Missing in .env: ...` when a required key is missing or empty. `npm test` skips the check.
- `.env` was **not** edited. It already held `VITE_FIREBASE_API_KEY` (see "Errors found in the prompt" #1). Owner ruling: "Skip .env, continue".
- Test counts BEFORE and AFTER differ: 2 → 7 failed, out of 6199 both times. Repeat runs show these tests fail at random with the old code too (see Task 4.1). Owner ruling: "Accept, finish 91".
- Both builds succeeded. With an empty API key the build stops with `Missing in .env: VITE_FIREBASE_API_KEY`.

No secret values appear in this file. Values are reported only as match / differ / non-empty.

## Pre-work
```
> git branch            (current)
* feature/trace-ui      (other local branches: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                         feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)

> git worktree list
C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)

> git status
217 changed/untracked entries from earlier phases (all uncommitted). .env, src/config/firebase.ts,
vite.config.ts and docs/PHASE_91_RESULT.md were all clean or absent before this phase.

> Get-CimInstance Win32_Process -Filter "Name='node.exe'"
ProcessId   : 40700
CommandLine : "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
ProcessId   : 43080
CommandLine : "node"   "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"

> netstat -ano | Select-String ":5173"
TCP    [::1]:5173    [::]:0    LISTENING    43080
```
Which folder the dev server serves: `src/modules/pdf-template-builder/previewPlaceholders.ts` exists in `C:\Users\seela\Desktop\LIMS-New` but not in `LIMS-New-Backup`. `http://localhost:5173/src/modules/pdf-template-builder/previewPlaceholders.ts` returned HTTP 200, so the server serves `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from `LIMS-New-Backup`. The leftover phase-75 worktree was not touched.

After the edits, the same dev server process (43080) reloaded the config. It serves the new `firebase.ts`: no `||` fallback, and values come from Vite's `.env` injection.

## Task 1 — gate
Steps 1, 3 and 4 were done. Step 2 (add the API key line) was skipped by owner ruling, because `.env` already had the key.

`.env` has 9 keys and no duplicates. It was last written 2026-05-18. The only `.env*` files are `.env` and `.env.example`, so the build reads its settings from `.env` alone.

| Key (line in .env) | Non-empty | Same as old fallback in firebase.ts |
|---|---|---|
| VITE_FIREBASE_API_KEY (1) | yes | match |
| VITE_FIREBASE_AUTH_DOMAIN (2) | yes | match |
| VITE_FIREBASE_PROJECT_ID (3) | yes | match |
| VITE_FIREBASE_STORAGE_BUCKET (4) | yes | match |
| VITE_FIREBASE_MESSAGING_SENDER_ID (5) | yes | match |
| VITE_FIREBASE_APP_ID (6) | yes | match |
| VITE_FIREBASE_MEASUREMENT_ID (7) | yes | match |
| VITE_FIREBASE_DATABASE_URL (8) | yes | match |
| VITE_APP_URL (9) | yes | (no fallback) |

All six required keys are present and match. Production was not running on mixed settings.

## Task 2 — fallback removed
```
> git grep -n "scs-lims" -- src
(no output, exit 1)

> $k = <API key read from .env inside PowerShell, never printed>
> git grep -n -F $k -- src
(no output, exit 1)

> Get-ChildItem src -Recurse -File | Select-String -SimpleMatch -Pattern $k      # also covers untracked files
0 matches
```
Other checks:
- `firebaseConfig` is still used only at `src/services/firebase.ts:43,48` and `src/services/userService.ts:20,286`.
- Nothing in `src/` uses `getAnalytics`, `firebase/analytics` or `firebase/database`. The only other `measurementId` is an unrelated type field in `src/modules/spreadsheet/models/SpreadsheetModel.ts:73`.

### Diff — src/config/firebase.ts (old values redacted)
```diff
@@ -1,23 +1,31 @@
 /**
  * Firebase configuration.
  *
+ * Every value comes from .env only (keys listed in .env.example). There is
+ * no built-in fallback: each lab's build must point at its own Firebase
+ * project. vite.config.ts stops `npm run dev` and `npm run build` with
+ * "Missing in .env: ..." when a required key is missing or empty.
+ *
  * Firebase web SDK config is intentionally client-side and public — it is
  * embedded in every web app built with Firebase and visible in the browser.
  * Security is enforced by Firebase Security Rules (and optionally App Check),
  * not by hiding this config.
  * See: https://firebase.google.com/docs/projects/api-keys#api-keys-for-firebase
  *
- * Env-var overrides are still supported so local dev and CI can swap projects
- * without touching source code.
+ * measurementId and databaseURL are optional: they are included only when
+ * set in .env.
  */
 export const firebaseConfig = {
-  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY             || '<old SCS value removed from this report>',
-  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN         || '<old SCS value removed from this report>',
-  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID          || '<old SCS value removed from this report>',
-  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET      || '<old SCS value removed from this report>',
-  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '<old SCS value removed from this report>',
-  appId:             import.meta.env.VITE_FIREBASE_APP_ID              || '<old SCS value removed from this report>',
-  measurementId:     import.meta.env.VITE_FIREBASE_MEASUREMENT_ID      || '<old SCS value removed from this report>',
-  databaseURL:       import.meta.env.VITE_FIREBASE_DATABASE_URL        || '<old SCS value removed from this report>',
+  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
+  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
+  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
+  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
+  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
+  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
+  ...(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
+    ? { measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID }
+    : {}),
+  ...(import.meta.env.VITE_FIREBASE_DATABASE_URL
+    ? { databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL }
+    : {}),
 };
-
```
The old values are still in git history (HEAD and earlier commits). This phase removes them from the working tree only.

## Task 3 — check in vite.config.ts
`defineConfig` now takes a function, so the check can read the mode. The returned object is the old config, one level deeper. `git diff -w --stat` shows 24 insertions and 1 deletion: the test settings are unchanged apart from indentation.

- **Skipped under Vitest:** Vitest sets `process.env.VITEST`. I proved the skip below by running a test file with the key blank.
- **Empty values count as missing:** Vite 6.4.3's `loadEnv` (`node_modules/vite/dist/node/chunks/dep-Dm0c1Wj2.js:16967-16971`) lets any `VITE_*` variable present in the process environment override `.env`, even an empty one. The check therefore treats empty or blank-only values as missing.
- No dependencies were added. `loadEnv` comes from `vite`, which is already a devDependency.

### Diff — vite.config.ts
```diff
@@ -1,29 +1,52 @@
 import { defineConfig } from 'vitest/config'
+import { loadEnv } from 'vite'
 import react from '@vitejs/plugin-react'
 
+// Firebase settings come only from .env (see src/config/firebase.ts).
+// `npm run dev` and `npm run build` stop if any of these is missing or empty.
+const REQUIRED_ENV = [
+  'VITE_FIREBASE_API_KEY',
+  'VITE_FIREBASE_AUTH_DOMAIN',
+  'VITE_FIREBASE_PROJECT_ID',
+  'VITE_FIREBASE_STORAGE_BUCKET',
+  'VITE_FIREBASE_MESSAGING_SENDER_ID',
+  'VITE_FIREBASE_APP_ID',
+]
+
 // https://vitejs.dev/config/
-export default defineConfig({
-  plugins: [react()],
-  server: {
-    port: 5173,
-    open: true
-  },
-  build: {
-    outDir: 'dist',
-    sourcemap: false,
-  },
-  test: {
-    environment: 'node',
-    include: ['src/**/*.{test,spec}.{ts,tsx}'],
-    pool: 'forks',
-    // The full suite (4,900+ tests, real jsPDF + Sarabun renders) runs every
-    // file at once; under that load a test that takes <1 s alone can pass
-    // 5 s (the default) and fail the hosting predeploy `npm test`.
-    testTimeout: 30000,
-    hookTimeout: 30000,
-    // One fork per CPU thread starves the main Vitest process, which then
-    // reports '[vitest-worker]: Timeout calling "onTaskUpdate"' errors and
-    // exits 1 even when every test passed. Half the threads avoids it.
-    maxWorkers: '50%',
-  },
+export default defineConfig(({ mode }) => {
+  // Vitest (npm test) also reads this file; it skips the check.
+  if (!process.env.VITEST) {
+    const env = loadEnv(mode, process.cwd())
+    const missing = REQUIRED_ENV.filter((key) => !env[key]?.trim())
+    if (missing.length > 0) {
+      throw new Error(`Missing in .env: ${missing.join(', ')}`)
+    }
+  }
+
+  return {
+    plugins: [react()],
+    server: {
+      port: 5173,
+      open: true
+    },
+    build: {
+      outDir: 'dist',
+      sourcemap: false,
+    },
+    test: {
+      environment: 'node',
+      include: ['src/**/*.{test,spec}.{ts,tsx}'],
+      pool: 'forks',
+      // The full suite (4,900+ tests, real jsPDF + Sarabun renders) runs every
+      // file at once; under that load a test that takes <1 s alone can pass
+      // 5 s (the default) and fail the hosting predeploy `npm test`.
+      testTimeout: 30000,
+      hookTimeout: 30000,
+      // One fork per CPU thread starves the main Vitest process, which then
+      // reports '[vitest-worker]: Timeout calling "onTaskUpdate"' errors and
+      // exits 1 even when every test passed. Half the threads avoids it.
+      maxWorkers: '50%',
+    },
+  }
 })
```

## Task 4 — proof

### 4.1 Test counts (`npm test`, full suite)
| Run | Test files | Tests | Failed tests | Unhandled errors |
|---|---|---|---|---|
| BEFORE (old code) | 2 failed / 335 passed (337) | 6197 passed / 2 failed (6199) | 89A "record list > empty lists say so"; 89B "automatic Sample for records: no jobs; …" | 2 × `[vitest-worker]: Timeout calling "onTaskUpdate"` |
| AFTER (Phase 91 code) | 5 failed / 332 passed (337) | 6192 passed / 7 failed (6199) | the 2 above + 89A "owner ruling A: a draft is evaluated…"; 89B "switching back to Existing data…"; 80I1 "3e"; 80I2B "4e"; 80I3C "a-c" (the 80I tests failed with `STACK_TRACE_ERROR`) | none |

The totals are equal (6199). The pass/fail split is not, which the prompt names as a STOP. Before reporting, I re-ran the 5 affected files on their own, with the new code and with the old code. "Old code" means a scratchpad Vitest config with the pre-Phase-91 settings, serving HEAD's `src/config/firebase.ts` (fallbacks included) through a Vite load hook. `src/` was not touched for this.

| 5-file run | Phase 91 code | Old code (HEAD firebase.ts + old config) |
|---|---|---|
| 1st | 1 failed / 89 passed (89B "switching back") | 0 failed / 90 passed |
| 2nd | 0 failed / 90 passed | 2 failed / 88 passed (89B "automatic Sample", 89B "switching back") |
| 3rd | 1 failed / 89 passed (89B "switching back") | 2 failed / 88 passed (89B "automatic Sample", 80I2B "refused Save edits keeps the edit") |

The same tests fail at random with the old code as well. None of the 5 files imports `src/config/firebase.ts` directly; the three 80I files mock `services/firebase`. On the same `.env`, the config object the app receives is unchanged: all 8 values matched the old fallbacks (Task 1), so every key and value is the same. Owner ruling: accept and finish.

The flaky 89A/89B/80I tests are a separate problem. They can also fail the hosting predeploy `npm test`.

### 4.2 `npm run build`
Exit 0, `✓ built in 58.35s`. The output includes the usual chunk-size warning and Vite's existing firebase/storage dynamic-import warning, which were not caused by this phase. The built `dist/assets/*.js` contains the API key taken from `.env` (checked by matching against the `.env` value, not printed).

### 4.3 Check firing with an empty API key (`.env` not edited)
**The prompt's literal step does not work in Windows PowerShell 5.1.** `$env:VITE_FIREBASE_API_KEY=''` deletes the variable instead of setting it empty, so the build reads the key from `.env` and succeeds:
```
> $env:VITE_FIREBASE_API_KEY=''
variable present after assignment: False
> npm run build
exit=0   ✓ built in 1m 1s
> Remove-Item Env:VITE_FIREBASE_API_KEY      (nothing to remove)
```
To pass a truly empty value, I used a scratchpad Node script. It runs `npm run build` with `{ ...process.env, VITE_FIREBASE_API_KEY: '' }` in the child environment only:
```
VITE_FIREBASE_API_KEY in child env: "" (present: true )

> lims-desktop@0.1.0 build
> vite build

failed to load config from C:\Users\seela\Desktop\LIMS-New\vite.config.ts
error during build:
Error: Missing in .env: VITE_FIREBASE_API_KEY
    at C:\Users\seela\Desktop\LIMS-New\vite.config.ts:52:13
    at loadConfigFromFile (.../node_modules/vite/dist/node/chunks/dep-Dm0c1Wj2.js:49398:64)
    ...
exit code: 1
```
The failed build did not touch `dist/` (`dist/index.html` time unchanged). The PowerShell session had no `VITE_FIREBASE_API_KEY` before or after. The `:52:13` line number refers to Vite's bundled copy of the config, not to `vite.config.ts` itself.

Vitest with the same empty key: `npx vitest run src/modules/pdf-template-builder/hooks/__tests__/useClipboard.test.ts` gave `Test Files 1 passed (1)`, `Tests 4 passed (4)` and exit 0. The check is skipped under Vitest, as required.

### 4.4 `npm run build` after removing the override
Exit 0, `✓ built in 53.19s`. The same two existing warnings appeared. PowerShell shows the reporter warning as a `NativeCommandError`, as it did in 4.2.

## Errors found in the prompt
1. **"`VITE_FIREBASE_API_KEY` is absent — production currently uses the fallback at `src/config/firebase.ts:14`" is wrong.** `.env` line 1 has the key, non-empty and matching the fallback. The file was last written 2026-05-18. Production did not depend on the fallback for any of the 8 values. Task 1 step 2 would have added a duplicate line, so it was skipped (owner ruling).
2. **Task 4 step 3 cannot work as written.** In Windows PowerShell 5.1, `$env:X=''` removes the variable, so Vite never sees an empty override and the build succeeds. A Node child process with an empty value was used instead (4.3).
3. **"Must equal BEFORE" is not reachable on this suite.** The 89A/89B/80I tests fail at random between runs, with the old code as well (4.1).
4. The fact marked "unverified" (no `getAnalytics` / Realtime Database use) held for `src/`.

## Files touched
- `src/config/firebase.ts`: edited.
- `vite.config.ts`: edited.
- `docs/PHASE_91_RESULT.md`: this file.
- `.env`: **not** edited (ruling).
- `dist/`: rebuilt by the two successful builds. It is git-ignored and nothing was deployed.
- Scratchpad only, outside the project: test logs, `run-with-empty-key.cjs`, `vitest-old-firebase.config.mjs`.

## Owner check still to do (Done-when #2)
Run `npm run dev`, log in to LIMS as usual and open a Job. I didn't log in; I only confirmed the running dev server serves the new config.
