# Phase 75 — Result: sign in with a code sent by email; password login hidden

Date: 2026-11-09 · Branch: `feature/trace-ui` · Nothing committed, nothing deployed, no email sent and nothing written to
Firestore from this session.

**State: built and tested locally. The live sign-in is not proven yet: it needs the owner's deploy (section 10).**

## 1. Pre-work

```
folder                → C:\Users\seela\Desktop\LIMS-New (the main folder, not an app worktree)
git branch            → * feature/trace-ui   (others: + claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                         feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list     → C:/Users/seela/Desktop/LIMS-New                                                    4cf4cb4 [feature/trace-ui]
                        C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status            → ahead of origin/feature/trace-ui by 8 commits; the 11 modified files and the untracked files
                        from earlier phases, as listed in the prompt's git-status check
node.exe processes    → PID 37084  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
                        PID 40788  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
                        (the other four node processes are the PDF viewer helper, run from the npx cache)
Dev-server proof      → GET http://localhost:5173/src/services/emailService.ts found:
                        export async function sendTestEmail() {
```

`src/services/emailService.ts` exists in the main folder only (`Test-Path`: main True; `LIMS-New-Backup` False;
`Backup-API-Gdrive-Key` False; the leftover worktree False). So the dev server serves the main folder and nothing runs
from `LIMS-New-Backup`.

**A stop condition fired, and the owner overruled it.** The prompt expected one worktree and listed two. I stopped before
building and reported it. The owner answered "Yes, continue" on 2026-11-09, so I continued with the worktree left alone.

What I read about the leftover worktree (read only; neither it nor its branch was touched):
`git status` clean; `git status --ignored -uall` empty; `git diff --stat` empty; HEAD = branch tip = `origin/master` =
0a77e73; no commits of its own; no node process runs from it. Its session is not in the app's session list, even with
archived sessions included, so I cannot say whether it was ever archived.

## 2. Test counts

| | Files | Passed | Failed | Skipped |
|---|---|---|---|---|
| BEFORE (`npm test`) | 279 | 4922 | 0 | 0 |
| AFTER (`npm test`) | 282 | 4994 | 0 | 0 |

AFTER = BEFORE + 3 new files, 72 new tests: `phase75LoginCodeRules` 47, `phase75LoginCodeService` 4, `phase75LoginPage` 21.

No existing test was modified. The only existing test file `git status` shows as modified is
`src/services/__tests__/referenceStandardVariables.test.ts`, from the earlier force-unit fix; it was last written on
2026-11-06, three days before this session.

## 3. Task 1 — gate answers

**U1 — no existing test is affected.** `git grep -n -E "LoginPage|AuthProvider|contexts/AuthContext" -- "src/**/*.test.*"`
gave 56 hits; with `--untracked` the same 56 (measured before the new test files existed). Every hit is a `vi.mock('…/contexts/AuthContext', …)` line, for example:

```
src/components/__tests__/InstrumentPickPopup.test.tsx:52:vi.mock('../../contexts/AuthContext', () => ({
```

None renders `LoginPage` or the real `AuthProvider`, and none expects a password field. The words `LoginPage` and
`AuthProvider` appear in no test file.

**U2 — the root build does not type-check.** `package.json:7`: `"build": "vite build"`. So "the build passed" says nothing
about types. I also ran `npx tsc --noEmit -p tsconfig.json` on the final code: exit 0, no output. That config leaves out the
test files, so they are not type-checked by anything here.

**U3 — yes.** `src/services/__tests__/phase75LoginCodeRules.test.ts` imports `'../../../functions/src/loginCodeRules'`
and runs under vitest.

**U4 — `createCustomToken` exists; the permission is `iam.serviceAccounts.signBlob`.** firebase-admin 14.3.0,
`functions/node_modules/firebase-admin/lib/auth/base-auth.d.ts:105`:

```ts
createCustomToken(uid: string, developerClaims?: object): Promise<string>;
```

From `lib/utils/crypto-signer.js` in that package:
- `:164-169` A local key is used only if `initializeApp()` was given a service-account credential. Every call in
  `functions/src` passes none (`git grep initializeApp(`), so the SDK uses `IAMSigner`.
- `:97` It signs by calling `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/…:signBlob`.
- `:131` It discovers the account from the metadata server: the function's own runtime service account.
- `:151` The error text names the permission: `iam.serviceAccounts.signBlob`.

