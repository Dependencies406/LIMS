# Phase 80G correction — Mock standards, temperatures only where required, own reverse-run readings

## Model and effort
**Claude Opus 5.5 · Effort: High**
Targeted edits to two of the four 80G production files (mockupRanges.ts, mockupGenerator.ts) and the 80G test / fixture files (all new in 80G, uncommitted,
nothing in the app imports them). The probed evaluation (80G Task 1) is NOT changed. The silent risk is in the
generator: a mock standard or a blank round that the evaluation reads differently from what the ranges say, or a
coverage claim built on it. The existing gate tests and rule d (every kept set re-checked against `evaluateMockup`)
catch the first; the new tests below catch the second. STOP, do not work around, if: any 1a / 1b gate test fails; a
generated set makes `evaluationArgs` throw; E2309 `M_T3#1:true` is still not found (it is reachable with the approved
constants, see below); or a fact in this prompt is wrong.

## Context for a fresh session
Governing: `docs/PHASE_80D_STATUS.md`, sections "Phase 80G — planner VERIFY" and "Owner rulings for 80G" (V21-V30).
Previous RESULT: `docs/PHASE_80G_RESULT.md` (final 301 test files / 5381 tests, 0 failed, exit 0; tsc exit 0; HEAD
4cf4cb4). Planner VERIFY passed; the owner then ruled (2026-11-17):
- **V29** (Q11): two things in the Force sets are not acceptable for an assessor: (a) temperatures typed for rounds
  of a direction that is not ticked; (b) `M_U3R` copied from `M_U3`. Owner-confirmed rules: (a) a round is typed
  only when EVERY box in its `requiredWhen` is ticked, else it is left out of `environment`; (b) `M_U3R` and `M_S3R`
  are drawn like Run 1-3 (their own deviation of M_PT) only when REV is ticked and M_PT > 0, else blank (null).
- **V30** (Q13 B, Q14 A): EVERYTHING in a mock-up set is mock data, including the reference standards' coefficients
  and constants. Reverses V23; supersedes V28. Approved table below. Units stay fixed.

