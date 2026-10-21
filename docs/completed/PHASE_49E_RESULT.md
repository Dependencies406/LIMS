# Phase 49E — Result: built, all tests pass

**Date:** 2026-10-09 · **Branch:** `feature/trace-ui` · **HEAD:** 53d04b2 · Nothing committed or deployed.

All five tasks are built. The full suite passes and tsc reports 0 errors. One existing test that
is not about RH asserted the old commit message. The owner ruled on it during the session: **update
the assertion**. Every changed existing assertion is listed below with before and after.

---

## Pre-work output

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| `git merge-base --is-ancestor 53d04b2 HEAD` | exit 0 (passes) |
| `docs/completed/PHASE_49D_RESULT.md` | present |
| `git branch` | `* feature/trace-ui` (also: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status --short` line count | 112 before (126 after; see "Files changed") |
| node.exe processes | The dev server **is running from this folder**: `npm run dev` (PID 31304) → `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 28024, port 5173). The rest are the PDF MCP server (`@modelcontextprotocol/server-pdf --stdio`). |

## Baselines

| | Before | After |
|---|---|---|
| `npm test` (vitest run) | 141 files / 2628 tests, all passing | 143 files / **2675 tests, 0 failing** |
| `npx tsc --noEmit` errors | 0 | **0** |

The counts reconcile: 2628 + 40 (`phase49eEnvironmentRounds.test.ts`) + 8 (`phase49eEnvironmentBlock.test.tsx`) − 1 = 2675.
The −1 is a **generated** test. `variableDocs.test.ts:65` runs one `it` per `ENV_PATTERN_DOCS` entry
(`… .summary has non-empty en and th`). Removing the `ENV_RH_R{n}` entry removes its case.

Vite serves the edited modules with HTTP 200 (`RecordEntryPage.tsx`, `RecorderTemplateBuilderPage.tsx`,
`EnvironmentBlock.tsx`, `recordEnvironment.ts`, `calibrationRecordService.ts`). The app redirects to
`/login`, so the on-screen checks below need the owner's sign-in.

---

## Files changed (file:line, one-line reason)

