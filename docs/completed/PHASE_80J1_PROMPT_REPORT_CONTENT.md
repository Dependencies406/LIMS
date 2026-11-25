# Phase 80J1 — Verification Report: content and HTML file (pure code)

## Model and effort
**Claude Opus 5.5 · Effort: High**
New pure code over settled modules, but the failure mode is silent: a wrong number, a wrong "agree", or an app value
printed for a step the preparer has not yet entered would go into a report an assessor relies on. The hard part is
Task 1 (the content must equal what the app already computes, and must hide what the screen hides). STOP, do not work
around, if: the content of any fixture's full record differs from `stepResults` for any step; any condition's text
cannot be printed so that it parses back to the same condition; the work seems to need an edit to an existing file.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md` sections "Owner rulings for 80J" (V105-V111), "V4 report draft" and "V4 draft —
owner review round 1" (V34-V46); the accepted layout `docs/V4_REPORT_DRAFT_FORCE_REV3.html`. Previous RESULT:
`docs/completed/PHASE_80I3C_RESULT.md` (final 319 files / 5824 tests, 0 failed, tsc 0, HEAD 4cf4cb4).

Verified facts (planner, read only, 2026-11-23):
- Record type `src/types/templateVerification.ts`: status :30; `VerificationSignature` :33-35; `TemplateVerification`
  :51-88 (snapshotJson, rangesJson, generatedReportJson, acceptanceCriterionJson, setsJson, setEdits, setsLockedAt/By,
  planJson (null before the lock), sampleConfirmedAt/By, calculatorUsed, platformValidationReport, preparedSignature,
  approvedSignature, conclusionJson, correctionNo, supersedes, correctionReason); `VerificationEvidence` :103-112;
  `HandEntry` :115-131; `CpConfirmation` :134-152; `VerificationConclusion` :154-163. No CP code is stored (V111: it is
  stored in 80J2; here it is an input).
- `DigitalSignature` `src/types/index.ts:192-204`; the drawing is `canvas.toDataURL('image/png')`
  (`src/components/SignatureCanvas.tsx:151`).
- `src/services/templateVerification/verificationRecord.ts`: `buildDraftContent` :195, `planFromSets` :341,
  `HandComparison` :385-392, `compareHandValue` :399, `latestEntries` :435, `latestConfirmations` :449,
  `conclusionOf` :468.
- `handEntryModel.ts`: `shownValue` :45-53 (12 significant digits, V73; text in double quotes); `stepCard` :145
  (refuses a step any earlier step of which has no hand value, V7); `StepResult` :200-209; `stepResults` :215 (a step
  with no entry is not returned, so its app value never leaves it, V52).
- `samplePlan.ts`: `StepRead` :80-89 (label null for a name that is not a column / summary, e.g. `STD_K4`);
  `StepAggregate` :91-96; `CandidateStep` :98-114 (outcomes = branch keys taken); `SampleStep` :116-124;
  `SamplePlan` :126-136 (`sets` = only sets with a step, `droppedSetIds`).
- `calculationInventory.ts`: `InventoryTernary` :36-42 (the condition's line / column); `InventoryItem` :52-74;
  `buildCalculationInventory` :131; readable form :208-229 (column / summary names -> `[label]` only).
- `cpConfirmationModel.ts` `decimalsText` :124-129. `reviewModel.ts` `storedConclusion` :318-328.
- `verificationScreenModel.ts`: `SetLeaf` :39-53 (`where` = readable place); `editableLeaves` :162 (every leaf of a
  set); `planStepRows` :296-306 (direction label, "Row n" / "Direction summary").
- `probedEvaluation.ts`: `branchKey` :193-195 (`${itemKey}#${ternaryIndex}:${outcome}`), `allBranchKeys` :198.
  `mockupGenerator.ts` `CoverageReport` :100-112.
- Formula module `src/modules/recorder/formula/`: `tokenize` lexer.ts:65; `parseExpression` parser.ts:299,
  `parseFunctionDefinition` :307; `TernaryNode` ast.ts:89-95, its position is its whenTrue's (parser.ts:84);
  `ResolveSource` evaluator.ts:216-227; `VariableDoc` variableDocs.ts:48 (`summary` is a bilingual sentence),
  `STD_DOCS` :184, `REPORT_DOCS` :193, `UUC_DOCS` :216, `ENV_PATTERN_DOCS` :269.
