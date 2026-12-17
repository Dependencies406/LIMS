# Phase 98B3 — Installer "Sender e-mail" tab: change the sender Gmail address and/or its App Password

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to two installer files with existing callers and 118 unit tests, plus one new Admin SDK helper that writes
to a lab's live database. The hard part is order and failure: a test e-mail must pass before anything is stored,
the secret's new version only reaches the functions after they are redeployed, and the three earlier tabs must
behave exactly as before. Stop (do not work around) if: an existing test would have to change; firebase-tools,
under `--non-interactive`, redeploys, disables or destroys anything by itself in `functions:secrets:set`; a
partial `--only functions:<a>,functions:<b>` deploy would delete or change any other function; or anything in this
prompt turns out to be false.

## Context for a fresh session
Series status: `docs/PHASE_98B2B_STATUS.md` (rulings 8, B1-B10, R1-R8, D1-D3, L1; 98B3 INTERROGATE section at the end).
Previous RESULT: `docs/completed/PHASE_98B2B_RESULT.md` — final vitest 364 files / 6632 tests, 0 failed (:278);
unittest 118 run, 0 failed (:276); tsc exit 0 (:279). HEAD 53b74df, branch feature/trace-ui.

Verified facts (read 2026-12-14 by the planner):
- `functions/src/updateEmailSettings.ts:83-114` — a NEW sender is saved only after a test e-mail FROM it is sent with
  the server's `GMAIL_APP_PASSWORD` (`functions/src/sendEmail.ts:63-66`). So the app's Sender E-mail Save can never move
  to another Gmail address while the secret still holds the old address's App Password.
- Functions that bind the secret (`secrets: [gmailAppPassword]`): `requestLoginCode` (`functions/src/loginCode.ts:133,137`),
  `sendTestEmail` (`sendTestEmail.ts:41`), `updateEmailSettings` (`updateEmailSettings.ts:45`). `verifyLoginCode`
  (`loginCode.ts:222`) does not. All exported at `functions/src/index.ts:14-21`.
