# Phase 98B2a — Installer "Install": Gmail secret, lab data, roles, first admin (no deploy)

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase writes to a real Firebase project and handles a password. The failure modes are silent: an
existing document overwritten, a password left in a file, a log or a process list, or role documents
that drift from the app's own lists so the first admin is refused by Firestore rules. The hard part is
Task 4 (the resume rules and the secret hand-off to the Firebase CLI). Stop the session, do not work
around it, if: (a) you cannot confirm from `firebase functions:secrets:set --help` (installed CLI) a way
to give the secret value without a command-line argument and without an interactive prompt that could
read it; (b) importing `src/services/roleService.ts` or `src/services/companyInfoService.ts` fails in
vitest; (c) any app source file (src/ outside the new test, functions/src/) would have to change.

## Context for a fresh session
Series status: `docs/PHASE_98B1_STATUS.md` (rulings B1-B10 and the 98B2 rulings below). Previous phase:
`docs/completed/PHASE_98B1_RESULT.md` and `docs/completed/PHASE_98B1_CORRECTION_RESULT.md`
(md5 2540b3e281e66c2faf25eb052b88fd64; final: unittest 44/44, vitest 362 files / 6602 tests, 0 failed,
tsc 0; HEAD 53b74df).

Owner rulings for 98B2 (2026-12-14, clickable choices):
- R1 A failed install resumes from the step it stopped at; existing data is never overwritten. The
  "project must be empty" rule applies only before the FIRST write.
- R2 (98B2b, not this phase) fix the Platform Validation report script for folders without .git.
- R3 The installer creates `roles/admin` and `roles/staff` with exactly the app's permission lists,
  guarded by a test that compares them with the app.
- R4 98B2 is split: 98B2a (this: secret + data, no deploy) and 98B2b (npm ci, deploy, Cloud checks).
- R5 Company Information from the installer: company name + abbreviation only.
- R6 Before the Gmail App Password is stored, ONE test e-mail is sent from the sender address to the
  first admin's address; if it fails, nothing is stored.
- R7 The real install is a NEW section of the installer window that works on an EXISTING lab folder
  (LIMS-<lab>) chosen by the owner, so it can be resumed later.
- R8 Guard against nested copies: check 3 fails when the parent folder is itself a lab folder.
- Earlier: B3 the Job starting number is typed in the installer; B5 the first admin signs in by e-mail
  code (no password is set); B6 yearly reset is a choice, default ON; B7 window text in English; never
  `scs-lims`; never write the main folder (98B1 ruling 5).

Verified facts (read 2026-12-14):
- Job numbering: doc `system/jobIdSettings` (functions/src/allocateJobNumber.ts:51) read by
  `readSettings` (:100-110): `organizationPrefix`, `jobTypePrefix` non-blank strings; `currentYear`
  integer 2000-2100; `currentSequence` integer >= 1 = the NEXT number to issue (:240); `yearlyReset`
  boolean. App validation: src/services/jobIdService.ts:112-155 (prefixes `^[A-Z0-9]+$`, <= 10 chars;
  sequence 1-999). Type `JobIdSettings` src/types/index.ts:549-555 (exactly those five fields).
  Lab year: `labYearMonth` functions/src/certificateNumberMath.ts:52 (Asia/Bangkok).
- Certificate abbreviation: `system/companyInfo.companyAbbreviation` (allocateCertificateNumber.ts:34,
  :181-184), printed as the first part of the number (certificateNumberMath.ts:136-139).
- Company info: `DEFAULT_COMPANY_INFO` src/services/companyInfoService.ts:17-38; `getCompanyInfo`
  :43-62 spreads the stored fields; the app's own save requires address/phone/e-mail
  (`validateCompanyInfo` :196-236) — the admin fills those later in Settings.
