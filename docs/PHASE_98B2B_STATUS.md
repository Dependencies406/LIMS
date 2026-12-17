# Phase 98 series status — opened 2026-12-13

Series: first-time installer for a new lab (replaces the planned in-app first-time Setup page).
**Planner: read `docs/reference/PROJECT_INSTRUCTION.md` first and follow it exactly.**
Target: LIMS launch 2026-12-24 (SCS go-live + new-lab install).

| Phase | Work | State |
|---|---|---|
| 98A1 | Server side: sender e-mail + system name read from `system/emailSettings`; new `updateEmailSettings` function (test send, then save); rules; seed script | CLOSED 2026-12-13 — not deployed, seed not run |
| 98A2 | App side: Settings e-mail card + modal, `emailService.ts` (twin of UpdateEmailSettingsResult), JobModal terms use the Company Info name, neutral placeholders, seed-script header comment fix | CLOSED 2026-12-14 — not deployed, seed not run |
| 98B1 | Installer window + read-only pre-flight checks + per-lab copy LIMS-<lab> with its own .env/.firebaserc | CLOSED 2026-12-14 — nothing written to Firebase |
| 98B2a | Installer "Install" section: Gmail test e-mail + secret, sender e-mail, company name/abbreviation, Job numbering, roles, first admin; resume; nested-folder guard. No deploy | CLOSED 2026-12-14 — test project only, nothing deployed |
| 98B2b | "Update program files", Check deploy / Deploy step by step (npm ci, functions, rules + indexes, storage, hosting, door probe, Token Creator steps), report script without .git, tabs | CLOSED 2026-12-14 — test project test-installer-53592 deployed and signed in; scs-lims untouched |
| 98B3 | Installer "Sender e-mail" tab: new App Password and/or new sender address (test, secret, redeploy 3 e-mail functions, DB) | PROMPT WRITTEN 2026-12-14 |

## Owner rulings — 2026-12-13 (planner chat, clickable choices)
1. Who runs it: the owner himself, on his Windows PC, for each customer lab (not customer staff).
2. Form: Python GUI window (tkinter).
3. Installer scope: (a) config files + deploy, (b) first admin + roles, (c) lab data + document numbering
   (lab name, sender Gmail + App Password, Job-number and certificate-number prefixes).
   NOT in scope: Recorder templates, PDF templates, equipment types (done in the app or with existing import scripts).
4. The installer REPLACES the in-app first-time Setup page planned 2026-12-07 (that page is not built).
5. Folder: the installer works on a SEPARATE COPY of the project folder per lab (e.g. LIMS-<lab>). It must never
   write `.env` / `.firebaserc` in the main `C:\Users\seela\Desktop\LIMS-New` folder, and never touch `scs-lims`.
6. Safety: if the target Firebase project already has users or data, STOP and change nothing. Always refuse `scs-lims`.
7. Phase split: 98A first, then 98B.
8. Sender e-mail address and system display name ("SCS LIMS") must be changeable AFTER install:
   - Admin edits both on the app's Settings page.
   - The Gmail App Password is changed through a "change sender e-mail" action in the installer
     (it is a Firebase secret, `GMAIL_APP_PASSWORD`; the web app cannot write it).
   - Saving a new sender e-mail in the app requires a passing test send first (existing `sendTestEmail` function);
     if the test fails, nothing is saved.

