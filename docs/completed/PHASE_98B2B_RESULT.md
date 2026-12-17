# Phase 98B2b — RESULT: "Update program files", "Check deploy" / "Deploy", report script without .git

Run 2026-12-14 (+07), Claude Opus 5.5, in `C:\Users\seela\Desktop\LIMS-New`.
Prompt: `docs/PHASE_98B2B_PROMPT_UPDATE_DEPLOY.md`. Nothing was run against any Firebase / Google Cloud
project: no deploy, no `npm ci` in any lab folder, no Update / Install / Deploy against a real folder, no
commit in the project, nothing deleted. One READ-ONLY run of `check_update` against the owner's test lab
(section 6) wrote nothing: 1526 files and the newest file time 2026-12-14 14:28:30 before and after.

## 0. Findings first (facts in the prompt that proved wrong or incomplete, with evidence)

1. **"All 10 exported functions" is wrong: there are 9.** `functions/src/index.ts:14-21` has 8 export
   lines naming 9 functions: pingFunctions, allocateCertificateNumber, lookupCustomerByPortalCode,
   allocateJobNumber, listEquipmentTypeNames, sendTestEmail, requestLoginCode, verifyLoginCode,
   updateEmailSettings. The rest of that fact holds: all are v2 `onCall` with `region: 'asia-southeast1'`
   and `invoker: 'public'`; none sets `serviceAccount`; `pingFunctions` throws `unauthenticated` without
   auth (`functions/src/ping.ts:31-33`); `createCustomToken` at `functions/src/loginCode.ts:260`.
2. **UNVERIFIED (a), cleanup-policy question: a first functions deploy with `--non-interactive` FAILS,
   but only AFTER the functions are deployed. There is a way to answer it without `--force`, so I did not
   stop.**
   - `lib/deploy/functions/release/index.js:89` deploys the functions (`fab.applyPlan`), then `:100`
     calls `setupArtifactCleanupPolicies`, which (`:152-156`) asks `prompts.promptForCleanupPolicyDays`
     when the `gcf-artifacts` repository has no policy.
   - `lib/deploy/functions/prompts.js:182-190`: `if (options.force) return DEFAULT_CLEANUP_DAYS;` and
     `if (options.nonInteractive) throw new FirebaseError("Functions successfully deployed but could
     not set up cleanup policy in location ... Pass the --force option ... or run 'firebase
     functions:artifacts:setpolicy' ...")`. So inside `deploy`, only `--force` answers it (`:182-183`),
     and `--force` is forbidden by this phase.
   - The way without `--force`: `firebase functions:artifacts:setpolicy --location asia-southeast1
     --days 1 --project <id> --non-interactive`. Its confirm (`lib/commands/functions-artifacts-
     setpolicy.js:110-115`, `default: true`) is answered by `lib/prompt.js:25-33` (`guard`: in
     non-interactive mode a question WITH a default returns the default). It needs the repository to
     exist (`:40-49`: 404 → "Please deploy your functions first"), which is true right after the failed
     deploy. 1 day = the CLI's own default (`lib/functions/artifacts.js:23` `DEFAULT_CLEANUP_DAYS = 1`).
   - What Deploy does: if the functions step exits non-zero AND its output contains
     "could not set up cleanup policy", it runs that setpolicy command (no `--force`), then the same
     functions deploy once more (unchanged functions are skipped by the CLI); any other failure is not
     retried. The Deploy confirmation dialog says so before anything runs. **Planner/owner: this sets an
     Artifact Registry cleanup policy (delete container images older than 1 day) in the lab project, the
     same value the CLI would set if a person pressed Enter at its question.** If you do not want it,
     the alternative is `--none` (opt out); say so and I will switch.
