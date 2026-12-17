# Phase 98B2b — Installer: "Update program files", "Check deploy" / "Deploy", report script without .git

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to three Python files with 79 existing unit tests, plus one TypeScript script that the SCS hosting deploy also
runs. The hard parts: (1) the report script must give the SAME output as today when .git exists, and a clear report
when it does not; (2) "Update program files" overwrites files in a lab folder and must never touch the lab's own files
or delete anything; (3) the deploy steps must resume correctly and restart after a program update. STOP (do not work
around) if: the Firebase CLI cannot deploy without an interactive question that the installer cannot answer safely;
any step would need to write to `scs-lims` or to the main folder's `.env` / `.firebaserc`; an existing test must change.

## Context for a fresh session
Series status: `docs/PHASE_98B2A_STATUS.md` (rulings 1-8, B1-B10, R1-R8, and D1-D3 + layout for this phase).
Previous RESULT: `docs/completed/PHASE_98B2A_RESULT.md` (sections 0, 7, 8, 10). 98B1 RESULT: `docs/completed/PHASE_98B1_RESULT.md`.

Verified facts (read by the planner 2026-12-14):
- `firebase.json`: hosting predeploy = `npm test`, `npx tsx scripts/writePlatformValidationReport.ts`, `npm run build`;
  functions predeploy `npm --prefix "$RESOURCE_DIR" run build`; targets firestore (rules + indexes), storage,
  functions (source `functions`, codebase `default`), hosting (`dist`).
- `package.json:9` `test` = `vitest run --reporter=default --reporter=json --outputFile.json=./test-results/vitest-report.json`.
- `scripts/writePlatformValidationReport.ts` (168 lines): `git()` :29-31 (execSync, throws when there is no .git);
  local mode reads `git rev-parse HEAD` / `--abbrev-ref HEAD` :72-73 and `git status --porcelain` :91;
  `DEPLOY_TARGET_LABEL` :92-97; output file name :151-157; "must be committed" reminder :160-165.
  A lab copy has no .git (98B1 RESULT), so today a hosting deploy from a lab folder fails at :72.
- Lab `docs/INSTALL_RECORD.md` is written by `render_install_record` (installer/installer_core.py:450-500) with lines
  `- Source branch: <branch>`, `- Source HEAD: <sha>`, and a section "## Copied files not committed at the source HEAD (N)".
  98B2a appends "## Install (Phase 98B2a)" (`render_install_section` :816).
- `installer_core.py`: exclusion rules `EXCLUDED_TOP_DIRS` / `EXCLUDED_NAMES` / patterns :56-59, `_exclusion_reason` :248
  (drops `.env*` except `.env.example`), `files_to_copy` :267, `copy_tree` :516 (refuses an existing target — not usable
  for an update), `read_lab_folder` :586, install state :573-720. `parse_install_state` :644 REFUSES any key other than
  projectId / firstWriteAt / steps(emailTest, secret, data) — do not add deploy fields to install-state.json.
- `lims_installer.py`: `MAIN_DIR` :55, `INSTALL_RECORD` :57, `CLI_ENV_DROP` :62, `run()` :95 (default timeout 180 s,
  captured output), `Checker.tools` :209, `git()` :278, `plan_copy` :288 (uses `git ls-files -c -o --exclude-standard -z`
  and `files_to_copy`), `secret_cli_env` :321 (`FIREBASE_DEBUG_PATH=\\.\NUL`, no DEBUG), `read_secret_state` :339,
  `InstallChecker` :415, `run_install` :554, `InstallerWindow` :665 (minsize 860x600 :669), `build_install_section` :719,
  `pump` :906, `set_busy` :928. 98B2a RESULT §6: window 688x691 on a 1280x800 screen.
- All 10 exported functions (`functions/src/index.ts:14-21`) are v2 callables, `region: 'asia-southeast1'`,
  `invoker: 'public'`; no event triggers; none sets `serviceAccount` (grep). `pingFunctions` (`functions/src/ping.ts`)
  throws `unauthenticated` without auth. The public-invoker binding is a post-create IAM step of firebase-tools; when it
  is missing Google Frontend answers 403, when present an unauthenticated POST `{"data":{}}` to
  `https://asia-southeast1-<project>.cloudfunctions.net/pingFunctions` answers 401
  (`docs/completed/PHASE_35C_RESULT.md` §8.5-8.7, curl at :108).
