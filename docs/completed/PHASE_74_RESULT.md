# Phase 74 — Result: test email through a shared sendEmail() (Gmail SMTP)

Date: 2026-11-09 · Branch: `feature/trace-ui` · Nothing committed, nothing deployed, no email sent from this session.

## 1. Pre-work

```
git branch            → * feature/trace-ui   (others: feature/analysis-module, feature/calculation-trace,
                         feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list     → C:/Users/seela/Desktop/LIMS-New  4cf4cb4 [feature/trace-ui]     (one worktree)
git status            → ahead of origin/feature/trace-ui by 8 commits
                        modified (not mine): src/components/CustomerModal.tsx, src/components/customers/CustomerCardView.tsx,
                          src/pages/CustomerDetailPage.tsx, src/services/__tests__/referenceStandardVariables.test.ts,
                          src/services/customerService.ts, src/services/forceUnits.ts, src/types/index.ts
                        untracked: docs/PHASE_73_CUSTOMER_MATCH_REPORT.xlsx, docs/PHASE_74_PROMPT_TEST_EMAIL.md,
                          docs/PHASE_74_STATUS.md, docs/completed/PHASE_71..73 files, two docs/validation-reports/*.md,
                          serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json,
                          src/components/__tests__/phase71CustomerModalNumbering.test.tsx,
                          src/components/__tests__/phase72CustomerOfficePhoneTaxId.test.tsx
node.exe processes    → PID 37084  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
                        PID 40788  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
netstat :5173         → owned by PID 40788 (the vite process above)
```

