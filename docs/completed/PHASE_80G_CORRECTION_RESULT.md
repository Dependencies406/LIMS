# Phase 80G correction — Result: mock standards, temperatures only where required, own reverse-run readings

Prompt: `docs/PHASE_80G_CORRECTION_MOCK_STANDARDS.md` (owner rulings V29, V30, 2026-11-17).
Date: 2026-11-17. Model: Claude Opus 5.5. Nothing committed, pushed or deployed.

**Outcome.**
- Task 1 gate passes before and after: 14 / 14 both times.
- Coverage:
  - Force: 104 / 104.
  - E2309: **84 / 84**. `M_T3#1:true` is now covered, in set S04.
  - E2658: 42 / 42.
  - Nothing is in notFound.
- No real standard is in any set.
- Rounds are typed only where `requiredWhen` is met.
- `M_U3R` / `M_S3R` are the reverse run's own readings, or blank.
- Whole suite: 301 files, 5389 tests, 0 failed, exit 0. `tsc` exit 0.

---

## 1. Pre-work

Run at 17:2x, before any edit:

```
git branch                      -> * feature/trace-ui   (also: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                                    feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                                    recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD      -> 4cf4cb4
git worktree list               -> C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
                                   C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 159
node.exe processes:
  3684   "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
  10860  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
```

- Working folder: `C:\Users\seela\Desktop\LIMS-New`.
- The dev server runs from that folder.
- Nothing runs from `LIMS-New-Backup`.
- The worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` was not touched.
- Everything matched what the prompt expected: branch, HEAD 4cf4cb4, 159 lines, two worktrees.

## 2. Baseline

```
$since = (Get-Item docs\PHASE_80G_RESULT.md).LastWriteTime      -> 11/17/2026 10:40:15
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | Where-Object { ... -gt $since }
-> (empty)
```

HEAD is 4cf4cb4 and the list is empty, so the baseline suite was **not run**. It carries over from
`docs/PHASE_80G_RESULT.md`: 301 files, 5381 tests, 0 failed, tsc exit 0.

## 3. Files

Only the four files the prompt names were changed, plus this report. All four are new in 80G and still untracked.

| File | Lines before | Lines after | Lines removed / added (diff) |
|---|---|---|---|
| `src/services/templateVerification/mockupRanges.ts` | 163 | 252 | 37 / 126 |
| `src/services/templateVerification/mockupGenerator.ts` | 1223 | 1525 | 91 / 393 |
| `src/services/__tests__/fixtures/templateVerificationRanges.ts` | 404 | 484 | 44 / 124 |
| `src/services/__tests__/phase80gBranchCoverage.test.ts` | 841 | 1048 | 41 / 248 |
| `docs/PHASE_80G_CORRECTION_RESULT.md` | new | this file | |

The "before" copies were kept outside the repo, in the session scratchpad, to count the diff.

These files were **not** edited: `probedEvaluation.ts`, `mockupInputSet.ts`, `calculationInventory.ts`, and every file
older than 80G.

Files newer than the prompt, outside `docs/`:

```
$since = (Get-Item docs\PHASE_80G_CORRECTION_MOCK_STANDARDS.md).LastWriteTime     -> 11/17/2026 17:00:41
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }
-> src/services/__tests__/fixtures/templateVerificationRanges.ts
   src/services/__tests__/phase80gBranchCoverage.test.ts
   src/services/templateVerification/mockupGenerator.ts
   src/services/templateVerification/mockupRanges.ts
