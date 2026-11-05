# Phase 67 — Crosshead Speed: what LIMS can already do (read-only audit)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Read-only, but every answer needs judgment about whether machinery built for Force and Crosshead
Displacement generalises to a speed calculation with a second, per-record time standard. The failure
mode is silent: reporting "works" for something that only works for the thermometer, for one standard
per row, or for mm. Any code change, any data write, or any write other than the RESULT file stops the session.

## Context for a fresh session
- Governing spec: `docs/CROSSHEAD_E2658_SPEC.md` (owner-approved 2026-10-27). It is the target.
- Pattern to mirror: the Crosshead Displacement series (Phases 60–66B), spec
  `docs/reference/CROSSHEAD_E2309_SPEC.md`, audit `docs/completed/PHASE_60_RESULT.md`, status
  `docs/completed/PHASE_66B_STATUS.md`. Files those RESULTs name (planner has NOT opened the source;
  unverified until you open them):
  - recorder template fixtures `src/services/__tests__/fixtures/crossheadE2309Template.ts`,
    `crossheadE2309Rev2Template.ts`; import `scripts/importRecorderTemplate.ts`
  - certificate script `scripts/createCrossheadCertificatePdfTemplate.ts` (+ Rev.2 from 66B),
    data record script `scripts/createCrossheadDataRecordPdfTemplate.ts`
  - standards: `src/services/referenceStandardVariables.ts`, `referenceStandardOptions.ts`,
    `certificateStandards.ts`, `src/services/pdf-renderers/renderStandardsTable.ts`
  - record page: `src/pages/RecordEntryPage.tsx`, `src/modules/recorder/components/DirectionPanel.tsx`
  - number displays `src/services/pdf-renderers/renderRecordTable.ts`, `excelNumberText.ts`; units `src/services/forceUnits.ts`
- Facts seen by the planner in the live LIMS on 2026-10-27 (browser, not code):
  - Equipment type "UTM - Crosshead Speed" exists, series SCS-CHS-26-000.
  - Equipment categories in use: DMN, ELC, FRC, TMP. Stopwatch = CAL-ELC-001, category ELC, status
    **Overdue** (next cal. 22/10/2026), **no constants**, no conversion equation seen.
  - PHASE_60_RESULT item C: a row can only pick a standard that has a Conversion Equation.
- Problem: the speed calculation needs things the displacement template never needed — a second
  standard (stopwatch) picked once per record whose K1–K3 reach the formulas, 9 inputs per row
  (P1, P2, t × 3 runs), a mm/min UUC unit, classes A–F, and a 10-column certificate table.
  Before any build phase is written, the gaps must be known.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_67_PROMPT_CROSSHEAD_SPEED_AUDIT.md — this file
  - docs/CROSSHEAD_E2658_SPEC.md — the target; sections 1–7 are the audit items
  - docs/completed/PHASE_60_RESULT.md — the displacement audit; reuse its findings, do not redo them
  - the source files named in "Context", and only what they lead you to for an audit item

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Work only in the local folder C:\Users\seela\Desktop\LIMS-New. Do not use GitHub or any cloud copy.
Do not commit and do not ask for a commit.

## Task 1 — Audit, item by item (no code changes)
For each item answer: WORKS TODAY (file:line evidence) / GAP / SMALLEST CHANGE that closes it /
RISK to Force or Crosshead Displacement (templates, records, certificates, data records).

 A. Per-record time standard (spec §1, §2): how is the thermometer picked per record (49H)? Is the
    TMP category hard-coded? Could a template declare a second per-record picker limited to ELC?
    Does a stopwatch need a Conversion Equation to be pickable? Can its K1–K3 reach formulas, under
    what variable names, and are they frozen at commit? Does it print in the certificate and
    data-record standards tables (with Manufacturer, and what "Calibrated Range" shows)?
 B. Overdue standards: what happens today when a row standard or the thermometer is Overdue in
    Equipment Control — hidden from the picker, blocked at commit, warned, or silent? Evidence.
 C. Row inputs (spec §1, §3): one row = S, a DMN standard, and P1, P2, t for 3 runs. Which input
    columns pass through the row standard's conversion equation (displacement B1–B3) and can P1/P2
    do so while t and S do not? Any limit on input columns per row, in the grid, Test Data or
    recalculation? Do column unit labels (mm/min, mm, s) work as free text?
 D. Formulas (spec §3–5): point to the displacement Rev.2 template formulas that already do STDEV of 3,
    MAX/MIN, t-inverse for k, ν_eff cap, round-up to 2 s.f., CMC floor, worst-of class letters; state
    what is missing for: speed from ΔD and t, per-run e% (3 values kept, not one), Rep% = max − min,
    classes A–F (six letters), U_std/Bias_std at ΔD_avg (not at the row's nominal), and stopwatch K values.
 E. Unit mm/min (spec header): does a Job item unit "mm/min" flow to the direction unit and r without
    any force or length conversion (forceUnits.ts, 63A reporting-unit hiding, 61A mm output unit)?
 F. Warnings (spec §6): are the Phase 62 summary-field warnings generic enough for the ⅓ rule naming speeds?
 G. Certificate (spec §7): can the per-direction table Setting | Run 1–3 | Average | Error Run 1–3 (%) |
    Rep (%) | k | U (%) | Class (10 columns) fit the 64C/66B page width; are the 64B number displays
    and the 66A Chart element usable as they are (X = S column, Y = v_avg column)?
 H. Equipment type: how does a recorder template bind to an equipment type; any clash with
    "UTM - Crosshead Speed" or with the displacement and Force templates (66B status follow-up note)?
 I. Can new speed scripts, fixtures and tests follow the displacement ones without editing any
    existing script, fixture or test?

## Task 2 — Report
Write docs/PHASE_67_RESULT.md containing: the pre-work output; a table with one line per item A–I
(status, evidence file:line, gap, smallest change, risk); any statement in this prompt or in the
spec that turned out to be wrong; and a proposed split of the build into phases of at most ~5 tasks
each, in order, code changes before template scripts, numbered 67A, 67B, … No test run is needed
(nothing changes), but report `npm test` file/test counts as a baseline.

## Constraints
  - Read only. The ONLY file you may create is docs/PHASE_67_RESULT.md. Anything else, stop and ask.
  - Do not modify, add or delete code, tests, templates, fixtures, scripts or Firestore data.
  - Do not run import or create scripts against Firestore.
  - Do not add dependencies.
  - If a stated fact in this prompt or the spec turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
docs/PHASE_67_RESULT.md exists with all nine items A–I answered with file:line evidence and a phase
split, the only file this session created or changed is that RESULT file, and the owner hands it back for verification.
