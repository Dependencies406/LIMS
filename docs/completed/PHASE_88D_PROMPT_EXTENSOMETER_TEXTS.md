# Phase 88D — Extensometer: certificate sentences (report blocks) and data-record column check

## Model and effort
**Claude Opus 5.5 · Effort: High**
No application code: one new template fixture (the 88C Extensometer template plus 6 report blocks) and one new test,
the same pattern as Crosshead Speed 67F. The hard part is the sentences: they must be exact to the character
(± and °, spacing, rounding of the mean temperature, which range's temperatures are read) and a slip prints a
plausible wrong value on a certificate with no warning, so High, not Sonnet. The second part is a read-only
comparison of the Excel data-record columns with the template columns.
STOP (do not work around) if:
- a sentence below cannot be written with what a report-text placeholder `{…}` already supports (Task 1 a);
- `verifyTemplate` refuses a block;
- any value of the 88C template changes (Task 3 case c);
- the app's ROUND gives 22.1 for the mean 22.15 of the Range 1 temperatures (Task 3 case a) — report it, do not change ROUND.

## Context for a fresh session
- Status: `docs/PHASE_88C4_STATUS.md` (last row 88C4 CLOSED 2026-12-01, "Next: 88D"). Spec: `docs/EXTENSOMETER_ISO9513_SPEC.md`
  §0 (X10 per-range class, X11 no system class, X12, X22 no u_op), §5 (certificate content, data record as Crosshead 65B).
  Previous RESULT: `docs/completed/PHASE_88C4_CORRECTION_RESULT.md` — final 331 files / 6037 tests, 0 failed, tsc 0,
  build 0 (its lines 16, 23: HEAD f78d7d6).
- Base (do NOT edit): `src/services/__tests__/fixtures/extensometerIso9513Template.ts`, export `EXTENSOMETER_TEMPLATE`
  (id `extensometer-iso-9513`, name `Extensometer ISO 9513`, no `reportBlocks`) — `docs/completed/PHASE_88C_RESULT.md` §3.
  88C2 later added `directionInputTable` and `hideDirectionUucBoxes` to it (STATUS 88C2 row): read the fixture as it is now.
  Record inputs: checkboxes INS1–8, R1–R3, R1DEC–R3DEC (ticked = Decreasing), NC, GLVAR, SPEC, INDIR, ANALOG, ASLEFT;
  numbers LMAX, LMIN, LD, AB, AA, AI; text CALF, FOV, WD, CAM, MARK, FOVLIM, USET, NOTE. Directions R1, R2, R3 (labels
  'Range 1/2/3', enabledBy R1/R2/R3). Environment rounds: Range 1 = rounds 1–6, Range 2 = 7–12, Range 3 = 13–18
  (names `ENV_TEMP_R1…R18`). Direction input LEU = Le used (mm). Summary fields per range include CLSN and CLS
  (CLS text '0.2' / '0.5' / '1' / '2' / 'Out of class'). Verified in 88C RESULT §3, §4 (test f: 'Out of class').
  88C RESULT §0: `DIR_IS_*` names resolve in a row formula — unverified whether they resolve in a report text.
- Pattern to COPY (copy the code, do not import from these files): `docs/completed/PHASE_67F_RESULT.md` (block list, lines
  ~79-92; sentence helpers) and its fixture and test — find their file names in that RESULT's first lines. Test harness:
  the 67F test and `src/services/__tests__/phase65aCrossheadRev2Template.test.ts` (DIR_NAME, environment, evaluate,
  textsOf, pick; anchors in the 67F prompt were :148-200 and may have moved). Value inputs: copy the input builder of
  `src/services/__tests__/phase88cExtensometerTemplate.test.ts` (spec §6, Range 1 Increasing, 8 rows 50…700 mm, r 1 µm).
- Crosshead ENV rule to copy exactly (67F RESULT block ENV): mean of the 6 temperatures rounded to 1 decimal, then ±
  = the larger of (max − that rounded mean) and (that rounded mean − min), rounded to 1 decimal. Temperature only,
  no humidity. (The Excel certificate uses half-spread and also prints %RH; owner ruling 2026-12-01: use the Crosshead
  rule, no %RH.)
- No report block may read an `RSTD_` name; none may read `DIR_UNIT` (blank for this template → "awaiting input").
  Static paragraphs, number formats, tables and PDF layout are 88E / 88F, not here.

Owner decisions 2026-12-01 (88D planner chat), from the Excel certificate sheet `Report` of `Extensometer_BST.xlsm`:
1. Temperature: one line per range, Crosshead rule, no %RH.
2. Class statement: one line per range; no system class (X11).
3. Condition line: As-found / As-left + "Normal" + calibration factor.
4. Data record: do NOT add the Excel columns s(q), U′ = |E| + U, E = q̄ ± U; nothing else is added either.
5. Also two blocks the Excel prints: Direction and Gauge-length type.
6. Same template name — the owner deletes his draft and imports the new one, as in 88C2 / 67F.

The problem: the template has no certificate sentences. The spec §5 settles content only as "per CP 3.11".

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88D_PROMPT_EXTENSOMETER_TEXTS.md — this file
  - src/services/__tests__/fixtures/extensometerIso9513Template.ts — the base you extend (do NOT edit it)
  - docs/completed/PHASE_67F_RESULT.md — block list, sentence helpers, file names of the 67F fixture and test
  - the 67F fixture and test it names — code to copy
  - src/services/__tests__/phase65aCrossheadRev2Template.test.ts :140-200 — block harness to copy
  - src/services/__tests__/phase88cExtensometerTemplate.test.ts — input builder to copy
  - docs/completed/PHASE_88C_RESULT.md §3 and §4 — template parts and expected values
Do not survey anything else. Work only in the local folder C:\Users\seela\Desktop\LIMS-New; never GitHub or a
cloud copy. Do not commit and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at f78d7d6. Save the FULL `git status --short` list to a scratch file before any work (88C4
correction RESULT: 179 lines; this prompt file adds one, so about 180 — explain every difference, do not fail on the number).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_88C4_CORRECTION_RESULT.md — final 331 files / 6037 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_88C4_CORRECTION_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals f78d7d6 AND that list is empty: do NOT run the suite now; the baseline is 331 / 6037; say so in the
RESULT and show the empty list. Otherwise report the list, then run `npx vitest run --reporter=dot` and
`npx tsc --noEmit` once and record those counts as the baseline. (88C RESULT §6 shows `--reporter=dot` prints the
totals; keep the FULL output in a scratch file.)

## Task 1 — the gate (nothing else starts until this is reported)
a) Sentences. Read how a report text is evaluated (start from the 67F fixture and `src/services/recorderTemplateMockup.ts`
   `evaluateMockup`). For each of the 6 blocks of Task 2, say whether it can be written with placeholders only, and name
   the placeholder for: the range name (DIR_NAME), which range is being evaluated (DIR_IS_R1/R2/R3 or equivalent), the
   record checkboxes REC_R1DEC…R3DEC, REC_SPEC, REC_GLVAR, REC_ASLEFT, the text input REC_CALF (and how a blank text
   input reads), the direction input DIR_IN_LEU, the summary field CLS of the range being evaluated, and the smallest
   and largest nominal of the range (col_min / col_max of M_NOM or a summary field). Say which of these a report text
   cannot read. If any block cannot be written: STOP and report; do not add a summary field or change the engine.