A refusal from that API becomes the code `auth/insufficient-permission` (`lib/auth/token-generator.js:173-181`,
`lib/auth/error.js:603`). The package does not name a role. Firebase's page "Create Custom Tokens", read 2026-11-09, says to
grant "Service Account Token Creator" and that 2nd-gen Cloud Functions use "the default Compute Engine service account".

**U5 — cannot be proved locally.** See section 10, check 5, and section 11, item 3.

## 4. Builds

```
npm --prefix functions run build   → "> build", "> tsc", exit 0, no errors
npm run build (root, vite build)   → vite v6.4.3, "✓ 1053 modules transformed.", "✓ built in 49.23s", exit 0
npx tsc --noEmit -p tsconfig.json  → exit 0, no output
```

The root build printed warnings only: TREB's `node:worker_threads` externalized for the browser, modules imported both
dynamically and statically, and chunks over 500 kB. `loginCodeService.ts` appears only as one more file in the list of
files that import `firebase.ts`.

The Firebase CLI loads all of `functions/lib/index.js` to find functions, so I loaded the real build. All 8 functions export:
`pingFunctions, allocateCertificateNumber, lookupCustomerByPortalCode, allocateJobNumber, listEquipmentTypeNames,
sendTestEmail, requestLoginCode, verifyLoginCode`. It loads in 1.1 s with 657 modules (655 before Phase 75).
`requestLoginCode` reports region `asia-southeast1` and secret `GMAIL_APP_PASSWORD`; `verifyLoginCode` reports the same
region and no secret.

## 5. Files changed or created

| File | Why |
|---|---|
| `functions/src/loginCodeRules.ts` (new) | Pure rules: code, hash, limits, judging one attempt. Imports only `crypto`. |
| `functions/src/loginCode.ts` (new) | The two Cloud Functions, `requestLoginCode` and `verifyLoginCode`. |
| `functions/src/index.ts` | One added export line. |
| `src/services/firebase.ts` | Adds `signInWithCustomToken` to the import and the re-export. |
| `src/contexts/AuthContext.tsx` | Adds `loginWithToken` (mirrors `login`). |
| `src/services/loginCodeService.ts` (new) | Browser calls to the two functions. |
| `src/components/LoginPage.tsx` | Code sign-in is the default; password form hidden behind the URL or 5 taps. |
| `src/services/__tests__/phase75LoginCodeRules.test.ts` (new) | 47 tests of the rules. |
| `src/services/__tests__/phase75LoginCodeService.test.ts` (new) | 4 tests of the browser calls. |
| `src/components/__tests__/phase75LoginPage.test.tsx` (new) | 21 tests of the login page. |
| `docs/PHASE_75_RESULT.md` (new) | This report. |

`git status` and `git diff --stat` at the end:

```
 M functions/package-lock.json
 M functions/package.json
 M functions/src/index.ts
 M src/components/CustomerModal.tsx
 M src/components/LoginPage.tsx
 M src/components/customers/CustomerCardView.tsx
 M src/contexts/AuthContext.tsx
 M src/pages/CustomerDetailPage.tsx
 M src/pages/SettingsPage.tsx
 M src/services/__tests__/referenceStandardVariables.test.ts
 M src/services/customerService.ts
 M src/services/firebase.ts
 M src/services/forceUnits.ts
 M src/types/index.ts
?? docs/PHASE_75_PROMPT_EMAIL_CODE_LOGIN.md
?? docs/PHASE_75_RESULT.md
?? docs/PHASE_75_STATUS.md
?? docs/completed/PHASE_71_PROMPT_CUSTOMER_NUMBER_COUNTER.md
?? docs/completed/PHASE_71_RESULT.md
?? docs/completed/PHASE_72_PROMPT_CUSTOMER_OFFICE_PHONE_TAX_ID.md
?? docs/completed/PHASE_72_RESULT.md
?? docs/completed/PHASE_73A_PROMPT_CUSTOMER_IMPORT.md
?? docs/completed/PHASE_73A_RESULT.md
?? docs/completed/PHASE_73_EXPRESS_CUSTOMERS.xlsx
?? docs/completed/PHASE_73_PROMPT_CUSTOMER_MATCH_REPORT.md
?? docs/completed/PHASE_73_RESULT.md
?? docs/completed/PHASE_74_PROMPT_TEST_EMAIL.md
?? docs/completed/PHASE_74_RESULT.md
?? docs/validation-reports/platform-validation-local-2026-11-05T07-54-36-884Z-4cf4cb45941e.md
?? docs/validation-reports/platform-validation-local-2026-11-06T03-46-24-402Z-4cf4cb45941e.md
?? functions/src/loginCode.ts
?? functions/src/loginCodeRules.ts
?? functions/src/sendEmail.ts
?? functions/src/sendTestEmail.ts
?? serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json
?? src/components/__tests__/phase71CustomerModalNumbering.test.tsx
?? src/components/__tests__/phase72CustomerOfficePhoneTaxId.test.tsx
?? src/components/__tests__/phase75LoginPage.test.tsx
?? src/services/__tests__/phase74EmailService.test.ts
?? src/services/__tests__/phase75LoginCodeRules.test.ts
?? src/services/__tests__/phase75LoginCodeService.test.ts
?? src/services/emailService.ts
?? src/services/loginCodeService.ts

 functions/package-lock.json                        |  23 +-
 functions/package.json                             |   4 +-
 functions/src/index.ts                             |   2 +
 src/components/CustomerModal.tsx                   | 120 +++++----
 src/components/LoginPage.tsx                       | 285 ++++++++++++++++++---
 src/components/customers/CustomerCardView.tsx      |  12 +-
 src/contexts/AuthContext.tsx                       |  12 +
 src/pages/CustomerDetailPage.tsx                   |   4 +-
 src/pages/SettingsPage.tsx                         |  41 +++
 .../__tests__/referenceStandardVariables.test.ts   |   8 +
 src/services/customerService.ts                    |   4 +
 src/services/firebase.ts                           |   2 +
 src/services/forceUnits.ts                         |   9 +-
 src/types/index.ts                                 |   5 +
 14 files changed, 434 insertions(+), 97 deletions(-)
```

