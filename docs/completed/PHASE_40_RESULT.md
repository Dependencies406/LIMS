# Phase 40 Result — Equipment constants reachable from formulas as `STD_K*`

Date: 2026-09-10
Branch: `feature/trace-ui`
ADR written: `docs/adr/ADR-021-equipment-constants-in-formulas.md`

**Nothing was committed, staged, stashed or pushed.** The working tree is left
dirty for the owner to review and commit.

---

## 1. Pre-work output, verbatim (CLAUDE.md RULE 3/4/8)

```
=== git branch ===
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

=== git worktree list ===
C:/Users/seela/Desktop/LIMS-New  1c00307 [feature/trace-ui]

=== git status ===
On branch feature/trace-ui
Your branch is up to date with 'origin/feature/trace-ui'.

Changes not staged for commit:
	modified:   firestore.rules
	modified:   src/pages/RecorderTemplateBuilderPage.tsx
	modified:   src/pages/__tests__/builderTabInventory.test.tsx

Untracked files:
	docs/PHASE_38_PROMPT_SHIP_TIMEZONE_AND_CLEAN_RULES.md
	docs/PHASE_38_RESULT.md
	docs/PHASE_39A_PROMPT_RENAME_TEST_REPAIR.md
	docs/PHASE_39A_RESULT.md
	docs/PHASE_39_PROMPT_RENAME_TEMPLATE_IDS.md
	docs/PHASE_39_RESULT.md
	docs/PHASE_40_PROMPT_EQUIPMENT_CONSTANTS.md
	docs/adr/ADR-020-template-id-rename.md
	src/pages/__tests__/renameIdControl.test.tsx
	src/services/__tests__/templateIdRename.test.ts
	src/services/templateIdRename.ts
```

```
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List

ProcessId   : 22504
CommandLine : "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" -y
              @modelcontextprotocol/server-pdf --stdio

ProcessId   : 14580
CommandLine : "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontex
              tprotocol\server-pdf\dist\index.js" --stdio

ProcessId   : 22912
CommandLine : "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y"
              "@modelcontextprotocol/server-pdf" "--stdio"

ProcessId   : 31676
CommandLine : "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontex
              tprotocol\server-pdf\dist\index.js" --stdio

ProcessId   : 20712
CommandLine : "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev

ProcessId   : 29512
CommandLine : "node"   "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"

ProcessId   : 3916
CommandLine : "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y"
              "@modelcontextprotocol/server-pdf" "--stdio"
```

```
=== netstat :5173 ===
  TCP    [::1]:5173             [::]:0                 LISTENING       29512
```

### Full paths, as required

| What | Full path |
|---|---|
| Project / working directory | `C:\Users\seela\Desktop\LIMS-New` |
| Only worktree | `C:/Users/seela/Desktop/LIMS-New` on `feature/trace-ui` @ `1c00307` |
| Dev server (vite, PID 29512, listening on 5173) | `C:\Users\seela\Desktop\LIMS-New\node_modules\vite\bin\vite.js` |
| Its parent (`npm run dev`, PID 20712) | `C:\Program Files\nodejs\node.exe` running npm from the same project |
| The four other node processes | MCP `server-pdf` under `C:\Users\seela\AppData\Local\npm-cache\_npx\...` — unrelated to this project |

**Confirmed: nothing runs from `LIMS-New-Backup`.** That directory does exist,
nested inside the project at
`C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`, but the vite process
resolves through `C:\Users\seela\Desktop\LIMS-New\node_modules`, the project's
own. Branch is `feature/trace-ui`, as expected. One worktree only.

**The working tree was dirty as expected** (`firestore.rules`, the Phase 38/39
documents and sources). None of it was changed, added, committed, stashed or
pushed.

> **One correction to CLAUDE.md's own checklist.** It states the expected dev
> server directory as `C:\Users\seela\OneDrive\Desktop\LIMS-New`. The actual
> repository and the running server are both at `C:\Users\seela\Desktop\LIMS-New`
> — no `OneDrive` segment. The checklist line is stale.

