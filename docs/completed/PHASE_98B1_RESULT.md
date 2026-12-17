# Phase 98B1 — RESULT: installer pre-flight checks and the per-lab project copy

Date: 2026-12-14 · Model: Claude Opus 5.5 · Folder: `C:\Users\seela\Desktop\LIMS-New` only · Nothing committed.
Nothing was written to any Firebase project. No `firebase use / login / deploy / apps:create` was run. No real key was
read. `.env`, `.firebaserc`, `.github`, `LIMS-Note.txt` and the phase-75 worktree were not touched.

## Summary
| Item | Result |
|---|---|
| Files created | the five named files only (list below) |
| Installer unit tests | **40 run, 0 failed** (`python -B -m unittest discover -s installer -p "test_*.py"`) |
| Helper proof: key `project_id` = `scs-lims` | `{"error":"refused: scs-lims"}`, **exit 1**, before `initializeApp` |
| Helper proof: env var unset | usage line, **exit 2** |
| Window | opened (title "LIMS lab installer - check and copy"), closed; Create not pressed |
| vitest | **362 files / 6602 tests passed, 0 failed** (= baseline) |
| tsc --noEmit | exit 0 |
| npm run build | not run (no existing file edited; nothing in the app imports the new files) |
| `git status --short` count | 96 before → 99 after (`installer/`, `scripts/installer/`, this RESULT) |

## Pre-work (CLAUDE.md RULE 3/4/8)
```
git branch            -> * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                         feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> 53b74df
git worktree list     -> C:/Users/seela/Desktop/LIMS-New                                                    53b74df [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)
git status --short | Measure-Object -> Count 96
node.exe processes:
  3860  "C:\Program Files\nodejs\node.exe" "...\npm\bin\npm-cli.js" run dev
  23632 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
  18784 / 4336 npx -y @modelcontextprotocol/server-pdf --stdio (tooling)
  14944 / 10592 C:\Users\seela\AppData\Local\npm-cache\_npx\...\server-pdf\dist\index.js --stdio (tooling)
```
Dev server runs from `C:\Users\seela\Desktop\LIMS-New\node_modules\...\vite.js` — the main folder. Nothing runs from
`LIMS-New-Backup`. The phase-75 worktree was left alone.

## Baseline
HEAD is 53b74df and the list is empty, so the suite was not run at the start; the 98A2 counts are carried
(362 files / 6602 tests / 0 failed, tsc exit 0).
```
$since = 12/13/2026 10:42:47  (docs\completed\PHASE_98A2_RESULT.md)
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | (newer than $since)  ->  (empty)
```

## Task 1 — tools on this PC (read only)
```
python --version          -> Python 3.13.14   (C:\Users\seela\AppData\Local\Microsoft\WindowsApps\...Python.3.13_qbz5n2kfra8p0\python.exe)
py -3 --version           -> Python 3.13.7    (C:\Users\seela\AppData\Local\Programs\Python\Python313\python.exe)
python -c "import tkinter, sys; ..." -> 3.13.14 (tags/v3.13.14:fd17997, Jun 10 2026, 13:03:48) [MSC v.1944 64 bit (AMD64)] / 8.6
py -3   -c "import tkinter, sys; ..." -> 3.13.7 (tags/v3.13.7:bcee1c3, Aug 14 2025, 14:15:11) [MSC v.1944 64 bit (AMD64)] / 8.6
node --version            -> v22.15.0
npm --version             -> 10.9.2
firebase --version        -> 15.37.0   (global: C:\Users\seela\AppData\Roaming\npm\firebase.cmd / .ps1)
firebase login:list       -> Logged in as <the owner's Google account>
firebase apps:sdkconfig --help -> Usage: firebase apps:sdkconfig [options] [platform] [appId]
                                  print the Google Services config of a Firebase app. [platform] can be IOS, ANDROID or WEB
                                  Options: -o, --out [file]; -h, --help
firebase apps:list --help -> Usage: firebase apps:list [options] [platform]
                             list the registered apps of a Firebase project. Optionally filter apps by [platform]: IOS, ANDROID or WEB
                             Options: -h, --help
(git ls-files -c -o --exclude-standard | Measure-Object).Count -> 1527   (1531 after this phase's 4 code files)
```
`firebase --help` (global options): `-P, --project <alias_or_project_id>`, `-j, --json  output JSON instead of text,
also triggers non-interactive mode`, `--non-interactive`.