Phase 75 changed or created only the 11 files in the table above. Everything else in that list was there before this
session: each of those files was last written before the BEFORE test run (16:32 on 2026-11-09).

- `functions/src/index.ts` was already modified by Phase 74 (the `sendTestEmail` line). That change is still there, and Phase 75 added only the line after it.
- `functions/package.json` and its lock file show as modified from Phase 74 (last written 14:55 on 2026-11-09). No dependency was added here.
- `firestore.rules`, `storage.rules`, `firebase.json`, and the root `package.json` and lock file do not appear in `git status`.
- The leftover worktree and its branch were not touched and are still listed.

## 6. Code rules: where each is enforced and what proves it

"Scratch check" means the compiled functions run against in-memory fakes (section 8). It is not in the repo.
Paths are under `functions/src/`.

| Rule | Enforced at | Proved by |
|---|---|---|
| 6 digits | `loginCodeRules.ts:43` (made), `:56` (checked) | Rules tests "is always exactly 6 digits, leading zeros kept"; "is false for %j (not exactly 6 digits)" (8 cases) |
| Valid 10 minutes | `loginCodeRules.ts:13` (value), `loginCode.ts:177` (stored), `loginCodeRules.ts:116` (refused) | Rules test "accepts until the last millisecond and refuses from the 10-minute mark"; scratch checks; owner check 3 |
| 5 wrong tries, then dead | `loginCodeRules.ts:15`, `:117`, `:124`; `loginCode.ts:178`, `:238` | Rules test "the 5th wrong try leaves 0 tries, and then even the right code is refused"; scratch checks "5 wrong tries kill the code", "each wrong try is stored even though the call throws"; owner check 3 |
| New code at most every 60 s | `loginCodeRules.ts:17`, `:77`; `loginCode.ts:166`, `:188` | Rules tests "refuses a second send at +59 s", "allows a second send at +60 s"; page test '"Send a new code" is off for 60 s after each send, and sends again after that'; owner check 3 |
| At most 5 codes per email per rolling hour | `loginCodeRules.ts:19`, `:72`, `:79-83`; `loginCode.ts:166`, `:188` | Rules tests "refuses a 6th send inside one hour…", "allows it again once the oldest is more than 60 minutes old…"; scratch check "5 codes per rolling hour" |
| Single use | `loginCode.ts:236` | Rules test "refuses when the code fields are gone"; scratch check "single use: the same code a second time is refused" |
| A new code replaces the old one | `loginCode.ts:170` (`set` replaces the whole doc) | Scratch check "at +60 s a new code replaces the old one" |
| Stored hashed | `loginCode.ts:175`, `loginCodeRules.ts:51` | Rules tests under "hashCode / newSalt"; scratch check "known email…doc stores a hash" |
| Same answer for an unknown email, no email sent | `loginCode.ts:181`, `:192`, `:213` | Scratch checks "known and unknown emails get the identical answer", "unknown email: ok, no email…"; owner check 3 |
| Send limits apply to unknown emails too | `loginCode.ts:163-185` (same path for both) | Scratch checks "asking again within 60 s…", "5 codes per rolling hour, for known and unknown" |
| Inactive refused when asking | `loginCode.ts:73`, `:75`, `:88` | Scratch checks "isActive false", "Auth disabled", "users doc missing" (same answer, no email, no code) |
| Inactive refused when signing in | `loginCode.ts:95`, `:249` | Scratch checks "after a right code, isActive became false / Auth became disabled / users doc was deleted / Auth user was deleted / email was changed" |
| One error for every failed check | `loginCode.ts:51`, `:225`, `:245`, `:250` | Scratch check "every 'no code' case gives the identical error"; page test (e) |
| Wrong try committed before the error | `loginCode.ts:232-241`, then `:245` | Scratch check "each wrong try is stored even though the call throws" |
| Code not in the subject | `loginCode.ts:196` | Scratch check "known email: one email, code in the body only…"; owner check 2 |
| Token for the same uid, no extra claims | `loginCode.ts:255` | Scratch check "right code: token for the same uid, no extra claims…"; owner check 2 |
| Browsers cannot read `loginCodes` | `firestore.rules:1144-1146`; no other rule starts with a wildcard (grep) | Read of the rules; no rule change made |