3. **UNVERIFIED (b): yes, a project without a default Hosting site stops `firebase deploy --only hosting
   --non-interactive` before anything is deployed.** `lib/commands/deploy.js:88-110`: `requireHostingSite`
   → `lib/getDefaultHostingSite.js:12-31` (Firebase project `resources.hostingSite`, else a site of type
   `DEFAULT_SITE`, else `errNoDefaultSite`); then `:108-109` with `nonInteractive`: "Unable to deploy to
   Hosting as there is no Hosting site. Use firebase hosting:sites:create to create a site." I added a
   read-only Check deploy line for it (`firebase hosting:sites:list --json`, look for `type ==
   "DEFAULT_SITE"`; this is the CLI's second test — its first, the project's `resources.hostingSite`, is
   not read by the installer, so in theory the check could FAIL where the deploy would pass; a new project
   gets its default site from Hosting > Get started, which the list shows), with the console steps (Build > Hosting > Get started) in its FAIL text and in the
   hosting step's FAIL text.
4. **UNVERIFIED (c): exact text when Storage was never set up** (`lib/gcp/storage.js:40-56`,
   `getDefaultBucket`, HTTP 404 from `firebasestorage.googleapis.com/v1alpha/projects/<id>/defaultBucket`):
   "Firebase Storage has not been set up on project '<id>'. Go to
   https://console.firebase.google.com/project/<id>/storage and click 'Get Started' to set up Firebase
   Storage." (and `:50`, if the bucket is still being made: "Your project is being set up. Please wait a
   minute before deploying again."). The storage step's FAIL text and Check deploy line 6 give the
   console steps when the output contains "has not been set up on project".
5. **Storage check method (UNVERIFIED in the prompt): I did not use firebase-admin.** A new helper file
   would be outside the files I may touch, and whether the admin key may call `buckets.get` cannot be
   proven without contacting a project. Instead Check deploy runs the storage deploy's OWN check with
   nothing deployed: `firebase deploy --only storage --dry-run --project <id> --non-interactive`
   (cwd = lab folder). In dry-run mode `lib/deploy/index.js:182-188` (`if (!options.dryRun)` at :184) runs only predeploy hooks (storage
   has none in firebase.json) and `prepare`; `lib/deploy/storage/prepare.js` calls `getDefaultBucket`
   (above) and `rulesDeploy.compile()` (rules syntax check); `deploy`/`release` are skipped. The
   `--dry-run` help says it "may still enable APIs on the target project" — the same kind of change as
   98B2a finding 1, so Check deploy line 6 says "(dry run; the CLI may turn on APIs)". PASS needs exit 0
   and "Dry run complete" (`lib/deploy/index.js:229`). Derived from the CLI source; not run against a
   project (not allowed in this phase). So line 6 says PASS/FAIL, never "not checked".