```

After the work, `git status --short` still gives 159 lines. Every changed path lies inside paths that were already
untracked. This report adds one more.

## 4. Task 1 gate

`npx vitest run src/services/__tests__/phase80gBranchCoverage.test.ts -t "Task 1"`. Both runs exit 0.

| Run | When | Result |
|---|---|---|
| Before any edit | 17:26 | 14 passed, 21 skipped (35); exit 0 |
| After Task 3 | 17:37:22 | 14 passed, 29 skipped (43); exit 0 |

The same 14 tests pass in both runs:
- **1a:** Force, E2309, E2658, and the damaged-inputs test.
- **1b:** Force 104, E2309 84, E2658 42.
- **1c:** six synthetic cases.
- **1d:** Force Tension and Compression.

The skipped count grows by 8: the new tests 3g × 3, 3h × 3, 3i and 3j.

## 5. The new rule kinds, and when a value obeys each

The header of `mockupRanges.ts` states every definition below. The generator and the test's own check both follow
it.

| Kind | A value obeys it when ... |
|---|---|
| `SignificantPrecision {significant: n}` (new) | Applying `Number(x.toPrecision(n))` gives the value back; 0 gives 0. This is the 80G "obeys" form with a significant-digits rounding. |
| Constant `range {min, max, significant}` (new) | `min ≤ v ≤ max`, and v obeys `significant`. |
| Constant `list {values}` (new) | v is one of `values` (E2658 SW k3). |
| Row `standard` (changed; had `choices`) | v is the key of the standard the set generated for the row's direction. |
| Row `conditional {ticked, positive, rule}` (new) | If every box in `ticked` is ticked in the set and the row's `positive` column is > 0, v obeys `rule`; otherwise v is `null`. |
| `TemplateRanges.standards: loadCell` (new; Force) | See the list below. |
| `TemplateRanges.standards: displacement` (new; crosshead) | One standard per set, used by every direction. Key `makeStandardKey(equipmentId, equationId)`. `coefficients` and `outputUnit` are as given. Every constant obeys its rule, and the standard has no others. |
| `TemplateRanges.recordStandards: RecordStandardRule[]` (new; E2658) | One per declared id, per set. `declared` = `[{id, label}]`; the pick's `equipmentId` is as given. Every constant obeys its rule, and the pick has no others. |

**Load-cell standard (Force).** One standard per enabled direction. With H the direction's highest `M_PT`, a
standard obeys the rule when:
- its key is `makeStandardKey(direction's equipmentId, equationId)`, and `outputUnit` is as given;
- C0 = C4 = C5 = 0;
- C1 carries the direction's sign;
- if H > 0, then H / |C1| lies in `sensitivity`; if H = 0, then |C1| lies in `zeroPointC1`;
- C2 / C1 lies in `relativeC2`, and C3 / C1 in `relativeC3`;
- C1, C2 and C3 obey `coefficientDigits`;
- every constant obeys its rule, and the standard has no others.

**Removed from the type:**
- `copy`: nothing used it after V29 b.
- The `choices` of `StandardRule`.
- The fixed `standards: StandardsById` and `recordStandards: RecordStandardEnv` of `TemplateRanges`.

**Unchanged:** `list`, `range`, `fixed`, `deviation`, `share`, and the 80G precision rule.

**Temperatures (V29 a).**
- A round is typed when every box of its `requiredWhen` is ticked.
- With no `requiredWhen`, or an empty list, the round is always typed.
- The generator uses the app's own `requiredRoundIndexes` (`recordEnvironment.ts:75-86`), so it applies exactly the
  record screen's rule.
- The test (3b, 3h) computes the rounds with its own code.

**The data** (`templateVerificationRanges.ts`). Every number carries `[data] file:line` or `[planner]`. The
values are the approved table exactly:
- **Force:**
  - ids `MOCK-FRC-T` / `MOCK-FRC-C`, equation `mock`, unit "kN";
  - sign − for T, + for C;
  - r in [0.5, 2.5]; |C1| in [5, 150] when H = 0;
  - q2, q3 in ±0.001; 6 significant digits;
  - K1 in [0.001, 0.05], K2 in [0.01, 0.5], K3 in [0.005, 0.1], K4 in [0.01, 0.5]; 2 significant digits.
- **E2309 and E2658:**
  - id `MOCK-DMN`, unit "mm", coefficients [0, 1];
  - K1 in [0.001, 0.05], K2 in [0.005, 0.5], K3 in [0.005, 0.1], K4 in [0.01, 0.5]; 2 significant digits.
- **E2658 SW:**
  - `MOCK-ELC`;
  - k1 in [0.000001, 0.01], k2 in [0.0001, 0.01], 2 significant digits;
  - k3 one of [0.001, 0.01, 0.1].
- **M_U3R:** `conditional{['REV'], 'M_PT', deviation ±5 % of M_PT, {2, 4}}`.
- **M_S3R:** `conditional{['REV'], 'M_PT', the M_Sn signal rule}`.
- **Real standards.** `FORCE_STANDARD_KEYS` was removed. Only Task 1 needs real standards:
  - `CROSSHEAD_DMN_001` and `CROSSHEAD_STANDARDS` (1a);
  - `E2658_RECORD_STANDARDS` (1a, 1c).

  These are kept with a note that they are not range data. None of CAL-FRC-003/004, CAL-DMN-001 or CAL-ELC-001 is in
  the ranges.

**The generator (Task 3).**

*Genome.*
- `standards`, per slot:
  - Force: every template direction, so ticking one keeps its genes;
  - crosshead: one slot, `set`.
- The Force slot genes are r, c1, q2, q3 and k1-k4. The crosshead slot genes are k1-k4.
- `recordStandards[SW]`: k1, k2, and k3 as a list index.

*Materialise.*
- Builds the displacement standard and the record standards first.
- Builds a Force direction's standard when its `M_STD` column is reached. That is after all its rows' `M_PT`, as
  `checkRanges` requires.
- Rounding uses `roundSignificantInside`: round, and take the neighbour if a relation breaks. This is the same
  approach as the 80G precision grid.
- `expressionAt` reads the set's generated standards.

*Loci.*
- `STD_Kn` → gene kn of the enabled slots.
- `STD_C1-C3` (load cell) → r, c1, and q2 / q3 where they apply, plus `M_PT`.
- `STD_C0/C4/C5`, crosshead `STD_C*` and `STD_TO_N` → nothing. They are fixed.
- `RSTD_SW_Kn` → SW gene kn.
- A conditional column → its gene, its base, `M_PT`, and the REV box.
- Temperature loci only for the rounds the genome types.

*Mutations.*
- Every operator applies to the new genes: redraw, extreme, neutral (q2 / q3 = 0), shift, step (k3).
- `allNeutral` also sets q2 and q3 to 0, which gives a linear standard.
- `M_U3R` is a sibling of `M_U1-3`, and `M_S3R` of `M_S1-3`, through the inner rule's signature.

*Unchanged.*
- Seed 8007, budget 100, rule d.

## 6. Per fixture

Seed 8007, budget 100. Times are from one run with `tsx`.

| Fixture | Candidates | Kept while searching | Final sets | Rows per set | Covered / total | Not found | Time |
|---|---|---|---|---|---|---|---|
| Force Rev.3 | 104 | 13 | 11 | S01-S10: 1 per enabled direction; S11: 2 (C only) | **104 / 104** | none | 288 ms |
| E2309 Rev.2 | 118 | 14 | 8 | all 1 per enabled direction | **84 / 84** | none | 142 ms |
| E2658 | 99 | 6 | 4 | all 1 per enabled direction | **42 / 42** | none | 105 ms |

(80G had: Force 117 candidates / 10 sets; E2309 1051 candidates / 6 sets with `M_T3#1:true` not found; E2658 79 / 5.)

### 6.1 Force sets in full

Every set: uucUnit "N"; reportUnit "kN" in each enabled direction; INS1-6 ticked.

**Set level** (rounds typed, °C; rounds not listed are absent from `environment`)

| Set | Dirs | Rows | Resolution | REV | Rounds typed and temperatures | New keys |
|---|---|---|---|---|---|---|
| S01 | T+C | 1/1 | 100 | no | 1-6: 20.8, 25.4, 25.1, 22.6, 22.7, 20; 9-14: 30, 28.3, 27.6, 29.4, 30, 26.3 | 49 |
| S02 | T+C | 1/1 | 100 | no | as S01 | 2 |
| S03 | T+C | 1/1 | 100 | no | as S01 | 4 |
| S04 | T+C | 1/1 | 0.2 | yes | 1-16: 24.2, 20, 25.6, 22.1, 29.3, 22.6, 25, 20, 27.5, 22.9, 20, 20, 20, 29.1, 20.5, 26.4 | 9 |
| S05 | T+C | 1/1 | 100 | no | as S01 | 8 |
| S06 | T+C | 1/1 | 100 | no | 1-6: 20.8, 27.6, 25.1, 22.6, 22.7, 20; 9-14 as S01 | 3 |
| S07 | T+C | 1/1 | 50 | yes | 1-16: 20, 30, 24.1, 25.1, 20.5, 23.5, 23, 20.7, 28, 27.9, 29.3, 26.9, 29.3, 22.3, 21.6, 28.9 | 24 |
| S08 | T+C | 1/1 | 100 | no | as S01 | 1 |
| S09 | C | 1 | 20 | no | 9-14: 20, 25.8, 29.5, 28.6, 25.7, 23.3 | 2 |
| S10 | T | 1 | 1 | yes | 1-8: 26, 27.1, 27.2, 22.5, 23, 26.4, 24.7, 24.7 | 1 |
| S11 | C | 2 | 20 | no | 9-14 as S09 | 1 (`addedRowsFor`) |

The rounds match the template:
- 1-8 need TENS, and 7-8 need TENS + REV.
- 9-16 need COMP, and 15-16 need COMP + REV.

So a set with REV unticked has no rounds 7, 8, 15 or 16. S09 (C only) has only 9-14. S10 (T, REV) has 1-8.

**Mock standards per set and direction.**
- Every set: equation `mock`, outputUnit "kN", coefficients `[0, C1, C2, C3, 0, 0]`.
- H is the direction's highest M_PT.
- H/|C1| is the signal at H, in mV/V.

| Set | Dir | Key | H | C1 | C2 | C3 | H/\|C1\| | K1 | K2 | K3 | K4 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S01 | T | MOCK-FRC-T::mock | 30 | -14.3706 | -0.0000188678 | -0.000620491 | 2.0876 | 0.03 | 0.1 | 0.02 | 0.44 |
| S01 | C | MOCK-FRC-C::mock | 2 | 1.61512 | -0.00161512 | -0.000236701 | 1.2383 | 0.0011 | 0.36 | 0.076 | 0.31 |
| S02 | T | MOCK-FRC-T::mock | 30 | -14.3706 | -0.0000188678 | -0.000620491 | 2.0876 | 0.03 | 0.1 | 0.02 | 0.44 |
| S02 | C | MOCK-FRC-C::mock | 0.05 | 0.040378 | -0.000040378 | -0.00000591753 | 1.2383 | 0.0011 | 0.36 | 0.076 | 0.31 |
| S03 | T | MOCK-FRC-T::mock | 250 | -119.755 | -0.000157231 | -0.00517076 | 2.0876 | 0.03 | 0.1 | 0.02 | 0.44 |
| S03 | C | MOCK-FRC-C::mock | 10 | 8.07559 | -0.00807559 | -0.00118351 | 1.2383 | 0.0011 | 0.36 | 0.076 | 0.31 |
| S04 | T | MOCK-FRC-T::mock | 15 | -11.2621 | -0.00940009 | -0.00141418 | 1.3319 | 0.0017 | 0.12 | 0.03 | 0.5 |
| S04 | C | MOCK-FRC-C::mock | 20 | 36.1399 | -0.0303074 | -0.0355476 | 0.553405 | 0.0058 | 0.5 | 0.1 | 0.013 |
| S05 | T | MOCK-FRC-T::mock | 250 | -119.755 | 0 | 0 | 2.0876 | 0.03 | 0.1 | 0.02 | 0.44 |
| S05 | C | MOCK-FRC-C::mock | 25 | 20.189 | 0 | 0 | 1.2383 | 0.0011 | 0.36 | 0.076 | 0.31 |
| S06 | T | MOCK-FRC-T::mock | 30 | -14.3706 | 0 | 0 | 2.0876 | 0.03 | 0.1 | 0.02 | 0.44 |
| S06 | C | MOCK-FRC-C::mock | 10 | 8.07559 | 0 | 0 | 1.2383 | 0.0011 | 0.36 | 0.076 | 0.31 |
| S07 | T | MOCK-FRC-T::mock | 20 | -11.0845 | -0.00530438 | 0.00312844 | 1.80432 | 0.032 | 0.3 | 0.051 | 0.013 |
| S07 | C | MOCK-FRC-C::mock | 0 | 70.9992 | -0.0650876 | -0.0595388 | – (H = 0: \|C1\| in [5, 150]) | 0.05 | 0.5 | 0.005 | 0.022 |
| S08 | T | MOCK-FRC-T::mock | 1 | -0.479022 | 0 | 0 | 2.08759 | 0.03 | 0.1 | 0.02 | 0.44 |
| S08 | C | MOCK-FRC-C::mock | 25 | 20.189 | 0 | 0 | 1.2383 | 0.0011 | 0.36 | 0.076 | 0.31 |
| S09 | C | MOCK-FRC-C::mock | 15 | 6.24358 | -0.00572289 | -0.000363694 | 2.40247 | 0.021 | 0.27 | 0.054 | 0.5 |
| S10 | T | MOCK-FRC-T::mock | 10 | -6.23166 | 0.0000824578 | -0.00457797 | 1.60471 | 0.0093 | 0.42 | 0.005 | 0.01 |
| S11 | C | MOCK-FRC-C::mock | 25 | 10.406 | -0.00953818 | -0.000606158 | 2.40246 | 0.021 | 0.27 | 0.054 | 0.5 |

**Direction inputs (typed text)**

| Set | Dir | Z1 | Z2 | Z3 |
|---|---|---|---|---|
| S01 | T | 0.0002493 | 0.0002493 | 0.0002493 |
| S01 | C | 0 | -0.00002223 | 0.000002323 |
| S02 | T | 0.0002493 | 0.0002493 | 0.0002493 |
| S02 | C | 0 | -0.0000005558 | 0.00000005809 |
| S03 | T | 0.002077 | 0.002077 | 0.002077 |
| S03 | C | 0 | -0.0001112 | 0.00001162 |
| S04 | T | -0.06 | -0.06 | -0.06 |
| S04 | C | 0 | -0.0007123 | 0.01936 |
| S05 | T / C | 0 | 0 | 0 |
| S06 | T / C | 0 | 0 | 0 |
| S07 | T | -0.01519 | 0.03128 | 0.006156 |
| S07 | C | 0 | 0 | 0 |
| S08 | T / C | 0 | 0 | 0 |
| S09 | C | 0.0001273 | -0.0002274 | 0 |
| S10 | T | -0.0248 | -0.0001117 | 0 |
| S11 | C | 0.0002122 | -0.0003789 | 0 |

**Rows** (kN; signals in mV/V as typed; M_STD is the direction's mock standard; F3R is evaluateMockup's `M_F3R`)

| Set | Dir | Row | M_PT | M_U1 | M_S1 | M_U2 | M_S2 | M_U3 | M_S3 | M_U3R | M_S3R | M_F3R |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S01 | T | 1 | 30 | 30 | -2.15839 | 30 | -2.18013 | 29.63 | -2.08075 | null | null | "-" |
| S01 | C | 1 | 2 | 1.992 | 1.2832 | 1.992 | 1.2832 | 1.992 | 1.2832 | null | null | "-" |
| S02 | T | 1 | 30 | 30 | -2.15839 | 30 | -2.15839 | 30 | -2.15839 | null | null | "-" |
| S02 | C | 1 | 0.05 | 0.04981 | 1.2832 | 0.04981 | 1.2832 | 0.04981 | 1.2832 | null | null | "-" |
| S03 | T | 1 | 250 | 250.01 | -2.15839 | 250.01 | -2.15839 | 250.01 | -2.15839 | null | null | "-" |
| S03 | C | 1 | 10 | 9.962 | 1.2832 | 9.962 | 1.2832 | 9.962 | 1.2832 | null | null | "-" |
| S04 | T | 1 | 15 | 14.26 | -1.33103 | 15.61 | -1.3331 | 14.26 | -1.33242 | 15.33 | -1.26929 | 14.2826 |
| S04 | C | 1 | 20 | 20 | 0.52612 | 20 | 0.52612 | 20 | 0.52612 | 20 | 0.52612 | 19.0004 |
| S05 | T | 1 | 250 | 250 | -2.0876 | 250 | -2.0876 | 250 | -2.0876 | null | null | "-" |
| S05 | C | 1 | 25 | 25 | 1.2383 | 25 | 1.2383 | 25 | 1.2383 | null | null | "-" |
| S06 | T | 1 | 30 | 30 | -2.0876 | 30 | -2.0876 | 30 | -2.0876 | null | null | "-" |
| S06 | C | 1 | 10 | 10 | 1.2383 | 10 | 1.2383 | 10 | 1.2383 | null | null | "-" |
| S07 | T | 1 | 20 | 19.89 | -1.80812 | 19.89 | -1.80812 | 19.89 | -1.80812 | 19.89 | -1.80812 | 20.0063 |
| S07 | C | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | null | null | "-" |
| S08 | T | 1 | 1 | 1 | -2.08759 | 1 | -2.08759 | 1 | -2.08759 | null | null | "-" |
| S08 | C | 1 | 25 | 25 | 1.2383 | 25 | 1.2383 | 25 | 1.2383 | null | null | "-" |
| S09 | C | 1 | 15 | 15 | 2.47486 | 14.94 | 2.40864 | 14.86 | 2.40852 | null | null | "-" |
| S10 | T | 1 | 10 | 9.771 | -1.60198 | 9.647 | -1.60996 | 10 | -1.60166 | 10 | -1.62616 | 10.1536 |
| S11 | C | 1 | 25 | 25 | 2.47485 | 24.91 | 2.40863 | 24.77 | 2.40852 | null | null | "-" |
| S11 | C | 2 | 0.0005 | 0.0004751 | 0.00004963 | 0.0004927 | 0.00004805 | 0.0005 | 0.00004717 | null | null | "-" |

M_F3R is shown to 4 decimals; the evaluated values are 14.282618…, 19.000358…, 20.006271… and 10.153580….
- Where REV is ticked and M_PT > 0 (S04 T and C, S07 T, S10 T), M_U3R and M_F3R lie within ±5 % of M_PT.
  S04 C's M_F3R is −4.998 %.
- Everywhere else both are null and M_F3R is "-" (3i).

**Notes on the table.**
- S01, S02, S03, S05, S06 and S08 share their temperatures and their C standard's r and K1-K4. Several also share the
  T standard's r, q2, q3 and K. This is how the search works (§6.3 of 80G): a kept set's genome is copied and
  changed by 1-3 mutations. Each set is kept for the outcomes it adds. C1 still follows each set's own highest
  point: the C standard has r 1.2383 in all of them, and C1 is 1.61512 at H 2, 0.040378 at 0.05, 8.07559 at 10, and
  20.189 at 25.
- S05, S06 and S08 have q2 = q3 = 0, a linear standard. This comes from the `allNeutral` / `neutral` operators;
  0 is inside the approved ±0.001.
- S11 (C only, 2 rows) covers `M_B20#0:true` in row 2, 0.0005 kN against 25 kN (test 3e).
- **Coincidences with real constants (reported, not prevented).** No set holds a real id, a real coefficient, or a
  real standard's whole constant set (test 3g). Some single 2-digit K values equal a real one:
  - Force T K3 = 0.02 in S01, S02, S03, S05, S06 and S08. CAL-FRC-003/004 K3 is 0.02.
  - E2309 S04 K4 = 0.11, which equals CAL-FRC-004 K4 (a Force standard, not the crosshead one).
  - E2658: none.

  See §9.2 item 5.

**New keys per set (Force)**
- S01 (49): M_A#0:false, M_AF#0:false, M_AZ#0:false, M_B#0:false, M_B20#0:false, M_CLS#0:false, M_CLSN#0:false,
  M_CLSN#1:true, M_CMC#0:false, M_DT#0:false, M_DT#0:true, M_DT#1:false, M_DT#2:false, M_ERES#0:false, M_F3R#0:true,
  M_HREP#0:false, M_K#0:false, M_MRES#0:false, M_NA#0:false, M_NU#0:false, M_NU#1:false, M_PTNZ#0:true, M_Q1#0:false,
  M_Q2#0:false, M_Q3#0:false, M_QM#0:false, M_REPU#0:false, M_REPU#1:false, M_SQ#0:false, M_U#0:false, M_UC#0:false,
  M_UREP#0:false, M_URES#0:false, M_V#0:true, SUMMARY_CLS#0:true, SUMMARY_F0#0:false, SUMMARY_F0#0:true,
  SUMMARY_LLV#0:true, cls#0:false, cls#1:false, cls#2:false, cls#3:false, cmc#0:false, cmc#1:false, cmc#2:false,
  cmc#2:true, cmc#3:false, cmc#4:true, f0cls#0:true
- S02 (2): M_NU#1:true, cmc#1:true
- S03 (4): M_NA#0:true, M_REPU#1:true, cmc#0:true, cmc#4:false
- S04 (9): M_DT#1:true, M_DT#2:true, M_F3R#0:false, M_V#0:false, f0cls#0:false, f0cls#1:false, f0cls#1:true,
  f0cls#2:false, f0cls#3:false
- S05 (8): M_CLSN#1:false, SUMMARY_CLS#0:false, SUMMARY_LLV#0:false, cls#0:true, cls#1:true, llv#0:false, llv#0:true,
  llv#1:true
- S06 (3): cls#2:true, llv#1:false, llv#2:true
- S07 (24): M_A#0:true, M_AF#0:true, M_AZ#0:true, M_B#0:true, M_CLS#0:true, M_CLSN#0:true, M_CMC#0:true,
  M_ERES#0:true, M_HREP#0:true, M_K#0:true, M_MRES#0:true, M_NU#0:true, M_PTNZ#0:false, M_Q1#0:true, M_Q2#0:true,
  M_Q3#0:true, M_QM#0:true, M_REPU#0:true, M_SQ#0:true, M_U#0:true, M_UC#0:true, M_UREP#0:true, M_URES#0:true,
  f0cls#2:true
- S08 (1): cmc#3:true
- S09 (2): cls#3:true, llv#2:false
- S10 (1): f0cls#3:true
- S11 (1): M_B20#0:true

### 6.2 E2309 sets

Every set:
- one mock displacement standard, `MOCK-DMN::mock`, coefficients [0, 1], unit "mm";
- uucUnit "mm", reportUnit null;
- INS1-6 ticked;
- every typed round at 26.4 °C.

Rounds typed: 1-12 for AS+DS; 7-12 for DS only.

| Set | Dirs | Rows | Resolution | Boxes not ticked | K1 (mm) | K2 (%) | K3 (mm) | K4 (%) | New keys |
|---|---|---|---|---|---|---|---|---|---|
| S01 | AS+DS | 1/1 | 5 | - | 0.039 | 0.005 | 0.04 | 0.01 | 31 |
| S02 | AS+DS | 1/1 | 100 | - | 0.04 | 0.032 | 0.073 | 0.31 | 9 |
| S03 | AS+DS | 1/1 | 0.05 | - | 0.04 | 0.032 | 0.073 | 0.31 | 23 |
| **S04** | **DS** | **1** | **0.01** | **ASC** | **0.001** | **0.43** | **0.058** | **0.11** | **1 (`M_T3#1:true`)** |
| S05 | AS+DS | 1/1 | 100 | - | 0.04 | 0.032 | 0.073 | 0.31 | 9 |
| S06 | AS+DS | 1/1 | 0.05 | - | 0.04 | 0.032 | 0.073 | 0.31 | 5 |
| S07 | AS+DS | 1/1 | 5 | - | 0.039 | 0.005 | 0.04 | 0.01 | 5 |
| S08 | AS+DS | 1/1 | 2 | - | 0.026 | 0.005 | 0.0065 | 0.019 | 1 |

**The set that covers `M_T3#1:true`: S04.**
- Direction DS only (ASC not ticked). Rounds 7-12 at 26.4 °C. Resolution `'0.01'`.
- Standard `MOCK-DMN::mock`: coefficients [0, 1], "mm", k1 0.001, k2 0.43, k3 0.058, k4 0.11.
- Row: M_PT 300, M_STD `MOCK-DMN::mock`, M_B1 = M_B2 = M_B3 = 299.91016.
- Evaluated:
  - M_CLSN = 1;
  - M_USTD = MAX(0.001, 0.43 / 100 × 300) = 1.29;
  - M_ALLOW = 1.5, so M_ALLOW / 3 = 0.5;
  - 1.29 > 0.5, so M_T3 = 1, the inner `:true`.
- The key was found with 1 row per direction. It is not in notFound.

**New keys per set (E2309)**
- S01 (31): M_EMM#0:true, M_EP#0:true, M_LLA#0:true, M_LLB#0:true, M_LLC#0:true, M_LLD#0:true, M_NU#0:false,
  M_NU#0:true, M_REPU#0:false, M_RUN#0:true, M_T3#0:true, SUMMARY_LL#0:true, SUMMARY_LLW#0:true, SUMMARY_T3W#0:true,
  allow#0:false, allow#1:false, allow#2:false, allow#3:false, clserr#0:true, clsres#0:false, clsres#1:false,
  clsres#2:false, clsres#3:false, cmcd#0:false, cmcd#1:false, cmcd#2:false, cmcd#2:true, letter#0:false,
  letter#1:false, letter#2:false, letter#3:false
- S02 (9): M_EMM#0:false, M_EMM#1:false, M_EP#0:false, M_EP#1:false, M_RUN#0:false, M_RUN#1:false, clserr#0:false,
  clserr#1:true, cmcd#1:true
- S03 (23): M_LLA#0:false, M_LLB#0:false, M_LLC#0:false, M_LLD#0:false, M_T3#0:false, M_T3#1:false,
  SUMMARY_LL#0:false, SUMMARY_LLW#0:false, SUMMARY_LLW#1:false, SUMMARY_LLW#1:true, SUMMARY_LLW#2:false,
  SUMMARY_LLW#3:true, SUMMARY_T3W#0:false, allow#0:true, allow#2:true, clsres#0:true, clsres#2:true, letter#0:true,
  letter#2:true, llm#0:false, llm#0:true, llm#1:false, llm#2:true
- S04 (1): M_T3#1:true
- S05 (9): M_EMM#1:true, M_EP#1:true, M_REPU#0:true, M_RUN#1:true, clserr#1:false, clserr#2:false, clserr#2:true,
  clserr#3:false, cmcd#0:true
- S06 (5): SUMMARY_LLW#3:false, allow#3:true, clserr#3:true, letter#3:true, llm#2:false
- S07 (5): SUMMARY_LLW#2:true, allow#1:true, clsres#1:true, letter#1:true, llm#1:true
- S08 (1): clsres#3:true

### 6.3 E2658 sets

Every set:
- `MOCK-DMN::mock`, coefficients [0, 1], "mm";
- record standard SW, picked as `MOCK-ELC`, declared `[{id: 'SW', label: 'Stopwatch'}]`;
- uucUnit "mm/min", reportUnit null;
- INS1-6 ticked;
- AS+DS with rounds 1-12 at 26.4 °C.

| Set | Rows | Resolution | K1 | K2 | K3 | K4 | SW k1 | SW k2 | SW k3 | New keys |
|---|---|---|---|---|---|---|---|---|---|---|
| S01 | 1/1 | 100 | 0.021 | 0.16 | 0.073 | 0.31 | 0.005 | 0.0059 | 0.1 | 22 |
| S02 | 1/1 | 0.2 | 0.025 | 0.36 | 0.046 | 0.12 | 0.000001 | 0.01 | 0.001 | 10 |
| S03 | 1/1 | 100 | 0.021 | 0.16 | 0.073 | 0.31 | 0.005 | 0.0059 | 0.1 | 3 |
| S04 | 1/1 | 100 | 0.021 | 0.16 | 0.073 | 0.31 | 0.005 | 0.0059 | 0.1 | 7 |

New keys:
- **S01:** M_NU#0:false, M_T3#0:false, M_T3#1:false, SUMMARY_T3W#0:false, clsspd#0:false, clsspd#1:false,
  clsspd#2:false, clsspd#2:true, clsspd#3:false, clsspd#4:true, letter6#0:false, letter6#1:false, letter6#2:false,
  letter6#2:true, letter6#3:false, letter6#4:true, limspd#0:false, limspd#1:false, limspd#2:false, limspd#2:true,
  limspd#3:false, limspd#4:true.
- **S02:** M_T3#0:true, M_T3#1:true, SUMMARY_T3W#0:true, clsspd#0:true, clsspd#4:false, clsspd#5:false,
  letter6#0:true, letter6#4:false, letter6#5:false, limspd#0:true.
- **S03:** clsspd#1:true, letter6#1:true, limspd#1:true.
- **S04:** M_NU#0:true, clsspd#3:true, clsspd#5:true, letter6#3:true, letter6#5:true, limspd#3:true, limspd#4:false.

Every set's row values were printed in full by the scratch dump (§9.3). They are not repeated here. Test 3b
re-checks them against the ranges.

## 7. Test assertions changed or removed (old → new) and why

All changes are in `phase80gBranchCoverage.test.ts`. No Task 1 test was changed.

| # | Where | Old | New | Why |
|---|---|---|---|---|
| 1 | `placeOf` (used by 2a's `reads.other` assertion) | `STD_K*`, `STD_C*`, `STD_TO_N` → `'fixed standards'` when every fixed standard has it; `RSTD_*` → `'fixed record standard'` | `STD_Kn` → `'generated <kind> standard'` when the standards rule has kn; `STD_C0-5` → generated (C1-C3 generated, C0/C4/C5 = 0; crosshead fixed [0, 1]); `STD_TO_N` → the rule's outputUnit; `RSTD_<id>_Kn` → `'generated record standard'` when the record rule has kn | V30: no fixed standards. The 2a assertion itself (`toEqual([])`) is unchanged. |
| 2 | 2a, "a rule names only columns listed before it" | refers: `copy` column; the standard choices' columns | refers: a conditional rule's `positive` and its inner base; a load-cell `standard` rule's `pointColumn` (M_PT) | `copy` and `choices` are gone. C1 depends on M_PT. |
| 3 | `ruleBreak` `standard` | value = the first matching choice's `standardId` | value = `makeStandardKey(direction's or set's mock equipmentId, 'mock')`, computed by the test | V30. |
| 4 | `ruleBreak` `copy` | value = row[column] | removed | V29 b; no rule uses it. |
| 5 | `ruleBreak` `conditional` | – | null exactly when a box of `ticked` is not ticked or `positive` ≤ 0; otherwise the inner rule | V29 b. |
| 6 | `rangeViolations`: standards | `JSON.stringify(set.standards) !== JSON.stringify(ranges.standards)` → `'not the fixed standards'`; the same for `recordStandards` | `standardViolations(ranges, set)`: exactly the expected keys, each obeying the rules of §5 (test's own code) | V30. |
| 7 | `rangeViolations`: rounds | rounds must be `1..roundCount` | rounds must be exactly the required rounds (test's own `requiredRounds`) | V29 a. |
| 8 | 2b `RC1_OUTSIDE_FORCE_RANGES` | 20 lines: T and C, `M_U3R` "not a copy of M_U3" (rows 2-9), and row 0 `M_U3R` / `M_S3R` null | 26 lines: the 4 real standards "not a generated standard of this set", `MOCK-FRC-T::mock` / `MOCK-FRC-C::mock` "missing", and every row's M_STD (T, C rows 0-9) "not the generated standard MOCK-FRC-<dir>::mock" | The case's real standards are outside the mock ranges **by design** (V30). Its rows' `M_U3R` / `M_S3R` (its own reverse readings, blank at point 0) now obey the V29 b rule. Every other value, including the M_Sn signals checked with the case's own standards, is inside. 2b still runs the full `rangeViolations`, not the rows only (§9.2 item 3). |
| 9 | 3a-3f | – | unchanged text; all pass on the new data. 3e: `M_B20#0:true` in S11 (2 rows). | |
| 10 | new 3g (× 3 fixtures) | – | no real id at standard, row or record level; no real coefficient; no real whole constant set; `standardViolations = []` | Prompt 3g. |
| 11 | new 3h (× 3) | – | per set and round 1..roundCount: typed ⇔ every `requiredWhen` box ticked | Prompt 3h. |
| 12 | new 3i (Force) | – | `M_U3R` = `M_S3R` = null ⇔ REV not ticked or M_PT == 0; otherwise \|M_U3R / M_PT − 1\| ≤ 0.05 and \|M_F3R / M_PT − 1\| ≤ 0.05 (M_F3R from evaluateMockup); both cases occur | Prompt 3i. |
| 13 | new 3j (E2309) | – | `notFound` = [], covered contains `M_T3#1:true`, covered = total | Prompt 3j. 3d's existing assertion covers the notFound tries of every fixture (none now). |

## 8. Final checks

**`npx vitest run --reporter=dot`.** Started 17:37:36; exit 0.
```
 Test Files  301 passed (301)
      Tests  5389 passed (5389)
   Duration  369.53s
```
That is 5381 + 8 new tests. No failures, and no known flaky test failed this run.

**`npx tsc --noEmit`.** Exit 0.

`tsconfig.json` excludes `src/**/__tests__/**`, so this run does not type-check the fixture or the test file. I
checked them separately with a scratch config in the session scratchpad. It extends the repo config and includes
only those two files and their imports. `--listFiles` confirms both are included. Exit 0.

**`npm run build`.** Not run, as the prompt allows: nothing in the app imports these files.

## 9. Where the prompt was wrong, and choices it did not decide

### 9.1 Stated facts not as stated

None of these changes a value, a rule or a result, so I did not stop.

1. **E2309 rounds, file.** The prompt cites `crossheadE2309Template.ts:88-94` for the E2309 rounds. That is the
   **Rev.1** file. The 80G fixture is `crossheadE2309Rev2Template.ts`. It imports only `CROSSHEAD_COLUMNS` from Rev.1,
   not its rounds. A dump of the Rev.2 template shows the same `requiredWhen` (1-6 ASC, 7-12 DES), so the behaviour
   is as stated.
2. **M_F3R / M_V, file and line.**
   - The prompt cites `forceIso7500Template.ts:181` for both.
   - M_F3R is at :181, but M_V is at **:187**.
   - That file is the Rev.1 template; the fixture is Rev.3.
   - I did not read Rev.3's F3R text. I relied on the result: in every generated row with REV unticked or M_PT 0,
     M_F3R is "-" (§6.1), and probed = mockup (3f).
3. **"data about 1-3 × 10^-4" for C2/C1, C3/C1.** The real ratios (`forceIso7500Excel.ts:26-28, :40-42, :54-56, :68-70`):

   | Standard | C2/C1 | C3/C1 |
   |---|---|---|
   | compressive 003 | −1.68e-4 | 9.7e-5 |
   | tensile 003 | 1.67e-4 | 1.31e-4 |
   | compressive 004 | 1.84e-4 | −2.77e-4 |
   | tensile 004 | **1.09e-5** | −1.10e-4 |

   Tensile 004's C2/C1 is an order below the stated band. The approved ±0.001 covers all of them, so nothing
   changes.
4. **"r in [0.5, 2.5] mV/V ... as a real load cell".** Reference Case no. 1's own highest point does not meet this.
   At 50 kN on CAL-FRC-004 the signals are about ±0.40 mV/V (T row 9 `M_S3R` −0.39972; C 0.39969). That is 0.4,
   below 0.5. The range was not widened (constraint).
5. **Line citations, minor.**
   - `StandardRule` is at `mockupRanges.ts:115-128`, not :116-131.
   - The 80G `materialise` temperature loop is at :944-953, not :946-952.
6. **The test lines to adapt.** The prompt points to `phase80gBranchCoverage.test.ts :600-841`. The helpers those
   tests rely on (`placeOf`, `ruleBreak`, `rangeViolations`) are at :444-639, and the 2b list is at :703-719. I read
   :1-140 and :410-600 as well (§9.3).

Facts checked and found as stated:
- 159 status lines.
- The fixture line numbers (:251, :252, :182, :207, :281, :360, :149, :32, :76).
- The generator lines (:435-438, :967-968, :731, :546, :976).
- `requiredWhen` at `types/index.ts:1116`.
- `environmentToEnvMap` writes only the rounds present (`recordEnvironment.ts:162-164`).
- `buildStandardVariables` (`referenceStandardVariables.ts:284-301`).
- The data values of the approved table (9.98 / 125.0, signs, K 0.01 / 0.11-0.13 / 0.02, DMN 0.0034 / 0.01 / 0.031 /
  0.062, ELC 0.0000018 / 0.00336 / 0.01).
- E2309 `M_T3#1:true` is reachable with the approved constants. It was found: S04, K2 0.43 %.

### 9.2 Choices the prompt did not decide

1. **Coefficient vector length.** The generated load-cell standards hold `[0, C1, C2, C3, 0, 0]` (C0-C5 explicit).
   The data holds `[C0, C1, C2, C3]` and relies on the zero-fill. Both give the same `STD_C*`. Explicit is clearer
   for an assessor.
2. **One Force standard per direction serves every point.** Real data switches standard at 20 kN; the approved table
   gives one standard per enabled direction. C1 is set by the direction's highest point. So with 2 rows (S11:
   25 kN and 0.0005 kN) the small point's signal is tiny (0.00005 mV/V). The ranges allow this; V25 says they cross
   thresholds by design.
3. **2b checks more than the rows.** The prompt says "compare Reference Case no. 1's ROWS". I kept 2b on the full
   `rangeViolations`: resolution, boxes, rounds, temperatures, direction inputs, rows. The standards-level
   differences are listed as expected lines rather than skipped. So the RC1 rows, and everything else, are still
   compared, and the real standards are visibly outside by design.
4. **What 3g calls "a real constant".** 3g fails on:
   - any real id (standard key, row M_STD, record pick);
   - any real non-trivial coefficient;
   - any standard or pick whose whole constant set equals a real one.

   It does **not** fail on a single 2-digit K equal to a real value. Such values lie inside the approved ranges, and
   the generator has no rule to avoid them. Those coincidences are listed in §6.1 (Force T K3 0.02; E2309 S04 K4
   0.11). If the owner wants single values excluded too, that is a new rule.
5. **Rounds with no `requiredWhen`.** None of the three fixtures has such a round, so the "always typed" path is
   exercised only by the code (`requiredRoundIndexes`), not by the data.
6. **Siblings.** `M_U3R` is grouped with `M_U1-3`, and `M_S3R` with `M_S1-3`, through the conditional's inner rule.
   So the `equalize` / `identicalRuns` operators can make the reverse run equal to the forward runs, as in S04 C and
   S07 T. A null reverse run is unaffected.
7. **Gene placement.**
   - Force standard genes exist for every template direction, as row genes do, so ticking a direction keeps its
     standard genes.
   - `r` and `c1` are both always drawn. Which one is used depends on the highest point at materialise time.
8. **Loci for `STD_*`.**
   - `STD_C0/C4/C5`, `STD_TO_N` and the crosshead `STD_C*` map to nothing, as they are fixed.
   - Earlier, every `STD_*` mapped to `M_PT`. Now only C1-C3 do.
9. **Standard keys.** The equation id is `'mock'` for all of them, as the prompt says:
   `MOCK-FRC-T::mock`, `MOCK-FRC-C::mock`, `MOCK-DMN::mock`. The record pick's equipmentId is `MOCK-ELC` and its
   label comes from the template (`'Stopwatch'`, `crossheadE2658Template.ts:116`).
10. **`checkRanges` extensions.** The generator now also refuses ranges where:
    - a `standard` rule sits on a column that is not the template's standard column;
    - the standard column has no `standard` rule;
    - the load-cell directions are not the template's;
    - a constant rule is empty or not positive;
    - the record-standard ids are not the template's;
    - a conditional box is not a checkbox, or its `positive` column is not listed before it.

### 9.3 Files read beyond the prompt's list, and why

- **`docs/PHASE_80G_RESULT.md`**: :243-672 and :687-815. These are sections 5, 6 and 8 as asked; the first lines of
  §7 came with the read.
- **`phase80gBranchCoverage.test.ts`** :1-140 and :410-600:
  - the Task 1 harness, which imports the real standards (to keep them for 1a);
  - the 2a / 2b / 3b helpers, which must change with the type.
- **`mockupInputSet.ts`** (whole, read only): the `MockInputSet.standards` / `recordStandards` shapes, and the
  standards check in `evaluationArgs` that a generated set must pass.
- **`recordEnvironment.ts`**:
  - :60-89: `requiredRoundIndexes`, reused so the generator's round rule is the app's;
  - :158-166: fact check;
  - grep :207-210: `RecordStandardEnv`.
- **`recorderTemplateMockup.ts`** greps: `StandardsById` :55, `MockupCellResult` / `MockupResult` :95-109 (3i reads
  `M_F3R`).
- **`referenceStandardVariables.ts`** greps: `StandardVariableSource` :192, `EquipmentConstantValues` :131.
- **`src/types/index.ts`** greps: `requiredWhen` :1116, `RoundEnvironment` :1287.
- **Data and fact checks:**
  - `forceIso7500Excel.ts` :17-76 (the [data] citations of C, K and outputUnit);
  - `forceIso7500Rev3Template.ts` greps (:39, :83-99: which rounds Force reads, and that 7-8 / 15-16 are behind REV);
  - `forceIso7500Template.ts` grep (:181, :187);
  - `crossheadE2309Template.ts` :86-95;
  - `crossheadE2309Rev2Template.ts` imports;
  - `crossheadE2658Template.ts` grep (:116, SW label);
  - `phase67fCrossheadSpeedTexts.test.ts` :104-116.
- **`tsconfig.json`**: to see why `tsc` passed before the test file was updated. The tests are excluded.
- **Scratch scripts in the session scratchpad, outside the repo, run with `tsx`:**
  - a dump of the three templates (rounds with `requiredWhen`, directions, boxes) and of Reference Case no. 1
    (boxes, rounds, standards, `M_U3R` / `M_S3R` per row);
  - the three reports, with each set's standards, rows and the E2309 `M_USTD` / `M_ALLOW` / `M_T3` / `M_CLSN` values
    (§6);
  - the coincidence count of §6.1.