## 7. Secret and logging check

`git grep --untracked -n -i "app password\|apppassword" -- . ':!docs'`, on the final code. Only variable names and comments,
no password value:

```
functions/src/loginCode.ts:26:import { gmailAppPassword, sendEmail } from './sendEmail';
functions/src/loginCode.ts:137:    secrets: [gmailAppPassword],
functions/src/sendEmail.ts:9: * Secret: the Gmail App Password is the Firebase secret `GMAIL_APP_PASSWORD`.
functions/src/sendEmail.ts:10: * Any Cloud Function that calls sendEmail MUST list `gmailAppPassword` in its
functions/src/sendEmail.ts:11: * `secrets` option, or `gmailAppPassword.value()` is empty at run time and
functions/src/sendEmail.ts:20:export const gmailAppPassword = defineSecret('GMAIL_APP_PASSWORD');
functions/src/sendEmail.ts:39:    auth: { user: EMAIL_SENDER, pass: gmailAppPassword.value() },
functions/src/sendTestEmail.ts:23:import { gmailAppPassword, sendEmail } from './sendEmail';
functions/src/sendTestEmail.ts:38:    secrets: [gmailAppPassword],
```

Every `logger.*` call in `functions/src/loginCode.ts` (there are none in `loginCodeRules.ts`; `:202` spans `:202-207` in the file):

```
:97   logger.error('Login account re-check failed', { code: errorCodeOf(e) });
:129  logger.error('Unsent login code could not be cleared', { emailKey: key, code: errorCodeOf(e) });
:155  logger.error('Login account lookup failed', { emailKey: key, code });
:202  logger.error('Login code email failed', { emailKey: key, code: err.code, responseCode: err.responseCode, command: err.command });
:259  logger.error('Login token could not be created', { code });
```

`code` in these lines is always the error's code (for example `EAUTH`), never the sign-in code. The email appears only as
its emailKey. The scratch checks searched every log entry for the code, hash, salt and raw email and found none.

## 8. Checks beyond the requested tests

**Compiled functions against fakes: 34 of 34 passed, on the final functions build.** The prompt asks for tests of the pure rules only, but the two callables
are where a sign-in flaw would hide. A throwaway script ran `functions/lib/loginCode.js` with the real `onCall`
and `HttpsError`, and in-memory stand-ins for Firestore, Auth, the logger and `sendEmail`. It used no network, no real
Firestore and no email. It is in the session's scratch folder, not in the repo, so it cannot be re-run later.

**Real browser, dev server on port 5173.** I did not sign in, and for every step past the first screen the two function
calls were stubbed in the page, so nothing left the machine. Confirmed: `/login` shows only the email field and "Send code";
`/login?mode=password` shows the password form; 4 real clicks on "LIMS" do nothing and the 5th opens the password form; "Send code" moves to
step 2 with "Send a new code (60s)" counting down; a refused code shows the red message without the " [403]" and no
password field; a stubbed crash (HTTP 500, `INTERNAL`) reaches the page as `FirebaseError: INTERNAL [500]` and shows
"Something went wrong. Please try again."; at 375 px wide the page fits with no sideways scroll. The only console errors are
the page's own `console.error` of those two stubbed refusals.

