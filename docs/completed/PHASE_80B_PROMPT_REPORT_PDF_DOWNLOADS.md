# Phase 80B — Verification Report PDF, the two download buttons, the fingerprint on screen

## Model and effort
**Claude Opus 5.5 · Effort: High**
One existing page with 88 existing tests (79B 37, 79C 26, 79D 25) is edited, and a PDF builder is added over the settled
content model of Phase 80A. The hard part is that the SHA-256 on screen, the SHA-256 printed in the PDF and the SHA-256 of
the downloaded HTML file must be one value from one stored record. A mismatch is silent unless a test proves it, so the
proof comes first (Task 1). STOP and report, do not work around, if: the 80A fixtures do not give the SHA-256 values below;
an existing test fails after your change and passed before it; you would need to edit a Phase 80A file, an existing test,
or any file not named in Constraints.

## Context for a fresh session
Governing: `docs/adr/ADR-018-recorder-template-validation.md` D11; `docs/PHASE_80A_STATUS.md` sections
"Owner rulings for Phase 80" (R41-R50) and "Owner rulings for 80B" (R51-R55); `docs/completed/PHASE_80A_RESULT.md`
§6 (fixture hashes), §7 (exported names), §8 (choices), §9 (carried to 80B).

Verified facts (read by the planner on the owner's PC, 2026-11-12):
- `buildFullResultsFile(dossier)` returns `{ fileName: \`${dossier.id}_full-results.html\`, bytes, sha256, content }`;
  `sha256` is 64 uppercase hex characters — `src/services/validationReport/fullResultsHtml.ts:419-424`, `:400`.
- `ValidationReportContent` and its parts — `src/services/validationReport/reportContent.ts:31-146`; `ReportSignature`
  holds `signedByUid` (:107-114) — R51: never printed; `signatureImage` is null unless the stored data is a PNG/JPEG
  base64 data URL (:148). `formatBangkok(date)` — :158, gives `YYYY-MM-DD HH:mm:ss (UTC+07:00)`.
- `REPORT_TITLE`, `LEGACY_WORKBOOK_STATEMENT_TH`, `REPORT_LABELS`, `bilingual()` — `reportLabels.ts` (bilingual :117).
  `REPORT_LABELS` is locked at 69 keys by `src/services/__tests__/phase80aReportContentHtml.test.ts:96`, so the new
  80B wording goes in a NEW file.
- Direction names in 80A: `Label (id)`, the id alone when label = id — `fullResultsHtml.ts:144-147` (private; repeat
  the rule, do not export it).
- `registerThaiFont(pdf)` returns the font family name, falls back to `'helvetica'` — `src/services/thaiPdfFontService.ts:96-111`;
  it fetches `/fonts/Sarabun-Regular.ttf` and `/fonts/Sarabun-Bold.ttf` (:26-31); the files are in `public/fonts/`.
- `getCompanyInfo()` — `src/services/companyInfoService.ts:43` (Firestore read; null when there is no company document).
- Pattern to COPY, not import (both private): `loadLogoBase64` `src/services/equipmentExportService.ts:54-66`; page header
  `drawPageFrame` :116-195 (the 80B header has NO form box, R45); jsPDF + autoTable + Thai font use :343.
- jsPDF mock pattern for tests: `src/services/__tests__/phase52aCompanyLogo.test.ts:28-57`.
- Lazy PDF pattern: `src/pages/equipment/UsageLogHistoryPage.tsx:84-90` (dynamic import on click); file download with
  `a.download`: same file :71-77.
- Page `src/pages/TemplateValidationPage.tsx` (1206 lines): `interface Loaded` :58; `BUTTON` :68; `dossierVersion` :182;
  `deviationsChanged` :199; `reasonChanged` :200; `<DossierSection>` used :569-612 with children, first child today is
  the correction-reason section :576; `function DossierSection` :628. The page is lazy-loaded (`src/App.tsx:41-42`).
- Page tests: `phase79bDossierScreen.test.tsx`, `phase79cDeviationsSigning.test.tsx`, `phase79dCorrections.test.tsx`, all
  `/** @vitest-environment jsdom */`; dossiers from `buildDossierEvidence` (79B :81-108); service spies 79B :428-432.
- vitest default environment `node` (`vite.config.ts:16`); `globalThis.crypto.subtle` present there (80A RESULT §4).
  **Unverified — Claude Code must confirm:** whether `crypto.subtle` exists under the jsdom environment.
- 80A fixtures: `versionDoc()` :28-38, `draftRecord()` :43-62, `signedRecord()` :68-81, `withRun()` :84-88, a failing-line
  record :176- and :385- in `phase80aReportContentHtml.test.ts`. Their SHA-256 (80A RESULT §6, confirmed by the planner's
  independent rebuild): draft **A4CA953EBAC232CD72F8504314C8B7CFC68B43D12AF3B447531E124764B0458D** (419,990 bytes),
  signed **605CA22D03656654D7D5A23B189DC2A2AFE43692E35FD71F0B91E3F2AF3743B9** (420,179 bytes).
- Expected baseline: 290 files / 5202 tests / 0 failed, tsc exit 0 (80A RESULT §2). A full-suite timing flake in
  `phase79dCorrections.test.tsx` 3c has been seen twice; if it fails in a full run, run that file alone and report both.

The problem: a Template Validation Record has no output that a reviewer or assessor can keep. 80A built the report content
and the full-results HTML; nothing on screen produces them, and the PDF does not exist.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80B_PROMPT_REPORT_PDF_DOWNLOADS.md — this file
  - docs/PHASE_80A_STATUS.md — ONLY the sections "Owner rulings for Phase 80" and "Owner rulings for 80B"
  - docs/completed/PHASE_80A_RESULT.md — §6 to §9 (fixture hashes, exported names, choices, open items)
  - src/services/validationReport/reportLabels.ts, reportContent.ts :1-160, fullResultsHtml.ts :140-160 and :395-424
    — the 80A model; read only, never edit
  - src/pages/TemplateValidationPage.tsx :1-215 and :560-690 — the page you edit
  - src/services/thaiPdfFontService.ts; src/services/equipmentExportService.ts :54-66, :116-195, :330-360 — patterns
  - src/services/__tests__/phase52aCompanyLogo.test.ts :15-70 — jsPDF mock pattern
  - src/services/__tests__/phase80aReportContentHtml.test.ts :1-90, :176-200, :385-400 — fixtures to copy
  - src/services/__tests__/phase79bDossierScreen.test.tsx :1-110 and :415-470 — page test pattern
Do not survey other files. This prompt gives the map; do not redraw it.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui, HEAD 4cf4cb4. Two worktrees are expected: the main folder and
.claude/worktrees/phase-75-email-code-login-5aad3b — do not touch the second one. Report the number of
`git status --short` entries (the planner counted 109) and the last line of `git diff --stat`
(planner: 30 files changed, 996 insertions(+), 466 deletions(-)).
Baseline BEFORE creating any file: `npx vitest run` (files / tests / failed) and `npx tsc --noEmit` (exit code).

## Task 1 — GATE: PDF builder + content proof. Nothing in Task 2 or 3 starts until this passes.

1a. NEW file src/services/validationReport/pdfLabels.ts — owner-approved wording (R55), character for character,
    as BilingualLabel (import the type from reportLabels.ts; do not edit that file):
      fullResultsFile:      th 'ไฟล์ผลการเปรียบเทียบฉบับเต็ม'                  en 'Full-results file'
      fullResultsSha256:    th 'ค่า SHA-256 ของไฟล์ผลการเปรียบเทียบฉบับเต็ม'       en 'SHA-256 of the full-results file'
      checkWithGetFileHash: th 'ตรวจไฟล์ได้ด้วย PowerShell: Get-FileHash <ชื่อไฟล์> ค่าที่ได้ต้องตรงกับค่าข้างต้นและค่าที่แสดงในแอปพลิเคชัน'
                            en 'Check the file with PowerShell: Get-FileHash <file name>; the value must equal the one above and the one shown in the application.'
      pdfGenerated:         th 'สร้าง PDF เมื่อ'                                  en 'PDF generated'
    and export function pdfPageLabel(n: number, total: number): string returning exactly
      `หน้า ${n} / ${total} · Page ${n} of ${total}`

1b. NEW file src/services/validationReport/verificationReportPdf.ts, exporting:
      interface VerificationReportCompany { name: string; address: string; logoDataUrl: string | null }
      async function loadVerificationReportCompany(): Promise<VerificationReportCompany>
        — getCompanyInfo(); name = companyName or ''; address = street, city, state, postalCode joined ', '
          (empty parts dropped, as equipmentExportService.ts :222-227); logo by a copy of loadLogoBase64, null on
          failure. No invented fallback name: an empty name prints nothing.
      function verificationReportFileName(recordId: string): string  → `${recordId}_verification-report.pdf`
      async function buildVerificationReportPdf(input: {
        content: ValidationReportContent;
        fullResults: { fileName: string; sha256: string };
        company: VerificationReportCompany;
        generatedAt: Date;
      }): Promise<Uint8Array>
    Rules: jsPDF A4 portrait + jspdf-autotable; the font from registerThaiFont for ALL text, autoTable included;
    no Date.now, no argument-less new Date, no toLocale*, no Intl inside this file (generatedAt is passed in;
    dates are printed with formatBangkok or as the content already holds them); headings and labels printed with
    bilingual() (R42); numbers, ids and codes printed once; NO uid anywhere (R51: not signedByUid, createdBy,
    updatedBy). Content, in this order (R41, R44-R47, R54):
      Every page: header = logo (when present), company name, address (R45; no form code, no document index);
        footer = pdfPageLabel(n, total); on a DRAFT only: the watermark bilingual(REPORT_LABELS.draftBanner),
        diagonal, light grey (as 80A choice 6).
      1. Title: bilingual(REPORT_TITLE).
      2. Record: recordId, template (templateName), templateId, version, correctionNo, supersedes (only when not
         null), correctionReason (only when correctionNo >= 2; stored text, or bilingual(none) when null), status
         (statusDraft / statusSigned), createdAt, updatedAt.
      3. fullResultsFile → fullResults.fileName; fullResultsSha256 → fullResults.sha256 exactly as given (one line,
         all 64 characters); then the checkWithGetFileHash sentence.
      4. pdfGenerated → formatBangkok(generatedAt).
      5. For each case, in content order: heading `${bilingual(referenceCase)}: ${caseId}`, then caseTitle; source
         (source label as 80A's map) and sourceNote; tolerance `${relative} / ${absolute}` with String(); result
         (pass / fail); the per-direction counts (all of storedPass, storedFail, reportedPass, reportedFail, total
         for every direction — layout your choice, report it); worst (value with String(), direction name, row or
         '-', key) or bilingual(none) when null; failed lines as a table (direction, kind, row, key, check,
         expected, actual, note) or bilingual(none) when there are none; not-checked entries as a table (direction,
         kind, key, rows joined ', ' or '-'); sourceStatement (English as stored) followed by sourceStatementTh when
         it is not null (R43); the case notes (English as stored, R43) each with its "applies to" places.
      6. Record deviations (heading deviations): each text with appliesTo, or wholeRecord; bilingual(none) when empty.
      7. The whereEvidence sentence.
      8. Signature: signed → the image when signatureImage is not null (format from the data-URL prefix), else the
         signatureNotShown sentence; signerName, signerPosition, signedDate. Draft → bilingual(notSigned).
    The 1116 lines and the traces are NOT printed (R41). Long text must stay inside the page width; Thai text often
    has no spaces — use autoTable cells or splitTextToSize and report how a long Thai text without spaces behaves.

1c. NEW test file src/services/__tests__/phase80bVerificationReportPdf.test.ts (environment node). Mock 'jspdf' and
    'jspdf-autotable' as phase52aCompanyLogo.test.ts:28-57 does, collecting every text() string, every autoTable
    head/body cell and every addImage call, per page; mock thaiPdfFontService (returns 'Sarabun'). COPY (do not
    import from a test file) versionDoc, draftRecord, signedRecord and withRun from phase80aReportContentHtml.test.ts.
    a. buildFullResultsFile(draftRecord()).sha256 === 'A4CA953EBAC232CD72F8504314C8B7CFC68B43D12AF3B447531E124764B0458D'
       and signedRecord() gives '605CA22D03656654D7D5A23B189DC2A2AFE43692E35FD71F0B91E3F2AF3743B9'. If not: STOP.
    b. Draft PDF (built from that file's content and sha256; generatedAt = 2026-11-12T05:00:00.000Z): the title;
       every record field of 1b.2; the file name; the sha256 exactly; the Get-FileHash sentence;
       '2026-11-12 12:00:00 (UTC+07:00)' next to pdfGenerated; for T and C: 406 / 0 stored, 152 / 0 reported, 558
       total; worst 8.928331263018902e-11, Compression (C), row 9, M_U; failed lines = bilingual(none); all 10
       not-checked entries; the R6 statement in English and Thai; all 16 case-note texts; deviations = none;
       whereEvidence; bilingual(notSigned); the watermark and the footer on EVERY page.
    c. Signed PDF: signer name 'Somchai Signer', 'Quality Manager', formatBangkok of the signed date, addImage called
       with the PNG data URL; no watermark, no notSigned.
    d. No collected string contains 'uid-admin' or 'uid-signer'.
    e. The 1116 lines are not printed: state the number of autoTable body rows you expect from the content (with the
       formula) and assert it; it must be far below 1116.
    f. A correction record (correctionNo 2, supersedes 'force-iso-7500-1-rev3_v2', a Thai correctionReason) prints
       both; a record with one failed line (built as the 80A test :176- / :385- does) prints that line in the failed
       table and result = fail.

1d. NEW test file src/services/__tests__/phase80bVerificationReportPdfReal.test.ts (environment node, NO jspdf mock):
    mock thaiPdfFontService so it registers the REAL public/fonts/Sarabun-Regular.ttf and Sarabun-Bold.ttf read with
    node:fs (base64), so Thai glyphs are really embedded. Build the draft and the signed PDF from the 80A fixtures:
    both outputs start with '%PDF-'; report their byte sizes and page counts.

Gate: both new test files pass and `npx tsc --noEmit` exits 0. Report the gate run. Then Task 2.

## Task 2 — The page: src/pages/TemplateValidationPage.tsx only
2a. Fingerprint. Whenever the shown record is loaded or reloaded (key on dossierVersion :182), compute
    buildFullResultsFile(dossier) from the STORED record (loaded.dossier — never the unsaved edited deviations).
    Hold the state: computing | { file } | { error }. A result that arrives for a record no longer shown is ignored.
    A failure must not break the page: show `The fingerprint cannot be computed: <message>` with role="alert" and
    leave everything else as it is today.
2b. A new section, passed as the FIRST child of <DossierSection> (before the correction-reason section :576), for a
    draft and for a signed record:
      - `SHA-256 of the full-results file: ` + the 64 characters (font-mono, selectable; data-testid="report-fingerprint"
        on the value element)
      - button "Download Verification Report (PDF)" and button "Download full results (HTML)" (R52), style BUTTON
      - both disabled when: working; the fingerprint is not ready or failed; deviationsChanged (:199); reasonChanged
        (:200) (R53). When disabled because of unsaved changes, show exactly:
        "Save or discard the changes on this page first: the files are made from the stored validation record."
2c. HTML button: download exactly file.bytes under file.fileName (a Blob of that Uint8Array, a.download, then revoke
    the URL). No re-encoding, no BOM, no TextDecoder round trip.
2d. PDF button: import('../services/validationReport/verificationReportPdf') on click (as UsageLogHistoryPage.tsx:84);
    compute buildFullResultsFile(dossier) again from the stored record; if its sha256 differs from the value on screen,
    show an error toast and download nothing (a guard — it should never happen); otherwise
    loadVerificationReportCompany(), then buildVerificationReportPdf({ content: file.content, fullResults:
    { fileName: file.fileName, sha256: file.sha256 }, company, generatedAt: new Date() }), and download it under
    verificationReportFileName(dossier.id). Download only (R46): no window.open, no Storage, no Firestore write.
    On an error: toast, the buttons usable again.
2e. No role check is added: anyone who can open the page may download.
Do not change DossierSection's props, load(), any service, or any other component.

## Task 3 — Page test
NEW file src/services/__tests__/phase80bReportDownloads.test.tsx (/** @vitest-environment jsdom */), mocks and spies
as phase79bDossierScreen.test.tsx :1-110 and :415-470. Its first test logs and asserts whether
globalThis.crypto.subtle exists under jsdom. If it does not: this test file may install node:crypto's webcrypto on
globalThis for this file only; production code gets NO polyfill; report it.
  a. Shown record = the 80A draftRecord(): report-fingerprint shows A4CA953E...458D (all 64 characters).
  b. HTML button: the Blob captured from URL.createObjectURL has 419,990 bytes, its SHA-256 (node:crypto) is the same
     value, and the download name is force-iso-7500-1-rev3_v2_full-results.html.
  c. PDF button, with verificationReportPdf mocked (capture arguments) and getCompanyInfo mocked: fullResults.sha256 =
     the value on screen; content.record.id = the record id; download name
     force-iso-7500-1-rev3_v2_verification-report.pdf; generatedAt is a valid Date.
  d. A deviation added but not saved: both buttons disabled and the sentence shown; discard: enabled again. On a
     correction draft, an open reason edit disables them too.
  e. Shown record = signedRecord(): 605CA22D...43B9.
  f. A record the content builder refuses (e.g. snapshotJson '[]'): the fingerprint alert is shown, the rest of the
     page still renders, both buttons disabled.
Then the full suite and tsc.

## Task 4 — Report
Write docs/PHASE_80B_RESULT.md containing:
  1. Pre-work output (full paths, branch, HEAD, worktrees, node processes, status count, diff --stat last line).
  2. Test counts: baseline, Task 1 gate, final full run (files / tests / failed) and tsc exit codes.
  3. Every file created or changed, with lines and bytes; `git status --short` and `git diff --stat` before vs after.
  4. crypto.subtle under jsdom: present or not, and what the test file did about it.
  5. The PDF layout as built: section order, the per-direction counts layout, the expected autoTable row formula,
     page count and byte size of the draft and signed PDFs (1d), how a long Thai text without spaces wraps.
  6. Prompt errors found (any stated fact or line anchor that was wrong), and choices this prompt did not decide.
  7. Anything left for the owner's hand check.

## Constraints
  - Touch ONLY: NEW src/services/validationReport/pdfLabels.ts, NEW src/services/validationReport/verificationReportPdf.ts,
    the three NEW test files above, NEW docs/PHASE_80B_RESULT.md, and EDIT src/pages/TemplateValidationPage.tsx.
    Anything else, stop and ask.
  - Never edit the 80A files (reportLabels.ts, reportContent.ts, fullResultsHtml.ts and their test),
    equipmentExportService.ts, thaiPdfFontService.ts, companyInfoService.ts, the types, firestore.rules,
    firestore.indexes.json, storage rules, firebase.json, package.json or package-lock.json.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Use jspdf and jspdf-autotable as installed. Handsontable is not touched.
  - No commit, no deploy, no Firestore access.
  - No uid printed in the PDF (R51). The HTML bytes are downloaded exactly as built (R49).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
The owner checks, after deploying hosting (or on the dev server), on the Force ISO 7500-1 Rev.3 validation page whose
shown record is the signed `force-iso-7500-1-rev3_v2`:
a. The page shows "SHA-256 of the full-results file" with 64 characters, and the two buttons.
b. "Download full results (HTML)" → in PowerShell `Get-FileHash <downloaded file>` → the Hash equals the value on screen.
c. The HTML opens from the Downloads folder in Chrome or Edge with Thai text readable, the sections open and close, and
   Print preview works.
d. "Download Verification Report (PDF)" → Thai text readable; header with logo, company name and address; the title of
   R47; record identity, per-case summary, failed lines ("ไม่มี / None"), not-checked entries, the case notes, the R6
   statement in English and Thai, deviations, where the evidence is, the signature image with name and Position; the
   printed file name = the downloaded HTML's name; the printed SHA-256 = the screen = Get-FileHash; "PDF generated" with
   a time; page numbers; no uid anywhere.
e. RESULT: final full run 0 failed (or only the known 79D 3c flake, passing when run alone), tsc exit 0, only the
   allowed files touched, no existing test changed.
