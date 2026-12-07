# Phase 80J3 — Remove the old report downloads from the Template Validation Record page, then deploy hosting

## Model and effort
**Claude Opus 5.5 · Effort: High**
Targeted removals in one page that has existing tests, plus agreed changes to two of those tests. The hard parts are
silent: (1) the removal must take the old report code (`src/services/validationReport/`, changed by 80E and never
verified) out of the built app completely, which only a search of `dist/` proves; (2) nothing else on the old page may
change (V122): deviations, Platform Validation Report, signing and corrections must behave exactly as before, and their
existing tests must pass unchanged; (3) no file is deleted. STOP if any fact below is wrong, if the gate fails, or if an
existing test fails other than a known flaky one or the lines this prompt lets you change.

## Context for a fresh session
Governing: `docs/PHASE_80J2_STATUS.md`, sections "Owner rulings for 80J" (V105-V115, V110 = this phase) and "Owner
rulings for 80J3" (V121-V124, 2026-11-23). Previous RESULT: `docs/completed/PHASE_80J2_RESULT.md` (final 324 test files /
5907 tests, **1 failed** = `phase80dPlatformValidationField.test.tsx` "Fill in: the hint word for word ..." (:589),
19 / 19 passed alone; tsc 0; build 0; HEAD 4cf4cb4). Because that final run had a failure, the baseline is REQUIRED here.

Owner rulings for this phase:
- **V110** Before the first real verification, decide what the report buttons of the old Template Validation Record page
  do, so hosting can be deployed (P1: a deploy today would ship the unverified 80E report code).
- **V121** Remove the two download buttons ("Download Verification Report (PDF)", "Download full results (HTML)") and the
  SHA-256 line from the old page. The page keeps showing the record (results, trace, signature). The folder
  `src/services/validationReport/` and its tests stay in the folder, unused by the app. Nothing is deleted. Leave to change
  two existing test files (Task 3, exactly as written there).
- **V122** Everything else on the old page stays as it is (create draft, run, deviations, Platform Validation Report,
  sign, correction).
- **V123** Before the deploy the owner downloads the PDF and HTML of the signed Force v2 record from the LIVE site and
  keeps them (Done when 3).
- **V124** The hosting deploy is the last Done-when step of this phase, after a check of what is live. Whether to commit
  first is the owner's choice. Claude Code does not commit or deploy.

Verified facts (planner, read only, 2026-11-23 17:1x-17:3x; `feature/trace-ui` 4cf4cb4; `git status --short` 230 before
this file; every file below LF, no CR):
- `src/pages/TemplateValidationPage.tsx`: 1501 lines, md5 95e8eba22f3e8b05812832ba13029b1f, untracked. It is the ONLY
  non-test file under `src/` that imports `src/services/validationReport/`. The parts to remove:
  - :18-19 header comment lines about Phase 80B (the SHA-256 on screen and the two downloads).
  - :41 `import { buildFullResultsFile, type FullResultsFile } from '../services/validationReport/fullResultsHtml';`
  - :96-112 from `/** 80B: the full-results file of the record shown, and so its SHA-256 (R49). */` through the closing
    `}` of `saveDownload` (:111) and the blank line :112 (`type Fingerprint` :97, `DOWNLOADS_BLOCKED_BY_CHANGES` :99-101,
    `saveDownload` :103-111).
  - :238-263 from `  // 80B Task 2a: the fingerprint of the STORED record shown ...` through
    `  const downloadsBlockedByChanges = deviationsChanged || reasonChanged || platformReportChanged;` (:262) and the
    blank line :263 (the `buildFullResultsFile` effect :241-258, `shownFingerprint` :259-260).
  - :512-551 from `  // -- 80B Task 2c/2d: the two downloads (R46: download only, nothing stored) ---...` through the
    closing `  };` of `downloadVerificationReport` (:550) and the blank line :551 (the dynamic import of
    `verificationReportPdf` is at :528).
  - :705-711 the `<ReportDownloadsSection ... />` element (first line `                <ReportDownloadsSection`, last
    line `                />`).
  - :848-895 from `/**` of `* 80B Task 2b: the record's fingerprint ...` through the closing `}` of
    `ReportDownloadsSection` (:894) and the blank line :895.
  - :234 is a comment `  // 80D (R64): the STORED value decides signing; an unsaved edit blocks Sign and the downloads.`
  The planner removed exactly these ranges from a copy outside the repo: 1362 lines remain, and none of
  `Fingerprint`, `fingerprint`, `buildFullResultsFile`, `FullResultsFile`, `saveDownload`, `DOWNLOADS_BLOCKED`,
  `downloadsBlockedByChanges`, `downloadsDisabled`, `downloadFullResults`, `downloadVerificationReport`,
  `ReportDownloadsSection`, `validationReport/` is left except in the two comment lines (old :18 and :234).
  `useEffect`, `useState`, `dossierVersion` (:214-219), `deviationsChanged`, `reasonChanged`, `platformReportChanged`
  and `BUTTON` stay in use elsewhere in the file. `tsconfig.json` has `noUnusedLocals: false` (:20).