- A function keeps the secret version it was deployed with; a new version reaches it only after a redeploy
  (firebase-tools issue #6905 and Firebase docs; not yet seen in this project — the owner test proves it).
- `system/emailSettings` fields read by the server: only `senderEmail`, `systemName`
  (`functions/src/emailSettingsRules.ts:67-74`, normalizers :36, :52). The app (`src/services/emailService.ts`,
  `src/components/EmailSettingsModal.tsx`, `src/pages/SettingsPage.tsx`) does not read `updatedBy` / `lastTestedAt`
  (grep, empty). 98B2a writes `updatedBy: 'installer'` (`scripts/installer/labSeed.ts:29,252`).
- Installer pieces to REUSE, unchanged in behaviour:
  `installer/lims_installer.py` — `secret_cli_env` :337 (debug log to the null device, :80-87), `firebase_secret` :345
  (`--non-interactive --json`), `read_secret_state` :355, `set_secret` :361 (value on stdin only), `run_seed` :376 (helper
  call pattern: key PATH in GOOGLE_APPLICATION_CREDENTIALS, GOOGLE_CLOUD_PROJECT/GCLOUD_PROJECT dropped, cwd MAIN_DIR,
  JSON on stdin), `send_test_email` :389 (its text names "the first administrator" — do NOT change it; see Task 3),
  `run_cli` :804, `DeployChecker` :838-973 (lab_folder :852, install_done :864, cli :876, deploy_state :941),
  `run_deploy.cli_step` :1016-1030 (cleanup-policy retry), tabs :1088-1095.
  `installer/installer_core.py` — `REFUSED_PROJECT` :41, `read_lab_folder` :592 (refuses the main folder and scs-lims),
  `normalize_app_password` :622, `secret_state` :791, `append_text_lf` :871, `normalize_email` :889, `scrub_secret` :957,
  `DEPLOY_STEPS` :979, `FUNCTIONS_REGION` :980, `CLEANUP_POLICY_*` :984-986, `DEPLOY_TIMEOUTS` :987,
  `program_stamp` :1213 (stamp = last "- Source HEAD: " line + its section's Date-time), `read_program_stamp` :1238,
  `read_deploy_state` :1301, `reconcile_deploy_state` :1323, `pending_steps` :1341, `deploy_command` :1346.
- Helper pattern to copy: `scripts/installer/seedLab.ts` (one `finish()` printer :61, refusals before `initializeApp`,
  exit codes, ONE JSON line on stdout). Helper tests live in `src/` (vite.config.ts:39 includes only
  `src/**/*.{test,spec}.{ts,tsx}`; 98B2a: `src/services/__tests__/phase98b2aLabSeed.test.ts`).
- md5 now: installer_core.py f29621d26263e0307ded4857f0be0f4b, lims_installer.py d7a3628907778d7082241d548bdc6f0e,
  test_installer_core.py 98f007a9ebb32676b1638e4e25340d67.

Owner rulings (2026-12-14, chat "เริ่ม 98B3"):
- S1 One action covers both: new Gmail address + its App Password, OR same address + new App Password.
- S2 The installer does all of it: test e-mail -> new secret version -> redeploy the three e-mail functions -> write
  the new sender to `system/emailSettings` (only when the address changes; system name kept).
- S3 scs-lims stays refused (ruling 6). Lab folders only.
- S4 Owner test: test-installer-53592 with scs.lims1@gmail.com + a NEW App Password (address-change path proven by
  tests only).

Problem: today a lab cannot change its Gmail App Password or sender address after install (Install refuses a live
lab — 98B2a finding 8 — and the app cannot write the secret).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_98B3_PROMPT_CHANGE_SENDER.md — this file
  - installer/installer_core.py and installer/lims_installer.py — only the anchors listed in this file's Context
  - scripts/installer/seedLab.ts and scripts/installer/labSeed.ts — helper pattern, INSTALLER_ACTOR
  - functions/src/emailSettingsRules.ts — EMAIL_SETTINGS_DOC, parseEmailSettings, normalizeSenderEmail
  - src/services/__tests__/phase98b2aLabSeed.test.ts — test pattern for a helper
  - the firebase-tools sources named in Task 1 (installed CLI, read only)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected branch: feature/trace-ui at 53b74df.
Two worktrees are expected (main + .claude/worktrees/phase-75-email-code-login-5aad3b) — leave phase-75 alone.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_98B2B_RESULT.md — final 364 files / 6632 tests, 0 failed, tsc exit 0;
unittest 118 run, 0 failed.

    $since = (Get-Item docs\completed\PHASE_98B2B_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD = 53b74df AND the list is empty: do NOT run the suites now; the baseline is the previous RESULT's counts
(show the empty list). Otherwise report the list, then run npx vitest run, npx tsc --noEmit and the unittest command
once and record those counts as the baseline.

## Task 1 — GATE: firebase-tools facts (read only; nothing else starts until this is written into the RESULT)
Find the installed Firebase CLI (`firebase --version`, then its lib/ folder) and answer, with file:line:
  a) `functions:secrets:set` under `--non-interactive`: does it redeploy, prune, disable or destroy anything when
     deployed functions use an older version? What does it print? (98B2a ran it before any function existed.)
  b) `firebase deploy --only functions:requestLoginCode,functions:sendTestEmail,functions:updateEmailSettings`:
     is this the selector syntax of this version (codebase "default")? Does it leave every other function untouched
     (no delete prompt, no deletion)?
  c) Does a functions deploy itself destroy or disable old secret versions?
STOP and report if (a) or (c) touches anything, or if (b) would affect another function.