- The dev server runs from the main project `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from LIMS-New-Backup.
- The untracked files also include two tests and one JSON file. The prompt mentioned only "untracked docs". Not a stop
  condition, and I did not touch them.
- `CLAUDE.md` still names `C:\Users\seela\OneDrive\Desktop\LIMS-New` as the healthy dev-server path. The real path is
  `C:\Users\seela\Desktop\LIMS-New`. I did not change CLAUDE.md (out of scope).

## 2. Test counts

| | Files | Passed | Failed | Skipped |
|---|---|---|---|---|
| BEFORE (`npm test`) | 278 | 4920 | 0 | 0 |
| AFTER (`npm test`) | 279 | 4922 | 0 | 0 |

AFTER = BEFORE + the new file `src/services/__tests__/phase74EmailService.test.ts` (1 file, 2 tests).
The AFTER run started before I changed SettingsPage.tsx's line endings from CRLF to LF (section 5). Only line endings
changed, not the text. After that change I ran the two affected test files again (phase74EmailService,
SettingsPage.phase48g): 2 files, 4 tests passed. `git diff --quiet` on SettingsPage.phase48g.test.tsx: no diff.
`src/pages/__tests__/SettingsPage.phase48g.test.tsx` passed and was not modified.

## 3. Dependencies (functions/ only)

- `nodemailer` **^10.4.0** (installed 10.4.0) in `dependencies`
- `@types/nodemailer` **^8.0.2** (installed 8.0.2) in `devDependencies`
- `functions/package-lock.json`: only two packages added (`node_modules/nodemailer`, `node_modules/@types/nodemailer`).
- Root `package.json` and root `package-lock.json`: `git diff --stat -- package.json package-lock.json` printed nothing,
  so they are unchanged.
- npm printed "18 vulnerabilities (12 moderate, 5 high, 1 critical)" after each install in functions/. I did not check
  whether any of them come from the new packages.

Gmail entry quoted from `functions/node_modules/nodemailer/dist/well-known/services.json`:

```json
"Gmail": {
  "description": "Gmail",
  "aliases": ["Google Mail"],
  "domains": ["gmail.com", "googlemail.com"],
  "host": "smtp.gmail.com",
  "port": 465,
  "secure": true
}
```

## 4. Builds

- Task 1.3 `npm --prefix functions run build` (after install, before any new code): `> build` / `> tsc`, exit 0, no errors.
- Task 3 `npm --prefix functions run build` (with sendEmail.ts, sendTestEmail.ts, index.ts line): `> build` / `> tsc`,
  exit 0, no errors.
- Root `npm run build` (vite): `✓ built in 1m 43s`, exit 0. The only warning is the existing "Some chunks are larger
  than 500 kB" one. The build put `emailService` into its own small chunk (`dist/assets/emailService-*.js`, 0.15 kB), so the
  dynamic import does split it out.
- `functions/lib/` and `dist/` are git-ignored (`.gitignore:55`, `.gitignore:15`).

## 5. Files changed / created

| File | Why |
|---|---|
| `functions/package.json` | nodemailer + @types/nodemailer (D2) |
| `functions/package-lock.json` | Lock for the two new packages |
| `functions/src/sendEmail.ts` (new) | Shared `sendEmail()`, `gmailAppPassword` secret, `EMAIL_SENDER` constant |
| `functions/src/sendTestEmail.ts` (new) | Admin-only `sendTestEmail` callable that sends to the caller's own login email |
| `functions/src/index.ts` | One line: `export { sendTestEmail } from './sendTestEmail';` |
| `src/services/emailService.ts` (new) | Client `sendTestEmail()` (httpsCallable `'sendTestEmail'`) |
| `src/pages/SettingsPage.tsx` | New "Email" section with one "Send Test Email" card + handler (41 added lines, nothing removed) |
| `src/services/__tests__/phase74EmailService.test.ts` (new) | 2 tests: callable name + data, error not swallowed |
| `docs/PHASE_74_RESULT.md` (new) | This file |

No other file was changed. The 7 files that were already modified are as I found them (`git diff --stat` shows the same
line counts as before: CustomerModal 120, CustomerCardView 12, CustomerDetailPage 4, referenceStandardVariables.test 8,
customerService 4, forceUnits 9, types/index 5).

Final `git diff --stat` (tracked files):

```
 functions/package-lock.json                        |  23 +++-
 functions/package.json                             |   4 +-
 functions/src/index.ts                             |   1 +
 src/components/CustomerModal.tsx                   | 120 ++++++++++++---------   (not mine)
 src/components/customers/CustomerCardView.tsx      |  12 ++-                     (not mine)
 src/pages/CustomerDetailPage.tsx                   |   4 +-                      (not mine)
 src/pages/SettingsPage.tsx                         |  41 +++++++
 .../__tests__/referenceStandardVariables.test.ts   |   8 ++                      (not mine)
 src/services/customerService.ts                    |   4 +                       (not mine)
 src/services/forceUnits.ts                         |   9 +-                      (not mine)
 src/types/index.ts                                 |   5 +                       (not mine)