### Baseline

```
npx vitest run

 Test Files  88 passed (88)
      Tests  1819 passed (1819)
   Duration  54.95s
```

Matches the prompt's stated expectation of 88 files / 1819 tests exactly.

---

## 2. Task 1 — THE GATE, verbatim

`npx vitest run src/services/__tests__/equipmentConstantVariables.test.ts --reporter=verbose`

```
 ✓ k1/k2/k3 resolve as STD_K1/STD_K2/STD_K3 with the equipment's stored values > each STD_K{n} is the value stored under that equipment's own k{n} 2ms
 ✓ k1/k2/k3 resolve as STD_K1/STD_K2/STD_K3 with the equipment's stored values > does not shift them by one, in either direction 1ms
 ✓ k1/k2/k3 resolve as STD_K1/STD_K2/STD_K3 with the equipment's stored values > resolves through the live drafting path too (equationToStandardSource) 1ms
 ✓ k1/k2/k3 resolve as STD_K1/STD_K2/STD_K3 with the equipment's stored values > an equipment with no constants resolves no STD_K* at all — not zeros 0ms
 ✓ a gap in the numbering is a genuine absence, NOT a zero and NOT a renumbering > STD_K7 resolves to k7's value — the high number is not renumbered down to K3 0ms
 ✓ a gap in the numbering is a genuine absence, NOT a zero and NOT a renumbering > STD_K3 is ABSENT — the key does not exist, and specifically is NOT 0 0ms
 ✓ a gap in the numbering is a genuine absence, NOT a zero and NOT a renumbering > the missing slot ERRORS in a real formula rather than computing with 0 4ms
 ✓ a gap in the numbering is a genuine absence, NOT a zero and NOT a renumbering > the STD_C* zero-fill exception does NOT extend here — both on one row 1ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > a legacy c1 key resolves as STD_K1 1ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > c1 is constant number 1 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > C1 is constant number 1 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > k1 is constant number 1 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > K1 is constant number 1 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > c7 is constant number 7 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > k12 is constant number 12 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > k0 is not a constant key at all 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > c0 is not a constant key at all 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > k01 is not a constant key at all 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > k is not a constant key at all 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > kx is not a constant key at all 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > x1 is not a constant key at all 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} >  is not a constant key at all 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > 1 is not a constant key at all 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > k1x is not a constant key at all 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > a raw legacy map reaching buildStandardVariables directly is still normalised 0ms
 ✓ legacy c/C keys normalise to the same STD_K{n} > drops entries that are not usable rather than defaulting them 1ms
 ✓ a snapshot captured by this phase replays the same numbers as the live path > toStandardSnapshot carries the constants across 1ms
 ✓ a snapshot captured by this phase replays the same numbers as the live path > the snapshot and the live source build an IDENTICAL STD_* map 0ms
 ✓ a snapshot captured by this phase replays the same numbers as the live path > the same formula computes the same number, digit for digit, on both paths 2ms
 ✓ a snapshot captured by this phase replays the same numbers as the live path > an equipment with NO constants produces a snapshot with no constants field at all 0ms
 ✓ STD_K1/K2/K3 compute exactly what STD_UA/UB/UC computed (the owner's mapping) > RSS(STD_K1, STD_K2, STD_K3) equals RSS(STD_UA, STD_UB, STD_UC), digit for digit 1ms
 ✓ STD_K1/K2/K3 compute exactly what STD_UA/UB/UC computed (the owner's mapping) > the retirement mapping is exactly the owner's: UA→K1, UB→K2, UC→K3 0ms
 ✓ an OLD snapshot, written before this phase, replays exactly as it did > STD_UA/UB/UC still resolve from the stored uA/uB/uC 0ms
 ✓ an OLD snapshot, written before this phase, replays exactly as it did > a formula written under the old version still evaluates 1ms
 ✓ an OLD snapshot, written before this phase, replays exactly as it did > carries no STD_K* — absent, not zero 0ms
 ✓ an OLD snapshot, written before this phase, replays exactly as it did > leaves STD_UCAL, STD_RESOLUTION, STD_C* and STD_TO_N untouched by this phase 0ms
 ✓ the retired names are RESOLVABLE but NOT OFFERABLE > they resolve — or every reprint of a pre-ADR-021 certificate breaks 0ms
 ✓ the retired names are RESOLVABLE but NOT OFFERABLE > they are gone from the offerable name list 2ms
 ✓ the retired names are RESOLVABLE but NOT OFFERABLE > STD_UCAL was NOT retired — only the three contributors were 0ms
 ✓ the STD_K name shape > standardConstantName(1) round-trips through the pattern 0ms
 ✓ the STD_K name shape > standardConstantName(2) round-trips through the pattern 0ms
 ✓ the STD_K name shape > standardConstantName(3) round-trips through the pattern 0ms
 ✓ the STD_K name shape > standardConstantName(7) round-trips through the pattern 0ms
 ✓ the STD_K name shape > standardConstantName(12) round-trips through the pattern 0ms
 ✓ the STD_K name shape > STD_K0 is not a constant name 0ms
 ✓ the STD_K name shape > STD_K is not a constant name 0ms
 ✓ the STD_K name shape > STD_KX is not a constant name 0ms
 ✓ the STD_K name shape > STD_K01 is not a constant name 0ms
 ✓ the STD_K name shape > STD_K1X is not a constant name 0ms
 ✓ the STD_K name shape > STD_KA1 is not a constant name 0ms

 Test Files  1 passed (1)
      Tests  50 passed (50)
```