- E-mail settings: `system/emailSettings` (functions/src/emailSettingsRules.ts:15); `normalizeSenderEmail`
  :36, `normalizeSystemName` :52, `parseEmailSettings` :67-76. The seed script writes `senderEmail`,
  `systemName`, `updatedAt` (server time), `updatedBy` with `create()` (scripts/seedEmailSettings.ts:118-123).
- Gmail: functions send with nodemailer `service: 'gmail'`, `auth: { user: senderEmail, pass:
  GMAIL_APP_PASSWORD }` (functions/src/sendEmail.ts:33, :63-65).
- Roles: rules fail closed — no `roles/<role>` doc grants nothing, admin included (firestore.rules:56-66).
  `DEFAULT_ROLE_PERMISSIONS` src/services/roleService.ts:127-180; the app's own creation of the two
  built-in role docs and their fields: `initializeSystemRoles` :601-628. vitest already imports
  roleService without mocks (src/services/__tests__/roleDefaultsPhase36.test.ts:18).
- First admin: e-mail-code sign-in accepts an account only if Auth is not disabled, `users/{uid}`
  exists and `isActive` is not false (functions/src/loginCode.ts:72-76). The app's profile fields:
  src/services/userService.ts:229-240 (email, firstName, lastName, displayName, position, role,
  isActive, createdAt, updatedAt, lastLogin). Rules check `users/{uid}.role == 'admin'`.
- Installer today: installer/installer_core.py (target_folder :167-191, render_firebaserc :320,
  render_install_record :429, write_text_lf :489); installer/lims_installer.py (tool_path :60, run :67,
  cli_env :81 with CLI_ENV_DROP :44, judge_helper :95, Checker :119 with tools :175 and project_empty
  :209-220, InstallerWindow :287, start_create :422). Helper pattern: scripts/installer/checkTargetProject.ts
  (one JSON line, exit codes, key-only project id, refuse scs-lims before initializeApp).
- vitest runs only `src/**/*.{test,spec}.{ts,tsx}` (vite.config.ts:39); tsconfig includes only `src`.

The problem: after 98B1 a lab folder exists, but its Firebase project is still empty. Nobody can sign in
(no admin, no roles), no e-mail can go out (no secret, no sender), and Job / certificate numbers are not set.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_98B2A_PROMPT_INSTALL_LAB_DATA.md — this file
  - installer/installer_core.py, installer/lims_installer.py, installer/test_installer_core.py — the files you extend
  - scripts/installer/checkTargetProject.ts — the helper pattern to copy (JSON line, exit codes, key-only id)
  - functions/src/emailSettingsRules.ts :15-76 — sender/system-name rules to reuse (import, never edit)
  - functions/src/allocateJobNumber.ts :51-110 — what the Job settings must satisfy
  - src/services/roleService.ts :121-180 and :601-628 — role lists and role doc fields (the twin source)
  - src/services/companyInfoService.ts :17-62 — company doc shape
  - src/services/userService.ts :227-243 — user profile fields
  - functions/src/loginCode.ts :72-76 — what makes an account usable for e-mail-code sign-in

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at 53b74df. The worktree .claude/worktrees/phase-75-email-code-login-5aad3b
exists: leave it alone (RULE 6).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_98B1_CORRECTION_RESULT.md — final 362 files / 6602 tests, 0 failed,
tsc exit 0; unittest 44 run, 0 failed.

    $since = (Get-Item docs\completed\PHASE_98B1_CORRECTION_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals the expected value AND that list is empty: do NOT run the suite now. The baseline is the
previous RESULT's final counts; say so in the RESULT and show the empty list. Otherwise: report the list,
then run npx vitest run, npx tsc --noEmit and the unittest command (Task 5) once and record the counts.

## Task 1 — GATE: pure seed data + twin test (nothing else starts until this passes)
New file scripts/installer/labSeed.ts — PURE: no firebase-admin import, no I/O, no clock reads except
through an argument. It exports:
  a) ROLE_DOCS for 'admin' and 'staff': name, description, permissions, isSystemRole, createdBy exactly
     as initializeSystemRoles writes them (roleService.ts:606-624), with the permission arrays copied
     as literal lists (NOT imported from roleService: the helper runs under tsx, where roleService's
     firebase client import is unusable — confirm this claim by reading src/services/firebase.ts; if it
     is false, say so in the RESULT and still keep the literal lists).
  b) buildCompanyInfo(name, abbreviation): DEFAULT_COMPANY_INFO's shape (companyInfoService.ts:17-38,
     copied literally) with companyName and companyAbbreviation filled; plus updatedBy 'installer'.
  c) buildJobIdSettings(orgPrefix, typePrefix, startNumber, yearlyReset, labYear): the five fields only.
  d) buildEmailSettings(sender, systemName) using normalizeSenderEmail / normalizeSystemName
     (import from ../../functions/src/emailSettingsRules); updatedBy 'installer'.
  e) buildAdminProfile(email, firstName, lastName): the userService.ts:229-240 fields, role 'admin',
     isActive true, position '', lastLogin null, displayName "<first> <last>", email trimmed lower-case.
  f) validators for every installer input (return a readable English message or null): company name
     (non-blank, <= 100 chars, no control characters); abbreviation and both Job prefixes
     (^[A-Z0-9]+$, 1-10 chars); start number (integer 1-999); sender and admin e-mail
     (normalizeSenderEmail not null); system name (normalizeSystemName not null); first/last name
     (non-blank, <= 50, no control characters).
  g) compareDoc(existing, intended): 'missing' | 'same' | 'different', ignoring only the server-time
     fields (createdAt, updatedAt) and, for roles, nothing else. Arrays compare in order.
