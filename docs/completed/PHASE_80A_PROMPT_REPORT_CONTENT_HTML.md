# Phase 80A — Report content and the full-results HTML file (no screen)

## Model and effort
**Claude Opus 5.5 · Effort: High**
New files only, over data shapes that are settled (Phases 78-79D). The hard part is silent: a wrong count, a lost
line or a mistranslated label would sit in audit evidence without any error. Task 1 is therefore a gate whose numbers
were measured independently by the planner (below), and the file must come out the same byte for byte every time,
because its SHA-256 becomes the record's fingerprint (owner rulings R48, R49). Stop, do not work around, if: a
measured number in this prompt does not match what the code gives; `globalThis.crypto.subtle` is not available in the
test run; or the bytes of two builds of the same record differ.

## Context for a fresh session
Governing documents: `docs/adr/ADR-018-recorder-template-validation.md` (D6, D11 and its amendments),
`docs/PHASE_79D_STATUS.md` (owner rulings R41-R50, section "Owner rulings for Phase 80"),
`docs/completed/PHASE_79D_RESULT.md` (baseline: 289 test files / 5182 tests, 0 failed, tsc exit 0; `:31`).

Phase 80 is split (R50): **80A (this phase)** = the report content, shared by the PDF and the HTML file, plus the
full-results HTML file and its SHA-256. Pure code and tests: no screen, no Firestore, no React, no PDF.
**80B (later)** = the PDF (prints this file's SHA-256), the download buttons, the fingerprint on screen.

Owner rulings that bind this phase (from `docs/PHASE_79D_STATUS.md`):
- R42: every heading, label and table header is printed "ไทย / English"; numbers, ids and codes once.
- R43: the R6 statement is printed in English as stored and in Thai (approved wording, below); the case's deviation
  notes are printed in English only, as stored.
- R44: a draft and a signed record both produce a file; a draft says "ร่าง / DRAFT" and "ยังไม่ได้ลงนาม / Not signed".
- R48 + owner answers of 2026-11-12: the HTML file holds all comparison lines, opens without logging in, and also
  holds the signature image, the template snapshot that was validated and the case's inputs/expected values.
- R49 + owner answers of 2026-11-12: ONE fingerprint only = the SHA-256 of the HTML file's exact bytes. The file is
  built the same byte for byte from the same record, so the PDF, the screen and `Get-FileHash` show the same value.

Verified facts (read by the planner on 2026-11-12, owner's PC, HEAD 4cf4cb4, branch `feature/trace-ui`):
- Stored record: `ValidationDossier` `src/types/validationDossier.ts:56-78`; `DossierCaseEvidence` :38-54
  (`sourceStatement` :48, `referenceCaseJson` :51, `runJson` :52); `DossierDeviation` :27-31 (`appliesTo` null = whole
  record); `DossierSignature` :34-36 extends `DigitalSignature` `src/types/index.ts:191-203` (`signatureData`,
  `signerName`, `signedDate: Date`, `signerPosition?`). `correctionReason?` :68 is optional in the type (undefined and
  null both mean none). `createdAt` / `updatedAt` are `Date`.
- Run shape: `ReferenceCase` `src/services/referenceCaseComparison.ts:82-102`, `ComparisonLine` :104-116,
  `NotCheckedEntry` :117-122, `ReferenceCaseRun` :123-136. `NotCheckedEntry.rows` and `ComparisonLine.row` are 0-based
  indices; the screen writes them 1-based ("row index + 1", `src/services/dossierView.ts:95-98`).
- `LEGACY_WORKBOOK_STATEMENT` `src/services/validationDossierBuild.ts:59-61`; `buildDossierEvidence` :91.
- Direction labels: `RecorderTemplate.directions?: TemplateDirection[]` `src/types/index.ts:1218`, `{ id, label }`
  :1114-1118. The snapshot is stored as text in `snapshotJson`.
- Test helpers to reuse: `versionDoc()` `src/services/__tests__/phase79aDossierStorage.test.ts:414-424` (copy it into
  the new test file; do not import from another test file); `FORCE_REV3_TEMPLATE`
  `src/services/__tests__/fixtures/forceIso7500Rev3Template.ts` (id `force-iso-7500-1-rev3`, directions
  `[{T, Tension}, {C, Compression}]`, version 0); `FORCE_ISO_7500_REV3_CASE_1`
  `src/services/referenceCases/forceIso7500Rev3Case1.ts:26`.
- Test environment is `node` (`vite.config.ts:16`). Node 22 has `globalThis.crypto.subtle` and `TextEncoder`
  (unverified inside vitest: Task 1 confirms).
- `src/services/validationReport/` does not exist. No `PHASE_80*` file exists in `docs/`.

Planner measurement (2026-11-12; `runReferenceCase({...FORCE_REV3_TEMPLATE, version: 2}, FORCE_ISO_7500_REV3_CASE_1)`,
bundled with esbuild outside the repo; the repo was not touched):
- 1116 lines. Per direction (T and C each): column/stored 400, column/reported 120, summary/stored 6,
  text/reported 32 = 558. Stored checks per direction 406, reported 152. Counts: stored 812 pass / 0 fail, reported
  304 pass / 0 fail; `passed` true.
- notChecked: 10 entries: per direction, columns `M_CLSN`, `M_B20`, `M_NA`, `M_PTNZ` (rows 0-9 each) and summary `CLSN`.
- worstRelativeDifference: `8.928331263018902e-11`, direction C, row 8 (0-based), key `M_U`.
- 32 lines carry `deviation`: 16 per direction (summary `LLV` + text blocks MODE, RANGE, ENV, RES, LLV, FN, RESID,
  DUNIT, DRES, DZ1, DZ2, DZ3, DF0CLS, DWORST, DOVERALL); 16 distinct texts; each text appears in both T and C;
  all 16 are ASCII.

The problem this phase fixes: a Template Validation Record exists only inside the app. ISO/IEC 17025 7.11.2 / 7.11.6
evidence for the audit file needs a document an assessor can read without logging in, in Thai and English, that
cannot be edited without it being detectable.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80A_PROMPT_REPORT_CONTENT_HTML.md — this file
  - src/types/validationDossier.ts:25-86 — the stored record (what you read)
  - src/services/referenceCaseComparison.ts:60-136 — ReferenceCase / ComparisonLine / NotCheckedEntry / ReferenceCaseRun
  - src/types/index.ts:191-203 and :1114-1118 — DigitalSignature, TemplateDirection
  - src/services/validationDossierBuild.ts:55-61 and :84-91 — LEGACY_WORKBOOK_STATEMENT, buildDossierEvidence signature
  - src/services/dossierView.ts:95-98 and :134-140 — the 1-based row convention and the JSON error style to follow
  - src/services/__tests__/phase79aDossierStorage.test.ts:410-432 — versionDoc() and how evidence is built in a test
Do not read or survey anything else. This prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at 4cf4cb4, two worktrees (the main folder, and .claude/worktrees/phase-75-email-code-login-5aad3b,
which must not be touched or pruned). Then run the full suite once (npx vitest run) and npx tsc --noEmit, and record
the counts as the baseline (expected 289 files / 5182 tests, 0 failed, tsc exit 0). If they differ, report and continue.

## Files — create these, nothing else
  - src/services/validationReport/reportLabels.ts
  - src/services/validationReport/reportContent.ts
  - src/services/validationReport/fullResultsHtml.ts
  - src/services/__tests__/phase80aReportContentHtml.test.ts
  - docs/PHASE_80A_RESULT.md
No existing file is edited. The new source files may import (read only): ../../types/validationDossier,
../../types (RecorderTemplate, TemplateDirection), ../referenceCaseComparison (types only), ../validationDossierBuild
(LEGACY_WORKBOOK_STATEMENT only). No React, no Firebase, no jsPDF.

## Task 1 — GATE: labels and report content (nothing else starts until this passes)

1a. reportLabels.ts exports:
  - REPORT_TITLE = { th: 'รายงานผลการตรวจสอบความใช้ได้ของเทมเพลต', en: 'Template Validation Record — Verification Report' } (R47)
  - LEGACY_WORKBOOK_STATEMENT_TH = 'กรณีนี้มาจาก workbook เดิม แสดงเพียงว่าแอปพลิเคชันคำนวณได้ผลตรงกับ workbook นั้น แต่ไม่ได้แสดงว่า workbook นั้นถูกต้อง (ADR-018 D6, ข้อวินิจฉัยของเจ้าของระบบ R6)' (R43, character for character)
  - REPORT_LABELS: Record<key, { th: string; en: string }> with exactly these entries (owner-approved wording;
    copy character for character):
      subtitleFullResults  ผลการเปรียบเทียบฉบับเต็ม / Full comparison results
      recordId             เลขที่บันทึก / Record id
      template             เทมเพลต / Template
      templateId           รหัสเทมเพลต / Template id
      version              เวอร์ชัน / Version
      correctionNo         ครั้งที่แก้ไข / Correction no.
      supersedes           แทนที่ฉบับ / Supersedes
      correctionReason     เหตุผลการแก้ไข / Reason for correction
      status               สถานะ / Status
      statusDraft          ร่าง / Draft
      statusSigned         ลงนามแล้ว / Signed
      createdAt            สร้างเมื่อ / Created
      createdBy            สร้างโดย (uid) / Created by (uid)
      updatedAt            แก้ไขล่าสุดเมื่อ / Last updated
      updatedBy            แก้ไขล่าสุดโดย (uid) / Last updated by (uid)
      referenceCase        กรณีอ้างอิง / Reference case
      source               แหล่งที่มา / Source
      sourceNote           หมายเหตุแหล่งที่มา / Source note
      sourceStatement      ข้อจำกัดของหลักฐาน / What this case shows
      tolerance            เกณฑ์ยอมรับ (สัมพัทธ์ / สัมบูรณ์) / Tolerance (relative / absolute)
      result               ผล / Result
      pass                 ผ่าน / Pass
      fail                 ไม่ผ่าน / Fail
      direction            ทิศทาง / Direction
      storedCheck          ค่าที่เก็บ (เทียบด้วยเกณฑ์ยอมรับ) / Stored values (within tolerance)
      reportedCheck        ข้อความที่พิมพ์ (เทียบตรงทุกตัวอักษร) / Printed text (character for character)
      total                รวม / Total
      worst                ผลต่างสัมพัทธ์มากที่สุด / Largest relative difference
      failedLines          บรรทัดที่ไม่ผ่าน / Failed lines
      none                 ไม่มี / None
      notChecked           รายการที่ไม่ได้ตรวจ / Not checked
      rows                 แถว / Rows
      caseNotes            จุดที่ LIMS ต่างจากแหล่งที่มาโดยเจตนา / Where LIMS deliberately differs from the source
      appliesTo            ใช้กับ / Applies to
      wholeRecord          ทั้งบันทึก / Whole record
      deviations           ข้อเบี่ยงเบน / Deviations
      signature            การลงนาม / Signature
      signerName           ผู้ลงนาม / Signed by
      signerPosition       ตำแหน่ง / Position
      signedDate           วันที่ลงนาม / Date signed
      notSigned            ยังไม่ได้ลงนาม / Not signed
      draftBanner          ร่าง — ยังไม่ได้ลงนาม / DRAFT — Not signed
      signatureNotShown    ไม่แสดงภาพลายเซ็น (รูปแบบข้อมูลไม่ใช่ภาพ PNG/JPEG) / Signature image not shown (data is not a PNG/JPEG image)
      allLines             ผลการเปรียบเทียบทุกบรรทัด / All comparison lines
      colKind              ชนิด / Kind
      colRow               แถว / Row
      colKey               รายการ / Key
      colCheck             การตรวจ / Check
      colExpected          ค่าที่คาดหมาย / Expected
      colActual            ค่าจากแอปพลิเคชัน / Application
      colOutcome           ผล / Outcome
      colNote              หมายเหตุ / Note
      kindColumn           คอลัมน์ / Column
      kindSummary          สรุป / Summary
      kindText             ข้อความรายงาน / Report text
      checkStored          ค่าที่เก็บ / Stored
      checkReported        ข้อความที่พิมพ์ / Printed
      defectCalculation    การคำนวณ / Calculation
      defectReportedText   ข้อความที่พิมพ์ / Printed text
      noValue              ไม่มีค่า / No value
      sourceLegacyWorkbook workbook เดิม / Legacy workbook
      sourceHandCalc       คำนวณด้วยมือ / Hand calculation
      sourcePublished      ตัวอย่างที่เผยแพร่ / Published example
      sourcePtIlc          PT/ILC / PT/ILC
      whereEvidence        ผลทุกบรรทัดและ Calculation Trace เก็บอยู่ในแอปพลิเคชัน ภายใต้เลขที่บันทึกข้างต้น / Every line and the Calculation Traces are held in the application under the record id above.
      noTraceInFile        ไฟล์นี้ไม่มี Calculation Trace ซึ่งดูได้ในแอปพลิเคชัน / This file does not contain the Calculation Traces; they are in the application.
      fingerprintNote      ค่า SHA-256 ของไฟล์นี้พิมพ์อยู่ใน Verification Report PDF และแสดงในแอปพลิเคชัน ไฟล์ที่ถูกแก้ไขจะได้ค่าไม่ตรงกัน ตรวจได้ด้วย PowerShell: Get-FileHash <ชื่อไฟล์> / The SHA-256 of this file is printed in the Verification Report PDF and shown in the application; an edited file gives a different value. Check with PowerShell: Get-FileHash <file name>
      caseInputs           ข้อมูลนำเข้าและค่าที่คาดหมายของกรณี (JSON ตามที่เก็บ) / Case inputs and expected values (JSON as stored)
      snapshot             เทมเพลตเวอร์ชันที่ถูกตรวจ (JSON ตามที่เก็บ) / Template version validated (JSON as stored)
  - bilingual(label): string = `${th} / ${en}`.

1b. reportContent.ts exports the type ValidationReportContent and
  buildValidationReportContent(dossier: ValidationDossier): ValidationReportContent — pure, synchronous:
  - record: id, templateId, templateName, version, correctionNo, supersedes, correctionReason (undefined -> null),
    status, createdAt / updatedAt as text (format in 1c), createdBy / updatedBy uids, deviations in stored order.
  - signature: null for none; else signerName, signerPosition (missing -> ''), signedDate as text, signedByUid,
    signatureImage = signatureData only if it matches /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/, else null.
  - directions: from the snapshot's `directions` (parse snapshotJson; label by id). A direction id used by a line but
    absent from the snapshot uses its id as label. Order: snapshot order, then ids in first-appearance order.
  - cases, in dossier.cases order, each with: caseId, caseTitle, source, sourceNote (from referenceCaseJson),
    tolerance, sourceStatement (stored, English) and sourceStatementTh (= LEGACY_WORKBOOK_STATEMENT_TH only when the
    stored sourceStatement equals LEGACY_WORKBOOK_STATEMENT exactly; otherwise null), passed, counts, worst (its row
    turned 1-based; null stays null),
    perDirection [{ directionId, label, storedPass, storedFail, reportedPass, reportedFail, total }] counted from the
    run's lines, failedLines (all lines with outcome 'fail', in run order), notChecked (as stored, rows turned 1-based),
    caseNotes [{ text, appliesTo: Array<{ direction, kind, key, row (1-based or null) }> }] = the distinct `deviation`
    texts of the lines in first-appearance order, lines (all lines, run order, for the HTML only; every row shown
    1-based wherever it is printed), referenceCaseJson
    (the stored text, verbatim).
  - snapshotJson: the stored text, verbatim.
  - Refusals (throw an Error naming the record id and what, in the style of dossierView.ts:134-140; never guess):
    a JSON text that does not parse; per-direction sums that do not equal run.counts (stored pass/fail, reported
    pass/fail); a line whose `check` is neither 'stored' nor 'reported'.

1c. Dates: one function, `formatBangkok(date: Date): string` = 'YYYY-MM-DD HH:mm:ss (UTC+07:00)', computed from
  date.getTime() + 7 h with getUTC* (Thailand has no daylight saving). Numbers: String(n). Strings: verbatim.
  null actual -> REPORT_LABELS.noValue. In ALL new source files: no toLocale*, no Intl, no Date.now(), no new Date()
  without an argument, no Math.random().

1d. Tests (in phase80aReportContentHtml.test.ts). Build the record from
  buildDossierEvidence(versionDoc(2), [FORCE_ISO_7500_REV3_CASE_1]) plus fixed fields (id
  'force-iso-7500-1-rev3_v2', correctionNo 1, supersedes null, status 'draft', fixed createdAt / updatedAt, uids,
  deviations [], signature null), and a signed copy of it (a short valid PNG data URL, signerName, signerPosition,
  signedDate fixed). Assert at least:
  - perDirection T and C each: storedPass 406, storedFail 0, reportedPass 152, reportedFail 0, total 558; labels
    'Tension', 'Compression'; sums = counts 812 / 0 / 304 / 0; lines 1116.
  - notChecked 10 entries; column entries have rows [1..10].
  - failedLines []; worst value 8.928331263018902e-11, direction 'C', row 9 (1-based; the run stores 8), key 'M_U'.
  - caseNotes: 16 entries, each with appliesTo covering both 'T' and 'C'.
  - sourceStatement === LEGACY_WORKBOOK_STATEMENT; sourceStatementTh === LEGACY_WORKBOOK_STATEMENT_TH.
  - A run altered in the test so one stored line fails (outcome 'fail', counts adjusted) -> it appears in failedLines;
    counts left unadjusted -> the refusal fires.
  - formatBangkok(new Date('2026-11-11T17:30:05.000Z')) === '2026-11-12 00:30:05 (UTC+07:00)'.
  - correctionReason undefined -> null; a non-image signatureData -> signatureImage null.
  Also confirm, and report, that globalThis.crypto.subtle exists in this test environment.

GATE: run this test file and npx tsc --noEmit. Both pass -> continue. Otherwise stop and report.

## Task 2 — fullResultsHtml.ts

  - export function buildFullResultsHtml(content: ValidationReportContent): string — one complete document:
    <!DOCTYPE html>, <html lang="th">, <meta charset="utf-8">, a <title> built from REPORT_TITLE, one inline <style>
    (font-family "Sarabun", "Leelawadee UI", Tahoma, sans-serif; A4-friendly widths; a print stylesheet is welcome).
    No <script>, no event-handler attributes, no external URL of any kind (no http:, https:, //, @import, link
    rel=stylesheet). Every text and attribute value goes through one escape function (& < > " ').
    Line endings '\n' only.
  - Order: h1 REPORT_TITLE (bilingual) and subtitleFullResults; for a draft, the draftBanner at the top and a CSS
    watermark; the record block (labels from 1a; correctionReason shown only when correctionNo >= 2, 'none' when
    null); fingerprintNote and noTraceInFile; per case: title, source (mapped label), sourceNote, tolerance,
    sourceStatement (English, then Thai when present), perDirection table, worst, failedLines (or 'none'),
    notChecked, caseNotes (English text + where it applies), allLines inside <details> per direction (one <tr> per
    line with data-line="<direction>|<kind>|<key>|<row 1-based or ->|<check>"; columns colKind..colNote; colNote = the line's
    deviation, then defectClass + detail for a failed line), caseInputs inside <details> (<pre>, the stored JSON text
    verbatim, escaped); the record's deviations (appliesTo null -> wholeRecord); the snapshot inside <details>; the
    signature block (signer name, position, date, <img> from signatureImage, or signatureNotShown; for no signature:
    notSigned). No generation time. No company information. No names other than the stored signerName.
  - export async function sha256Hex(bytes: Uint8Array): Promise<string> — globalThis.crypto.subtle.digest('SHA-256'),
    64 UPPERCASE hex characters (Get-FileHash prints uppercase).
  - export async function buildFullResultsFile(dossier: ValidationDossier):
      Promise<{ fileName: string; bytes: Uint8Array; sha256: string; content: ValidationReportContent }>
    bytes = new TextEncoder().encode(html) (UTF-8, no BOM); sha256 = sha256Hex(bytes);
    fileName = `${dossier.id}_full-results.html`. Phase 80B will download exactly these bytes and print this sha256.

## Task 3 — tests for the HTML file (same test file)
  At least:
  - draft record: exactly 1116 occurrences of 'data-line="'; 10 not-checked rows; the 16 case-note texts (escaped);
    LEGACY_WORKBOOK_STATEMENT and LEGACY_WORKBOOK_STATEMENT_TH present; bilingual(REPORT_TITLE) present; every
    REPORT_LABELS entry used by the draft layout appears as bilingual(label) (list them in the test); draftBanner present.
  - signed record: no draftBanner; signerName, signerPosition, formatted signedDate and the <img> present.
  - no '<script', no 'http:', no 'https:', no ' on' event attribute pattern /\son[a-z]+=/i, no '@import'.
  - a deviation text '<b>A & "B"</b>' and a correctionReason with '<' appear escaped, never raw.
  - determinism: two builds of the same record give identical bytes and the same sha256; a build with
    process.env.TZ = 'America/New_York' and one with 'Asia/Bangkok' give identical bytes (restore TZ after);
    changing one byte of the output gives a different sha256.
  - sha256Hex equals node:crypto createHash('sha256').update(bytes).digest('hex').toUpperCase()
    (node:crypto is allowed in the TEST file only).
  - fileName === 'force-iso-7500-1-rev3_v2_full-results.html'.
  Write the draft file's bytes to no path on disk. Report its size in bytes and its sha256 in the RESULT
  (from a test log line or a one-off run).

## Task 4 — full checks
  npx vitest run (whole suite) and npx tsc --noEmit. Expected: 290 files, 5182 + (the new tests) tests, 0 failed,
  tsc exit 0. If an unrelated test fails, run it alone once and report both results (79C saw a timing flake in
  phase77WorkEntryPage.test.tsx); do not change it.

## Task 5 — Report
Write docs/PHASE_80A_RESULT.md containing:
  1. Pre-work output (branch, worktrees, status summary, node processes with full paths).
  2. Test counts: baseline, Task 1 gate, final (files / tests / failed / tsc exit).
  3. Every file created: path, lines, bytes. Confirmation that no existing file changed (git status before/after;
     git diff --stat must be identical to the baseline).
  4. Whether globalThis.crypto.subtle existed in the test run.
  5. The measured numbers from Task 1 next to this prompt's numbers (match / differ).
  6. For the draft fixture record: HTML size in bytes, its sha256, the number of data-line rows.
  7. The exported names and signatures of the three source files (for 80B).
  8. Anything in this prompt that turned out wrong, and any choice you made that this prompt did not decide.
  9. Open items for 80B.

## Constraints
  - Touch ONLY the files named above. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - No Firestore read or write, no deploy of any kind, no screen work, no PDF.
  - No toLocale*, Intl, Date.now(), argument-less new Date(), Math.random() in the new source files.
  - Copy the Thai and English wording of 1a exactly; do not improve it. If a label you need is missing, use the
    nearest one and list it in RESULT section 8.
  - Do not translate the stored English texts (case notes, sourceNote, deviations, correction reason).
  - Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80A_RESULT.md` shows: the pre-work; the Task 1 gate passed; final suite 290 files, 0 failed, and tsc
   exit 0; only the 5 named files are new and `git diff --stat` is unchanged from the baseline.
2. The RESULT's measured numbers match this prompt's: 1116 lines; per direction 406 / 0 stored and 152 / 0 reported;
   10 not checked; 16 case notes in both directions; worst 8.928331263018902e-11 (C, row 9 shown 1-based, M_U).
3. Two builds of the same record give the same bytes and SHA-256, also under a different time zone.
4. Planner VERIFY then rebuilds the HTML for the same fixture record outside the repo and compares its SHA-256 with
   the RESULT's value, reads the three source files against this prompt, and checks the Thai wording against 1a.
Nothing changes in the running app in this phase; there is no hand check on screen until 80B.
