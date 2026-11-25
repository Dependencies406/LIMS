# Email notifications series status — Phase 75 CLOSED (2026-11-09); Phase 76 not yet chosen

New series: the app sends email (notices + related PDF files). Opened from a planning chat on 2026-11-09.
Closed prompts: `docs/completed/PHASE_75_PROMPT_EMAIL_CODE_LOGIN.md` (Opus 5 · Maximum), Earlier: `docs/completed/PHASE_74_PROMPT_TEST_EMAIL.md`.
**Next step:** none open. Wait for the owner to bring the next piece of work (remaining R2 emails: job Assign notice,
signed Request PDF to the customer, other notices; audit trail of sends still undecided).

**Planner: read `docs/reference/PROJECT_INSTRUCTION.md` first and follow it exactly** (role, the loop, the five
INTERROGATE items agreed BEFORE any prompt file, prompt file structure, model + effort). Then the CLAUDE.md pre-work
checklist, then INTERROGATE, then `docs/PHASE_<N>_PROMPT_<NAME>.md`.

| Phase | Work | State |
|---|---|---|
| 74 | Shared `sendEmail()` (Nodemailer, Gmail SMTP) + `sendTestEmail` Cloud Function (admin only, sends to caller's own login email) + one "Send Test Email" card in Settings. | **CLOSED 2026-11-09 — owner ran steps a–c, live test done** |
| 75 | Sign in with a code sent by email as the MAIN way; email+password kept but hidden (secret URL / logo taps). | **CLOSED 2026-11-09 — live; code + password sign-in work; check 5 passed** |

## Owner rulings (2026-11-09)
- **R1** Email goes through a personal Gmail account + SMTP with Nodemailer (free). Chosen over Workspace SMTP, Resend,
  Brevo, MailerSend, Amazon SES.
- **R2** Emails wanted (order not decided): (1) temporary password / OTP code at Log in, (2) job Assign notice,
  (3) signed Request PDF sent to the customer, (4) other notices, mostly with a job-related PDF attached.

## Owner decisions in INTERROGATE (2026-11-09)
- **D1** Branch: stay on `feature/trace-ui`.
- **D2** New dependency approved: `nodemailer` + `@types/nodemailer`, in `functions/` only.
- **D3** Trigger: one card in Settings (Settings is already admin-only via `AdminRoute`, `src/App.tsx:142-149`).
- **D4** Scope: shared `sendEmail()` + test function. Audit trail, OTP, Assign notice, PDFs → later phases.
- **D5** Sender address: `scs.lims1@gmail.com`.
- **D6** The owner runs `firebase deploy` himself; Claude Code does not deploy.

## Owner setup done (2026-11-09)
- Dedicated Gmail account for the system created; 2-Step Verification on.
- App Password "SCS LIMS 2" created. (An older, unused one named "SCS LIMS" is still listed in the Google account.)
- Stored as Firebase secret `GMAIL_APP_PASSWORD` in project `scs-lims` (owner ran `firebase functions:secrets:set`).
  Owner ran `firebase functions:secrets:get` as Phase 74 owner step a; the live test email worked (2026-11-09).
- Never ask the owner to paste the App Password in chat or put it in any file.

## Facts checked by planner (2026-11-09)
- `functions/`: Node 22, firebase-functions ^7.3.2, firebase-admin ^14.3.0, TypeScript. All functions use
  region `asia-southeast1`. Before Phase 74 there was no `nodemailer` and no `defineSecret`; Phase 74 added both.
- Repo at that time: branch `feature/trace-ui` (not `master`), 7 modified uncommitted files in src/, untracked docs.
  Re-check at start — do not rely on this line.
- Gmail limits (Google / Nodemailer docs): 500 recipients per rolling 24 h (each To/Cc counts); From is always the
  Gmail address; changing the Gmail account password revokes the App Password; Google may block sign-ins it finds
  unusual (servers). Nodemailer docs say Gmail is not built for automated sending.
- Cost: Cloud Functions within the Blaze no-cost quota; Secret Manager free tier 6 active versions + 10,000 access/month.

## Open questions from the Phase 74 planning chat — ANSWERED (kept for history)
Answers: 1 → D1 + D2. 2 → D5. 3 → D7. 4 → shared `sendEmail()` built in Phase 74; hashed codes with expiry and
try limit are in the Phase 75 prompt; audit trail of sends NOT decided yet (still open); send failures show as red
messages (Phase 74), no owner alert yet.
1. Which branch does the email work go on? (see repo line above)
   Also: `nodemailer` is a NEW dependency. STANDING CONSTRAINTS require the owner's explicit decision —
   get a clear yes in INTERROGATE before any prompt adds it.
2. The sender Gmail address (not a secret — goes in config).
3. Which email comes first after the test email works?
4. Planner proposals, not yet accepted: one shared `sendEmail()` for every email (so the provider can change later —
   plug-and-play product plan); every send written to the audit trail (what, to whom, when, ok/failed); OTP codes stored
   hashed in Firestore with expiry and a wrong-try limit; send failures visible to the owner.

## VERIFY (planner, 2026-11-09) — read from the repo, not only from the RESULT
1. PRE-WORK: reported. Branch `feature/trace-ui`, one worktree at `4cf4cb4`, dev server PID 40788 runs vite from
   `C:\Users\seela\Desktop\LIMS-New`, nothing from LIMS-New-Backup. OK.
2. ACCEPTANCE "Done when" 1: met. Tests 278/4920 → 279/4922, 0 failed (RESULT §2). Functions build re-checked by planner:
   `tsc -p functions --noEmit` exit 0. Root vite build: RESULT §4 only (not re-run by planner).
   Items 2–3 need the owner's deploy + live test. Item 4 checked in code: `functions/src/sendTestEmail.ts:42-54`
   (auth → admin → email order; `String(role).toLowerCase() !== 'admin'`).
3. SCOPE: `git status` / `git diff --stat` show only the 9 named files (+ the 7 pre-existing modified files, same line
   counts). Root `package.json`, `package-lock.json`, `firestore.rules`, `firebase.json`: no diff.
4. TESTS: `SettingsPage.phase48g.test.tsx` — `git diff HEAD` empty. No existing test changed.
5. SECRET: no value in any file. `sendEmail.ts:39` reads the secret only when building the transport; the catch block
   (`sendTestEmail.ts:79-88`) logs code/responseCode/command only.
6. Dependencies: nodemailer 10.4.0 has no dependencies of its own (lock file). `npm audit --package-lock-only` in
   functions/: 18 findings (12 moderate, 5 high, 1 critical), none from nodemailer or @types/nodemailer — all come
   from firebase-admin / google-cloud / express-side packages that were there before.

### Planner errors disproved by Phase 74 (my prompt was wrong)
- services.json path: nodemailer 10 keeps it at `dist/well-known/services.json` (the old `lib/...` name still
  resolves via the `exports` map).
- `@types/nodemailer` is not needed: nodemailer 10 ships its own types. Left installed (approved D2); can be removed later.
- The secret-check `git grep` sees only tracked files; new files need `--untracked`.
- Firebase client appends ` [403]` to HttpsError messages; SettingsPage strips it.

### Deviations by Claude Code (noted, not blocking)
- Ran `firebase functions:secrets:access --help` (forbidden command, but help only, no secret name; nothing read).
- Changed `SettingsPage.tsx` CRLF→LF to match `.gitattributes`; net diff is 41 added lines, 0 removed.

### Open items for the owner
- O1 DONE 2026-11-09: owner reports he ran steps a–c (secrets:get, deploy sendTestEmail, Send Test Email in Settings).
- O2 `docs/PHASE_73_CUSTOMER_MATCH_REPORT.xlsx` (untracked, listed in the planner's repo read earlier on 2026-11-09)
  is gone; not found anywhere in the project folder. Owner to say whether he moved/deleted it.
- O3 `CLAUDE.md` dev-server path still says `OneDrive\Desktop` (real: `Desktop`). Out of scope so far.
- O4 Next email after the test works (R2 list) — decide in the next INTERROGATE.

## Phase 75 — INTERROGATE (2026-11-09)
Owner choices:
- **D7** First email after the test: the login code (OTP).
- **D8** Kind: sign-in with a code from email (passwordless). (First agreed as an EXTRA option; changed by **D9** below:
  the code is the MAIN way and the password form is hidden.)
  Owner was told: this adds convenience, not security. Full 2-step (code after password, enforced server-side) was
  rejected for now: `firestore.rules` has 76 match blocks and 145 `request.auth != null` checks with no shared helper.

Facts checked by planner (2026-11-09):
- Login today: `src/contexts/AuthContext.tsx:77-79` (`signInWithEmailAndPassword`); `src/components/LoginPage.tsx`
  (135 lines) calls `login()` from `useAuth()`, then `navigate('/jobs')`.
- `signInWithCustomToken` is not used anywhere in `src/` or `functions/src/`.
- `firestore.rules:1144` default rule denies all other paths, so a new server-only collection needs no rule change
  (Admin SDK bypasses rules).
- `firestore.rules:804` (report_templates) compares `request.auth.token.email`. Whether a custom-token sign-in
  carries the `email` claim is UNVERIFIED — the phase must prove it.
- `User.isActive?: boolean` exists (`src/types/index.ts` ~:65).
- UNVERIFIED: `createCustomToken` in Cloud Functions may need the IAM role "Service Account Token Creator" on the
  functions' service account (owner setup step).

AGREED by the owner 2026-11-09 (full text in the Phase 75 prompt) — GOAL / ACCEPTANCE / SCOPE / BLAST RADIUS / NOT DOING and code rules
(6 digits, 10 min, 5 wrong tries, 60 s resend wait, max 5 codes per email per hour, same answer for unknown emails,
inactive users refused, code stored hashed in a server-only collection).

### Update (2026-11-09, later)
- **D9** Email-code login is the MAIN way on the login page. Email+password login stays working but is HIDDEN.
  It opens only by (a) the URL `/login?mode=password`, or (b) tapping the logo on the login page 5 times in a row.
  Owner did NOT choose "show password login automatically when the code email fails". Known risk, told to owner:
  if Gmail stops sending, staff who do not know (a)/(b) cannot sign in.
- Planner check: no `setPersistence` call in `src/` (grep, exit 1); `auth = getAuth(firebaseApp)` at
  `src/services/firebase.ts:53`. Web default persistence is believed to be "local" (stays signed in) — UNVERIFIED
  in this app, phase must not change it.
- Users still need a password at creation (`src/services/userService.ts:257`); unchanged in Phase 75.
- Owner agreed the five INTERROGATE items + code rules on 2026-11-09. Prompt written same day.
- Planner check after writing: no existing test under `src/` mentions `LoginPage` or `AuthProvider` (grep, no hits).

### First EXECUTE run (2026-11-09) — stopped correctly at pre-work, nothing changed
- The Claude Code app ran it in its own worktree `.claude\worktrees\phase-75-email-code-login-5aad3b`, branch
  `claude/phase-75-email-code-login-5aad3b`, made from `origin/master` 0a77e73 (73 behind / 6 ahead of
  feature/trace-ui). No `functions/`, no Phase 74 files (untracked → in no commit). Two stop conditions hit.
- Planner checked (2026-11-09): main checkout unchanged (`git diff --stat` = Phase 74 state, no Phase 75 files);
  worktree HEAD = origin/master = 0a77e73; `git status --ignored -uall` in it: empty.
- **D10** Owner: archive that Code session (app removes the empty worktree). Re-run in the main folder, no worktree.
- Prompt edited before re-run: must run in the main folder; one worktree expected; leftover branch
  `claude/phase-75-email-code-login-5aad3b` is known, not a stop, not to be deleted; dev-server proof by fetching
  `/src/services/emailService.ts` from :5173.
- Lesson: while Phase 74/75 work is uncommitted, every phase must run in the main folder, never an app worktree.

## Phase 75 — VERIFY (planner, 2026-11-09), read from the repo
1. PRE-WORK: main folder, branch feature/trace-ui, dev-server proof by fetching emailService.ts from :5173. Two worktrees
   listed (the D10 archive did NOT remove the app worktree); Claude Code stopped, owner said continue. Leftover worktree
   + branch `claude/phase-75-email-code-login-5aad3b` still exist, untouched, = origin/master 0a77e73. Not deleted
   (CLAUDE.md RULE 6); a decision for the owner later.
2. TESTS (RESULT §2): 279/4922 → 282/4994, 0 failed; +72 new tests in 3 new files; no existing test modified.
3. SCOPE: `git status` shows only the 11 named files added to the Phase 74 state. `git diff HEAD --stat` on
   firestore.rules, storage.rules, firebase.json, root package.json/lock: empty.
4. Code read by planner: `functions/src/loginCodeRules.ts` (all 125 lines) and `functions/src/loginCode.ts:40-263`.
   Rules match the agreed values (TTL :13, tries :15, resend :17, per hour :19); codeMatches constant-time, 6 digits
   only (:55-60); wrong try committed before throwing (loginCode.ts:232-245); single use (:236); one error message
   for every failure (:51); token for the same uid, no claims (:255); no log line carries the code, hash, salt or email.
   AuthContext / firebase.ts / index.ts diffs: additions only, as specified.
5. Accepted the 7 additions in RESULT §9 (all stricter than the prompt).
6. Planner errors disproved (RESULT §11): D10 assumption wrong; deploy command needs quotes in PowerShell; my Done-when
   item 5 (report template) does not prove the email claim for an admin (`firestore.rules:804-805` admin bypass) —
   the Send Test Email check (`sendTestEmail.ts:57`) replaces it.
7. LIVE (owner, 2026-11-09): functions + hosting deployed; code sign-in and password sign-in both work.
   Not yet reported: check 5 (email claim). Check 3 (limits) not run live — covered by 47 rule tests + 34 scratch checks.

### Known limits carried forward (RESULT §12) — not decided
- Timing difference known vs unknown email; 25 guesses/hour/account; public functions can flood a staff address
  (5 emails/hour each) and Gmail's 500/24 h cap would stop code sign-in for everyone while the password form is hidden.
- `loginCodes` docs are never cleaned up. Pasting " 123456" with a leading space loses a digit (maxLength 6).
- Staff must be told the hidden way in (`/login?mode=password`) — hosting is live now.
- Check 5 PASSED (owner, 2026-11-09): signed in by code → Settings → Send Test Email → green, email arrived.
  So the custom-token ID token carries the `email` claim (`sendTestEmail.ts:57`). U5 closed.
- **Phase 75 CLOSED 2026-11-09.** Prompt and RESULT moved to `docs/completed/`.
