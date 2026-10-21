# Phase 50D2 — Certificate sentences: filled per direction, frozen at commit, Approve blocked by a marker

## Model and effort
**Claude Opus 5.5 · Effort: Maximum**
This phase adds functions and names to the formula language and a new value to the commit path. The
failure mode is silent: a wrong rounding or a sentence that quietly differs on an issued certificate.
Task 1 proves the exact strings before anything is built. STOP if any existing test fails, if a
template with no text block would commit a different document than today, or if making a test pass
needs an edit to an existing test.

## Context for a fresh session
- ADR: `docs/adr/ADR-017-report-blocks.md` D5–D7 (text blocks, placeholders through the existing
  evaluator, `[unresolved: …]` marker, the Approve safeguard, which the owner has ACCEPTED).
- Previous phase: `docs/completed/PHASE_50D1_RESULT.md`. Audit: `docs/completed/PHASE_50A_RESULT.md` §3
  (Report items 13, 19, 29, 31, 43–48) and gap G17. Status: `docs/PHASE_50_STATUS.md`.
- Verified by the planner on 2026-10-13, read from `C:\Users\seela\Desktop\LIMS-New`:
  - `src/services/reportBlockText.ts` (167 lines, Phase 26): `unresolvedMarker` :38,
    `extractPlaceholders` :64, `interpolateBlockText(text, resolve)` :94-116 (a throwing `resolve` gives
    the marker; a value is printed with `String(value)`, unformatted), `findUnresolvedMarkers` :126,
    `blocksApproval` :138, `effectiveBlockText` :158. Tests: `src/services/__tests__/reportBlockText.test.ts`.
    **Nothing in the record path calls these** (unverified beyond the files below; confirm by search).
  - `src/types/index.ts`: `ReportBlock` :1000 (`kind: 'table' | 'text'`, `text?`), template
    `reportBlocks?` :1138, `RecordDirectionData` :1256 (`summary?` at about :1280), `CalibrationRecord`
    :1291 (`directions?` :1351, `summary` :1379). No record field holds block text today.
  - `src/services/recorderTemplateMockup.ts` (554 lines): `MockupResult` :91-101,
    `evaluateMockup(template, rawRows, env, standardsById, blockRows)` :309. Report blocks are evaluated
    last, :497 onward, and **only `kind === 'table'`** (`continue` for text, :507).
  - `src/modules/recorder/formula/evaluator.ts` (746 lines): `FormulaValue = number | string | boolean`
    :40; `BlockEvaluationContext` :104; `StringLiteral` evaluates :299; builtins take numbers only
    (`requireNumber`) and return `callBuiltin(...)` :608-618.
  - `src/modules/recorder/formula/builtins.ts` (180 lines): `BUILTIN_FUNCTIONS` :38, `isBuiltin` :153,
    `callBuiltin(name, args: number[]): number` :169. `src/services/__tests__/formulaReferenceCoverage.test.ts`
    fails when a `BUILTIN_FUNCTIONS` name is missing from `docs/FORMULA_REFERENCE.md`.
  - `src/modules/recorder/formula/numeric.ts`: `roundHalfAwayFromZero(x, dp)` (Excel ROUND, decimal
    shift by string exponent, so 2.675 → 2.68).
  - `src/modules/recorder/formula/validator.ts` (882 lines): `FormulaContextKind = 'row' | 'summary' |
    'block'` :42, `blockColumns` :65-73.
  - `src/services/recorderTemplateValidation.ts` (743 lines): `verifyReportBlocks` :624 already checks
    text-block placeholders as block-context expressions (imports `extractPlaceholders` :44).
  - `src/services/recordEnvironment.ts`: `environmentToEnvMap` builds `ENV_TEMP_R*`, `REPORT_TO_N`,
    `UUC_RES`, `UUC_TO_N`, `REC_*`, `DIR_IS_*`, `DIR_IN_*` (about :145-180). It holds no text value.
  - `src/services/calibrationRecordService.ts` (1,808 lines):
    - `approveBlockedReason(canApprove)` :193.
    - `directionFromDocument` :232, `directionToDocument` :249, `directionsForRevision` :283 (summary is
      dropped on revision).
    - `evaluateDirectionsForCommit` :389: per ticked direction it builds `envMap` (:437 area) and calls
      `evaluateMockup` :464; it writes `committed[direction.id] = { rows, reportUnit, uucResolution,
      uucUnit, inputs, summary }` (:494-504).
    - `evaluateForCommit` :670; the record-level `evaluateMockup` (template without directions) :789;
      its return :835-848.
    - Record read :893-925, record write :962-971. Commit `transaction.update` :1433 onward.
    - `buildDraftPreview` :1503 (record built at :1520-1535).
    - `approveRecord` :1585 (transaction, status check, update).
  - `firestore.rules`: the draft → committed clause (:371 onward) has no field allow-list, so a new
    record field needs no rule change. The approve clause (:391 onward) allows only its own keys.
  - `src/pages/RecordEntryPage.tsx` (1,609 lines): `approveGateReason = approveBlockedReason(canApprove)`
    :832; `handleApprove` :924; Approve button and reason text :1532-1539.
  - `src/pages/RecorderTemplateBuilderPage.tsx` (3,252 lines): text-block "Default text" label :1892
    (says "a technician may override it per record", which is no longer true), placeholder hint :1903.
  - `src/modules/recorder/components/TestDataRecordPreview.tsx` (622 lines): `handleViewCalculation`
    :280 (builds the env the same way as commit), `DirectionPanel`s :416.
  - Force fixture: `src/services/__tests__/fixtures/forceIso7500Template.ts` with the 49I golden inputs
    (`phase49iForceTemplate.test.ts`). Tension golden summary: FN 50, F0 0.06, CLS 2; reporting unit kN,
    UUC resolution "0.01", UUC unit "N" (`docs/completed/PHASE_49I_RESULT.md`).

