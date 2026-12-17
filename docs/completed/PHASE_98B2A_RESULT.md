# Phase 98B2a — RESULT: Installer "Install" (Gmail secret, lab data, roles, first admin; no deploy)

Run 2026-12-14 (+07), Claude Opus 5.5, in `C:\Users\seela\Desktop\LIMS-New`.
Prompt: `docs/PHASE_98B2A_PROMPT_INSTALL_LAB_DATA.md` (273 lines, md5 b682b71b1589e8baa41663c9e265e872 — matches
the status file). Nothing was run against any Firebase project, no secret was set, no e-mail was sent,
seedLab.ts never ran with `--write`, no deploy, no npm ci, no commit, nothing deleted.

## 0. Findings first (facts in the prompt that proved wrong or incomplete)

1. **Check 5 cannot be strictly read-only with the installed CLI (firebase-tools 15.37.0).**
   `functions:secrets:get` (and `:set`) run the before-hook `secretManager.ensureApi`
   (`lib/commands/functions-secrets-get.js`), which calls `ensureApiEnabled.ensure(...)`
   (`lib/ensureApiEnabled.js`): if the Secret Manager API is off in the project, the CLI **turns it on**
   (and fails with a Blaze-plan message on a Spark project). No data is written, but it is a project
   change during "Check install". There is no CLI command that reports the secret without this hook.
   What I did: kept the CLI command (the prompt names the CLI), and the check-5 line in the window says
   so: "5. Gmail secret GMAIL_APP_PASSWORD (the Firebase CLI turns on the Secret Manager API if it is
   off)". The module docstring says it too. **Planner/owner decision needed** if this is not acceptable.
2. **"Never in a file" was false by default for the secret set.** The CLI always writes a debug log
   (`lib/bin/cli.js:53` `useFileLogger()`, default `<cwd>/firebase-debug.log`, `lib/logger.js`
   `resolveLogTarget`), and `secretManager.addVersion` posts `{"payload":{"data":"<base64 of the value>"}}`
   without `skipLog` (`lib/gcp/secretManager.js`), so `lib/apiv2.js:451-454` logs that body. The CLI
   deletes the log at exit only when the exit code is < 2 and `DEBUG` is unset (`lib/bin/cli.js:73-74`);
   otherwise the base64 value stays on disk. Fix inside scope: every CLI call of the Install section
   runs with `FIREBASE_DEBUG_PATH=\\.\NUL` and without `DEBUG` (`secret_cli_env()` in
   lims_installer.py), never with `--debug`. Proven on this PC: `firebase login:list --debug` with
   `FIREBASE_DEBUG_PATH=\\.\NUL` → exit 0, 0 files in its working folder; the same without it → a
   `firebase-debug.log` (807 bytes) in its working folder.
3. **`npx tsc --noEmit` does not type-check any new TypeScript file.** tsconfig.json includes `src` but
   EXCLUDES `src/**/__tests__/**` and `*.test.ts`, and no app file imports `scripts/installer/*`. "tsc 0"
   therefore says nothing about them. I type-checked the three new files separately (section 6).
4. **The Task 5 `git grep` command finds nothing** (exit 1), because `installer/` and
   `scripts/installer/` are untracked (`git ls-files -- installer scripts/installer` → 0 files). The
   hits below come from the same command with `--untracked`.
5. **Company doc shape (Task 1 b / its test):** the app's own `saveCompanyInfo` writes `createdAt` and
   `updatedAt` as server time (companyInfoService.ts:79, :91). `buildCompanyInfo` therefore also carries
   both (as the SERVER_TIME marker, ignored by compareDoc). The test asserts: keys WITHOUT the two
   server-time fields = DEFAULT_COMPANY_INFO keys + companyAbbreviation + updatedBy (deep), and the
   server-time keys are exactly createdAt/updatedAt. Same for the role docs: initializeSystemRoles
   writes createdAt/updatedAt (roleService.ts:611-612, :623-624), so ROLE_DOCS carries them.