- App route: `src/App.tsx:41-42` loads the page lazily; nothing else imports it except tests.
- Test files that import `validationReport/`: phase80aReportContentHtml, phase80bReportDownloads,
  phase80bVerificationReportPdf, phase80bVerificationReportPdfReal, phase80dPlatformValidationField,
  phase80eReportForAssessor (all in `src/services/__tests__/`). They keep running against the code in the folder.
- Page tests that touch the removed parts (and ONLY these may change, Task 3):
  - `src/services/__tests__/phase80bReportDownloads.test.tsx` (370 lines, md5 a96cc5aea15e943d403a754ebe916d12): header
    comment :2-10; `vi.mock` of `verificationReportPdf` :51-54 (`hoisted.buildPdf`); fixtures `draftRecord` / `signedRecord`;
    `renderPage` :163-174 (waits for 'Loading…' to go); `beforeEach` :204-227 (collects `blobs`, `downloads`);
    describe "Task 3 - the fingerprint and the downloads ..." :236 through its closing `});` at :370 (9 tests:
    :237, :244, :254, :269, :295, :306, :328, :348, :355).
  - `src/services/__tests__/phase80dPlatformValidationField.test.tsx` (706 lines, md5 aaf044d4f533f001aead6b30c6475520):
    the test at :618 (title :619) uses the downloads at :622, :624, :625, :633, :634, :635, :641, :642. Its `renderPage`
    :497-509 already waits for 'Loading…' to go.
  - Other page tests (phase79bDossierScreen, phase79cDeviationsSigning, phase79dCorrections, the other tests of
    phase80dPlatformValidationField) do not name the downloads or the SHA-256 line (planner grep) and must pass unchanged.
    `phase80dPlatformValidationField.test.tsx:569` checks the Platform section's next sibling is Deviations; the removed
    section came BEFORE them, so it is not affected (UNVERIFIED by running: the final run shows it).
- `firebase.json` hosting `predeploy` :4-8: `npm test`, `npx tsx scripts/writePlatformValidationReport.ts`, `npm run build`.
  `vite.config.ts:12` `outDir: 'dist'`. `package.json:7` `"build": "vite build"`.
