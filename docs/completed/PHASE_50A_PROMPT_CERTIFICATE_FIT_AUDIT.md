# Phase 50A — Certificate-from-record fit audit (read-only)

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase only reads. The hard part is matching meanings across modules: the record model after 49D–49M,
the PDF renderer, and the Excel Report sheet. Nothing is edited. If you find you are about to change any
file other than the RESULT file, stop. Also stop if the expected branch or folder is wrong.

## Context for a fresh session
- Status and owner decisions so far: `docs/PHASE_49_STATUS.md` ("Next (agreed): Stage 3").
- Governing ADRs: ADR-004 (record-table element, slice-plan pagination), ADR-005 (lifecycle, pinned
  template version), ADR-017 (report blocks; D9 PDF elements read the pinned snapshot).
- Earlier audit in the same style: `docs/completed/PHASE_49A_RESULT.md`. Its findings R1–R7 date from
  **before** 49D–49M. Do not reuse them as fact; re-check any of them that you rely on.
- Verified by the planner (2026-10-12, read from `C:\Users\seela\Desktop\LIMS-New`):
  - `src/services/recordTemplatePrintService.ts` (6,475 bytes, last changed 2026-08-18) is the only
    record→PDF service. It predates Phase 49.
    - `:42-46` `assertPrintable` refuses a **draft** outright.
    - `:35-39` committed, reviewed and superseded records get a red watermark. Only `approved` prints
      clean (`:127-134`).
    - `:49-57` resolves the record's pinned recorder-template version (ADR-005).
    - `:66-75, 85` reads the **live** conversion-rule library at print time. Its own comment says a
      reprint may therefore differ after a rule edit.
    - `:122` renders through `pdfTemplateRenderer.renderTemplateWithContext`.
  - `src/services/pdf-renderers/renderRecordTable.ts` (39,867 bytes, last changed 2026-08-24) also
    predates Phase 49.
  - `src/services/certificateStandards.ts:140` `certificateStandardsList(record)` was built in 49H for
    this stage. 49H RESULT says nothing calls it from a PDF yet.
  - 48F gave PDF templates a scope "Calibration certificate (Record)" (`calibrationRecords`). See
    `docs/completed/PHASE_48F_RESULT.md:33, 253`.
  - Layout reference: the **Report** sheet of the Force workbook. Its cell dump is
    `docs/reference/FORCE_RECORD_FINAL_CELLS.md`. That dump is from before the 4 Excel fixes, so its
    labels and positions are usable but its numbers are not. The 49I golden values are in
    `docs/completed/PHASE_49I_EXCEL_VALUES.md`.

**The problem this phase exists to fix.** The owner wants Stage 3: print a Force (ISO 7500-1) calibration
certificate from a record, with one results table per direction. The print path was built before
directions, record inputs, direction inputs (residual zero) and the standards list existed. Nobody knows
yet how much of it still fits. This audit measures that gap and proposes how to split the build.

**Owner decisions for Stage 3 (2026-10-12).** These are the yardstick:
- O1. The layout follows the Excel **Report** sheet.
- O2. The final certificate prints only when the record is **Approved**. Before that, a preview may be
  viewed, marked with a DRAFT watermark.
- O3. The signature area shows the **name and signature image** of the reviewer and of the approver.
- O4. The fixed wording is English. Data typed into Jobs (customer, item, address and so on) may contain
  Thai and must print correctly.
- Earlier, from project memory (`areas/recorder_force_settle`, `areas/pdf_module_settle`):
  - O5. Both directions go on ONE certificate. Each direction has its own unit, points and resolution.
    An unticked direction does not print.
  - O6. Of the Report items outside C1–C20, only **k per point** and the **lower limit of
    verification** are printed. % of F_N, mean standard force, F′ and the least-squares line are not.
  - O7. Every printed figure must equal the corrected Excel. Exact halves round like Excel ROUND.
  - O8. A reprint must look the same. The certificate remembers the PDF template version used.
    Deleting a PDF template archives it.
  - O9. Dates print as DD/MM/YYYY, Gregorian year.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50A_PROMPT_CERTIFICATE_FIT_AUDIT.md — this file (owner decisions O1–O9 are the yardstick)
  - docs/PHASE_49_STATUS.md — what Phase 49 built, and the open items
  - src/services/recordTemplatePrintService.ts — the record→PDF entry point
  - src/services/pdf-renderers/renderRecordTable.ts — the record table renderer
  - src/services/certificateStandards.ts — the standards list built for this stage
  - In src/services/pdfTemplateRenderer.ts (158 KB), read ONLY: renderTemplateWithContext,
    elementIsDynamic, buildElementSlicePlansForTemplatePage, and the dispatch for 'record-table',
    'report-block-table' and 'report-block-text'. Locate each by name.
  - In src/services/pdfDataResolver.ts, read ONLY the parts that resolve record / recordTemplate
    data sources.
  - src/modules/pdf-template-builder/types.ts — RecordTableElement and the report-block element types
  - In src/types/index.ts, read ONLY the CalibrationRecord type and the types it references
    (directions, record inputs, direction inputs, standardSnapshots, environmentInstrument,
    signatures).
  - docs/reference/FORCE_RECORD_FINAL_CELLS.md — read ONLY the Report sheet part. Find it by
    searching for "Report!". Do not read the other sheets.
  - The UI that starts a record print: find the file(s) with
        git ls-files | Select-String "TemplateBasedRecordPdfGenerator|RecordPdf|recordTemplatePrint"
    and read only the parts that call recordTemplatePrintService.