6. **The functions' runtime account and the project number (UNVERIFIED in the prompt) — confirmed from
   firebase-tools 15.37.0:** for `gcfv2` the CLI's own default runtime account is
   `computeEngine.getDefaultServiceAccount(projectNumber)` (`lib/deploy/functions/ensure.js:23-35`),
   which asks the Compute API and falls back to `${projectNumber}-compute@developer.gserviceaccount.com`
   (`lib/gcp/computeEngine.js:9-22`, `:19`). The codebase does not use declarative security
   (`requiredRoles`), so no `firebase-fn-*` managed account is made (`lib/deploy/functions/prepare.js:59-81`).
   Project number: the CLI takes `metadata.projectNumber` from the Firebase project
   (`lib/getProjectNumber.js:11-12`); the installer reads `projectNumber` from the `projects:list --json`
   result that check 3 already fetches, and cross-checks it with the middle number of the lab .env
   `VITE_FIREBASE_APP_ID` (`1:<number>:web:...`); different → FAIL, missing in both → FAIL. Used:
   `<projectNumber>-compute@developer.gserviceaccount.com`. Not verified against the live project (the
   Compute API answer could name another account only if the project's default was changed).
7. **"Check deploy" needs the key file**, which the prompt's window description of Task 2 does not list:
   check 1 compares the key's project with the lab folder's. The tab therefore has Lab folder AND
   Service-account key file (the key is used by Check deploy only; Update does not need it).
8. **Check deploy has 8 lines, not 7**: I added "7. Hosting default site" (finding 3); deploy state is 8.
9. **Update also never writes `docs/validation-reports/`** (added to the protected set). The main folder
   lists 38 reports there (the main folder's own deploys of scs-lims); copying them would mix the main
   folder's quality records into the lab's own. The lab keeps its own reports; the main folder's ones are
   counted as "never written".
10. **A record with nothing new is not changed:** when Check update finds 0 new and 0 changed files, the
    Update button stays disabled and no record section is added — otherwise the program stamp would change
    and every deploy step would become pending for no change.
11. **The "uncommitted" list of an update section counts every program file now in the lab folder** that is
    modified/untracked at the source HEAD (not only the files written in this update), because the lab now
    holds the main folder's working copy of all of them; that is what the report's "N files were not
    committed" must mean. Today for LIMS-testlab: 117.
12. **Report layout:** "LAB COPY DEPLOY" is the first line after the title `# Platform Validation Report`
    (where "LOCAL DEPLOY" stands in git mode), not the first line of the file. Done-when 6 ("starting with
    LAB COPY DEPLOY") should read "its first paragraph is LAB COPY DEPLOY".
13. **git mode now also checks `git rev-parse --show-toplevel` equals the folder** (one extra git call, same
    output). Without it, a lab folder inside some OTHER git repository would borrow that repository's HEAD.
    In a folder with no git at all the script's existing `git()` lets git print
    "fatal: not a git repository ..." to stderr once, then lab-copy mode follows (seen in section 3).
14. Line numbers slightly off (no effect): the uncommitted heading is `installer_core.py:488` only
    (`:489` is a blank line); `render_install_record` ends at `:499`.
15. Not a prompt error, for the owner's test: the hosting predeploy runs the WHOLE vitest suite in the lab
    folder. It cannot be run here (no `npm ci` in a lab folder allowed). I grep-checked the tests for
    anything the lab copy lacks (`.github/`, `installer/`, `.claude/`, git calls): no hit, but whether the
    suite passes there is only known after the owner's Deploy.
16. Residual risk carried from Phase 35C §8.5-8.7: the public-invoker binding can be missing on ONE service
    while another answers 401. The door probe covers pingFunctions only (as the prompt says); the FAIL text
    tells the owner to check every LIMS function service in Cloud Run.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
Get-Location            C:\Users\seela\Desktop\LIMS-New
git branch              * feature/trace-ui   (also: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                          feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                          recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD   53b74df
git worktree list       C:/Users/seela/Desktop/LIMS-New                                                     53b74df [feature/trace-ui]
                        C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
git status --short | Measure-Object -Line   105
node.exe processes      3860  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
                        23632 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
```
Expected branch and HEAD confirmed. Nothing runs from `LIMS-New-Backup` (the folder exists inside the project; no
process uses it); the dev server runs from the main folder. The worktree `.claude/worktrees/phase-75-email-code-login-5aad3b`
was left alone (RULE 6). Main folder fingerprints at start and end: `.firebaserc` md5 026ff94f7d19ed8f9c8b40c1506660ae,
`.env` LastWriteTime 2026-05-18 16:50:12 (both unchanged); no firebase-debug.log in the main or the lab folder; the
main folder's docs/validation-reports still has 38 files, newest 2026-12-11 20:54 (the script never ran there).

## 2. Baseline

`$since` = docs/completed/PHASE_98B2A_RESULT.md LastWriteTime 2026-12-14 14:47:26. The changed-files list
(git ls-files -m -o --exclude-standard, docs excluded, newer than $since) was **empty** (count=0) and HEAD = 53b74df,
so the suites were not run at the start. Baseline carried from the previous RESULT: vitest 363 files / 6623 tests,
0 failed; tsc exit 0; unittest 79 run, 0 failed.

## 3. Task 1 gate — passed before any other task started

c) `npx vitest run src/services/__tests__/phase98b2bPlatformValidationSource.test.ts` → **1 file passed, 9 tests
passed**, exit 0 (git mode values and call order; git wins over a record; a folder inside another repository does not
borrow its HEAD; lab copy with one record; record + later update section → last wins; CRLF; bad sha (also only the last
one bad); missing heading / branch; no .git and no record → the exact message).

d) End-to-end in scratch folders under `%TEMP%` (script run with `npx tsx <tmp>/scripts/writePlatformValidationReport.ts`
from the main folder; never run in the main folder). Record made by `installer_core.render_install_record` itself.

**Lab-copy mode** (`%TEMP%\lims98b2b-lab-1797235548`, no .git) — exit 0, file
`docs/validation-reports/platform-validation-local-2026-12-14T08-05-58-410Z-53b74df8b49a.md`:
```
# Platform Validation Report

**LAB COPY DEPLOY** - this report was generated by a predeploy hook in a lab folder made by the LIMS installer (no git).

- **Run date (UTC):** 2026-12-14T08:05:58.410Z
- **Run date (Asia/Bangkok):** 14 Dec 2026, 15:05:58 GMT+7
- **Commit SHA:** 53b74df8b49ac9da46fb5eb6b2c28d16173e2f76
- **Branch:** feature/trace-ui
- **Working tree:** LAB COPY (2 files were not committed at the source HEAD when the program was copied - see docs/INSTALL_RECORD.md)
- **Deploy target:** live (unconfirmed — Firebase does not expose the deploy target to predeploy hooks; set DEPLOY_TARGET_LABEL before deploying to record it accurately, e.g. DEPLOY_TARGET_LABEL="channel:phase31a-verify")
- **Machine:** DESKTOP-Q9H6RI6
- **User:** seela

## Test suite result

- **Test files:** 1
- **Tests:** 3
- **Passed:** 3
- **Failed:** 0
- **Skipped:** 0
- **Duration:** 1.50s

## Tooling

- **Node version:** v22.15.0
- **npm version:** 10.9.2
- **vitest version:** unknown
- **App version:** 0.0.0

## Scope of this evidence

Tier 1 platform validation per ADR-018 D9. Covers the expression interpreter, number formatting and round-on-display rules, unit conversion, PDF rendering and Firestore rules to the extent exercised by the automated suite. It does NOT constitute validation of any individual Recorder Template version.
```
Console: `fatal: not a git repository ...` (git's stderr, finding 13), `Platform Validation Report written to ...`,
`Reminder: this report is a quality record (clause 8.4) - keep it in this lab folder ("docs\validation-reports\...md");
a lab copy has no git, so there is nothing to commit.`

**No .git and no record** (`%TEMP%\lims98b2b-norec-1797235548`): exit 1, `Platform Validation Report NOT written: No .git
and no docs/INSTALL_RECORD.md - cannot name the program version.`; no docs/validation-reports folder was made.

**Git mode, line-structure comparison.** Two scratch repositories with identical committed content and fixed commit dates,
so both have the same commit `7217591b37324cec22551d59c11f9e922fede27b` (branch `main`); `scripts/` is git-ignored in both.
`lims98b2b-gitnew-*` has the NEW two scripts; `lims98b2b-gitold-*` has the ORIGINAL script from
`git show HEAD:scripts/writePlatformValidationReport.ts`. Each was run twice: clean, then with one untracked file (dirty).
- clean: report text with only the two Run date lines masked → **IDENTICAL**; raw diff = only lines 5-6 (the two
  Run date values); file names `platform-validation-local-<time>-7217591b3732.md` → identical with the time masked;
  console output (time and scratch folder name masked) → identical.
- dirty: the same — IDENTICAL with dates masked; raw diff = only lines 7-8 (Run dates; the DIRTY warning block shifts
  them); names and console identical.

New-code git-mode report text (clean):
```
# Platform Validation Report

**LOCAL DEPLOY** — this report was generated by a predeploy hook running on an operator's machine, not in CI.

- **Run date (UTC):** 2026-12-14T08:06:18.743Z
- **Run date (Asia/Bangkok):** 14 Dec 2026, 15:06:18 GMT+7
- **Commit SHA:** 7217591b37324cec22551d59c11f9e922fede27b
- **Branch:** main
- **Working tree:** CLEAN
- **Deploy target:** live (unconfirmed — ...same line as today...)
- **Machine:** DESKTOP-Q9H6RI6
- **User:** seela

## Test suite result
... (same sections as the lab-copy text above)
```
Dirty run adds, as today: `> **WORKING TREE WAS DIRTY AT DEPLOY TIME.** Uncommitted changes were present. ...` and
`- **Working tree:** DIRTY (uncommitted changes present)`. Console in git mode (old = new): `Reminder: this report is a
quality record (clause 8.4) and must be committed — git add "docs\validation-reports\...md" && git commit`.
CI mode: code path unchanged (`source` is null when GITHUB_ACTIONS=true; every CI line is untouched).

**Gate passed** (c and d) before Task 2 started.

Cross-check after Task 2 (same scratch lab folder): a section written by Python `render_update_section`
(Source HEAD `0123456789abcdef0123456789abcdef01234567`, 7 uncommitted) appended to the record → `program_stamp` =
`0123…4567@2026-12-14T16:00:00+07:00`, and the TypeScript report then said Commit SHA `0123…4567`, file
`...-0123456789ab.md`, "LAB COPY (7 files were not committed ...)". The two parsers agree.

## 4. What was built

**Update program files** (tab "Update & Deploy"): *Check update* (read only) = `read_lab_folder` (LIMS-*, firebase.json,
docs/INSTALL_RECORD.md, .firebaserc; refuses scs-lims, the main folder and folders around it) + the same git listing as
Create (`ls-files -c -o --exclude-standard`, `status --porcelain -uall`) + `plan_update`: files_to_copy's rules, then the
protected set (any `.env*` except .env.example, `.firebaserc`, `install-state.json`, `deploy-state.json`,
`docs/INSTALL_RECORD.md`, any `node_modules/`, `dist/`, `functions/lib/`, `docs/validation-reports/`); new / changed
(byte-by-byte) / unchanged; lab-only files (scan skips node_modules, dist, functions/lib, test-results, .firebase) listed,
never deleted. *Update program files* (confirmation with the counts; enabled only after Check update passed for the same
folder and something is to be written): a) re-plans and refuses if anything changed since Check update; b) writes each
file through `<file>.tmp` + `os.replace` (a `.tmp` already there is never overwritten — the update stops and names it),
stops at the first error naming the file, files already written stay written, a re-run continues; c) only then appends
"## Program update (Phase 98B2b)" with Date-time, Source folder, `- Source branch:`, `- Source HEAD:`, counts, the
written / lab-only lists and, LAST, "## Copied files not committed at the source HEAD (N)".

**Check deploy** (read only apart from APIs the CLI turns on; one line each; stop at the first FAIL):
1 lab folder + key same project (never scs-lims) · 2 install-state.json steps.data recorded and GMAIL_APP_PASSWORD present
(`read_secret_state`) · 3 tools/login/project (Checker.tools) + project number + runtime account · 4 lab's two report
scripts byte-identical to the main folder's, else "run Update program files first" · 5 program stamp · 6 Storage (dry run,
finding 5) · 7 Hosting default site (finding 3) · 8 deploy state (done / pending; "the program changed … pending again").

**Deploy** (confirmation lists the pending steps and the project): npmRoot `npm ci` (lab) · npmFunctions `npm ci`
(lab\functions) · functions / firestore (`firestore:rules,firestore:indexes`) / storage / hosting
`firebase deploy --only … --project <id> --non-interactive` (hosting env adds
`DEPLOY_TARGET_LABEL="live: <id> (LIMS installer)"`) · door: urllib POST `{"data":{}}` to
`https://asia-southeast1-<id>.cloudfunctions.net/pingFunctions`, 30 s (401 / UNAUTHENTICATED = PASS, 403 = FAIL "door
closed" + click steps, else FAIL with code + first 200 characters). Only pending steps run, in order; each success is
written to `<lab>\deploy-state.json` (`{projectId, programStamp, steps{7}}`, strict parse, .tmp + os.replace); the first
failure stops, records nothing for that step and shows its last 30 output lines plus what to click; a changed program
stamp (= an Update) makes every step pending again (said in the window). Always at the end: the Token Creator steps for
`<projectNumber>-compute@developer.gserviceaccount.com` and `Site: https://<id>.web.app`. Every CLI call: env =
`secret_cli_env()` (CLI_ENV_DROP removed, no DEBUG, `FIREBASE_DEBUG_PATH=\\.\NUL`), cwd = the lab folder (npmFunctions:
lab\functions); timeouts 20 / 20 / 30 / 10 / 10 / 60 min; "running <step> (started hh:mm)" before each; the window stays
responsive (worker thread + the existing pump). No `--force`, no `--debug`, no gcloud.

**Window:** a ttk.Notebook with "Create lab folder", "Install", "Update & Deploy"; the first two hold the earlier
widgets unchanged (only two "Next: ..." texts now name the tabs). Built hidden on this 1280 × 800 screen: requested
size **712 × 517** (tabs: 664 × 240, 684 × 440, 681 × 422); minsize stays 860 × 600, so it fits.

## 5. Final checks (Task 5)

| Check | Result |
|---|---|
| `python -B -m unittest discover -s installer -p "test_*.py"` | **118 run, 0 failed** (OK), exit 0 = 79 existing + 39 new |
| existing 79 tests unchanged | the file cut at the 98B2b block + the original main guard has md5 **98672fdc7f548ea8356a0fb786c3ad1e** = the 98B2a RESULT table |
| `npx vitest run` (whole suite) | **364 files passed (364), 6632 tests passed (6632)**, exit 0, 830 s = baseline 363 / 6623 + the new file with 9 tests; 0 failed |
| `npx tsc --noEmit` | **exit 0** (covers no scripts/ file and no test — 98B2a finding 3) |
| separate type-check: `npx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --allowImportingTsExtensions --isolatedModules --types "node,vite/client" --lib "ES2022,DOM,DOM.Iterable" --jsx react-jsx scripts/writePlatformValidationReport.ts scripts/platformValidationSource.ts src/services/__tests__/phase98b2bPlatformValidationSource.test.ts` | **exit 0** |
| `npm run build` | **not run** — no app source file edited; nothing in the app imports the changed files; the only new src/ file is a test |
| window built hidden (scratchpad script, writes nothing) | builds; 3 tabs; all four new buttons disabled while busy; Update / Deploy disabled until their checks pass |

`git grep --untracked -n -e "scs-lims" -e "--force" -e "--debug" -- installer scripts/platformValidationSource.ts`
(after rewording my own new comments so they say REFUSED_PROJECT / "the production project"):
- `scs-lims` — `installer_core.py:8, :41 (REFUSED_PROJECT), :108, :618` and `lims_installer.py:14, :213`: all pre-existing
  98B1/98B2a comments/docstrings or the constant, unchanged; `test_installer_core.py` 79, 91, 123, 219, 308, 326, 349,
  487-488, 608, 641, 731-732 (existing refusal tests) and 1308, 1358, 1367, 1467, 1514, 1594 (new: refusal tests and
  `assertNotIn("scs-lims", …)`; 1467 sets GOOGLE_CLOUD_PROJECT/GCLOUD_PROJECT=scs-lims to prove run_cli drops them).
- `--force` / `--debug` — `installer_core.py:1348-1349` and `:1371` (docstrings: "Never --force, never --debug", "without
  --force"); `test_installer_core.py:1356-1357, 1592-1593, 1654` (`assertNotIn`) and `:1647` (the CLI's own error text,
  simulated, which says "Pass the --force option"). No command line contains either.
- `scripts/platformValidationSource.ts`: no hit.

## 6. Read-only Check update against the owner's test lab (for planning the owner's test)

`lims_installer.check_update("C:\Users\seela\Desktop\LIMS-testlab\LIMS-testlab")` (git reads in the main folder, file
reads in the lab folder; nothing written — file count and newest time unchanged):
```
Source: C:\Users\seela\Desktop\LIMS-New - branch feature/trace-ui, HEAD 53b74df8b49a
New files to write: 13
Changed files to write: 1                       (scripts/writePlatformValidationReport.ts)
Unchanged files: 1478
Never written (the lab's own files, npm / build output): 38 listed in the source (docs/validation-reports), 3 in the lab folder (.env, docs/INSTALL_RECORD.md, install-state.json)
Files only in the lab folder (listed here, never deleted): 5
    docs/PHASE_98A2_STATUS.md  docs/PHASE_98B1_CORRECTION_HELPER_EXIT.md  docs/PHASE_98B1_CORRECTION_RESULT.md
    docs/PHASE_98B1_PROMPT_INSTALLER_PREFLIGHT_COPY.md  docs/PHASE_98B1_RESULT.md   (moved to docs/completed/ since the copy)
```
New: the 98B2a/98B2b docs, `scripts/installer/labSeed.ts`, `scripts/installer/seedLab.ts`,
`scripts/platformValidationSource.ts`, `src/services/__tests__/phase98b2aLabSeed.test.ts`,
`src/services/__tests__/phase98b2bPlatformValidationSource.test.ts`. Program files uncommitted at the source HEAD: 117.
Its current stamp: `53b74df8b49ac9da46fb5eb6b2c28d16173e2f76@2026-12-14T11:51:54+07:00`; after the owner's Update the
stamp gets the update's Date-time (same sha).

## 7. Files created or changed

| File | Change | Lines (LF) | md5 |
|---|---|---|---|
| scripts/platformValidationSource.ts | new — readSourceInfo / parseInstallRecord (pure) | 120 | 61ca63de28ef0593b7ec3b3c291b7f51 |
| scripts/writePlatformValidationReport.ts | targeted edits: import, readSource(), lab-copy branch, lab-copy reminder, header comment (git diff: +46 −4) | 168 → 210 | aeaa4934bd0191dc4f65e2312d4e9b0f |
| src/services/__tests__/phase98b2bPlatformValidationSource.test.ts | new — gate test (9 tests) | 198 | 41353226c8e844ae9a5dc1420f7f485a |
| installer/installer_core.py | new section at the end (update plan/apply/record, program stamp, deploy state, deploy commands, door verdict, Token Creator steps, hints); docstring | 961 → 1534 | f29621d26263e0307ded4857f0be0f4b |
| installer/lims_installer.py | Checker.tools keeps the projects list; new: source_listing, check_update, run_update, run_cli, probe_door, DeployChecker (8 checks), run_deploy; window: Notebook with 3 tabs, the Update & Deploy tab; pump / set_busy extended; title; two "Next:" texts; docstring | 1030 → 1670 | d7a3628907778d7082241d548bdc6f0e |
| installer/test_installer_core.py | new test classes only, appended (existing 79 tests byte-identical, see section 5) | 1029 → 1701 | 98f007a9ebb32676b1638e4e25340d67 |
| docs/PHASE_98B2B_RESULT.md | this report | | |

Nothing else in the project was written. No dependency added (Python standard library: urllib; node packages present).
No `installer/__pycache__`. Outside the project, only my scratch folders in `%TEMP%` (left in place): `lims98b2b-lab-1797235548`,
`lims98b2b-norec-1797235548`, `lims98b2b-gitnew-1797235548`, `lims98b2b-gitold-1797235548` (each a scratch git repository),
`lims98b2b-out-1797235548`, and scratchpad scripts.

## 8. Owner's test steps (test-installer-53592, lab folder `C:\Users\seela\Desktop\LIMS-testlab\LIMS-testlab`)

Before you start: the Firebase CLI on this PC is logged in with your account (`firebase login:list`); you have the key file
`C:\Users\seela\Desktop\test-installer-53592-firebase-adminsdk-fbsvc-78b4851850.json`.

1. PowerShell in `C:\Users\seela\Desktop\LIMS-New`: `python installer\lims_installer.py` → tab **Update & Deploy**.
2. Lab folder → Browse → `Desktop\LIMS-testlab\LIMS-testlab`; Service-account key file → the key above.
3. **Check update** — expect PASS and about: 13 new, 1 changed, 1478 unchanged, 5 files only in the lab folder (the
   five old docs listed in section 6). Screenshot.
4. **Update program files** → read the dialog → Yes. Expect a) b) c) PASS ("14 file(s) written", "section ... added").
   Press **Check update** again: "Nothing to update". Screenshot.
5. **Check deploy** — expect 8 PASS lines. Line 6 may FAIL with "Firebase Storage is not set up ..." → in the Firebase
   console: Build > Storage > Get started (suggested location, production rules), then Check deploy again. Line 7 may FAIL
   with "no default Hosting site" → Build > Hosting > Get started, click through, Check deploy again. Line 3 shows the
   project number; line 8 says "no deploy yet; pending: npmRoot … door". Screenshot.
6. **Deploy** → read the dialog → Yes. Keep the window open (npm ci several minutes each; hosting runs the whole test
   suite, the report and the build — can take up to an hour). Expect npmRoot, npmFunctions, functions, firestore,
   storage, hosting PASS, then door PASS "door open - HTTP 401". If the functions step says it set the cleanup policy
   and deployed again, that is expected (finding 2). Screenshot of the end, including the Token Creator steps.
7. If a step FAILS: read its last 30 lines and the hint, fix, then Check deploy → Deploy (finished steps show
   "already done"). If the door FAILS with 403 "door closed": Cloud Console > Cloud Run > Services > pingfunctions >
   Security: Allow public access (or Permissions > Add principal allUsers, role Cloud Run Invoker), and the same for
   any other LIMS function service that is not public; then Check deploy → Deploy (only the door runs).
8. Set Token Creator exactly as the window's steps say (Cloud Console > IAM & Admin > Service Accounts > click
   `<project number>-compute@developer.gserviceaccount.com` > Principals with access > Grant access > New principals: the
   same account > Role "Service Account Token Creator" > Save).
9. Open https://test-installer-53592.web.app, sign in with seela.him@gmail.com by e-mail code: the code e-mail comes from
    scs.lims1@gmail.com; after sign-in the admin menus (Settings, Users & Roles) are visible. If sign-in says
    auth/insufficient-permission: APIs & Services > Library > "IAM Service Account Credentials API" > Enable, wait a
    minute, retry.
10. Back in the window: **Check deploy**, then **Deploy** → the dialog says "Every step is already done - nothing
    will run."; each step line says "already done at <time>"; the Token Creator steps and the site URL show again.
11. Planner on disk afterwards: the lab's `docs/INSTALL_RECORD.md` ends with ONE "## Program update (Phase 98B2b)"
    section; `.env`, `.firebaserc`, `install-state.json` of the lab unchanged; `deploy-state.json` with 7 times; a new
    report in the lab's `docs/validation-reports/` named `...-53b74df8b49a.md` whose first paragraph is
    "**LAB COPY DEPLOY**"; main `.firebaserc` md5 026ff94f7d19ed8f9c8b40c1506660ae and `.env` date unchanged; no
    firebase-debug.log in the main or lab folder.