### The "absent, not 0" case, called out

Three of those tests are the ones that matter, and they are the reason this
phase was run at Max effort. An equipment holding `k1`, `k2`, `k7`:

```
✓ STD_K3 is ABSENT — the key does not exist, and specifically is NOT 0
✓ the missing slot ERRORS in a real formula rather than computing with 0
✓ the STD_C* zero-fill exception does NOT extend here — both on one row
```

What each asserts, in order:

1. `Object.prototype.hasOwnProperty.call(vars, 'STD_K3')` is `false`; and
   explicitly `not.toBe(0)` **and** `not.toBeNull()`. Absent is a third state,
   distinct from both "zero" and "awaiting a value".
2. Evaluated for real through `evaluateMockup`, `STD_K3 + 1` produces an error
   and a null value — and specifically `not.toBe(1)`, which is what it would
   read if `STD_K3` had defaulted to 0.
3. On **one row**, `STD_C4 + 1` computes `1` (absent higher polynomial terms
   genuinely are zero — ADR-013 D4) while `STD_K3 + 1` errors. The zero-fill
   exception is confined to the coefficient loop and does not leak.

This is the defect the whole phase is shaped around: an absent uncertainty
component that silently read as zero would **understate the uncertainty on an
issued certificate**, with no crash and nothing to notice.

---

## 3. Test counts, before and after — verified by running

Totals:

| | Test files | Tests |
|---|---|---|
| Before (baseline) | 88 | 1819 |
| After | **91** | **1943** |
| Delta | +3 | +124 |

Per file, for every file whose count changed:

| File | Before | After | Why |
|---|---:|---:|---|
| `src/services/__tests__/equipmentConstantVariables.test.ts` | — | **50** | New. Task 1 gate. |
| `src/services/__tests__/equipmentConstantValidation.test.ts` | — | **60** | New. Tasks 2 and 3. |
| `src/services/__tests__/stdConstantMigration.test.ts` | — | **18** | New. Task 4 planner. |
| `src/services/__tests__/referenceStandardVariables.test.ts` | 40 | 39 | −3 from `it.each(STANDARD_VARIABLE_NAMES)` losing UA/UB/UC; +2 added alongside the amended assertion. |
| `src/modules/recorder/formula/__tests__/variableDocs.test.ts` | 42 | 38 | −4. Its bilingual cases are generated per doc entry; removing three `STD_DOCS` entries (one of which had an example note) removes four generated cases. **Not edited.** |
| `src/services/__tests__/formulaVariableList.test.ts` | 12 | 13 | +1 added alongside the amended assertion. |
| `src/services/__tests__/StandardColumnPanelVariableList.test.tsx` | 3 | 3 | One assertion amended; count unchanged. |
| `src/services/__tests__/standardNamespaceIsolation.test.ts` | 20 | 20 | **Passes unmodified**, as the prompt required. |
| `src/services/__tests__/standardVariablesAgreement.test.ts` | 1 | 1 | **Passes unmodified.** |

