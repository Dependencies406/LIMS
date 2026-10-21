# Phase 49A: Can the Recorder do the Force (ISO 7500-1) calculation? Read-only audit

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase is read-only and changes no code. It needs careful reading of the formula
language and the template model. A wrong "yes" here would cost a whole build phase later.

## Context for a fresh session
Stage 2 of the PDF/Recorder plan is the Recorder. The lab's first real use is Force
calibration of UTMs to ISO 7500-1:2018. The owner supplied the lab's final Excel record:
- `docs/reference/FORCE_RECORD_FINAL.xlsm` — the workbook;
- `docs/reference/FORCE_RECORD_FINAL_GUIDE.md` — the owner's guide to it;
- `docs/reference/FORCE_RECORD_FINAL_CELLS.md` — every non-empty cell as text, with
  Excel's cached values. Read this one; you do not need to open the .xlsm.

**Owner decisions (2026-10-08).** These define the method the web must follow. Where they
differ from the Excel, the decision wins.
- **E1:** one certificate may hold Tension only, Compression only, or both. Each direction
  has its own points, standards and units.
- **E2:** every number printed on the certificate must match the Excel exactly, using the
  Excel's sample data, once the owner has applied the four fixes below.
- **E3:** the lab's reference standards (range equations mV/V→kN, constants k1–k4) are
  already entered in LIMS Equipment.
- **E4 (fixes the Excel is getting):**
  - CMC is looked up with the force in **N**. At a shared band edge (e.g. exactly
    2000 N) the **lower** band applies.
  - Resolution r is in the UUC's unit (JobSetup B28) and is converted before use.
  - f0 = the worst UUC residual after force removal (runs 1–3, keeping its sign) / F_N × 100,
    with units converted (ISO 7500-1 Formula (5)).
  - Each direction uses its own units everywhere.
- **E5:** v stays as the Excel computes it: (mean of F1..F3 − F′)/mean × 100.
- **E6:** technicians type readings into the computer during the calibration.
- **E7:** the only recorder templates in LIMS today are test ones.
- Rounding follows Excel ROUND (2.675 → 2.68), as already decided for the PDF module.

**Already known about the app** (verify; do not trust):
- The record page has NO entry from the Jobs screens today. The only ways in are the URL
  `jobs/:jobId/items/:itemId/record` (`src/App.tsx:105`) and the Voided Records link
  (`src/pages/VoidedRecordsPage.tsx:211`).
- `docs/reference/BUG_REPORT_RECORD_LOAD_FREEZE.md` reports a freeze on opening a record.
  It was never reproduced or fixed (`docs/completed/PHASE_43_RESULT.md`).
- Formula builtins (`src/modules/recorder/formula/builtins.ts`): ABS, SQRT, ROUND, TRUNC,
  MAX, MIN, AVERAGE, SUM, RSS, STDEV, TINV, plus `col_*` aggregates in summary context,
  and a ternary instead of IF.
- Template model: `RecorderTemplate`, `RecordSection`, `RecordColumn` (types text, number,
  selection, formula, standard), `SummaryField`, `ReportBlock`, `CustomFunction`
  (`src/types/index.ts` ~:560-1135).

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_49A_PROMPT_RECORDER_FORCE_FIT_AUDIT.md — this file (Context and decisions)
  - docs/reference/FORCE_RECORD_FINAL_GUIDE.md and docs/reference/FORCE_RECORD_FINAL_CELLS.md
  - docs/reference/FORMULA_GRAMMAR.md
  - docs/reference/BUG_REPORT_RECORD_LOAD_FREEZE.md and docs/completed/PHASE_43_RESULT.md
  - src/types/index.ts (Recorder template, record and standard-snapshot types)
  - src/modules/recorder/ (formula/, components/, hooks/)
  - src/pages/RecordEntryPage.tsx and src/pages/RecorderTemplateBuilderPage.tsx
  - the services these use for standards, equipment constants and records

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy — run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/reference/FORCE_RECORD_FINAL_CELLS.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy. Do not run firebase-admin or any script that
touches Firestore.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status
Report the branch and the uncommitted file count.

## READ-ONLY
Change NO file except the new docs/PHASE_49A_RESULT.md. Do not run the dev server and do
not log in. `npm test` is allowed, to report the baseline count.

## Task 1 — Fit table
For each item C1–C20 below, say whether today's Recorder can do it EXACTLY as decided:
  - **YES:** which template feature does it, with a sketch of the template piece
    (section/column/summary/block/custom function and the formula text);
  - **PARTLY:** what works and what is missing;
  - **NO:** what is missing.