- The page names people with: display name, else first + last name, else e-mail, else the uid; '—' for null
  (`src/pages/TemplateVerificationPage.tsx:216-221`). The report receives this as a function.
- Test pattern for a stored record from the three fixtures: `src/services/__tests__/phase80hVerificationRecord.test.ts`
  :50-67 (FORCE_REV3_TEMPLATE / FORCE_RANGES 103 steps 57 items; CROSSHEAD_REV2_TEMPLATE / E2309_RANGES 77 / 46;
  CROSSHEAD_SPEED_CERT_TEMPLATE / E2658_RANGES 60 / 45) and :90-97 (buildDraftContent, then planFromSets on the
  stored snapshot, sets and report).
- Planner change list (`find -newer docs/completed/PHASE_80I3C_RESULT.md`, outside docs/, dist/, node_modules/, .git/):
  empty. `git status --short` 218 lines.

The problem: no report exists for the new verification records. Rulings: V105 an HTML file the user prints from
Chrome; V106 any status, a draft / prepared record marked "ร่าง — ยังไม่อนุมัติ / Draft — not approved"; V107 a
superseded line; V108 anyone who can open the page (80J2); V111 CP code typed by the approver (stored in 80J2).
80J1 builds the content and the file from data passed in. Nothing in the app imports it yet (80J2 adds the button).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80J1_PROMPT_REPORT_CONTENT.md — this file
  - docs/V4_REPORT_DRAFT_FORCE_REV3.html lines 1-40 (style, section 1, start of section 2), 250-272 (two steps),
    1307-1312 (coverage), 1384-1390 (sections 6-9) — the accepted layout and wording. Do not read the rest.
  - The anchors listed under "Verified facts" above, at those lines only.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at 4cf4cb4. Work only in C:\Users\seela\Desktop\LIMS-New on this PC. Never commit, never push,
never work on a GitHub or cloud copy.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_80I3C_RESULT.md — final 319 files / 5824 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_80I3C_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is 4cf4cb4 AND that list is empty: do NOT run the suite now; the baseline is the counts above; say so and
show the empty list. Otherwise report the list, then run npx vitest run --reporter=dot and npx tsc --noEmit once
and record those counts as the baseline.

## Files of this phase (all NEW; no existing file is edited)
  A. src/services/templateVerification/verificationReportContent.ts
  B. src/services/templateVerification/verificationReportHtml.ts
  C. src/services/__tests__/phase80j1VerificationReport.test.ts
