# Phase 67B — Result: per-record standard constants in formulas (RSTD_<ID>_K<n>)

Date: 2026-10-27. Branch `feature/trace-ui`, folder `C:\Users\seela\Desktop\LIMS-New`. Nothing committed, stashed or pushed.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch            -> * feature/trace-ui (also: feature/analysis-module, feature/calculation-trace,
                          feature/ci-test-gate, feature/data-recorder, master,
                          recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list     -> C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]   (one worktree only)
git status --short    -> 108 lines (Phases 61A–67A uncommitted, as expected)
node.exe processes    -> only @modelcontextprotocol/server-pdf (npx, stdio) — PIDs 7748, 20512, 19188, 35144,
                          13364, 31048, 24684. No dev server (nothing on vite / :5173), nothing from LIMS-New-Backup.
```

## 2. Task 1 — Gate

**a. Baseline:** `npx vitest run --reporter=default --testTimeout=30000` → **257 files / 4555 tests, all passed**, exit 0
(matches the 67A close).

**b. Anchors.** All correct, with these notes:

| Anchor | Result |
|---|---|
| `types/index.ts:1140, :1233, :1461, :1467, :880-886` | Correct (`RecordStandardSnapshot` itself at :884-886). |
| `calibrationRecordService.ts:883-900, :938, :958, :455, :500, :822, :1697, :1826` | Correct (numbers as before this phase; the edits here shift them by a few lines). |
| `standardResolutionService.ts:58`; `{}` on a failed read | Correct (:58-77; `catch { return {}; }`). |
| `recordEnvironment.ts:146-180`; `evaluator.ts:425-498` | Correct. |
| `validator.ts:98-102, :553-566`; `recorderTemplateValidation.ts:266, :577, :606` | Correct. |
| `trace.ts:511-526`; `recordCalculationTrace.ts:781-791` | Correct. |
| Callers of `environmentToEnvMap` | Complete. **Note:** `RecordEntryPage.tsx:557` and `DirectionPanel.tsx:232` are the **View calculation** env only; the grid values come through `recordRecalculation.ts:73` (from `useLiveRecalculation.ts:242`). `RecorderTemplateBuilderPage.tsx:3073-3089` builds its own map but is `MockupHarness` (not mounted, not touched). |
| `referenceStandardVariables.ts:315-329, :489-513, :498` | Correct (`:498` is `if (available.size === 0) return null;`). |
| `referenceStandardOptions.ts:310-348` | Correct. |
| `RecordEntryPage.tsx:1268-1310, :820-826, :360-373` | Correct. |
| `TestDataRecordPreview.tsx:189, :334, :389, :412` | Correct. |

**c(1). Does commit refuse a record with an awaiting-input / invalid-computation formula cell?**
**Yes for row and summary formulas — no for report-block cells and text placeholders.**
- Single grid: every row cell error → issue `Row n, KEY: …` (`calibrationRecordService.ts:1015`, inside
  `if (cell.error)`), every summary error → `Summary SUMMARY_X: …` (:1026). Both kinds. (Line numbers after this phase.)
- Directions: the same per direction (:561 rows, :572 summary).
- So a missing stopwatch constant read by a **column or summary field** blocks commit with no new commit code
  (proved in the new tests, §6).
- **Not** for blocks/text: commit keeps only `rows | summary | texts` of the evaluation (:995); a **block table's
  formula cells are not evaluated into issues at all**, and a text placeholder that fails becomes an
  `[unresolved: …]` marker that blocks **Approve**, not commit (`:208-220` after this phase, `unresolvedTextReason`; D7). That is
  today's rule for every input; this phase does not change it. I judged it does not change the 67B work (no commit
  code is asked for) and continued — see §8.

**c(2). How is a COMMITTED record's grid/summary shown?** Two different ways:
- **Single grid (no directions):** the grid is seeded with the record's stored rows (`RecordEntryPage.tsx:1616`,
  `rows={record.rows}` on `<RecordingGrid>`), which hold the values frozen at commit. The page's
  "re-run recalculation" effects fire when `state` is set, before the grid mounts (it waits for the standards and
  conversion rules), so nothing re-evaluates the shown values afterwards. **Frozen.**
- **Direction panels:** `DirectionPanel`'s effect fires on mount, after its own grid mounts, so a committed direction
  **is re-evaluated** through `useLiveRecalculation` → `recalculateRecord` → `environmentToEnvMap`.
- **View calculation** (both) always re-evaluates through `environmentToEnvMap`.
- So the snapshot constants must feed the env map for a committed record — done: `recordStandardEnvFromSnapshots`
  (`recordStandardSnapshots[<ID>].constants`), never live data. Test: a committed direction whose live constant is
  moved to 99 and whose frozen row is tampered to 123 still shows `10 × 0.0000018`.

**d. Design.** `environmentToEnvMap` takes a 6th optional `recordStandards: { declared: [{id,label}], picks?: {id →
{equipmentId, constants}} }`. Per declared id it writes two markers whose keys contain `#` (no formula can name
them): `RSTD_<ID>#label` = label, `RSTD_<ID>#picked` = equipment id or null; and, only when picked, one key
`RSTD_<ID>_K<n>` per finite `k<n>`. The evaluator reads a present key; for an absent one the markers say why:
no `#label` → not declared; `#picked` null → awaiting-input; picked → "has no constant". Absent argument, or
`declared: []` → not one key added, so a template without `recordStandards` gets a byte-identical map (tested).