- Today's `dist/assets` (built by 80J2) holds `TemplateValidationPage-*.js`, `verificationReportPdf-*.js` (the old PDF
  code) and `verificationReportDownload-*.js` (80J2's new report; must stay). The text "Full comparison results" exists
  in `src/` only in `src/services/validationReport/reportLabels.ts:28` (old report).
- Known flaky tests (pass alone): `phase79dCorrections` "3c"; `phase80dPlatformValidationField` "signDossier refuses
  while the field is null" and "Fill in: the hint word for word ..."; `phase77WorkEntryPage` "summary → Save ...".

The problem: the old page's two buttons run the 80E report code, which was parked unverified; any hosting deploy would
ship it, so the new Template Verification page cannot go live.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80J3_PROMPT_OLD_REPORT_BUTTONS.md — this file
  - src/pages/TemplateValidationPage.tsx :1-50, :90-115, :200-270, :505-555, :690-720, :840-900
  - src/services/__tests__/phase80bReportDownloads.test.tsx (whole file, 370 lines)
  - src/services/__tests__/phase80dPlatformValidationField.test.tsx :495-560, :600-650
  Nothing else. Do not survey the codebase.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at 4cf4cb4; two worktrees (the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b,
which you must not touch); 231 status lines (230 + this prompt); a dev server, if any, running from
C:\Users\seela\Desktop\LIMS-New.

## BASELINE — REQUIRED (the 80J2 final run had a failure)
Previous RESULT: docs/completed/PHASE_80J2_RESULT.md — final 324 files / 5907 tests, 1 failed (known flaky), tsc exit 0.

    npx vitest run --reporter=dot
    npx tsc --noEmit

Record the counts. If anything fails: list the failing files, run each alone once, report both results. A known flaky
test (list in this file's Context) that passes alone does not stop the phase; any other failure: STOP and report.

## Task 1 — Gate (nothing else starts until this passes)
  1a. md5 of the three files (Get-FileHash -Algorithm MD5) equals the values in Context; TemplateValidationPage.tsx has
      1501 lines; none of the three has a CR.
  1b. The first and last line of every range in Context are exactly as quoted there (print them).
  1c. Search non-test files under src/ for "validationReport/": only src/pages/TemplateValidationPage.tsx (:41, :528).
  1d. Search src/ (excluding src/services/validationReport/ and __tests__) for "Full comparison results": none.
If any of these differs from this prompt: STOP and report. Do not adjust the ranges yourself.

## Task 2 — TemplateValidationPage.tsx (removals only)
Work from the bottom of the file upwards so the line numbers above stay valid:
  2a. Delete :848-895.
  2b. Delete :705-711.
  2c. Delete :512-551.
  2d. Delete :238-263.
  2e. In the comment at :234, replace "an unsaved edit blocks Sign and the downloads." with "an unsaved edit blocks Sign."
  2f. Delete :96-112.
  2g. Delete :41.
  2h. Replace the two header comment lines :18-19 with exactly these two lines:
 * Phase 80B (R46, R49, R52, R53) showed the SHA-256 of a full-results file and two report downloads; Phase 80J3 (V121)
 * removed them: the app no longer makes a report of an old validation record (src/services/validationReport/ is unused).
Nothing else in the file changes: no reformatting, no other comment, no renaming.
Check after: 1362 lines; LF only; the identifiers listed in Context occur only in the new header lines (:18-19);
"validationReport/" occurs only in :19; the file contains none of "Download Verification Report (PDF)",
"Download full results (HTML)", "SHA-256 of the full-results file". Show the search output.

## Task 3 — The two test files (leave V121; ONLY these changes)
  3a. phase80bReportDownloads.test.tsx:
      - In the header comment (:2-10), add one line after :9:
        " * Phase 80J3 (V121): the buttons and the SHA-256 line were removed; the tests below check they are gone."
      - Replace the whole describe at :236-370 (from its `describe(` line through its closing `});`) with ONE new
        describe 'Phase 80J3 (V121) - the old page has no report downloads and no SHA-256 line' holding four tests,
        using only the file's existing fixtures, helpers, mocks and constants (PDF_BUTTON, HTML_BUTTON, BLOCKED, SLOW
        if needed):
        a. draftRecord(): after renderPage, the "Validation record" section's text contains 'force-iso-7500-1-rev3_v2';
           a button 'Add deviation' exists; no button has the text PDF_BUTTON or HTML_BUTTON; no element
           [aria-label="Verification Report"]; no [data-testid="report-fingerprint"]; document.body.textContent contains
           neither 'SHA-256 of the full-results file' nor BLOCKED.
        b. signedRecord(): the same absence checks; the text 'Signed. A signed validation record is never changed or
           deleted.' is shown.
        c. { ...draftRecord(), snapshotJson: '[]' }: the page renders (the "Validation record" section contains the id);
           no [role="alert"] whose text starts with 'The fingerprint cannot be computed'.
        d. draftRecord(): after renderPage and one `await new Promise((r) => setTimeout(r, 50))`, hoisted.buildPdf and
           hoisted.getCompanyInfo were never called, and `blobs` and `downloads` are empty.
      - Everything else in the file (mocks, fixtures, helpers, beforeEach / afterEach, unused constants such as
        DRAFT_SHA256, SIGNED_SHA256, fingerprintShown, blockedShown, readBlob) stays as it is.
  3b. phase80dPlatformValidationField.test.tsx, the test at :618 only:
      - :619 title: replace 'an unsaved edit blocks Sign and both downloads with their sentences; Discard brings back the
        saved value' with 'an unsaved edit blocks Sign with its sentence; Discard brings back the saved value'.
      - Delete the lines :622, :624, :625, :633, :634, :635, :641, :642 (the waitFor on the fingerprint and every line
        that names PDF_BUTTON, HTML_BUTTON or DOWNLOADS_BLOCKED). Every other line of the test stays.
      - The constants and helpers at :533-534 and :544-546 stay (unused). No other line of this file changes.
Report each change as a diff taken against a copy made BEFORE the edit (the files are untracked, git diff shows nothing).

## Task 4 — Final checks
    npx vitest run --reporter=dot    (whole suite — always)
    npx tsc --noEmit                 (always)
    npm run build                    (REQUIRED — an existing source file is edited and a deploy follows)
Read only each run's summary: test files / tests / failed, and the exit code. Expected, if the baseline equals 80J2's
final: 324 files and 5902 tests (5907 − 9 removed + 4 new). If anything fails, list the failing files, run each alone
once, and report both results. Do not change them.
Then check the build output (PowerShell, in the project folder):
    Get-ChildItem dist\assets -Filter "verificationReportPdf-*"            -> must list nothing
    Get-ChildItem dist\assets -Filter "verificationReportDownload-*"       -> must list one file (80J2, stays)
    Select-String -Path dist\assets\*.js -SimpleMatch -List -Pattern "Full comparison results",
      "Download Verification Report (PDF)", "SHA-256 of the full-results file"   -> must find nothing
    Get-ChildItem dist\assets -Filter "TemplateValidationPage-*"           -> the old page's chunk still exists
Show the output. If any check fails: STOP and report; do not change other files to make it pass.

## Task 5 — Report
Write docs/PHASE_80J3_RESULT.md containing:
  1. Pre-work output with HEAD and full paths; whether a dev server ran and from where.
  2. Baseline: counts, failures and their alone-runs.
  3. Task 1 gate output.
  4. Task 2: the line count, the search output, and the diff of the page against the copy made before the edit.
  5. Task 3: the diffs of the two test files, and the names of the four new tests.
  6. Final counts, tsc exit code, build exit code, and the dist checks of Task 4 with their output.
  7. Files newer than this prompt outside docs/ (command and output): exactly the page and the two test files.
  8. Every place this prompt was wrong, and every choice it did not decide.

## Constraints
  - Touch ONLY: src/pages/TemplateValidationPage.tsx; src/services/__tests__/phase80bReportDownloads.test.tsx;
    src/services/__tests__/phase80dPlatformValidationField.test.tsx; docs/PHASE_80J3_RESULT.md (new).
    Anything else, stop and ask.
  - Do NOT delete any file or folder. src/services/validationReport/ and every other test file stay exactly as they are.
  - Do NOT modify any other existing test, and in the two named files nothing beyond Task 3. Do not add .skip / .only.
  - Do NOT change anything else on the old page (V122): deviations, Platform Validation Report, signing, correction,
    run, delete stay as they are.
  - Do NOT touch firestore.rules, storage.rules, firestore.indexes.json, any Template Verification file (80F-80J2).
  - Do NOT add dependencies. Do not commit, push or deploy. Do not touch the worktree
    .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80J3_RESULT.md` shows the pre-work, the baseline, the gate passing, only the three named files changed
   (plus the RESULT), the page at 1362 lines with no download code left, final tests with no failure other than a known
   flaky test that passes alone, tsc 0, build 0, and the dist checks: no `verificationReportPdf-*` file and none of the
   three texts in `dist/assets`. The planner VERIFY passes.
2. Owner check on the dev server (`npm run dev`, then `http://localhost:5173`): Recorder Templates → the Force row →
   **Validation**. The signed v2 record shows its header, results, trace and signature; there is no "Download
   Verification Report (PDF)", no "Download full results (HTML)" and no "SHA-256 of the full-results file" line; the
   other buttons are where they were. Nothing is clicked that writes.
3. Before the deploy (V123): the owner has downloaded the PDF and HTML of the signed Force v2 record from the LIVE site
   (https://scs-lims.web.app, same path), copied the SHA-256 shown there, and put both files in `docs/`; the planner has
   checked that the HTML's SHA-256 equals the one shown and that the PDF prints the same value. The owner then keeps the
   two files where he chooses.
4. Deploy (V124): the owner commits first if he wants to (his choice), then runs `firebase deploy --only hosting` in the
   project folder. The predeploy runs the whole suite first: if it stops on one of the known flaky tests, run the same
   command once more; if it stops again, or on any other test, stop and send the output to the planner. After the deploy,
   on https://scs-lims.web.app (press Ctrl+F5 once first): the old Validation page of Force shows the v2 record with no
   download buttons and no SHA-256 line, and the **Verification** button of Force opens the Template Verification page
   (look only; do not create a draft). Then the owner closes 80J3.