b) Data-record columns (report only; change nothing). Compare the quantities the Excel data record prints with the
   template's section-M columns, by id and label, and report a table "Excel quantity → column id, or NONE":
   - RelErr per point: lt1, li1, q1, lt2, li2, q2, lt3, li3, q3, q̄, Δq, qb (µm), ares, point class; gauge-length
     table: Le, method, L′e 1–3, mean L′e, qLe 1–3, qLe mean, worst |qLe|, class;
   - UncBudget per point: lt̄, standard used, q1–q3, q̄, u_b, u_cal, u_A (temperature), u_B (drift), u_D, u_std, u_r,std,
     u_r, u_al, u_q, ν_eff, k, U %, U µm, reported U (printed, rounded up).
   Excluded on purpose: s(q), U′, E (owner: not wanted), CMC, "Typ. max U", "Table 6 check", chart helpers.
   If a listed quantity has NONE: STOP and report it; do not add a column.

## Task 2 — the template (one new fixture file)
Create src/services/__tests__/fixtures/extensometerIso9513CertificateTemplate.ts. It imports EXTENSOMETER_TEMPLATE
from the base and exports `EXTENSOMETER_CERT_REPORT_BLOCKS` and `EXTENSOMETER_CERT_TEMPLATE` = the base with
`reportBlocks` added and nothing else changed (same id, name, columns, record inputs, directions, rounds, summary
fields, and the 88C2 fields). Every block: kind 'text', columns [], defaultRowCount 0, evaluated once per range
(direction). Non-ASCII characters (±, °) are built with String.fromCharCode like the 67F helpers; the file has no other
non-ASCII character in a value. Write each sentence with placeholders and conditional empty strings (as the 67F REM
block does), not string concatenation, unless Task 1 a proves concatenation works. Required output (R = the range's
name, "Range 1/2/3"):

| order | id | label | required text |
|---|---|---|---|
| 0 | DIRN | Direction | `R: Increasing`, or `R: Decreasing` when that range's REC_R<n>DEC is ticked |
| 1 | GLT | Gauge-length type | `Fixed (Le = 25 mm)`; `Variable (Le = 25 mm)` when GLVAR is ticked; `Specimen-defined` when SPEC is ticked (SPEC wins). Le = Le used of that range, as NUMTEXT |
| 2 | ENV | Environmental condition | `R: Temperature 22.2 ± 0.5 °C` — Crosshead rule, that range's 6 rounds (R1: ENV_TEMP_R1–R6, R2: R7–R12, R3: R13–R18) |
| 3 | CLS | Classification | `R (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012`; when CLS is 'Out of class': `R (Increasing, 50 to 700 mm): does not meet any class of ISO 9513:2012`. Numbers as NUMTEXT of the range's smallest and largest nominal; direction word as block 0 |
| 4 | COND | Condition of equipment | `As-found; Normal; Calibration factor used: 1`; `As-left; …` when ASLEFT is ticked; when CALF is blank the whole `; Calibration factor used: …` part is empty |
| 5 | REM | Remark | empty when REMARK is empty, else `Remark: <REMARK>` (copy the 67F REM block) |