## 3. What was built

- **Evaluator** — intercepts only names starting `RSTD_` with a second underscore (a section `RSTD` column keeps
  resolving). Messages, exactly as the prompt:
  - not picked → awaiting-input `No Stopwatch has been selected for this record yet, so RSTD_SW_K1 has no value.`
  - picked, k<n> absent (also a `{}` map) → invalid-computation `Stopwatch CAL-ELC-001 has no constant K3.`
  - not declared → invalid-computation `'RSTD_XX_K1' is not a per-record standard in this template.`
  - malformed name of a declared id (`RSTD_SW_X`, `RSTD_SW_K0`) → the Verify rule text below.
  Valid in row, summary, block and text-placeholder contexts. New trace source `rstd` (record-level value).
- **Values:** draft = live `loadEquipmentConstants(pick)` (record page on open and on each pick change; Test Data on
  pick). A pick counts once its constants are loaded (awaiting-input until then, never an error flash). Commit and
  draft preview = the snapshot frozen at `:883-900` (env built right after it, passed to both the single grid and
  `evaluateDirectionsForCommit`). Committed = `recordStandardSnapshots`.
- **Callers:** all seven pass it. `useLiveRecalculation` gets a primitive `recordStandardsKey` string (freeze class,
  like `directionInputsKey`); `recalculateRecord` an optional 9th argument; `DirectionPanel` an optional
  `recordStandardsKey` prop. Each recalculation effect now also re-runs when the key changes.
- **Verify** — `TemplateShape.recordStandardIds` (filled only when declared). Undeclared id → `'RSTD_SX_K1' is not a
  per-record standard in this template. Did you mean 'RSTD_SW_K1'?`; malformed → `'RSTD_SW_X' is not a valid
  per-record standard value. Write RSTD_SW_K followed by the constant's number, counting from 1.` The existence of
  k<n> is not checked. A summary field reading `RSTD_<ID>_K<n>` stays row-visible (two-underscore rule).
  Not added to RESERVED_SECTION_IDS, variableDocs, formulaVariableList or formulaSuggestions (ruling 2ก).
- **View calculation** — a read constant is named `Stopwatch K1`; a not-picked stopwatch is the one missing input
  `Stopwatch` however many K's the formula reads; a missing K is an error naming the device.
- **Record page (draft)** — red line under the picker: `CAL-ELC-002 has no constant K3. Add it on the equipment's
  Constants tab.` / `… has no constants K1, K3. Add them …` — also when the device has no constants at all. The K's
  are collected (by tokens, so not from strings) from section formulas, summary fields and their warnings,
  block-table formulas and text placeholders. New helpers in `referenceStandardOptions.ts` only; nothing existing
  there changed.