6. Line numbers that are slightly off (no effect): `currentSequence` = NEXT number is the comment at
   allocateJobNumber.ts:241 and the update at :242 (prompt: :240); `target_folder` is :167-188 before this
   phase (prompt: :167-191); the fail-closed role function is at firestore.rules:62-66 inside
   `match /customers` (repeated per collection; the prompt's :56-66 is that block).
7. Not an error, for planning: the owner's test lab folder `Desktop\LIMS-testlab\LIMS-testlab` sits
   inside a folder named `LIMS-testlab` — exactly the nesting R8 now refuses for NEW copies. The Install
   section (read_lab_folder) still accepts it, since it only requires the lab folder itself to be valid
   (unit test `test_nested_lab_folder_layout_is_readable`).
8. Not an error, for 98B2b: compareDoc counts any changed field as 'different'. After the first admin
   signs in (`lastLogin` set) or an admin edits a role or the company info, the plan says 'different'
   and Check install FAILS at step 6. That is the R1 rule (never overwrite), but it means Install cannot
   be re-run after the app is in use. Today (no deploy, nobody can sign in) it does not arise.

Confirmed claim (Task 1 a): roleService cannot be imported under tsx. `src/services/roleService.ts`
imports `./firebase`, which imports `src/config/firebase.ts`, which reads
`import.meta.env.VITE_FIREBASE_API_KEY` at module load; under tsx `import.meta.env` is undefined, so the
import throws. The permission lists in labSeed.ts are literal copies.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
Get-Location            C:\Users\seela\Desktop\LIMS-New
git branch              * feature/trace-ui   (also: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                          feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                          recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD   53b74df
git worktree list       C:/Users/seela/Desktop/LIMS-New                                                     53b74df [feature/trace-ui]
                        C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
git status              On branch feature/trace-ui, ahead of origin by 12; 34 modified + untracked (as at 98B1 close)
node.exe processes      3860  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
                        23632 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
                        32764, 7492  npx -y @modelcontextprotocol/server-pdf --stdio
                        1488, 7244   C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\...\server-pdf\dist\index.js --stdio
netstat :5173           [::1]:5173 LISTENING 23632  (vite from C:\Users\seela\Desktop\LIMS-New)
```
Nothing runs from `LIMS-New-Backup` (the folder exists inside the project; no process uses it). The
worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` was left alone (RULE 6).
Main folder fingerprints at start and end: `.firebaserc` md5 026ff94f7d19ed8f9c8b40c1506660ae;
`.env` LastWriteTime 2026-05-18 16:50:12 (both unchanged).

## 2. Baseline

`$since` = docs/completed/PHASE_98B1_CORRECTION_RESULT.md LastWriteTime 2026-12-14 10:28:59 (md5
2540b3e281e66c2faf25eb052b88fd64, as the prompt says). The changed-files list (git ls-files -m -o
--exclude-standard, docs excluded, newer than $since) was **empty** (count=0) and HEAD = 53b74df, so the
suite was not run at the start. Baseline carried from the previous RESULT: vitest 362 files / 6602 tests,
0 failed; tsc exit 0; unittest 44 run, 0 failed.

## 3. Task 1 gate (before Task 2 started)

`npx vitest run src/services/__tests__/phase98b2aLabSeed.test.ts` → **1 file passed, 21 tests passed,
0 failed**. Task 2 started only after this.

What the test guards: ROLE_DOCS.admin.permissions deep-equals DEFAULT_ROLE_PERMISSIONS.admin and
staff deep-equals .standardUser (same order; 64 and 34 entries); names/descriptions, field names,
isSystemRole, createdBy and the two serverTimestamp() fields read from the text of
initializeSystemRoles; buildCompanyInfo keys (deep); buildJobIdSettings = exactly the five fields (also
read from the JobIdSettings interface text) and validateJobIdSettings → []; parseEmailSettings ok;
buildAdminProfile = exactly the createUserProfile literal's fields; validators (empty, too long,
lower-case prefix, 0 and 1000, two addresses, control characters); compareDoc missing / same (timestamps
differ) / different (one permission removed, reordered, a changed field, an extra field).

## 4. The Firebase CLI commands for the secret (installed CLI 15.37.0, `C:\Users\seela\AppData\Roaming\npm\firebase.cmd`)

All run in a fresh temporary folder (`%TEMP%\lims-install-*`), never in the main folder, with
env = cli_env() minus DEBUG plus FIREBASE_DEBUG_PATH=\\.\NUL, and with `--non-interactive --json`.

- Present/absent: `firebase functions:secrets:get GMAIL_APP_PASSWORD --project <id> --non-interactive --json`
  - `--help`: "get metadata for secret and its versions" (lists versions and states; the value is only
    printed by `functions:secrets:access`, which the installer never runs).
  - Present = `{"status":"success","result":{"secrets":[...]}}` with at least one version in state
    ENABLED. A secret with no ENABLED version is treated as absent (Install adds one version).
  - Absent = `{"status":"error","error":"Request to https://secretmanager.googleapis.com/v1/projects/<id>/secrets/GMAIL_APP_PASSWORD/versions had HTTP Error: 404, ..."}`.
    `--help` shows no output text; the shape comes from the CLI source: JSON wrapper `lib/command.js:101-138`,
    error text `lib/responseToError.js` ("Request to " + url + " had HTTP Error: " + status + ", " + message).
    The installer accepts as "absent" only an error that contains `HTTP Error: 404` AND
    `/projects/<id>/secrets/GMAIL_APP_PASSWORD`; any other error is a FAIL.
- Set: `firebase functions:secrets:set GMAIL_APP_PASSWORD --project <id> --data-file - --non-interactive --json`,
  the value written to the CLI's stdin, which is then closed.
  - `--help` lines that prove it:
    ```
    Usage: firebase functions:secrets:set [options] <KEY>
      --data-file <dataFile>  file path from which to read secret data. Set to "-"
                              to read the secret data from stdin
    ```
    and global `--help`: `-j, --json  output JSON instead of text, also triggers non-interactive mode`,
    `--non-interactive  error out of the command instead of waiting for prompts`.
  - No prompt: `lib/utils.js readSecretValue` prompts only when `(!dataFile || dataFile === "-") &&
    tty.isatty(0)`; otherwise it reads `fs.readFileSync(0)`. The installer's stdin is a pipe. Proven on
    this PC through a `.cmd` shim built like firebase.cmd, with the installer's own `run()`:
    `{"isatty0":false,"length":24,"sameAsSent":true,"argv":["--data-file","-"]}` (a dummy value).
  - After set: the get command again must say present; only then is `steps.secret` recorded.
  - `ensureSecret` creates a missing secret with the functions-managed label; with no deployed function
    using it, the command returns before any redeploy prompt (lib/commands/functions-secrets-set.js).

## 5. Helper scripts/installer/seedLab.ts — JSON shape and exit codes

```
$env:GOOGLE_APPLICATION_CREDENTIALS="<key path>"
'<input JSON>' | npx tsx scripts/installer/seedLab.ts --project <id> [--write]
```
stdin: ONE JSON object with exactly companyName, companyAbbreviation, senderEmail, systemName,
jobOrgPrefix, jobTypePrefix, jobStartNumber, yearlyReset, adminEmail, adminFirstName, adminLastName
(any other field, e.g. a password, is refused). stdout: ONE line
`{"projectId": string|null, "mode": "plan"|"write", "items": [{"item","status","detail"}], "error": string|null}`;
status ∈ missing | same | different. Items in write order: roles/admin, roles/staff, system/companyInfo,
system/jobIdSettings, system/emailSettings, "Auth user", users/<uid> ("users/<uid>" literally while the
Auth user is missing). Exit codes: 0 done · 1 refused / key unreadable · 2 usage / invalid input ·
3 failed · 4 different found (nothing written). Writes use create() only; server-time markers become
FieldValue.serverTimestamp(); Auth: createUser({email, displayName, emailVerified:false}), no password;
after writing it plans again and requires every item 'same'. Project id from the key's project_id only;
scs-lims and a --project that differs from the key are refused before initializeApp.

Offline smoke runs (dummy key files in the scratchpad; none reached initializeApp):
```
no GOOGLE_APPLICATION_CREDENTIALS        exit=2 {"projectId":null,"mode":"plan","items":[],"error":"usage: GOOGLE_APPLICATION_CREDENTIALS is not set"}
no --project                             exit=2 ... "usage: --project <id> is required"
key project scs-lims                     exit=1 ... "refused: scs-lims"
--project other-proj vs key lims-dummy-x exit=1 ... "refused: --project other-proj is not the key's project lims-dummy-x"
unknown argument --bogus                 exit=2 ... "usage: unknown arguments: --bogus"
stdin not JSON                           exit=2 ... "invalid input: stdin is not one JSON object"
stdin with appPassword + bad values      exit=2 ... "invalid input: Unknown input fields: appPassword. Company name is empty. ..." (12 problems listed)
```

## 6. Final checks (Task 5)

| Check | Result |
|---|---|
| `python -B -m unittest discover -s installer -p "test_*.py"` | **79 run, 0 failed** (OK), exit 0 (44 existing + 35 new) |
| `npx vitest run` (whole suite) | **363 files / 6623 tests passed, 0 failed**, exit 0 |
| `npx tsc --noEmit` | **exit 0** (covers no new file — finding 3) |
| new TS files type-checked separately: `npx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --allowImportingTsExtensions --isolatedModules --types "node,vite/client" --lib "ES2022,DOM,DOM.Iterable" --jsx react-jsx scripts/installer/labSeed.ts scripts/installer/seedLab.ts src/services/__tests__/phase98b2aLabSeed.test.ts` | **exit 0** |
| `npm run build` | **not run** — no existing app source file was edited and nothing in the app imports the new files; the only new src/ file is a test (excluded from the build) |

Also checked offline (scratchpad script, nothing sent): the window builds hidden (requested size
688 × 691 on this 1280 × 800 screen; the output panes were made shorter so it fits); `send_test_email`
with a Thai system name gives `From: ระบบ LIMS <lab@gmail.com>`, the login user is the sender, the
password is not in the message; an SMTP error text containing the password is shown with `***`; a Gmail
authentication error gives the fixed English message.

`git grep -n -i "app.password\|apppassword" -- installer scripts/installer` → **no output, exit 1** (finding 4).
The same with `--untracked`:
```
installer/installer_core.py:20:Password is only ever passed to normalize_app_password, which never puts it
installer/installer_core.py:569:# None of these functions ever receives the Gmail App Password, except
installer/installer_core.py:570:# normalize_app_password, which never puts it in a message.
installer/installer_core.py:575:SECRET_NAME = "GMAIL_APP_PASSWORD"
installer/installer_core.py:615:# ------------------------------------------------------- l. App Password
installer/installer_core.py:616:def normalize_app_password(text) -> str:
installer/installer_core.py:617:    """The Gmail App Password without any whitespace (Google shows it in
installer/installer_core.py:620:        raise InstallerError("The Gmail App Password is missing.")
installer/installer_core.py:623:        raise InstallerError("The Gmail App Password is empty.")
installer/installer_core.py:786:    """(present, detail) from `firebase functions:secrets:get GMAIL_APP_PASSWORD
installer/installer_core.py:833:    receives the App Password, so it cannot contain it."""
installer/installer_core.py:908:    the yearly-reset bool). Never receives the App Password."""
installer/lims_installer.py:21:    writes, in order: <lab>\\install-state.json; if the secret GMAIL_APP_PASSWORD
installer/lims_installer.py:26:  * The Gmail App Password stays in its Entry widget and in the memory of the
installer/lims_installer.py:346:    """Store the App Password as a new version of GMAIL_APP_PASSWORD. The value
installer/lims_installer.py:383:        "App Password before the installer stores it for the LIMS.\n\n"
installer/lims_installer.py:392:            "Gmail did not accept the sender address and App Password. Check both (an App Password "
installer/lims_installer.py:393:            "is made in the sender's Google Account > Security > App passwords). Nothing was stored."
installer/lims_installer.py:418:    Holds no password: only whether the App Password field is filled.
installer/lims_installer.py:490:        return f"{detail} - Install will send one test e-mail, then store the App Password"
installer/lims_installer.py:506:            raise core.InstallerError("Type the sender's Gmail App Password (the secret is not set yet).")
installer/lims_installer.py:515:            ("5. Gmail secret GMAIL_APP_PASSWORD (the Firebase CLI turns on the Secret Manager API "
installer/lims_installer.py:518:            ("7. Gmail App Password field", self.password),
installer/lims_installer.py:602:            raise core.InstallerError("Type the sender's Gmail App Password (the secret is not set yet).")
installer/lims_installer.py:744:        ttk.Label(box, text="Gmail App Password").grid(row=r, column=0, sticky="w")
installer/lims_installer.py:847:                password = core.normalize_app_password(self.pw_entry.get())
installer/test_installer_core.py:616:class AppPasswordTests(unittest.TestCase):
installer/test_installer_core.py:618:        self.assertEqual(core.normalize_app_password(FAKE_PASSWORD), FAKE_PASSWORD_JOINED)
installer/test_installer_core.py:619:        self.assertEqual(core.normalize_app_password("\tabcd\nefgh  ijkl mnop "), FAKE_PASSWORD_JOINED)
installer/test_installer_core.py:624:                core.normalize_app_password(bad)
installer/test_installer_core.py:664:        with_password = dict(good, appPassword=FAKE_PASSWORD_JOINED)
installer/test_installer_core.py:760:               "GMAIL_APP_PASSWORD/versions had HTTP Error: 404, Secret not found")
installer/test_installer_core.py:762:        self.assertEqual(core.secret_state(out, self.PID), (False, "GMAIL_APP_PASSWORD absent"))
installer/test_installer_core.py:767:            "GMAIL_APP_PASSWORD/versions had HTTP Error: 403, Permission denied",
installer/test_installer_core.py:769:            "GMAIL_APP_PASSWORD/versions had HTTP Error: 404, Not Found",
installer/test_installer_core.py:797:                       "GMAIL_APP_PASSWORD: set (value not recorded)",
installer/test_installer_core.py:834:            lambda: core.normalize_app_password("   "),
installer/test_installer_core.py:864:        self.assertNotIn("appPassword", seed)
installer/test_installer_core.py:942:            return (True, "present") if self.secret["present"] else (False, "GMAIL_APP_PASSWORD absent")
installer/test_installer_core.py:1025:        self.assertIn("App Password", self.lines[-1][2])
scripts/installer/labSeed.ts:17: * Never holds or accepts the Gmail App Password.
scripts/installer/seedLab.ts:9: * Gmail App Password is never an input here): companyName,
```
Every line that handles the VALUE (`git grep -n -w --untracked -E "password|pw|pw_entry" -- installer/lims_installer.py`):
```
installer/lims_installer.py:345:def set_secret(work_dir: Path, pid: str, password: str) -> None:
installer/lims_installer.py:351:        input_text=password)
installer/lims_installer.py:355:        raise CheckFailed(core.scrub_secret(str(exc), password)) from None
installer/lims_installer.py:373:def send_test_email(sender: str, password: str, system_name: str, to: str) -> None:
installer/lims_installer.py:375:    reported without the password."""
installer/lims_installer.py:388:            smtp.login(sender, password)
installer/lims_installer.py:396:        detail = core.scrub_secret(f"{type(exc).__name__}: {exc}", password)
installer/lims_installer.py:418:    Holds no password: only whether the App Password field is filled.
installer/lims_installer.py:502:    def password(self):
installer/lims_installer.py:518:            ("7. Gmail App Password field", self.password),
installer/lims_installer.py:538:        lines.append(f"- {core.STATE_FILE} in the lab folder (install progress; never a password)")
installer/lims_installer.py:554:def run_install(inputs: dict, result: dict, password: str | None, report) -> bool:
installer/lims_installer.py:556:    `password` lives only in this call (and the Entry widget)."""
installer/lims_installer.py:572:            report("FAIL", title, core.scrub_secret(str(exc), password))
installer/lims_installer.py:574:        except Exception as exc:  # noqa: BLE001 - shown to the owner, password removed
installer/lims_installer.py:575:            report("FAIL", title, core.scrub_secret(f"Unexpected error: {type(exc).__name__}: {exc}", password))
installer/lims_installer.py:601:        if not password:
installer/lims_installer.py:603:        send_test_email(seed["senderEmail"], password, seed["systemName"], seed["adminEmail"])
installer/lims_installer.py:612:        set_secret(work_dir, pid, password)
installer/lims_installer.py:746:        self.pw_entry = ttk.Entry(box, show="*", width=28)
installer/lims_installer.py:747:        self.pw_entry.grid(row=r, column=1, sticky="ew", pady=2)
installer/lims_installer.py:775:            "password_given": self.pw_entry.get().strip() != "",  # never the value itself
installer/lims_installer.py:844:        password = None
installer/lims_installer.py:847:                password = core.normalize_app_password(self.pw_entry.get())
installer/lims_installer.py:854:        def work(pw=password):
installer/lims_installer.py:855:            ok = run_install(inputs, result, pw, lambda s, t, d: self.events.put(("iline", (s, t, d))))
installer/lims_installer.py:856:            pw = None  # noqa: F841 - drop the reference as soon as the steps are done
installer/lims_installer.py:859:        password = None
installer/lims_installer.py:867:            self.pw_entry.delete(0, "end")
```
Flow: Entry widget (show="*", no textvariable) → `normalize_app_password` (main thread, at Install) →
`run_install(..., password, ...)` → `send_test_email` (smtplib login only) and `set_secret` (CLI stdin
only). Every FAIL text from run_install, set_secret and send_test_email passes through `scrub_secret`
(as typed, without spaces, and base64). Check install never reads the value (only "field filled: yes/no").
On a successful Install the Entry is cleared.

## 7. Files created or changed

| File | Change | Lines (LF) | md5 |
|---|---|---|---|
| scripts/installer/labSeed.ts | new — pure seed data, validators, compareDoc | 411 | b42e040ce9a609d6e304893393a61d17 |
| scripts/installer/seedLab.ts | new — plan / write helper (tsx, firebase-admin modular) | 301 | 187ff71ee9af3e74792df65938304cd8 |
| src/services/__tests__/phase98b2aLabSeed.test.ts | new — gate / twin test (21 tests) | 289 | a9f03cd451531c8d4e4be8b97b45acb8 |
| installer/installer_core.py | R8 guard in target_folder (+ refuse_lab_folder_as_parent); new: read_lab_folder, normalize_app_password, install state (new/parse/merge/render/read/write), judge_seed, secret_state, render_install_section, install_section_present, append_text_lf, seed_input_from_fields, normalize_email, scrub_secret; docstring | 542 → 961 | 4dbfa9f8cf74aeb052125aac6f5b7073 |
| installer/lims_installer.py | run() gains input_text (stdin); new: secret_cli_env, firebase_secret, read_secret_state, set_secret, run_seed, send_test_email, InstallChecker (7 checks), install_plan_text, run_install (a–e); window: "Install into an existing lab folder" frame; set_busy/pump extended; title, minsize, output heights; docstring | 480 → 1030 | efd83951ae66203961f361b96bd7c70a |
| installer/test_installer_core.py | new test classes only, appended (existing 44 tests unchanged) | 510 → 1029 | 98672fdc7f548ea8356a0fb786c3ad1e |
| docs/PHASE_98B2A_RESULT.md | this report | | |

Nothing else in the project was written. No existing test was modified. No dependency added (Python
standard library: smtplib, ssl, email; node packages already present).
Outside the project, only my own temporary test folders in `%TEMP%` (left in place, nothing deleted):
`lims98b2a-help` (a firebase-debug.log from a `firebase help` run that exited 2), `lims98b2a-nul-33f2cb78`
(empty), `lims98b2a-nul-33f2cb78-ctl` (the control run's firebase-debug.log, login:list only),
`lims98b2a-nul2-f3b48fdd` (empty), and scratchpad files (dummy keys, a shim test). None holds a secret.

## 8. How the Install section behaves (for the owner's test)

Check install (read only, apart from finding 1; one PASS/FAIL line each, stops at the first FAIL):
1. Lab folder and key file — read_lab_folder (LIMS-*, firebase.json, docs/INSTALL_RECORD.md,
   .firebaserc default project, never scs-lims) and the key's project_id must be the same project.
2. Input values — the same rules as labSeed.ts, in Python (the helper is the final judge in step 6).
3. Node, npm, Firebase CLI, login, project access — reuses Checker.tools.
4. Install state — no install-state.json or no firstWriteAt → checkTargetProject.ts must say the project
   is empty; firstWriteAt present → "resuming", the empty check is skipped.
5. Gmail secret — present / absent; present but not recorded → "already present - will be left unchanged".
6. Lab data plan — seedLab.ts without --write; any 'different' → FAIL with the item names.
7. Gmail App Password field — required only when the secret is absent.

Install (confirmation dialog lists exactly what will be written; then each step one PASS/FAIL line):
a) install-state.json (projectId, firstWriteAt) before any other write; b) if the secret is absent: ONE
test e-mail via smtp.gmail.com:465 (SSL), From "<system name>" <sender>, To the admin; on any error
FAIL, nothing stored, stop; records steps.emailTest; c) if absent: set the secret (stdin), check it is
present, record steps.secret; d) seedLab.ts --write, judge_seed, record steps.data; e) append
"## Install (Phase 98B2a)" to the lab folder's docs/INSTALL_RECORD.md if it is not there yet.
Pressing Install again after success: a "already recorded", b "skipped - present", c "already done",
d "already done - every item already present", e "already done"; no file changes and no new secret
version (unit test `InstallFlowTests.test_first_install_then_second_writes_nothing`).
install-state.json is written only when it changes, through a .tmp file and os.replace.

## 9. Owner's test steps (Done when 2–5)

Project `test-installer-53592`, lab folder `C:\Users\seela\Desktop\LIMS-testlab\LIMS-testlab`.
Before you start: the project must be on the Blaze plan (the secret needs Secret Manager), Firestore
must exist, and Authentication must be set up (all true after the 98B1 run); create a Gmail App Password
for the sender account (Google Account > Security > 2-Step Verification > App passwords).

1. In PowerShell, in `C:\Users\seela\Desktop\LIMS-New`, run `python installer\lims_installer.py`.
2. In "Install into an existing lab folder": Lab folder → Browse → `Desktop\LIMS-testlab\LIMS-testlab`;
   Service-account key file → the test project's key file.
3. Fill in: Company name, Company abbreviation (A-Z/0-9, e.g. TST), System name, Sender Gmail address,
   Admin e-mail (where the test e-mail must arrive), Admin first/last name, Job organization prefix
   (e.g. TST), Job type prefix (CAL), Job starting number (1), Yearly reset (on), and the Gmail App
   Password.
4. Press **Check install**. Expect 7 PASS lines; step 4 says "no install yet - No users and no data";
   step 5 says "GMAIL_APP_PASSWORD absent"; step 6 lists 7 items "missing". Screenshot.
5. Press **Install**, read the dialog, press Yes. Expect a)–e) PASS. Screenshot.
6. Check the admin's inbox: the test e-mail "<System name> - LIMS installer test e-mail" from the sender.
7. Planner (read only, owner's Chrome): Firestore has roles/admin, roles/staff, system/companyInfo,
   system/jobIdSettings, system/emailSettings, users/<uid> with role admin; Authentication lists the
   admin e-mail; Secret Manager shows GMAIL_APP_PASSWORD with ONE version.
8. Press **Check install** again (all PASS; step 4 "resuming", step 5 "set earlier by this installer",
   step 6 all "same", step 7 "not needed"), then **Install** again: every step "already done" /
   "skipped". Secret Manager still shows one version.
9. Planner on disk: `LIMS-testlab\LIMS-testlab\install-state.json` exists (no password in it); the lab
   folder's docs/INSTALL_RECORD.md ends with one "## Install (Phase 98B2a)" section; search the lab
   folder and the main folder for the App Password (it must be in no file); main folder `.firebaserc`
   md5 026ff94f7d19ed8f9c8b40c1506660ae and `.env` date 2026-05-18 16:50:12 unchanged.
Sign-in by e-mail code cannot be tested until the deploy in 98B2b.

## 10. Owner's test on test-installer-53592 — result (2026-12-14, +07)

Run by the owner; checked by Claude Opus 5.5 (read only: owner's Chrome, lab folder mounted read-only,
main folder read only). Nothing was changed by the checker.

Inputs used (differ from the TST examples in section 9; accepted): Company name `SCS`, abbreviation
`SCS`, System name `Test`, sender `scs.lims1@gmail.com`, admin `seela.him@gmail.com` (Sila Sobaeam),
Job prefixes `SCS` / `CAL`, starting number 1, yearly reset on.

| Step (section 9) | Result |
|---|---|
| 4. Check install (first) | PASS 7/7 — step 4 "no install yet - No users and no data", step 5 "GMAIL_APP_PASSWORD absent", step 6 all 7 items "missing". Owner screenshot. |
| 5. Install (first) | PASS a)–e): a) install-state.json first write 2026-12-14T14:27:35+07:00; b) test e-mail sent scs.lims1@gmail.com → seela.him@gmail.com; c) secret set, 1 enabled version; d) 7 lab data items written; e) INSTALL_RECORD.md section added. Owner screenshot. |
| 6. Test e-mail | Owner confirmed it arrived in the admin inbox. |
| 7. Firebase (read only, Chrome) | Authentication: 1 user `seela.him@gmail.com`, UID `96FHH2GPLGWPPvdjlgphBWWXyIN2`. Firestore root collections: `roles`, `system`, `users` only. `roles/admin` (name "Administrator", isSystemRole true, permissions list) and `roles/staff` present. `system/companyInfo`: companyName/companyAbbreviation "SCS", updatedBy "installer". `system/jobIdSettings`: organizationPrefix "SCS", jobTypePrefix "CAL", currentYear 2026, currentSequence 1, yearlyReset true (currentSequence is the NEXT number per jobNumberService.ts:69, so the first Job gets 001). `system/emailSettings`: senderEmail "scs.lims1@gmail.com", systemName "Test", updatedBy "installer" — no password field. `users/96FHH…`: displayName "Sila Sobaeam", email seela.him@gmail.com, role "admin", isActive true, lastLogin null. |
| 8. Check install + Install (second) | Check install all PASS: step 4 "resuming … steps done: emailTest, secret, data", step 5 "set earlier by this installer", step 6 all 7 items "same", step 7 "not needed (the secret is present)". Install: a) "already recorded", b) "skipped", c) "already done", d) "already done - every item already present", e) "already done". Owner screenshots. Secret Manager afterwards: GMAIL_APP_PASSWORD has ONE version (Enabled). |
| 9. Disk | Lab `install-state.json`: projectId test-installer-53592, firstWriteAt 14:27:35, steps emailTest 14:27:48 / secret 14:28:07 / data 14:28:30; no password. Lab `docs/INSTALL_RECORD.md`: exactly one "## Install (Phase 98B2a)" section, values match the inputs, "Gmail secret GMAIL_APP_PASSWORD: set (value not recorded)". Only files in the lab folder newer than its `.env` (created by Create lab folder): `.firebaserc` (from 98B1, → test-installer-53592), `install-state.json`, `docs/INSTALL_RECORD.md`. Main folder: `.firebaserc` md5 026ff94f7d19ed8f9c8b40c1506660ae (→ scs-lims), `.env` 2026-05-18 16:50:12 +07 — both unchanged; no top-level, docs/, installer/, scripts/, scripts/installer/, functions/ or src/ file changed after 14:27 (+07); no firebase-debug.log or install-state.json in the main folder. |

App Password search: the checker does not know the value (by design), so the literal search of
section 9 could not be run. Instead, the two lab files written by Install were searched for any
16-lowercase-letter App-Password-shaped string (with or without spaces): 0 hits. The owner may run the
literal search himself if wanted.

**98B2a: Done.** Next: 98B2b (deploy). Sign-in by e-mail code is untested until then.