**The problem.** The certificate needs sentences built from record values: "Machine Resolution, r: 0.01 N",
"Tension: 2-50 kN", "Temperature 25.4 ± 0.4 °C", the lower-limit line, the residual-force line, the f₀
line, the reversibility statement, and the class lines. The text-block parts from Phase 26 exist but are
not connected: text blocks are never evaluated for a record, nothing is stored, Approve does not look,
and a value cannot be formatted (decimals, thousands comma). With directions, every sentence belongs to
one direction.

**Owner decisions (2026-10-13).**
- D1. A text block in a template with directions is filled **once per performed direction**, with that
  direction's summary values and inputs. In a template without directions it is filled once per record.
- D2. Filled at commit and frozen on the record. A later template edit never changes a committed record.
- D3. A placeholder that cannot be filled prints `[unresolved: <expression>]`. It does NOT block commit or
  review. It **blocks Approve**.
- D4. On a record, technicians cannot edit these sentences (only a free Remark, which is Phase 50D3).
- D5. Number formatting matches Excel rounding (half away from zero; 2.675 → 2.68). The thousands
  separator is a comma ("5,000").
- D6. "As recorded" values (calibration range, resolution r) are printed unrounded, with thousands
  commas: 0.5 → "0.5", 5000 → "5,000".
- D7. A template with no text block behaves and stores exactly as today.

