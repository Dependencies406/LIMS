# Phase 62 — Record-page warnings from summary fields: RESULT

Date: 2026-10-24 · Branch `feature/trace-ui` · last commit `b0a48b8` · nothing committed, pushed or deployed.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree only — `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- `git status`: the 61A/61B changes only (15 modified files, 12 untracked docs/tests), as the prompt expected.
- node processes: the dev server is `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (PID 19232, parent `npm run dev` PID 13096). The other node processes are the PDF MCP server
  (`@modelcontextprotocol/server-pdf`). Nothing runs from LIMS-New-Backup.
- All edits went to `C:\Users\seela\Desktop\LIMS-New`, the directory the dev server serves.

## 2. Task 1 — Gate

1. Tests before: `npx vitest run --testTimeout=30000` → **236 files / 4057 tests, all pass**.
   `npm test` (default 5 s) → also **236 / 4057, all pass** this time (no timeouts).
2. `npx tsc --noEmit` → exit 0, no output.
3. Anchors — every one found where the prompt says, file sizes identical:
   - `types/index.ts` (71,659 B) `SummaryField` :956-964.
   - `recorderTemplateMockup.ts` (27,439 B) `MockupResult` :97-115 (`texts?` :107-114); `evaluateMockup` :329-338;
     text-block loop :585-599; return :601-606.
   - `reportBlockText.ts` `extractPlaceholders` :65, `interpolateBlockText` :95-120.
   - `textFunctions.ts` `TEXT_PLACEHOLDER_NAMES` :55.
   - `recordRecalculation.ts` (4,215 B) interface :20-27, call :77, return :91.
   - `useLiveRecalculation.ts` (14,319 B) interface :90-111, state :218-220, `recalc` :233-260, return :279-286.
   - `DirectionPanel.tsx` (23,364 B) `isReadOnly` :81, hook :164-178, effect :184-187, `label` :272, amber block :482-493.
   - `RecordEntryPage.tsx` (84,035 B) hook :423-434, amber block :1462-1473 (inside `{!hasDirections && (` from :1356).
   - `RecorderTemplateBuilderPage.tsx` (183,910 B) `updateSummaryField` :1256-1260, card :2225-2298, Formula :2266-2297.
   - `recorderTemplateValidation.ts` (32,238 B) summary loop :593-598, text placeholders :675-691, import :44.
   - `templateIdRename.ts` (28,663 B) `ReferenceSite` :256-262, `renameInBlockText` :306, summary loop :462-474,
     block text :496-501.
4. Commit path, every use of `evaluation`:
   - :535 `const evaluation = evaluateMockup(…)`; :550 `evaluation.rows.entries()`; :564 `evaluation.summary`;
     :585 `frozenReportText(evaluation.texts)`.
   - :920 `const evaluation: Pick<MockupResult, 'rows' | 'summary' | 'texts'> = …`; :922 `evaluateMockup(…)`;
     :935 `evaluation.rows`; :949 `evaluation.summary`; :980 `frozenReportText(evaluation.texts)`.
   - None spreads or stores the whole object → a new `warnings` key is never persisted. Gate passed.
   - The record page reads its template from the pinned template VERSION (`getVersion(...).snapshot`, :270/:308),
     not from the record, so the warning's source text lives in the template version only.
5. `git grep -n "summaryFields" -- src scripts` (tests excluded): no place rebuilds a SummaryField key by key.
   Every write is a whole-array copy or a `{ ...field, … }` spread — builder `updateSummaryField`,
   `recorderTemplateService` create/update (whole array, then `stripUndefinedDeep`, so `warning: undefined`
   is removed before Firestore), `scripts/importRecorderTemplate.ts:172` (whole array),
   `scripts/migrateStandardUncertaintyToConstants.ts:246` (`{ ...field, expression }`),
   `templateIdRename.ts` (`{ ...next, … }`). Gate passed.
6. Whole-result comparisons in existing tests: only
   `phase49gSummaryInRowFormulas.test.ts:556` (`JSON.stringify(evaluateMockup(...))` vs the pre-49G copy) —
   its templates have no warning, so the key is absent and it stays byte-identical. No test compares a whole
   `recalculateRecord` or `useLiveRecalculation` result (the only `Object.keys(result.current)` is
   `useToast.test.tsx`, unrelated). Gate passed.

## 3. What was built