The 1819 → 1812 dip observed mid-phase (before any new file was added) is fully
accounted for by the two generated-case reductions above: 3 + 4 = 7.

---

## 4. `npx tsc --noEmit` and `npx vitest run` — both green

```
$ npx tsc --noEmit
(no output)
tsc exit=0
```

```
$ npx vitest run

 Test Files  91 passed (91)
      Tests  1943 passed (1943)
   Start at  17:38:45
   Duration  46.58s (transform 23.45s, collect 111.31s, tests 53.42s, environment 185.93s, prepare 66.62s)

vitest exit=0
```

Additionally, `npm run build` — not asked for, but it is the only check that
catches an import cycle, and this phase added a new edge
(`referenceStandardOptions` → `standardResolutionService`):

```
✓ built in 19.21s
```

No cycle, no resolution error. The chunk-size warning it prints is
pre-existing and unrelated.

---

## 5. The migration script's REPORT-ONLY output

### What could and could not be produced here

**The real UTM template's output is NOT in this document, and could not be.**
Producing it requires reading live Firestore, which needs a service-account key
via `GOOGLE_APPLICATION_CREDENTIALS`. This session had none, and the prompt is
explicit that the owner runs the script. Running it confirms exactly that:

```
$ npm run migrate:std-constants

> tsx scripts/migrateStandardUncertaintyToConstants.ts

Running in report-only mode (pass --apply to actually write).
Published template versions and calibration records are never touched.
(node:27068) MetadataLookupWarning: received unexpected error = All promises were rejected code = UNKNOWN
...google-auth-library...: NO_ADC_FOUND
```

The script enters report-only mode and stops at credential lookup, as it should.

To get the real thing:

```bash
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json npm run migrate:std-constants
```

### An executed run against a template shaped like UTM

This is a **real execution** of the same `planTemplateConstantMigration` and
`formatMigrationReport` the script calls, against a **synthetic** template
carrying all four expression sites. It is labelled synthetic because it is: the
values below are a fixture, not the laboratory's data.

```
Running in report-only mode (pass --apply to actually write).
Published template versions and calibration records are never touched.

Scanned 1 editable template(s) in recorderTemplates.

────────────────────────────────────────────────────────────────────────
TEMPLATE  UTM
  id      tpl_utm
  status  active
  renames 9

  Formula column CAL_UNC (Uncertainty)   [column-expression, 3 rename(s)]
    before: RSS(STD_UA, STD_UB, STD_UC)
    after:  RSS(STD_K1, STD_K2, STD_K3)

  Formula column CAL_EXP (Expanded)   [column-expression, 1 rename(s)]
    before: 2 * RSS(STD_UCAL, STD_UA)
    after:  2 * RSS(STD_UCAL, STD_K1)

  SUMMARY_MAXU (Max U)   [summary-expression, 1 rename(s)]
    before: col_max(CAL_UNC) + STD_UB * 0
    after:  col_max(CAL_UNC) + STD_K2 * 0

  Report block BUD, column VAL (Value)   [block-column-expression, 1 rename(s)]
    before: SUMMARY_MAXU * STD_UC
    after:  SUMMARY_MAXU * STD_K3

  Report block NOTE (Note) — default text placeholders   [block-text, 3 rename(s)]
    before: Combined uncertainty is {RSS( STD_UA ,STD_UB, STD_UC )} for this run.
    after:  Combined uncertainty is {RSS( STD_K1 ,STD_K2, STD_K3 )} for this run.

────────────────────────────────────────────────────────────────────────
1 template(s) would be rewritten, 9 rename(s) in total.
Published versions and calibration records are not touched by this script.
```