## Facts seen 2026-12-13 ~07:45 (+07), read-only on the owner's PC
- Branch `feature/trace-ui`; worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` (prunable) still present —
  NOT to be removed (CLAUDE.md RULE 2/6). Uncommitted changes present (owner commits on his own timing).
- `.firebaserc` default = `scs-lims`. `.env` holds 9 VITE_* keys (names only read; file starts with a UTF-8 BOM).
- `functions/src/sendEmail.ts`: `EMAIL_SENDER = 'scs.lims1@gmail.com'` (hard-coded) and `from: "SCS LIMS" <...>`;
  `defineSecret('GMAIL_APP_PASSWORD')`. `functions/src/sendTestEmail.ts:67,69` text says "SCS LIMS".
- All callable functions use region `asia-southeast1`.
- `git grep -il SCS` style search: 15 non-test files in `src/` contain "SCS" (CertificateNumberManagerModal,
  DocumentIndexEditorModal, JobIdSettingsModal, JobModal, PdfComponentScannerModal, PdfTemplateBuilderPreviewPanel,
  RecordingGrid, RegistrationWizardPage, JobsPage, SettingsPage, certificateNumberGeneratorService, driveBackupService,
  pdfComponentScanner, templateVerification/cpCodeModel, templateVerificationService). Some are only comments or
  placeholders (e.g. JobIdSettingsModal:155 placeholder "SCS", JobsPage:207 comment). NOT yet classified file by file.
- First admin cannot be made in the app: new users default to `staff`; Firestore rules check
  `users/{uid}.role == 'admin'`. A fresh project therefore needs a server-side bootstrap (firebase-admin).
- Job numbers use a settings doc + allocations ledger (`functions/src/allocateJobNumber.ts`); certificate numbers use
  a configs collection + company-info doc (`functions/src/allocateCertificateNumber.ts`). Exact collection/doc names
  to be read in the 98A/98B prompts, not assumed.
- Manual steps that stay outside the installer (owner does them on the Firebase website; installer only lists and
  checks them): create the Firebase project, Blaze billing (needed for Cloud Functions), download the service-account key.

## 98A INTERROGATE — 2026-12-13 (chat "เริ่ม 98A", owner clickable choices)
Planner pre-work (read only, owner's PC via the device shell): feature/trace-ui 53b74df; worktrees main + phase-75
(left alone); `git status --short` 67 lines before this chat's prompt file; dev-server folder not visible from the planner
shell. CLAUDE.md names the dev-server folder `C:\Users\seela\OneDrive\Desktop\LIMS-New`; the project folder in use
is `C:\Users\seela\Desktop\LIMS-New` (PROJECT_INSTRUCTION) — the prompt asks Claude Code to report the real one.
Baseline check (files outside docs/ newer than docs/completed/PHASE_97B_RESULT.md, git ls-files -m -o): empty.

Classification of "SCS" in code (git grep, non-test):
- Behaviour / seen by users: functions/src/sendEmail.ts:23,43; functions/src/sendTestEmail.ts:67,69;
  src/pages/SettingsPage.tsx:355 (card text); src/components/JobModal.tsx:147-148 (customer terms, stored per Job
  as workAuthorization.workAuthorizationStatement at :730 and :1721, shown at :3917).
- Placeholders / hints: CertificateNumberManagerModal.tsx:402, DocumentIndexEditorModal.tsx:446,
  JobIdSettingsModal.tsx:155, equipment/RegistrationWizardPage.tsx:487, templateVerification/cpCodeModel.ts:23.
- Comments only (left alone): JobsPage.tsx:207, PdfTemplateBuilderPreviewPanel.tsx:191,
  certificateNumberGeneratorService.ts:98, driveBackupService.ts:137,142, templateVerificationService.ts:970,
  cpCodeModel.ts:5, functions allocateCertificateNumber.ts:50, certificateNumberMath.ts:117.
- False hits: PdfComponentScannerModal.tsx, RecordingGrid.tsx, pdfComponentScanner.ts ("scss", "exportAsCsv").
- `scs-lims` outside docs: .firebaserc:3, .github/workflows/firebase-hosting-*.yml, LIMS-Note.txt:3,
  scripts/build_force_workbook_v2.py:429 — for 98B (per-lab copy), not 98A.

Owner rulings:
- E1. New sender e-mail is saved by a Cloud Function that first test-sends FROM the new address; only on success
  it saves. The browser cannot write the setting (rules).
- E2. No SCS fallback in code; missing setting = nothing sent, clear error. SCS values (scs.lims1@gmail.com,
  "SCS LIMS") go into the live database once via a seed script, by the owner, BEFORE the functions deploy.
- E3. JobModal terms: "SCS" replaced by the Company Info name (system/companyInfo.companyName), "The laboratory"
  when empty; rest of the terms unchanged; old Jobs keep their stored text.
- E4. System name used in e-mails only (From name, test e-mail, sign-in code e-mail) — not tab/header.
- E5. The five statements (GOAL / ACCEPTANCE / SCOPE / BLAST RADIUS / NOT DOING) agreed as sent in Thai.
  NOT DOING includes: comments, App Password handling (98B installer), old Jobs' terms, NIMT / No Urgent lines,
  tab/header name, Asia/Bangkok time zone, .firebaserc / .github / first admin / installer (98B), hosting deploy.
- E6. No deploy in 98A. End-of-series deploy order: seed script (owner) -> functions -> rules -> hosting.
- E7. 97B open items copied below; PHASE_97B_STATUS.md moved to docs/completed/.
Planner split 98A into 98A1 (server) and 98A2 (app) — more than five tasks in one prompt (PROJECT_INSTRUCTION).

## Carried over from docs/completed/PHASE_97B_STATUS.md (moved 2026-12-13)
- Batched hosting deploy for 96 / 97A / 97B: NOT deployed — owner confirmed 2026-12-13 (98A1 VERIFY chat). The
  `.firebase/hosting.ZGlzdA.cache` written 2026-12-11 20:56 (+07) was therefore not a hosting deploy.
- 96 (a): customerPortalService.ts toJob comment still cites customerEquipmentHistory.ts:149-198 (stale).
- 96 (b): SCS-CAL-26035 (Halt, Pandora production Lamphun) holds what looks like test data in the live database
  (serials AAA222 / dsadsadasd / AADDD, cert nos test-001 / SSSEE / AAA123) — owner decides.
- exportService.ts functions and jobLoggingService.exportStaffLogsToText / exportJobLogsToText no longer called
  (owner's call).
- Raw-uid staff value xBSZKEoWLzWdFLqnUwTcLQdXWQ03 (Jobs Overview, /staff-performance).
- 97B notes: (2) three different staff-name formulas; (3) getAllUsers returns [] on permission-denied, so no
  "Staff names not available" line; (4) the raw-uid row exports its own staffLogs path; (5) Staff page export
  button hidden when no metrics; (8) a Claude Code run wrote and removed a marker file on the Desktop.
- Series 95 STATUS (docs/PHASE_95E_STATUS.md) still in docs/; its open point 14 (first real Save import on the live
  site) stays there.

## Phase 98A1 — server side (2026-12-13)
Prompt: `docs/completed/PHASE_98A1_PROMPT_EMAIL_SETTINGS_SERVER.md` (Claude Opus 5.5 · High; 255 lines, LF,
md5 7a776565640c27e46450f9757c9ed330).

**98A1 planner VERIFY PASSED (2026-12-13 09:4x, on disk, read only):**
RESULT `PHASE_98A1_RESULT.md` md5 6d4f9e40a39b3a416c7913935a70476d = the owner upload. HEAD 53b74df, feature/trace-ui;
worktrees main + phase-75 (left alone); `git status --short` 79. Files outside docs/ newer than the prompt: exactly
the 10 named (edited: firestore.rules, functions/src/index.ts, loginCode.ts, sendEmail.ts, sendTestEmail.ts; new:
emailSettingsRules.ts, updateEmailSettings.ts, scripts/seedEmailSettings.ts, the two phase98a1 tests). No tracked
test changed; no .skip/.only; 0 CR. Diffs read: firestore.rules = wildcard write gains `document != 'emailSettings'`
+ new `match /system/emailSettings` (read signed-in, write false); loginCode.ts = import line, e-mail text/subject,
settings loaded inside the existing try (missing setting takes the existing failure path); sendTestEmail.ts =
settings load (failed-precondition on missing/invalid), systemName in text and subject; updateEmailSettings.ts =
admin guard, plan, test send before save when the sender changes, set() with lastTestedAt kept; no SCS fallback.
Reported (not re-run by the planner): Task 1 gate 28/28 before Task 2; final 359 files / 6556 tests / 0 failed,
tsc 0, functions build 0; root build not run (reason holds: no existing app source edited); git grep (incl.
--untracked) for scs.lims1 / SCS LIMS / EMAIL_SENDER in functions/src + scripts: empty. Pre-work: no node.exe
running (no dev server at the time).
Planner prompt errors found by Claude Code (RESULT §7): (a) Task 6 git grep did not search untracked files;
(b) Task 2 subject sentence contradicted itself (Claude Code changed it, per E4); (c) loginCode.ts "nothing else
changes" missed the import line.
Owner ruling during the run: seed script uses create() (fails rather than overwrites). Its header comment :15 still
says "set()s" — owner ruling 2026-12-13: fix it in 98A2.
Contracts for 98A2: callable `updateEmailSettings({ senderEmail, systemName })` -> `{ ok: true, tested: boolean,
to: string | null }` (functions/src/updateEmailSettings.ts:28); errors invalid-argument / failed-precondition with
readable messages; `sendTestEmail` unchanged input {} and return shape; `system/emailSettings` readable by any
signed-in user (after the rules deploy; today the wildcard already allows signed-in read).

**Phase 98A1 CLOSED 2026-12-13 by the owner ("ปิดเลย").** Prompt and RESULT moved to docs/completed/ (md5 before =
after: prompt 7a776565640c27e46450f9757c9ed330, RESULT 6d4f9e40a39b3a416c7913935a70476d); this file renamed from
PHASE_98_STATUS.md. Not committed (owner's timing). Nothing deployed; seed script not run.
Deploy order at the end of the series (E6): seed script (owner, real values) -> functions -> rules -> hosting
(hosting also carries 96 / 97A / 97B). Until the seed runs, deployed functions send nothing, sign-in codes included.

## Phase 98A2 — app side (2026-12-13)
INTERROGATE (chat "เริ่ม 98A2", read only, owner's PC): feature/trace-ui 53b74df; worktrees main + phase-75 (left
alone); `git status --short` 79 (= 98A1 close); files outside docs/ newer than docs/completed/PHASE_98A1_RESULT.md: none.
Planner findings: (1) JobModal writes the terms constant into every save, update included (JobModal.tsx:1719-1721,
one jobData for update and create), and shows the constant, not the stored text (:3917) — E3 "old Jobs keep their
stored text" was not true of the current code for edited Jobs. (2) useCompanyInfo() throws outside a provider
(CompanyInfoContext.tsx:66-72, context not exported) and 10 JobModal-related test files render without one, so a
non-throwing hook is added (CompanyInfoContext.tsx joins the scope). (3) The terms feed the 48C unsaved-changes
snapshot; a late company name follows the :670-674 pattern.
Owner rulings (clickable): T1 existing Jobs keep their non-empty stored terms on save and the form shows them; new
Jobs (and Jobs with empty stored terms) get the Company Info name. T2 new "Sender E-mail" card + modal; "Send Test
Email" card kept, its text names no address. T3 placeholders LAB / example.com. Five statements agreed.
Prompt: `docs/completed/PHASE_98A2_PROMPT_EMAIL_SETTINGS_APP.md` (Claude Opus 5.5 · High; 246 lines, LF,
md5 a7338c0279638f0bc2600d29b8380509).

**98A2 planner VERIFY — on-disk part PASSED (2026-12-13 ~10:50, read only):**
RESULT `docs/completed/PHASE_98A2_RESULT.md` md5 5fe44756d37236c3bddbed15900c03ab = the owner upload. HEAD 53b74df,
feature/trace-ui; worktrees main + phase-75 (left alone); `git status --short` 95. Files outside docs/ newer than the
prompt: exactly the named ones (JobModal, CompanyInfoContext, emailService, SettingsPage, EmailSettingsModal (new),
5 placeholder files, seed script, 3 new tests) plus SettingsPage.phase48g.test.tsx. Diffs read: placeholders and
seed comment one line each; CompanyInfoContext +4 (useOptionalCompanyInfo only); JobModal = buildWorkAuthTerms /
workAuthStatementFor, one value used at preview, save and display, late-name effect per :670-674 pattern;
emailService = twin, updateEmailSettings, getEmailSettings, callableErrorMessage; modal imports emailService as
type only (dynamic import on Save). No .skip/.only; 0 CR in the new/changed files.
Existing test changed: SettingsPage.phase48g.test.tsx:32, ONE added vi.mock line — owner ruling A in the Claude Code
run, after Claude Code proved (RESULT §3c) that the mount-time load would otherwise reach the live Firestore. The
probe made two unauthenticated reads to live Firestore, both refused (permission-denied); nothing written.
Reported (not re-run by the planner): Task 1 gate 11 files / 128 tests before Task 2; final 362 files / 6602 tests /
0 failed, tsc 0, build 0; git grep "SCS" in src = 7 comment hits only.
Planner prompt errors (RESULT §8): Tasks 3b/3c conflict (foreseen as a STOP case); "(prunable)" was wrong — the
planner shell sees the worktree as prunable only because its Windows path does not exist inside the planner VM.
Remaining for close: planner Chrome check (Done-when 2) — dev server was not running at 10:50.

**98A2 planner Chrome check PASSED (2026-12-14 ~09:05, dev server http://localhost:5173, owner's Chrome, read only,
nothing saved, tab closed).** Owner re-sent the same RESULT (md5 5fe44756d37236c3bddbed15900c03ab); files unchanged
since the on-disk VERIFY. Seen: Settings → Email card "Sender E-mail" badge "Not set" (amber); modal opens with both
fields empty (placeholders lab@example.com / LAB LIMS), Save disabled, note text shown, Cancel closes it; "Send Test
Email" text "Sends one test email from the sender e-mail above…" (no scs.lims1). Company Information badge
"SCS Instruments Company Limited". Jobs → + Create Job → Work auth: "Confidentiality: SCS Instruments Company Limited
treats…" and "Subcontracting: SCS Instruments Company Limited does not…"; closed without saving. Existing Job
SCS-CAL-26054 → Work auth: "Confidentiality: SCS treats…" / "Subcontracting: SCS does not…" (stored text, T1); not saved.
Not testable before the end-of-series deploy: a real Save in the modal.

**Phase 98A2 CLOSED 2026-12-14 by the owner ("ปิดเลย").** Prompt and RESULT moved to docs/completed/ (md5 before =
after: prompt a7338c0279638f0bc2600d29b8380509, RESULT 5fe44756d37236c3bddbed15900c03ab); this file renamed from
PHASE_98A1_STATUS.md. Not committed (owner's timing). Nothing deployed; seed script not run.
Open at the end of the series (E6): seed script (owner, real values) -> functions -> rules -> hosting (hosting also
carries 96 / 97A / 97B); then check a real Save in the Sender E-mail modal and a sign-in code e-mail on the live site.

## 98B INTERROGATE — 2026-12-14 (chat "เริ่ม 98B", owner clickable choices)
Planner pre-work (read only, owner's PC): feature/trace-ui 53b74df; worktrees main + phase-75 (left alone);
`git status --short` 95 (= 98A2 close); files outside docs/ newer than docs/completed/PHASE_98A2_RESULT.md: none.
Owner rulings:
- B1 Tested first on a NEW test Firebase project (e.g. lims-test-lab, Blaze), deleted later — not scs-lims, not a customer.
- B2 Certificate side: installer sets only the company abbreviation; per-equipment number configs stay in the app.
- B3 Job numbers: the starting number is typed in the installer.
- B4 The two Google Cloud permissions (functions' signBlob for e-mail-code sign-in; callable invoker) — installer
  checks and gives click-by-click steps; the owner sets them in the Cloud Console (no Google Cloud CLI).
- B5 First admin signs in by e-mail code (no password handed over).
- B6 Yearly reset of Job numbers: a choice in the installer, default ON.
- B7 Installer window language: English.
- B8 Split: 98B1 (window + checks + copy), 98B2 (real install), 98B3 (change sender e-mail).
- B9 Copy version: option A — copy the folder as it is and write docs/INSTALL_RECORD.md (source commit + uncommitted
  files). The owner will commit 95-98A work himself before a real install ("ทำ Commit ให้เรียบร้อยแล้วใช้ตัวเลือก A").
- B10 Five statements for 98B1 agreed. Added console step: register one Web app (source of the .env values).
Prompt: `docs/PHASE_98B1_PROMPT_INSTALLER_PREFLIGHT_COPY.md` (Claude Opus 5.5 · High; 197 lines, LF,
md5 4813363c533fe8cf9c48b7756e03c13e).
Planner incident: an empty test file docs/.w_test was created while checking write access, then deleted (owner
granted delete permission for that one file).

**98B1 planner VERIFY (2026-12-14 ~10:1x, on disk, read only) — NOT PASSED, correction issued:**
RESULT md5 452ca4800bece9234f9bf2d304256b9a = the owner upload. HEAD 53b74df; worktrees main + phase-75;
`git status --short` 99 (96 before = 95 + this chat's prompt file). Files outside docs/ newer than the prompt: exactly
installer/installer_core.py, lims_installer.py, test_installer_core.py, scripts/installer/checkTargetProject.ts.
No installer/__pycache__, no firebase-debug.log. Main .firebaserc md5 026ff94f7d19ed8f9c8b40c1506660ae and .env /
.firebaserc dates unchanged (2026-05-18 / 2025-10-14). Reported (not re-run): unittest 40/40, vitest 362/6602, tsc 0,
build not run (reason holds).
DEFECT: checkTargetProject.ts:33-37 printAndExit returns instead of stopping, so after "refused: scs-lims" (:71-73)
the code still reaches initializeApp (:82-84) and listUsers (:88); after the Auth error (:91-99) it reaches
listCollections and prints a second line. lims_installer.py:193-197 ignores the helper exit code (fails closed today
via verdict, but only by luck of the race). RESULT's "before initializeApp" is therefore not true of the code.
Planner prompt error (RESULT §facts 1): seedEmailSettings.ts:60-71 takes GOOGLE_CLOUD_PROJECT/GCLOUD_PROJECT first and
the key only as fallback — the prompt called it "reads project_id from the key". Claude Code made the helper key-only.
Accepted additions (inside the named files): project-id / web-app-id shape checks, key-by-content detection, temp
working folder for the Firebase CLI (firebase-debug.log), plain-text login:list (--json prints OAuth tokens).
Correction prompt: `docs/PHASE_98B1_CORRECTION_HELPER_EXIT.md` (Claude Sonnet 5.5 · High; 93 lines, LF,
md5 4d79f0cb0cc0385dfe40ffb28d766687).
Notes for 98B2 from the RESULT: scripts/build_force_workbook_v2.py:429 writes https://scs-lims.web.app (copied into
every lab folder); the copy has no node_modules (npm ci needed) and no .git; Auth-not-enabled error text unverified.

**98B1 CORRECTION planner VERIFY PASSED (2026-12-14 ~10:4x, on disk, read only).** CORRECTION_RESULT md5
2540b3e281e66c2faf25eb052b88fd64 (read on disk; the owner's upload was the old 98B1 RESULT, md5 452ca480...). HEAD 53b74df;
`git status --short` 101 (= 99 + correction prompt + its RESULT). Files outside docs/ newer than the correction
prompt: exactly checkTargetProject.ts (131 lines), lims_installer.py (480), test_installer_core.py (510); src/ none;
.firebaserc md5 and .env date unchanged. Code read: main() returns an Outcome at every stop (:85, :88, :94 before
initializeApp :100; Auth error :108 before listCollections :119); finish() :46 is the only printer, chained at :131;
lims_installer.py:95 judge_helper, used at :217 (non-zero exit = FAIL). Reported (not re-run): unittest 44/44,
spy-proven order (a: no initializeApp; c: no listCollections), vitest 362/6602, tsc 0, build not run (reason holds).
Planner prompt errors: ":114" should be :112; "one JSON line in every path" conflicted with the stderr-only usage
path (kept as is, correctly).

**98B1 owner TEST-project run PASSED (2026-12-14 11:51 +07, owner screenshots):** project test-installer-53592
(Blaze; first Upgrade attempt refused "not an owner" — owner resolved it himself). Check 1-6 all PASS; Create copied
1522 files. Owner set Parent folder to an EMPTY folder Desktop\LIMS-testlab he made via Browse, so the copy is
Desktop\LIMS-testlab\LIMS-testlab (outer folder holds only the inner one — one copy, not two).
**Planner on-disk check PASSED (read only):** copy .firebaserc default = test-installer-53592; .env = comment + six
required keys + VITE_APP_URL https://test-installer-53592.web.app, no BOM, 0 CR, PROJECT_ID / AUTH_DOMAIN /
STORAGE_BUCKET of the test project; no .github / .claude / .agents / Claude outputs / installer / LIMS-Note.txt /
serial backup / node_modules / .git / dist / Backup-API-Gdrive-Key / client_secret* / *service-account*; no .json
outside docs/ containing "private_key"; docs/INSTALL_RECORD.md present (HEAD 53b74df8, 110 uncommitted files listed,
key PATH only). Main folder: .firebaserc md5 026ff94f7d19ed8f9c8b40c1506660ae and .env date unchanged; no
firebase-debug.log, no installer/__pycache__.
Open for 98B2 INTERROGATE: (1) a parent folder that is itself named LIMS-* / a lab copy gave a nested copy — planner
suggestion only, owner not yet asked; (2) the test copy sits at Desktop\LIMS-testlab\LIMS-testlab (owner decides
whether to keep it for 98B2); (3) the test key file is on the Desktop — move it beside the other keys after testing;
(4) RESULT notes: build_force_workbook_v2.py:429 scs-lims URL copied into every lab; copy needs npm ci; Auth error
text on a new project unverified (Authentication "Get started" was done before the run).

**Phase 98B1 CLOSED 2026-12-14 by the owner ("ปิดเลย").** Prompt, RESULT, correction prompt and correction RESULT
moved to docs/completed/ (md5 before = after: 4813363c533fe8cf9c48b7756e03c13e, 452ca4800bece9234f9bf2d304256b9a,
4d79f0cb0cc0385dfe40ffb28d766687, 2540b3e281e66c2faf25eb052b88fd64); this file renamed from PHASE_98A2_STATUS.md.
Not committed (owner's timing). Nothing deployed.

**Next step:** 98B2a prompt written (below). Owner runs it in Claude Code (Claude Opus 5.5 · High), then returns
docs/PHASE_98B2A_RESULT.md to this chat for planner VERIFY.

## 98B2 INTERROGATE — 2026-12-14 (chat "เริ่ม 98B2", owner clickable choices)
Planner pre-work (read only, owner's PC): feature/trace-ui 53b74df; worktrees main + phase-75 (left alone);
`git status --short` 101 (= 98B1 close); files outside docs/ newer than docs/completed/PHASE_98B1_CORRECTION_RESULT.md: none.
Planner findings: (1) roles are fail-closed in rules (firestore.rules:56-66); the app creates roles/admin and roles/staff
only when an admin opens Users & Roles (roleService.ts:601, RoleManagementModal.tsx:54). (2) Hosting predeploy runs
`npm test` and scripts/writePlatformValidationReport.ts, which calls `git rev-parse HEAD` (:30, :72); lab copies have no
.git, so a hosting deploy from a lab folder is expected to fail (not run). (3) Job settings doc system/jobIdSettings
(allocateJobNumber.ts:51, readSettings :100-110, currentSequence = next number :240); certificate abbreviation
system/companyInfo.companyAbbreviation (allocateCertificateNumber.ts:34, :183). (4) Customer ID settings: the app writes
its own default "CUS" doc (customerIdService.ts:7-14, :61) — left to Settings.
Owner rulings:
- R1 A failed install resumes from the step it stopped at; nothing existing is overwritten; "empty project" only before the first write.
- R2 Fix the Platform Validation report script so it works without .git (source commit from docs/INSTALL_RECORD.md) — 98B2b.
- R3 Installer creates roles/admin and roles/staff with the app's lists, guarded by a twin test.
- R4 Split 98B2 into 98B2a (secret + data, no deploy) and 98B2b (npm ci, deploy, Cloud checks, R2).
- R5 Company Information from the installer: name + abbreviation only (address, phone, logo in the app).
- R6 Before storing the App Password: one test e-mail from the sender to the first admin; failure = nothing stored.
- R7 "Install" is a new section of the window working on an existing lab folder (resumable).
- R8 Guard against nested copies (parent folder that is itself a lab folder / named LIMS-*).
- Five statements for 98B2a agreed as sent in Thai.
Prompt: `docs/PHASE_98B2A_PROMPT_INSTALL_LAB_DATA.md` (Claude Opus 5.5 · High; 273 lines, LF,
md5 b682b71b1589e8baa41663c9e265e872).
Open for 98B2b INTERROGATE: the lab copy must be re-made (or refreshed) after R2 changes the report script, while the
test project will already hold 98B2a data — decide then (new test project, or a refresh step).

**98B2a planner VERIFY (2026-12-14 ~13:5x, on disk, read only, in the 98B1 chat) — NOT YET PASSED (one gap):**
RESULT md5 f1b7863c1a1937378011d0e439e927b2 = the owner upload; prompt md5 b682b71b1589e8baa41663c9e265e872.
HEAD 53b74df; main .firebaserc md5 026ff94f7d19ed8f9c8b40c1506660ae, .env date unchanged; no firebase-debug.log;
installer/ holds only the three .py files. Files outside docs/ newer than the prompt: exactly labSeed.ts, seedLab.ts,
phase98b2aLabSeed.test.ts, installer_core.py, lims_installer.py, test_installer_core.py; md5s = the RESULT table.
seedLab.ts read: main() returns [code, payload] at every stop; usage / key / scs-lims / --project mismatch /
GOOGLE_CLOUD_PROJECT refusals and input validation all return before initializeApp (:224); writes use create() only
(:247, :264), Auth createUser without password (:253); 'different' -> exit 4 with nothing written; re-plan after
writing must be all 'same'; one printer finish() (:61) chained at :301.
GAP: RESULT §6 vitest row is the unfilled placeholder "VITEST_RESULT" — whole-suite result not reported (Done-when 1
needs it). test-results/vitest-report.json is from 2026-12-11 (npx vitest run does not write it), so no disk evidence.
Reported (not re-run): gate 21/21 before Task 2; unittest 79/79 (44 old unchanged + 35 new); tsc 0; new TS files
type-checked separately exit 0; build not run (reason holds: only a new test in src/).
Owner ruling 2026-12-14 (clickable): RESULT finding 1 ACCEPTED — Check install may let the Firebase CLI turn on the
Secret Manager API (no data written); the check line says so.
Accepted from the RESULT: FIREBASE_DEBUG_PATH=\\.\NUL for every Install-section CLI call (the CLI would otherwise log
the base64 secret to firebase-debug.log on a failed exit); tsc covers no new file (finding 3); git grep needs
--untracked (finding 4). Planner prompt errors: finding 3/4/5/6 (tsc scope, git grep on untracked files, server-time
fields in company/role docs, line numbers).
Open for later: finding 8 — once the app is in use (lastLogin set, roles/company edited) Check install step 6 says
'different' and fails, so Install cannot be re-run on a live lab (98B3 "change sender e-mail" must not rely on it).

**Next step:** owner has Claude Code (Claude Sonnet 5.5 · Effort: Low) run `npx vitest run` once and fill the
VITEST_RESULT row of docs/PHASE_98B2A_RESULT.md; planner re-checks that row, then the owner test run (Done-when 2-5).

**98B2a planner VERIFY — Done-when 1 PASSED (2026-12-14 ~14:0x).** RESULT now md5 310be1caf538d702842f74baf630929c
(= owner upload); diff against the earlier version: ONLY line 170 changed — vitest **363 files / 6623 tests passed,
0 failed**, exit 0 (= 362 + 1 file, 6602 + 21 tests). The six code files keep the md5s of the RESULT table; no
firebase-debug.log; .firebaserc md5 unchanged.

98B2a owner test run on test-installer-53592 (Done-when 2-5) PASSED 2026-12-14 ~14:30-14:47 (+07), recorded in the
RESULT section 10 (owner screenshots; checker read only: owner's Chrome, lab folder, main folder). Inputs: company/abbr
SCS, system name "Test", sender scs.lims1@gmail.com, admin seela.him@gmail.com, Job SCS/CAL from 1, yearly reset on.
Firestore holds exactly roles/admin, roles/staff, system/companyInfo, system/jobIdSettings, system/emailSettings,
users/96FHH2GPLGWPPvdjlgphBWWXyIN2 (admin); Secret Manager GMAIL_APP_PASSWORD 1 version; second Install wrote nothing.

**Phase 98B2a CLOSED 2026-12-14 by the owner (chat "ต่อเฟส 98B2b", clickable choice "ปิดเลย").** Prompt and RESULT
moved to docs/completed/ (md5 before = after: prompt b682b71b1589e8baa41663c9e265e872, RESULT
ab7114b7061aea06d829e3be795cdc85 — the RESULT now includes section 10); this file renamed from PHASE_98B1_STATUS.md
(size 29775 and date unchanged by the rename). Not committed (owner's timing). Nothing deployed.
Planner re-check at closing (read only): main .firebaserc md5 026ff94f7d19ed8f9c8b40c1506660ae, .env 2026-05-18
16:50:12 +07, no firebase-debug.log in the main folder.

## 98B2b INTERROGATE — 2026-12-14 (chat "ต่อเฟส 98B2b", owner clickable choices)
Planner pre-work (read only, owner's PC): feature/trace-ui 53b74df; worktrees main + phase-75 (left alone).
Planner findings (read): firebase.json hosting predeploy = `npm test`, `npx tsx scripts/writePlatformValidationReport.ts`,
`npm run build`; functions predeploy `npm --prefix "$RESOURCE_DIR" run build`; targets firestore (rules + indexes),
storage, functions (codebase default), hosting (dist). writePlatformValidationReport.ts calls git at :72-73 (rev-parse)
and :91 (status --porcelain) in local mode; DEPLOY_TARGET_LABEL env at :93. All 10 exported functions
(functions/src/index.ts:14-21) are callables with `invoker: 'public'`; no event triggers. Invoker binding is a
post-create IAM step of firebase-tools (docs/completed/PHASE_35C_RESULT.md §8.5-8.6: 403 when missing, 401 when the
door is open but no auth). signBlob: verifyLoginCode needs "Service Account Token Creator" on the functions' runtime
service account (docs/completed/PHASE_75_RESULT.md U4, :86, :292-312; iamcredentials API).
Owner rulings:
- D1 Test lab folder gets the new code through a NEW installer action "Update program files" (copy code from the main
  folder into an existing lab folder, never .env / .firebaserc / install-state.json / docs/INSTALL_RECORD.md; record it
  in INSTALL_RECORD.md). Reusable for real lab updates later.
- D2 Deploy step by step with resume: functions -> Firestore rules + indexes -> Storage rules -> hosting, each step
  recorded in install-state.json; npm ci (lab root + functions) before deploy.
- D3 Cloud checks: installer probes a callable over HTTP (401 = door open, 403 = closed, then steps); signBlob: installer
  shows click-by-click Cloud Console steps (Token Creator); proof = the owner's real e-mail-code sign-in on the lab site.

- L1 Window layout: three tabs (Create lab folder / Install / Update & Deploy).
- Five statements for 98B2b agreed as sent in Thai (7 acceptance points; NOT DOING: no delete in Update, no scs-lims
  deploy, no 98B3, no Install re-run on a live lab, no build_force_workbook_v2.py URL fix, no program-set Cloud
  permissions / gcloud, no custom domain, no commit, no GitHub workflows).
Prompt: `docs/PHASE_98B2B_PROMPT_UPDATE_DEPLOY.md` (Claude Opus 5.5 · High; 250 lines, LF,
md5 048c90b065b2ff4d5f1d3ce400eccaa6). Planner-unverified items left for Claude
Code to prove: first functions deploy cleanup-policy question under --non-interactive; default hosting site on a new
project; Storage-not-set-up error text / read-only bucket check; the functions runtime service account and the source
of the project number.

**98B2b planner VERIFY (2026-12-14 ~15:4x, on disk, read only) — NOT YET PASSED (one gap):**
RESULT md5 0069b14951bee8791eba152a881f2661 (368 lines) = the owner upload. HEAD 53b74df; `git status --short` 109;
main .firebaserc md5 026ff94f7d19ed8f9c8b40c1506660ae, .env date unchanged; no firebase-debug.log; installer/ holds only
the three .py files. The six files' md5s = the RESULT table (platformValidationSource.ts 61ca63de..., 
writePlatformValidationReport.ts aeaa4934..., phase98b2b test 41353226..., installer_core.py f29621d2...,
lims_installer.py d7a36289..., test_installer_core.py 98f007a9...). Planner re-derived the existing-test proof:
test_installer_core.py lines before the 98B2b block (:1030) + the main guard (:1700) = md5 98672fdc7f548ea8356a0fb786c3ad1e
(= the 98B2a file) — the 79 old tests are unchanged. No .only/.skip in the new vitest file.
Code read: report script git diff +46 -4 — git mode values only moved into readSourceInfo (same lines), new lab-copy
branch, lab-copy reminder, CI untouched; deploy_command (installer_core.py:1346) validates the project id (refuses
scs-lims), always --project <id> --non-interactive, no --force/--debug; cleanup_policy_command (:1375)
functions:artifacts:setpolicy --days 1; apply_update (:1121) copies via .tmp + os.replace, never deletes, refuses a
leftover .tmp; protection (:1020-1039) covers node_modules, .env*, .firebaserc, install-state.json, deploy-state.json,
docs/INSTALL_RECORD.md, dist/, functions/lib/, docs/validation-reports/; door_verdict (:1434) 401/UNAUTHENTICATED PASS,
403 FAIL.
GAP: RESULT §5 vitest row is the placeholder "VITEST_PENDING" — whole-suite result not reported (Done-when 1).
Reported (not re-run): gate 9/9 before Task 2; unittest 118 (79 + 39) 0 failed; tsc 0; separate type-check 0; build not
run (reason holds: no app source edited).
RESULT findings accepted by the planner (inside scope): 1 (9 functions, not 10 — planner error); 3 hosting default-site
check line; 4/5 Storage via `deploy --only storage --dry-run`; 6 runtime account <projectNumber>-compute@ from
projects:list projectNumber, cross-checked with the web app id; 7 key file in the tab; 8 eight check lines; 9
docs/validation-reports protected; 10 no record section when nothing is new; 11 uncommitted count = all program files
modified/untracked at the source HEAD; 12 Done-when 6 reads "first paragraph is LAB COPY DEPLOY"; 13 show-toplevel check;
14 line numbers. Owner rulings 2026-12-14 (clickable): finding 2 ACCEPTED — on the cleanup-policy failure the installer runs
functions:artifacts:setpolicy --days 1 (no --force) and deploys functions once more; finding 5 ACCEPTED — Check deploy
line 6 uses the storage dry run, which may turn on APIs (no data written; the line says so).

**98B2b planner VERIFY — Done-when 1 PASSED (2026-12-14 ~15:5x).** RESULT now md5 03fc278c19aba3cd36f521d759650dc0
(= owner upload); diff against the earlier version: ONLY line 278 changed — vitest **364 files / 6632 tests passed,
0 failed**, exit 0, 830 s (= 363 + 1 file, 6623 + 9 tests). The six code files keep the md5s of the RESULT table;
.firebaserc md5 unchanged; no firebase-debug.log; installer/ holds only the three .py files.

**98B2b owner test on test-installer-53592 (2026-12-14 15:52-16:33 +07, owner screenshots):**
- Update program files 15:52:14 PASS. Check deploy first run: line 6 FAIL "Firebase Storage is not set up" (expected
  path); owner set up Storage in the console; second run 8/8 PASS (project number 124257896073 = .env app id; default
  hosting site found).
- Deploy: npmRoot 15:58:21, npmFunctions 15:58:35, functions 16:03:24 (cleanup-policy path ran: setpolicy 1 day, then
  deployed again), firestore 16:04:02, storage 16:04:27, hosting 16:13:13 (whole suite in the lab: 364 files / 6632
  tests, 0 failed, 425 s), door 16:13:14 PASS HTTP 401.
- First sign-in (16:19, code e-mail from scs.lims1@gmail.com arrived, subject "Test sign-in code"): FAIL
  auth/insufficient-permission [500], then "code wrong or expired" [403] (one-time code used up). Planner Chrome check
  (read only): the compute account 124257896073-compute@ had only Editor, no Token Creator on itself. Owner granted it
  from the window's steps; sign-in then PASSED (owner screenshot 16:33: Jobs page, "seela.him@gmail.com · Admin").
- Planner Chrome check (read only, tab closed): https://test-installer-53592.web.app/settings shows all admin cards
  incl. Users & Roles and Sender E-mail. Firestore system/emailSettings: systemName "LIMS login", updatedAt 16:32:07,
  updatedBy 96FHH2GPLGWPPvdjlgphBWWXyIN2 — the owner saved a new system name through the app's Sender E-mail modal
  (first real Save of that modal on a deployed site; sender unchanged, so no test send).
- Planner on disk (lab folder granted READ-ONLY): deploy-state.json 7 times, programStamp
  53b74df8…@2026-12-14T15:52:14+07:00; INSTALL_RECORD.md has exactly one "## Program update (Phase 98B2b)" (14 new,
  1 changed, 1478 unchanged, 5 lab-only; last uncommitted heading 118); lab .env / .firebaserc dates 11:52 (98B1) and
  install-state.json 14:28:30 unchanged; lab report scripts md5 = main; new report
  platform-validation-local-2026-12-14T09-11-56-044Z-53b74df8b49a.md, first paragraph "LAB COPY DEPLOY", target
  "live: test-installer-53592 (LIMS installer)", 118 uncommitted; no firebase-debug.log in lab or main; main .firebaserc
  md5 026ff94f7d19ed8f9c8b40c1506660ae, .env date unchanged.
  Note: the lab's docs/validation-reports also holds main-folder reports from 2026-12-11, copied by the 98B1 Create
  (before 98B2b protected that folder for updates) — for a later Create rule, owner decides.
- 16:40:12 the owner pressed Update program files again: ONE changed file, docs/PHASE_98B2A_STATUS.md (the planner had
  edited it in the main folder while recording this test). The program stamp changed, so (by design, D2) every deploy
  step became pending and Deploy ran all 7 again 16:42-16:52, all PASS, door 401; second LAB COPY report
  platform-validation-local-2026-12-14T09-51-16-551Z-53b74df8b49a.md. INSTALL_RECORD.md now has TWO
  "## Program update (Phase 98B2b)" sections (15:52:14 and 16:40:12). Lab .env / .firebaserc / install-state.json unchanged.
  Finding for a later phase (owner decides): Update copies docs/ like Create, so a docs-only change (a STATUS or prompt
  file) changes the program stamp and forces a full redeploy (~10 min). Candidate fix: leave docs/ phase files out of
  Update, or out of the stamp.
- 16:5x step 10 (no Update pressed; Check update showed 1 changed file = this STATUS file again): Check deploy 8/8 PASS,
  line 8 "same program as the last deploy; ... pending: none (Deploy will only print the steps below)". Owner accepted
  this as the "already done" evidence.

**Phase 98B2b CLOSED 2026-12-14 by the owner (clickable choice "ปิดเลย").** Prompt and RESULT moved to docs/completed/
(md5 before = after: prompt 048c90b065b2ff4d5f1d3ce400eccaa6, RESULT 03fc278c19aba3cd36f521d759650dc0); this file renamed
from PHASE_98B2A_STATUS.md. Not committed (owner's timing). scs-lims not deployed.
Open items carried for the series:
- (a) docs-only changes trigger a full lab redeploy via Update (finding above) — owner decides in a later phase.
- (b) lab docs/validation-reports holds main-folder reports copied by the 98B1 Create — Create could skip that folder.
- (c) 98B2a finding 8: Install cannot be re-run on a live lab ('different' items) — 98B3 must not rely on it.
- (d) Token Creator is a manual console step per lab (the window prints it; the first sign-in fails until it is set) —
  consider showing it BEFORE the owner first signs in (already printed at the end of Deploy).
- (e) SCS end-of-series deploy still open: seed script (real values) -> functions -> rules -> hosting (E6), then a real
  Sender E-mail Save and a sign-in code on the SCS live site.
- (f) Test project test-installer-53592 and the lab folder Desktop\LIMS-testlab are kept for 98B3; key file on the Desktop.

**Next step:** 98B3 prompt written (section "98B3 INTERROGATE" below). Owner runs it in Claude Code (Claude Opus 5.5 · High), then returns docs/PHASE_98B3_RESULT.md to this chat for planner VERIFY.

## 98B3 INTERROGATE — 2026-12-14 (chat "เริ่ม 98B3", owner clickable choices)
Planner pre-work (read only, owner's PC): feature/trace-ui 53b74df; worktrees main + phase-75 (left alone);
`git status --short` 109; files outside docs/ newer than docs/completed/PHASE_98B2B_RESULT.md: none; main .firebaserc
md5 026ff94f7d19ed8f9c8b40c1506660ae, .env date unchanged.
Planner findings: (1) updateEmailSettings.ts:83-114 test-sends FROM a new sender with the server's secret, so the app
alone can never move to another Gmail address. (2) The secret is bound by requestLoginCode (loginCode.ts:137),
sendTestEmail (:41), updateEmailSettings (:45); a function keeps the version it was deployed with until redeployed
(firebase-tools issue #6905) — the action must redeploy those three. (3) An e-mail outage of a few minutes during the
change is unavoidable without two-password support. (4) The app does not read updatedBy / lastTestedAt.
Owner rulings:
- S1 One action covers new address + App Password, and same address + new App Password.
- S2 Installer does all: test e-mail -> new secret version -> redeploy the 3 e-mail functions -> write senderEmail
  (address change only; system name kept).
- S3 scs-lims stays refused; lab folders only.
- S4 Owner test with scs.lims1@gmail.com + a NEW App Password on test-installer-53592 (old App Password NOT revoked —
  scs-lims uses it); the address-change path is proven by tests only.
- Five statements agreed as sent in Thai (new 4th tab "Sender e-mail"; requires the lab's last Deploy complete;
  no deploy-state/install-state writes; no resume file; NOT DOING: functions/ or src/ app code, scs-lims, destroying
  old secret versions, system name, Install re-run, open items (a)-(d), hosting/rules deploy, commit, two-password support).
Prompt: `docs/PHASE_98B3_PROMPT_CHANGE_SENDER.md` (Claude Opus 5.5 · High; 215 lines, LF, md5 37983e607cdc8a8a7aeda84f76800794).
Owner note for the test: do NOT press "Update program files" on the test lab before the 98B3 test.
