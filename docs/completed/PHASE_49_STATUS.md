# Phase 49 (Recorder Stage 2, Force / ISO 7500-1): status

Last updated: 2026-10-12 (after 49J / 49K). Branch feature/trace-ui, HEAD 53d04b2 plus uncommitted work (the
owner commits on his own timing). Owner decisions live in project memory
(`areas/recorder_force_settle`). Each phase's details are in its RESULT file.

## How to resume in a new chat
1. Open a new chat in the LIMS-New project. Attach the latest RESULT file (or say which phase).
2. Press "Add folder" → `C:\Users\seela\Desktop\LIMS-New`.
3. The planner reads this file, project memory, and the RESULT files in `docs/completed/`.

## Done (files in docs/completed/)
| Phase | What it delivered |
|---|---|
| 49A | Fit audit of the recorder vs the Force Excel (C1–C20, gaps 1–12) |
| 49B | LOG10/INT, duplicate standard column rejected, UUC_RES / UUC_TO_N from the Job item |
| 49C | Record button in Jobs (admin only while in development) |
| 49D | Record inputs: checkboxes and text, REC_<ID>, inspection must be ticked to commit (Abnormal blocks) |
| 49E | Temperature rounds: no RH, round labels, rounds skipped by an unticked box; ENV_RH_ retired |
| 49F | Directions engine: per-direction rows, unit, resolution/unit override, summaries; DIR_IS_<ID>; commit only ticked directions |
| 49F2 | Directions screens: builder Directions card, Test Data "Preview as direction", one panel per ticked direction; F5 "no calibration point entered" |
| 49G | Column formulas may read a summary field built only from typed columns (e.g. `FN = col_max(M_PT)` → `M_PT / SUMMARY_FN * 100`); such fields are computed first over rows that hold data. Column names need the section prefix. Owner-checked 2026-10-10 |
| 49G2 | Residual zero per direction: template "Direction inputs" (e.g. Z1–Z3) shown in each direction panel, read in formulas as `DIR_IN_<ID>` (not DIN_, to avoid clashing with a section DIN); blank is never 0; a blank or non-number box in a ticked direction blocks commit (owner G2-1); frozen at commit, copied on revision. Owner-checked 2026-10-10 |
| 49H | Standards list for the certificate: technician picks the temperature instrument (TMP only, one per record, required to commit); new Traceability field on equipment; frozen snapshot adds equipment name/traceability; `certificateStandardsList` (thermometer first with Capacity, one line per device, all equation ranges joined, "-" for blanks) ready for Stage 3. Owner-checked 2026-10-11 |
| 49I | Force ISO 7500-1 template as a tested file: all 540 values of both directions equal the fixed Excel (`FORCE_RECORD_FINAL.xlsm`, 4 fixes applied); lower limit = r (converted) × 400/200/100/67; Thai typing guide |
| 49I2 | `npm.cmd run import:template` creates a template from a file as a draft (report-only unless `--apply`; refuses a duplicate name). Force template imported 2026-10-11 as draft under Universal Testing Machine; Test Data 2 kN row and summary owner-checked 2026-10-11 |
| 49J | Test Data looks like the record page: Job item box, record inputs, named temperature rounds, one panel per ticked direction, grey variable names (Test Data only), live calculation, nothing saved |
| 49K | On screen, wholly blank rows are ignored by summaries (as commit does); a summary waiting on another shows grey, not red; the same in View calculation |
| 49K corr. | A summary over a formula column that is waiting is grey, and a genuine error stays red. Summaries now sit on their own "Summary" tab (TREB add_tab was off, so they had been written onto Sheet 1 on every screen). Owner-checked 2026-10-12 |
| 49L (+corr.) | A wholly blank row shows nothing in its formula cells. View calculation matches the grid's colour (waiting is grey, a genuine error is red) and names the root missing inputs ("Waiting for: …"). A stray scratch test was removed. Owner-checked 2026-10-12 |
| 49M | The section band over the grid no longer turns black to the right. TREB painted a merged band only into two tiles, so the band is now unmerged with every cell tinted. Owner-checked 2026-10-12 |

## Current
Nothing in progress. 49L, the 49L correction and 49M closed 2026-10-12. Next agreed: Stage 3.

## Next (agreed)
| Phase | Scope |
|---|---|
| Stage 3 | Printing certificates from records, including one table per direction |

## Open items (not decided or deferred)
- **Unit conversion** (kN/N/gf/kgf): e.g. a load cell outputting kN does not convert when N is
  chosen. Deferred by the owner until the Record structure is stable.
- **Revision does not copy `reportUnit` / column units** (found in 49D, pre-existing). Owner
  has not decided whether to make it a phase.
- **Restore backup on a template without directions** may leave the grid showing old values
  until reload (found in 49E/49F2, pre-existing). Not decided.
- **Test Data column order:** inputs are listed before formula columns regardless of the set
  order (pre-existing). Not decided.
- **Help text / variable list / autocomplete** do not describe REC_, UUC_, DIR_IS_, DIR_IN_ or SUMMARY_
  in column formulas (`FormulaHelpModal.tsx`, `formulaVariableList.ts`, `formulaSuggestions.ts`).
  Stale comments: `variableDocs.ts:56`, `evaluator.ts:50` (ENV_RH). Not scheduled.
- **Verify does not report a loop between summary fields** (A reads B, B reads A). Pre-existing,
  found in 49G.
- **Template "test"** is active on "Compression Testing Machine" for testing. Archive it if that
  equipment type is used for real jobs before the Record button opens to technicians.
- While testing, **never commit a record with complete data**: a successful commit takes a real
  certificate number.
- **Traceability is set only through Equipment → Edit** (49H). The registration wizard and the CSV export do not have it. Fill it for every real standard before certificates are printed.
- **A CAL-TMP device must exist in Equipment** for the temperature-instrument list to offer anything.
- **Excel Report A77/V77 (lower limit)** still prints "r × 100 = 1 kN" (unit not converted, class 3 uses 50). The app uses the owner's rule (converted r, 400/200/100/67). Fix the Excel to match.
- **Running admin scripts in PowerShell:** use `npm.cmd`, not `npm` (plain npm drops the `--` options). The service-account key lives outside the project folder.
- **One unidentified test failure** in one full run during 49I2 (next three runs green). If it reappears, note the `FAIL` line.
- **Report-block cell reading a failed summary** still shows red "'SUMMARY_X' is not a known summary field." (49K fixed summary fields only).
- **Test Data starts with one row** (49J). Since 49K, extra blank rows no longer hold the summary, so it could start like a record. Not decided.
- **MockupHarness** (old Test Data) is dead code in RecorderTemplateBuilderPage.tsx, kept for its tests. Removal needs the owner to see the diff.
- **Drafts saved before the 49K correction** of a template with summary fields may have summary label text in the first column and a cleared standard in rows 1–5 (summaries were written onto Sheet 1 and autosaved). Check any such draft (only admin test drafts are expected, since Record is admin-only).
- **The Summary tab shows column letters and row numbers** (Sheet 1 does not). Cosmetic.