- **Type**: `SummaryField.warning?: string` with the Phase 62 comment.
- **Evaluation** (`evaluateMockup`): after the text blocks, for each field with a non-blank warning whose
  summary result has no error and value `=== 1`, `warnings[id] = interpolateBlockText(warning, …)` evaluated
  exactly as a text block but with `textPlaceholder: {}`. `warnings` is spread in only when at least one field
  has a warning (`{}` when none is showing). `recalculateRecord` passes it through only when present.
- **Hook**: `summaryWarnings: string[]` (state, initial `[]`), the filled texts in template summary-field order,
  set in `recalc` next to `setSummary`.
- **Screens**: one amber box `data-testid="summary-warnings"` after the standard-warnings box —
  DirectionPanel: `<span className="font-semibold">{label}:</span> {text}` per line; RecordEntryPage
  (no directions): text only. Shown drafting and read-only alike.
- **Builder**: "Warning on record page (shown when this field = 1)" input under each summary field's Formula,
  font-mono, the prompt's placeholder, disabled when read-only, `{ warning: undefined }` when cleared.
  No variable disclosure, no suggest popup.
- **Verify**: `verifySummaryWarnings` after the summary loop — number-type rule, each placeholder validated as a
  text-block placeholder (`blockColumns: []`), `{}` refused, DIR_NAME/DIR_UNIT/UUC_UNIT/REMARK (whole word)
  refused with the prompt's message. Messages prefixed `SUMMARY_<id> warning, placeholder {…}: `.
- **Rename**: `'summary-warning'` site; a non-blank warning is rewritten with `renameInBlockText`, listed as
  `SUMMARY_<id> (<label>) — warning`.

## 4. Statements in the prompt found wrong (or incomplete)

1. **DirectionPanel is shared with Test Data.** Task 3 puts the box in `DirectionPanel`, "shown whether or not
   `isReadOnly`", but `TestDataRecordPreview` (the Builder's Test Data tab) renders the same `DirectionPanel`
   for each ticked direction. Done literally, Test Data would show the warnings — which the Constraints forbid
   ("do NOT add warnings to TestDataRecordPreview"). Resolution, using only the named files:
   `DirectionPanel` got an opt-in prop `showSummaryWarnings?: boolean` (default `false`) and only
   `RecordEntryPage` passes it. `TestDataRecordPreview` is untouched and shows no box (a test proves this, and
   proves the test fails when the box leaks in). **Owner ruling 2026-10-24: keep as built** — warnings on the
   record page only, never in Test Data.
