# Phase 98A2 — App side: sender e-mail settings on the Settings page, Job terms without "SCS", neutral placeholders

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to files with existing callers and tests (SettingsPage, JobModal, five placeholder files) plus one new modal.
The hard part is JobModal: the terms text feeds the save paths AND the Phase 48C "unsaved changes" snapshot, and
10 existing JobModal-related test files render it WITHOUT a CompanyInfoProvider. Stop (do not work around) if any
existing test would have to change, or if SettingsPage.phase48g.test.tsx cannot pass unchanged.

## Context for a fresh session
Series status: `docs/PHASE_98A1_STATUS.md` (98 series; owner rulings E1-E7 and the 98A2 rulings below).
Previous RESULT: `docs/completed/PHASE_98A1_RESULT.md` (server side: `updateEmailSettings` function, rules, seed script).

Verified facts (read by the planner 2026-12-13, owner's PC, HEAD 53b74df):
- Callable contract (98A1): `updateEmailSettings({ senderEmail, systemName })` returns
  `{ ok: true, tested: boolean, to: string | null }` — `functions/src/updateEmailSettings.ts:28-34`. Errors:
  `unauthenticated`, `permission-denied` (not admin), `failed-precondition` (test send failed: "Nothing was saved."),
  `invalid-argument` (messages at :36-39). Test e-mail goes to the caller's login e-mail (:63-67). A system-name-only
  change sends no test (`planEmailSettingsUpdate`, `functions/src/emailSettingsRules.ts:82-90`).
- Settings document: `system/emailSettings` (`emailSettingsRules.ts:15`), fields `senderEmail`, `systemName`
  (+ `updatedAt`, `updatedBy`, `lastTestedAt`). Signed-in users may read it (98A1 STATUS). It does NOT exist yet in
  the live database (seed script not run) — the app must show "Not set" for that case.
- `src/services/emailService.ts:1-31` — `sendTestEmail()` only; twin comment style at :13. `httpsCallable`
  created inside the function, not at module load (:27).
- `src/services/firebase.ts` exports `db` (:55), `functions` (:65); `doc`, `getDoc` are imported from it by
  `src/components/JobModal.tsx:6`.
- `src/pages/SettingsPage.tsx` — route is admin-only (`src/App.tsx:173-181`, `AdminRoute`). Email section
  :345-361: one card "Send Test Email", description :355 names `scs.lims1@gmail.com`. `handleSendTestEmail`
  :162-182 loads emailService with a dynamic import because `SettingsPage.phase48g.test.tsx` does not mock
  `./firebase` (comment :162-163); its error clean-up (strip " [403]", bare-code fallback) is at :172-178.
  `SettingsCard` props :63-74 (badge, badgeStyle).
- `src/pages/__tests__/SettingsPage.phase48g.test.tsx:11-42` mocks every modal the page imports, one by one.
- `src/components/JobModal.tsx`:
  - :145-150 `WORK_AUTH_TERMS_AND_CONDITIONS` — lines 2 and 3 start "Confidentiality: SCS treats…" and
    "Subcontracting: SCS does not normally…". Lines 1 (NIMT) and 4 (No Urgent Service) stay unchanged.
  - :729-730 `getJobForPreview()` puts the constant into `workAuthorization.workAuthorizationStatement`;
    :1719-1721 `handleSubmit` does the same; the one `jobData` is used for BOTH update (`currentJob`, :1778-1793,
    `transaction.update`) and create (`setDoc`, ~:1827). So today every save of an existing Job rewrites its terms.
  - :3917 the form shows the constant, not the Job's stored text.
  - :178-182 `hasUnsavedJobFormChanges(snapshot, current)` compares two `getJobForPreview()` results;
    :285-289 `formWasClean()`; :670-674 the existing pattern for a late, non-user change ("That mapping is not an
    edit: a form with no unsaved edits stays so") — `if (formWasClean()) requestFormSnapshot();`.
- `src/types/index.ts:208-209` `WorkAuthorization.workAuthorizationStatement: string`; Company Info name is
  `companyName` (:1641).
- `src/contexts/CompanyInfoContext.tsx:13` the context is NOT exported; `useCompanyInfo()` (:66-72) THROWS outside
  a provider. App wraps everything in `CompanyInfoProvider` (`src/App.tsx:225`). These JobModal-related tests render
  without that provider (planner grep): InstrumentPickPopup, ItemSearchPopup, JobAssignmentModal,
  JobModal.phase48c / phase49c / phase50h3 / phase94, JobModalCertificateNumberGenerateControl,
  phase70bJobFormPopups, phase84JobItemsMobile (all in `src/components/__tests__/`). So JobModal must NOT call
  `useCompanyInfo()`.
- Placeholders / hints containing SCS (exact lines):
  `src/components/CertificateNumberManagerModal.tsx:402` `placeholder="SCS-UTM"`;
  `src/components/DocumentIndexEditorModal.tsx:446` `placeholder="e.g. SCS-QP-01"`;
  `src/components/JobIdSettingsModal.tsx:155` `placeholder="SCS"`;
  `src/pages/equipment/RegistrationWizardPage.tsx:487` `placeholder="user1@scs.co.th, user2@scs.co.th"`;
  `src/services/templateVerification/cpCodeModel.ts:23` `hint: 'For example: SCS-CP-01 Issue 3'`
  (`src/pages/__tests__/phase80j2ReportButtonCpCode.test.tsx:584` reads it via `CP_CODE_TEXT.hint` — by reference).
- `scripts/seedEmailSettings.ts:15` header says "set()s"; the code uses `ref.create(` (:118). Comment only.

Owner rulings for 98A2 (2026-12-13, clickable choices):
- T1. Existing Jobs keep their stored terms: when a Job that already has a non-empty stored
  `workAuthorizationStatement` is edited and saved, that text is written back unchanged, and the form shows the
  stored text. New Jobs (and an existing Job whose stored text is empty/missing) get the current terms with the
  Company Info name.
- T2. Settings → Email: a NEW card "Sender E-mail" (shows the current sender and system name, or "Not set"); click
  opens a modal with two fields (Sender e-mail, System name) and Save. The "Send Test Email" card stays; its
  description no longer names an address.
- T3. Placeholders: LAB / example.com (values in Task 4).
- From 98A: E3 terms use `companyName` trimmed, "The laboratory" when empty; E4 system name is used in e-mails only.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_98A2_PROMPT_EMAIL_SETTINGS_APP.md — this file (its Context section is the map; do not re-survey)
  - functions/src/updateEmailSettings.ts:20-80 — the callable you call (contract, errors)
  - src/services/emailService.ts — whole file (31 lines)
  - src/pages/SettingsPage.tsx:110-200 and :345-419
  - src/pages/__tests__/SettingsPage.phase48g.test.tsx — whole file (must pass unchanged)
  - src/components/JobModal.tsx:140-185, :260-295, :660-675, :712-790, :1645-1660, :1710-1830, :3900-3925
  - src/contexts/CompanyInfoContext.tsx — whole file
  - src/components/CustomerIdSettingsModal.tsx — as the style model for the new modal only

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui at 53b74df. The phase-75 worktree
(prunable) is expected and must be left alone (CLAUDE.md RULE 6).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_98A1_RESULT.md — final 359 files / 6556 tests,
0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_98A1_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals the expected value AND that list is empty: do NOT run the suite now.
The baseline is the previous RESULT's final counts; say so in the RESULT and show
the empty list. Otherwise: report the list, then run npx vitest run and
npx tsc --noEmit once and record those counts as the baseline.
(Planner ran the equivalent check read-only on 2026-12-13: empty.)

## Task 1 — Job terms (the gate: nothing else starts until its tests pass)
In src/components/JobModal.tsx:
  a. Replace the constant WORK_AUTH_TERMS_AND_CONDITIONS (:145-150) with an exported pure function
     buildWorkAuthTerms(companyName: string | null | undefined): string. Name = companyName trimmed, or
     "The laboratory" when empty/absent. Lines 2 and 3 become "Confidentiality: <Name> treats all customer data…"
     and "Subcontracting: <Name> does not normally subcontract…". Every other character of the four lines and the
     '\n\n' separator stay exactly as they are now.
  b. Add an exported pure function workAuthStatementFor(storedStatement: string | null | undefined,
     companyName: string | null | undefined): string — returns storedStatement unchanged when it is a non-empty
     string after trim (owner ruling T1), otherwise buildWorkAuthTerms(companyName).
  c. Use it in getJobForPreview (:730), handleSubmit (:1721) and the display (:3917), with
     storedStatement = currentJob?.workAuthorization?.workAuthorizationStatement. One computed value per render,
     shared by the three places.
  d. Company name source: add to src/contexts/CompanyInfoContext.tsx ONE new export,
     useOptionalCompanyInfo(): CompanyInfoContextType | undefined, that returns useContext(CompanyInfoContext)
     without throwing. JobModal uses it (never useCompanyInfo). Change nothing else in that file.
  e. A company name that arrives after the form was filled is not a user edit: follow the pattern at :670-674
     (an effect on the name: if (formWasClean()) requestFormSnapshot();).
Tests — new file src/components/__tests__/phase98a2JobTerms.test.ts(x):
  - buildWorkAuthTerms('Acme Calibration') contains "Confidentiality: Acme Calibration treats" and
    "Subcontracting: Acme Calibration does not"; no "SCS" anywhere in the result.
  - buildWorkAuthTerms('') / ('   ') / (undefined) use "The laboratory".
  - buildWorkAuthTerms(X) equals the old constant's text with only those two "SCS" replaced (copy the old
    constant into the test as the expected fixture, then replace) — proves the NIMT and No Urgent lines and the
    separators are unchanged.
  - workAuthStatementFor: non-empty stored text (e.g. the old SCS text) is returned unchanged whatever the company
    name; '' / undefined / whitespace stored text gives buildWorkAuthTerms(name).
  - One render test of JobModal for an EXISTING job whose stored statement is the old SCS text, with a company
    name provided: the form shows the stored text, and saving writes it back unchanged (mock firebase the way an
    existing JobModal test does; reuse its mocks, do not edit that test).
  - One render test: no CompanyInfoProvider at all → JobModal renders and a new job shows "The laboratory".
Run the new file plus the 10 JobModal-related files listed in this prompt's Context. All must pass before Task 2.

## Task 2 — emailService.ts additions
In src/services/emailService.ts (keep sendTestEmail unchanged):
  - Twin interface UpdateEmailSettingsResult, comment "Twin: UpdateEmailSettingsResult in
    functions/src/updateEmailSettings.ts:28" (same three fields).
  - updateEmailSettings(input: { senderEmail: string; systemName: string }): Promise<UpdateEmailSettingsResult> —
    httpsCallable created inside the function (as sendTestEmail does); errors propagate unchanged.
  - getEmailSettings(): Promise<{ senderEmail: string; systemName: string } | null> — reads system/emailSettings
    with getDoc; returns null when the document is missing or either field is not a non-empty string. No other
    validation in the browser (the function is the authority). Do NOT import anything from functions/.
  - callableErrorMessage(err: unknown, fallback: string): string — pure; same clean-up as SettingsPage.tsx:172-178
    (strip a trailing " [nnn]", fallback when the message is empty or only the bare code).
  Update the file header comment to mention Phase 98A2.

## Task 3 — Settings page card and modal
  a. New src/components/EmailSettingsModal.tsx (styled like CustomerIdSettingsModal): props isOpen, onClose,
     current ({ senderEmail, systemName } | null), onSaved(result). Two fields prefilled from current (empty when
     null): "Sender e-mail", "System name". Short note under them: changing the sender first sends a test e-mail
     from the new address to your own login e-mail, and nothing is saved if that fails; the Gmail App Password is
     set by the installer and must belong to the new address. Save disabled while empty or while saving (button
     text "Testing and saving…" while busy). Save loads emailService with a DYNAMIC import, calls
     updateEmailSettings with the trimmed values. Success → onSaved(result) (the page closes the modal). Error →
     modal stays open, shows callableErrorMessage(err, 'The e-mail settings could not be saved. Please try
     again.') inline; nothing else happens. The modal must not import ../services/firebase or emailService
     statically.
  b. src/pages/SettingsPage.tsx, Email section (:345-361):
     - New first card "Sender E-mail" (MailIcon), description: "The address e-mails are sent from and the system
       name shown on them. A new address is saved only after a test e-mail from it goes through." Badge:
       "<senderEmail> · <systemName>" when set; "Not set" (amber badge style) when null; "Loading…" while loading;
       "Could not load" if the read throws. Click opens the modal.
     - Load with a dynamic import of emailService on mount and again after a successful save, inside try/catch.
     - Success toast: tested → "Saved. Test e-mail sent to <to>"; not tested → "Saved".
     - "Send Test Email" card :355 description becomes: "Sends one test email from the sender e-mail above to your
       own login email. Proves the email setup works." handleSendTestEmail itself is NOT changed.
  c. SettingsPage.phase48g.test.tsx must pass UNCHANGED and must not need network access. If the page's load on
     mount cannot meet that (e.g. the dynamic import pulls in a real Firebase in that test), STOP and report — do
     not edit that test and do not add a mock to it.
Tests — new file src/components/__tests__/phase98a2EmailSettingsModal.test.tsx (mock ../services/emailService):
  - Save sends the trimmed values to updateEmailSettings and calls onSaved with the result.
  - A rejected call (failed-precondition message ending " [400]") keeps the modal open, shows the message without
    " [400]", and does not call onSaved.
  - Save is disabled with an empty field.
  And src/services/__tests__/phase98a2EmailService.test.ts: getEmailSettings returns null for a missing document
  and for a document with an empty field, the pair otherwise; callableErrorMessage cases (mock ../services/firebase
  as other service tests do).

## Task 4 — Neutral placeholders and the seed-script comment (text only)
  - CertificateNumberManagerModal.tsx:402  "SCS-UTM" → "LAB-UTM"
  - DocumentIndexEditorModal.tsx:446  "e.g. SCS-QP-01" → "e.g. LAB-QP-01"
  - JobIdSettingsModal.tsx:155  "SCS" → "LAB"
  - equipment/RegistrationWizardPage.tsx:487  → "user1@example.com, user2@example.com"
  - templateVerification/cpCodeModel.ts:23  → 'For example: LAB-CP-01 Issue 3'
  - scripts/seedEmailSettings.ts:15  "set()s" → "create()s" (comment only; no code change)
  Change nothing else on those lines or in those files. Comments that mention SCS elsewhere stay.

## Task 5 — Final checks
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    npm run build       (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both
results. Do not change them.
Then: git grep -n "SCS" -- src ":(exclude)src/**/__tests__/**" and git grep -n "scs.lims1" -- src
(also with --untracked). Classify every remaining hit as comment / test-data-like / other. Expected: comments only
(list in the 98A1 STATUS "Comments only" line) plus false hits (scss/Csv). Any user-visible hit → report it.

## Task 6 — Report
Write docs/PHASE_98A2_RESULT.md containing:
  1. Pre-work output with HEAD, worktrees, node.exe command lines (full paths).
  2. Baseline: carried (with the empty list shown) or run (counts).
  3. Task 1 gate: the new test file's count and the 10 JobModal-related files' result, BEFORE Task 2 started.
  4. Every file changed or added, with what changed (file:line).
  5. The exact new terms text for companyName "Acme" (as the test produces it).
  6. Final vitest / tsc / build results.
  7. The Task 5 git grep output and its classification.
  8. Anything in this prompt found to be wrong (Constraints, last line).

## Constraints
  - Touch ONLY: src/components/JobModal.tsx, src/contexts/CompanyInfoContext.tsx, src/services/emailService.ts,
    src/pages/SettingsPage.tsx, NEW src/components/EmailSettingsModal.tsx, the five placeholder files and
    scripts/seedEmailSettings.ts (line 15 comment), the NEW test files named above, and docs/PHASE_98A2_RESULT.md.
    Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT touch functions/, firestore.rules, storage.rules, .firebaserc, .github/, .env.
  - Do NOT deploy anything, do NOT run the seed script, do NOT call any live Cloud Function or write to Firestore.
  - Do NOT change the tab title / header / any "SCS" outside the named lines; do NOT change the NIMT or
    No Urgent Service lines; do NOT migrate or rewrite stored Jobs.
  - Do NOT refactor handleSendTestEmail or any working code beyond the named edits.
  - Do NOT commit; the owner commits on his own timing.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows: pre-work correct; Task 1 gate passed before Task 2; final vitest 0 failed, tsc 0, build 0; no
   existing test changed; only the named files touched; git grep leaves no user-visible "SCS" in src.
2. Planner Chrome check on the dev server (owner starts `npm run dev` first; read-only, nothing saved):
   - Settings → Email: card "Sender E-mail" shows "Not set" (the seed has not run yet); clicking opens the modal
     with two empty fields; Cancel closes it. "Send Test Email" card no longer names scs.lims1@gmail.com.
   - Jobs → New Job form: the terms show the Company Info name (as on the Settings "Company Information" badge)
     in the Confidentiality and Subcontracting lines. Closed without saving.
   - An existing Job opened (not saved): its terms still read "SCS treats…" (stored text).
3. Not testable until the end-of-series deploy (E6: seed → functions → rules → hosting): a real Save in the modal.