Not checked: a real touch device.

## 9. Added beyond the prompt, for the planner to accept or reject

1. `checkCodeAttempt` in `loginCodeRules.ts`: the expiry / tries / right-or-wrong decision as a pure function, so those rules have real unit tests.
2. The sign-in re-check is stricter than the prompt's two conditions. It also requires `users/{uid}` to exist, because a
   missing doc would otherwise be re-created as `staff` by `ensureUserDocument`. It also requires the account to still own the
   email the code went to.
3. An Auth outage during `requestLoginCode` gives the "could not be sent" error and writes nothing. Treating it as "no
   account" would have told a real user a code was sent when none was.
   `auth/invalid-email` counts as no account.
4. After a failed send, the stored code is cleared only if its salt is unchanged, so a slow failure cannot wipe a newer code.
5. "Sign in" stays off until 6 digits are typed, so a short code cannot use up a try. It has a greyed look, because the shared `.btn-primary` has no disabled style.
6. Errors that did not come from a Cloud Function (for example a network failure during the token sign-in) show
   "Something went wrong. Please try again." instead of raw Firebase text. So does a crash inside a function, which the
   Firebase client reports as "INTERNAL [500]" (`@firebase/functions` `_errorForResponse`; firebase-functions turns any
   uncaught error into that).
7. The heading has `select-none touch-manipulation`, so 5 quick taps do not select the text or trigger double-tap zoom.

## 10. OWNER STEPS (PowerShell, at the project root)

**a. Deploy the two functions.** The quotes are needed (section 11, item 2).

```powershell
firebase deploy --only "functions:requestLoginCode,functions:verifyLoginCode"
```

This does not change the live website, which keeps the old login page until step e.

**b. Only if signing in shows "Sign-in could not be completed (auth/insufficient-permission)."** The function needs Google's
permission to sign the login token. Run this one line. It finds the account that runs the function, prints it, and lets that
account sign as itself, nothing wider:

```powershell
$a = gcloud functions describe verifyLoginCode --region=asia-southeast1 --project=scs-lims --format="value(serviceConfig.serviceAccountEmail)"; Write-Output "Service account: $a"; gcloud iam service-accounts add-iam-policy-binding $a --member="serviceAccount:$a" --role="roles/iam.serviceAccountTokenCreator" --project=scs-lims
```

If `gcloud` is not signed in, run `gcloud auth login` first. Or use the console, as Firebase's page describes: Google Cloud
console, project `scs-lims`, IAM and Admin, the pencil icon on the row for the default Compute Engine service account, Add
Another Role, "Service Account Token Creator", Save.

Wait a few minutes, ask for a new code (the old one is used up) and try again. If the same error remains, enable the API, then try again:

```powershell
gcloud services enable iamcredentials.googleapis.com --project=scs-lims
```

- Verified from the package: the permission name, the API address, that the account is the function's own, and the error code.
- Verified from Firebase's page: the role name, the console steps, which default account 2nd-gen functions use.
- Verified from `gcloud … --help` on this PC: the command syntax.
- Not verified: whether this project needs the step at all, the output field name `serviceConfig.serviceAccountEmail` (from my knowledge of the API), and the commands themselves. I did not run them; they read and change the live project. If the line prints an empty service account, use the console steps instead.

**c. Check each item.** The dev server is already running from the main folder (otherwise run `npm run dev`). Open
`http://localhost:5173/login`. You can ask for 5 codes per hour per email, and this order uses 4:

1. The page shows only the email field and "Send code", with no password field.
2. Enter your email (code 1). An email "LIMS sign-in code" arrives from `SCS LIMS <scs.lims1@gmail.com>`. Type the code. You land on /jobs with your own name and permissions. **Before signing out, do check 5.**
3. Sign out and check the limits, in this order:
   - Enter your email and press "Send code" (code 2). Press "Use a different email" straight away, then "Send code" again (your email is still filled in): "Please wait N seconds…".
   - After 60 s, press "Send code" again (code 3). Type a wrong code 5 times, then the right code: refused.
   - Press "Use a different email". Once 60 s have passed since code 3, send again (code 4), wait 10 minutes, type it: refused.
   - Enter an email with no account: the same "If this email has an account…" text, and no email arrives.
