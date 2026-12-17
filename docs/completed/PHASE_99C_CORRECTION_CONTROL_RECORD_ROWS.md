# Phase 99C — Correction: Control Record positions, then finish the phase

## Model and effort
**Claude Opus 5.5 · Effort: High**
The correction itself is small; the rest of the phase (script, layout, tests) still has to be done, with the same silent
failure mode: a text that does not fit its box is cut without a warning. Same STOP rules as the phase prompt.

## Context for a fresh session
Previous RESULT: `docs/PHASE_99C_RESULT.md` — stopped at the Task 1 gate, rightly. The planner read the code and confirms:
section 1 of the Control Record has FIVE rows (equipmentExportService.ts :327-333), so everything after Usage Criteria is
7 mm lower than the prompt said. The planner was wrong.

Rulings on RESULT section 6:
1. Today's positions are kept: the figures of RESULT 3.1, the history table from y179 to y233 (54 mm).
2. The invisible white rectangle (Register, Usage Log) is not reproduced. It is an intended difference.
3. The company text starts at x40, logo or no logo. It is an intended difference.

`docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md` is already corrected in place: Task 2 c) and the intended differences, and
also Task 4 d), which asked for something C2 rules out: a part that fits on one page prints on EVERY page, so only the part
that runs over prints each row or line once.

State on disk (planner, 2026-12-17): HEAD 53b74df; the gate test `src/services/__tests__/phase99cEquipmentTemplates.test.ts`
exists and is red; no script; package.json unchanged.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_99C_CORRECTION_CONTROL_RECORD_ROWS.md — this file
  - docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md — the corrected phase prompt, and the files in its read list
  - src/services/__tests__/phase99cEquipmentTemplates.test.ts — the gate test of the first run
If you are the session that did the first run, read again only this file and the phase prompt.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
As in the phase prompt, with the same expected branch and HEAD.

## BASELINE
Run the list command of the phase prompt. Expected: exactly one file, the gate test above. Then do NOT run the suite now;
the baseline is 369 files / 6,808 tests, 0 failed, without that file. Any other file: report the list, run npx vitest run
and npx tsc --noEmit once, and record the counts (the gate test is expected to fail).

## Task 1 — the gate, again
In the gate test only: correct the Control Record figures to the phase prompt's, and add the white rectangle and the x40
start to its intended differences, each matched by its own entry, not by a general exclusion. Run the test: 3 passed.
Nothing else starts until it passes. Any other difference: STOP and report it.

## Task 2 — the rest of the phase
Tasks 2 to 6 of docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md, as corrected. The script needs its own db type with batch(),
since the imported ScriptDb has none.

## Task 3 — Report
Write docs/PHASE_99C_CORRECTION_RESULT.md with everything Task 7 of the phase prompt asks for, OWNER STEPS in Thai
included. Leave docs/PHASE_99C_RESULT.md as it is.

## Constraints
  - Those of the phase prompt, with docs/PHASE_99C_CORRECTION_RESULT.md in place of docs/PHASE_99C_RESULT.md.
  - Do NOT run the script against Firestore, not even report-only.
  - If a stated fact in this file or the phase prompt turns out to be wrong, STOP and report it. Assume there is still an
    error and find it.
```

## Done when
The "Done when" of `docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md`, read with `docs/PHASE_99C_CORRECTION_RESULT.md`.