- **Test Data** — one picker per declared entry (label, entry categories, sorted by id), grey names under it
  (`RSTD_SW_K1, K2 …` until a device is picked, then that device's own, e.g. `RSTD_SW_K1, K2, K3`), the same red
  line, nothing saved. No extra read for a template without `recordStandards`.

## 4. Files changed (one line why)

| File | Why |
|---|---|
| `src/modules/recorder/formula/evaluator.ts` | `RSTD_` branch, name helpers, marker keys, `rstd` trace source. |
| `src/services/recordEnvironment.ts` | 6th argument; `RecordStandardEnv`, key/parse, `declaredRecordStandards`, `recordStandardEnvFromSnapshots`. |
| `src/services/recordRecalculation.ts` | Optional 9th argument passed to the map. |
| `src/modules/recorder/hooks/useLiveRecalculation.ts` | `recordStandardsKey` parameter (string), in `recalc`'s deps. |
| `src/modules/recorder/components/DirectionPanel.tsx` | `recordStandardsKey` prop → hook, re-run effect, View calculation. |
| `src/pages/RecordEntryPage.tsx` | Load constants on open/pick change; key (live or snapshot); grid, panels, trace; red line. |
| `src/modules/recorder/components/TestDataRecordPreview.tsx` | Picker, constants read, grey names, red line; key to grid, panels, trace, certificate text. |
| `src/services/calibrationRecordService.ts` | Env for commit/preview built from the just-frozen snapshot, both paths. |
| `src/modules/recorder/formula/validator.ts` | `recordStandardIds` in the shape; undeclared / malformed checks. |
| `src/services/recorderTemplateValidation.ts` | Shape filled when declared; row-visible summary rule. |
| `src/modules/recorder/formula/trace.ts` | `failedLeaf` classifies `RSTD_` as a record-level value. |
| `src/services/recordCalculationTrace.ts` | `Stopwatch K1` label + names, not-picked missing input, message pattern. |
| `src/services/referenceStandardOptions.ts` | Added `collectRecordStandardConstantIndices`, `findMissingRecordStandardConstants`. |
| `docs/PHASE_67B_RESULT.md` | This report. |

`src/types/index.ts` was not needed. Line endings kept (CRLF files: validator, recorderTemplateValidation, trace,
recordCalculationTrace, recordRecalculation, useLiveRecalculation, DirectionPanel — CR count = LF count after).

## 5. New tests (new files only; no existing test edited)

| File | Tests |
|---|---|
| `src/services/__tests__/phase67bRecordStandardFormulas.test.ts` | 48 — golden (spec §2 K1–K3 in row, summary, text; every context; live path); the three outcomes + `{}` map + `""` pick + malformed; env map exact keys, absent = before; Verify (row/summary/block/text, undeclared + suggestion, malformed, no k-existence check, section `RSTD` column, row-visible summary); View calculation labels/causes; commit from snapshot, constant edited after commit, missing K / no constants / no pick refused, draft preview = snapshot; Force ×2 + Displacement ×2 identical env keys, every `evaluateMockup` and `recalculateRecord` value, Verify issues `[]`; red-line helpers. |
| `src/pages/__tests__/phase67bRecordStandardFormulasPage.test.tsx` | 10 — record page: live values, red line (missing K3; no constants at all), pick → recalculates; committed single grid = frozen rows; committed direction re-evaluated from snapshot; Test Data: picker + grey names + values + nothing saved, red line, Force no extra read, no-standard template no read. |

## 6. Counts

| | Files | Tests |
|---|---|---|
| Before (baseline) | 257 | 4555 |
| After | 259 (+2) | 4613 (+58), all passed, exit 0 |

`npx tsc --noEmit`: clean, exit 0.

The **first** full run after the build had 2 failures (4611/4613, exit 1): (a) my new page test "a device with every
constant read" — its `waitFor` used the 1 s default while the constants read is slower under a full parallel run;
the file now sets `configure({ asyncUtilTimeout: 10000 })` (new file, no assertion changed); (b) the existing
`phase50g2CertificateLayoutScreens.test.tsx` ("Locking certificate layout…" not found) — not touched by this phase;
it passed when run alone, and in the second full run. Second full run: 259 / 4613, all passed.

`git status --short`: 108 lines before → 116 after (with this file). Lines this phase added:
```
 M src/modules/recorder/formula/evaluator.ts
 M src/modules/recorder/formula/trace.ts
 M src/modules/recorder/formula/validator.ts
 M src/services/recordCalculationTrace.ts
 M src/services/recordEnvironment.ts
?? docs/PHASE_67B_RESULT.md
?? src/pages/__tests__/phase67bRecordStandardFormulasPage.test.tsx
?? src/services/__tests__/phase67bRecordStandardFormulas.test.ts
```
(The other eight files touched were already `M`.)

## 7. Facts in the prompt found wrong

1. **"Force template in Test Data makes no equipment read" (Task 5) — wrong.** Force has a `standard` column, so
   Test Data's existing `loadStandardOptions()` (`TestDataRecordPreview.tsx:189` → `referenceStandardOptions.ts:119`)
   already reads the whole Equipment Control list once. What holds, and is tested, is **no extra read**: Force calls
   `getAllEquipment` exactly once, as before 67B; a template with neither a `standard` column nor `recordStandards`
   calls it zero times. Only a test's wording changed; no code.
2. **c(1) is only partly true** (§2): commit refuses row/summary errors, but not block-table cells or text
   placeholders (those become Approve-blocking markers, D7). No code changed for it.
3. **c(2) is not one answer** (§2): the committed single grid shows frozen rows; direction panels and View
   calculation re-evaluate. The listed "callers" `RecordEntryPage.tsx:557` and `DirectionPanel.tsx:232` are the
   View-calculation env, not the grid.
4. `recordValueLabel` alone could never label a read `RSTD_` value (it is used only for an EMPTY record value, and an
   `RSTD_` key is never empty). To get "Stopwatch K1" in View calculation, `traceRecord` now adds those names to its
   `names` map (only when the template declares `recordStandards`; the caller's names win).

## 8. Notes for the owner / later phases

- I did not STOP on §7.1–7.3: none changed what is built, and each is reported here. Say if you want a stop next time.
- PDF renderers were not touched (as the prompt says): a **block-table** formula reading `RSTD_` evaluated at PDF
  render time would not see the stopwatch. Certificate **text** is frozen at commit, so it is unaffected. Relevant to
  67C/67E if a budget table reads the stopwatch.
- Noticed, **not verified**: for a committed record the page passes `standardsById = {}` (options are not loaded once
  committed), while `useLiveRecalculation`'s doc says "frozen snapshots once committed". A committed direction panel
  that re-evaluates `STD_*` may therefore show those cells waiting. Unrelated to 67B; not touched.

## 9. Owner browser check

1. Open an existing **Force draft** — no Stopwatch box, numbers as before.
2. Open **SCS-CAL-26040** — no Stopwatch box, numbers as before.
3. Builder → Force template → **Test Data** — no Stopwatch box, numbers as before.
(The stopwatch itself appears only with the speed template, 67E.)