Verified facts (planner, 2026-11-17, owner's PC, read only):
- Range type `src/services/templateVerification/mockupRanges.ts`: header :1-40 says standards are fixed (V23);
  `StandardRule` :116-131 picks a FIXED standard by direction and point; `TemplateRanges.temperature` :147-151 covers
  "every round ... whichever boxes are ticked"; `standards` :159-160 and `recordStandards` :161-162 are fixed.
- Generator `mockupGenerator.ts`: temperatures drawn for rounds 1 ... roundCount (:435-438) and typed for all of them
  in `materialise` (:946-952); `standards` / `recordStandards` copied from the ranges (:967-968); `expressionAt`
  reads `ctx.ranges.standards` (:731); loci: a `STD_*` name maps to the standard column (:546); `checkRanges` :976.
- Fixture `src/services/__tests__/fixtures/templateVerificationRanges.ts`: `M_U3R` is `copy` of `M_U3` (:251);
  `M_S3R` = `forceSignal('M_S3R')` (:252, :182); `FORCE_RANGES` :207, `E2309_RANGES` :281, `E2658_RANGES` :360;
  real standards `FORCE_STANDARD_KEYS` :149, `CROSSHEAD_STANDARDS` :32, `E2658_RECORD_STANDARDS` :76.
- Rounds carry `requiredWhen` (`src/types/index.ts:1116`): Force rounds 1-8 Tension (Run 3′ rounds also need REV),
  9-16 Compression (planner dump of the fixture, 2026-11-16); Crosshead e.g. `crossheadE2309Template.ts:88-94`
  (`requiredWhen: ['ASC']`). `environmentToEnvMap` writes `ENV_TEMP_R<n>` only for rounds present
  (`recordEnvironment.ts:162-164`), so a left-out round is simply absent.
- Force `M_F3R` and `M_V` give "-" when `M_PT == 0 or REC_REV == 0` before reading `M_S3R` / the reverse force
  (`forceIso7500Template.ts:181`; 80F inventory), so blank `M_U3R` / `M_S3R` there are not read. No formula reads
  `M_U3R` (80F, 80G 2a).
- What reads the standards (80F inventory): Force `M_F1-3`, `M_F3R` read STD_C0-C5 through `poly`; `M_UCAL`,
  `M_UTEMP`, `M_UDRIFT`, `M_ULIN`, `M_UCERT`, `M_TDRIFT`, `M_DSTD`, `M_LIN` read STD_K1-K4 (no ternary condition reads
  them). E2309 `M_USTD = MAX(STD_K1, STD_K2 / 100 * M_PT)`, `M_BSTD = MAX(STD_K3, STD_K4 / 100 * M_PT)`
  (`crossheadE2309Template.ts:194-195`). E2658 `M_USTD`, `M_BSTD` (same form, over the average travel) and
  `RSTD_SW_K1-K3` in `M_UCALT`, `M_UDRT`, `M_UBST`, `M_URST`, `M_UREF`. `buildStandardVariables` gives STD_C0-C5 (0 for
  an absent slot), STD_TO_N from `outputUnit` (`referenceStandardVariables.ts:284-301`).
- E2309 `M_T3#1:true` needs `M_USTD > M_ALLOW / 3`; `M_ALLOW / 3 >= MAX(0.00833, 0.00167 x A)` (planner VERIFY): with
  mock K1 up to 0.05 mm or K2 up to 0.5 % it is reachable.

Approved table (V30; [data] = the real values in the repo, [planner] = planner's number, approved by the owner):
- Force, one mock standard per enabled direction per set, equipment ids `MOCK-FRC-T` / `MOCK-FRC-C`, output unit
  "kN" [data]:
  - C1 = sign x (the direction's highest M_PT) / r, r in [0.5, 2.5] mV/V (so the signal at the highest point is
    0.5-2.5 mV/V, as a real load cell) [planner]; when the highest M_PT is 0, |C1| in [5, 150] [data 9.98 / 125.0];
    sign negative for Tension, positive for Compression [data]; 6 significant digits [planner].
  - C2 = C1 x q2, C3 = C1 x q3, q2 and q3 in [-0.001, +0.001] [planner; data about 1-3 x 10^-4]; 6 significant
    digits. C0 = C4 = C5 = 0 [data].
  - K1 in [0.001, 0.05], K2 in [0.01, 0.5], K3 in [0.005, 0.1], K4 in [0.01, 0.5] [planner; data 0.01 / 0.11-0.13 /
    0.02 / 0.11-0.13]; 2 significant digits.
- E2309 and E2658, one mock displacement standard per set, id `MOCK-DMN`, output unit "mm", coefficients [0, 1]
  [data]; K1 in [0.001, 0.05] mm, K2 in [0.005, 0.5] %, K3 in [0.005, 0.1] mm, K4 in [0.01, 0.5] % [planner; data
  0.0034 / 0.01 / 0.031 / 0.062]; 2 significant digits.
- E2658 record standard SW, one per set, equipment id `MOCK-ELC`: k1 in [0.000001, 0.01], k2 in [0.0001, 0.01]
  [planner; data 0.0000018 / 0.00336]; 2 significant digits; k3 from [0.001, 0.01, 0.1] s [planner; data 0.01].
- Units fixed as in 80G (Force "N" / "kN"; Crosshead "mm" / "mm/min", reportUnit null).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_80G_CORRECTION_MOCK_STANDARDS.md — this file
  - docs/PHASE_80G_RESULT.md — sections 5, 6 and 8 only (your own design; do not re-derive it)
  - src/services/templateVerification/mockupRanges.ts, mockupGenerator.ts — the files you change
  - src/services/__tests__/fixtures/templateVerificationRanges.ts :1-60, :120-404 — the data you change
  - src/services/__tests__/phase80gBranchCoverage.test.ts :600-841 — the 2a / 2b / 3 tests you adapt
  - src/services/referenceStandardVariables.ts :220-320 — makeStandardKey, buildStandardVariables
Do not read other files to "get context". If you need one, say which and why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected:
feature/trace-ui at 4cf4cb4; `git status --short` 159 lines (158 at the 80G VERIFY + this prompt file); the main
folder and .claude/worktrees/phase-75-email-code-login-5aad3b (do not touch it).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/PHASE_80G_RESULT.md — final 301 files / 5381 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\PHASE_80G_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is 4cf4cb4 AND the list holds no app file (the `.agents/...` and `skills-lock.json` entries seen in 80F are
not app files): do NOT run the suite now; say so and show the list. Otherwise run npx vitest run --reporter=dot and
npx tsc --noEmit once and record them as the baseline.

## Task 1 — Gate: the 80G gate still holds. Nothing else starts until this passes.
Run `npx vitest run src/services/__tests__/phase80gBranchCoverage.test.ts -t "Task 1"` BEFORE any edit and again
after Task 3. Both runs: every 1a / 1b / 1c / 1d test passes. probedEvaluation.ts and mockupInputSet.ts are NOT
edited in this correction (if you think you must, STOP and explain).

## Task 2 — Range type and data (V29, V30)
In mockupRanges.ts (header and types) and the fixture:
  a. Mock standards are generated per set (V30). Add rule kinds that express the approved table: a Force load-cell
     standard (C1 from the direction's highest M_PT and r, C2 / C3 relative to C1, K1-K4 ranges, sign per direction),
     a displacement standard (coefficients [0, 1], K1-K4 ranges) and a record standard (k1, k2 ranges, k3 list), with
     a significant-digits precision (extend `NumberPrecision` or add your own; define "obeys" as for the 80G rule).
     Ids: makeStandardKey('MOCK-FRC-T' | 'MOCK-FRC-C' | 'MOCK-DMN', 'mock'); record standard equipmentId 'MOCK-ELC'.
     The row's M_STD rule names the generated standard of its direction. `TemplateRanges.standards` /
     `recordStandards` (fixed) are removed or replaced; no real standard (CAL-FRC-003/004, CAL-DMN-001, CAL-ELC-001)
     may appear in the ranges.
  b. Temperature (V29 a): a round is typed only when every box in its `requiredWhen` is ticked in the set; otherwise
     it is absent from `environment`. Rounds without `requiredWhen`: typed. Update the header text.
  c. M_U3R / M_S3R (V29 b): a conditional rule — typed only when REV is ticked and the row's M_PT > 0, else null.
     M_U3R = M_PT x (1 + d), d in [-5 %, +5 %], precision {2, 4} (as M_U1-3); M_S3R as M_S1-3 (expression with the
     row's standard). Remove the `copy` of M_U3.
  d. The fixture data follows the approved table exactly; every number carries [data] file:line or [planner].
     Keep the real standards ONLY where 80G Task 1a needs them (real data equality); they are no longer range data.

## Task 3 — Generator
  a. The genome carries the standard constants (per enabled direction for Force; one displacement standard and one
     record standard per set for crosshead) and draws them by the rules; `materialise` builds `set.standards` /
     `set.recordStandards` from them, after the rows' M_PT (Force C1 depends on the direction's highest point).
  b. `expressionAt` (Force M_Sn) uses the set's generated standard. Loci: a STD_* name maps to that direction's
     standard genes (and M_PT for Force C1); RSTD_SW_* to the record-standard genes. Mutation operators extended to
     the new genes.
  c. Temperatures and M_U3R / M_S3R as Task 2 b / c.
  d. Seed and budget unchanged (8007, 100). Rule d unchanged.
Tests (adapt the 80G tests; every changed or removed assertion listed in the RESULT with its old and new text):
  3a-3f as in 80G, for the new data.
  3g. No set holds a real standard id or constant; every generated constant obeys its rule (checked by the test's
      own code): Force |highest M_PT / C1| in [0.5, 2.5] when that point > 0, else |C1| in [5, 150]; sign by
      direction; |C2|, |C3| <= 0.001 |C1|; C0 = C4 = C5 = 0; K and k ranges and significant digits.
  3h. Every set: a round is in `environment` exactly when every box of its `requiredWhen` is ticked.
  3i. Every Force row: M_U3R and M_S3R are null exactly when REV is not ticked or M_PT == 0; otherwise M_U3R and the
      reference force M_F3R lie within +/-5 % of M_PT.
  3j. E2309 `M_T3#1:true` is covered. All three fixtures: report covered / total; any notFound is listed with tries.
  2a: STD_* and RSTD_* are now placed by the generated-standard rules. 2b: compare Reference Case no. 1's ROWS with
  the Force row rules (its real standards are outside the mock ranges by design; say so).

## Task 4 — Final checks
    npx vitest run --reporter=dot     (whole suite — always)
    npx tsc --noEmit                  (always)
    npm run build                     (NOT required — nothing in the app imports these files)
Read only each run's summary and exit code. Known flaky file: phase80dPlatformValidationField (tests "Task 1e" and
"Task 2d"); phase79dCorrections "3c". If anything fails, list the failing files, run each alone once, report both.

## Task 5 — Report
Write docs/PHASE_80G_CORRECTION_RESULT.md containing:
  1. Pre-work output with HEAD and full paths. 2. Baseline (carried with the list, or run).
  3. Files changed, with lines before / after; files newer than this prompt outside docs/ (command shown).
  4. Task 1 gate: both runs.
  5. The new rule kinds and how "obeys" is defined for each.
  6. Per fixture: sets, rows per set, covered / total, notFound with tries; the Force sets in full as in 80G §6.6,
     now with the standard constants per set and direction; the E2309 set that covers M_T3#1:true with its constants.
  7. Every test assertion changed or removed (old -> new) and why.
  8. Final counts, tsc exit code, build not run (reason).
  9. Every place this prompt was wrong, and every choice it did not decide.

## Constraints
  - Touch ONLY: src/services/templateVerification/mockupRanges.ts, mockupGenerator.ts;
    src/services/__tests__/fixtures/templateVerificationRanges.ts; src/services/__tests__/phase80gBranchCoverage.test.ts;
    docs/PHASE_80G_CORRECTION_RESULT.md (new). Anything else, stop and ask.
  - Do NOT edit probedEvaluation.ts, mockupInputSet.ts, calculationInventory.ts, or any file older than Phase 80G.
  - In the 80G test file change only what this correction requires (2a, 2b, Task 3 tests, new 3g-3j); never weaken
    or delete a Task 1 test. Do NOT add dependencies.
  - Do not widen an approved range or rule to reach an outcome: report it as notFound.
  - Do not commit, push or deploy. Do not touch the worktree .claude/worktrees/phase-75-email-code-login-5aad3b.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_80G_CORRECTION_RESULT.md` shows the pre-work, the Task 1 gate passing before and after, only the five
   named files touched, no real standard in any set, temperatures and M_U3R / M_S3R by the V29 rules, E2309
   84 / 84 (M_T3#1:true covered), final full run with no failure other than a known flaky test that passes alone, tsc 0.
2. The planner rebuilds the three reports outside the repo, re-derives coverage without the 80G probe, and re-checks
   every constant, round and reverse-run value against the approved table.
3. The owner reads the new Force sets table (with the mock standards) and says whether anything is still unacceptable
   for an assessor (V25, V29, V30); then 80G closes.
