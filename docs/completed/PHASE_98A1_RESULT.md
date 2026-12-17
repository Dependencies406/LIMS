# Phase 98A1 — RESULT: sender e-mail and system name from settings (server side)

Date: 2026-12-13. Model: Claude Opus 5.5. Branch feature/trace-ui, HEAD 53b74df.
Nothing deployed. Seed script not run (not even a dry run). Nothing committed. No Firebase project written.
The owner paused the session once, after Task 2 ("stop for a moment"); on resume the functions build was run
first (exit 0) before Task 3 started.

## 1. Pre-work

```
git branch            -> * feature/trace-ui   (also: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                          feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                          recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> 53b74df
git worktree list     -> C:/Users/seela/Desktop/LIMS-New                                                     53b74df [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
git status            -> the uncommitted work of earlier phases (19 modified tracked files: docs/adr/README.md,
                         2 docs/reference files, 9 src/pages files, 5 src/services files, src/types/index.ts,
                         storage.rules; untracked: docs of phases 95A-97B, 98 STATUS/prompt, validation reports,
                         and the phase 95-97 src files/tests). No functions/, firestore.rules or scripts/ change
                         before this phase.
Get-CimInstance Win32_Process -Filter "Name='node.exe'" -> no processes (count 0); netstat :5173 -> nothing.
```

- No dev server is running, so nothing runs from LIMS-New-Backup and there is no dev-server folder to report.
  (CLAUDE.md names C:\Users\seela\OneDrive\Desktop\LIMS-New; the project folder is
  C:\Users\seela\Desktop\LIMS-New. CLAUDE.md not changed.)
- The phase-75 worktree was left alone.
- Re-checked on resume: HEAD 53b74df, node.exe count 0.

## 2. Baseline

```
$since = (Get-Item docs\completed\PHASE_97B_RESULT.md).LastWriteTime   -> 12/11/2026 16:09:26
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | ... newer than $since   -> (empty list, count 0)
```

HEAD 53b74df and the list is empty, so the suite was not run: baseline carried from PHASE_97B_RESULT =
**357 files / 6522 tests / 0 failed, tsc exit 0**.
Functions baseline: `npm --prefix functions run build` -> **exit 0**.

## 3. Task 1 gate

