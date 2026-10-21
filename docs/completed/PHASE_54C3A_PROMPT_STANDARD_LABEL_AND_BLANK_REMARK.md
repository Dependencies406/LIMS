# Phase 54C3A — Record table prints the standard's name; a blank free Remark is not missing data

## Model and effort
**Claude Opus 5.5 · Effort: High**
A small code phase that clears two of the four 54C3 gate STOPs (rulings 1A and 4A, `docs/PHASE_54C3_RESULT_STOPPED.md` §3).
Both changes are in shared print code, so a mistake shows on every certificate and data record, not only the Force one.
The proof is new tests that print through the real renderer, plus the whole existing suite unchanged and green.
**STOP rather than work around it** if any of these happens:
- an existing test fails, or would need editing, after the change (one may pin the raw key or the missing-remark warning);
- the four places that turn a record cell into text (facts below) cannot all use the one new lookup;
- a record table draws and measures a standard cell with different text;
- the change would touch a recorder template, a fixture, Firestore rules, the builder UI or any file outside the list below.

## Context for a fresh session
- Why: `docs/PHASE_54C3_RESULT_STOPPED.md` §2a (STOP 1), §2f (STOP 4), §3 (rulings). Owner rulings 2026-10-21: 1A, 2A, 3A, 4A, 5 accept,
  6 accept (`docs/PHASE_54_STATUS.md`, "Owner rulings on the 54C3 gate"). This phase does 1A and 4A only. 54C3 is re-run after it.
- The Excel text to reach: RawData B / UncBudget B print `CAL-FRC-003 - Tensile 2-20 kN` (`docs/reference/FORCE_RECORD_FINAL.xlsm`,
  read with openpyxl in 54C3: RawData B16, B17, UncBudget B7).

Verified facts. The 54C3 session read these on 2026-10-21; locate each by content if a line moved:
- A row holds its standard as `<equipmentId>::<equationId>` (`referenceStandardVariables.ts:222-227`). The live equation id is a
  Firestore auto-id (`conversionEquationService.ts:110-115`).
- The record freezes one `ReferenceStandardSnapshot` per used key in `record.standardSnapshots` (`types/index.ts:799-840`, field
  `:1385`). Fields used here: `equipmentId`, `equipmentCode`, `equipmentName`, `displayName` ("<equipment name> — <equation name>",
  em dash). Commit writes them (`calibrationRecordService.ts:646-663`). A Draft preview carries them too
  (`calibrationRecordService.ts:1735`, `buildDraftPreview`).
- The equation name already has a helper, not exported: `equationName(snapshot)` in `renderStandardsTable.ts:139-143` (the
  displayName without its leading "<equipmentName> — ").
- The read-only grid shows `displayName` (`RecordEntryPage.tsx:457-463`). The editable grid maps key → label and falls back to the
  key when there is none (`recordingGridDocument.ts:671-676`). Neither is changed here.
- The PDF record table prints a string cell as it is: `formatRecordValueForPdf` (`renderRecordTable.ts:231-282`; null → '' at
  :237, string → `String(display)` at :281). It is called in exactly four places, which must stay in step:
  `renderRecordTable.ts:940` (layout widths), `:1183` (row heights), `:1314` (draw), `pdfTemplateRenderer.ts:1418` (page
  measure). unverified: whether the builder canvas preview calls it too. Check, and report.
- Free remark: `record.directions.<id>.remark` is stored only when the text is not blank (`types/index.ts:1300-1307`).
  `validateTemplate` reports an absent key as missing (`pdfDataResolver.ts:567-597`). The one existing exemption is
  `isRecordSignatureKey` (`pdfDataResolver.ts:45-48`), used by `validateTemplate` (`:573`) and by the renderer's text path
  (`pdfTemplateRenderer.ts:978-981`) and one more path at `:1034-1035`. Read which one that is.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_54C3A_PROMPT_STANDARD_LABEL_AND_BLANK_REMARK.md — this file
  - docs/PHASE_54C3_RESULT_STOPPED.md §2a, §2f, §3
  - src/services/pdf-renderers/renderRecordTable.ts — formatRecordValueForPdf and its three call sites
  - src/services/pdfTemplateRenderer.ts — measureRecordTableHeights (the fourth call site), the text path at :960-985 and :1030-1040
  - src/services/pdf-renderers/renderStandardsTable.ts :130-155 (equationName)
  - src/services/pdfDataResolver.ts :30-50 and validateTemplate
  - src/types/index.ts ReferenceStandardSnapshot and RecordDirectionData.remark
Do not survey other files. If you need one, name it and why in the RESULT.
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never use GitHub or a cloud copy.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui. Uncommitted work is normal: do not commit, do not ask for a commit or a clean tree.
Baseline: npm.cmd test (54C3 RESULT: 225 files / 3849 tests) and npx.cmd tsc --noEmit. Record both.

## Task 1 — Gate (report before writing code)
  a. List every caller of formatRecordValueForPdf (grep the whole of src/), with file:line. If any is not one of the four in
     the facts, say what it prints and whether it must get the label too.
  b. List every existing test that prints a record table with a 'standard' column, or asserts the missing-data list of a
     template that reads record.directions.<id>.remark. For each: will its expectation change? Any "yes" = STOP.
  c. Say which path pdfTemplateRenderer.ts:1034-1035 is, and whether a blank remark can reach it.
