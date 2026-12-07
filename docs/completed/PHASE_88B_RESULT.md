# Phase 88B — RESULT: column aggregate `col_maxgap`

Date: 2026-11-29 · Model: Claude Opus 5.5 · Nothing committed, nothing deployed.

The gate stopped once (Task 1 found three prompt statements that were wrong, §3). The owner ruled on all three in chat
before any edit:
- **R1 — empty cells: "Copy col_max".** An empty cell in a filled row makes col_maxgap wait for input, exactly as
  col_max does. Test 3 checks that at evaluator level. A separate record-level case checks that a wholly blank row
  is skipped, which gives 300.
- **R2 — Task 3: "Leave it unchanged".** No test pins the list exactly, so no existing test was edited.
- **R3 — hit file outside Constraints: "Proceed, don't touch".** The `RecorderTemplateBuilderPage.tsx:2288` tooltip
  was not edited.

## 1. Pre-work

```
git branch            → * feature/trace-ui   (also: claude/phase-75-email-code-login-5aad3b [+ worktree], feature/analysis-module,
                         feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD → f78d7d6
git worktree list     → C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line → 150   (saved to $env:TEMP\88b_status_before.txt)
```

node processes:
- **Dev server: PID 35392**, `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`. It is
  started by PID 10296 `npm-cli.js run dev`, and netstat shows `[::1]:5173 LISTENING 35392`. The full path is
  `C:\Users\seela\Desktop\LIMS-New`, the folder this phase edited.
- The other node processes are `@modelcontextprotocol/server-pdf --stdio` (PIDs 26676/15292, 31072/31060,
  33980/36508, 24288/15336). They are not project processes.
- Nothing runs from `LIMS-New-Backup`. That folder exists inside the project, but no command line names it.

## 2. Baseline (carried)

`$since` = 11/29/2026 17:41:35 (PHASE_88A_RESULT.md). HEAD = f78d7d6, and the file list since then came out **empty**:

```
count=0
```

So the suite was not run before the edits. The baseline is 88A's final count: **325 files / 5918 tests, 0 failed, tsc 0,
build 0**.

## 3. Task 1 — map (before any edit)

### 3.1 `git grep -n -i "col_stdev" -- src`