```

Line endings: after the edit, `SettingsPage.tsx` had CRLF line endings on every line, while HEAD and `.gitattributes`
(`* text=auto eol=lf`) use LF. I cannot tell whether the file was CRLF before my edit. I set it back to LF. The diff above
(41 insertions, 0 deletions) is the same either way. All new files are LF, without a BOM.

## 6. How the code meets "Done when"

- **Admin only (Done 4):** `sendTestEmail.ts` reads `users/{uid}` with the Admin SDK. If `String(role).toLowerCase() !== 'admin'`
  (same test as `AuthContext.tsx:96`), it throws `permission-denied` "Only an admin can send a test email.". A missing user
  document gives `String(undefined)` = `"undefined"`, which is refused too. The guard order is auth → admin → email,
  as the prompt asks.
- **Recipient:** always `request.auth.token.email`. The function reads no input fields.
- **Email:** From `"SCS LIMS" <scs.lims1@gmail.com>`, subject `LIMS test email`. Plain-text body in English with one Thai
  line, the recipient, the server time in ISO (UTC) and in Asia/Bangkok.
- **Failure shows red (Done 3):** the function logs only `uid`, `code`, `responseCode`, `command` and throws
  `internal` "Email could not be sent (<code>)." SettingsPage shows it with `showError`.
- **Secret:** `sendEmail()` reads `gmailAppPassword.value()` only when it builds the transport. The value is never logged,
  returned or put into a message. `sendTestEmail` lists `secrets: [gmailAppPassword]`.
- **SettingsPage:** does not call `useAuth()`. It loads `emailService` with `await import(...)`. A second press while
  sending does nothing. The badge shows "Sending…". The "Coming Soon" chips are untouched.

## 7. Secret check

As written in the prompt:

```
git grep -n -i "app password\|apppassword" -- . ':!docs'
→ (no output, exit 1)
```

`git grep` searches only tracked files, so it cannot see the new files. I ran it again with `--untracked`:

```
git grep --untracked -n -i "app password\|apppassword" -- . ':!docs'
functions/src/sendEmail.ts:9:  * Secret: the Gmail App Password is the Firebase secret `GMAIL_APP_PASSWORD`.
functions/src/sendEmail.ts:10: * Any Cloud Function that calls sendEmail MUST list `gmailAppPassword` in its
functions/src/sendEmail.ts:11: * `secrets` option, or `gmailAppPassword.value()` is empty at run time and
functions/src/sendEmail.ts:20: export const gmailAppPassword = defineSecret('GMAIL_APP_PASSWORD');
functions/src/sendEmail.ts:39:     auth: { user: EMAIL_SENDER, pass: gmailAppPassword.value() },
functions/src/sendTestEmail.ts:23: import { gmailAppPassword, sendEmail } from './sendEmail';
functions/src/sendTestEmail.ts:38:     secrets: [gmailAppPassword],
```

All of these are the secret's *name* or the code that reads it at run time. None is a value. I also searched every changed
or new file for a 16-letter App-Password shape (`[a-z]{4} ?[a-z]{4} ?[a-z]{4} ?[a-z]{4}`). The only hits were two
existing English description sentences in SettingsPage.tsx (Customer ID, Unit Conversions). No password value is in any
file. I never saw the value, never asked for it, and never ran `secrets:set`.

**Mistake I made:** while checking the `secrets:get` help for owner step (a), I also ran
`firebase functions:secrets:access --help`. The prompt says not to run `functions:secrets:access`. That call had `--help`
and no secret name. It printed only the usage text ("access secret value given secret and its version…"), then did not
exit, and I stopped it. No secret was read or printed. I checked the output line by line before reading it.

## 8. OWNER STEPS (run these yourself in PowerShell at `C:\Users\seela\Desktop\LIMS-New`)

**a. Check that the secret exists (shows information about it, NOT the password):**

```powershell
firebase functions:secrets:get GMAIL_APP_PASSWORD
```

What I checked: `firebase functions:secrets:get --help` (firebase-tools 15.34.0) says
*"get metadata for secret and its versions"*. It shows the secret's versions and their state, not the value. You should
see at least one version marked ENABLED.

**Never run `firebase functions:secrets:access`.** Its own help says it is for "access secret value", so it prints the
App Password on the screen.

**b. Deploy only the new function:**

```powershell
firebase deploy --only functions:sendTestEmail
```

This deploys only `sendTestEmail`. The other functions are not redeployed. On the first deploy, Firebase may ask to give the
function access to the secret. Answer yes.

**c. Try it:**

1. `npm run dev` (if the dev server is not already running).
2. Sign in as an admin. Open **Settings**.
3. In the new **Email** section, press **Send Test Email**. The card shows "Sending…".
4. You should see a green "Test email sent to <your login email>".
5. Check that inbox (and the Spam folder). The email is From `SCS LIMS <scs.lims1@gmail.com>`, subject `LIMS test email`.

**d. What the likely errors mean (red message on screen):**

| Message | Meaning / what to do |
|---|---|
| `Email could not be sent (EAUTH).` | Gmail refused the login: the App Password is wrong, was revoked, or the Gmail account password was changed (that revokes App Passwords). Make a new App Password and run `firebase functions:secrets:set GMAIL_APP_PASSWORD` yourself, then deploy again (step b). |
| `Email could not be sent (ECONNECTION).` / `(ETIMEDOUT)` / `(ESOCKET)` / `(EDNS)` | The function could not reach smtp.gmail.com. Try again later. If it repeats, see the function log. |
| `Email could not be sent (EENVELOPE).` | Gmail refused the recipient address. |
| `Email could not be sent (EMESSAGE).` | Gmail refused the message (for example a sending limit; Gmail allows about 500 recipients per 24 h). |
| `Email could not be sent (unknown).` | Something else failed. See the log: Firebase console → Functions → sendTestEmail → Logs, entry "Test email failed" (it shows code, responseCode, command; never the password). |
| `Only an admin can send a test email.` | Your `users/{uid}` document's `role` is not `admin`. |
| `Your account has no email address.` | Your login has no email (e.g. a phone-only login). |
| `You must be logged in to send a test email.` | Not signed in / session expired. Sign in again. |
| `Test email could not be sent. Please try again.` | The function did not answer: not deployed yet, network down, or the call failed before reaching it. Check step b. |

If a deploy error mentions the secret (e.g. "secret … not found" or permission denied on the secret), step a will
show whether `GMAIL_APP_PASSWORD` exists in project `scs-lims`.

## 9. What in the prompt turned out to be wrong

1. **services.json path.** The prompt says `functions/node_modules/nodemailer/lib/well-known/services.json`. In nodemailer
   10.4.0 that file does not exist. The file is `dist/well-known/services.json`. The package's `exports` map still answers
   to the old name: `nodemailer/lib/well-known/services.json` loads `./dist/well-known/services.json`. I stopped here
   and reported it. The owner said to continue.
2. **`@types/nodemailer` is not used.** nodemailer 10 ships its own type definitions. I checked with
   `tsc --traceResolution`: `'nodemailer' was successfully resolved to …/nodemailer/dist/cjs/nodemailer.d.ts`
   (`nodemailer@10.4.0`), not to `@types/nodemailer`. I left the package installed because it was approved (D2). It can be
   removed in a later phase if wanted.
3. **The secret-check `git grep` cannot see new files.** It searches only tracked files, and every file this phase
   creates is untracked until the owner commits. Section 7 shows the `--untracked` run.
4. **"showError with the error's message".** The Firebase Functions client adds the HTTP status to the end of the message
   (`${description} [${httpStatus}]`, `node_modules/@firebase/functions/dist/esm/index.esm.js:289`). The raw message
   would read "Only an admin can send a test email. [403]". SettingsPage strips the trailing ` [NNN]`, the same rule as
   `jobNumberErrorMessage` in `src/services/jobNumberService.ts`. A message that is only the code (network failure,
   "internal [0]") becomes "Test email could not be sent. Please try again.".
5. **Repo state line.** Besides docs, the untracked files also include two tests and one JSON backup file (section 1).
6. **CLAUDE.md dev-server path** is out of date (section 1). Not part of this prompt's facts, noted only.

## 10. A file that disappeared during this session (not caused by this phase's code)

`docs/PHASE_73_CUSTOMER_MATCH_REPORT.xlsx` was listed as untracked in the first `git status` of this session. It was gone
in the next `git status`, taken after the BEFORE test run and the two installs in functions/. I did not touch it, and
nothing in the code mentions that file name (only Phase 73 docs do). I found no copy anywhere under `C:\Users\seela\Desktop`
and none in the Recycle Bin. Git never tracked it, so git cannot bring it back. If the owner moved or deleted it, ignore
this. If not, note that Phase 73's scripts were kept in that session's scratchpad, outside the repo
(`docs/completed/PHASE_73_RESULT.md:10`), so they may no longer exist. Rebuilding the report could mean re-doing that
phase's read step.