Do not re-survey anything else. If a question needs a file not listed here, read only that file
and name it in the RESULT, with the reason.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work only in
C:\Users\seela\Desktop\LIMS-New. Never use GitHub or any cloud copy. Do not commit,
and do not ask the owner to commit. Uncommitted work in the tree is normal and must
be left exactly as it is.
Run `npm test` once and record the totals (files and tests) as the baseline.

## Task 1 — Inventory of the Report sheet
From the Report sheet dump, list every item the sheet prints, top to bottom, with its cell address.
Examples: certificate number, customer, UUC details, dates, mode of calibration, calibration range,
inspection result, environment line, per-direction results table and its columns, f0 and the direction
class, lower limit, the standards list, remarks and the signature area.
Mark each item "print" or "not printed" using O6. Do not judge the app yet.

## Task 2 — Fit table
For every "print" item from Task 1, give a verdict: YES (the current print path can print it from a
committed record today), PARTLY, or NO. Add what is missing and the file:line evidence. Then answer
these, each with evidence:
  a. Directions (O5): can the record table print one table per ticked direction, each with its own
     rows, unit and resolution, skipping unticked directions and wholly blank rows? Does it know
     about DIR_IS_ / direction data at all?
  b. Record-level values: can the PDF reach record inputs (REC_), direction inputs (DIR_IN_),
     summary fields per direction, the Job item (UUC_RES/unit) and the temperature instrument?
  c. Standards list: what would it take to print `certificateStandardsList(record)` as a table?
  d. Status gating (O2): what happens today for draft / committed / reviewed / approved / superseded
     / voided? What differs from O2? Watermark wording is "UNAPPROVED…" today; O2 says DRAFT.
     Note in particular that a draft is refused outright today.
  e. Signatures (O3): where are reviewer and approver names and signature images stored, if
     anywhere? Can a PDF element reach them for a record?
  f. Thai data in an English frame (O4): does the record table and text rendering use the Thai-capable
     font from 48B? Name the font path the record table actually uses.
  g. Reprint stability (O8): list every input to the printed numbers or layout that is read live at
     print time rather than frozen. Examples: conversion rules (:66-75), the PDF template itself,
     company info. Does anything record which PDF template version printed a certificate?
  h. Template choice: how does the app decide which PDF template prints a given record (scope
     "calibrationRecords", equipment type, or a manual pick)?
  i. Pagination: with two direction tables of up to 21 rows each, what does ADR-004's slice model
     do? Name the limits that would bite.
  j. Missing data: what does `continueWithNA` do on a certificate? Could "N/A" reach an approved
     certificate without anyone noticing?
  k. Numbers (O7, O9): is the value printed the stored/committed value, or recomputed at print?
     Which formatting/rounding function is used? How are dates formatted?

## Task 3 — Report
Write docs/PHASE_50A_RESULT.md containing:
  1. Pre-work output (full paths) and the baseline test totals.
  2. Short answer (5 lines or fewer): can a Force certificate be printed from a record today, and the
     biggest blockers.
  3. Task 1 inventory table.
  4. Task 2 fit table, then the answers to a–k.
  5. Gaps, smallest first. Each gap is one line: what is missing, which O it serves, rough size
     (small / medium / large), and its dependencies.
  6. A proposed split into phases 50B, 50C, … Each phase gets one goal, ≤5 tasks, and the gate to put
     first. Say which ones can be tested before the Recorder is in real use (only admin test records
     exist, and no real record may be committed with complete data, because a commit takes a real
     certificate number).
  7. Questions the owner must answer before 50B. Phrase them about the lab and the certificate,
     never about code, and multiple-choice where possible.
  8. Anything in this prompt that proved wrong.
  9. `npm test` totals again (must equal the baseline) and `git status` showing that the only new
     entry is docs/PHASE_50A_RESULT.md.

## Constraints
  - READ-ONLY. The only file you may create is docs/PHASE_50A_RESULT.md. Edit nothing else.
  - Do NOT start the dev server, log in, or read or write Firestore. Do NOT run admin scripts.
  - Do NOT commit, stash, switch branches, or touch GitHub / any cloud copy.
  - Do NOT modify, skip or add tests. Do NOT add dependencies.
  - Do NOT open or convert FORCE_RECORD_FINAL.xlsm. Use the cell dump and the 49I values file.
  - Never write "should be fine", "appears to work", or a claim about a file without file:line
    evidence. If something is not verified, write UNVERIFIED and say how to verify it.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_50A_RESULT.md` exists and has all 9 parts:
- Each Report item marked "print" has a YES/PARTLY/NO verdict with evidence.
- There is a proposed 50B+ split.
- There is a list of questions about the lab for the owner.
- The test totals before and after are the same.
- `git status` shows the RESULT file as the only new entry.