STOP and report if any answer contradicts this prompt.

## Task 2 — The standard's name in a record table (ruling 1A)
  - One shared helper, exported, e.g. `recordStandardLabels(record): Record<string, string>` in a small new file
    src/services/pdf-renderers/recordStandardLabel.ts. Key = the snapshot key; label =
    `${equipmentCode || equipmentId} - ${equationName(snapshot)}`, ASCII " - " (as the Excel). Move or export equationName
    so renderStandardsTable and the new helper use the SAME function; renderStandardsTable's output must not change.
  - formatRecordValueForPdf gets the labels as one more optional parameter (or inside the conversion context — your
    choice, say why). Rule: column.type === 'standard' AND the value is a string AND a label exists → the label;
    otherwise exactly today's output (a key without a snapshot still prints the key, as the grid does).
  - All four call sites pass the labels, built once per table from the record being printed.
  - Nothing else changes: number, formula and text columns print as before.

## Task 3 — A blank free Remark is not missing data (ruling 4A)
  - Next to isRecordSignatureKey, one exported helper, e.g. `isRecordDirectionRemarkKey(key)`: true exactly for
    `record.directions.<one id>.remark` (no deeper path, no other field).
  - validateTemplate does not report such a key when it is absent or blank; the renderer prints '' for it, never the
    missing-data label, even with Continue — the same treatment as a signature key, at the same places.
  - A remark that is present prints as today.

## Task 4 — Tests (new file(s) only; do NOT edit existing tests)
  src/services/__tests__/phase54c3aStandardLabelAndRemark.test.ts, through pdfTemplateRenderer.renderTemplateWithContext
  with a fake jsPDF (copy the harness pieces you need from phase50h2ForceCertificatePdfTemplate.test.ts):
  1. A direction record table with M_PT and M_STD on the golden Force record (FORCE_REV3_TEMPLATE, 49I rows, the 50H2
     goldenRecord standardSnapshots): the STD cells print "CAL-FRC-003 - Tensile 2-20 kN" / "CAL-FRC-004 - Tensile 10-100 kN"
     (Compression: "… Compressive …"), row by row as the EXCEL rows name them; no printed text contains "::".
  2. Draw and measure agree: the same table, with a column narrow enough that the label wraps, gives the same row heights
     from measureRecordTableHeights and from the draw (or prove it the way 50B's tests do).
  3. Fallbacks: a key with no snapshot prints the key; a snapshot without equipmentCode uses equipmentId; a non-standard
     column holding the same string prints it unchanged; null prints ''.
  4. renderStandardsTable 'dataRecord' and certificate layouts print exactly as before (golden cells, e.g. the 54C1
     expectations) — equationName moved, output unchanged.
  5. Remark: a template with a text element on record.directions.T.remark —
     absent → missingData has no entry for it and nothing prints, also with showMissingDataAsNA;
     "" → the same; "Machine adjusted" → prints it; record.directions.T.remarkX and record.directions.T.rows stay
     reported as missing (the exemption is exact). Signature keys behave as before.
  Prove each new assertion bites: break the code once (e.g. drop the label at the draw site only), see the test fail,
  restore it; report what failed.
Run the new test, then npm.cmd test and npx.cmd tsc --noEmit.

## Task 5 — Report
Write docs/PHASE_54C3A_RESULT.md: pre-work output; test counts before/after; tsc; Task 1 answers with file:line; files
changed with line ranges (if a file uses CRLF line endings, keep them: report its line count and CR count before and
after the edit, which must stay equal); what each change does; the mutation checks; what in this prompt proved wrong.
No owner screen check in this phase: the owner checks both changes on screen together with the 54C3 re-run (its
data-record template has the Standard column). Then update the 54C3A row of docs/PHASE_54_STATUS.md (built /
stopped, counts). Change nothing else in that file.

## Constraints
  - Touch ONLY: src/services/pdf-renderers/renderRecordTable.ts, src/services/pdfTemplateRenderer.ts,
    src/services/pdf-renderers/renderStandardsTable.ts (equationName only), src/services/pdfDataResolver.ts,
    one new helper file under src/services/pdf-renderers/, the new test file(s), docs/PHASE_54C3A_RESULT.md (new),
    docs/PHASE_54_STATUS.md (the 54C3A row only). Anything else, stop and ask.
  - Do NOT modify existing tests. Do NOT change fixtures, recorder templates, Firestore rules or the builder.
  - Do NOT add dependencies. Do NOT commit. Do NOT deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_54C3A_RESULT.md` shows the new tests green, the full suite above 3849 with nothing failing, tsc 0, no existing
   test edited, and only the allowed files changed.
2. No owner screen check now. The owner checks both changes on screen in the 54C3 re-run (the Standard column prints
   "CAL-FRC-003 - Tensile 2-20 kN"; a record without a free Remark prints with no missing-data warning).
3. Then 54C3 is re-run with the rulings: 2A (front pages, 10 pages / 6 for one direction), 3A ("v_eff"), 5 and 6 accepted,
   and the RawData residual row's standard printed as "-" (deliberate). The planner rewrites the 54C3 prompt for that.