**The language additions (planner's design; valid ONLY inside `{…}` of a text block).**
- `FIXED(x, n)` → text. `x` rounded with `roundHalfAwayFromZero` to `n` decimals (whole number 0–10), padded
  with zeros to exactly `n` decimals, comma every three digits of the whole part, minus sign kept.
  Never exponent notation.
- `NUMTEXT(x)` → text. `x` written in full without rounding: at most 15 significant digits, no trailing
  zeros, no trailing point, commas in the whole part, never exponent notation.
- `DECIMALS(x)` → number of decimals in `NUMTEXT(x)` (0.01 → 2, 1 → 0, 0.5 → 1, 0.001 → 3).
- `DIR_NAME` → the direction's label from the pinned template (e.g. "Tension"). Only in a template with
  directions.
- `DIR_UNIT` → the reporting unit of that direction (or of the record, without directions), as stored.
- `UUC_UNIT` → the UUC unit used for that direction (`uucUnit`, the effective value commit freezes), or
  the Job item's unit without directions.
A blank `DIR_UNIT` / `UUC_UNIT` is awaiting-input (→ marker), never "". These three names are NOT added to
`environmentToEnvMap`, so row and summary formulas, Verify of columns, and View calculation are
unchanged. Strings in `a if cond else b` must work (e.g. `{"performed" if REC_REV else "not performed"}`).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50D2_PROMPT_CERTIFICATE_TEXT.md — this file (decisions D1–D7, the language additions)
  - docs/adr/ADR-017-report-blocks.md — D4–D7
  - src/services/reportBlockText.ts — whole file
  - src/services/recorderTemplateMockup.ts — :85-105, :300-330, :490-554
  - src/modules/recorder/formula/evaluator.ts — :35-130, :285-300, :595-625, and the identifier dispatch
    that reports unknown names (find it by content)
  - src/modules/recorder/formula/builtins.ts — whole file
  - src/modules/recorder/formula/numeric.ts — whole file
  - src/modules/recorder/formula/validator.ts — :30-125 and the place an unknown name is reported
  - src/services/recorderTemplateValidation.ts — :600-743
  - src/services/calibrationRecordService.ts — :165-300, :389-520, :640-850, :885-975, :1425-1460,
    :1500-1540, :1580-1610
  - src/types/index.ts — :995-1020, :1250-1290, :1345-1400
  - src/pages/RecordEntryPage.tsx — :820-840, :920-940, :1520-1545
  - src/pages/RecorderTemplateBuilderPage.tsx — :1885-1910
  - src/modules/recorder/components/TestDataRecordPreview.tsx — :110-140, :270-330, :400-460
  - Test patterns to copy: src/services/__tests__/reportBlockText.test.ts,
    src/services/__tests__/blockContextIsolation.test.ts, src/services/__tests__/phase50c2DraftPreview.test.ts
    (commit / draft preview with fakeFirestore), src/services/__tests__/phase49iForceTemplate.test.ts
    (Force fixture with golden inputs)
Locate every block by its content and report the lines you find. Do not re-survey anything else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work only in
C:\Users\seela\Desktop\LIMS-New. Never use GitHub or any cloud copy. Do not commit,
do not stash, and do not ask the owner to commit. Uncommitted work is normal; leave
every file you are not told to edit exactly as it is.
Copy every existing file you will edit to the session temp folder before editing.
Run `npm test` and `npx tsc --noEmit`; record the baseline (expected 176 files, 3192 tests,
0 tsc errors). Search src/ for callers of interpolateBlockText, blocksApproval and
effectiveBlockText and report every hit. Search every template fixture under src/ for a custom function
or column named FIXED, NUMTEXT, DECIMALS, DIR_NAME, DIR_UNIT or UUC_UNIT; any hit → STOP and report.

## Task 1 — Gate: new tests, written first and failing
Create src/services/__tests__/phase50d2CertificateText.test.ts. Nothing else starts until it exists and
fails for the right reasons. It proves:
  A. Formatting (call through a text placeholder, not a private helper):
       FIXED(2.675, 2) = "2.68"     FIXED(1.005, 2) = "1.01"     FIXED(-2.5, 0) = "-3"
       FIXED(5000, 0) = "5,000"     FIXED(0.06, 4) = "0.0600"    FIXED(1234567.891, 2) = "1,234,567.89"
       FIXED(0.5, 0) = "1"          NUMTEXT(5000) = "5,000"      NUMTEXT(0.5) = "0.5"
       NUMTEXT(0.1 + 0.2) = "0.3"   NUMTEXT(0.0000001) = "0.0000001"   NUMTEXT(-1234.5) = "-1,234.5"
       DECIMALS(0.01) = 2   DECIMALS(1) = 0   DECIMALS(0.5) = 1   DECIMALS(0.001) = 3
       FIXED(1, 11) and FIXED(1, 1.5) and FIXED("a", 2) → marker.
  B. Verify (validateRecorderTemplate or the function verifyReportBlocks feeds):
       - FIXED / NUMTEXT / DECIMALS / DIR_NAME / DIR_UNIT / UUC_UNIT inside a text placeholder: no issue.
       - The same names in a column formula and in a summary field: an issue each, with the message
         "'<name>' can only be used inside report text." (FIXED / NUMTEXT / DECIMALS / the names).
       - DIR_NAME in a text block of a template WITHOUT directions: an issue.
  C. Evaluation with the Force fixture and the 49I golden inputs, Tension direction, plus one text
     block TXT (added in the test only, not in the fixture file):
       "{DIR_NAME}: r = {NUMTEXT(UUC_RES)} {UUC_UNIT}; FN = {FIXED(SUMMARY_FN, 0)} {DIR_UNIT};
        f0 = {FIXED(SUMMARY_F0, 4)} %; residual = {FIXED((DIR_IN_Z1 + DIR_IN_Z2 + DIR_IN_Z3) / 3,
        DECIMALS(UUC_RES))} {UUC_UNIT}; {"v measured" if REC_REV else "v not measured"}"
     expected: "Tension: r = 0.01 N; FN = 50 kN; f0 = 0.0600 %; residual = <R> N; v measured", where you
     compute <R> BY HAND from the golden Z1–Z3 and show the arithmetic in the RESULT. If FN or F0 is not
     exactly as stated, STOP and report (the prompt is wrong, not the code).
     The same block in the Compression direction gives "Compression: …" with its own values.
  D. A placeholder that fails at run time (`{FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)}`) gives
     "[unresolved: FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)]" and no other part of the sentence changes.
  E. Commit (fakeFirestore, as phase50c2): a two-direction Force record commits; each committed
     direction holds `reportText: { TXT: <the exact string> }`; a record with a marker in its text
     still commits. A template without directions with one text block stores `reportText` on the
     record. A template with NO text block: the committed document has no `reportText` key anywhere
     and is deep-equal to what the same commit wrote before this phase (positive control).
  F. buildDraftPreview returns the same `reportText` the commit would write, and writes nothing.
  G. approveRecord: refused when any stored text (record or any direction) holds a marker, with the
     Error "This record cannot be approved: certificate text could not be filled — <direction label>:
     [unresolved: …]" (one line per marker; no direction label for a record without directions); the
     status stays "reviewed". Allowed with no marker. A record with no `reportText` (committed before
     this phase) approves exactly as before.
  H. A new pure function `unresolvedTextReason(record, directionLabels)` returns that same text, or null.
  I. Revision: `directionsForRevision` does not copy `reportText` (like `summary`).
Run it: it must FAIL for the right reasons. Record the output.

## Task 2 — The language additions
  - Implement FIXED, NUMTEXT, DECIMALS and DIR_NAME, DIR_UNIT, UUC_UNIT exactly as specified in this file,
    valid ONLY in text-block placeholder evaluation and Verify. Do NOT add them to BUILTIN_FUNCTIONS
    (that map is numeric and is shared with row and summary formulas). Keep them in one new file
    src/modules/recorder/formula/textFunctions.ts and mark the block context (or its validator
    context) as "text placeholder" through ONE optional flag; report the flag and where it is read.
  - The block context for text gets the three names from the caller; they are never in the env map.
  - Rounding through roundHalfAwayFromZero only.
  - Append a short section "Report text only / ใช้เฉพาะในประโยครายงาน" to docs/FORMULA_REFERENCE.md
    naming the six, one line each in English and Thai, with one example each.
Run Task 1 part A, B and D: they pass. Run the full suite: every old test passes unchanged.

## Task 3 — Fill, freeze, and the Approve gate
  a. evaluateMockup: after the table blocks, fill every `kind === 'text'` block with interpolateBlockText
     in block context with the text flag. New optional last parameter for the three names; new field
     `texts: Record<blockId, { text: string; unresolved: string[] }>` on MockupResult, `{}` when the
     template has no text block. Table blocks unchanged.
  b. evaluateDirectionsForCommit passes each direction's DIR_NAME (label from the pinned snapshot),
     DIR_UNIT (`data.reportUnit`), UUC_UNIT (`uuc.uucUnit`) and stores
     `reportText: Record<blockId, string>` on the committed direction ONLY when the template has at least
     one text block. The record-level path (template without directions) stores `record.reportText` the
     same way, with DIR_UNIT = the record's reporting unit and UUC_UNIT = the Job item's unit.
     A marker never becomes a commit issue.
  c. Types: `reportText?: Record<string, string>` on RecordDirectionData and on CalibrationRecord, each
     with a doc comment naming Phase 50D2. Read and write it in directionFromDocument /
     directionToDocument and in the record read/write (absent stays absent). directionsForRevision does
     not copy it. buildDraftPreview carries it through.
  d. unresolvedTextReason in calibrationRecordService.ts (uses findUnresolvedMarkers). approveRecord
     calls it on the record it reads INSIDE its transaction and throws before update. approveBlockedReason
     is NOT changed.
Run Task 1: all of it passes. Full suite: every old test passes unchanged.

## Task 4 — Screens
  - RecordEntryPage.tsx: for a committed / reviewed / approved / superseded record with any `reportText`,
    show a read-only "Certificate text" box per direction (heading = direction label; without directions
    no heading), one sentence per line, block id in small grey before it. A marker is bold red
    (text-red-700, font-semibold) — never grey. The Approve button is disabled when
    unresolvedTextReason returns text, and that text is shown under it in red (combine with
    approveGateReason at the call site; permission reason first). Report where you put the box.
  - TestDataRecordPreview.tsx: a "Show certificate text" button below the direction panels (below the
    grid without directions), shown only when the template has a text block. On click it fills the text
    blocks for each ticked direction with the same inputs View calculation uses, and lists them the same
    way (markers bold red). Nothing is saved.
  - RecorderTemplateBuilderPage.tsx :1892: replace "a technician may override it per record" with
    "filled in from the record at commit; it cannot be edited on a record". In the hint at :1903 add one
    example: {FIXED(SUMMARY_FN, 0)} {DIR_UNIT}.
  - If TestDataRecordPreview or RecordEntryPage already has a test file, add tests there for: the box
    shows the stored text, a marker is red, Approve is disabled with the reason, the Test Data button
    shows filled text. Otherwise add src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx.

## Task 5 — Housekeeping
If any file of an already closed phase (PHASE_<N>_PROMPT / _RESULT / _CORRECTION / an old _STATUS) is in
the docs/ root, move it to docs/completed/ and list it. Expected: none. Do NOT move PHASE_50_STATUS.md,
FORMULA_REFERENCE.md or this phase's files.

## Task 6 — Report
Write docs/PHASE_50D2_RESULT.md containing:
  1. Pre-work output (full paths), baseline totals, and the search results from pre-work.
  2. Task 1 failing output, then passing output. The hand arithmetic for <R>.
  3. Each source file changed, with line ranges and a one-line reason. Show textFunctions.ts, the
     evaluateMockup text step, the commit write of reportText, and the approveRecord change in full.
  4. Proof that row and summary contexts are unchanged: blockContextIsolation.test.ts and
     standardNamespaceIsolation.test.ts pass unedited; the six names in a column formula are rejected.
  5. `git diff --stat` for tracked files; the full content of every new test file.
  6. npm test totals after (0 failures, no existing test edited) and tsc 0.
  7. What the owner sees, step by step: the Test Data button, the record-page box, the Approve reason.
  8. Anything in this prompt that proved wrong.
  9. `git status`: each entry changed compared with the start.

## Constraints
  - Touch ONLY:
      - src/modules/recorder/formula/evaluator.ts, validator.ts, and new textFunctions.ts
      - src/services/recorderTemplateMockup.ts
      - src/services/recorderTemplateValidation.ts (only if Verify needs the text flag)
      - src/services/calibrationRecordService.ts
      - src/services/reportBlockText.ts (only if needed; keep every existing export and behaviour)
      - src/types/index.ts
      - src/pages/RecordEntryPage.tsx, src/pages/RecorderTemplateBuilderPage.tsx (:1885-1910 only)
      - src/modules/recorder/components/TestDataRecordPreview.tsx
      - docs/FORMULA_REFERENCE.md (append only), the new test files, docs/PHASE_50D2_RESULT.md,
        and moves under Task 5
    Anything else: stop and ask.
  - Do NOT edit builtins.ts, recordEnvironment.ts, numeric.ts, firestore.rules, any PDF file
    (pdf-template-builder/, pdfTemplateRenderer.ts, recordTemplatePrintService.ts, pdf-renderers/), the
    Force fixture file, or any recorder template in Firestore.
  - Do NOT build: a PDF element for sentences (50D2B), Remark or any per-record editing of text (50D3),
    the Force template's sentences (50H), table-block evaluation for records, a review gate, help /
    autocomplete entries.
  - Do NOT change approveBlockedReason, reviewRecord, or the commit refusals.
  - Do NOT modify, skip or weaken any existing test. If one fails, stop and explain.
  - Do NOT add dependencies. Do NOT start the dev server, log in, use real Firestore, run admin scripts,
    commit a record, commit to git, stash, switch branches, or use GitHub / any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_50D2_RESULT.md` shows:
- The new test failed first and passes after. All formatting cases are exact. The Force Tension sentence
  is exact, with the residual worked out by hand. A marker commits but blocks Approve. A template with
  no text block commits a byte-identical document.
- All tests pass, no existing test edited, tsc 0, only the named files changed.

Then the owner checks it himself (admin; **do not commit a complete record**; **do not press Save or
Publish** during this check):
1. Recorder Templates → open Force ISO 7500-1 → Report Blocks → "+ text" block, ID `TXT`. Type:
   `{DIR_NAME}: {NUMTEXT(SUMMARY_FN)} {DIR_UNIT}, r = {NUMTEXT(UUC_RES)} {UUC_UNIT}`
2. Press Verify: no issue about TXT.
3. Test Data → fill the Tension direction (as in the 49I check) → "Show certificate text".
   You should see "Tension: 50 kN, r = 0.01 N".
4. Add ` {FIXED(1 / 0, 2)}` to the text, Show again: the line ends with a bold red
   [unresolved: FIXED(1 / 0, 2)].
5. Leave the page without saving. If it saved by itself, delete the TXT block and save once, so the
   template is back as it was.
