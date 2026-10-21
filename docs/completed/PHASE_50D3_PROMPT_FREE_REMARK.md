# Phase 50D3 — Free Remark per direction: typed in Draft, frozen at commit, printed through report text

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to files with many callers and tests (commit path, revision, the text-placeholder language), but the
shape is settled and follows the Phase 50D2 pattern exactly. The failure mode is silent: a remark that is
lost, changed, or appears on a template that never asked for it. Task 1 proves the stored and printed
strings before anything is built. STOP if any existing test fails, if a template that does not use REMARK
would commit a different document than today, or if making a test pass needs an edit to an existing test.

## Context for a fresh session
- ADR: `docs/adr/ADR-017-report-blocks.md` D5–D7 and D9 (amended by 50D2B). Previous phase:
  `docs/PHASE_50D2B_RESULT.md` (moves to `docs/completed/` in Task 5). Language additions:
  `docs/completed/PHASE_50D2_PROMPT_CERTIFICATE_TEXT.md`. Status: `docs/PHASE_50_STATUS.md`.
- Verified by the planner on 2026-10-15, read from `C:\Users\seela\Desktop\LIMS-New`:
  - `src/modules/recorder/formula/textFunctions.ts` (190 lines): `TEXT_PLACEHOLDER_NAMES` :41
    (`DIR_NAME`, `DIR_UNIT`, `UUC_UNIT`), `TextPlaceholderValues` :54, `DIR_NAME_WITHOUT_DIRECTIONS` :81,
    `readTextPlaceholderName` :84-93 (a blank value throws awaiting-input; DIR_NAME not supplied throws
    invalidComputation).
  - `src/modules/recorder/formula/evaluator.ts`: `textPlaceholder?: TextPlaceholderValues` :129; text names
    resolved :412-420. `+` is numbers only (`evaluateBinary` :558-581), so text cannot be joined with `+`;
    `==` / `!=` compare strings (`evaluateComparison` :588-589).
  - `src/modules/recorder/formula/validator.ts`: text names checked :417-427 (DIR_NAME refused without
    directions :424-425).
  - `src/services/recorderTemplateValidation.ts` :675-690: text-block placeholders validated with
    `textPlaceholder: true`.
  - `src/services/reportBlockText.ts`: `extractPlaceholders` :64, `interpolateBlockText` :94.
  - `src/services/recorderTemplateMockup.ts`: `ReportTextNames` :121-125; `evaluateMockup(…, textNames)` :337;
    passed as `textPlaceholder` :596.
  - `src/services/calibrationRecordService.ts`: `directionFromDocument` :273-285,
    `directionToDocument` :292-304, `directionsForRevision` :328-346 (copies `inputs` :342),
    `hasTextBlock` :424, `evaluateDirectionsForCommit` :448 (text names :534, committed direction :560-574),
    record-level text names :871-874 (template without directions; no REMARK there), `updateDraftRecord`
    :1405 (refuses a non-draft :1423-1425), `commitRecord` :1457, `buildDraftPreview` :1597,
    `createRevision` :1842 (calls `directionsForRevision` :1906).
  - `src/types/index.ts`: `ReportBlock.text` doc comment :1015-1020 (still says "A technician may override
    it per record" — out of date); `RecordDirectionData` :1256-1291 (`inputs` :1278, `reportText` :1288).
  - `src/modules/recorder/components/DirectionPanel.tsx` (507 lines): `onPatch(directionId, patch, persist)`
    :114; `handleInputChange` :276-281; direction-input boxes :343-377 (typing is local, blur saves,
    read-only shows the frozen text). Used by the record page (`RecordEntryPage.tsx` :1309, patch handler
    `handleDirectionPatch` :715) AND by Test Data (`TestDataRecordPreview.tsx` :524, handler :274-282, which
    never saves).
  - `src/modules/recorder/components/TestDataRecordPreview.tsx`: "Show certificate text" :362-412, text
    names for a direction :391-395.
  - `src/pages/RecorderTemplateBuilderPage.tsx`: text-block hint :1902-1906.
  - `firestore.rules`: draft → draft update (:369) has no field allow-list, so a new key inside
    `directions` needs no rule change.
  - Tests at start of phase (from 50D2B RESULT): 181 files, 3302 tests, tsc 0.

**The problem.** The owner wants a free Remark the technician types per record. Today nothing on a record
can carry technician text into a certificate sentence: every sentence comes from the template (50D2), and a
technician cannot edit them (owner decision, 2026-10-13).

**Owner decisions (2026-10-15).**
- R1. One free Remark **per direction**. It prints in that direction's "Remark:" sentence, after the
  automatic sentences (those come in 50D3B).
- R2. Only the technician edits it, **only while Draft**. Commit freezes it; a later change needs a revision.
- R3. Agreed defaults: the box shows only when the template prints REMARK somewhere; at commit, line breaks
  become single spaces and the ends are trimmed (Excel TRIM-like); Thai is allowed; a revision copies the
  remark into the new draft (like Z1–Z3); a long remark may be clipped by a short PDF box (height set in 50H).

**The design (planner's).**
- New text-placeholder name `REMARK`, valid ONLY inside `{…}` of a text block of a template WITH directions,
  like DIR_NAME. Its value is the direction's normalised remark, and **blank is ""** — never awaiting input,
  never a marker. Not supplied (template without directions) → invalidComputation
  `'REMARK' is only available in a template with directions.`; Verify reports the same message there.
- Because `+` does not join text, a template prints the prefix only when there is a remark with two
  placeholders: `{"Remark:  " if REMARK != "" else ""}{REMARK}`.
- Storage: `RecordDirectionData.remark?: string` — as typed while Draft (absent when blank); committed, the
  normalised text, present ONLY when the pinned template uses REMARK and the normalised text is not "".
- "Uses REMARK" = some text block has a placeholder whose expression contains the identifier REMARK
  (word match). One helper decides it for commit, the panel and Test Data.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50D3_PROMPT_FREE_REMARK.md — this file (decisions R1–R3, the design)
  - src/modules/recorder/formula/textFunctions.ts — whole file
  - src/modules/recorder/formula/evaluator.ts — :120-132, :405-422
  - src/modules/recorder/formula/validator.ts — :270-295, :410-430
  - src/services/reportBlockText.ts — whole file
  - src/services/recorderTemplateMockup.ts — :115-130, :330-340, :585-600
  - src/services/calibrationRecordService.ts — :268-346, :419-431, :448-578, :860-880, :1405-1445,
    :1597-1640, :1842-1915
  - src/types/index.ts — :1000-1022, :1250-1292
  - src/modules/recorder/components/DirectionPanel.tsx — :60-160, :270-380
  - src/modules/recorder/components/TestDataRecordPreview.tsx — :270-285, :360-412
  - src/pages/RecorderTemplateBuilderPage.tsx — :1888-1907
  - docs/adr/ADR-017-report-blocks.md — D5
  - Test patterns to copy: src/services/__tests__/phase50d2CertificateText.test.ts (commit, draft
    preview, approve with fakeFirestore and the Force fixture), src/services/__tests__/phase49g2DirectionInputs.test.ts
    (direction data round-trip and revision)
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
Run `npm test` and `npx tsc --noEmit`; record the baseline (expected 181 files, 3302 tests,
0 tsc errors). Search src/ for every use of TEXT_PLACEHOLDER_NAMES, isTextPlaceholderName and
TextPlaceholderValues and report each hit (a list shown to users, e.g. autocomplete, would also gain
REMARK — report it, do not change it). Search every template fixture under src/ for a custom function,
section, column, input or summary field whose id is REMARK; any hit → STOP and report.

## Task 1 — Gate: new tests, written first and failing
Create src/services/__tests__/phase50d3FreeRemark.test.ts. Nothing else starts until it exists and fails
for the right reasons. TXT below is the text block `{"Remark:  " if REMARK != "" else ""}{REMARK}` (id REM),
added in the test only, not in the fixture file. It proves:
  A. Filling (through interpolateBlockText / evaluateMockup in block context, not a private helper):
       REMARK "Grip replaced." → "Remark:  Grip replaced."
       REMARK ""               → ""  (no marker)
       REMARK "เปลี่ยนปากจับ"     → "Remark:  เปลี่ยนปากจับ"
       REMARK "{SUMMARY_FN}"   → "Remark:  {SUMMARY_FN}"  (typed text is printed, never filled again)
       REMARK not supplied (text names of a template without directions) → both placeholders give a marker
  B. The normaliser: "  Grip\r\nreplaced.\n " → "Grip replaced."; "\n \n" → ""; inner spaces kept as typed.
  C. "Uses REMARK": true for TXT; false for a text block "{DIR_NAME}: {NUMTEXT(SUMMARY_FN)}"; false with
     no text block; a table block is never looked at.
  D. Verify (validateRecorderTemplate): REMARK in a text block of a template with directions → no issue;
     in a column formula and in a summary field → "'REMARK' can only be used inside report text." each;
     in a text block of a template WITHOUT directions → "'REMARK' is only available in a template with
     directions."
  E. Commit (fakeFirestore, as phase50d2CertificateText): Force fixture + 49I golden inputs + TXT,
     T and C ticked. Draft T remark "  Grip\nreplaced.  ", C no remark. Committed T: remark ===
     "Grip replaced.", reportText.REM === "Remark:  Grip replaced.". Committed C: no `remark` key,
     reportText.REM === "". The record commits and approves exactly as without a remark.
  F. A template with a text block that does NOT use REMARK, draft T remark "x": committed T has no
     `remark` key and the committed document is deep-equal to the same commit with no remark in the draft
     (positive control).
  G. buildDraftPreview returns the same remark and reportText the commit would write, and writes nothing.
  H. updateDraftRecord with a directions map holding a remark, on a committed record → refused, document
     unchanged (proves "only while Draft" with the existing guard).
  I. createRevision of the committed record from E: the revision draft's T holds remark "Grip replaced.";
     its reportText is not copied.
  J. directionFromDocument / directionToDocument round-trip keeps remark; absent stays absent.
Run it: it must FAIL for the right reasons. Record the output.

## Task 2 — The name REMARK
  - textFunctions.ts: add REMARK to TEXT_PLACEHOLDER_NAMES and to the header comment and
    TextPlaceholderValues doc. readTextPlaceholderName: REMARK not supplied → invalidComputation with a new
    exported REMARK_WITHOUT_DIRECTIONS ("'REMARK' is only available in a template with directions.");
    supplied → the string, with null / undefined / blank read as "" (never awaiting input). DIR_NAME,
    DIR_UNIT, UUC_UNIT unchanged.
  - validator.ts: REMARK in a text placeholder of a template without directions → that message (next to
    the DIR_NAME check). Outside text placeholders the existing textOnlyMessage already applies.
  - reportBlockText.ts: two new exports, keep every existing export and behaviour:
      normaliseRemark(text): every line break (\r\n, \n, \r) → one space, then trim the ends.
      textBlocksUseRemark(blocks): true when a `kind === 'text'` block has a placeholder whose expression
        matches /\bREMARK\b/.
  - docs/FORMULA_REFERENCE.md: in the "Report text only / ใช้เฉพาะในประโยครายงาน" section append one line
    for REMARK in English and Thai with the example {"Remark:  " if REMARK != "" else ""}{REMARK}.
Run Task 1 parts A–D: they pass. Full suite: every old test passes unchanged.

## Task 3 — Store, freeze, revise
  a. types/index.ts: `remark?: string` on RecordDirectionData, doc comment naming Phase 50D3 (as typed while
     Draft, absent when blank; committed = normalised, present only when the pinned template uses REMARK
     and it is not ""; copied to a revision). Fix the ReportBlock.text doc comment (:1015-1020): the text
     is filled from the record at commit and cannot be edited on a record; the technician's own words go
     in the direction's free remark (REMARK).
  b. directionFromDocument / directionToDocument: read and write remark (absent stays absent).
  c. directionsForRevision: copy remark when defined.
  d. evaluateDirectionsForCommit: pass REMARK = normaliseRemark(data?.remark ?? '') with the other text
     names (:534). Add `remark` to the committed direction only when textBlocksUseRemark(snapshot.reportBlocks)
     and the normalised text is not "". Nothing else in the commit changes; the record-level path (:871-874)
     gets no REMARK.
  e. TestDataRecordPreview.tsx :391-395: pass REMARK the same way. The record-level branch (:406-409) gets
     no REMARK.
Run Task 1: all of it passes. Full suite: every old test passes unchanged.

## Task 4 — Screens
  - DirectionPanel.tsx, below the direction-input boxes, only when textBlocksUseRemark(template.reportBlocks):
    label "Remark (prints on the certificate)", a 2-row textarea, value `data.remark ?? ''`; typing →
    onPatch(direction.id, { remark: text === '' ? undefined : text }, false); blur → onPatch(direction.id, {}, true)
    (same pattern as handleInputChange). Read-only: the frozen remark, or "—". A small grey `REMARK` after
    the label, like DIR_IN_. data-testid `direction-remark-<id>`. No other change to the panel.
  - RecorderTemplateBuilderPage.tsx :1902-1906: add one example to the hint:
    {"Remark:  " if REMARK != "" else ""}{REMARK} (only in a template with directions).
  - docs/adr/ADR-017-report-blocks.md D5: add a paragraph "Amended by Phase 50D3 (2026-10-15)": template
    text is never edited on a record; the technician's own words are the free remark per direction,
    typed while Draft, frozen at commit, read in text blocks as REMARK. Change nothing else in the ADR.
  - Tests in src/modules/recorder/components/__tests__/phase50d3RemarkBox.test.tsx: the box shows only
    when a text block uses REMARK; typing patches without saving and blur saves; read-only shows the frozen
    text; Test Data "Show certificate text" shows "Remark:  <typed>" for the ticked direction.

## Task 5 — Housekeeping
Move docs/PHASE_50D2B_PROMPT_CERTIFICATE_TEXT_ELEMENT.md and docs/PHASE_50D2B_RESULT.md into
docs/completed/ (50D2B is closed: planner-verified 2026-10-14, owner-checked 2026-10-15). If any other file
of an already closed phase is in the docs/ root, move it too and list it. Do NOT move PHASE_50_STATUS.md,
FORMULA_REFERENCE.md or this phase's files.

## Task 6 — Report
Write docs/PHASE_50D3_RESULT.md containing:
  1. Pre-work output (full paths), baseline totals, and the search results from pre-work.
  2. Task 1 failing output, then passing output.
  3. Each source file changed, with line ranges and a one-line reason. Show in full: the
     readTextPlaceholderName change, normaliseRemark, textBlocksUseRemark, the commit change, the panel box.
  4. Proof that row and summary contexts are unchanged: blockContextIsolation.test.ts,
     standardNamespaceIsolation.test.ts and phase50d2CertificateText.test.ts pass unedited.
  5. `git diff --stat` for tracked files; the full content of every new test file.
  6. npm test totals after (0 failures, no existing test edited — list every test file changed, which
     must be only the new ones) and tsc 0.
  7. What the owner sees, step by step, in Test Data — including whether the grid must be filled for the
     Remark line to appear.
  8. Anything in this prompt that proved wrong.
  9. `git status`: each entry changed compared with the start; the files moved in Task 5.

## Constraints
  - Touch ONLY:
      - src/modules/recorder/formula/textFunctions.ts, validator.ts
      - src/modules/recorder/formula/evaluator.ts (only if REMARK cannot resolve through
        readTextPlaceholderName as it stands; report why)
      - src/services/reportBlockText.ts (add only)
      - src/services/calibrationRecordService.ts
      - src/types/index.ts
      - src/modules/recorder/components/DirectionPanel.tsx, TestDataRecordPreview.tsx (:391-395 only)
      - src/pages/RecorderTemplateBuilderPage.tsx (:1902-1906 only)
      - docs/FORMULA_REFERENCE.md (append only), docs/adr/ADR-017-report-blocks.md (D5 paragraph only),
        the new test files, docs/PHASE_50D3_RESULT.md, and the moves under Task 5
    Anything else: stop and ask.
  - Do NOT edit firestore.rules, recordEnvironment.ts, builtins.ts, numeric.ts, RecordEntryPage.tsx, any
    PDF file (pdf-template-builder/, pdfTemplateRenderer.ts, pdfDataResolver.ts, pdf-renderers/,
    recordTemplatePrintService.ts), the Force fixture file, or any recorder template in Firestore.
  - Do NOT build: the three automatic Remark rules (50D3B), the Force template's sentences (50H), REMARK
    for templates without directions, any change to Approve, review or the commit refusals, help /
    autocomplete entries, a length limit.
  - Do NOT add REMARK to environmentToEnvMap or BUILTIN_FUNCTIONS.
  - Do NOT modify, skip or weaken any existing test. If one fails, stop and explain.
  - Do NOT add dependencies. Do NOT start the dev server, log in, use real Firestore, run admin scripts,
    commit a record, commit to git, stash, switch branches, or use GitHub / any cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_50D3_RESULT.md` shows:
- The new test failed first and passes after: a typed remark is frozen normalised and prints as
  "Remark:  …"; a blank remark prints nothing and no marker; a template that does not use REMARK commits a
  document identical to the same commit without a remark; a committed record refuses the edit; a revision
  carries the remark.
- All tests pass, no existing test edited, tsc 0, only the named files changed, 50D2B files in
  `docs/completed/`.

Then the owner checks it himself (admin; **do not commit a complete record**; **do not press Save or
Publish** during this check):
1. Recorder Templates → open Force ISO 7500-1 → Report Blocks → "+ text" block, ID `REM`. Type:
   `{"Remark:  " if REMARK != "" else ""}{REMARK}`
2. Press Verify: no issue about REM.
3. Test Data → tick Tension. Under the Tension direction inputs a box "Remark (prints on the certificate)"
   appears. Type `Grip replaced เปลี่ยนปากจับ`. (Fill the Tension grid as in the 50D2 check if the RESULT
   says the line needs it.)
4. "Show certificate text" → the REM line reads `Remark:  Grip replaced เปลี่ยนปากจับ`.
5. Clear the box, Show again → the REM line is empty, with no red marker.
6. Leave the page without saving. If it saved by itself, delete the REM block and save once, so the
   template is back as it was.