4. `/login?mode=password` shows the password form and signing in works as before. On `/login`, 5 quick taps on "LIMS" show it too. Please try the taps on a tablet or phone as well.
5. **Still signed in by code from check 2, open Settings and press Send Test Email. It must succeed.** It reads the email from the sign-in token, and fails with "Your account has no email address." if the token has none. Only an admin can press it (the function refuses anyone else). The prompt's own check, editing and saving a PDF report template you created yourself, proves the same thing only if your role is not stored exactly as `admin` (section 11, item 3). If either fails, report it. It is a correction, not a workaround.

**d. What each message means**

| Message on the login page | Meaning | What to do |
|---|---|---|
| Something went wrong. Please try again. | The function could not be reached (not deployed, or no network), or an unexpected failure | Check step a; then the Functions log in the Firebase console |
| Please enter a valid email address. | The text typed is not in the form name@domain | Check the address |
| Please wait N seconds before asking for a new code. | A send limit: 60 s between codes, or 5 per hour | Wait |
| The code is wrong or has expired. Ask for a new code. | Wrong, older than 10 minutes, already used, 5 wrong tries, or the account is inactive | Ask for a new code |
| The code email could not be sent (EAUTH). | Gmail refused the App Password | Changing the Gmail password revokes it; make a new App Password and store it again |
| The code email could not be sent (ECONNECTION, ETIMEDOUT or ESOCKET). | The connection to Gmail failed | Try again later |
| The code email could not be sent (EMESSAGE or EENVELOPE). | Gmail refused this message, possibly its daily limit | See the Functions log for the response code |
| The code email could not be sent (auth/…). | Firebase Auth could not be read | Try again; see the Functions log |
| Sign-in could not be completed (auth/insufficient-permission). | The signing permission is missing | Step b |
| "If this email has an account…" but no email arrives | No account with that email, the account is inactive or disabled, or the email is in spam | Check spam, then Users & Roles |

If the deploy stops with "Timeout after 10000", run:
`$env:FUNCTIONS_DISCOVERY_TIMEOUT = "90"; firebase deploy --only "functions:requestLoginCode,functions:verifyLoginCode"`

**e. Going live, only after a to c pass.** Hosting is what changes the login page for staff. Deploy functions first and hosting
last: a hosting deploy before the functions work would leave the live page with a code path that has nothing behind it and
the password form hidden. Tell staff the hidden way in (`/login?mode=password`) before you need it.

## 11. What turned out to be wrong in the prompt

1. "Expected `git worktree list`: ONE line." There were two. D10's "app removes the empty worktree" did not happen. Owner ruling in section 1.
2. Owner step a as written does not reach the Firebase CLI correctly in PowerShell. Tested with the same argument forwarding `firebase.ps1` uses: without quotes the CLI receives `functions:requestLoginCode functions:verifyLoginCode` (a space instead of the comma). Quoted, it receives the comma. I did not run the CLI itself.
3. **Done-when item 5 does not prove the email claim for an admin.** `firestore.rules:804-805` allows the update if the author's email matches OR `users/{uid}.role == 'admin'`, so an account whose role is stored exactly as `admin` passes with no email claim at all. `sendTestEmail.ts:57` reads the same claim with no such bypass, so check 5 above uses it.
4. Task 2.2 lists b before c, but c says "first". Built in the order c, then b and d in one transaction.
5. The "no account" list does not cover `auth/invalid-email` or an Auth outage (section 9, item 3).
6. `AuthContext.tsx` `onAuthStateChanged` is at `:44-72`, not `:44-73`. No effect.

## 12. Known limits, not changed (decisions for the owner or planner)

1. **Timing.** The answer is identical for known and unknown emails, but a known email waits for Gmail, so it takes longer. Someone timing requests could tell which emails have accounts. A Gmail failure also returns an error only for known accounts (the prompt asks for that error).
2. **Guessing.** 5 wrong tries times 5 codes per hour is 25 guesses per hour per account, out of 1,000,000. Each new code also emails the real user.
3. **Flooding.** The functions are public. Anyone who knows staff addresses can trigger up to 5 emails per hour each, and can use up an address's 5 codes so its owner cannot get one. Gmail's limit is 500 recipients per rolling 24 h; if it is reached, code sign-in stops for everyone until it clears, and the password form is hidden (the risk D9 accepted).
4. Each different email asked for creates one small `loginCodes` doc, known or not. Cleanup is listed under NOT DOING.
5. The browser cuts a pasted value to 6 characters before digits are filtered, so pasting a code with a space in front loses its last digit and "Sign in" stays off. The field is `maxLength` 6 as the prompt asks. Pasting the code alone works.