| file:line | what it is |
|---|---|
| `src/modules/recorder/formula/builtins.ts:146` | **the list**: `COLUMN_AGGREGATES` (:140-147) |
| `src/modules/recorder/formula/evaluator.ts:861-865` | **evaluator dispatch**: `applyColumnAggregate` switch (:849-869) |
| `src/modules/recorder/formula/builtinDocs.ts:389-405` | **in-app docs**: `AGGREGATE_DOCS.col_stdev` (the Builder's Formula Help reads these) |
| `src/modules/recorder/formula/trace.ts:176` | trace: a doc comment listing the six names (trace logic itself is generic, see 3.2) |
| `src/pages/RecorderTemplateBuilderPage.tsx:2288` | a Builder tooltip "col_mean, col_max, col_stdev, …". It is examples ending in "…", not a list. **Not on the Constraints list → ruled R3: not touched** |
| `src/modules/recorder/formula/__tests__/builtins.test.ts:181` | test: "recognises the six column aggregates" (membership only, see 3.4) |
| `src/modules/recorder/formula/__tests__/evaluator.test.ts:97-98` | test: col_stdev sample denominator |
| `src/modules/recorder/formula/__tests__/trace.test.ts:149,178,408` | tests: trace golden cases; `it.each` of six names "exposes its inputs" |
| `src/modules/recorder/formula/__tests__/traceGoldenFixtures.ts:105,131` | test fixtures for trace golden cases |

### 3.2 Places that use the list without naming `col_stdev`

These were found with `git grep COLUMN_AGGREGATES|isColumnAggregate`. Each reads `COLUMN_AGGREGATES` /
`isColumnAggregate`, so col_maxgap reaches it with **no edit**:
- **validator**: `validator.ts:317` (summary/block only, bare column, not in a function body, :319-345);
  `validator.ts:822` (a custom function may not take an aggregate's name); `validator.ts:1014` (`RESERVED_FUNCTION_NAMES`).
- **pre-row rule**: `recorderTemplateValidation.ts:324` in `analyseSummaryRowVisibility` (function at :292; the
  prompt's 276 + 18 = 294 is close but not exact).
- **autocomplete**: `src/services/formulaSuggestions.ts:112,209,336`.
- **in-app function list**: `src/components/FormulaHelpModal.tsx:309` (Functions tab, joined with `AGGREGATE_DOCS`).
- **trace**: `trace.ts:610,698,775` (substitution, inputs, sole-aggregate node).
- Template Verification `calculationInventory.ts:192`, out of scope and not touched; it is a generic
  `isColumnAggregate` check.

### 3.2a `col_maxgap` / `COL_MAXGAP`

`git grep -n -i --untracked "maxgap"` across the whole repository (src, every fixture, scripts) finds only
`docs/PHASE_88A_STATUS.md:15,25` and this phase's prompt. **No hit in src or any fixture**, so there was no STOP.

### 3.3 Outcomes copied (`evaluator.ts`, before edit)

| case | col_max / col_stdev outcome | file:line |
|---|---|---|
| zero rows | awaiting-input "`<fn>(<COL>) has no rows to work with yet.`" | `evaluator.ts:811-813` |
| column in no row at all | invalid-computation "`'<COL>' is not a known column.`" | `:819-821` |
| an empty cell (null / undefined / '') in any row | awaiting-input "`<COL> is not filled in for every row yet.`" (**not skipped**) | `:826-830` (`isEmpty` :149) |
| a text value | invalid-computation "`<fn>(<COL>) needs numbers, but <COL> contains text.`" | `:831-833` |
| col_stdev, 1 value | invalid-computation "`col_stdev needs at least 2 rows.`" | `:862-864` |
| wholly blank row (every typed column blank) | dropped before summaries on the record page, commit and preview | `recorderTemplateMockup.ts:495`, `calibrationRecordService.ts:1037` (directions :544-546) |

col_maxgap reuses all of these, because it is one more `case` in the same `applyColumnAggregate`, reached after the same
checks.

### 3.4 A test pinning the list exactly

**None found.**
- `builtins.test.ts:180-185` only checks that six names are recognised (plus `col_median` false). A seventh name
  passes it.
- `builtinDocs.test.ts:33-43` checks "AGGREGATE_DOCS matches COLUMN_AGGREGATES exactly". It is derived from the list,
  so it **requires** a docs entry and needs no edit.
- `formulaReferenceCoverage.test.ts:26`, `FormulaHelpModal.test.tsx:52` and `formulaSuggestions.test.ts:78` are also
  derived from the list.

### 3.5 Statements in the prompt found wrong

1. **"skipping empty values exactly as col_max does"** (Task 2) and **test 3 "50, (empty), 100, 400 → 300"** are wrong.
   col_max does not skip empty cells: `evaluator.ts:826-830`, FORMULA_GRAMMAR §6 ("Aggregates do not skip
   empties"), and the in-app col_count text all say so. Only wholly blank rows are dropped, and that happens at
   the record level. ADR-010:60 ("skipping empty values") is wrong on the same point; it was not edited here.
   Resolved by **R1**.
2. The column-formula message quoted from FORMULA_GRAMMAR:155 is out of date. The real message is "Column
   aggregates can only be used in summary fields **and report blocks**, not in column formulas." (`validator.ts:331`).
   Aggregates are also allowed in report blocks (ADR-017 D4), not only in summaries. Test 8 compares against
   col_max's message, so it is unaffected. The FORMULA_GRAMMAR line was not changed (out of scope).
3. "An exact-list test for aggregates may exist": none does (3.4).
4. "Every file that names col_stdev is a place that lists or handles the aggregates": the wrong way round. Most
   handlers do not name it; they read `COLUMN_AGGREGATES` (3.2). One file that does name it, the Builder tooltip, is
   not a list (R3).
5. Pre-row line numbers: `analyseSummaryRowVisibility` is now at :292 (not 276 + 18 = 294).

## 4. What was added where

| file | change |
|---|---|
| `src/modules/recorder/formula/builtins.ts` | `'col_maxgap'` added to `COLUMN_AGGREGATES` after `col_stdev` (+1 comment line) |
| `src/modules/recorder/formula/evaluator.ts` | `case 'col_maxgap'` in `applyColumnAggregate`: < 2 values → invalid-computation `col_maxgap needs at least 2 rows.`; otherwise a sorted **copy** (ascending) and the largest neighbour difference, through `requireFinite`. Unrounded. The trace keeps row order. |
| `src/modules/recorder/formula/builtinDocs.ts` | `AGGREGATE_DOCS.col_maxgap` (en + th summary, signature `col_maxgap(COLUMN)`, example `col_maxgap(M_NOM)` with a bilingual note, the shared `aggregateWarning`). One comment changed from "all six aggregates" to "every aggregate". |
| `src/modules/recorder/formula/trace.ts` | doc comment at :176 now also names `col_maxgap` (comment only; CRLF kept) |
| `docs/FORMULA_REFERENCE.md` | `#### col_maxgap(COLUMN)` after col_stdev, English then Thai, including "meant for the largest spacing between neighbouring points" |
| `docs/reference/FORMULA_GRAMMAR.md:151` | `· col_maxgap(COL)` added to the list |
| `src/modules/recorder/formula/__tests__/phase88bColMaxgap.test.ts` | new, 18 tests |

The validator, pre-row rule, autocomplete, Formula Help list and trace were not edited. They pick the name up from
`COLUMN_AGGREGATES` (3.2). No u_op, no template constant, no Extensometer content.

## 5. Task 3 diff

**No exact-list test found**, and the owner ruled R2 (leave it unchanged). No existing test file changed.

## 6. Tests (new file, entry points: `evaluate` summary context as `evaluator.test.ts`; `validateExpression` /
`validateCustomFunctions` as `validator.test.ts`; `evaluateMockup`; `rowVisibleSummaryIds` / `preRowSummaryIds` as
`phase49gRowVisibleSummary.test.ts`; `traceExpression` as `trace.test.ts`)

| # | case | result |
|---|---|---|
| 1 | 50,100,200,300,400,500,600,700 → 100 | pass |
| 2 | rows 700, 50, 300, 100 → 400 | pass |
| 3a | 50, (empty cell in a filled row), 100, 400 → awaiting-input, kind and message equal col_max's (R1) | pass |
| 3b | evaluateMockup 50, (wholly blank row), 100, 400 → GAP 300 (col_max 400) | pass |
| 4 | 10,10,20 → 10; 5,5 → 0; -5,0,10 → 10 | pass |
| 5 | 1.0004, 1.0012, 1.0030 → toBeCloseTo(0.0018, 12) | pass |
| 6a | one value → same kind/message as col_stdev (invalid-computation, "col_maxgap needs at least 2 rows.") | pass |
| 6b | zero values → same as col_stdev (awaiting-input) | pass |
| 7 | text value → same kind/message as col_max (invalid-computation) | pass |
| 8a | `col_maxgap(M_X * 2)` refused with col_max's messages | pass |
| 8b | in a column formula: exactly col_max's message | pass |
| 8c | inside a custom function body: refused as col_max | pass |
| 8d | `def col_maxgap(x)` → "'col_maxgap' is a column aggregate name and cannot be reused." | pass |
| — | `col_maxgap(M_NOM)` in a summary field → no issue | pass |
| 9 | two directions (50,100,200,400 / 700,500,100), each evaluated over its own rows as `calibrationRecordService` does → 200 / 400 | pass |
| 10 | `1 if col_maxgap(M_NOM) > (col_max(M_NOM) - col_min(M_NOM)) / 3 else 0`, a field with a warning: 50..700 → 0, no warning; 50,100,700 → 1, warning shown | pass |
| 11 | pre-row summary over a typed column: `rowVisibleSummaryIds` / `preRowSummaryIds` equal for col_maxgap and col_max (`['S']`) | pass |
| — | trace: origin `column-aggregate` col_maxgap, inputs in row order 700, 50, 300, 100, value 400 | pass |

The ternary syntax needed no change; the template language already uses `a if cond else b`.

## 7. Final checks

| check | result |
|---|---|
| `npx vitest run --reporter=dot` | **326 files / 5942 tests, 0 failed**, exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | exit 0 (`✓ built in 32.20s`, the usual chunk-size warning only) |

Count: 5918 + **18** (new file) + **6** = 5942, and 325 + 1 file = 326. The 6 extra tests come from the existing,
**unchanged** `builtinDocs.test.ts`, which generates one test per doc entry. For `col_*.col_maxgap` they are: example 1
parses, summary en/th, examples[0].note en/th, warning en/th, signature, and at least one example. Done-when 1's
"baseline + the new tests only" therefore holds as 18 written + 6 generated by an existing test from the new entry.

## 8. git status before → after

Before 150. After the code, tests and docs: **157**. After this RESULT file: **158**.

`Compare-Object (before) (after)`, taken before this RESULT was written:

```
 M docs/FORMULA_REFERENCE.md                                         =>   Task 4 section
 M docs/reference/FORMULA_GRAMMAR.md                                 =>   Task 4 list
 M src/modules/recorder/formula/builtinDocs.ts                       =>   in-app doc entry
 M src/modules/recorder/formula/builtins.ts                          =>   list entry
 M src/modules/recorder/formula/evaluator.ts                         =>   evaluator case
 M src/modules/recorder/formula/trace.ts                             =>   doc comment
?? src/modules/recorder/formula/__tests__/phase88bColMaxgap.test.ts =>   new test file
```

No `<=` lines. The one extra entry after this was written is `?? docs/PHASE_88B_RESULT.md`. Every entry is explained.

## 9. Files touched (lines / md5 before → after)

| file | lines | md5 before → after | EOL |
|---|---|---|---|
| src/modules/recorder/formula/builtins.ts | 180 → 182 | 987eb92a85ee878a356731a9910b6c8e → 741843e033b6cbca5ec9839abf4d12c3 | LF kept |
| src/modules/recorder/formula/evaluator.ts | 869 → 885 | 177f083593f04e5bbfbbf44b659ed24f → 402d35f48bab0d992141ce8df255198f | LF kept |
| src/modules/recorder/formula/builtinDocs.ts | 407 → 427 | c98a9c92203cd10cb018dd48b251e818 → 4c44a07df28a20185e3b3c8a915e8bfa | LF kept |
| src/modules/recorder/formula/trace.ts | 1022 → 1023 | 581c73a37ce6de28c56498df3652a1ef → c44f7e3038b98f120a68f67b53517676 | CRLF kept (1023 CR / 1023 lines) |
| docs/FORMULA_REFERENCE.md | 792 → 808 | edbd8c92f9f86ea6bca3d0739a2b5c92 → 6ebdffc3352d3b37289aa79447d95b1a | LF kept |
| docs/reference/FORMULA_GRAMMAR.md | 390 → 390 | 7e3021b798a08050c5b7b60e7eee1f9f → a8b26e491b3d208f18adba89542d0a09 | LF kept |
| src/modules/recorder/formula/__tests__/phase88bColMaxgap.test.ts | new, 253 | — → 9d1693693c85003e7a63b59bfe34c506 | LF |
| docs/PHASE_88B_RESULT.md | new | — | LF |

## 10. Owner check (Done-when 3): look only, save nothing

The dev server already serves this folder (§1), so a page reload is enough.

1. Open the app at http://localhost:5173 and sign in.
2. **Settings** → **Recorder Templates** card.
3. On any template row, click **Edit** (or **View**).
4. In the left panel, scroll to **Summary Fields** and click the small **?** next to the heading. Its tooltip reads
   "Help: column aggregates …". The **Formula Help** window opens on the **Functions** tab. The **Help** button at
   the top of the page also works; then click the **Functions** tab.
5. Under **Column aggregates (summary fields only)**, the last entry is **`col_maxgap(COLUMN)`**, example
   `col_maxgap(M_NOM)`.
6. Click **ไทย** at the top right of the window. The entry reads "ช่วงห่างที่มากที่สุดระหว่างค่าที่อยู่ติดกัน…".
7. Close the window with ✕ and **do not save** the template. If the page asks to leave unsaved changes, there should
   be none, because nothing was typed.
8. Open one committed **Crosshead Displacement** record and check that it looks exactly as before. No Force /
   Crosshead Displacement / Crosshead Speed template or fixture was touched, and the full suite (including their
   golden and commit tests) passed unchanged.

## 11. Open notes

- ADR-010:60 still says aggregates skip empty values, and FORMULA_GRAMMAR:155 still quotes the old column-formula
  message. Both are out of this phase's file list and were left as found.
- The Builder tooltip at `RecorderTemplateBuilderPage.tsx:2288` still lists "col_mean, col_max, col_stdev, …" (R3).