Server-time fields are represented by a marker the runner (Task 2) replaces with FieldValue.serverTimestamp().

New test src/services/__tests__/phase98b2aLabSeed.test.ts:
  - ROLE_DOCS.admin.permissions deep-equals DEFAULT_ROLE_PERMISSIONS.admin; staff deep-equals
    DEFAULT_ROLE_PERMISSIONS.standardUser (the twin guard, ruling R3); names/descriptions equal the
    values in initializeSystemRoles (read them from the source file text if they are not exported).
  - buildCompanyInfo keys = DEFAULT_COMPANY_INFO keys + companyAbbreviation + updatedBy (deep, nested).
  - buildJobIdSettings keys = exactly the five JobIdSettings fields; validateJobIdSettings
    (jobIdService.ts:112) returns [] for a valid build; currentSequence = the typed start number.
  - parseEmailSettings(buildEmailSettings(...)) is ok.
  - buildAdminProfile has exactly the userService fields; validators accept/refuse the edge cases
    (empty, too long, lower-case prefix, 0 and 1000 as start number, two addresses in one string).
  - compareDoc: missing / same (timestamps differ) / different (one permission removed, one changed field).
Run this file alone and report the count. Nothing else starts until it passes.

## Task 2 — Helper scripts/installer/seedLab.ts (tsx, firebase-admin modular API)
Usage: GOOGLE_APPLICATION_CREDENTIALS=<key path>; npx tsx scripts/installer/seedLab.ts --project <id>
[--write]. Inputs (no secrets) arrive as ONE JSON object on stdin: companyName, companyAbbreviation,
senderEmail, systemName, jobOrgPrefix, jobTypePrefix, jobStartNumber, yearlyReset, adminEmail,
adminFirstName, adminLastName. The Gmail App Password is never an input to this helper.
  - Project id from the key file's project_id ONLY (as checkTargetProject.ts). Refuse 'scs-lims' and
    refuse when --project differs from the key, both BEFORE initializeApp.
  - Validate every input with the Task 1 validators; labYear from labYearMonth(new Date()).
  - Items, in this write order: roles/admin, roles/staff, system/companyInfo, system/jobIdSettings,
    system/emailSettings, Auth user (by adminEmail), users/<uid>.
  - Without --write: plan only. For each item status missing | same | different (Auth user: missing if
    getUserByEmail says user-not-found; same if found and not disabled; different if disabled).
  - With --write: plan first; if ANY item is 'different', write nothing (exit 4). Otherwise write each
    'missing' item one by one with create() (Auth: createUser({ email, displayName, emailVerified:
    false }) — no password); then re-plan and require every item 'same'.
  - Output: ONE JSON line on stdout {projectId, mode, items:[{item, status, detail}], error|null}.
    Exit codes: 0 done · 1 refused/key unreadable · 2 usage/invalid input · 3 failed · 4 different found.
  - Writes nothing else; deletes nothing; never prints key contents.