All four sites are covered. `STD_UCAL` survives untouched. The placeholder
keeps the author's spacing inside the braces (`{RSS( STD_K1 ,STD_K2, STD_K3 )}`)
and the prose either side is byte-identical, because only the source between
the braces reaches the lexer.

---

## 6. Every file touched, and why

### Source

| File | Why |
|---|---|
| `src/services/referenceStandardVariables.ts` | The `STD_*` source of truth. `STD_K{n}` pattern, `constantIndex`, `toConstantValues`, `EquipmentConstantValues`; `buildStandardVariables` emits `STD_K*`; retired names removed from `STANDARD_VARIABLE_NAMES` but still emitted; `RETIRED_STANDARD_VARIABLE_NAMES`; `collectConsumedConstantIndices` and `checkRequiredConstants`; `toStandardSnapshot` captures constants. |
| `src/services/referenceStandardOptions.ts` | `StandardOption` gains `constants`, read once per equipment in `loadStandardOptions`; `optionsToStandardsById` passes them through; `findMissingConstantErrors` composes the per-row existence check. |
| `src/modules/recorder/formula/validator.ts` | `STANDARD_VARIABLES` loses the three retired names; `STD_K{n}` accepted by shape; malformed `STD_K*` rejected with a numbering message; retired names rejected with a rename message; row-scope and block rules unchanged. |
| `src/modules/recorder/formula/variableDocs.ts` | `STD_UA/UB/UC` doc entries removed; `STD_CONSTANT_PATTERN_DOC` added (bilingual, with the absent-not-zero warning and the migrated `RSS` example). |
| `src/services/formulaVariableList.ts` | The Reference standard group gains the constants — real ones with their own description and unit when known, generic names with a note otherwise. |
| `src/types/index.ts` | `ReferenceStandardSnapshot.constants?` only. No other type changed. |
| `src/pages/RecordEntryPage.tsx` | Row-level error surface only: one memo calling `findMissingConstantErrors`, one red block rendering it beside the existing amber warnings. |

### Beyond the prompt's allowed list — both raised and approved before writing

| File | Why | Approval |
|---|---|---|
| `src/services/standardResolutionService.ts` | The **only** capture site for a committed record. `calibrationRecordService.commitRecord` is forbidden and gets its equipment from here, so without this the commit path freezes no constants and every record committed after this phase replays `STD_K*` as absent. Adds `loadEquipmentConstants` (the single reader, shared with the picker) and attaches the result to the resolved equipment. | Asked and approved. |
| `package.json` | One line: the `migrate:std-constants` npm script. Every sibling script in `scripts/` has one, and without it the script has no documented invocation. **This one was NOT separately approved** — flagged here for your review; revert the line if you would rather invoke it with `npx tsx` directly. |

### Tests

| File | Why |
|---|---|
| `src/services/__tests__/equipmentConstantVariables.test.ts` | New. Task 1 gate: resolution, gaps, legacy keys, both paths agreeing, old snapshots unchanged, the numeric-equality proof. |
| `src/services/__tests__/equipmentConstantValidation.test.ts` | New. Task 2 (shape at authoring, retirement message, scope rules, existence at entry) and Task 3 (variable list, docs). |
| `src/services/__tests__/stdConstantMigration.test.ts` | New. Task 4: all four sites, token-safety, refusal, idempotence, report format. |
| `src/services/__tests__/referenceStandardVariables.test.ts` | **Amended** — see §7. |
| `src/services/__tests__/formulaVariableList.test.ts` | **Amended** — see §7. |
| `src/pages/__tests__/StandardColumnPanelVariableList.test.tsx` | **Amended** — see §7. |

### Script and documents