| File:line | Reason |
|---|---|
| `src/types/index.ts:1033` | `EnvironmentRoundSetting { label?; requiredWhen? }` |
| `src/types/index.ts:1094` | `RecorderTemplate.environmentRounds?` (absent ≡ `[]`) |
| `src/types/index.ts:1139` | `RoundEnvironment.relativeHumidity` is now optional; saved data still loads |
| `src/types/index.ts:1198` | `CalibrationRecord.environment` comment: required rounds, not `roundCount` |
| `src/services/recorderTemplateService.ts:127` | `documentToTemplate`: normalised to `[]` on read |
| `src/services/recorderTemplateService.ts:197` | `templateToDocument`: written, and so frozen into the publish snapshot |
| `src/services/recorderTemplateService.ts:370` | `updateTemplate` (the builder's Save) copies it |
| `src/services/recorderTemplateValidation.ts:144, :155-169` | Verify: each `requiredWhen` id of rounds 1..roundCount must be a checkbox record input |
| `src/services/recordEnvironment.ts:16-110` | drafts are temperature only; a round is entered when its temperature parses; `requiredRoundIndexes`, `environmentRoundName`, `isEnvironmentComplete(environment, requiredRounds)`, `keepRequiredRounds` |
| `src/services/recordEnvironment.ts:148` | the env map no longer emits `ENV_RH_*` |
| `src/modules/recorder/formula/validator.ts:89-90, :358-371` | `ENV_PATTERN` is TEMP only; `ENV_RH_R{n}` gets the "no longer available" message |
| `src/modules/recorder/formula/variableDocs.ts:14, :258-280` | `ENV_RH_R{n}` doc entry removed; comments updated |
| `src/components/FormulaHelpModal.tsx:153-154` | help text: temperature only (en + th) |
| `src/pages/RecorderTemplateBuilderPage.tsx:2739` | preview inputs: `ENV_TEMP_R{n}` only |
| `docs/FORMULA_REFERENCE.md:68-74` | temperature only, `ENV_RH_` not available (en + th) |
| `docs/adr/ADR-006-rounds-and-environment.md:3` | the dated amendment line |
| `docs/adr/ADR-009-environment-references.md:3` | the dated amendment line |
| `src/services/calibrationRecordService.ts:45, :808-827` | commit gate: one issue per required round with no temperature, one per saved round that is not required |
| `src/modules/recorder/components/EnvironmentBlock.tsx` (whole) | %RH row gone; label header with grey `R{n}`; `requiredRounds` / `roundSettings` props; a round that is not required is grey, disabled, `–`, never emitted; status counts required rounds |
| `src/pages/RecordEntryPage.tsx:31` | imports |
| `src/pages/RecordEntryPage.tsx:280-294` | on load, a draft drops any saved round that is not required (see "Choices" 1) |
| `src/pages/RecordEntryPage.tsx:364-372` | `requiredRoundsKey` string ('1,2') and the memoised `requiredRounds` |
| `src/pages/RecordEntryPage.tsx:632-660` | `handleEnvironmentChange` moved up; `handleRecordInputChange` drops rounds that stop being required, through it, and saves them in the same `updateDraftRecord` call as the ticks |
| `src/pages/RecordEntryPage.tsx:719` | `environmentReady` uses the required rounds |
| `src/pages/RecordEntryPage.tsx:758` | Restore backup keeps only required rounds |
| `src/pages/RecordEntryPage.tsx:959-963` | EnvironmentBlock gets `key`, `requiredRounds`, `roundSettings` |
| `src/pages/RecorderTemplateBuilderPage.tsx:62, :94, :627` | `EditableTemplate` includes `environmentRounds`; normalised to `[]` on load |
| `src/pages/RecorderTemplateBuilderPage.tsx:2310-2398` | Settings tab: the "Environment rounds" table (Round n, Label, Needed only when ticked) |
| `src/services/__tests__/phase49eEnvironmentRounds.test.ts` (new) | 40 tests: converters, Verify, helpers, ENV_RH_ message, env map, commit gate, old snapshot |
| `src/modules/recorder/components/__tests__/phase49eEnvironmentBlock.test.tsx` (new) | 8 tests: no %RH, labels and R{n}, disabled and not emitted, status line, read-only |
| Changed existing tests (9 files) | see the next section |
| `docs/PHASE_49E_RESULT.md` (new) | this report |

`formulaVariableList.ts` was **not** changed. It expands `ENV_PATTERN_DOCS`, so it lists
`ENV_TEMP_R{n}` only now without an edit.

Not touched: `firestore.rules`, `RecordingGrid.tsx`, `JobModal.tsx`, `recordRecalculation.ts`,
`useLiveRecalculation.ts`, the PDF module, any dependency, the dev server, Firestore.

### Guards that still hold
- **Freeze class:** no `useEffect` writes state from derived values. `requiredRounds` is memoised on a
  string, so its identity changes only when a tick changes the list. Dropping rounds happens inside the
  checkbox handler (an event), and on load inside `loadRecord` (a one-shot, the same shape as the
  existing row trim).
- **One rule:** `requiredRoundIndexes` is the only place the rule lives. The screen, the Commit button
  and `commitRecord` all call it. `environmentRoundName` is the only round-name helper.

## Changed existing assertions (before → after)

| File:line | Before | After |
|---|---|---|
| `recordEnvironment.test.ts:12-13` | drafts `{ …, temperatureC: '', relativeHumidity: '' }` / `'21.5', '45'` | `{ roundIndex: 1, temperatureC: '' }` / `{ roundIndex: 2, temperatureC: '21.5' }` |
| `recordEnvironment.test.ts:23` | input draft had `relativeHumidity: ''` | input has no RH (the draft type no longer has it); still expects `[]` |
| `recordEnvironment.test.ts:27-31` | `{ temperatureC: '20', relativeHumidity: '' }` → `[]` | `{ temperatureC: '20' }` → `[{ roundIndex: 1, temperatureC: 20 }]` (temperature alone counts) |
| `recordEnvironment.test.ts:34-35` | `'20.5','48'` → `{ 20.5, relativeHumidity: 48 }` | `'20.5'` → `{ roundIndex: 1, temperatureC: 20.5 }` |
| `recordEnvironment.test.ts:39-40` | `'0','0'` → `{ 0, relativeHumidity: 0 }` | `'0'` → `{ roundIndex: 1, temperatureC: 0 }` |
| `recordEnvironment.test.ts:44` | input `{ 'abc', relativeHumidity: '48' }` | input `{ 'abc' }`; still expects `[]` |
| `recordEnvironment.test.ts:50-56` | three drafts and two results with RH | the same without RH |
| `recordEnvironment.test.ts:61-62` | `' 20 ', ' 48 '` → `{ 20, relativeHumidity: 48 }` | `' 20 '` → `{ roundIndex: 1, temperatureC: 20 }` |
| `recordEnvironment.test.ts:68, :76, :80` | `isEnvironmentComplete(env, 2)` / `(env, 2)` / `([], 0)` | `(env, [1, 2])` / `(env, [1, 2])` / `([], [])` (new signature) |
| `recordEnvironment.test.ts:85, :90-92` | title "… ENV_TEMP_R{n} / ENV_RH_R{n} keys"; map had `ENV_RH_R1: 48, ENV_RH_R2: 50` | title "… ENV_TEMP_R{n} keys (Phase 49E: a saved RH is ignored, no ENV_RH_*)"; no `ENV_RH_*` keys |
| `validator.test.ts:165` | `'ENV_TEMP_R1 + ENV_RH_R3'` is valid | `'ENV_TEMP_R1 + ENV_TEMP_R3'` is valid |
| `validator.test.ts:176` | "… Use ENV_TEMP_R{n} or ENV_RH_R{n}." | "… Use ENV_TEMP_R{n}." |
| `blockContextIsolation.test.ts:211` | `'ENV_TEMP_R1 + ENV_RH_R2'` ok in block | `'ENV_TEMP_R1 + ENV_TEMP_R2'` ok in block |
| `formulaVariableList.test.ts:112, :118` | title "… ENV_TEMP_R{n} / ENV_RH_R{n} …"; six names | title "… ENV_TEMP_R{n} … (Phase 49E: no ENV_RH_R{n})"; `ENV_TEMP_R1..R3` |
| `formulaVariableList.test.ts:193` | `arrayContaining(['ENV_TEMP_R1', 'ENV_RH_R1'])` | `arrayContaining(['ENV_TEMP_R1'])` |
| `variableDocs.test.ts:129-130, :133-135` | comment `/^ENV_(TEMP\|RH)_R…/`; "documents exactly TEMP and RH" → `['ENV_RH_R{n}', 'ENV_TEMP_R{n}']` | comment `/^ENV_(TEMP)_R…/`; "documents exactly TEMP (Phase 49E: …)" → `['ENV_TEMP_R{n}']` |
| `phase49bRecordUucVariables.test.ts:250` | map includes `ENV_RH_R1: 50` | the same map without `ENV_RH_R1` |
| `FormulaHelpModal.test.tsx:88` | `getByText('ENV_RH_R{n}')` is truthy | `queryByText('ENV_RH_R{n}')` is null |
| `EnvironmentBlock.test.tsx:15, :65` | 3 rows | 2 rows (no %RH row) |
| `EnvironmentBlock.test.tsx:26` | `rows[2]` header is `'%RH'` | `rows[2]` is undefined |
| `EnvironmentBlock.test.tsx:37` | onChange `{ 2, 25.5, relativeHumidity: 48 }` | onChange `{ roundIndex: 2, temperatureC: 25.5 }` (RH never written) |
| `EnvironmentBlock.test.tsx:45-47` | typing in "Round 1 relative humidity" emits RH 55 | that input does not exist; onChange not called |
| `EnvironmentBlock.test.tsx:53` | 6 inputs (3 × temp + RH) | 3 inputs |
| `EnvironmentBlock.test.tsx:69` | 20 inputs (10 × 2) | 10 inputs |
| **`calibrationRecordService.test.ts:498`** (owner ruling) | issue includes `'Environment data has 0 round'` | issue includes `"Environment: 'Round 1' has no temperature."` |

Every row except the last is about RH or the old `isEnvironmentComplete(environment, roundCount)`
signature. Test titles that named RH were updated with their assertions. Input literals that carried a
draft `relativeHumidity` were also changed, because the draft type no longer has that field and tsc
would reject it. Literals of saved `RoundEnvironment` data with RH were left as they are, since it is
still optional there. No other existing test was edited.

## Choices the owner should know about

1. **"Reopen the record and try again" now does something.** As designed, nothing ever removed a
   saved round that is not required, so reopening would not have fixed it. Two things now prevent that
   state. (a) Unticking saves the ticks and the trimmed environment in **one** `updateDraftRecord`
   call, so they cannot be split. (b) Opening a draft drops any such round and saves once. This is the
   same one-shot shape as the existing trailing-row trim, not an effect.
2. **Restore backup** keeps only the rounds that are required now.
3. **Placement of the builder table.** "Round count" sits inside the 3-column settings grid, as in 49D.
   "Environment rounds" is its own card **directly below that settings card**, above Record inputs.
4. **A stale "needed only when ticked" id** (the input was deleted, renamed or made a text field) is
   shown as a red ticked box in its round. That way it can be unticked. Without it, Verify would report
   an id with no box to clear.
5. **The Commit button and the server check one thing differently.** The button checks that every
   required round is present. The server also refuses a saved round that is not required. The screen
   never emits one, so they agree in practice. If one gets through, Commit shows the server's message.
6. **Old records keep their RH.** A saved round that has `relativeHumidity` still loads and commits.
   RH is ignored: it is not in the env map and not shown. If the technician retypes that temperature,
   the round is rewritten without RH.

## Things in the prompt that proved wrong

1. **An existing non-RH assertion conflicts with Task 3.** `calibrationRecordService.test.ts:498`
   asserted `'Environment data has 0 round'`, the message Task 3 replaces. I confirmed it by running
   the test, which failed. **Owner ruling (in session): update the assertion.** It now expects
   `"Environment: 'Round 1' has no temperature."`.
2. **The design's "Reopen the record and try again" had no mechanism behind it** (see Choices 1).
3. **"Directly under Round count"** cannot be done literally, because Round count is a cell in a grid
   (see Choices 3).
4. **`handleEnvironmentChange` was declared after the page's early returns** (`RecordEntryPage.tsx:695`
   before), below `handleRecordInputChange`, which now needs it. It was moved up unchanged.