## Task 3 — the test (write it FIRST, run it failing, then Task 2)
Create src/services/__tests__/phase88dExtensometerTexts.test.ts (nothing exported). Cases, every string and number
equal to the table, using the 88C input builder (spec §6, Range 1 Increasing, 8 rows 50…700 mm, r 1 µm):
 a) Range 1 only, rounds 1–6 = 21.7, 22.4, 22.0, 22.3, 22.4, 22.1 (mean 22.15), all 8 inspection checks ticked,
    CALF '1', ASLEFT off, GLVAR off, SPEC off, REMARK '': DIRN `Range 1: Increasing`; GLT `Fixed (Le = 25 mm)`;
    ENV `Range 1: Temperature 22.2 ± 0.5 °C`; CLS `Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012`;
    COND `As-found; Normal; Calibration factor used: 1`; REM empty. If the app gives 22.1 for ROUND(22.15, 1): STOP.
 b) Three ranges at once. Range 2: rounds 7–12 = 25.0, 25.1, 25.1, 25.2, 25.2, 25.6, R2DEC ticked, its own nominals
    10 and 40 and its class from its own rows; Range 3: rounds 13–18 = 20.0 ×5 and 20.6, rows of your choice.
    ENV Range 2 `Range 2: Temperature 25.2 ± 0.4 °C`; Range 3 `Range 3: Temperature 20.1 ± 0.5 °C`; DIRN Range 2
    `Range 2: Decreasing`; each range reads only its own temperatures, direction, Le and class. Range 1 texts unchanged.
 c) Nothing moves: every other field of EXTENSOMETER_CERT_TEMPLATE toEqual EXTENSOMETER_TEMPLATE (all keys except
    reportBlocks); for case a's inputs every cell of every row and every summary field toEqual the base's.
 d) Variations on case a: GLVAR ticked → `Variable (Le = 25 mm)`; SPEC ticked → `Specimen-defined`; ASLEFT ticked →
    `As-left; Normal; Calibration factor used: 1`; CALF '' → `As-found; Normal`; REMARK 'Machine was serviced before
    calibration.' → `Remark: Machine was serviced before calibration.`; 88C test f's 'Out of class' input
    added as a row → CLS `Range 1 (Increasing, <smallest nominal> to 700 mm): does not meet any class of ISO 9513:2012`;
    write the expected string from that test's actual nominal.
 e) `verifyTemplate` gives [] and `buildTemplateDocument` keeps the name, 73 columns, 18 rounds, GL, 14 direction
    inputs, the 6 number inputs and the 6 blocks in order.
 f) Only ASCII plus ± and ° in any block label or text; no block reads RSTD_ or DIR_UNIT.

## Task 4 — owner steps (in the RESULT, in Thai, like 88C RESULT §8)
Exact steps for the owner to delete his current draft "Extensometer ISO 9513" and import the new template with
`scripts/importRecorderTemplate.ts` (read the script; copy the command form the 88C2 / 67F RESULT used), then to open
Test Data → "Show certificate text" and see the sentences of case a with no [unresolved]. Say that this writes to
Firestore and that the owner runs it, not you. Do not run the import.

## Task 5 — Final checks
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    scratch tsc         (the project tsconfig excludes __tests__: as 88C did, a tsconfig OUTSIDE the repo that
                         extends the project one and lists the new fixture, the new test and src/types/linebreak.d.ts)
    npm run build       (not required — only new files that nothing in the app imports)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 6 — Report
Write docs/PHASE_88D_RESULT.md containing: pre-work output with HEAD; the baseline (run, or carried with the empty
change list); Task 1 a (placeholder per item) and Task 1 b (the full table); the 6 blocks as written (order | id |
label | text); each case a–f with the strings it produced; Task 4 owner steps; final counts; scratch tsc result; build
not run and why; git status before/after with every line explained.

## Constraints
  - Touch ONLY the two new files and docs/PHASE_88D_RESULT.md. Anything else, stop and ask.
  - Do NOT edit the base fixture, any existing test, any column, summary field, PDF script or template builder code.
  - Do NOT add columns, summary fields, dependencies, or humidity anywhere. Do NOT run the import or touch Firestore.
  - Do NOT change ROUND, NUMTEXT, FIXED or any engine behaviour to make a sentence come out.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an
    error and find it.
```

## Done when
`docs/PHASE_88D_RESULT.md` shows: Task 1 a with every block writable and Task 1 b with no NONE (or a STOP report);
the new test green with every string in Task 3 equal; 331 → 332 test files, no existing test changed; tsc and scratch
tsc exit 0; git status = the two new files, the RESULT and this prompt. Planner Chrome check (after the owner imports
the new template as draft): Test Data → "Show certificate text" for the spec §6 inputs shows the Range 1 sentences of
case a with no [unresolved]; nothing is saved.
