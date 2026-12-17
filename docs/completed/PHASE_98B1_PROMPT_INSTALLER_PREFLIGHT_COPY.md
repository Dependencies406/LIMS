# Phase 98B1 — Installer: pre-flight checks and the per-lab project copy

## Model and effort
**Claude Opus 5.5 · Effort: High**
New code, but the hard part is safety, not size: the installer must never touch `scs-lims`, never write into
`C:\Users\seela\Desktop\LIMS-New`, and never proceed on a Firebase project that already holds users or data.
Those failures are silent until a production lab is damaged, so effort stays High.
STOP (do not work around) if: Python 3 with tkinter is missing; the Firebase CLI is missing; any command in Task 1
prints something that contradicts this prompt; anything would write to a Firebase project.

## Context for a fresh session
Series status and owner rulings: `docs/PHASE_98A2_STATUS.md`, section "Owner rulings — 2026-12-13" (rulings 1-8).
Previous RESULT: `docs/completed/PHASE_98A2_RESULT.md` (final 362 files / 6602 tests / 0 failed, tsc 0, HEAD 53b74df).

98B is split (owner, 2026-12-14): **98B1** = installer window + read-only pre-flight checks + per-lab folder copy with
its own `.env` / `.firebaserc` (nothing written to any Firebase project); **98B2** = the real install (Gmail App
Password secret, sender e-mail, deploy, first admin + roles, lab data, Job numbering, two Google Cloud permission
checks); **98B3** = "change sender e-mail" action.

Owner decisions for the installer (2026-12-14, planner chat "เริ่ม 98B"):
- D1 Window language: English. Python + tkinter, standard library only (no pip installs).
- D2 Copy version: the copy takes the main folder AS IT IS (committed and uncommitted work) and writes an install
  record naming the source commit and the files that were not committed. The installer never commits.
- D3 Tested first on a NEW test Firebase project the owner creates (e.g. `lims-test-lab`), never on `scs-lims` or a
  customer's project.
- D4 (for 98B2, listed so 98B1 does not pre-empt it) first admin signs in by e-mail code; Job number start is typed in
  the installer; yearly reset is a choice (default on); certificate side = company abbreviation only; the two Google
  Cloud permissions are checked and explained, the owner clicks them himself.

Verified facts (read by the planner 2026-12-14, read only):
- `.firebaserc:3` default project is `scs-lims`. The installer must never write this file in the main folder.
- `.gitignore:2` `client_secret*.json`, `:31` `.env`, `:48` `Backup-API-Gdrive-Key/`, `:49` `*service-account*.json`,
  `:59` `LIMS-New-Backup/`, `:60` `Excel Master/` — ignored, so `git ls-files -c -o --exclude-standard` does not list them.
- Tracked items that must NOT go into a lab copy: `.github/` (2 workflow files; `firebase-hosting-merge.yml:43` and
  `firebase-hosting-pull-request.yml:44` say `projectId: scs-lims`), `LIMS-Note.txt` (`:3` names the scs-lims key file),
  `serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json` (a backup of live SCS data), `.claude/`, `.agents/`,
  `Claude outputs/` (local tooling).
- `vite.config.ts:7-14` requires six keys (API_KEY, AUTH_DOMAIN, PROJECT_ID, STORAGE_BUCKET, MESSAGING_SENDER_ID,
  APP_ID, each prefixed `VITE_FIREBASE_`); `:23` stops dev/build with "Missing in .env: ...".
  `src/config/firebase.ts:25-30`: MEASUREMENT_ID and DATABASE_URL are optional.
  `.env.example:5-13` lists all nine keys; `VITE_APP_URL` (`:13`, form `https://<project>.web.app`) is used only by the
  `.github` workflows (git grep), not by `src/`.
- `package.json:55` firebase-admin ^14.3.0, `:58` tsx ^4.23.1. `firebase-tools` is NOT in package.json — the CLI is a
  global install on the owner's PC (unverified — Task 1 confirms).
- `scripts/seedEmailSettings.ts:60-71` reads `project_id` from the key named by `GOOGLE_APPLICATION_CREDENTIALS`;
  `:91-94` `initializeApp({ credential: applicationDefault(), projectId })`; `:32-33` the modular firebase-admin API
  is required (the namespaced API breaks on firebase-admin 14). Copy that pattern.
- npm test and `npx tsc --noEmit` cover `src/` only; files in `installer/` and `scripts/` are invisible to both.

The problem: a new lab today needs a hand-made copy of the project, a hand-written `.env` / `.firebaserc`, and nothing
stops a copy from pointing at `scs-lims` or at a project that already has data. 98B1 builds the guarded first half.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_98B1_PROMPT_INSTALLER_PREFLIGHT_COPY.md — this file
  - docs/PHASE_98A2_STATUS.md — ONLY the section "Owner rulings — 2026-12-13" (installer rulings 1-8)
  - scripts/seedEmailSettings.ts:30-100 — key-file and firebase-admin pattern to copy
  - vite.config.ts:5-25 and src/config/firebase.ts:18-31 — which .env keys are required/optional
  - .env.example — key names and value forms