| File | Why |
|---|---|
| `scripts/migrateStandardUncertaintyToConstants.ts` | Task 4. Report-only by default, `--apply` to write, modular `firebase-admin` API. |
| `docs/adr/ADR-021-equipment-constants-in-formulas.md` | Task 5. |
| `docs/PHASE_40_RESULT.md` | This file. |

### Deliberately NOT touched

`src/services/calibrationRecordService.ts`, `recorderTemplateService.ts`,
`firestore.rules`, `src/services/templateIdRename.ts` (reused, not edited),
`src/services/equipmentConstantService.ts`, `RecorderTemplateBuilderPage.tsx`,
`src/services/recordingGridDocument.ts`, `recorderTemplateVersions`,
`calibrationRecords`, and the `u_cal / A / B / C` fields on the equation form.

---

## 7. Three existing tests were amended — raised and approved first

Each asserted the **"offerable == resolvable"** equality that this phase
abolishes on purpose. None could pass while the phase does what it was asked to
do. All three were measured (not predicted) by running them, raised with the
exact failing assertions, and amended only after approval. Each was **narrowed,
not loosened** — every replacement still fails on an unintended change.

| File:line | Was | Now |
|---|---|---|
| `referenceStandardVariables.test.ts:238` | `Object.keys(vars)` **toEqual** `STANDARD_VARIABLE_NAMES` | toEqual the offerable names **plus exactly** the retired ones; two new tests assert the two lists are disjoint and that no `STD_K*` appears without constants |
| `formulaVariableList.test.ts:130` | group names **toEqual** `STANDARD_VARIABLE_NAMES` | the non-`STD_K` names toEqual that list exactly, **and** every `STD_K` name matches `/^STD_K[1-9]\d*$/`; a new test asserts the retired names are never offered |
| `StandardColumnPanelVariableList.test.tsx:54` | `STANDARD_VARIABLE_NAMES.length` **toBe(12)** | toBe(**9**), plus an explicit assertion that the three retired names are absent, with the reason for the shrink in a comment |

`standardNamespaceIsolation.test.ts` (20 tests) and
`standardVariablesAgreement.test.ts` (1 test) **pass unmodified**, as the prompt
required.

---

## 8. Which of the prompt's stated facts turned out to be wrong

Every file:line anchor in the prompt resolved correctly. Six statements did not.

1. **"`standardNamespaceIsolation.test.ts` exists to keep the two lists in
   step — read it before changing either."** It does not. That file guards the
   `STD_C*` zero-default from leaking into other empty semantics. The test that
   keeps `validator.STANDARD_VARIABLES` and
   `referenceStandardVariables.STANDARD_VARIABLE_NAMES` in step is
   **`src/services/__tests__/standardVariablesAgreement.test.ts`**, which the
   prompt never mentions. Both were kept passing unmodified regardless.

2. **"the validator keeps its own duplicate copy of the list" — implying two
   copies.** There are **three**. The third is a regex,
   `STD_VARIABLE_PATTERN` at `src/services/recordingGridDocument.ts:132`,
   which enumerates `C\d|TO_N|UCAL|UA|UB|UC|RESOLUTION` and does not match
   `STD_K*`. It is outside the allowed list and was left alone; ADR-021's
   Rejected alternatives records the assessment. Impact: it drives two
   **advisory-only** checks (the range check's force-column list, and the
   column-unit mismatch warning). After migration, a column consuming only the
   retired names drops out of both. Neither changes a computed number, and both
   concern force columns — so an uncertainty-only column being in that list was
   already a false positive, which the file's own comment at line 250
   effectively concedes.

3. **"Normalise legacy c/C keys through the existing `normalizeKey`."** Not
   possible: `normalizeKey` is module-private in
   `equipmentConstantService.ts:38` and that file is outside the allowed list.
   The rule is re-stated in `referenceStandardVariables.ts` instead — the same
   call Phase 39 made about `ID_PATTERN` at `templateIdRename.ts:636`, for the
   same reason.