2. **Verify on a template without directions gives two issues for `{DIR_NAME}` / `{REMARK}`.** The existing
   text-placeholder check already refuses those two there ("'DIR_NAME' is only available in a template with
   directions."), and the new warning check adds its own message. Both are kept, as the prompt specifies
   ("each placeholder validated as the text-block loop does" plus the new issue). Not a defect; noted so the
   double message is not a surprise.
3. Minor: the prompt calls the page hook (:423-434) the "no-direction template" hook; it is called for every
   template — it is only its BOX (inside `!hasDirections`) that is no-direction only. No effect on the work.

No other statement was found wrong: anchors, the commit path, the guard tests and the
"`textPlaceholder: {}` makes the four names markers" design all checked out (DIR_NAME and REMARK throw
"not available", DIR_UNIT/UUC_UNIT throw awaiting-input — all four become `[unresolved: …]`).

## 5. Tests

| Run | Files | Tests | Result |
|---|---|---|---|
| Before, `npx vitest run --testTimeout=30000` | 236 | 4057 | all pass |
| Before, `npm test` (5 s) | 236 | 4057 | all pass |
| After, `npm test` (5 s) | 238 | 4083 | 10 fail in 9 files — **every one "Test timed out in 5000ms"** (FormulaHelpModal, PdfTemplateBuilderModal.phase48d, phase50g2CertificateLayoutScreens, phase54bDataRecordScreens, phase49g2RecordDirectionInputs, phase50d2CertificateTextScreens, phase50fVoidedNoPrintButton, phase49hEquipmentTraceability, pdfTemplateRenderer) |
| After, `npx vitest run --testTimeout=30000` | **238** | **4083** | **all pass** |

4083 = 4057 old (unedited, all pass) + 26 new. No existing test was edited. The guards named in the prompt
(phase49g byte-identical, recordRecalculation, phase49f2HookDirection, templateIdRename,
recorderTemplateValidation) all pass unedited.

New tests:
- `src/services/__tests__/phase62SummaryWarnings.test.ts` (18): the LL example ("2, 3 mm are below the Lower
  Limit 4 mm"); all A ≥ 4 → `warnings` is `{}`; blank row skipped; the Phase 63 ternary route (C = 1 → "2, 3",
  C = 2 → "2, 3, 5"); value 2, text "1", errored and failed-column fields → no entry; the four caller names →
  markers even when the caller supplies them; blank warning → no key; no-warning template has keys
  `blocks/rows/summary` only and equals the warned result minus `warnings`; FORCE_TEMPLATE and
  FORCE_REV3_TEMPLATE → no key; recalculateRecord likewise; Verify (valid, unknown name, `{}`, the four
  names, whole-word only, text type); rename of column A and of summary LL, with the 'summary-warning' change.
- `src/modules/recorder/components/__tests__/phase62WarningDisplay.test.tsx` (8): DirectionPanel drafting
  ("Ascending: 2, 3 mm …", amber classes) and read-only; no box when nothing is below; no box without
  `showSummaryWarnings` (Test Data's way); Force template → no box; the record page: draft shows it, commit
  succeeds, the stored record has no warning text and no `warning*` key anywhere, the committed record shows
  it; no-direction record page shows the text alone; Test Data shows no box (checked to FAIL when the box is
  allowed through, then reverted).

`npx tsc --noEmit` after: exit 0, no output. `npm run build`: ✓ built in 30.18 s (only the usual
chunk-size warning).

## 6. Files changed (Phase 62 lines only; 61A/61B changes in the same files left as they were)

| File | Why |
|---|---|
| `src/types/index.ts` | `SummaryField.warning?` with its comment |
| `src/services/recorderTemplateMockup.ts` | `MockupResult.warnings?`; fill after the text blocks; header note |
| `src/services/recordRecalculation.ts` | `warnings?` on the result, passed through only when present |
| `src/modules/recorder/hooks/useLiveRecalculation.ts` | `summaryWarnings: string[]` state, set in `recalc` |
| `src/modules/recorder/components/DirectionPanel.tsx` | amber box with the label in front; opt-in `showSummaryWarnings` prop (§4.1) |
| `src/pages/RecordEntryPage.tsx` | no-direction amber box; passes `showSummaryWarnings` to each DirectionPanel |
| `src/pages/RecorderTemplateBuilderPage.tsx` | the Warning input under each summary field's Formula |
| `src/services/recorderTemplateValidation.ts` | `verifySummaryWarnings`; imports `TEXT_PLACEHOLDER_NAMES` |
| `src/services/templateIdRename.ts` | `'summary-warning'` site; warning rewritten like block text |
| `src/services/__tests__/phase62SummaryWarnings.test.ts` | new |
| `src/modules/recorder/components/__tests__/phase62WarningDisplay.test.tsx` | new |
| `docs/PHASE_62_RESULT.md` | this report |

Not touched: anything under `src/modules/recorder/formula/`, `TestDataRecordPreview.tsx`, PDF renderers,
scripts, fixtures, `FORMULA_REFERENCE.md`, Firestore data. Line endings kept (CRLF files still all-CRLF,
LF files still all-LF). docs/ root holds only CROSSHEAD_E2309_SPEC.md, FORMULA_REFERENCE.md,
PHASE_61_STATUS.md and this phase's two files, so nothing needed moving to docs/completed/.

Not verified in the browser: the app needs the owner's sign-in. §7 is the owner's check.

## 7. How to check by eye (dev server, signed in)

1. Recorder Template Builder → any template → Summary fields: each field has a new box
   "Warning on record page (shown when this field = 1)". **Do not save a Force template with text in it.**
2. A Force record (draft and committed) looks exactly as before — no new yellow box.
3. Optional, on a throw-away template only (not a Force one): add a number column A, a formula column
   LOW `1 if M_A < 4 else 0`, summaries LL `4` and LLW `col_max(M_LOW)` with warning
   `{POINTS_WHERE(M_A, M_LOW)} mm are below the Lower Limit {NUMTEXT(SUMMARY_LL)} mm`; Verify is clean;
   on a record with A = 2, 3, 5, 10 the amber line reads "2, 3 mm are below the Lower Limit 4 mm"
   (with directions: "Ascending: 2, 3 mm …"). The Builder's Test Data tab shows no such line (item 4.1).
