# Phase 88 — Extensometer: what LIMS can already do (read-only audit)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Read-only, but every answer needs judgment about whether machinery built for Force, Crosshead Displacement
and Crosshead Speed stretches to ISO 9513: three ranges per record, a second table of gauge-length rows that
the ranges look up, a per-record instrument that may come from two categories, a template constant that must
block commit, and record-level checks across ranges. The failure mode is silent: reporting "works" for
something that only works for one direction, one table, one category or a warning that does not block.
Any code change, any Firestore read or write, or any write other than the RESULT file stops the session.

## Context for a fresh session
- Governing spec: `docs/EXTENSOMETER_ISO9513_SPEC.md` (owner-approved 2026-11-29). Rulings X1–X9 in §0,
  inputs §1, equipment values §2, calculations §3–4, outputs §5. It is the target.
- Series status: `docs/PHASE_88_STATUS.md`.
- Pattern to mirror: the Crosshead Speed series. Its audit `docs/completed/PHASE_67_RESULT.md` (items A–I, with
  file:line evidence) and status `docs/completed/PHASE_67H_STATUS.md`. Reuse those findings; do not redo them.
  Facts the planner read in those two files (NOT in the source; unverified until you open the source):
  - Thermometer: one per record, `environmentInstrumentId`, list = Equipment Control category `'TMP'` hard-coded
    (`RecordEntryPage.tsx:339-353`), frozen by `toEnvironmentInstrumentSnapshot` (`certificateStandards.ts:51-70`)
    (67_RESULT item A, as of Phase 67 — 67A changed this area since).
  - 67A added per-record standards: template `recordStandards`, record-page picker, commit snapshot with
    constants; constants live in the `equipmentControl/{id}/constants` subcollection (`loadEquipmentConstants`).
    67B added formula names `RSTD_<ID>_K<n>` (67H_STATUS rows 67A, 67B).
  - Row formulas reach the row standard as `STD_K1…K4`; displacement applies no conversion equation to typed mm
    (67_RESULT item C). Formula building blocks already used: STDEV of 3, MAX/MIN, RSS, ν cap, `TINV(0.0455, ν)`,
    round-up 2 s.f., worst-of class + `letter()` (67_RESULT item D, `fixtures/crossheadE2309Template.ts`).
  - Warnings: Phase 62 summary-field `warning`, shown when the field = 1, per direction, opt-in
    `showSummaryWarnings` (`DirectionPanel.tsx:505-513`); they warn, they do not block (67_RESULT items B, F).
  - Template ↔ equipment type binding and `recorderTemplateActiveLocks/{typeId}` (`recorderTemplateService.ts:460-525`);
    a draft record takes the item's type from the Certificate Number Manager config
    (`calibrationRecordService.ts:1423-1446`) (67_RESULT item H).
  - Speed template fixture `crossheadE2658Template.ts` (46 columns, record prefix CHS); scripts
    `createCrossheadSpeedCertificatePdfTemplate.ts`, `createCrossheadSpeedDataRecordPdfTemplate.ts` (67H_STATUS).
