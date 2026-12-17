# Phase 98B1 correction — RESULT: the project-check helper stops where it says it stops

Date: 2026-12-14 · Model: Claude Opus 5.5 · Folder: `C:\Users\seela\Desktop\LIMS-New` only · Nothing committed.
No real key was read; nothing ran against a real Firebase project (fake keys only, every run with `HTTPS_PROXY` /
`HTTP_PROXY` = the dead port `http://127.0.0.1:9`).

## Summary
| Item | Result |
|---|---|
| Files edited | `scripts/installer/checkTargetProject.ts` (117 → 131 lines), `installer/lims_installer.py` (460 → 480), `installer/test_installer_core.py` (new tests only, 467 → 510) |
| File created | `docs/PHASE_98B1_CORRECTION_RESULT.md` (this file) |
| Helper | `main()` returns one outcome; `finish()` is the only place that prints and exits. Refusals return before `initializeApp`; the Authentication error returns before `listCollections` |
| Proofs a-d | a: 1 line, exit 1, `initializeApp` not called · b: usage, exit 2 · c: 1 line, exit 3, `listCollections` not called · d: tsc exit 0 |
| Installer | a non-zero helper exit is now always a FAIL (`judge_helper`) |
| unittest | **44 run, 0 failed** (40 old + 4 new) |
| vitest | **362 files / 6602 tests passed, 0 failed** (= baseline) |
| tsc --noEmit | exit 0 |
| npm run build | not run (no app source edited; nothing in the app imports these files) |
| `git status --short` count | 100 before → 101 after (only this RESULT is a new line; the edited files sit in the already-untracked `installer/` and `scripts/installer/`) |

**The 98B1 RESULT was wrong** where it says the scs-lims refusal happens "before `initializeApp`". In the 98B1 code
`printAndExit` returned, so `initializeApp` and `listUsers` still ran after the refusal line, racing the exit. The
98B1 proof only checked the printed line and exit code. With the dead proxy and a dummy key, nothing could reach
Google, so the race stayed invisible. This correction proves the order with a call spy (below), not only by the
output. `docs/PHASE_98B1_RESULT.md` itself was not edited (constraint).

## Pre-work (CLAUDE.md RULE 3/4/8)
```
git branch --show-current -> feature/trace-ui
git rev-parse --short HEAD -> 53b74df
git worktree list -> C:/Users/seela/Desktop/LIMS-New                                                    53b74df [feature/trace-ui]
                     C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)
git status --short | Measure-Object -> 100   (98B1's 99 + this correction prompt file)
node.exe processes:
  3860  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
  23632 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
  18784 / 4336   npx -y @modelcontextprotocol/server-pdf --stdio (tooling)
  14944 / 10592  C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js --stdio (tooling)
```
Dev server runs from the main folder. Nothing runs from `LIMS-New-Backup`. Phase-75 worktree left alone.

## Baseline
```
$since = 12/14/2026 10:01:12   (docs\PHASE_98B1_RESULT.md)
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | (newer than $since)  ->  (empty)
```
HEAD 53b74df and the list is empty, so I carried the counts: 362 files / 6602 tests / 0 failed, tsc 0.

