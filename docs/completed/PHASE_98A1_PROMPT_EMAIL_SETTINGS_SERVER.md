# Phase 98A1 — Sender e-mail and system name from settings (server side)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to Cloud Functions that have callers, plus a Firestore rules change. The hard part is the sign-in path:
`requestLoginCode` sends every sign-in code through `sendEmail`, so a mistake here means nobody receives a code
once these functions are deployed. Nothing is deployed in this phase (owner ruling, below), so the only safety net
is the tests and the functions build. STOP rather than work around it if: an existing test breaks; the functions
build cannot be run; or any fact in "Context" turns out to be wrong.

## Context for a fresh session
Series status: `docs/PHASE_98_STATUS.md` (owner rulings 2026-12-13, items 1-8; 98A INTERROGATE rulings E1-E7).
Previous RESULT: `docs/completed/PHASE_97B_RESULT.md` (final 357 files / 6522 tests / 0 failed, tsc 0, build 0).
98A is split in two: **98A1 (this file) = server side**; 98A2 (later, separate prompt) = Settings screen,
`emailService.ts`, JobModal terms text, placeholders.

Owner rulings that bind this phase (98A INTERROGATE, 2026-12-13):
- E1. Saving a new sender e-mail goes through a Cloud Function that first sends a test e-mail FROM the new address;
  only if that send succeeds does the function save. The browser cannot write the setting itself (rules).
- E2. No SCS fallback in code. If the setting is missing or invalid, nothing is sent and the error says why. The SCS
  values (`scs.lims1@gmail.com`, `SCS LIMS`) are written into the live database ONCE by a seed script, by the
  owner, BEFORE these functions are deployed (deploy is NOT part of this phase).
- E4. The system name is used in e-mails only: the From name, the test e-mail text, the sign-in code e-mail
  (subject and first line). Not the browser tab or app header.
- E6. No deploy in 98A. Functions, rules and hosting are deployed together at the end of the series, in this order:
  seed script → functions → rules → hosting (recorded in the STATUS file).
- Changing the system name alone needs no test send (ruling 8 covers the sender e-mail only).

Verified facts (planner, read on the owner's PC 2026-12-13, branch feature/trace-ui, HEAD 53b74df):
- `functions/src/sendEmail.ts:20` `gmailAppPassword = defineSecret('GMAIL_APP_PASSWORD')`;
  `:23` `export const EMAIL_SENDER = 'scs.lims1@gmail.com'`; `:36-51` `sendEmail(input)` builds the Nodemailer
  transport with `auth: { user: EMAIL_SENDER, ... }` and `:43` `from: "SCS LIMS" <EMAIL_SENDER>`.
- `sendEmail(` is called in exactly two places: `functions/src/loginCode.ts:194-198` and
  `functions/src/sendTestEmail.ts:78` (git grep).
- `functions/src/sendTestEmail.ts:34-39` options (region asia-southeast1, invoker public, secrets
  [gmailAppPassword]); `:47-54` admin guard (`users/{uid}.role`, case-insensitive 'admin'); `:57-60` recipient =
  caller's login e-mail; `:66-74` e-mail text, `:67` and `:69` contain "SCS LIMS"; `:79-89` error handling (logs
  code/responseCode/command only, throws `internal` with the code).
- `functions/src/loginCode.ts:102-114` `loginCodeEmailText` — `:106` "Your LIMS sign-in code is: ..."; `:196`
  subject 'LIMS sign-in code'; `:199-210` catch: logs, `clearUnsentCode(...)`, throws
  `internal` "The code email could not be sent (<code>)."; `:137` secrets [gmailAppPassword].
- `functions/src/index.ts:19-20` export sendTestEmail, requestLoginCode, verifyLoginCode.
- `firestore.rules:165-169` `match /system/companyInfo` (read: true; write: admin); `:170-174`
  `match /system/{document}` (read: signed in; write: admin). Firestore grants access if ANY matching rule allows
  it, so a new `match /system/emailSettings { allow write: if false; }` alone does NOT block admin writes — the
  wildcard at `:170-174` must also exclude `emailSettings`.
- Pure-module pattern: `functions/src/loginCodeRules.ts` imports only `crypto` (`:10`) and is tested from
  `src/services/__tests__/phase75LoginCodeRules.test.ts:19` via `'../../../functions/src/loginCodeRules'`.
- `vite.config.ts:39` vitest includes `src/**` only — tests for functions code must live under `src/` and import
  pure modules from `functions/src/` by relative path. Root `tsconfig.json:26` includes `src` only and excludes
  tests, so `functions/` is type-checked only by `npm --prefix functions run build` (used in
  `docs/completed/PHASE_75_RESULT.md:93`).