## Task 3 — installer/installer_core.py (pure additions + R8 guard) and tests
  - R8: target_folder (:167) also raises InstallerError when the parent folder's name starts with
    "LIMS-" (case-insensitive) or the parent contains .firebaserc or docs/INSTALL_RECORD.md. Message
    says to choose the folder that should CONTAIN the lab folder.
  - read_lab_folder(path): requires a folder named LIMS-*, not the main folder and not inside it, with
    firebase.json, docs/INSTALL_RECORD.md and .firebaserc whose default project passes
    validate_project_id_format (refuses scs-lims). Returns the project id.
  - normalize_app_password(text): removes all whitespace; empty -> InstallerError. Never includes the
    value in any message.
  - Install state file <lab folder>/install-state.json (LF, UTF-8): {"projectId", "firstWriteAt",
    "steps": {"emailTest", "secret", "data"} each null or an ISO time}. Pure read/merge/render
    functions; a state whose projectId differs from the lab folder's -> InstallerError. NEVER holds a
    password.
  - judge_seed(code, stdout, stderr, pid) like judge_helper (lims_installer.py:95).
  - render_install_section(...): Markdown section "## Install (Phase 98B2a)" appended to
    docs/INSTALL_RECORD.md: date-time, project, company name/abbreviation, sender, system name, admin
    e-mail, Job prefixes/start/yearly reset, each item's final status, "Gmail secret: set (value not
    recorded)" or "already present, left unchanged".
  - Unit tests in installer/test_installer_core.py for all of the above, including: a parent named
    LIMS-testlab is refused; a password never appears in any InstallerError text or rendered output.

## Task 4 — installer/lims_installer.py: the "Install" section (R7)
New frame under the existing one, title "Install into an existing lab folder". Fields: Lab folder
(Browse), Service-account key file (Browse), Company name, Company abbreviation, System name, Sender
Gmail address, Gmail App Password (Entry show="*"), Admin e-mail, Admin first name, Admin last name,
Job organization prefix, Job type prefix (default CAL), Job starting number (default 1), Yearly reset
(Checkbutton, default ON). Buttons "Check install" and "Install"; Install is enabled only after Check
install passed for the CURRENT inputs (same pattern as Check / Create lab folder).
Check install (read only, worker thread, one PASS/FAIL line each, stop at first FAIL):
  1. read_lab_folder; key project_id == the lab folder's project.
  2. Inputs valid (labSeed validators via the helper's plan run, or the same rules in Python — your
     choice; the helper stays the final judge).
  3. Firebase CLI logged in and the project listed (reuse Checker.tools logic, :175).
  4. State: no install-state.json or no firstWriteAt -> run checkTargetProject.ts exactly as
     project_empty (:209-220) and require an empty project. firstWriteAt present -> skip the empty
     check and say "resuming".
  5. Secret GMAIL_APP_PASSWORD: present or absent (read only; find the exact CLI command and its output
     for "absent" from the installed CLI's --help; run the CLI in a temporary working folder, never the
     main folder, env = cli_env()). If present and the state does not record it: report "already
     present - will be left unchanged".
  6. seedLab.ts plan (no --write): any 'different' -> FAIL with the item names.
  7. App Password field required only when the secret is absent.