`npx vitest run src/services/__tests__/phase98a1EmailSettingsRules.test.ts`
-> **1 file / 28 tests / 28 passed**, exit 0, vitest "Start at 08:17:14" (2026-12-13), duration 2.90 s.
No Task 2 file had been edited at that time (Task 2's first edit was after this run).
The functions build after Task 2 (on resume): exit 0.

## 4. Changes

### functions/src/emailSettingsRules.ts (new, pure: imports nothing)
```ts
:15  export const EMAIL_SETTINGS_DOC = 'system/emailSettings';
:17  export type EmailSettings = { senderEmail: string; systemName: string };
:19  export const EMAIL_SETTINGS_MISSING_MESSAGE = 'The sender e-mail is not set. An admin must set it in Settings.';
:36  export function normalizeSenderEmail(value: unknown): string | null
:52  export function normalizeSystemName(value: unknown): string | null
:67  export function parseEmailSettings(data: unknown):
       { ok: true; settings: EmailSettings } | { ok: false; reason: 'missing' | 'invalid' }
:78  export function formatFromHeader(s: EmailSettings): string          // `"<systemName>" <<senderEmail>>`
:87  export function planEmailSettingsUpdate(current: EmailSettings | null, input: unknown):
       | { action: 'reject'; field: 'senderEmail' | 'systemName' }
       | { action: 'save'; settings: EmailSettings; testFirst: boolean }
```

### functions/src/sendEmail.ts (edited)
- `EMAIL_SENDER` removed. `gmailAppPassword` unchanged (now :33).
- Header comment :1-20 rewritten: the sender lives in `system/emailSettings`, no built-in sender (E2), the App
  Password must belong to that address.
- `:51 export async function loadEmailSettings(db: Firestore): Promise<EmailSettings>` — reads EMAIL_SETTINGS_DOC,
  runs parseEmailSettings, on not-ok throws `Error(EMAIL_SETTINGS_MISSING_MESSAGE)` with `code`
  'email-settings-missing' / 'email-settings-invalid'.
- `:62 export async function sendEmail(input, settings: EmailSettings)` — auth user `settings.senderEmail`,
  from `formatFromHeader(settings)`. It does not read Firestore.

### functions/src/sendTestEmail.ts (edited)
- `:24-26` imports loadEmailSettings, EMAIL_SETTINGS_MISSING_MESSAGE, type EmailSettings.
- `:64-77` after the recipient check: loads the settings; on the two codes logs `{ uid, code }` and throws
  `HttpsError('failed-precondition', EMAIL_SETTINGS_MISSING_MESSAGE)`; any other error is re-thrown.
- `:84`, `:86` text uses `${systemName}` instead of "SCS LIMS"; `:95` subject `${systemName} test email`, settings
  passed to sendEmail.
- Header comment :4-7 updated (sender comes from system/emailSettings; missing setting -> failed-precondition).
- Input (none), auth/admin guards, error handling of the send and the return shape unchanged.

### functions/src/loginCode.ts (edited) — full diff is 3 hunks
- `:26` import adds `loadEmailSettings`.
- `:102` `loginCodeEmailText(code, nowMs, systemName)`; `:106` `Your ${systemName} sign-in code is: ${code}`.
- `:194-203` inside the existing try: `const settings = await loadEmailSettings(db);` then
  `sendEmail({ to, subject: \`${settings.systemName} sign-in code\`, text: loginCodeEmailText(..., settings.systemName) }, settings)`.
  A missing/invalid setting therefore follows the existing catch unchanged: logs the code, `clearUnsentCode`, throws
  `internal` "The code email could not be sent (email-settings-missing)." (or -invalid).
- Rate limit, account handling, verifyLoginCode and return values unchanged.

### functions/src/updateEmailSettings.ts (new)
- `:28` `export interface UpdateEmailSettingsResult { ok: true; tested: boolean; to: string | null }` with the comment
  "Twin: added to src/services/emailService.ts in 98A2."
- `:41` `export const updateEmailSettings = onCall({ region: 'asia-southeast1', invoker: 'public', secrets: [gmailAppPassword] }, ...)`.
- Auth/admin guard as sendTestEmail ("You must be logged in to update the e-mail settings." /
  "Only an admin can update the e-mail settings."); recipient check as sendTestEmail.
- Reads the current doc (parseEmailSettings, not-ok -> current = null), `planEmailSettingsUpdate(current, request.data)`;
  reject -> `invalid-argument` with the two messages from the prompt.
- testFirst: one e-mail to the caller, subject `${systemName} sender e-mail test`, English + Thai text, sent to,
  server time UTC and Asia/Bangkok. Any send error: logs uid/code/responseCode/command only, writes nothing, throws
  `failed-precondition` "Test e-mail from <senderEmail> failed (<code>). Nothing was saved. Check that the Gmail App
  Password set by the installer belongs to this address."
- Then `set()` (not merge): senderEmail, systemName, updatedAt (server timestamp), updatedBy (uid), lastTestedAt =
  server timestamp when tested; otherwise the previous lastTestedAt is copied if the current document has one.
- Returns `{ ok: true, tested, to: tested ? to : null }`. The App Password is never read in this file.

### functions/src/index.ts (edited)
- `:21 export { updateEmailSettings } from './updateEmailSettings';`

### firestore.rules (edited) — the two blocks now read
```
    match /system/{document} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && document != 'emailSettings' &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    // Written only by the updateEmailSettings function and the seed script (both use the admin SDK, which rules do not apply to).
    match /system/emailSettings {
      allow read: if request.auth != null;
      allow write: if false;
    }
```
`git diff -- firestore.rules`: 1 line changed (:172) + 5 lines added (:175-179). Nothing else. Not deployed.

### scripts/seedEmailSettings.ts (new, NOT run)
- Modular firebase-admin API; usage header with
  `$env:GOOGLE_APPLICATION_CREDENTIALS="<path to key>"; npx tsx scripts/seedEmailSettings.ts --sender <a> --name "<n>"`.
- Validates with normalizeSenderEmail / normalizeSystemName imported from ../functions/src/emailSettingsRules;
  exit 1 + usage line when missing/invalid. Dry run by default (project id, document path, exists, what it would write).
  `--write`: refuses (exit 1) if the doc exists; else writes senderEmail, systemName, updatedAt, updatedBy 'seed-script'.
  No lastTestedAt, no e-mail, no other document. No package.json entry added.
- Checked only by type-checking it, not by running it:
  `npx tsc --noEmit --skipLibCheck --strict --module nodenext --moduleResolution nodenext --target es2022 --types node scripts/seedEmailSettings.ts` -> exit 0.

### Tests (new)
- `src/services/__tests__/phase98a1EmailSettingsRules.test.ts` — 28 tests, every export (incl. all the cases the prompt
  lists and every planEmailSettingsUpdate branch).
- `src/services/__tests__/phase98a1EmailSettingsRules.rules.test.ts` — 6 tests: emailSettings block (read signed-in,
  write false, its comment, placed after the wildcard); wildcard read unchanged and write contains
  `document != 'emailSettings'`; system/companyInfo block equal to the text read before the change.

## 5. Final checks

| Check | Result |
|---|---|
| `npx vitest run` | **359 files / 6556 tests / 0 failed** (exit 0) = 357 + 2 files, 6522 + 28 + 6 tests |
| `npx tsc --noEmit` | exit **0** |
| `npm --prefix functions run build` | exit **0** |
| `npm run build` | not run — no existing app source under src/ was edited; the only src/ additions are tests, which the app does not import |

## 6. git grep

```
git grep -n -I -i -E "scs\.lims1|SCS LIMS|EMAIL_SENDER" -- functions/src scripts
  -> no lines (exit 1)
git grep --untracked -n -I -i -E "scs\.lims1|SCS LIMS|EMAIL_SENDER" -- functions/src scripts
  -> no lines (exit 1)
```
The second run is needed: see 7a.

## 7. Prompt errors, things I could not do, decisions

### Prompt errors
a. **Task 6 grep misses the new files.** `git grep` searches only tracked files, so as written it never looks at
   emailSettingsRules.ts, updateEmailSettings.ts or seedEmailSettings.ts (all untracked). Its empty result proves
   nothing about them. I also ran it with `--untracked` (also empty, §6).
b. **Task 2 subject line contradicts itself:** "Subject stays 'LIMS test email' -> change to `${systemName} test email`".
   I followed the arrow (changed it), consistent with E4.
c. **loginCode.ts diff limit** ("Nothing else in loginCode.ts changes"; Done-when 2): the import line :26 also has to
   change to bring in `loadEmailSettings`. That is the only other change.
d. The tests mention `scs.lims1@gmail.com` / "SCS LIMS" as sample data (src/, outside the grep's paths). That is not a
   fallback.
All other "Verified facts" checked out (line numbers in sendEmail.ts, sendTestEmail.ts, loginCode.ts, index.ts,
firestore.rules, the two sendEmail callers, vite include, root tsconfig include, no test mentioning the strings).

### Not done (by instruction)
Not deployed; seed script not run; nothing committed; `npm run build` not run (reason in §5).

### Decisions the prompt did not spell out
1. Address rule: local part has no whitespace, control character, or any of `@ , ; : < > " ( ) [ ] \`; domain is
   dot-separated labels of a-z/0-9/'-' (no empty label, no label starting/ending with '-') ending in a 2+ letter tld.
   CR/LF at the very ends is removed by the trim (the stored value then holds no CR/LF); CR/LF inside is refused.
2. Name length is counted in characters (code points), so Thai text counts per character. C1 control characters
   (U+0080-U+009F) are refused too, as control characters.
3. parseEmailSettings returns the NORMALIZED values (a stored " A@B.CO " is used as "a@b.co"); non-object data is
   'invalid'.
4. planEmailSettingsUpdate compares the new sender with `current.senderEmail` trimmed and lower-cased; input that is
   not an object is rejected on senderEmail.
5. sendTestEmail: an error from loadEmailSettings that is not one of the two settings codes (e.g. a Firestore read
   failure) is re-thrown unchanged (client sees `internal`).
6. updateEmailSettings reads the current doc and writes it without a transaction (a transaction cannot wrap an e-mail
   send). Two admins saving at the same moment: the last write wins.
7. Seed script writes with `create()` rather than `set()`: same fields, but it fails instead of overwriting if the
   document appears between the existence check and the write. **Deviation from the prompt's wording.**
   **Owner ruling 2026-12-13: keep create().**
8. Seed script project id: from GOOGLE_CLOUD_PROJECT / GCLOUD_PROJECT, else only the `project_id` field of the key
   file; it is passed to initializeApp so the printed id is the one used. Errors print only the error code.
9. updateEmailSettings when nothing changes (same sender, same name): no test, still writes (updatedAt/updatedBy).

## 8. Files (git status --short)

```
 M firestore.rules
 M functions/src/index.ts
 M functions/src/loginCode.ts
 M functions/src/sendEmail.ts
 M functions/src/sendTestEmail.ts
?? functions/src/emailSettingsRules.ts
?? functions/src/updateEmailSettings.ts
?? scripts/seedEmailSettings.ts
?? src/services/__tests__/phase98a1EmailSettingsRules.rules.test.ts
?? src/services/__tests__/phase98a1EmailSettingsRules.test.ts
?? docs/PHASE_98A1_RESULT.md
```
No existing test was changed. All files created/edited have LF line endings (0 CR bytes, checked).
functions/lib/ (build output) is git-ignored.

## Before deploy (from ruling E6, unchanged)
seed script (owner, with the real values) → functions → rules → hosting. Until the seed runs, the deployed functions
would send nothing, sign-in codes included.