5. **`evaluator.ts:50` still mentions `ENV_RH_R1` in a comment.** `evaluator.ts` is not on this phase's
   touch list, so I left it. It is a comment only. The evaluator resolves any `ENV_` name from the map,
   and the map no longer has RH.
6. A note on test design: a row formula that reads a missing required round **also** reports its own
   issue ("'ENV_TEMP_R3' is not a known environment value"). That is existing behaviour. The new tests
   check the gate's lines on their own.

Out of scope, flagged only: EnvironmentBlock seeds its inputs once, so **Restore backup** has never
refreshed the visible temperatures. That predates 49E.

## Owner checks (unchanged from the prompt)

1. **Template builder → template "test" → Settings:** set Round count to 4. Labels: "Run 1
   start", "Run 1 end", "3′ start", "3′ end". For rounds 3 and 4, tick REV under "Needed only
   when ticked". Press **Verify**: no issues. Publish.
2. Open a **new** record for a Compression Testing Machine item (the old draft keeps the old
   template version). Environment shows only a Temperature row with the 4 labels. Rounds 3
   and 4 are grey. Commit stays disabled until rounds 1 and 2 have temperatures.
3. Tick REV: rounds 3 and 4 open and Commit is disabled again until they are filled. Type
   values, then untick REV: the two values clear and the rounds turn grey. **Do not commit.**
4. Open each other recorder template and press **Verify**. A template that used ENV_RH_
   now shows the "no longer available" message; remove that reference there.

> Note for check 1: the "Environment rounds" table is the card directly below the settings card,
> above "Record inputs". REV must already exist as a **checkbox** record input (from the 49D checks).
> Note for check 2: with no labels, a round reads "Round n". Every round shows "R1"…"R4" in grey under
> its name.