Cite file:line for every claim. Where the Excel and the decisions differ, judge against
the decisions.

  C1  Standard force from the mV/V signal: the polynomial of the chosen standard's range
      equation (constant + c1·x + c2·x² + c3·x³, up to x⁵), then converted from the
      standard's output unit to the direction's unit. The standard is chosen per point
      and is the same for all runs at that point.
  C2  q per run = (F_i·f_UUC − F·f_STD)/(F·f_STD) × 100.
  C3  mean q = average of q1..q3; b = max − min of q1..q3.
  C4  v as in E5, only when the reverse run 3′ was entered; otherwise "-".
  C5  a = r/F × 100, with r converted as in E4.
  C6  Point class from the ISO Table 2 limits for q, b, v and a (lowest class whose limits
      all hold; "N/A" if none). Table values are in RelErr rows 15-18.
  C7  f0 as in E4, and its class from the f0 column of Table 2.
  C8  Class of each direction = max(worst point class, f0 class), with N/A carried through.
  C9  ΔT_max per direction = max − min of the start and end temperatures of runs 1, 2, 3, 3′.
  C10 u_rep = STDEV.S(q1, q2, q3)/√3.
  C11 u_res from aZ = r/F_N × 100 and aF = r/F × 100: √(aZ² + aF²)/√3. The 0 point shows
      "-" (UncBudget J7, L7).
  C12 u_cal = k4/2; u_temp = ΔT_max·k1/√3; u_drift = k2/√3; u_lin = k3/√3; u_std = RSS of
      these four. k1–k4 come from the standard used at that point (UncBudget O–Z).
  C13 u_c = RSS(u_rep, u_res, u_std); ν_eff = u_c⁴/(u_rep⁴/2), capped at 1e6;
      k = T.INV.2T(0.0455, ν_eff) — Excel truncates ν_eff to an integer; U = k·u_c.
  C14 CMC lookup by direction and force in N (CMC sheet), lower band at a shared edge.
  C15 Report U = max(U, CMC), rounded to 2 significant figures with Excel ROUND.
  C16 Six preliminary-inspection checks → machine condition "Normal" or "Abnormal".
  C17 Environment line: mean temperature ± max deviation, each to 0.1 °C (Report W26-W29).
  C18 Calibration range and mode of calibration ("Tension", "Compression",
      "Tension and Compression"), from the directions actually filled.
  C19 One or two directions in ONE record (E1). Each direction has its own unit, standards,
      up to 21 point rows including the 0 point, and a residual-zero row. Per-direction
      aggregates (F_N, ΔT, f0, class) must not mix the two directions.
  C20 The list of standards used (environment instrument + every force standard), with
      name, serial, range and due date, frozen at commit.

## Task 2 — The three questions that decide the design
Answer each with evidence:
  a. Can one record hold two directions with separate aggregates (C19)? If not, what is
     the smallest change: a direction column with filtered aggregates, two sections, or
     one record per direction?
  b. Which builtins are missing for C13 and C15 (e.g. LOG10/INT for significant figures,
     integer truncation of ν), and does TINV take a two-tailed probability like
     T.INV.2T?
  c. Do k1–k4 reach a formula as STD_K1..STD_K4 from the standard chosen on THAT row? And
     does the frozen snapshot keep them?

## Task 3 — Getting into a record
  a. List every way a user can reach the record page today, and what a user would have to
     do to open a record for a job item.
  b. From the bug report and the code, list what would have to be true to reproduce the
     freeze, and the owner's exact click steps to try it. Do not try it yourself.

## Task 4 — Report
Write docs/PHASE_49A_RESULT.md with:
  - the pre-work output;
  - the test baseline count;
  - the C1–C20 table (YES / PARTLY / NO, how or what is missing, file:line);
  - the Task 2 answers;
  - the Task 3 answers;
  - a closing list of the gaps, smallest first, each with a one-line description of the
    change it needs. Do NOT design or build anything beyond that line.

## Constraints
  - Read-only: the ONLY file you create or change is docs/PHASE_49A_RESULT.md.
  - Never assert what you have not read. Mark anything you could not verify as UNVERIFIED.
  - If anything in this file proves wrong, say so in the report. Do not work around it.
```

## Done when
docs/PHASE_49A_RESULT.md exists, covers C1–C20 and Tasks 2–3 with file:line evidence, and
`git status` shows no other change.
