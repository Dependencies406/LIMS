# Phase 60 — Crosshead Displacement: what LIMS can already do (read-only audit)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Read-only, but every answer needs judgment about whether existing Force machinery generalises or is
Force-only. The failure mode is silent: reporting "works" for something that only works for newtons or
for directions named Tension/Compression. Any code change, or any write other than the RESULT file,
stops the session.

## Context for a fresh session
- Governing spec: `docs/CROSSHEAD_E2309_SPEC.md` (owner-approved 2026-10-22). It is the target.
- The Force (ISO 7500-1) chain this must mirror, from completed RESULT files (planner has NOT seen
  the source; every location below is unverified until you open it):
  - Recorder template import: `scripts/importRecorderTemplate.ts`,
    `src/services/__tests__/fixtures/forceIso7500Template.ts` (docs/completed/PHASE_49I2_RESULT.md, PHASE_50H1_RESULT.md)
  - Certificate PDF template script: `scripts/createForceCertificatePdfTemplate.ts` (PHASE_50H2_RESULT.md)
  - Data record PDF template script: `scripts/createForceDataRecordPdfTemplate.ts` (PHASE_54C3_RESULT.md;
    it reads directions "by label, exactly Tension and Compression")
  - Formula engine: `src/modules/recorder/formula/evaluator.ts`, `textFunctions.ts`, `validator.ts` (PHASE_50D3B_RESULT.md)
  - Certificate standards list: `src/services/certificateStandards.ts` (PHASE_49H_RESULT.md)
  - Formula functions and `STD_*` values: `docs/FORMULA_REFERENCE.md` (STD_UCAL/UA/UB/UC are documented as %)
- Problem: nobody knows which parts of the Force chain are generic and which are hard-wired to force.
  Before any Crosshead build phase is written, the gaps must be known.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_60_PROMPT_CROSSHEAD_AUDIT.md — this file
  - docs/CROSSHEAD_E2309_SPEC.md — the target; every section is an audit item
  - docs/FORMULA_REFERENCE.md — Part 1 "Reference-standard values" and Part 2 function list only
  - the source files named in "Context" above, and only what they lead you to for an audit item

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
For each item, answer: WORKS TODAY (with file:line evidence) / GAP (what is missing) /
SMALLEST CHANGE that closes it / FORCE RISK (could the change alter any Force template, record,
certificate or data record?).

 A. Directions: can a recorder template define two directions labelled Ascending and Descending?
    List every place that hard-codes Tension/Compression (record page, commit validation, certificate
    sentences such as Mode of Calibration, 50D1 "Print this element" conditions, data record, scripts).
 B. Formula engine vs spec §3–5: pick the run with the largest |e%| keeping its sign and return the
    matching e_mm; sample standard deviation of 3; two-tailed t-inverse for k at 95.45 % (what does the
    Force template use today?); round UP to 2 significant figures; worst-of class letters; the
    greater-of fixed/relative Table 1 test; CMC band lookup by displacement in mm (is the Force CMC
    lookup newton-only code or a template formula?).
 C. Equipment values (spec §2): can a displacement standard hold U_FIX, U_REL, B_FIX, B_REL and reach
    them per row from formulas? Which existing STD_* slots could carry them, and do their units (% vs mm)
    or any newton conversion (STD_TO_N, quantity type / base unit from Phase 41) get in the way?
 D. Are the STD_* values a record used frozen at commit, so updating the equipment after recalibration
    leaves committed records and their certificates unchanged? Evidence either way.
 E. Is there a non-blocking warning on the record page (spec §6), as opposed to a commit block?
 F. Certificate standards table: can it print Manufacturer; how does "Calibrated Range" work for a
    non-force standard (49H says force standard = range of the conversion equation used)?
 G. 50D3B automatic Remark and the Lower Limit sentence: template formulas or Force-only code?
 H. Unit handling: does a template whose unit is mm work end to end (reporting unit selection,
    kN/N/gf/kgf conversion code, residual-zero inputs, F_N) or does anything force-specific run anyway?
    Can Force-only inputs (residual zero, 3′ reverse run) simply be absent from a template?
 I. Can new scripts for a Crosshead recorder template, certificate and data record follow the three
    Force scripts' pattern without editing those scripts or the Force fixtures?
 J. The PDF Chart element (hidden from the Add panel in 48H): what can it draw today, and could it
    plot per-row record values (x = A, y = E%) for one direction? Describe only; change nothing.

## Task 2 — Report
Write docs/PHASE_60_RESULT.md containing: the pre-work output; a table with one line per item A–J
(status, evidence file:line, gap, smallest change, Force risk); any statement in this prompt or in the
spec that turned out to be wrong; and a proposed split of the build into phases of at most ~5 tasks
each, in order, with code changes before template scripts. No test run is needed (nothing changes),
but report `npm test` file/test counts as a baseline.

## Constraints
  - Read only. The ONLY file you may create is docs/PHASE_60_RESULT.md. Anything else, stop and ask.
  - Do not modify, add or delete code, tests, templates, fixtures, scripts or Firestore data.
  - Do not run import or create scripts against Firestore.
  - Do not add dependencies.
  - If a stated fact in this prompt or the spec turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
docs/PHASE_60_RESULT.md exists with all ten items A–J answered with file:line evidence and a phase
split, the only file this session created or changed is that RESULT file, and the owner hands it back for verification.