4. **"Use `src/services/templateIdRename.ts`'s rewriter … do not write a second
   rewriter."** Its token-splice `renameIdentifiersInExpression` **is** used,
   exclusively, for every expression. But its `renameInBlockText` — the
   placeholder walker — is **private** and could not be reused, and
   `reportBlockText.extractPlaceholders` is unusable for a splice because it
   returns the expression **trimmed** and carries no offsets. The script
   therefore contains a hand-written scan over **prose** to locate `{...}`
   spans; every byte of formula text still goes through the one rewriter. No
   `String.replace` and no regex is applied to formula text anywhere in this
   phase.

5. **"new test files under `src/services/__tests__/` … npm test does not run
   tests outside it."** True, and sharper than stated:
   `vite.config.ts` sets `include: ['src/**/*.{test,spec}.{ts,tsx}']`, so
   **`scripts/__tests__/adminScriptImports.test.ts` never runs** — it is not in
   the 88-file baseline and is effectively dead in CI. The new script complies
   with its modular-`firebase-admin` convention anyway.

6. **The constraint list is not sufficient for Task 1 as written.** Task 1
   requires `ReferenceStandardSnapshot` to gain constants "at capture", but the
   only capture site reaches `toStandardSnapshot` through
   `standardResolutionService.ts`, which the list omits while forbidding
   `calibrationRecordService.ts`. Raised and approved before writing. See §6.

Also worth noting, though not a wrong fact: the prompt's third stop-condition
(an extra Firestore read per equipment "on a path that runs per row") **did not
trigger**. Both reads sit on paths that run once — a record load and a commit —
beside a per-equipment equations read that was already there.

---

## 9. What a reader should NOT conclude from this evidence

- **Not that the numbers on any real certificate were checked.** No live data
  was read at any point. The digit-for-digit equality proved by test is that
  `RSS(STD_K1, STD_K2, STD_K3)` computes what `RSS(STD_UA, STD_UB, STD_UC)`
  computed **given the same three numbers**. Whether a given equipment's
  `k1`/`k2`/`k3` actually hold what its equation's `uA`/`uB`/`uC` held is
  **data, and was not verified for a single equipment.** That is the owner's
  stated decision (2026-09-10), taken on trust. If it is false for even one
  device, that device's certificates change value silently after migration.
  **Check it per equipment before running `--apply`.**

- **Not that the UTM template migrates cleanly.** §5's output is a synthetic
  fixture. The real report has not been produced by anyone yet.

- **Not that anything was migrated.** The script has never been run against
  Firestore. Nothing in the database changed.

- **Not that the app was exercised.** No browser verification was done: the
  changed surfaces need a logged-in session with real equipment and a draft
  record. The "Done when" items 2, 3 and 4 are proved by test, not on screen —
  they are yours to confirm.

- **Not that Task 3 lists real constants in the running builder today.**
  `buildRowFormulaVariables` now accepts them and is tested both ways, but its
  only caller is `RecorderTemplateBuilderPage.tsx`, outside the allowed list, so
  nothing passes them yet. The generic branch is what renders — which is also
  the prompt's own prescribed behaviour, since a recorder template is bound to
  an equipment TYPE and never determines one equipment. Wiring the real
  constants is a one-line change in that page **if** you ever want a template
  pinned to a single device.

- **Not that `recordingGridDocument.ts:132` is fine as it is.** It is stale, by
  a deliberate decision recorded in ADR-021, not by oversight. It warrants its
  own look.

- **Not that a template with `STD_UA` still publishes.** It will not:
  publishing runs `verifyTemplate` (`recorderTemplateService.ts:391`), which
  now rejects the retired names. Migrate first, then publish. This is intended
  — publishing is the end of editing — but it will be the first thing you hit.

- **Not that "91 files / 1943 tests green" means the feature works end to end.**
  It means every path that has a test has one that passes. The commit-time
  capture in `standardResolutionService.ts`, and both Firestore reads, are
  covered only by their callers' types — there is no test that exercises a real
  Firestore round trip, because nothing in this repository has one.