- E-mail-code sign-in: `functions/src/loginCode.ts:260` `createCustomToken` needs `iam.serviceAccounts.signBlob`; the fix
  is "Service Account Token Creator" for the functions' runtime account on itself; 2nd-gen functions use the default
  Compute Engine service account (`docs/completed/PHASE_75_RESULT.md` U4 :70-86, steps :292-312; if it still fails,
  the IAM Service Account Credentials API must be enabled).
- Test project `test-installer-53592`, lab folder `C:\Users\seela\Desktop\LIMS-testlab\LIMS-testlab`: 98B2a install done
  (98B2a RESULT §10). Its scripts/ are the pre-98B2b copy.

Owner rulings for this phase (STATUS D1-D3, layout):
- D1 NEW action "Update program files": copy the program from the main folder into an EXISTING lab folder; never
  `.env*`, `.firebaserc`, `install-state.json`, the new deploy state file, `docs/INSTALL_RECORD.md`; record it in
  INSTALL_RECORD.md. Never delete — files only in the lab folder are listed, not removed.
- D2 Deploy step by step with resume: npm ci (lab root), npm ci (lab functions), functions, Firestore rules + indexes,
  Storage rules, hosting; each step recorded; a program update makes every step pending again.
- D3 After deploy: HTTP probe of the callable door (401 = open PASS, 403 = closed FAIL with steps); signBlob: the window
  shows click-by-click Cloud Console steps for Token Creator; proof is the owner's real sign-in (not checked by code).
- Layout: the window becomes three tabs (ttk.Notebook): "Create lab folder", "Install", "Update & Deploy". Existing
  sections move into tabs unchanged in behaviour.
- R2 (98B2): the report script works without .git, taking the source commit from docs/INSTALL_RECORD.md.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_98B2B_PROMPT_UPDATE_DEPLOY.md — this file
  - docs/completed/PHASE_98B2A_RESULT.md sections 0, 7, 8 — what the installer does today
  - scripts/writePlatformValidationReport.ts — whole file (168 lines)
  - installer/installer_core.py :35-80, :248-306, :450-572, :573-720, :816-875
  - installer/lims_installer.py :55-130, :153-330, :415-665 (skim), :665-960 (window)
  - installer/test_installer_core.py — only the class list and the first test class, for the test style
  - src/services/__tests__/phase98b2aLabSeed.test.ts :1-30 — how a src test imports from scripts/

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). The worktree
.claude/worktrees/phase-75-email-code-login-5aad3b exists and is left alone (RULE 6). Expected branch:
feature/trace-ui at 53b74df.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_98B2A_RESULT.md — final 363 files / 6623 tests, 0 failed, tsc exit 0;
python unittest 79 run, 0 failed.

    $since = (Get-Item docs\completed\PHASE_98B2A_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suites now; the baseline is the counts above (say so
and show the empty list). Otherwise report the list, then run npx vitest run, npx tsc --noEmit and the unittest
command once and record those counts as the baseline.

## Task 1 — GATE: report script without .git (nothing else starts until this passes)
a) New file scripts/platformValidationSource.ts — pure, no side effects at import:
   readSourceInfo(root, runGit) -> { mode: 'git', sha, branch, dirty } | { mode: 'lab-copy', sha, branch,
   uncommittedCount, recordPath } | throws Error with a readable message.
   - If runGit succeeds (root is a git work tree): exactly today's values (rev-parse HEAD, --abbrev-ref HEAD,
     status --porcelain non-empty = dirty).
   - Else, if <root>/docs/INSTALL_RECORD.md exists: sha/branch = the LAST "- Source HEAD: " / "- Source branch: "
     line in it (a later "Program update" section, Task 2, wins over the first); sha must be 40 hex characters,
     else throw; uncommittedCount = the N of the LAST "not committed at the source HEAD (N)" heading.
   - Else throw "No .git and no docs/INSTALL_RECORD.md - cannot name the program version." (fail closed: no report,
     so the hosting predeploy stops).