## Task 2 — new helper scripts/installer/setSenderEmail.ts (+ test)
Same shape as seedLab.ts: usage
  '<{"senderEmail":"..."}>' | npx tsx scripts/installer/setSenderEmail.ts --project <id> [--write]
  - Refusals BEFORE initializeApp: usage errors, key unreadable, project "scs-lims", --project differs from the key's
    project_id, GOOGLE_CLOUD_PROJECT / GCLOUD_PROJECT set. Input: exactly one field senderEmail, normalized with
    normalizeSenderEmail (import from functions/src/emailSettingsRules.ts, as labSeed.ts:20 does).
  - Reads EMAIL_SETTINGS_DOC. Missing or invalid (parseEmailSettings) -> refuse, nothing written.
  - Plan (no --write): reports current senderEmail, systemName and "same" | "change".
  - --write: "same" -> writes nothing. "change" -> ONE update() of senderEmail, updatedAt (server time),
    updatedBy "installer" (reuse INSTALLER_ACTOR), lastTestedAt (server time), with precondition
    lastUpdateTime = the read's updateTime (fails rather than overwrite a concurrent app edit). systemName untouched.
    Then read again and require senderEmail = the new value.
  - ONE JSON line on stdout via one finish(); exit codes documented in the header like seedLab.ts:27-28.
  - Never prints key contents. Never deletes.
Test: src/services/__tests__/phase98b3SetSenderEmail.test.ts — pure parts (input check, plan same/change, the
update payload) without a live Firestore.

## Task 3 — installer_core.py additions (new functions only; existing functions unchanged)
  - e-mail-functions deploy command: args firebase deploy --only <the three selectors from Task 1b> --project <id>
    --non-interactive, cwd = lab folder, timeout = DEPLOY_TIMEOUTS["functions"]; refuses scs-lims (validate first).
    Never --force / --debug.
  - "deploy complete" judge: from read_deploy_state + read_program_stamp + reconcile_deploy_state: PASS only when
    how == "same" and pending_steps == []; otherwise a message telling the owner to run Deploy first.
  - judge for the helper output (like judge_seed :741).
  - render of a record section titled "## Sender e-mail change (Phase 98B3)": Date-time, project id, old sender,
    new sender (or "unchanged - App Password only"), secret version detail, the three functions deployed, database
    written yes/no. It must NOT contain a "- Source HEAD: " line, so program_stamp() of the record is unchanged
    (prove it in a test). Never receives the App Password.
  - the test e-mail text for this action (new function or new text constant; the existing send_test_email text for
    Install stays byte-for-byte as it is).
  - old-password revoke steps text: where in the old sender's Google Account to delete the old App Password, with
    the warning that it must NOT be revoked while another LIMS (e.g. SCS) still uses that address.

## Task 4 — lims_installer.py: fourth tab "Sender e-mail" (existing tabs unchanged)
Fields: Lab folder, Service-account key file, New sender Gmail address, Gmail App Password (masked), Send test
e-mail to. Buttons: "Check" (read only) then "Change sender e-mail" (enabled only after every Check line passes;
any field change disables it again). Same PASS/FAIL/INFO output style and threading as the other tabs.
Check lines, stop at the first FAIL:
  1. Lab folder and key file — same project, never scs-lims (reuse DeployChecker.lab_folder logic)
  2. Install done and Gmail secret present (versions listed) (reuse install_done)
  3. Node, npm, Firebase CLI, login, project access (reuse cli)
  4. Deploy complete — same program as the last deploy, pending: none (Task 3 judge)
  5. Current e-mail settings (helper, plan): current sender, system name, "address change" or "App Password only"
  6. Inputs valid: new sender (normalize_email), recipient e-mail, App Password (normalize_app_password)
"Change sender e-mail" — confirm dialog stating the 3-5 minute e-mail outage, then, stopping at the first failure:
  a. re-check: lab/key project, program stamp and deploy state unchanged since Check
  b. test e-mail from the new sender with the typed App Password to the recipient — failure: "Nothing was stored"
  c. set_secret (existing), then read_secret_state: one more version than at Check, else FAIL
  d. deploy the three e-mail functions (Task 3 command via run_cli; the cleanup-policy retry as in cli_step)
  e. address change only: helper --write; App Password only: "database unchanged"
  f. append the record section to the lab's docs/INSTALL_RECORD.md (append_text_lf)
  g. print the revoke steps (Task 3) and: "Check in the app: Settings > Send Test Email, then sign in by e-mail code."
deploy-state.json and install-state.json are NOT written by this tab. Every CLI call uses secret_cli_env (no
firebase-debug.log anywhere). Every error text passes scrub_secret. No resume file: pressing the button again
repeats a..g (one more secret version) — say so in the window's help line.

