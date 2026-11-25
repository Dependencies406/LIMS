# Phase 80E — Verification Report and full-results HTML an assessor can read, Thai tone marks in the PDF

## Model and effort
**Claude Opus 5.5 · Effort: Maximum**
The hard parts are drawing, not wording: jsPDF does no Thai mark placement and the font has no superscript minus,
so both the raised tone marks (R68) and the "× 10⁻ⁿ" numbers (R60) must be drawn by our own code, inside tables
that autoTable lays out. The failure mode is silent (a report that looks right on screen but prints overlapped
marks, a wrong group count, or a "largest difference" that is not the engine's). Task 1 proves the drawing and the
new content facts before any section is rebuilt. STOP rather than work around it if: a key in the fixture has no
readable name in the snapshot; the per-group largest difference does not equal the stored worst value exactly; the
raised-mark glyphs cannot be shown to be drawn; or a test outside the R67 permission below would have to change.

## Context for a fresh session
Governing: `docs/adr/ADR-018-recorder-template-validation.md` (D1, D5, D6, D11); owner rulings R57-R68 in
`docs/PHASE_80D_STATUS.md` lines 98-158 (read them — they are the specification of this phase);
`docs/completed/PHASE_80A_RESULT.md` §5-§8 and `docs/completed/PHASE_80B_RESULT.md` §5-§6 (what exists now);
`docs/completed/PHASE_80C_RESULT.md` (part of work), `docs/completed/PHASE_80D_RESULT.md` (Platform field).
Baseline after 80D: 295 files / 5257 tests, 0 failed, tsc exit 0 (80D RESULT §2). Branch `feature/trace-ui`.

Verified facts (planner read them on the owner's PC, 2026-11-12):
- `src/services/validationReport/` holds `reportLabels.ts` (119 lines), `pdfLabels.ts` (25), `reportContent.ts` (407),
  `fullResultsHtml.ts` (445), `verificationReportPdf.ts` (678). Callers outside it: `src/pages/TemplateValidationPage.tsx:41`
  (`buildFullResultsFile`) and `:528` (dynamic import of the PDF builder); tests `phase80aReportContentHtml.test.ts`,
  `phase80bVerificationReportPdf.test.ts`, `phase80bVerificationReportPdfReal.test.ts`, `phase80bReportDownloads.test.tsx`,
  `phase80dPlatformValidationField.test.tsx:89` (all in `src/services/__tests__/`).
- `ReportRecord` (`reportContent.ts:116-130`) has no `platformValidationReport`; the field is
  `ValidationDossier.platformValidationReport?: string | null` (`src/types/validationDossier.ts:76`).
- Line keys: column `${sectionId}_${columnId}` (e.g. `M_U`), summary = `SummaryField.id` (e.g. `FN`), text = report
  block id (e.g. `DOVERALL`) (`referenceCaseComparison.ts:104-116`). Readable names live in the stored snapshot:
  `RecordSection` (`types/index.ts:975-981`, `columns[].label`), `SummaryField.label` (:984-), `ReportBlock` (:1051-,
  `kind` 'text' at :1061, `label`). Part of work: `RecordColumn.partOfWork?` (:733), values (:737)
  `'calibrationResults' | 'uncertaintyBudget' | 'helperValues'`, absent = not split.
- Calibration point: in the Force fixture the first column of section M is `PT` "Cal. point"
  (`src/services/__tests__/fixtures/forceIso7500Template.ts:164`). Case no. 1 input rows hold `M_PT` 0, 2, 5, 10, 15, 20,
  25, 30, 40, 50 per direction (`src/services/referenceCases/forceIso7500Rev3Case1.ts:182-290`, `:312-420`), `reportUnit`
  "kN" for both directions (:301, :431). 80A's worst = C, printed row 9, `M_U` = the 40 kN point.
- Exact comparisons: `ExpectedValue.exact?: true` (`referenceCaseComparison.ts:62-71`; 60 occurrences in case no. 1).
  The engine's worst is "among stored numbers compared with the tolerance" (:131-132).
- Fonts `public/fonts/Sarabun-Regular.ttf` (SHA-256 226D4F368FBC0457990DDEF2692679BADFD2C1A4E89E5AC4D43C10BA7743B2F1)
  and `Sarabun-Bold.ttf` (D38308CA27D067B9A1B79006337C1F9A66C29AA016D96A9D88D3801DA7FA83B9), read by the planner with
  fontTools: each has the raised tone marks `uni0E48.small`, `uni0E49.small`, `uni0E4A.small`, `uni0E4B.small`,
  `uni0E4C.small` = glyph ids 736, 739, 742, 745, 747 in BOTH files (normal marks 735…746). `uni0E48` sits at
  y 689-903 and `uni0E35` (sara ii) at 662-952 — they overlap; `uni0E48.small` sits at 1007-1200. Advance width 0 for
  `uni0E48` and `uni0E48.small` (others unverified — confirm). The font's GSUB `ccmp` picks `.small` after an upper
  vowel; jsPDF 4.2.1 does not apply GSUB/GPOS, it maps a character to a glyph only through
  `font.metadata.cmap.unicode.codeMap` (`node_modules/jspdf/dist/jspdf.es.js:22049`, `characterToGlyph` :22841).
- The fonts have `×` (U+00D7), `−` (U+2212) and superscript digits U+2070, U+00B9, U+00B2, U+00B3, U+2074-2079, but
  **no superscript minus U+207B** (planner, fontTools). So "10⁻¹¹" cannot be written as plain text in this PDF.
- PDF builder anchors: `wrapPdfText` :107; `paragraph` :356; `table` :380 (pre-wraps every cell, then autoTable);
  `keyValue` :435; `caseSection` :443-574; top of the flow :576-616; deviations :618; whereEvidence :630;
  signature :634-666; header/footer/watermark pass :668-675. `registerThaiFont` `src/services/thaiPdfFontService.ts:96`.
- HTML anchors: `recordBlock` :142; `lineCells` :180; `LINE_HEADERS` :193; `caseBlock` :204-342 (all lines per
  direction with `data-line` at :326-329).
- `phase80aReportContentHtml.test.ts:96` locks `REPORT_LABELS` at 69 keys. HTML SHA-256 constants:
  `phase80bVerificationReportPdf.test.ts:189-190`, `phase80bReportDownloads.test.tsx:130-131`,
  `phase80dPlatformValidationField.test.tsx:392`. PDF body-row counts: `phase80bVerificationReportPdf.test.ts:432-460`.

The problem: the owner (R57) found that the report reads like program output. An ISO/IEC 17025 assessor must see at
once which template version was checked, whether it passed, what was compared with what, and who signed. And a Thai
tone mark after an upper vowel is drawn on top of the vowel in the PDF (R68, e.g. "ที่", "ทั้ง").

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80E_PROMPT_REPORT_FOR_ASSESSOR.md — this file (the approved wording is in "Wording" below)
  - docs/PHASE_80D_STATUS.md lines 98-158 — rulings R57-R68, the specification
  - src/services/validationReport/*.ts — the five files you change
  - src/services/__tests__/phase80aReportContentHtml.test.ts, phase80bVerificationReportPdf.test.ts,
    phase80bVerificationReportPdfReal.test.ts — fixtures (versionDoc, draftRecord, signedRecord) and the locks you
    may update
  - src/types/validationDossier.ts:56-80; src/types/index.ts:726-737, 975-1000, 1051-1065 — the shapes you read
  - src/services/referenceCaseComparison.ts:60-136 — lines, not-checked, run
  - src/services/referenceCases/forceIso7500Rev3Case1.ts:177-301 — input rows and reportUnit (skim the shape only)
  - node_modules/jspdf/dist/jspdf.es.js around :22049 and :22841, and jspdf-autotable's hook docs in
    node_modules/jspdf-autotable — only as far as Task 1 needs
Do not survey anything else. This prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui. The worktree .claude/worktrees/phase-75-email-code-login-5aad3b is known; do not touch it.
Work only in C:\Users\seela\Desktop\LIMS-New. Never commit, never push, never use GitHub or a cloud copy.
Run the full suite (npx vitest run) and npx tsc --noEmit once BEFORE any change; record the counts.

## Task 1 — The gate: drawing and content facts. Nothing else starts until every check passes.
New test file src/services/__tests__/phase80eReportForAssessor.test.ts (a second file for the real-font checks if
the jsPDF mocking of the existing tests makes one file impossible). New code may be written for this task only as far
as the checks need (the helpers below); no section is rebuilt yet.

1a. Raised tone marks (R68). A helper in a NEW file src/services/validationReport/pdfThai.ts:
    - after registerThaiFont returns 'Sarabun', for the normal AND bold font of THIS pdf only, add to the parsed
      font's codeMap: U+F70A -> 736, U+F70B -> 739, U+F70C -> 742, U+F70D -> 745, U+F70E -> 747 (confirm each id is the
      `.small` glyph from inside the test, e.g. by its glyph height in the parsed font, or by name; if you cannot show
      it, STOP and report);
    - a text function: U+0E48..U+0E4C directly after U+0E31, U+0E34, U+0E35, U+0E36 or U+0E37 becomes U+F70A..U+F70E;
      nothing else changes; when the font is 'helvetica' (fallback) the text is returned unchanged;
    - applied as the LAST step before every string reaches the PDF (pdf.text and every table cell), after wrapping.
    Prove with the real font (as phase80bVerificationReportPdfReal does): a PDF holding "ที่ ทั้ง กี่ ปี้" draws
    glyph 736 for the mai ek of "ที่", 739 for the mai tho of "ทั้ง" and "ปี้"; "ก่อน" (no upper vowel) still draws 735;
    the width of "ที่" is unchanged by the mapping. Do NOT modify thaiPdfFontService.ts or any font file; other PDFs
    of the app are not touched.
1b. Scientific numbers (R60). A formatter: 3 significant figures for a difference ("8.93 × 10⁻¹¹"), and for a
    criterion the fewest digits up to 3 significant figures ("1 × 10⁻⁹"); 0 -> "0"; exponent 0 -> the mantissa alone.
    In the PDF the exponent (minus sign U+2212 and normal digits) is drawn as separate text at about 70 % size, raised
    about 0.35 em — never with U+207B (the font lacks it) and never as "e-11". This must work inside a paragraph and
    inside an autoTable cell (e.g. blank the cell's own text in a hook and draw the pre-wrapped lines yourself; the
    cell height must still come from the right number of lines). Prove: the PDF's text operations show "× 10" at the
    body size and "−11" (or "−9") at the smaller size with a higher baseline, in a paragraph and in a cell. In the HTML
    the same number is written with <sup>.
1c. Content facts on the 80A fixtures (versionDoc(2) + FORCE_ISO_7500_REV3_CASE_1), asserted:
    - every line key, worst key, not-checked key and case-note key resolves to a readable name in the snapshot
      (column label / summary label / text block label); an unknown key makes the content builder throw naming it;
    - the calibration point of C row 9 is "40 kN"; of T row 1 "0 kN" (point = value of the FIRST column, by order,
      of the FIRST section, by order, in the case's input row, then a space, then that direction's reportUnit;
      confirm in the fixture that this column is PT; a blank value prints the row as "แถว n / Row n");
    - each line's group: column -> its column's partOfWork, absent -> not split; summary -> Summary fields;
      text -> Report texts. On versionDoc(2) every column line is "not split";
    - the group counts (per group, per check, per direction) add up to the run's counts exactly;
    - the largest relative difference per group is the max of |actual − expected| / |expected| over lines with check
      'stored', both values numbers, expected ≠ 0, and the case's expected value NOT marked exact; the max over all
      groups equals run.worstRelativeDifference.value with === (8.928331263018902e-11). If not equal, STOP.
    - a copy of versionDoc(2) whose M columns are given parts (some calibrationResults, some uncertaintyBudget, some
      helperValues) yields those three groups and no "not split" group.
Show the gate output in the RESULT.

## Task 2 — Report content (reportContent.ts, reportLabels.ts)
Add to the content, computed once and used by both PDF and HTML: platformValidationReport (null when absent),
correction wording, per-case directions, calibration points per direction, the acceptance criteria numbers, per-line
readable name, point, group, exact flag and relative difference, the section-5 group table and the conclusion
(passed / total over all cases' lines). Keep every existing export working (TemplateValidationPage and the 80D test
use them). New labels: add the approved wording below to REPORT_LABELS (or PDF_LABELS where PDF-only); do not delete
or change any existing key or its text.

## Task 3 — The Verification Report PDF (verificationReportPdf.ts)
Keep the header, footer, watermark, wrapPdfText, paragraph, table and keyValue helpers (extend them for 1a/1b).
Replace the flow (:576-666, and caseSection :443-574) with the sections of R58, in this order, every heading
bilingual:
  Title (R47), then the identity line, bold:
    "{templateName} — เวอร์ชัน {v}, {ฉบับแรก | แก้ไขครั้งที่ {n−1}} / version {v}, {first issue | correction {n−1}} ({record id})"
    where n = correctionNo (1 = first issue; `_c2` = correction 1).
  1 Identification: Record id, Template, Template id, Version, Supersedes (only when not null), Reason for correction
    (only when correctionNo >= 2), Status, Created, Last updated, PDF generated. No createdBy / updatedBy.
  2 Conclusion: R63 wording exactly (pass or fail form, counts over all lines), then per case "What this case shows":
    the stored English, then the Thai when present (as now).
  3 Scope of the check, per case: Reference case = case title (case id in brackets); Source; Source note; Directions
    ("Tension (T), Compression (C)"); Calibration points (one list when every direction has the same points, else one
    line per direction); Acceptance criteria (approved wording, the case's tolerance numbers in × 10⁻ⁿ form).
  4 Platform Validation Report relied on: the stored value; signed with none -> "ไม่ได้ระบุ (ลงนามก่อนมีช่องนี้) / Not
    stated (signed before this field existed)" (R64, R72); draft with none -> "ยังไม่ได้กรอก / Not filled in yet".
  5 Results by part of work: table Part of work | How compared | one "pass / total" column per direction | Largest
    relative difference ("-" where there is none). One row per group and check present, groups in the order
    Calibration results, Uncertainty budget, Helper values, Not split into parts, Summary fields, Report texts.
  6 Failed items: "ไม่มี / None", or a table Item | Direction | Calibration point | Expected | Application |
    Relative difference | Note. Item = "{readable name} ({key})"; expected / actual as stored (String());
    point "-" for summary and text lines.
  7 Where LIMS deliberately differs from the source (existing label caseNotes): each note numbered, English as stored,
    with its places as Item | Direction | Calibration point.
  8 Deviations (as now). 9 Signature (as now).
  10 Attached file: the whereEvidence sentence; then the R62 text, Thai then English, with the SHA-256 printed once on
    its own bold line (one text() call, as now) where "{ค่า}" / "{value}" stands; the file name as given.
Remove from the PDF: the Not-checked table and every mention of what was not checked (R61); the old counts table,
the separate worst table, the page-1 SHA-256 block, raw "1e-9 / 1e-12". No bare code anywhere: every key printed as
"{readable name} ({key})", directions as "Label (id)".

## Task 4 — The full-results HTML (fullResultsHtml.ts) (R57, R65)
Keep the file's structure and every section it has now (including Not checked, counts, case inputs, snapshot), with
these changes only: every key printed as "{readable name} ({key})"; every row number of a column line replaced by its
calibration point; inside each direction's <details>, lines grouped by part of work (a sub-heading per group, the
order of Task 3 §5), then by calibration point in row order; columns Calibration point | Item | How compared |
Expected | Application | Relative difference | Outcome | Note (expected / actual in full digits as now, the
difference in × 10⁻ⁿ with <sup>, "-" where none). The data-line attribute's text stays exactly as now (one per line,
1116 on the fixture). Do NOT add the Platform field to the HTML (80D test :393-395 relies on that).

## Task 5 — Existing tests and the full run
R67 permission (owner): change existing 80A / 80B tests only where they lock the old report wording or structure;
plus the HTML SHA-256 constant at phase80dPlatformValidationField.test.tsx:392 (its value only — R56/R65 accepted that
every HTML's bytes change). Every changed line goes in the RESULT as a before/after diff with the reason. Any other
existing test that fails: STOP and report, do not change it. Then the full suite and tsc.

## Task 6 — Report
Write docs/PHASE_80E_RESULT.md containing:
  1. Pre-work output (full paths).
  2. Test counts and tsc: before, Task 1 gate, final (files / tests / failed).
  3. Every file created or changed, with line counts; confirm files newer than this prompt in src, public, functions,
     scripts and docs are exactly that list; thaiPdfFontService.ts and public/fonts unchanged (SHA-256 of both fonts).
  4. The Task 1 gate output (1a glyph ids drawn, 1b text operations, 1c numbers).
  5. The new draft and signed fixture HTML: size and SHA-256.
  6. Every changed line of an existing test, before/after, with the reason (Task 5).
  7. The draft fixture PDF's section 5 table and section 2 sentence as text, and the list of all new label texts
     exactly as coded (compare them character for character with "Wording" below and say so).
  8. Prompt errors found and choices this prompt did not decide.
  9. What the owner must check by eye (Done when).

## Constraints
  - Touch ONLY: the five files in src/services/validationReport/, the new pdfThai.ts there, the new test file(s), the
    existing test lines allowed in Task 5, and docs/PHASE_80E_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests beyond Task 5's permission. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT modify thaiPdfFontService.ts, any font file, TemplateValidationPage.tsx, any
    service, rules or index file.
  - Do NOT change the comparison engine, the reference case, the 16 case notes, or any stored data.
  - Do NOT change any existing label's wording; the approved new wording is copied character for character.
  - Do NOT commit, push, deploy, or work in another worktree or a cloud/GitHub copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

### Wording (owner-approved 2026-11-12, copy character for character)
Section headings:
1 `ข้อมูลระบุ / Identification` · 2 `ผลสรุป / Conclusion` · 3 `ขอบเขตการตรวจ / Scope of the check` ·
4 `รายงาน Platform Validation ที่อ้างอิง / Platform Validation Report relied on` ·
5 `ผลแยกตามส่วนของงาน / Results by part of work` · 6 `รายการที่ไม่ผ่าน / Failed items` ·
7 existing `caseNotes` · 8 existing `deviations` · 9 existing `signature` · 10 `ไฟล์แนบ / Attached file`

Section 3 rows: `จุดสอบเทียบ / Calibration points`; `เกณฑ์ยอมรับ / Acceptance criteria` with text
- TH: `ค่าตัวเลข: ผ่านเมื่อต่างจากค่าอ้างอิงไม่เกิน {relative} ของค่านั้น หรือไม่เกิน {absolute}; ค่าที่ต้องตรงทุกหลัก (เช่น class, CMC): ต้องเท่ากัน; ข้อความที่แสดงในบันทึก: ต้องตรงทุกตัวอักษร`
- EN: `Numbers: pass when the difference from the reference value is not more than {relative} of the value, or not more than {absolute}; values compared exactly (e.g. class, CMC): must be equal; text shown in the record: must match character for character.`
  ({relative} = "1 × 10⁻⁹", {absolute} = "1 × 10⁻¹²" for case no. 1.)

Section 5: headers `ส่วนของงาน / Part of work`, `วิธีเทียบ / How compared`, existing `worst`; how compared:
`ค่าตัวเลข (ตามเกณฑ์ยอมรับ) / Numbers (within the acceptance criteria)`,
`ข้อความที่แสดงในบันทึก (ตรงทุกตัวอักษร) / Text shown in the record (character for character)`;
groups: `ผลการสอบเทียบ / Calibration results`, `Uncertainty budget`, `ค่าช่วยคำนวณ / Helper values`,
`ยังไม่แบ่งส่วน / Not split into parts`, `ค่าสรุป / Summary fields`, `ข้อความรายงาน / Report texts`.

Section 6 / HTML columns (planner wording): `รายการ / Item`, `จุดสอบเทียบ / Calibration point`,
`ผลต่างสัมพัทธ์ / Relative difference`; existing `direction`, `colExpected`, `colActual`, `colNote`, `colOutcome`.

Conclusion (R63):
- pass: `ผลการตรวจ: ผ่าน — แอปพลิเคชันให้ผลตรงกับค่าอ้างอิงทุกรายการที่ตรวจ ({ผ่าน} จาก {ทั้งหมด} รายการ) / Result: PASS — the application matched the reference values in every item checked ({passed} of {total}).`
- fail: `ผลการตรวจ: ไม่ผ่าน — {n} รายการไม่ตรงกับค่าอ้างอิง ดูหัวข้อ 6 / Result: FAIL — {n} items did not match the reference values; see section 6.`

Section 10 (R62):
- TH: `ไฟล์ {ชื่อไฟล์} เก็บผลการเปรียบเทียบครบทุกรายการ เปิดด้วยเว็บเบราว์เซอร์ได้โดยไม่ต้องเข้าสู่ระบบ ลายนิ้วมือของไฟล์ (SHA-256): {ค่า} ถ้าไฟล์ถูกแก้แม้เพียงตัวอักษรเดียว ลายนิ้วมือจะเปลี่ยน วิธีตรวจ: บน Windows เปิด PowerShell แล้วพิมพ์ Get-FileHash {ชื่อไฟล์} ค่าที่ได้ต้องตรงกับค่าข้างต้นและค่าที่แสดงในแอปพลิเคชัน`
- EN: `The file {name} holds every comparison result. It opens in a web browser without signing in. File fingerprint (SHA-256): {value}. If the file is changed by even one character, the fingerprint changes. To check: on Windows, open PowerShell and type Get-FileHash {name}; the value must equal the value above and the value shown in the application.`

Identity line pieces (owner ruling 2026-11-12, 2A): `ฉบับแรก / First issue`, `แก้ไขครั้งที่ {n} / Correction {n}`.
Section 4 draft value (planner): `ยังไม่ได้กรอก / Not filled in yet`.

## Done when
1. RESULT shows: Task 1 gate passed; full suite 0 failed and tsc exit 0; only the allowed test lines changed.
2. On the app (localhost or hosting), open the signed Force ISO 7500-1 Rev.3 v2 record, download the PDF and the HTML:
   - the PDF shows sections 1-10 in this order; the bold identity line reads
     "Force ISO 7500-1 Rev.3 — เวอร์ชัน 2, ฉบับแรก / version 2, first issue (force-iso-7500-1-rev3_v2)";
   - section 2: "ผลการตรวจ: ผ่าน … (1116 จาก 1116 รายการ)";
   - no code stands alone (every code is in brackets after a name); numbers like 8.93 × 10⁻¹¹ with a raised exponent;
   - no "Not checked" table and no mention of what was not checked;
   - section 4: "ไม่ได้ระบุ (ลงนามก่อนมีช่องนี้) / Not stated (signed before this field existed)";
   - section 5: the rows "ยังไม่แบ่งส่วน / Not split into parts", "ค่าสรุป / Summary fields", "ข้อความรายงาน / Report texts";
   - section 10: the SHA-256 equals the value on screen and the Get-FileHash of the downloaded HTML;
   - by eye: in "ที่" and "ทั้งบันทึก" the tone mark stands above the vowel, not on it.
3. The HTML opens in the browser; lines are grouped by part of work, then by calibration point ("40 kN"), with a
   relative difference column.
4. A draft on a template with parts showing the three parts is proven by the test (RESULT §4, 1c); no screen check.