- Admin-script pattern: `scripts/reportCertificateNumberConfigs.ts:38-39` uses the modular
  `firebase-admin/app` + `firebase-admin/firestore` API (the namespaced API breaks on firebase-admin 14, `:31-37`);
  usage header `:22-29` (GOOGLE_APPLICATION_CREDENTIALS, never paste the key). Scripts run with `tsx`
  (`package.json:11-19`).
- No existing test contains `EMAIL_SENDER`, `scs.lims1`, `SCS LIMS` or `LIMS sign-in code` (git grep over test files).

The problem: the sender address and the name "SCS LIMS" are fixed in code, so a second lab's copy of LIMS would
send its sign-in codes as SCS, and SCS could never change its sender without a code change.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_98A1_PROMPT_EMAIL_SETTINGS_SERVER.md — this file (Context + rulings E1-E6 bind you)
  - functions/src/sendEmail.ts — whole file (51 lines); you change it
  - functions/src/sendTestEmail.ts — whole file (93 lines); you change it
  - functions/src/loginCode.ts:95-215 — the e-mail text and the send/catch path you change
  - functions/src/index.ts — to add one export
  - functions/src/loginCodeRules.ts:1-40 — the pure-module style to copy
  - src/services/__tests__/phase75LoginCodeRules.test.ts:1-30 — how src tests import functions/src
  - firestore.rules:160-176 — the system/* rules you change
  - scripts/reportCertificateNumberConfigs.ts:1-80 — admin-script style to copy
Do not read or survey anything else. This prompt supplies the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at 53b74df. The worktree .claude/worktrees/phase-75-email-code-login-5aad3b
exists: leave it alone (RULE 6). Note: CLAUDE.md names the dev-server folder as
C:\Users\seela\OneDrive\Desktop\LIMS-New, but the project folder is C:\Users\seela\Desktop\LIMS-New — report the
folder the node processes actually run from; do not "fix" CLAUDE.md.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_97B_RESULT.md — final 357 files / 6522 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_97B_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

(The planner ran the equivalent on 2026-12-13 and got an empty list.) If HEAD is 53b74df AND the list is empty:
do NOT run the suite now; the baseline is 357 / 6522 / 0, tsc 0 — say so in the RESULT and show the empty list.
Otherwise: report the list, run npx vitest run and npx tsc --noEmit once and record those counts.
In both cases run `npm --prefix functions run build` once now and record its exit code (functions baseline).

## Task 1 — GATE: pure rules module + its tests (nothing else starts until this passes)
Create functions/src/emailSettingsRules.ts. It imports NOTHING from firebase-admin, firebase-functions or
nodemailer (same rule as loginCodeRules.ts). It exports:
  - EMAIL_SETTINGS_DOC = 'system/emailSettings'
  - type EmailSettings = { senderEmail: string; systemName: string }
  - normalizeSenderEmail(value: unknown): string | null — trim + lowercase; null unless it is one address of the
    form local@domain.tld (no spaces, no commas, no angle brackets, no CR/LF, at most 254 chars).
  - normalizeSystemName(value: unknown): string | null — trim; null if empty, longer than 60 chars, or containing
    a control character (incl. CR/LF) or any of  "  <  >  \
  - parseEmailSettings(data: unknown):
      { ok: true; settings: EmailSettings } | { ok: false; reason: 'missing' | 'invalid' }
    'missing' when data is undefined/null (no document); 'invalid' when either field fails its normalizer.
  - formatFromHeader(s: EmailSettings): string — `"<systemName>" <<senderEmail>>`
  - planEmailSettingsUpdate(current: EmailSettings | null, input: unknown):
      { action: 'reject'; field: 'senderEmail' | 'systemName' }
    | { action: 'save'; settings: EmailSettings; testFirst: boolean }
    input is the raw callable data { senderEmail, systemName }. Reject on the first invalid field (senderEmail
    checked first). testFirst is true when current is null or the normalized sender differs from
    current.senderEmail; false when only the name differs or nothing differs.
  - EMAIL_SETTINGS_MISSING_MESSAGE = 'The sender e-mail is not set. An admin must set it in Settings.'
Write src/services/__tests__/phase98a1EmailSettingsRules.test.ts covering every export: valid/invalid
addresses (incl. "a@b.co", "A@B.CO " -> "a@b.co", "two@x.com, y@z.com", "Name <a@b.co>", "a@b", "a@b.co\r\nBcc:x"),
names (empty, 60 vs 61 chars, quote, newline), parse missing/invalid/ok, the From header, and every
planEmailSettingsUpdate branch (null current; same sender + new name -> testFirst false; new sender ->
testFirst true; sender differing only by case/spaces -> testFirst false; each reject).
Run only this file. It must pass before Task 2 starts. Record the run in the RESULT.

## Task 2 — sendEmail reads the setting; its two callers use it
functions/src/sendEmail.ts:
  - Remove EMAIL_SENDER (:22-23). Keep gmailAppPassword (:20) unchanged.
  - Add loadEmailSettings(db: Firestore): Promise<EmailSettings> — reads EMAIL_SETTINGS_DOC with the admin SDK,
    runs parseEmailSettings, and on not-ok throws an Error whose `code` property is 'email-settings-missing'
    (missing) or 'email-settings-invalid' (invalid) and whose message is EMAIL_SETTINGS_MISSING_MESSAGE.
  - sendEmail(input, settings: EmailSettings): auth user = settings.senderEmail, from = formatFromHeader(settings).
    Callers pass the settings; sendEmail itself does not read Firestore.
  - Update the header comment (:1-15) so it no longer says the address appears here.
functions/src/sendTestEmail.ts:
  - After the recipient check (:57-60), load the settings. On the two codes above throw
    HttpsError('failed-precondition', EMAIL_SETTINGS_MISSING_MESSAGE) — log the code only.
  - Text lines :67 and :69 use settings.systemName instead of "SCS LIMS". Subject stays 'LIMS test email'
    -> change to `${systemName} test email`.
  - Pass settings to sendEmail. Input (none), auth, admin guard and the return shape stay exactly as they are
    (the live Settings page calls it with {}).
functions/src/loginCode.ts:
  - loginCodeEmailText gains a systemName parameter; :106 becomes `Your ${systemName} sign-in code is: ...`;
    subject :196 becomes `${systemName} sign-in code`.
  - Load the settings INSIDE the existing try at :193, before sendEmail, so a missing/invalid setting follows the
    existing failure path unchanged (:199-210: log the code, clearUnsentCode, throw internal "The code email
    could not be sent (<code>)."). Nothing else in loginCode.ts changes: not the rate limit, not the
    account-exists handling, not verifyLoginCode, not the return values.

## Task 3 — new callable updateEmailSettings
Create functions/src/updateEmailSettings.ts and export it from functions/src/index.ts (one new line after :20).
  - onCall options exactly as sendTestEmail.ts:34-39 (region asia-southeast1, invoker public,
    secrets [gmailAppPassword]).
  - Auth + admin guard copied from sendTestEmail.ts:42-54 (same messages, "update the e-mail settings").
  - Recipient for the test = caller's login e-mail, same check as sendTestEmail.ts:57-60.
  - Read the current document (parseEmailSettings; treat not-ok as current = null).
  - plan = planEmailSettingsUpdate(current, request.data). 'reject' -> HttpsError('invalid-argument',
    'The sender e-mail is not a valid address.' | 'The system name is empty, too long, or has a character that is
    not allowed.').
  - testFirst: send one e-mail with sendEmail(..., plan.settings) to the caller — subject
    `${systemName} sender e-mail test`, text in English + Thai saying the new sender works, sent to, server time
    UTC and Asia/Bangkok (same style as sendTestEmail.ts:66-74). On ANY send error: log
    code/responseCode/command only, write NOTHING, throw HttpsError('failed-precondition',
    `Test e-mail from <senderEmail> failed (<code>). Nothing was saved. Check that the Gmail App Password set by the
    installer belongs to this address.`).
  - Then write EMAIL_SETTINGS_DOC with set() (not merge): senderEmail, systemName, updatedAt (server timestamp),
    updatedBy (uid), and lastTestedAt (server timestamp) only when a test was sent — when no test was sent, keep
    the previous lastTestedAt if the current document has one.
  - Return { ok: true, tested: boolean, to: string | null } (to = recipient when tested, else null). Export the
    result interface with a comment "Twin: added to src/services/emailService.ts in 98A2".
  - The App Password is never read into a variable you log, return or put in a message.

## Task 4 — Firestore rules
firestore.rules:
  - Add, directly after :174, `match /system/emailSettings { allow read: if request.auth != null;
    allow write: if false; }` with a one-line comment: written only by the updateEmailSettings function and the
    seed script (both use the admin SDK, which rules do not apply to).
  - Change the wildcard write at :172-173 to also require `document != 'emailSettings'`.
  - Nothing else in the file changes.
Add src/services/__tests__/phase98a1EmailSettingsRules.rules.test.ts — text-level checks on firestore.rules like
the existing src/services/__tests__/firestoreRulesCertificateLayouts.phase50g2.test.ts (read that file's first 40
lines for the style): the new match exists with write false; the wildcard's write condition contains the
exclusion; the system/companyInfo block is byte-identical to before (compare against the string you read now).
Do NOT deploy rules (ruling E6).

## Task 5 — seed script (written, NOT run)
Create scripts/seedEmailSettings.ts (modular admin API as reportCertificateNumberConfigs.ts:38-39; header comment
with usage like :22-29). Behaviour:
  - Arguments: --sender <address> --name <system name> [--write]. Without --write it is a dry run: prints the
    project id, the document path, whether the document exists, and what it would write. Exit 1 with a usage line
    if an argument is missing or fails normalizeSenderEmail / normalizeSystemName (import them from
    ../functions/src/emailSettingsRules).
  - With --write: refuse (exit 1, write nothing) if the document already exists; otherwise set() senderEmail,
    systemName, updatedAt (server timestamp), updatedBy 'seed-script'. No lastTestedAt (it was not tested).
  - It sends no e-mail and touches no other document.
Do NOT run this script in any form (not even dry run): it needs the owner's service-account key and points at the
live project. Do NOT add a package.json script entry for it (configuration change). The usage line in its header:
    $env:GOOGLE_APPLICATION_CREDENTIALS="<path to key>"; npx tsx scripts/seedEmailSettings.ts --sender <a> --name "<n>"

## Task 6 — Final checks
    npx vitest run                     (whole suite — always)
    npx tsc --noEmit                   (always)
    npm --prefix functions run build   (required — functions/ is only type-checked here)
    npm run build                      (not required — no existing app source under src/ is edited; the only
                                        src/ additions are tests, which the app does not import)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both results. Do not change them.
Then run and paste the output of:
    git grep -n -I -i -E "scs\.lims1|SCS LIMS|EMAIL_SENDER" -- functions/src scripts
(expected: no lines; say so if any remain and why).

## Task 7 — Report
Write docs/PHASE_98A1_RESULT.md containing:
  1. Pre-work output with HEAD and full paths (incl. the node.exe command lines and the dev-server folder).
  2. Baseline: carried (with the empty change list shown) or run (counts); plus the functions build exit code.
  3. Task 1 gate run (file / tests / passed) and its time, before any Task 2 file was edited.
  4. For each changed file: what changed, with file:line of the new code. The full new text of
     emailSettingsRules.ts exports' signatures, and of the two rules blocks.
  5. Final counts (files / tests / failed), tsc exit, functions build exit, build not run + reason.
  6. The git grep output from Task 6.
  7. Anything in this prompt that was wrong, anything you could not do, and every decision you made that the
     prompt did not spell out.
  8. The exact list of files created and edited (git status --short for them).

## Constraints
  - Touch ONLY: functions/src/sendEmail.ts, functions/src/sendTestEmail.ts, functions/src/loginCode.ts,
    functions/src/index.ts, firestore.rules (edits); functions/src/emailSettingsRules.ts,
    functions/src/updateEmailSettings.ts, scripts/seedEmailSettings.ts, the two new test files, and
    docs/PHASE_98A1_RESULT.md (new). Anything else, stop and ask.
  - Do NOT touch src/ application code (SettingsPage, emailService, JobModal, placeholders — that is 98A2).
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT edit package.json, functions/package.json or any config file.
  - Do NOT deploy anything (functions, rules, hosting). Do NOT run the seed script. Do NOT write to any Firebase
    project. Do NOT touch .firebaserc, .env or .github/.
  - Do NOT change GMAIL_APP_PASSWORD handling beyond passing settings (the secret stays as it is).
  - Do NOT add an SCS fallback anywhere (ruling E2).
  - Do NOT commit (the owner commits on his own timing). Do NOT remove the phase-75 worktree.
  - Line endings LF in every file you create.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_98A1_RESULT.md` shows: pre-work on feature/trace-ui; the Task 1 gate passed before Task 2; final
   vitest 0 failed with more tests than 6522; tsc exit 0; functions build exit 0; the Task 6 git grep empty.
2. Planner VERIFY on disk (read only): only the files named above are new/changed; no existing test changed;
   `firestore.rules` diff = the two rules edits only; `loginCode.ts` diff limited to the e-mail text, subject and
   loading the settings inside the existing try.
3. Nothing deployed, seed script not run (the RESULT says so; the owner confirms).
No screen check in this phase (nothing on the app screens changes; the new functions are not deployed).