Install (confirmation dialog listing exactly what will be written; then in order, each a PASS/FAIL line):
  a) Before the first write: write install-state.json with projectId and firstWriteAt.
  b) If the secret is absent: send ONE test e-mail with smtplib.SMTP_SSL("smtp.gmail.com", 465), login
     (sender, password), From = "<system name>" <sender>, To = admin e-mail, plain English text. On any
     error: FAIL, store nothing, stop. Record steps.emailTest.
  c) If the secret is absent: set it with the Firebase CLI for --project <id>, giving the value ONLY by
     the non-argument, non-prompt way you confirmed (see the STOP case in "Model and effort"). Then
     check it is present. Record steps.secret. If present already: skip b and c.
  d) seedLab.ts --write; judge_seed; record steps.data.
  e) Append render_install_section to the lab folder's docs/INSTALL_RECORD.md.
Pressing Install again after success must report every step as already done and write nothing new
(the secret must not get a second version). The password lives only in the Entry widget and in the
memory of the step that uses it: never in a file, a log line, an exception message, a command-line
argument or the output pane. Nothing is written in the main folder.

## Task 5 — Final checks
    python -B -m unittest discover -s installer -p "test_*.py"   (always)
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    npm run build       (not required — no existing app source file is edited and nothing in the app
                         imports the new files; the only new src/ file is a test)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list
the failing files, run each alone once, and report both results. Do not change them.
Also: git grep -n -i "app.password\|apppassword" -- installer scripts/installer and show the hits, so the
planner can see every place the password is handled.

## Task 6 — Report
Write docs/PHASE_98B2A_RESULT.md containing: the pre-work output with HEAD and every full path; the
baseline (carried with the empty list, or run); the Task 1 gate count before Task 2 started; the exact
CLI commands found for secret present/absent and secret set, with the --help lines that prove the value
is not taken from an argument or a prompt; the helper's JSON shape and exit codes; final counts
(unittest, vitest, tsc) and that build did not run with the reason; every file created or changed;
the git grep output of Task 5; any fact in this prompt that proved wrong; and the owner's test steps
(see Done when) written step by step.

## Constraints
  - Touch ONLY: installer/installer_core.py, installer/lims_installer.py, installer/test_installer_core.py,
    and the new files scripts/installer/labSeed.ts, scripts/installer/seedLab.ts,
    src/services/__tests__/phase98b2aLabSeed.test.ts. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies (Python standard library only; node packages already present).
  - Do NOT run the installer against any Firebase project, do NOT run seedLab.ts with --write, do NOT
    set any secret, do NOT send any e-mail. The owner runs the real test.
  - Never write the main folder's .env / .firebaserc; never use scs-lims; no deploy; no npm ci; no commit;
    delete nothing.
  - No file, log or message may contain the Gmail App Password or the key file's contents.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. Planner VERIFY of `docs/PHASE_98B2A_RESULT.md` passes (pre-work, gate count, scope, no test changed,
   unittest + vitest + tsc green, the secret command proven from --help).
2. Owner test run on project test-installer-53592 with the lab folder Desktop\LIMS-testlab\LIMS-testlab:
   Check install all PASS; Install all PASS; the test e-mail arrives in the admin's inbox.
3. Planner check in the Firebase console (owner's Chrome, read only): Firestore has roles/admin,
   roles/staff, system/companyInfo, system/jobIdSettings, system/emailSettings and users/<uid> with
   role admin; Authentication lists the admin e-mail; Secret Manager shows GMAIL_APP_PASSWORD with
   one version.
4. Owner presses Check install and Install again: every step "already done"; the secret still has one
   version.
5. Planner on-disk check: install-state.json and the new INSTALL_RECORD section present; the password
   in no file of the lab folder or the main folder; main folder .firebaserc md5
   026ff94f7d19ed8f9c8b40c1506660ae and .env date unchanged.
Sign-in by e-mail code cannot be tested until the deploy in 98B2b.