## Task 1 — diff of `scripts/installer/checkTargetProject.ts`
(The file is untracked, so this is `git diff --no-index` against a copy saved before editing.)
```diff
@@ -8,7 +8,7 @@
  * Prints ONE line of JSON on stdout:
  *   {"projectId":..., "authHasUsers":true|false, "firestore":"ok"|"error",
  *    "firestoreError":string|null, "topCollections":[up to 10 names]}
- * or {"error":"..."} when the check cannot run.
+ * or {"error":"..."} when the check cannot run. (Usage case: stderr only.)
  *
  * Exit codes: 0 check done (read the JSON) · 1 refused / key unreadable ·
  *             2 usage (GOOGLE_APPLICATION_CREDENTIALS not set) · 3 check failed.
@@ -30,10 +30,27 @@ const MAX_COLLECTIONS = 10;
 const USAGE =
   'Usage: $env:GOOGLE_APPLICATION_CREDENTIALS="<key file>"; npx tsx scripts/installer/checkTargetProject.ts';
 
-function printAndExit(payload: Record<string, unknown>, code: number): never {
-  process.stdout.write(`${JSON.stringify(payload)}\n`, () => process.exit(code));
-  // process.exit runs in the write callback; keep TypeScript's `never` honest.
-  return undefined as never;
+/**
+ * What main() decided. main() RETURNS an outcome at every stop and prints
+ * nothing itself; finish() is the only place that writes stdout and exits, so
+ * no statement of main() can run after an answer is printed.
+ */
+type Outcome =
+  | { kind: 'usage' }
+  | { kind: 'answer'; code: 0 | 1 | 3; payload: Record<string, unknown> };
+
+function answer(code: 0 | 1 | 3, payload: Record<string, unknown>): Outcome {
+  return { kind: 'answer', code, payload };
+}
+
+function finish(outcome: Outcome): void {
+  if (outcome.kind === 'usage') {
+    console.error(USAGE);
+    process.exit(2);
+  }
+  // Exactly one JSON line; exit only after it is flushed (firebase-admin may
+  // hold open handles that would otherwise keep the process alive).
+  process.stdout.write(`${JSON.stringify(outcome.payload)}\n`, () => process.exit(outcome.code));
 }
 
 function messageOf(err: unknown): string {
@@ -57,28 +74,28 @@ function projectIdFromKey(keyPath: string): string | undefined {
   }
 }
 
-async function main(): Promise<void> {
+async function main(): Promise<Outcome> {
   const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
   if (!keyPath) {
-    console.error(USAGE);
-    process.exit(2);
+    return { kind: 'usage' };
   }
 
   const projectId = projectIdFromKey(keyPath);
   if (projectId === undefined) {
-    printAndExit({ error: 'key file unreadable or has no project_id' }, 1);
+    return answer(1, { error: 'key file unreadable or has no project_id' });
   }
   if (isRefused(projectId)) {
-    printAndExit({ error: 'refused: scs-lims' }, 1);
+    return answer(1, { error: 'refused: scs-lims' });
   }
   // firebase-admin may also read these; they must agree with the key.
   for (const name of ['GOOGLE_CLOUD_PROJECT', 'GCLOUD_PROJECT'] as const) {
     const value = process.env[name];
     if (value && (isRefused(value) || value.trim() !== projectId)) {
-      printAndExit({ error: `refused: ${name} is set to a different project` }, 1);
+      return answer(1, { error: `refused: ${name} is set to a different project` });
     }
   }
 
+  // Only reached when every refusal above has passed.
   if (!getApps().length) {
     initializeApp({ credential: applicationDefault(), projectId });
   }
@@ -88,14 +105,11 @@ async function main(): Promise<void> {
     const page = await getAuth().listUsers(1);
     authHasUsers = page.users.length > 0;
   } catch (err) {
-    printAndExit(
-      {
-        error:
-          `Authentication could not be read: ${messageOf(err)}` +
-          ' (if Authentication is not set up yet, open Authentication in the Firebase console and click Get started)',
-      },
-      3,
-    );
+    return answer(3, {
+      error:
+        `Authentication could not be read: ${messageOf(err)}` +
+        ' (if Authentication is not set up yet, open Authentication in the Firebase console and click Get started)',
+    });
   }
 
   let firestore: 'ok' | 'error' = 'ok';
@@ -109,9 +123,9 @@ async function main(): Promise<void> {
     firestoreError = messageOf(err);
   }
 
-  printAndExit({ projectId, authHasUsers, firestore, firestoreError, topCollections }, 0);
+  return answer(0, { projectId, authHasUsers, firestore, firestoreError, topCollections });
 }
 
-main().catch((err) => {
-  printAndExit({ error: `check failed: ${messageOf(err)}` }, 3);
-});
+main()
+  .catch((err: unknown): Outcome => answer(3, { error: `check failed: ${messageOf(err)}` }))
+  .then(finish);
```

### Proofs (fake keys in the scratchpad: `type`, `project_id`, `client_email`, dummy `private_key`)
All runs: `npx.cmd tsx scripts/installer/checkTargetProject.ts`, dead proxy set. Runs a, c, x1 and x2 also had a
test-only preload (`NODE_OPTIONS=--require <scratchpad>\spy.cjs`) that writes `SPY initializeApp CALLED`,
`SPY listUsers CALLED` or `SPY listCollections CALLED` to stderr when those functions are called (plus
`SPY loaded` once per node process).

| Case | stdout (lines) | spy calls seen | exit |
|---|---|---|---|
| a. `project_id` "scs-lims" | `{"error":"refused: scs-lims"}` (1) | **none** | **1** |
| b. env var unset | (0) — stderr: `Usage: $env:GOOGLE_APPLICATION_CREDENTIALS="<key file>"; npx tsx scripts/installer/checkTargetProject.ts` | none | **2** |
| c. `project_id` "lims-fake-000000" | one line, below (1) | initializeApp, listUsers — **not** listCollections | **3** |
| x1. key with no `project_id` | `{"error":"key file unreadable or has no project_id"}` (1) | none | 1 |
| x2. key "lims-fake-000000" + `GOOGLE_CLOUD_PROJECT=other-project` | `{"error":"refused: GOOGLE_CLOUD_PROJECT is set to a different project"}` (1) | none | 1 |

Case c, run again without the spy (what the prompt asks to paste):
```
stdout (1 line): {"error":"Authentication could not be read: Credential implementation provided to initializeApp() via the \"credential\" property failed to fetch a valid Google OAuth2 access token with the following error: \"error:1E08010C:DECODER routines::unsupported\". (if Authentication is not set up yet, open Authentication in the Firebase console and click Get started)"}
stderr first line: (none — stderr empty)
exit: 3
```
`DECODER routines::unsupported` means the dummy key could not be parsed to sign a token, so no request left the PC.
Case c also checks that the spy works: there it *does* report `initializeApp` and `listUsers`.