## Task 5 — Tests (installer/test_installer_core.py: append a "Phase 98B3" block before the main guard)
Cover: deploy-complete judge (new / reset / pending / same+none), the deploy command (selectors, --project,
--non-interactive, refuses scs-lims, no --force/--debug), helper-output judge, record section (no Source HEAD line,
program_stamp unchanged after append, no password even when passed nearby), test-e-mail text, revoke text,
scrub of the password in any failure message, and a flow test with fakes proving: test e-mail failure -> no
set_secret / deploy / helper / record calls; set_secret failure -> no deploy; deploy failure -> no helper write;
App Password only -> helper --write not called. Existing tests: not one line changed (prove it: the file's lines
before the new block + the main guard have md5 98f007a9ebb32676b1638e4e25340d67's content — same method as
98B2b's RESULT).

## Task 6 — Final checks
    python -B -m unittest discover -s installer -p "test_*.py"
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always; it covers no scripts/ file)
    separate type-check of setSenderEmail.ts and its test (same flags as 98B2b RESULT :280)
    npm run build       (NOT required — no app source edited; the new helper and test are imported by nothing in the app)
Read only each run's summary and exit code. If anything fails, list the failing files, run each alone once, report
both results; do not change them.

## Task 7 — Report: docs/PHASE_98B3_RESULT.md
Pre-work output with HEAD; baseline (carried with the empty list, or run); Task 1 answers with file:line; files
changed/added with md5; the existing-test proof; final counts (unittest, vitest, tsc, separate type-check, build not
run + reason); the window's Check lines and button text as built; anything in this prompt found false; and a
"For the owner's test" list (Done-when 2) in plain steps.

## Constraints
  - Touch ONLY: installer/installer_core.py, installer/lims_installer.py, installer/test_installer_core.py, new
    scripts/installer/setSenderEmail.ts, new src/services/__tests__/phase98b3SetSenderEmail.test.ts,
    docs/PHASE_98B3_RESULT.md. Anything else, stop and ask.
  - No change in functions/ or src/ (apart from the new test), firebase.json, firestore.rules, package files.
  - Do NOT modify existing tests. Do NOT change behaviour of the Create / Install / Update & Deploy tabs.
  - Do NOT add dependencies. Do NOT run the installer against any Firebase project, and never against scs-lims.
  - Never destroy, disable or prune secret versions. Never deploy anything but the three e-mail functions.
  - The App Password never goes into a file, an argument list, a log, the record, or an error text.
  - No commit. No deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Planner VERIFY of `docs/PHASE_98B3_RESULT.md` passes: pre-work, Task 1 answers with anchors, only the named files
   changed, existing tests unchanged (md5 proof), unittest / vitest / tsc / separate type-check pass.
2. Owner test on test-installer-53592, lab folder `Desktop\LIMS-testlab\LIMS-testlab` (do NOT press "Update program
   files" before this test — it would make every deploy step pending and the tab would refuse):
   a. Make a NEW App Password for scs.lims1@gmail.com. Do NOT revoke the old one (scs-lims still uses it).
   b. Sender e-mail tab: Check passes 6/6 and line 5 says "App Password only".
   c. Change sender e-mail with a WRONG App Password once: FAIL at the test e-mail, "Nothing was stored"; Check again:
      line 2 shows the same number of secret versions as before.
   d. Change sender e-mail with the new App Password: all steps PASS; the test e-mail arrives; line 2 then shows one
      more version; database unchanged.
   e. Planner Chrome check on https://test-installer-53592.web.app (read only) + owner: Settings > Send Test Email
      arrives, and an e-mail-code sign-in works (owner signs in; the planner does not).
   f. Planner on disk (read only): one "## Sender e-mail change (Phase 98B3)" section in the lab's INSTALL_RECORD.md
      with no password; deploy-state.json and install-state.json unchanged; no firebase-debug.log in lab or main;
      main .firebaserc md5 026ff94f7d19ed8f9c8b40c1506660ae and .env date unchanged.
