# Phase 75 — Sign in with a code sent by email (main way); password login hidden

## Model and effort
**Claude Opus 5 · Effort: Maximum**
This is the login path for the whole lab. The two failure modes are both silent: a flaw in the code check lets
someone sign in as another user, and a break in `LoginPage` / `AuthContext` locks everyone out (a lab that cannot
issue certificates). The design is settled (INTERROGATE below), but every rule in Task 2 is a security rule, so
Maximum, not High.
**Stop the session (do not work around) if:** the session is not running in `C:\Users\seela\Desktop\LIMS-New`
itself (an app-made worktree under `.claude\worktrees\` has no Phase 74 files — see Pre-work); the branch is not `feature/trace-ui`; the pre-work shows more than one
worktree; an EXISTING test expects the password field on the default `/login` page (Task 1.1); any step would need
the Gmail App Password value; `createCustomToken` is not available in the installed `firebase-admin`.

## Context for a fresh session
Governing documents: `docs/PHASE_75_STATUS.md` (owner decisions D7–D9, facts, known risk),
`docs/reference/PROJECT_INSTRUCTION.md`. Previous phase: `docs/completed/PHASE_74_RESULT.md` — built the shared
`sendEmail()` (`functions/src/sendEmail.ts`) and `sendTestEmail`; owner deployed and live-tested it 2026-11-09.

INTERROGATE agreed with the owner on 2026-11-09:
- GOAL — On the login page a user types their email, receives a 6-digit code from `scs.lims1@gmail.com`, types the
  code and is signed in to their own account. Email+password sign-in still works but is hidden: it shows only at
  `/login?mode=password` or after tapping the "LIMS" heading 5 times.
- ACCEPTANCE — see "Done when".
- SCOPE — the files listed in the prompt below, nothing else.
- BLAST RADIUS — `src/components/LoginPage.tsx` (every user passes it); `src/contexts/AuthContext.tsx` (used by every
  page); `src/services/firebase.ts` (imported almost everywhere); `functions/src/index.ts` (a build break blocks
  deploys of certificate and job number allocation).
- NOT DOING — 2-step verification (code after password); any change to `firestore.rules` or `storage.rules`;
  "forgot password"; Assign notice; PDFs; audit-trail writes; cleanup of old code documents; changing how users
  are created (they still get a password, `src/services/userService.ts:257`); changing auth persistence;
  commit; deploy.

Owner decisions:
- D7 First email after the test email: the login code.
- D8 Passwordless code sign-in, issued as a Firebase custom token for the SAME uid, so every rule keyed on
  `request.auth.uid` behaves the same as with a password sign-in.
- D9 Code sign-in is the MAIN way. Password sign-in is hidden; it opens ONLY by (a) the URL `/login?mode=password`,
  or (b) 5 taps on the "LIMS" heading. The owner did NOT want the password form to appear automatically when the
  email fails. Do not add that.
- Code rules (agreed): 6 digits; valid 10 minutes; 5 wrong tries then the code is dead; a new code at most every
  60 s and at most 5 codes per email per rolling hour; single use; stored hashed; unknown or inactive emails get the
  SAME answer as known ones and no email is sent.
- D2/D6 still hold: no new dependency; the OWNER runs every deploy.

Verified facts (planner read these on 2026-11-09):
- `src/components/LoginPage.tsx` (135 lines): `useAuth()` gives `login, currentUser` (`:12`); redirect to `/jobs` if
  already signed in (`:15-19`); `handleSubmit` (`:21-41`) calls `login(email, password)`, shows the success overlay,
  `navigate('/jobs')` after 1 s, on error sets "The username or password is not correct."; overlay `:45-72`; the
  heading `<h1 …>LIMS</h1>` is at `:76` (there is no logo image — the heading is the "logo"); error box `:80-84`;
  the form `:86-126`.
- `src/contexts/AuthContext.tsx`: `AuthContextType` `:17-23`; `useAuth()` throws outside a provider `:27-33`;
  `onAuthStateChanged` loads `users/{uid}` via `userService.ensureUserDocument` and sets `lastLogin` `:44-73`;
  `login()` `:77-84` uses `signInWithEmailAndPassword`; `isAdmin` `:96`. It imports from `../services/firebase`
  `:5-14`.
- `src/services/firebase.ts`: auth imports `:3-10` (no `signInWithCustomToken`); `auth = getAuth(firebaseApp)` `:53`;
  `functions = getFunctions(firebaseApp, 'asia-southeast1')` `:64`; re-export block `:67-98` (`httpsCallable` `:97`).
  No `setPersistence` anywhere in `src/` (grep, exit 1). Do not add one.
- `signInWithCustomToken` is used nowhere in `src/` or `functions/src/`.
- `functions/src/sendEmail.ts:20` `gmailAppPassword`, `:23` `EMAIL_SENDER`, `:36` `sendEmail()`. Any caller must list
  `gmailAppPassword` in `secrets`. `functions/src/sendTestEmail.ts:34-93` is the pattern to copy (onCall options,
  Admin SDK init `:48-49`, logger without secrets `:79-88`).
- `functions/src/index.ts:14-19` — exports; `:19` is `sendTestEmail`.
- `firestore.rules` ends with `match /{document=**} { allow read, write: if false; }` (~`:1144`). No rule mentions
  `loginCodes`. The Admin SDK ignores rules, so the new collection needs no rule change and clients cannot read it.
- `firestore.rules:804` (`report_templates` update/delete) compares `resource.data.author == request.auth.token.email`.
- `User.isActive?: boolean` in `src/types/index.ts` (~`:65`). Optional — treat only an explicit `false` as inactive.
- `vite.config.ts:17` — vitest includes only `src/**/*.{test,spec}.{ts,tsx}`; `functions/` has no test setup.

UNVERIFIED — Claude Code must confirm before relying on it:
- U1 Which existing tests render `LoginPage` or the real `AuthProvider`, and whether any expects the password field on
  the default page (Task 1.1).
- U2 Whether the root `npm run build` script type-checks (e.g. `tsc && vite build`) — read `package.json`.
- U3 Whether a src test can import a pure TS file from `functions/src/` (no firebase imports) under vitest (Task 1.3).
- U4 `createCustomToken` in Cloud Functions may need the IAM role "Service Account Token Creator" on the functions'
  runtime service account. Find what you can from the installed `firebase-admin` (error codes / docs in the package)
  and write the owner step; do not guess the account name — say how the owner finds it.
- U5 Whether an ID token from `signInWithCustomToken` for an existing user carries the `email` claim (needed by
  `firestore.rules:804`). This cannot be proved locally; it is owner live-check item 5.

The problem: staff sign in with passwords today. The owner wants the email code to be the normal way in, with the
password form kept only as a hidden fallback.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_75_PROMPT_EMAIL_CODE_LOGIN.md — this file (the "Context" section is your map; do not re-survey)
  - docs/PHASE_75_STATUS.md — decisions D7–D9
  - functions/src/sendEmail.ts, functions/src/sendTestEmail.ts, functions/src/index.ts
  - src/components/LoginPage.tsx — rewritten in Task 4 (it is small; keep the overlay and redirect behaviour)
  - src/contexts/AuthContext.tsx lines 1-110 — targeted edit
  - src/services/firebase.ts lines 1-12 and 60-100 only — targeted edit
  - src/services/emailService.ts — the client callable pattern from Phase 74

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui

This session MUST run in C:\Users\seela\Desktop\LIMS-New itself, not in an app-made worktree.
(First run, 2026-11-09, stopped correctly: the app had made a worktree from origin/master 0a77e73, which has
no functions/ folder and none of the Phase 74 files — they are untracked, so no commit and no worktree has them.)
Expected `git worktree list`: ONE line, C:/Users/seela/Desktop/LIMS-New on feature/trace-ui.
Known and NOT a stop: a local branch `claude/phase-75-email-code-login-5aad3b` at 0a77e73 (= origin/master) may
still be listed by `git branch`. Do not delete it, do not check it out; just report it.

Dev-server proof (the process list alone cannot prove which folder vite serves):
    (Invoke-WebRequest http://localhost:5173/src/services/emailService.ts -UseBasicParsing).Content |
      Select-String "sendTestEmail"
It must find `sendTestEmail` (that file exists only in the main checkout). Quote the matching line.

Then run `npm test` once and record the BEFORE counts (files / passed / failed / skipped).

## Task 1 — Gate (nothing else starts until all four are answered in the RESULT)
1. U1: `git grep -n -E "LoginPage|AuthProvider|contexts/AuthContext" -- "src/**/*.test.*"` (and with --untracked).
   For every hit, say whether it renders LoginPage or the real AuthProvider and whether it expects a password field
   on the default page. If any existing test would need changing → STOP and report.
2. U2: quote the root package.json "build" script.
3. U3: create the empty-logic probe ONLY as part of Task 2's test file — i.e. confirm in Task 2 that
   src/services/__tests__/phase75LoginCodeRules.test.ts can import '../../../functions/src/loginCodeRules'.
   If vitest cannot import it, STOP and report (do not copy the logic into src/).
4. Confirm `createCustomToken` exists on `getAuth()` from `firebase-admin/auth` in functions/node_modules
   (quote the .d.ts line) and record what the package says about the permission it needs (U4).

## Task 2 — Code rules (pure) + the two Cloud Functions
1. NEW functions/src/loginCodeRules.ts — pure functions, imports ONLY node 'crypto'. No firebase imports.
   Constants: CODE_TTL_MS = 10 min, MAX_WRONG_TRIES = 5, RESEND_WAIT_MS = 60 s, MAX_CODES_PER_HOUR = 5.
   - normalizeEmail(raw): trim + lowercase; returns null if not a plausible email (one '@', non-empty both sides).
   - emailKey(email): sha256 hex of the normalized email (the Firestore doc id).
   - newCode(): crypto.randomInt(0, 1_000_000) padded to 6 digits.
   - hashCode(code, saltHex): sha256 hex of salt + code. newSalt(): 16 random bytes hex.
   - codeMatches(code, saltHex, hashHex): constant-time compare (crypto.timingSafeEqual on equal-length buffers);
     false for anything that is not exactly 6 digits.
   - canSendNow(sendTimesMs[], nowMs): returns { ok: true } or { ok: false, waitSeconds } using RESEND_WAIT_MS and
     MAX_CODES_PER_HOUR over the last 60 minutes; also returns the pruned list to store.
2. NEW functions/src/loginCode.ts — two callables, both
   onCall({ region: 'asia-southeast1', invoker: 'public', ... }). No request.auth needed (the caller is signed out).
   Firestore doc: loginCodes/{emailKey} with fields uid (string|null), codeHash, salt, expiresAt (ms number),
   triesLeft, sendTimes (ms numbers). Every read-modify-write of this doc runs in a Firestore transaction.

   requestLoginCode — secrets: [gmailAppPassword]. Input { email }.
     a. normalizeEmail; null → HttpsError('invalid-argument', 'Please enter a valid email address.').
     b. In a transaction: canSendNow on the stored sendTimes. Not ok → HttpsError('resource-exhausted',
        `Please wait ${waitSeconds} seconds before asking for a new code.`). This check runs for EVERY email,
        known or not, so the answer does not reveal whether an account exists.
     c. Resolve the account OUTSIDE the transaction first: getAuth().getUserByEmail(email); treat as "no account"
        if not found, Auth `disabled`, users/{uid} missing, or users/{uid}.isActive === false.
     d. Write: sendTimes (pruned + now). If an account: new salt + codeHash, expiresAt = now + CODE_TTL_MS,
        triesLeft = MAX_WRONG_TRIES, uid. If no account: uid = null, no code fields (clear any old ones).
        A new code always replaces the previous one.
     e. Only if an account: sendEmail({ to: email, subject: 'LIMS sign-in code', text }) — text in English with one
        Thai line: the code, "valid for 10 minutes", "if you did not ask for this, ignore this email", server time
        Asia/Bangkok. The code must NOT be in the subject. On send failure: logger.error('Login code email failed',
        { code, responseCode, command }) — no email body, no code, no password — clear the stored code, then
        HttpsError('internal', `The code email could not be sent (${code ?? 'unknown'}).`).
     f. Return { ok: true } — identical for known and unknown emails.
     Never log the code, the hash, or the salt. Log the email only as its emailKey.

   verifyLoginCode — Input { email, code }.
     a. One error for every failure case: HttpsError('permission-denied',
        'The code is wrong or has expired. Ask for a new code.') — missing doc, uid null, no code, expired,
        triesLeft <= 0, wrong code, inactive account.
     b. In a transaction: wrong code → triesLeft - 1 (at 0, clear the code fields); right code → clear the code
        fields (single use). Commit the transaction BEFORE throwing, so a wrong try is always counted.
     c. After a right code: re-check the account (Auth not disabled, users/{uid}.isActive !== false).
     d. token = await getAuth().createCustomToken(uid) — no extra claims. On failure: logger.error with the error
        code only, HttpsError('internal', `Sign-in could not be completed (${code ?? 'unknown'}).`).
     e. Return { token }.
3. functions/src/index.ts: add ONE line after :19 — `export { requestLoginCode, verifyLoginCode } from './loginCode';`
4. NEW src/services/__tests__/phase75LoginCodeRules.test.ts — tests for loginCodeRules.ts: newCode is 6 digits;
   codeMatches true for the right code, false for a wrong one, for '12345', '1234567', 'abcdef', ''; normalizeEmail
   cases; emailKey same for ' A@B.com ' and 'a@b.com'; canSendNow: second send at +59 s refused, at +60 s allowed,
   6th send inside one hour refused, allowed again once the oldest is > 60 min old.
5. `npm --prefix functions run build` must pass. Record the output.

## Task 3 — Client service + AuthContext + firebase.ts (targeted edits)
1. src/services/firebase.ts: add `signInWithCustomToken` to the 'firebase/auth' import (:3-10) and to the re-export
   block. Nothing else.
2. src/contexts/AuthContext.tsx: add `loginWithToken: (token: string) => Promise<void>` to AuthContextType and the
   value object; implementation mirrors login() (:77-84) with signInWithCustomToken(auth, token). Nothing else.
3. NEW src/services/loginCodeService.ts: requestLoginCode(email) and verifyLoginCode(email, code) via
   httpsCallable(functions, 'requestLoginCode' / 'verifyLoginCode'), created inside each call (pattern:
   src/services/emailService.ts). Errors propagate unchanged.
4. NEW src/services/__tests__/phase75LoginCodeService.test.ts: callable names + payloads; result.data returned;
   rejection not swallowed.

## Task 4 — LoginPage
src/components/LoginPage.tsx:
- Mode 'code' is the default. Mode 'password' when the URL has ?mode=password (read with react-router's
  useSearchParams or useLocation) OR after 5 clicks on the "LIMS" heading (:76), each click within 1.5 s of the
  previous one (otherwise the count restarts). No visible link, button or hint for password mode. Once shown, the
  password form stays for this visit.
- Password mode: the existing form and handleSubmit behaviour, unchanged (same fields, ids, messages, overlay,
  1 s redirect).
- Code mode, step 1: email field + "Send code" button → requestLoginCode → step 2.
  Step 2: text "If this email has an account, a 6-digit code has been sent. It is valid for 10 minutes."; a code
  input (inputMode="numeric", autoComplete="one-time-code", maxLength 6, digits only); "Sign in" button →
  verifyLoginCode → loginWithToken(token) → the same success overlay and 1 s redirect to /jobs as the password path;
  "Send a new code" (disabled with a 60 s countdown after each send); "Use a different email" (back to step 1).
- Errors (both modes) go in the existing red box (:80-84). For callable errors show the function's message with the
  trailing " [NNN]" removed (same rule as handleSendTestEmail in src/pages/SettingsPage.tsx); a message that is only
  the code becomes "Something went wrong. Please try again.". Do NOT reveal the password form on any error (D9).
- Keep the already-signed-in redirect (:15-19). Keep "Need help? Contact your system administrator." (:128-130).
- NEW src/components/__tests__/phase75LoginPage.test.tsx (mock useAuth and loginCodeService; MemoryRouter):
  (a) default /login: email field and "Send code" shown, NO password field;
  (b) /login?mode=password: password field shown and submit calls login(email, password);
  (c) 5 quick clicks on "LIMS" show the password field; 4 clicks do not;
  (d) send → step 2 → sign in calls verifyLoginCode then loginWithToken(token);
  (e) a rejected verify shows the error message and still no password field.

## Task 5 — Checks + Report
1. `npm test` — AFTER counts. Every BEFORE test passes; no existing test modified.
2. `npm --prefix functions run build` and root `npm run build` pass.
3. Secret check: `git grep --untracked -n -i "app password\|apppassword" -- . ':!docs'` and confirm no password
   value, no code value and no hash is logged (quote every logger.* line in loginCode.ts).
4. `git status` + `git diff --stat` — every file you changed or created.
5. Write docs/PHASE_75_RESULT.md containing:
   - Pre-work output; BEFORE/AFTER test counts (files / passed / failed / skipped)
   - Task 1 answers U1–U4 with the output you saw
   - Build outputs; every file changed/created with a one-line reason
   - A table: each code rule (TTL, tries, resend wait, per-hour cap, single use, same answer for unknown email,
     inactive refused) → the file:line that enforces it → the test that proves it (or "owner live check")
   - The secret/logging check
   - OWNER STEPS, numbered, plain language, PowerShell at the project root:
       a. `firebase deploy --only functions:requestLoginCode,functions:verifyLoginCode`
       b. If sign-in fails with a permission / signBlob error: the exact IAM fix and how to find the service account
          (from U4 — say what is verified and what is not).
       c. `npm run dev`, open /login, check each "Done when" item.
       d. What each likely error message means.
   - Anything in this prompt that turned out to be wrong.

## Constraints
  - Touch ONLY: functions/src/loginCodeRules.ts (new), functions/src/loginCode.ts (new), functions/src/index.ts (one
    line), src/services/firebase.ts, src/contexts/AuthContext.tsx, src/services/loginCodeService.ts (new),
    src/components/LoginPage.tsx, src/services/__tests__/phase75LoginCodeRules.test.ts (new),
    src/services/__tests__/phase75LoginCodeService.test.ts (new), src/components/__tests__/phase75LoginPage.test.tsx
    (new), docs/PHASE_75_RESULT.md (new). Anything else, stop and ask.
  - Do NOT touch the already-modified files from earlier phases (see git status) or their changes.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies (root or functions/).
  - Do NOT change firestore.rules, storage.rules, firebase.json, or any existing Cloud Function.
  - Do NOT add setPersistence or change how users are created.
  - Do NOT add any visible link, button or hint to password mode, and do NOT show it automatically on errors (D9).
  - Do NOT run `firebase deploy`, `functions:secrets:access` or `functions:secrets:set`. Do NOT send any email or
    write to Firestore from this session. Do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner can check each item himself:
1. `docs/PHASE_75_RESULT.md` exists; pre-work reported; AFTER = BEFORE + the new tests, 0 failed; both builds
   passed; only the files named in Constraints changed; the code-rule table has a file:line for every rule.
2. After deploying the two functions: opening `/login` shows only the email field and "Send code" — no password field.
   Entering his email gives an email "LIMS sign-in code" from `SCS LIMS <scs.lims1@gmail.com>`; typing the code signs
   him in to /jobs with his own name and permissions.
3. A wrong code 5 times kills that code; a code older than 10 minutes is refused; asking again within 60 s is refused
   with a wait message; an email that has no account shows the same "If this email has an account…" text and no
   email arrives.
4. `/login?mode=password` shows the password form and sign-in works as before; 5 quick taps on "LIMS" also show it.
5. Signed in by code, he can edit and save a PDF report template he created himself (proves the token carries his
   email for `firestore.rules:804`). If this fails, report it — it is a correction, not a workaround.
