# Phase 74 — Test email through a shared sendEmail() (Gmail SMTP)

## Model and effort
**Claude Opus 5 · Effort: High**
New server code that handles a secret, plus a targeted edit to `SettingsPage.tsx`, which already has callers and a
test. The design is settled (see INTERROGATE below), so Maximum is not needed. The hard part is the secret: it must
never be printed, logged, written to a file, or put in a test. A second risk: `functions/src/index.ts` exports every
Cloud Function, so a build break there would block deploys of certificate and job number allocation.
**Stop the session (do not work around) if:** the branch is not `feature/trace-ui`; the pre-work shows more than one
worktree; `SettingsPage.phase48g.test.tsx` fails after your edit; any step would need the App Password value.

## Context for a fresh session
Governing documents: `docs/PHASE_74_STATUS.md` (owner rulings R1/R2, setup done), `docs/reference/PROJECT_INSTRUCTION.md`.
Previous phase: `docs/completed/PHASE_73A_RESULT.md` (customer import; unrelated to this phase's files).

INTERROGATE agreed with the owner on 2026-11-09:
- GOAL — An admin presses "Send test email" in Settings and receives one email from the system Gmail account, sent
  through a shared `sendEmail()` that every future email will use.
- ACCEPTANCE — see "Done when".
- SCOPE — the files listed in the prompt below, nothing else.
- BLAST RADIUS — `functions/src/index.ts` (all functions); `SettingsPage.tsx` (read by
  `src/pages/__tests__/SettingsPage.phase48g.test.tsx`).
- NOT DOING — OTP / login, job Assign notice, PDF attachments, emails to customers, audit trail writes, any change to
  `firestore.rules`, the root `package.json`, Hosting deploy, any commit.

Owner decisions (2026-11-09):
- D1 Branch: stay on `feature/trace-ui`.
- D2 New dependency approved: `nodemailer` and `@types/nodemailer`, in `functions/` ONLY.
- D3 Trigger: one card on the Settings page.
- D4 Scope: shared `sendEmail()` + a test function that calls it.
- D5 Sender address: `scs.lims1@gmail.com` (not a secret; a constant in one place).
- D6 The OWNER runs the deploy himself. Claude Code does NOT run `firebase deploy`.

Verified facts (planner read these on 2026-11-09):
- `functions/package.json`: Node 22 (`engines`), dependencies only `firebase-admin ^14.3.0`, `firebase-functions ^7.3.2`;
  `main` is `lib/index.js`; `build` = `tsc`. No `nodemailer` in `functions/node_modules`.
- `functions/tsconfig.json`: `module commonjs`, `strict true`, `include ["src"]`.
- `functions/src/index.ts:13-18` — re-exports pingFunctions, allocateCertificateNumber, lookupCustomerByPortalCode,
  allocateJobNumber, listEquipmentTypeNames.
- `functions/src/ping.ts:15-42` — the onCall pattern to copy: `onCall({ region: 'asia-southeast1', invoker: 'public' }, ...)`
  and `if (!request.auth) throw new HttpsError('unauthenticated', ...)`.
- `functions/src/allocateJobNumber.ts:35-37, 172-173` — Admin SDK init pattern: `if (!getApps().length) initializeApp();`
  then `getFirestore()`. `logger` from `firebase-functions/logger` (`:34`).
- No `defineSecret` is used anywhere in `functions/src` yet. The secret `GMAIL_APP_PASSWORD` was set by the owner in
  project `scs-lims` (status file; not checked by the planner).
- Admin rule: `src/contexts/AuthContext.tsx:96` — `isAdmin = currentUser?.role?.toLowerCase() === 'admin'` (role read
  from `users/{uid}`). `firestore.rules:112` compares `users/{uid}.role == 'admin'` (exact case).
- `src/App.tsx:142-149` — the `settings` route is wrapped in `<AdminRoute>`; `src/components/Layout.tsx:137` marks the
  Settings nav item `adminOnly: true`. So only admins see the Settings page; no extra UI gate is needed.
- `src/contexts/AuthContext.tsx:27-33` — `useAuth()` THROWS outside an AuthProvider.
  `src/pages/__tests__/SettingsPage.phase48g.test.tsx:11-42` mocks PermissionContext, router, useToast, hooks, two
  services and every modal, but NOT AuthContext and NOT `services/firebase`. Therefore: SettingsPage must NOT call
  `useAuth()`, and must NOT statically import a module that imports `./firebase`.
- `src/pages/SettingsPage.tsx:114` — `const { success: showSuccess, error: showError } = useToast();`
  `:64-75` `SettingsCardProps`; `:77` `SettingsCard`. `:23` already imports `MailIcon`.
  `:259-321` "Data & Equipment" section; `:323-341` "Coming Soon" section (contains the "Email Alerts" chip, `:328`).
- `src/services/firebase.ts:64` — `export const functions = getFunctions(firebaseApp, 'asia-southeast1');`
  and `httpsCallable` is re-exported (`:97`). Call pattern: `src/services/jobNumberService.ts:19, 45`.
- `vite.config.ts:17` — vitest includes only `src/**/*.{test,spec}.{ts,tsx}`. `functions/` has no test setup, so this
  phase adds no tests under `functions/`.
- Repo state seen by the planner: branch `feature/trace-ui`, one worktree, 7 modified files under `src/` (CustomerModal.tsx,
  CustomerCardView.tsx, CustomerDetailPage.tsx, referenceStandardVariables.test.ts, customerService.ts, forceUnits.ts,
  types/index.ts) and untracked docs. Re-check in pre-work; do not rely on this line.

The problem: the app cannot send any email yet. Before building OTP, Assign notices or PDF emails, we need proof that
a Cloud Function can send through the system Gmail with the stored App Password, through one shared send function.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_74_PROMPT_TEST_EMAIL.md — this file (the "Context" section is your map; do not re-survey)
  - functions/src/ping.ts — the onCall pattern to copy
  - functions/src/index.ts — where the new export goes
  - functions/src/allocateJobNumber.ts lines 30-40 and 165-180 only — Admin SDK init + logger pattern
  - src/pages/SettingsPage.tsx — the file you edit
  - src/pages/__tests__/SettingsPage.phase48g.test.tsx — must stay green, unmodified
  - src/services/jobNumberService.ts lines 1-60 only — httpsCallable pattern

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Then run the full test suite once (`npm test`) and record the BEFORE counts
(files / tests passed / failed / skipped).

## Task 1 — Gate: dependency + build (nothing else starts until this passes)
1. In functions/ only:
     npm --prefix functions install nodemailer
     npm --prefix functions install -D @types/nodemailer
   Record the exact versions written to functions/package.json.
   Confirm the root package.json and root package-lock.json are UNCHANGED (git diff --stat).
2. Confirm nodemailer knows Gmail: find the "Gmail" entry in
   functions/node_modules/nodemailer/lib/well-known/services.json and quote it in the RESULT
   (host / port / secure). If the file or entry is not there, STOP and report.
3. `npm --prefix functions run build` must pass BEFORE you write any new code
   (proves the install did not break the existing functions). Record the output.

## Task 2 — Shared sender: functions/src/sendEmail.ts (NEW)
- `import { defineSecret } from 'firebase-functions/params';`
  `export const gmailAppPassword = defineSecret('GMAIL_APP_PASSWORD');`
- `export const EMAIL_SENDER = 'scs.lims1@gmail.com';` — the ONLY place this address appears in functions/.
- `export interface SendEmailInput { to: string; subject: string; text: string; html?: string; }`
  `export interface SendEmailResult { messageId: string; }`
- `export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult>`
    * builds a nodemailer transport with `service: 'gmail'`, `auth: { user: EMAIL_SENDER, pass: gmailAppPassword.value() }`
    * `from` is `"SCS LIMS" <EMAIL_SENDER>`
    * returns `{ messageId }` from `sendMail`
- A header comment saying: every email in the app goes through this function; the provider can be changed here
  later without touching callers; any function that calls sendEmail must list `gmailAppPassword` in its `secrets` option.
- NEVER log, return, or throw a message that contains `gmailAppPassword.value()`.

## Task 3 — Test function: functions/src/sendTestEmail.ts (NEW) + one export line
- `onCall({ region: 'asia-southeast1', invoker: 'public', secrets: [gmailAppPassword] }, async (request) => ...)`
- Guards, in this order:
    1. no `request.auth` → HttpsError('unauthenticated', ...)
    2. read `users/{request.auth.uid}` with the Admin SDK (init pattern from allocateJobNumber.ts:172-173);
       if `String(role).toLowerCase() !== 'admin'` → HttpsError('permission-denied', 'Only an admin can send a test email.')
       (same comparison as src/contexts/AuthContext.tsx:96, so whoever can open Settings can use it)
    3. recipient = `request.auth.token.email`; if missing → HttpsError('failed-precondition', 'Your account has no email address.')
       The client does NOT choose the recipient. The function takes no input fields.
- Send with sendEmail(): subject `LIMS test email`, text body in English with one Thai line, containing the server
  time (ISO, plus Asia/Bangkok local time) and the recipient address. No HTML needed.
- On send failure: `logger.error('Test email failed', { uid, code: err.code, responseCode: err.responseCode, command: err.command })`
  (no message body, no password), then throw HttpsError('internal', `Email could not be sent (${err.code ?? 'unknown'}).`)
- Return `{ ok: true, to, messageId, serverTime }`.
- functions/src/index.ts: add ONE line `export { sendTestEmail } from './sendTestEmail';` after line 18. Change nothing else.
- `npm --prefix functions run build` must pass. Record the output.

## Task 4 — Settings card + client service
1. NEW src/services/emailService.ts:
   `export async function sendTestEmail(): Promise<{ to: string; messageId: string; serverTime: string }>`
   using `functions` and `httpsCallable` from './firebase' (pattern: jobNumberService.ts:19, 45), callable name 'sendTestEmail'.
2. src/pages/SettingsPage.tsx — targeted edit only:
   - Add a new section `<SectionHeader title="Email" />` between "Data & Equipment" (ends :321) and "Coming Soon" (:323),
     with ONE SettingsCard: icon MailIcon (already imported, :23), title "Send Test Email",
     description "Sends one test email from scs.lims1@gmail.com to your own login email. Proves the email setup works."
   - onClick: if a send is already running, do nothing; otherwise set a `sendingTestEmail` state, then
     `const { sendTestEmail } = await import('../services/emailService');` (DYNAMIC import — required, see Context:
     the phase48g test does not mock services/firebase), then showSuccess(`Test email sent to ${to}`), or on error
     showError with the error's message (Firebase HttpsError message). Clear the state in finally.
     While sending, show badge "Sending…".
   - Do NOT call useAuth() in SettingsPage. Do NOT touch the "Coming Soon" chips. No other change.
3. NEW test src/services/__tests__/phase74EmailService.test.ts (mock './firebase' / '../firebase' as needed):
   (a) calls httpsCallable with the name 'sendTestEmail' and returns result.data;
   (b) a rejected call rejects with the same error (not swallowed).

## Task 5 — Checks + Report
1. `npm test` — record AFTER counts. Every BEFORE test must still pass; SettingsPage.phase48g.test.tsx must pass unmodified.
2. `npm run build` (root, vite) must pass.
3. Secret check: `git grep -n -i "app password\|apppassword" -- . ':!docs'` and confirm no 16-letter App Password-like
   value was added in any changed file. Report what you ran and the output.
4. `git status` + `git diff --stat` — list every file you changed or created.
5. Write docs/PHASE_74_RESULT.md containing:
   - Pre-work output (branch, worktree list, node processes with full paths, git status)
   - Test counts BEFORE and AFTER (files / passed / failed / skipped)
   - nodemailer and @types/nodemailer versions; the quoted Gmail entry from services.json
   - functions build output (Task 1.3 and Task 3); root build result
   - Every file changed/created, with a one-line reason each; confirm root package.json/lock untouched
   - The secret check command and output
   - OWNER STEPS, numbered, plain language, for the owner to run himself in PowerShell at the project root:
       a. `firebase functions:secrets:get GMAIL_APP_PASSWORD` — before writing this step, confirm from
          `firebase functions:secrets:get --help` that it shows metadata only (not the value) and say what you saw.
          State clearly: never run `functions:secrets:access` (it prints the password).
       b. `firebase deploy --only functions:sendTestEmail` (deploys ONLY the new function).
       c. Start the dev server (`npm run dev`), sign in as admin, Settings → "Send Test Email", check the inbox.
       d. What each likely error means (e.g. EAUTH = Gmail refused the App Password).
   - Anything in this prompt that turned out to be wrong.

## Constraints
  - Touch ONLY: functions/package.json, functions/package-lock.json, functions/src/sendEmail.ts (new),
    functions/src/sendTestEmail.ts (new), functions/src/index.ts (one line), src/services/emailService.ts (new),
    src/pages/SettingsPage.tsx, src/services/__tests__/phase74EmailService.test.ts (new), docs/PHASE_74_RESULT.md (new).
    Anything else, stop and ask.
  - Do NOT touch the 7 already-modified files listed in Context, or their changes.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Dependencies: ONLY nodemailer + @types/nodemailer, ONLY in functions/ (owner decision D2). Nothing else.
  - Do NOT run `firebase deploy` of any kind (owner decision D6). Do NOT run `firebase functions:secrets:access`
    or `functions:secrets:set`. Never ask the owner for the App Password; never write it anywhere.
  - Do NOT change firestore.rules, firebase.json, the root package.json, or any other Cloud Function.
  - Do NOT write to the audit trail, Firestore, or send any email from this session.
  - Do NOT commit. The owner commits himself.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner can check each item himself:
1. `docs/PHASE_74_RESULT.md` exists; pre-work is reported; AFTER test counts = BEFORE + the new tests, 0 failed;
   functions build and root build both passed; only the files named in Constraints changed.
2. After the owner runs `firebase deploy --only functions:sendTestEmail`, he opens Settings as admin, presses
   "Send Test Email", sees "Test email sent to <his login email>", and the email arrives in that inbox
   From `SCS LIMS <scs.lims1@gmail.com>`, subject "LIMS test email".
3. If sending fails, the app shows a red error message (not silence).
4. A non-admin cannot open Settings (existing `AdminRoute`), and the function itself refuses a non-admin with
   "Only an admin can send a test email." (checked from code in the RESULT; live non-admin check optional).