Do NOT open .env, any key file, or LIMS-Note.txt. Do NOT survey the codebase; this prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at 53b74df (the owner may have committed since — report the real HEAD; a different HEAD is not a
stop by itself). Leave the worktree .claude/worktrees/phase-75-email-code-login-5aad3b alone.
Work ONLY in the local folder C:\Users\seela\Desktop\LIMS-New. Never GitHub, never a cloud copy. Do not commit.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_98A2_RESULT.md — final 362 files / 6602 tests, 0 failed, tsc exit 0.
Planner check 2026-12-14: no file outside docs/ newer than that RESULT.

    $since = (Get-Item docs\completed\PHASE_98A2_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is 53b74df AND the list is empty: do NOT run the suite now; carry the 98A2 counts and show the empty list.
Otherwise (e.g. the owner committed): report HEAD and the list, run npx vitest run and npx tsc --noEmit once, and
record those as the baseline.

## Task 1 — Gate: the tools on this PC (read only; nothing else starts until this is reported)
Run and record the exact output (shortened only where long):
    python --version ; py -3 --version
    python -c "import tkinter, sys; print(sys.version); print(tkinter.TkVersion)"
    node --version ; npm --version
    firebase --version
    firebase login:list
    firebase apps:sdkconfig --help
    firebase apps:list --help
    (git ls-files -c -o --exclude-standard | Measure-Object).Count
STOP and report if: no Python 3.10+ with tkinter, or no `firebase` command. Installing either is the owner's
decision. Record in the RESULT: the Python launcher that works (python or py -3), and the exact CLI forms that give
machine-readable output for (a) the list of Web apps of a project and (b) one Web app's SDK config (expected:
the global `--json` flag; unverified). Do NOT run firebase use, firebase login, apps:create or anything that changes
CLI state or a project. Do not run apps:list / apps:sdkconfig against any real project in this session.