Case b, run without the spy: stdout 0 lines; stderr is the usage line above (PowerShell 5.1 wraps it as
`npx.cmd : Usage: …` plus its NativeCommandError lines); exit 2.

d. Standalone type check, same command as the 98B1 RESULT:
```
npx tsc --noEmit --strict --module nodenext --moduleResolution nodenext --target es2022 --skipLibCheck --types node scripts/installer/checkTargetProject.ts
-> exit 0
```

## Task 2 — diff of `installer/lims_installer.py`
```diff
@@ -92,6 +92,29 @@ def first_line(text: str) -> str:
     return "(no output)"
 
 
+def judge_helper(code: int, out: str, err: str, pid: str) -> tuple[bool, str]:
+    """(passed, reason) for one run of checkTargetProject.ts.
+
+    A non-zero exit code is always a FAIL: the reason is the helper's own
+    error text when its JSON line has one, else "The project check failed
+    (exit <n>)". Only exit 0 goes on to the verdict.
+    """
+    lines = [ln for ln in out.splitlines() if ln.strip().startswith("{")]
+    if code != 0:
+        error = None
+        if lines:
+            try:
+                data = json.loads(lines[-1])
+            except json.JSONDecodeError:
+                data = None
+            if isinstance(data, dict) and isinstance(data.get("error"), str) and data["error"].strip():
+                error = data["error"].strip()
+        return False, error or f"The project check failed (exit {code})"
+    if not lines:
+        return False, f"The project check gave no answer (exit {code}): {first_line(err)}"
+    return core.verdict(lines[-1], pid)
+
+
 # ---------------------------------------------------------------- checks
 class Checker:
     """Runs the six checks for one set of inputs (in a worker thread)."""
@@ -191,10 +214,7 @@ class Checker:
         env.pop("GCLOUD_PROJECT", None)
         env["GOOGLE_APPLICATION_CREDENTIALS"] = str(Path(self.key).resolve())  # path only
         code, out, err = run([npx, "tsx", HELPER], cwd=MAIN_DIR, env=env, timeout=240)
-        lines = [ln for ln in out.splitlines() if ln.strip().startswith("{")]
-        if not lines:
-            raise CheckFailed(f"The project check gave no answer (exit {code}): {first_line(err)}")
-        ok, reason = core.verdict(lines[-1], pid)
+        ok, reason = judge_helper(code, out, err, pid)
         if not ok:
             raise CheckFailed(reason)
         return reason
```
`judge_helper` is a module-level function, so tests reach it without a window. Exit 0 → the unchanged path ("no
answer" or `core.verdict`). Non-zero → FAIL, reason = the JSON line's `error` text, else
`The project check failed (exit <n>)`.

New tests (`HelperExitCodeTests`, appended; no existing test changed): exit 0 uses the verdict / no line → "gave no
answer"; exit 1 and 3 → the helper's error text; exit 2 without stdout, non-JSON or `{oops`, blank `error` → "failed
(exit n)"; a passing JSON line with a non-zero exit (1, 3, 137) never passes — the race this correction removes. The
test module imports `lims_installer` (which imports `tkinter`) but never creates a window.

## Task 3 — final checks
```
python -B -m unittest discover -s installer -p "test_*.py"  -> Ran 44 tests, OK
npx vitest run     -> Test Files 362 passed (362) · Tests 6602 passed (6602) · Duration 569.19s · exit 0
npx tsc --noEmit   -> exit 0
npm run build      -> not run (no app source edited; nothing in the app imports these files)
```
`installer\` holds only the three .py files afterwards (no `__pycache__`).

## git status --short | Measure-Object
Before: 100. After: 101 — new line `?? docs/PHASE_98B1_CORRECTION_RESULT.md`.

## Facts in the correction prompt checked
- Confirmed: `checkTargetProject.ts` was 117 lines; `printAndExit` at :33-37 returned after scheduling the exit; the
  callers at :67-69, :71-73, :76-79 and :91-99 carried on to `initializeApp` (:82-84) and `listUsers` (:88), and
  after the Authentication error to `listCollections` (:105); `lims_installer.py:193-197` ignored the exit code and
  judged the last `{` line; `verdict` refuses a line without `authHasUsers` (installer_core.py:336-347).
- **Wrong line number:** the prompt says `:114` prints the second JSON line. The second print was the final
  `printAndExit` at **:112**; :114 was blank and `main().catch(...)` started at :115.
- **Requirement conflict, settled without changing behaviour:** "Exactly ONE JSON line on stdout in every path"
  does not fit the usage path. That path has always printed only to stderr (98B1 prompt Task 3: "Exit 2 with a usage
  line"). Proof b asks for "usage, exit 2", and the prompt also says "No other behaviour change". I kept usage as
  stderr only (0 stdout lines, exit 2) and noted it in the file's header comment. The installer always sets the
  variable, so it never reaches this path. If you want a JSON line there too, that is a one-line change.
- "the dummy key cannot sign" — confirmed (`DECODER routines::unsupported`).