b) Edit scripts/writePlatformValidationReport.ts to use it, targeted edits only:
   - git mode: every output line and the file name byte-for-byte as today.
   - lab-copy mode: a first line "**LAB COPY DEPLOY** - this report was generated by a predeploy hook in a lab
     folder made by the LIMS installer (no git).", then Commit SHA / Branch from the record, "Working tree:
     LAB COPY (<N> files were not committed at the source HEAD when the program was copied - see
     docs/INSTALL_RECORD.md)", Deploy target, Machine, User as today; file name as today with the record's sha;
     the closing reminder says the report is a quality record to keep in the lab folder (no git commit line).
   - CI mode unchanged.
c) New test src/services/__tests__/phase98b2bPlatformValidationSource.test.ts (temp folders, injected runGit):
   git mode values; lab-copy with one record; record with a later update section (last wins); bad sha; no record.
d) End-to-end proof in a scratch folder under %TEMP% (no .git): copy the two scripts into <tmp>/scripts, write a
   minimal package.json ({"version":"0.0.0"}), test-results/vitest-report.json (a tiny valid object) and a
   docs/INSTALL_RECORD.md made by render_install_record-style lines; run npx tsx <tmp>/scripts/writePlatformValidationReport.ts
   from the main folder; show the report text. Then the same proof for git mode WITHOUT writing into the main
   folder: `git init` a second scratch folder, commit once, run there, show the text, and diff its line structure
   against today's code run in the same scratch folder (copy the ORIGINAL script from `git show HEAD:scripts/
   writePlatformValidationReport.ts` into a third scratch folder). Only the date/time values may differ.
   Do NOT run the script in the main folder (it would write into docs/validation-reports/).
Gate passes when c) passes and d) shows both outputs as described.

## Task 2 — "Update program files" (installer_core.py + lims_installer.py)
- core: plan_update(main_dir, lab_folder, listed_paths) using files_to_copy's rules plus a PROTECTED set that is
  never written: any `.env*` (except .env.example), `.firebaserc`, `install-state.json`, `deploy-state.json`,
  `docs/INSTALL_RECORD.md`, anything under `node_modules/`, `dist/`, `functions/node_modules/`, `functions/lib/`.
  Result: new files, changed files (content differs, compared byte by byte), unchanged count, lab-only files (exist
  in the lab folder, not in the listed source; scan skips node_modules, dist, functions/lib, test-results, .firebase).
- core: apply_update(...) writes each new/changed file through `<file>.tmp` + os.replace, never deletes; stops at the
  first error and names the file (files already written stay written; a re-run continues).
- record: append "## Program update (Phase 98B2b)" to the lab's docs/INSTALL_RECORD.md with Date-time, Source folder,
  `- Source branch: `, `- Source HEAD: ` (same line format as render_install_record), counts, and
  "## Copied files not committed at the source HEAD (N)" list for this update (heading text identical to :488-489
  so Task 1 reads the last one), and the lab-only list. Appended only after every file was written.
- window: in "Update & Deploy": Lab folder (Browse) + "Check update" (read-only, shows the plan counts and lab-only
  list) + "Update program files" (confirmation dialog with the counts; disabled until Check update passed for the
  same folder). The lab folder is validated with read_lab_folder (refuses scs-lims; main folder refused).
- tests (appended classes only): protected names never in the plan; content compare; lab-only listed not deleted;
  record section format readable by the Task 1 parser rules (last Source HEAD wins); re-run after a mid-way stop.

## Task 3 — Deploy core (installer_core.py)
- New state file deploy-state.json in the lab folder (same .tmp + os.replace writing as write_install_state :709):
  { projectId, programStamp, steps: { npmRoot, npmFunctions, functions, firestore, storage, hosting, door } } with
  ISO times or null; strict parse like parse_install_state (unknown keys refused, other project refused).
  programStamp = the LAST "- Source HEAD: " value + "@" + the Date-time of the record section it came from.
  If the lab record's current stamp differs from the file's: every step is pending again (state replaced by a new
  one, said in the window).
- door_verdict(status_code, body) -> PASS for 401 (or a JSON error status UNAUTHENTICATED), FAIL "door closed" for 403,
  FAIL "unexpected" otherwise (show code + first 200 chars).
- token_creator_steps(project_id, service_account) -> the click-by-click English text: console.cloud.google.com ->
  select the project -> IAM & Admin -> Service Accounts -> click <service_account> -> "Principals with access" ->
  "Grant access" -> New principals: <service_account> -> Role "Service Account Token Creator" -> Save; then: if
  sign-in still says auth/insufficient-permission, APIs & Services -> enable "IAM Service Account Credentials API".
  (SA-level grant, same scope as the gcloud command at docs/completed/PHASE_75_RESULT.md:300.)
  The default Compute Engine account is `<project number>-compute@developer.gserviceaccount.com` — UNVERIFIED:
  confirm from the installed firebase-tools source / Firebase docs, and where the project number comes from
  (e.g. projects:list JSON field, or the web app id's middle number) before relying on it; report what you used.
- tests for all of the above (appended classes only).

## Task 4 — Check deploy / Deploy (lims_installer.py) + tabs
- Window: ttk.Notebook with tabs "Create lab folder", "Install", "Update & Deploy". Move the existing frames into
  their tabs; no behaviour change; the window must fit a 1280x800 screen (report the requested size).
- "Check deploy" (read-only apart from what the Firebase CLI itself enables, as in 98B2a finding 1), one PASS/FAIL line
  each, stop at first FAIL: 1 lab folder + key file same project (never scs-lims); 2 install done (install-state.json
  steps.data recorded) and the secret present (read_secret_state); 3 tools (reuse Checker.tools); 4 the lab's
  scripts/writePlatformValidationReport.ts and scripts/platformValidationSource.ts are identical to the main folder's,
  else FAIL "run Update program files first"; 5 the lab record gives a valid programStamp; 6 Storage bucket exists —
  method UNVERIFIED: find a read-only way (e.g. firebase-admin with the key, bucket from the lab .env
  VITE_FIREBASE_STORAGE_BUCKET); if none is reliable, say "not checked" (not PASS) and print the console steps
  (Build -> Storage -> Get started); 7 deploy-state: which steps are done / pending.
- "Deploy" (confirmation dialog listing the pending steps and the project id): runs only the pending steps in
  order, records each step's time on success, stops at the first failure showing the last 30 output lines:
    npmRoot      npm ci            (cwd lab folder)
    npmFunctions npm ci            (cwd lab folder\functions)
    functions    firebase deploy --only functions --project <id> --non-interactive
    firestore    firebase deploy --only firestore:rules,firestore:indexes --project <id> --non-interactive
    storage      firebase deploy --only storage --project <id> --non-interactive
    hosting      firebase deploy --only hosting --project <id> --non-interactive
                 (env adds DEPLOY_TARGET_LABEL="live: <id> (LIMS installer)")
    door         POST {"data":{}} to https://asia-southeast1-<id>.cloudfunctions.net/pingFunctions (urllib, 30 s)
  then always print token_creator_steps and the site URL https://<id>.web.app.
  Every CLI call uses secret_cli_env() (no firebase-debug.log) with CLI_ENV_DROP removed and cwd = the lab folder;
  timeouts: npm ci 20 min each, functions 30 min, firestore/storage 10 min, hosting 60 min (it runs the whole test
  suite). Show "running <step> (started hh:mm)" while a step runs; the window stays responsive (existing pump).
- UNVERIFIED, find out from the installed firebase-tools (15.37.0) source before coding, and report with file:line:
  (a) whether a first functions deploy with --non-interactive stops on the container-image cleanup-policy question,
  and what flag answers it (if only --force: STOP and report — --force also deletes functions missing from source);
  (b) whether hosting needs a default site created first on a new project; (c) the exact text when Storage was
  never set up. Put the answers into the step's FAIL text so the owner knows what to click.
- tests: step order, resume (done steps skipped), stamp change resets, failure stops and records nothing for the
  failed step, door verdicts, command lines contain --project <id> and never scs-lims, no "--force", no "--debug".

## Task 5 — Final checks
    python -B -m unittest discover -s installer -p "test_*.py"
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always; it covers no scripts/ file — also type-check the two scripts and the new test
                         with the separate command of 98B2a RESULT §6)
    npm run build       (not required — no app source file is edited and nothing in the app imports the changed
                         files; the only new src/ file is a test)
Read only each run's summary and exit code. If anything fails, list the failing files, run each alone once, and
report both results. Do not change them.
    git grep --untracked -n -e "scs-lims" -e "--force" -e "--debug" -- installer scripts/platformValidationSource.ts
(report every hit and why it is allowed; scs-lims may appear only as REFUSED_PROJECT and in refusal tests).

## Task 6 — Report
Write docs/PHASE_98B2B_RESULT.md containing: findings first (every fact in this prompt that proved wrong, with the
evidence); pre-work output with HEAD; baseline (carried with the empty list, or run); Task 1 gate result and the
two scratch-folder report texts (lab-copy and git mode) with the line-structure comparison; answers to the
UNVERIFIED items with file:line in firebase-tools; final counts of all checks; files created/changed with line
counts and md5; the window's requested size; and "Owner's test steps" for test-installer-53592 in this order:
Check update -> Update program files -> Check deploy -> Deploy -> (if door FAIL, what to do) -> set Token Creator
using the window's steps -> sign in at https://test-installer-53592.web.app with seela.him@gmail.com by e-mail code.

## Constraints
  - Touch ONLY: scripts/writePlatformValidationReport.ts, scripts/platformValidationSource.ts (new),
    src/services/__tests__/phase98b2bPlatformValidationSource.test.ts (new), installer/installer_core.py,
    installer/lims_installer.py, installer/test_installer_core.py, docs/PHASE_98B2B_RESULT.md, and scratch folders
    under %TEMP%. Anything else, stop and ask.
  - Do NOT run firebase deploy, npm ci in any lab folder, the installer's Update/Install/Deploy against any real
    folder or project, or anything that contacts a Firebase / Google Cloud project. The owner runs the test.
  - Never write the main folder's .env / .firebaserc; never touch scs-lims; never delete a file (Update included).
  - Do NOT modify existing tests (the 79 unittest tests and every vitest file). New test classes are appended only.
  - Do NOT add dependencies (Python standard library; node packages already present).
  - Do NOT change firebase.json, package.json, functions/, src/ app code, .github/.
  - No --force and no --debug in any CLI call. No gcloud.
  - Do not commit in the project repository (the scratch git repository of Task 1 d is allowed).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows: Task 1 gate passed before other work; unittest (79 old unchanged + new) 0 failed; vitest whole suite
   0 failed; tsc 0; separate type-check of the scripts 0; the two scratch report texts as described.
2. Owner on LIMS-testlab: Check update → Update program files PASS; the lab's INSTALL_RECORD.md ends with one
   "## Program update (Phase 98B2b)" section; .env / .firebaserc / install-state.json of the lab unchanged.
3. Owner: Check deploy all PASS (Storage may say "not checked" only if the RESULT shows no reliable read-only way);
   Deploy: npmRoot … hosting PASS, door PASS (401); pressing Deploy again → every step "already done".
4. Planner Chrome check: https://test-installer-53592.web.app shows the LIMS sign-in page (read only).
5. Owner: after setting Token Creator from the window's steps, requests a code with seela.him@gmail.com, the e-mail
   arrives from scs.lims1@gmail.com, sign-in succeeds, and the admin menus (Settings, Users & Roles) are visible.
6. Planner on disk: a new report in the lab's docs/validation-reports/ named with the record's sha and starting with
   "LAB COPY DEPLOY"; main folder .firebaserc md5 026ff94f7d19ed8f9c8b40c1506660ae and .env date unchanged; no
   firebase-debug.log in the main or lab folder.