## Task 2 — installer/installer_core.py + installer/test_installer_core.py (pure logic, gate for Tasks 3-4)
Standard library only, no tkinter import, no network. Functions (names may differ; behaviour may not):
  a. validate_lab_name(name): ^[A-Za-z0-9][A-Za-z0-9-]{1,19}$, and "new" (any case) refused.
  b. refuse_project(project_id): refused when trimmed, lower-cased id == "scs-lims". Also refused when empty.
  c. read_key_file(path): parse JSON; require type == "service_account", non-empty project_id and client_email;
     return project_id only. Never log or return private_key.
  d. target_folder(main_dir, parent_dir, lab): parent/LIMS-<lab>; refused when it exists, when
     parent/LIMS-<lab>.incomplete exists, when it resolves inside main_dir, or when main_dir resolves inside it.
  e. files_to_copy(paths): from `git ls-files -c -o --exclude-standard -z` output; drop paths that do not exist;
     drop top-level .github/, .claude/, .agents/, "Claude outputs/", installer/, LIMS-Note.txt,
     serial-bracket-fix-backup-*.json, .firebaserc, and any .env* except .env.example; drop (and report) any path
     whose name contains "service-account" or "client_secret" even if git listed it.
  f. render_env(sdk, project_id): the six required VITE_FIREBASE_* keys (refuse if any is empty, or if the SDK
     config's projectId != project_id), MEASUREMENT_ID and DATABASE_URL only when present,
     VITE_APP_URL=https://<project_id>.web.app. UTF-8 without BOM, LF line ends.
  g. render_firebaserc(project_id): {"projects": {"default": "<project_id>"}}, 2-space JSON, trailing newline.
  h. verdict(check_json): from the Task 3 helper output — pass only when firestore == "ok", authHasUsers is false
     and topCollections is empty; otherwise a plain-English reason (has users / has data: <names> / no Firestore
     database / error text).
  i. render_install_record(...): Markdown for <copy>/docs/INSTALL_RECORD.md — date-time (+07:00), lab name,
     project id, copy folder, source folder, source branch + HEAD, the copied paths that `git status --porcelain`
     shows as modified or untracked, the excluded paths, Python/Node/npm/firebase CLI versions, key file PATH only.
  j. copy_tree(main_dir, target, paths): copy into <target>.incomplete, then rename to <target>. On any error stop
     and leave the .incomplete folder in place (report it; never delete anything).
Tests (unittest, temp folders only): every refusal in a-d and f, including "SCS-LIMS" / " scs-lims " / a key whose
project_id is scs-lims; files_to_copy exclusions; .env has no BOM, LF only, optional keys omitted when empty;
verdict for each failing case; copy_tree success and the .incomplete-on-failure case.
Run: <launcher> -m unittest discover -s installer -p "test_*.py" -v. Nothing else starts until it passes.

## Task 3 — scripts/installer/checkTargetProject.ts (read only)
Usage: $env:GOOGLE_APPLICATION_CREDENTIALS="<key>"; npx tsx scripts/installer/checkTargetProject.ts
  - Read project_id from the key (seedEmailSettings.ts:60-71 pattern). If it is scs-lims (any case/spaces): print
    {"error":"refused: scs-lims"} and exit 1 BEFORE initializeApp — no network.
  - Otherwise, modular API: getAuth().listUsers(1) -> authHasUsers; getFirestore().listCollections() -> up to 10
    names. A Firestore failure gives firestore "error" + message (the "no database" error code is unverified — do not
    guess it, pass the message through). Print ONE line of JSON:
    {"projectId":..., "authHasUsers":..., "firestore":"ok"|"error", "firestoreError":..., "topCollections":[...]}
  - No writes of any kind. Exit 2 with a usage line when the env var is missing.
Prove two cases only, with a FAKE key file in your temp folder (fields type/project_id/client_email, dummy
private_key): project_id "scs-lims" -> refused, exit 1; env var unset -> usage, exit 2. Do not run it against any
real project.

## Task 4 — installer/lims_installer.py (tkinter window, English)
Main folder = the parent of installer/. Fields: Lab short name; Parent folder (Browse, default = parent of the main
folder); Service-account key file (Browse). Buttons: "Check" and "Create lab folder" (disabled until every check
passes for the current inputs; any edit disables it again).
"Check" runs, in order, and shows one line per check (PASS / FAIL + reason in plain English):
  1. lab name; 2. key file + project id shown; scs-lims refusal; 3. target folder rules;
  4. node / npm / firebase found; Firebase CLI logged in; the project appears in the CLI's project list;
  5. exactly one Web app in the project, SDK config read (Task 1 forms); 6. the helper (Task 3) verdict.
  Stop at the first FAIL. On a FAIL caused by a missing console step, the message names the step: create the
  Firestore database (location asia-southeast1, same region as the Cloud Functions), register a Web app,
  download a service-account key, add your Google account to the project.
"Create lab folder": copy (Task 2 j), then write .env, .firebaserc and docs/INSTALL_RECORD.md INSIDE the copy only;
show the folder path. Nothing is written to the main folder or to Firebase. Windows: call npx / firebase through
their .cmd shims or shell; never pass the key's contents on a command line.
Launch: <launcher> installer\lims_installer.py from the main folder. Start it once to prove the window opens
(record that it did), then close it; do not press Create.

## Task 5 — Final checks
    <launcher> -m unittest discover -s installer -p "test_*.py"   (count, failures)
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    npm run build       (NOT required — no existing source file is edited and nothing in the app imports the new files)
Read only each run's summary. If anything fails, list the failing files, run each alone once, report both. Do not
change them.

## Task 6 — Report
Write docs/PHASE_98B1_RESULT.md containing: pre-work output with HEAD; baseline (carried with the empty list, or run);
Task 1 outputs and the recorded CLI forms; the files created (full list, line counts); unittest count/result; the two
Task 3 proof runs (command + output + exit code); that the window opened; final vitest/tsc counts; build not run and
why; `git status --short | Measure-Object` before and after; any fact in this prompt you found wrong.

## Constraints
  - Create ONLY: installer/installer_core.py, installer/test_installer_core.py, installer/lims_installer.py,
    scripts/installer/checkTargetProject.ts, docs/PHASE_98B1_RESULT.md. Edit no existing file. Anything else, stop and ask.
  - Do NOT modify existing tests. Do NOT add dependencies (npm or pip).
  - Do NOT write to any Firebase project, run firebase deploy/use/login/apps:create, set secrets, or read a real key.
  - Do NOT create LIMS-* folders on the Desktop or anywhere outside your temp test folders.
  - Do NOT touch .env, .firebaserc, .github, LIMS-Note.txt or the phase-75 worktree. Do not commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows: unittest all pass (refusals included), the two helper proofs (scs-lims refused before any network,
   usage on missing key), vitest/tsc equal to the baseline, only the five named files created.
2. Owner run on the TEST project (he first creates it in the Firebase console: project, Blaze, Firestore database in
   asia-southeast1, one Web app, a service-account key): every check shows PASS and `LIMS-<lab>` appears with
   `.firebaserc` default = the test project and `docs/INSTALL_RECORD.md`.
3. Planner check on disk (read only): main-folder `.env` / `.firebaserc` md5 unchanged; the copy holds no `.github`,
   `LIMS-Note.txt`, serial backup file or key file; its `.env` has the six required keys for the test project.