**Launcher recorded: `python`** (both `python` and `py -3` work and have tkinter 8.6; they are two different installs).

**CLI forms recorded** (confirmed by reading the installed CLI's own code, read only — not run against any project):
- (a) Web apps of a project: `firebase apps:list WEB --project <id> --json`
  → stdout `{"status":"success","result":[{"appId":..., "displayName":..., "platform":"WEB", ...}]}`
- (b) One Web app's SDK config: `firebase apps:sdkconfig WEB <appId> --project <id> --json`
  → `{"status":"success","result":{"fileName":"firebase-js-config.json","fileContents":"<json text>","sdkConfig":{apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId, [measurementId], [databaseURL]...}}}`
- project list: `firebase projects:list --json` → `result: [{"projectId":..., ...}]`
- any failure with `--json` → `{"status":"error","error":"<message>"}`

Source lines read (firebase-tools 15.37.0, `%APPDATA%\npm\node_modules\firebase-tools\lib`): `command.js:102-140`
(the JSON wrapper), `commands/apps-sdkconfig.js` (`fileInfo.sdkConfig = configData` for WEB; returns `fileInfo`),
`commands/apps-list.js` (returns the app list), `management/apps.js:417-466`, `bin/cli.js:53-75` (with `--json` no
console logger is attached, so stdout holds only the JSON).

Two CLI facts that shaped the code (both found in the CLI source, not in the prompt):
1. **`firebase login:list --json` would print OAuth tokens** — it returns `getAllAccounts()`, whose entries are
   `{user, tokens}` (`auth.js`). The installer therefore uses the plain-text `firebase login:list` and only checks
   for "Logged in as".
2. **The CLI writes `firebase-debug.log` into the current folder** (`logger.js` `resolveLogTarget`: `process.cwd()`
   unless `FIREBASE_DEBUG_PATH`) and keeps it when the exit code is ≥ 2 (`bin/cli.js:73`) — e.g. a failed
   `apps:list` (`exit: 2`). Run from the main folder, a failed check would leave a file there. The installer runs
   every `firebase` command with a fresh temp folder as its working folder (`%TEMP%\lims-installer-*`, removed when
   empty, kept with the log otherwise and the path shown).

## Files created
| File | Lines | Purpose |
|---|---|---|
| `installer/installer_core.py` | 542 | pure logic a-j + CLI-JSON parsing; stdlib only, no tkinter, no network, no subprocess |
| `installer/test_installer_core.py` | 467 | 40 unittest tests, temp folders only |
| `installer/lims_installer.py` | 460 | tkinter window (English): Check (6 steps) and Create lab folder |
| `scripts/installer/checkTargetProject.ts` | 117 | read-only project check (firebase-admin modular API) |
| `docs/PHASE_98B1_RESULT.md` | — | this file |

No existing file was edited. No dependency was added.

### installer_core.py — behaviour
- a `validate_lab_name`: `^[A-Za-z0-9][A-Za-z0-9-]{1,19}$`; "new" refused in any case.
- b `refuse_project`: empty or trimmed lower-case `scs-lims` refused. Added `validate_project_id_format`
  (`^[a-z][a-z0-9-]{4,28}[a-z0-9]$`) and `validate_web_app_id` (`^\d+:\d+:web:[0-9a-f]+$`) because both values are
  passed to `firebase.cmd` on a command line (cmd.exe would act on `&`, `|` etc.).
- c `read_key_file`: UTF-8 (BOM allowed), ≤ 64 KB, `type == "service_account"`, non-empty `project_id` and
  `client_email`; returns `project_id` only; no message ever contains file content (tested).
- d `target_folder`: `<parent>/LIMS-<lab>`; refused when it exists (folder or file), when `…​.incomplete` exists,
  when inside the main folder, when the main folder is inside it, when the parent folder does not exist.
  Comparisons use `os.path.normcase` (Windows is case-insensitive).
- e `files_to_copy(main_dir, paths)` → `(kept, excluded, credentials)`: drops missing paths and non-files; top-level
  `.github/ .claude/ .agents/ "Claude outputs/" installer/`; `LIMS-Note.txt`, `.firebaserc`,
  `serial-bracket-fix-backup-*.json`, and `.env*` except `.env.example` at any depth (e.g. `functions/.env`);
  any path containing `service-account` / `client_secret` (any case) → dropped and reported. Added: a `.json` file
  ≤ 256 KB containing both `"private_key"` and `"client_email"` is dropped and reported as a key, whatever its name.
- f `render_env`: six required keys (missing/blank refused; SDK `projectId` must equal the key's project id),
  `MEASUREMENT_ID` / `DATABASE_URL` only when non-blank, `VITE_APP_URL=https://<id>.web.app`, one `#` comment line;
  values with control characters, quotes or `#` refused. Written by `write_text_lf`: UTF-8 without BOM, LF, never
  overwrites.
- g `render_firebaserc`: `{"projects": {"default": "<id>"}}`, 2-space JSON, trailing newline; refuses scs-lims.
- h `verdict(check_json, expected_project)`: pass only when `firestore == "ok"`, `authHasUsers is False`,
  `topCollections == []` and `projectId` is the expected one; otherwise one plain-English reason (has users / has
  data: names / no Firestore database could be read + the error text + "create … asia-southeast1" / helper error).
- i `render_install_record`: date-time in +07:00, lab, project id, copy folder, source folder, branch, full HEAD,
  copied paths that `git status --porcelain -z -uall` shows (modified/untracked), excluded paths with reasons,
  tool versions, key file PATH only.
- j `copy_tree(main_dir, target, paths, extra_files)`: copies into `<target>.incomplete`, writes `extra_files`
  (`.env`, `.firebaserc`, `docs/INSTALL_RECORD.md`) there, then renames to `<target>`. Any error → stop, leave the
  `.incomplete` folder, raise `CopyError` naming it. It deletes nothing (an extra file that would clash with a copied
  file is refused before anything is created). Writing the three files before the rename means a `LIMS-<lab>`
  folder never exists without its `.env` / `.firebaserc`.

### checkTargetProject.ts
- `GOOGLE_APPLICATION_CREDENTIALS` unset → usage line on stderr, exit 2.
- `project_id` read from the key file only. scs-lims (any case/spaces) → `{"error":"refused: scs-lims"}`, exit 1,
  before `initializeApp`. Key unreadable / no `project_id` → `{"error":...}`, exit 1.
- Also refused (exit 1): `GOOGLE_CLOUD_PROJECT` / `GCLOUD_PROJECT` set to another project than the key's (see
  "facts" below for why).
- `getAuth().listUsers(1)` → `authHasUsers`; `getFirestore().listCollections()` → up to 10 ids; a Firestore error is
  passed through as `firestore: "error"`, `firestoreError: <message>` (no error code guessed). An Authentication
  error gives `{"error":"Authentication could not be read: <message> (if Authentication is not set up yet, …)"}`,
  exit 3. One JSON line on stdout; no writes.
- Type-checked on its own: `npx tsc --noEmit --strict --module nodenext --moduleResolution nodenext --target es2022
  --skipLibCheck --types node scripts/installer/checkTargetProject.ts` → exit 0 (the project tsc does not cover `scripts/`).

### lims_installer.py — window
Fields: Lab short name; Parent folder (Browse…, default `C:\Users\seela\Desktop`); Service-account key file
(Browse…). Buttons: **Check**, **Create lab folder** (disabled until all six checks pass for the current inputs; any
edit disables it; inputs changed during a running check do not enable it).
Check (worker thread, one PASS/FAIL line each, stops at the first FAIL):
1. lab name · 2. key file → project id shown, scs-lims refused, id shape · 3. target folder rules ·
4. node, npm, npx, firebase, git found + versions; `firebase login:list` says "Logged in as"; `projects:list --json`
   contains the project (FAIL names the step: add your Google account in Project settings > Users and permissions) ·
5. `apps:list WEB --json` has exactly one Web app (FAIL names the step: register a Web app); `apps:sdkconfig WEB
   <appId> --json` read; `.env` rendered (refuses missing keys / other project) ·
6. `npx tsx scripts/installer/checkTargetProject.ts` with the key PATH in `GOOGLE_APPLICATION_CREDENTIALS`
   (cwd = main folder) → `verdict` (FAIL names: create the Firestore database in asia-southeast1).
Firebase CLI runs with `GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_CLOUD_PROJECT`, `GCLOUD_PROJECT`, `FIREBASE_TOKEN`
removed from its environment (so it uses the owner's own login) and a temp working folder. `npm`/`npx`/`firebase`
are called through their `.cmd` shims; no window flashes (`CREATE_NO_WINDOW`). The key's contents never go on a
command line.
Create: re-checks key project id and target folder; reads git (`--no-optional-locks`: `rev-parse --show-toplevel`,
`--abbrev-ref HEAD`, `HEAD`, `ls-files -c -o --exclude-standard -z`, `status --porcelain -z -uall`); asks Yes/No
with the target path and file count; `copy_tree` in a worker thread; shows the folder path and any key-like files
that were not copied. `sys.dont_write_bytecode = True` so the window leaves no `installer\__pycache__`.

## Unit tests
```
python -B -m unittest discover -s installer -p "test_*.py" -v
Ran 40 tests in 0.332s
OK
```
Covers: every refusal in a-d and f (incl. "SCS-LIMS", " scs-lims ", a key whose project_id is scs-lims / " SCS-LIMS ");
files_to_copy exclusions (incl. `functions/.env`, a renamed key found by content, a deleted path, `../`);
.env no BOM / LF only / optional keys omitted when blank; verdict for every failing case; CLI JSON parsing;
copy_tree success, `.incomplete` left on failure, second attempt refused while it exists, clash refused.
(First run: 39/40 — one test assertion expected the word "outside" where the message says "not a relative path
inside the main folder"; the test's expected text was corrected, the code was not changed.)

## Task 3 — the two helper proofs (fake key in the scratchpad: type / project_id / client_email / dummy private_key)
```
$env:GOOGLE_APPLICATION_CREDENTIALS = "<scratchpad>\98b1\fake-scs-key.json"   # project_id "scs-lims"
npx.cmd tsx scripts/installer/checkTargetProject.ts
stdout: {"error":"refused: scs-lims"}
exit: 1

Remove-Item Env:GOOGLE_APPLICATION_CREDENTIALS
npx.cmd tsx scripts/installer/checkTargetProject.ts
output: Usage: $env:GOOGLE_APPLICATION_CREDENTIALS="<key file>"; npx tsx scripts/installer/checkTargetProject.ts
exit: 2
```
Extra (same rule, no network possible): key `project_id` = `" SCS-LIMS "` with `HTTPS_PROXY`/`HTTP_PROXY` set to the
dead port `http://127.0.0.1:9` → `{"error":"refused: scs-lims"}`, exit 1. Not run against any real project.

## Task 4 — window
`Start-Process python -ArgumentList '-B','installer\lims_installer.py' -WorkingDirectory C:\Users\seela\Desktop\LIMS-New`
→ process `python3.13` pid 7896 showed the window **"LIMS lab installer - check and copy"**; closed with
`CloseMainWindow()` (exited). Create was not pressed.

Extra, headless (the window's own `Checker` class, fake keys, no UI): lab1 + scs-lims key → `PASS 1`, `FAIL 2 Refused:
"scs-lims" is the SCS production project…`; lab "new" → `FAIL 1`; lab1 + " SCS-LIMS " key → `FAIL 2`.
Subprocess calls made: **none** (steps 4-6 never reached).

Extra, copy dry run into the scratchpad only (target `<scratchpad>\98b1\LIMS-e2etest`, fake SDK values, the window's
own `plan_copy` against the real main folder — git reads only):
- 1531 listed → **1519 copied**, 12 excluded: `installer/` (3), `.agents/` (1), `.claude/` (2), `.github/` (2),
  `Claude outputs/` (1), `.firebaserc`, `LIMS-Note.txt`, `serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json`.
  Key-like files found: none. 107 copied files are modified/untracked at HEAD 53b74df (listed in the record).
- In the copy: no `.github`, `.claude`, `.agents`, `Claude outputs`, `installer`, `LIMS-Note.txt`, serial backup,
  `.git`, `node_modules`, or `*service-account*` / `*client_secret*` file. `.firebaserc` default = `lims-test-lab`.
  `.env` = comment + six required keys + `VITE_APP_URL`; BOM no; CR bytes 0. `docs/INSTALL_RECORD.md` present.
  No `.incomplete` left.
- All 1519 copied files compared by MD5 with the main folder: **0 differ**.

## Task 5 — final checks
```
python -B -m unittest discover -s installer -p "test_*.py"  -> Ran 40 tests, OK
npx vitest run     -> Test Files 362 passed (362) · Tests 6602 passed (6602) · Duration 555.51s · exit 0
npx tsc --noEmit   -> exit 0
npm run build      -> not run: no existing source file edited, nothing in the app imports installer/ or scripts/installer/
```

## git status --short | Measure-Object
Before: 96. After: 99 — the new lines are `?? installer/`, `?? scripts/installer/`, `?? docs/PHASE_98B1_RESULT.md`.
`.env` (LastWriteTime 18-May-26) and `.firebaserc` (14-Oct-25) unchanged; `git diff` on `.firebaserc .env.example
.github LIMS-Note.txt` empty.

## Facts in the prompt found wrong or incomplete
1. **`scripts/seedEmailSettings.ts:60-71` does not read `project_id` from the key first.** Lines 61-62 take
   `GOOGLE_CLOUD_PROJECT ?? GCLOUD_PROJECT` from the environment and use the key only when both are unset. Copied as
   is, the helper could report on a project other than the key's. `checkTargetProject.ts` reads the key only and
   refuses (exit 1) when either variable names a different project. (`seedEmailSettings.ts` itself was not changed.)
2. **"`firebase login:list`" is safe only in text form** — `--json` returns the stored OAuth tokens (see Task 1).
3. **"Nothing is written to the main folder" needs the CLI's working folder moved** — the Firebase CLI keeps
   `firebase-debug.log` in its working folder after an exit-2 failure (see Task 1). Handled with a temp folder.
4. **`python` and `py -3` are two different Python installs** (3.13.14 Store app / 3.13.7). Both work.
5. **`installer\__pycache__` is not git-ignored.** This session has `PYTHONDONTWRITEBYTECODE=1`, so none was made; on
   the owner's terminal a plain `python -m unittest …` would create `installer\__pycache__\` (untracked). Use
   `python -B …`; the window itself sets `sys.dont_write_bytecode`. `.gitignore` was not edited (constraint).
6. Confirmed, not wrong: `.gitignore:2,31,48,49,59,60`; `.github` = 2 workflow files with `projectId: scs-lims` at
   merge.yml:43 / pull-request.yml:44; `VITE_APP_URL` used only by `.env.example:13` and the two workflows;
   `vite.config.ts:7-14,23`; `firebase.ts:25-30`; firebase-admin 14.3.0 and tsx 4.23.1 installed; global `--json`.

## Notes for 98B2 (not acted on)
- `scripts/build_force_workbook_v2.py:429` writes `https://scs-lims.web.app` into a workbook — it is copied into
  every lab folder (the only `scs-lims` text in tracked files outside docs, `.firebaserc`, `.github`, `LIMS-Note.txt`).
- The copy has no `.git` and no `node_modules` (root or `functions/`): `npm ci` is needed in the copy before
  dev/build/deploy; git hooks (`core.hooksPath .githooks`) are not active there.
- `functions/src/sendEmail.ts` hard-coded sender (already listed in PHASE_98A2_STATUS) goes into the copy as is.
- The Authentication-not-enabled error text of `listUsers` on a brand-new project is unverified; the helper passes
  the message through with a hint. The owner's first TEST-project run will show the real text.

## Owner run (Done-when 2) — not done in this session
On the TEST project (Firebase console: project, Blaze, Firestore in asia-southeast1, one Web app, a service-account
key):
```
python -B installer\lims_installer.py
```
Fill the three fields, press Check (all six PASS), then Create lab folder.