- Facts from the owner (2026-11-29, planner chat):
  - The gauge-length caliper (Mitutoyo CD-12"ASX, cert ML26-4021) is NOT registered in Equipment Control.
  - LIMS has NO equipment type "Extensometer" and NO SCS-EXT certificate series yet (SCS-EXT-26001 came from Excel).
- Problem: before any build phase is written, the gaps between LIMS today and the spec must be known, with the
  smallest change for each and its risk to the three existing calibration types.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88_PROMPT_EXTENSOMETER_AUDIT.md — this file
  - docs/EXTENSOMETER_ISO9513_SPEC.md — the target; §0–§5 are the audit items
  - docs/completed/PHASE_67_RESULT.md — the speed audit; reuse its findings, do not redo them
  - docs/completed/PHASE_67H_STATUS.md — rows 67A–67H only: what the speed build added after the audit
  - the source files named in "Context", and only what they lead you to for an audit item

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at f78d7d6 (docs/completed/PHASE_87A_RESULT.md) or later if the owner has
committed since — report what you find. 87A also listed a second worktree
(.claude/worktrees/phase-75-email-code-login-5aad3b) — leave it alone.
Work only in the local folder C:\Users\seela\Desktop\LIMS-New. Do not use GitHub or any cloud copy.
Do not commit and do not ask for a commit.

## BASELINE
Not needed: this phase changes no file outside docs/. Do not run vitest, tsc or build.

## Task 1 — Audit, item by item (no code changes)
For each item answer: WORKS TODAY (file:line evidence) / GAP / SMALLEST CHANGE that closes it /
RISK to Force, Crosshead Displacement or Crosshead Speed (templates, records, certificates, data records,
template verifications).

 A. Ranges (X2, spec §1): up to 3 ranges per record, each with its own direction Increasing or Decreasing
    (two ranges may have the same direction), ≤ 20 points each, and per-range inputs "Le used" and "r used".
    Can the directions engine (49F) declare 3 directions with these labels and per-direction inputs? Does
    anything (record page, certificate scripts such as `ascendingAndDescending`) assume the labels
    "Ascending"/"Descending" or at most 2 directions?
 B. Gauge-length table (spec §1, §3): up to 10 rows (Le nominal, method Direct/Indirect, 3 readings) that are
    NOT part of any range. Can a template hold a second row table independent of the directions? Can a range
    formula find "its" gauge-length row by the range's "Le used" and read L′e, s(3 readings), q_Le from it?
    Can the system class be the worst of the gauge-length class and all range classes (aggregation across
    tables and directions)?
 C. Record inputs (X1, spec §1): system block (Contact/Non-contact, gauge-length type, Digital/Analog,
    calibration factor text), non-contact fields printed "-" for Contact, preliminary inspection 8 checks
    Normal/Abnormal + note, As-found/As-left, resolution inputs (Digital l_max,obs, l_min,obs, unit, last digit;
    Analog b, a, i). Which record input kinds exist (49D) — choice, number, text — and can a formula or a
    certificate text branch on a choice value?
 D. Per-record gauge-length instrument (X5, spec §2, §4 u_L): one instrument per record, picked from EITHER the
    caliper OR CAL-DMN-001/002. Can 67A `recordStandards` limit a picker to two categories (or a list)? Does
    a per-record standard need a Conversion Equation to be pickable? Can `RSTD_<ID>_K<n>` give U_GL, k,
    resolution, correction for the caliper, and U_std(L′e) = max(K1, K2/100·L′e) when a DMN is picked —
    i.e. can one formula work for both kinds? Is it printed in both standards tables? Thermometer (TMP) stays.
 E. New DMN values (spec §2): α (%/°C), T_std (°C), res_std (µm) for CAL-DMN-001/002. Where can they live
    (e.g. new constants K5–K7 in the constants subcollection)? Would adding constants to DMN-001/002 change
    any number, missing-constant red line, verification result or committed snapshot of the Crosshead
    Displacement or Speed templates? Are extra constants frozen at commit?
 F. Template constant u_op with commit REFUSED while empty (X7): do templates have constants a formula can
    read? Is there ANY mechanism that blocks commit on a template condition (as opposed to Phase 62 warnings)?
    Smallest change.
 G. Calculations (spec §3–4): name what already exists and what is missing for: q_i, qb_i (µm) and the run with
    the largest |qb|; r from Digital or Analog inputs; ISO Table 2 bias/resolution class with "rel OR abs";
    apparatus class from Table B.1 (EB/x·100 ≤ rel OR EB·1000 ≤ abs) with classes 0.2/0.5/1/2 and
    "Out of class"; mean of the range's 6 temperatures; cos; ν_eff with two type-A terms (u_b and u_GL,rep);
    k from truncated ν_eff; printed U rounded UP to 2 s.f. with NO CMC floor (X6).
 H. Record-page warnings (spec §3): fewer than 5 points in a range; adjacent spacing > 1/3 of range width;
    l_max/l_min of the WHOLE record needs more ranges than recorded (ISO 8.3.3 — across all ranges);
    temperature outside 18–28 °C or spread > ±2 °C. Which fit the Phase 62 per-direction warning as it is,
    and which need a record-level warning?
 I. Equipment type "Extensometer" and SCS-EXT series (owner: neither exists): what creates them — data the
    owner enters in the app (which screens) or code? Any hard-coded list of types, series or record prefixes?
    What record prefix would the template use, and does it clash with anything?
 J. Caliper in Equipment Control (owner: not registered): which existing category fits, or is the category
    list fixed in code? Which fields/constants it needs for item D, and whether it must have a Conversion
    Equation or a capacity to be pickable and to print in the standards tables.

## Task 2 — Report
Write docs/PHASE_88_RESULT.md containing: the pre-work output with HEAD; a table with one line per item A–J
(status, evidence file:line, gap, smallest change, risk); any statement in this prompt or in the spec that
turned out to be wrong; questions for the owner phrased as lab questions (not code questions); and a proposed
split of the build into phases of at most ~5 tasks each, in order, code changes before the template, then the
certificate script, then the data record script (X3), numbered 88A, 88B, … — say for each whether it can
follow the 67E–67H files without editing any existing script, fixture or test.

## Constraints
  - Read only. The ONLY file you may create is docs/PHASE_88_RESULT.md. Anything else, stop and ask.
  - Do not modify, add or delete code, tests, templates, fixtures, scripts, docs or Firestore data.
  - Do not run import or create scripts, and do not query Firestore.
  - Do not run vitest, tsc or build (nothing changes).
  - Do not add dependencies.
  - If a stated fact in this prompt or the spec turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_88_RESULT.md` exists with all ten items A–J answered with file:line evidence, the owner questions
and a phase split; the only file this session created or changed is that RESULT file; and the owner hands it
back to the planner for verification.
