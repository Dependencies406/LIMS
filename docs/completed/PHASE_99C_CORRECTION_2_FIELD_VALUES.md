# Phase 99C — Correction 2: long field values, then finish the phase

## Model and effort
**Claude Opus 5.5 · Effort: High**
Two small changes to the script, then the parts never reached: Task 5 (look at the six PDFs) and the final checks. The
hard part is Task 5: judge it with your eyes, not only with the tests. STOP if a renderer, service or Builder file would
have to change, an existing test fails, or anything stated here is false.

## Context for a fresh session
Previous RESULT: `docs/PHASE_99C_CORRECTION_RESULT.md` — gate green, script written, 31 of 32 tests pass, stopped at
Task 4 e). The planner read the script and the 4e test: the script follows the phase prompt. The stop was right; the
planner's 9.5 line height holds for Latin, not for Thai.

Rulings on RESULT section 9:
1. Choice A (planner): the value box stays as it is. A two-line Thai field value may touch the grey (#dcdcdc) row line over
   or under it, by 0.8 pt at most. Nothing else may touch anything.
2. C5 (owner, 2026-12-17): a value longer than its box is NOT cut. The rest prints in the same box on the next page.
   Mechanism (read in pdfTemplateRenderer.ts: planTextElement, and the 'text' branch of renderElementInSubPageContext): a
   text with paginationMode 'dynamic' is sliced by floor(height / lineHeight) lines per page; one that fits still prints on
   every page. So only `paginationMode: 'dynamic'` is added, and repeatOnOverflowPages stays at its default.
3. Logo: "contain" stays (undistorted, as on the certificates). It is an intended difference.

Whole suite after the previous run (its RESULT, section 8): 370 files / 6,840 tests, 1 failed = the 4e test this correction
settles; no existing test failed. Before 99C: 369 files / 6,808 tests, 0 failed.

State on disk (planner, 2026-12-17): HEAD 53b74df; changed since the 99B RESULT, outside docs: package.json,
scripts/createEquipmentPdfTemplates.ts, src/services/__tests__/phase99cEquipmentTemplates.test.ts.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_99C_CORRECTION_2_FIELD_VALUES.md — this file
  - docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md — the phase prompt (Tasks 5 and 6, Constraints)
  - docs/PHASE_99C_CORRECTION_RESULT.md — what is built
  - scripts/createEquipmentPdfTemplates.ts and src/services/__tests__/phase99cEquipmentTemplates.test.ts
If you are the session that did the previous run, read again only this file.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
As in the phase prompt, with the same expected branch and HEAD.

## BASELINE
Run the list command of the phase prompt. Expected: exactly the three files named under "State on disk". Then do NOT run
the suite now. Any other file: report the list, run npx vitest run and npx tsc --noEmit once, and record the counts.

## Task 1 — the script
Add paginationMode 'dynamic' to these value elements, and to nothing else:
  - Control Record: the equipment ID under the title and every field value of CONTROL_RECORD_SECTIONS
  - Usage Log: the equipment ID and name under the title, and the four summary values (Serial No., Category, Location,
    Custodian)
The frame, the statistics, the notes and every position stay as they are. Update the comment at FIELD_VALUE_BOX.

## Task 2 — the tests (phase99cEquipmentTemplates.test.ts only)
  a) 4e: in the two-line value test only, allow a field value's own ink to overlap a #dcdcdc row line by 0.8 pt at most.
     Any other overlap still fails, and collisions() stays strict for every other test.
  b) New: a Control Record value of three lines (Latin, then Thai) gives two pages: lines 1-2 on page 1, line 3 in the same
     box on page 2, the joined lines equal the whole value, every other part whole on both pages. The same for a two-line
     Location on the Usage Log.
  c) New: with ordinary values the page count is what it was before Task 1 (1 page for equipment A with its 2 events;
     state the number of pages for the 60 logs and the 30 events before and after).
  d) Add the logo ruling to the intended list.
Run the file: 0 failed. Nothing else starts until it passes.

## Task 3 — Task 5 of the phase prompt: look at them
Six PDFs, as described there, plus two more template PDFs: the Control Record with a three-line value, and the Usage Log
with 60 logs. Use a logo that is not 2:1 in one of them. List what you saw for each, good and bad. Fix only what differs
from today beyond the intended list; a fix that needs another file: STOP.

## Task 4 — Final checks
Task 6 of the phase prompt, all four commands. The whole-suite counts are the finished run's own summary. Do not write the
RESULT before that run has ended, and leave no placeholder in it.

## Task 5 — Report
Write docs/PHASE_99C_CORRECTION_2_RESULT.md: everything Task 7 of the phase prompt asks for, the diff of the script, and
OWNER STEPS in Thai (as 88E RESULT section 11): set the key, run the report, the exact lines he must see, check the four form
values of each template, run with --apply, the closing lines, and on STOPPED send the whole message to the planner. Say at
the top of the steps that he waits for the planner's check before running anything. Leave the two earlier RESULT files as
they are.

## Constraints
  - Those of the phase prompt, with docs/PHASE_99C_CORRECTION_2_RESULT.md in place of docs/PHASE_99C_RESULT.md.
  - package.json needs no further change.
  - Do NOT run the script against Firestore, not even report-only.
  - If a stated fact in this file turns out to be wrong, STOP and report it. Assume there is still an error and find it.
```

## Done when
The "Done when" of `docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md`, read with `docs/PHASE_99C_CORRECTION_2_RESULT.md`.