A and B: pure. No Firebase, no React, no clock (no `new Date()` without an argument, no Date.now), no Math.random.
They may import from src/types, src/services/templateVerification/*, src/modules/recorder/formula/*. They must NOT
import anything under src/services/validationReport/ or TemplateValidationPage.tsx (decided in 80J3).

## Task 1 — The content (the gate; nothing else starts until its tests pass)
In A export:

    export interface VerificationReportInput {
      record: TemplateVerification;
      entries: HandEntry[];            // all entries of the record
      confirmations: CpConfirmation[]; // all CP confirmations of the record
      userName: (uid: string | null) => string;
      company: { name: string; address: string; logoDataUrl: string | null };
      cpCode: string | null;           // V111; null -> "รอกรอก / Pending"
      supersededBy: { id: string; correctionNo: number } | null;  // V107; derived by 80J2
      printedAt: Date;
    }
    export function buildVerificationReportContent(input: VerificationReportInput): VerificationReportContent
    export function verificationReportFileName(record: TemplateVerification): string  // `${record.id}_verification-report.html`

VerificationReportContent is plain data (no functions; JSON.stringify round-trips it), one part per V4 section, with
every label in Thai / English (V34). The template, inventory and plan come only from the record (JSON.parse of
snapshotJson, planJson, setsJson, generatedReportJson, acceptanceCriterionJson; buildCalculationInventory of the
parsed snapshot). Never recompute the plan.

Rules:
  1. Identification (section 1): record no. = record.id; template name; version; "ฉบับแรก / First issue" when
     correctionNo is 1, else "แก้ไขครั้งที่ {correctionNo-1} / Correction {correctionNo-1}" with correctionReason and
     the record it supersedes; procedure "LAB-QP-08 ข้อ 3.5.2.2" with the V4 wording; CP code from input; requirement
     ISO/IEC 17025:2017 7.11.2 and 7.11.6; the acceptance criterion from acceptanceCriterionJson (stored, not the
     constant); calculator used; scope and totals (items by kind, conditions, outcomes, steps, sets); the Platform
     Validation Report as the preparer typed it (V78); status. Draft or prepared -> draftMark true (V106).
     supersededBy given -> the line "ถูกแทนที่โดยการแก้ไขครั้งที่ {correctionNo-1} ({id}) / Superseded by correction
     {correctionNo-1} ({id})". printedAt and the company are carried as given.
  2. Test data (section 2): the sets of the plan (planJson null -> the stored sets, marked "not locked"); every leaf of
     every set exactly once (count = editableLeaves(template, set).length), with its readable place; each direction's
     rows as a table (one row per data row, one column per row key, the column label as header). A standard whose id
     starts with "MOCK-" is never printed by its id: "เครื่องมาตรฐานสมมติ / Mock standard" plus a readable
     distinction (direction or order). Dropped set ids; locked at / by; sample confirmed at / by; every setEdit as
     place, original, new, by, when. The mock-data statement of V4 section 2.
  3. CP confirmation (section 3): every inventory item in inventory order: kind, name, readable formula (a function:
     `name(params) = body`), template decimals (decimalsText), and from its latest confirmation: conforms, CP clause,
     description (functions), note, by, when; earlier confirmations of the item listed under it with their reason.
     No confirmation -> "รอกรอก / Pending".
  4. Formula by formula (section 4), every plan step in stepNo order: step no., set, direction, row (as planStepRows),
     the formula's name, readable formula, functions used (body + description from the latest confirmation).
     ONLY when the step has a hand value: the values put in (each read: readable name, value as shownValue, source in
     plain words; each aggregate: column label and its values, never its result, V76), the branches taken, the app
     value (shownValue), the hand value exactly as typed (latest entry), the relative difference, agree / not agree
     (compareHandValue of the latest entry), evidence (file name and SHA-256; a text step without photo -> "ไม่มี
     (ขั้นข้อความ) / none (text step)"), entered by / when. A step WITHOUT a hand value carries none of these: no app
     value, no read value, no aggregate value, no outcome (V52 — the screen hides them; a printed draft must too).
     planJson null -> section 4 is "รอกรอก — ข้อมูลทดสอบยังไม่ล็อก / Pending — test data not locked".
  5. Coverage (section 5), V4 layout: every item with the steps that check it; every condition with its text and the
     steps that took true / false. The condition text is the stored source between the condition's `if` and its
     `else` (find the tokens with tokenize; the TernaryNode's position is its whenTrue's), with column / summary names
     replaced by `[label]` as the inventory's readable form does. Printed only when EVERY plan step has a hand value
     (outcomes reveal results, rule 4); otherwise only the totals and "แสดงเมื่อกรอกครบทุกขั้น / shown once every
     step has a hand value".
  6. Mismatches and corrections (section 6): every correction entry: step, original (the entry it corrects), new,
     reason, by, when; and the steps whose latest value does not agree. Empty -> "ไม่มี / None".
  7. Not covered (section 7): the two V4 statements (V42, V20) as fixed text.
  8. Conclusion (section 8): approved -> storedConclusion(record) as stored (never recomputed); its problem sentence
     if it has one. Not approved -> "รอกรอก / Pending".
  9. Signatures (section 9): prepared and approved: name, position, date, and the drawing only if it starts with
     "data:image/png;base64," or "data:image/jpeg;base64," (else no drawing). Missing -> "รอกรอก / Pending".
  Names: people through input.userName. A read with no label gets a short Thai / English name from ONE table in A
  (e.g. STD_C0 "สัมประสิทธิ์เครื่องมาตรฐาน C0 / Std coefficient C0", STD_K4 "ค่าคงที่ของเครื่องมาตรฐาน k4 / Std
  constant k4", unit factors, temperatures), written from variableDocs; source words by ResolveSource. Dates: Thai
  time, `YYYY-MM-DD HH:mm`, via Intl with timeZone 'Asia/Bangkok' (the same on every PC). No ruling codes (V.., R..,
  ADR), no developer words (seed, fixture, MOCK-, itemKey, uid) anywhere in the content (V45).

Tests in C (Task 1 part; build records as phase80hVerificationRecord.test.ts:90-97 for the three fixtures, hand value
of a number step = String(appValue), of a text step = the text, fixed Dates, fake evidence for number steps):
  G1 full approved record, each fixture: steps 103 / 77 / 60 and items 57 / 46 / 45; for every step, app value, hand
     value, relative difference and agree equal stepResults; one step given a wrong value then a correction: section 6
     lists it and section 4 shows the corrected value.
  G2 draft with hand values for steps 1..k only (k = 5): steps > k carry no app value, read value, aggregate value or
     outcome (the fields are absent / null); section 5 has totals only; steps 1..k are complete.
  G3 condition texts: for every ternary of the three fixtures, the printed text with the original names parses
     (parseExpression) to the same tree as the condition node, positions ignored; counts 52 / 42 / 21 ternaries
     (planner measurement 2026-11-16: 36+16, 20+22, 4+17 in columns+summaries / functions; STOP if they differ).
  G4 coverage of a full record: every key of allBranchKeys appears once, with exactly the steps whose outcomes hold it.
  G5 identity: draft and prepared -> draftMark; approved -> not; correctionNo 3 -> "Correction 2" with its reason and
     supersedes; supersededBy -> the line; planJson null -> sections 4 and 5 pending, no throw.
  G6 approved record whose conclusionJson differs from conclusionOf: the stored one is reported.
  G7 every read name without a label in the three full plans has a table name; list the names in the RESULT.
  G8 same input twice -> deep-equal content; no "MOCK-", "seed", "fixture" or /\b(V|R)\d{1,3}\b|ADR-/ in
     JSON.stringify(content) except inside data the user typed (state the exception if any).

## Task 2 — The HTML file
In B export `buildVerificationReportHtml(content: VerificationReportContent): string`: one self-contained file,
`<!DOCTYPE html>`, `<html lang="th">`, `<meta charset="utf-8">`, inline <style> after V4 lines 1-9, no <script>, no
external URL (the logo and drawings only as the data URLs given), A4 print rules (@page size A4; a step block not
split across pages; table header rows repeated). Sections 1-9 with the V4 headings, in order. Company logo / name /
address at the top (an empty name prints nothing). draftMark -> a "ร่าง — ยังไม่อนุมัติ / Draft — not approved"
banner at the top and a fixed mark meant to show on every printed page (V4 `.wm`). The superseded line above
section 1. Relative difference: 0 -> "0"; else two significant digits as `a.b × 10<sup>n</sup>`; none -> "—".
Every text from the record, the template or the user is HTML-escaped.
Tests in C (Task 2 part):
  H1 headings 1-9 in order; banner present only for draft / prepared; superseded line only when given.
  H2 a label, a hand value, a reason and a user name holding < > & " ' come out escaped; no "<script" anywhere.
  H3 a drawing "javascript:alert(1)" or "data:text/html,..." is not in the file; a png data URL is, in an <img>.
  H4 the same content twice -> the same string; the file holds no "http://" or "https://".
  H5 a Date 2026-11-23T06:30:00Z prints "2026-11-23 13:30".

## Task 3 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always)
    npm run build                   (not required — new files only; nothing in the app imports them)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 4 — Report
Write docs/PHASE_80J1_RESULT.md: 1 pre-work output with HEAD and full paths; 2 baseline (carried with the empty list,
or run); 3 files created with line counts (LF only); 4 the exported names and the shape of VerificationReportContent
(short); 5 Task 1 G1-G8 results with the counts (steps, items, ternaries per fixture), the G7 name list with its Thai / English short names; 6 Task 2 H1-H5; 7 final checks table; 8 deviations and any error found
in this prompt; 9 what 80J2 needs (the inputs to load: entries, confirmations, user names, company, cpCode,
supersededBy; the file download).

## Constraints
  - Create ONLY files A, B, C and the RESULT. Edit no existing file. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - No screen, no button, no Firestore, no rules, no PDF, no SHA-256 of the report, no change to the old report
    (src/services/validationReport/, TemplateValidationPage.tsx), no deploy.
  - Do not commit, do not push, do not ask the owner to commit; local PC folder only.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. The RESULT shows: pre-work as expected; only the three new files (plus the RESULT); G1-G8 and H1-H5 pass; the
   whole suite 0 failed; tsc exit 0.
2. The planner builds two sample reports from the new code (Force: a draft with 5 hand values, and a full approved
   record) into docs/; the owner opens them in Chrome, prints to PDF, compares with the V4 draft and says whether the
   look and wording are right (the draft mark on every printed page included).
