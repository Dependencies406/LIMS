# Phase 62 — Record-page warnings from summary fields

## Model and effort
**Claude Opus 5.5 · Effort: High**
Targeted edits to files with many callers and tests: the shared evaluator (`evaluateMockup`) runs for
every live record, every commit and every Force certificate. The hard part is that a template WITHOUT
a warning must give byte-identical results everywhere. STOP rather than work around it if: any EXISTING
test fails or would need editing; `npx tsc --noEmit` reports an error in a file not named below; the
commit path stores the whole evaluation result (Task 1.4); or the 49G byte-identical guard goes red.

## Context for a fresh session
Governing documents: `docs/CROSSHEAD_E2309_SPEC.md` §6 (updated 2026-10-24 for this phase);
`docs/completed/PHASE_60_RESULT.md` item E and §3 (row 62); `docs/completed/PHASE_61B_RESULT.md`.
Baseline after 61B: **236 test files, 4057 tests, all pass with `--testTimeout=30000`** (default 5 s
gives random load timeouts; each such file passes alone). Branch `feature/trace-ui`, last commit
`b0a48b8`; 61A and 61B changes are UNCOMMITTED in the working tree — expected, leave them alone.

**Problem.** ASTM E2309 5.1 (standard's U > ⅓ of the allowed error) and 8.2 (point below the Lower
Limit) must warn the technician on the record page, naming the points, without blocking commit and
without printing. Templates cannot raise a warning today: record-page warnings are code-defined only
(Phase 60 item E). The Lower-Limit check cannot be a row formula, because LL depends on the direction
class, a `col_max` over a formula column, and a column formula may not read such a summary
(`validator.ts` ~:647-664). So the check must live in a summary field.

**Owner decisions (2026-10-24).**
- One amber line per direction for each warning, naming the points, e.g.
  "Ascending: 2, 3 mm are below the Lower Limit 4 mm". "2, 3 mm" (POINTS_WHERE's ", " join) is accepted.
- Shown on the record page while drafting AND on the committed (read-only) record, so the reviewer and
  approver see it. Never printed on a certificate or data record. Never blocks commit or approval.
- No acknowledgement, no reason box.

**Planner's design (deviates from Phase 60 §3 row 62, which also had a per-row column warning).**
One mechanism only: an optional `warning?: string` on a SUMMARY field. When the field's computed value
is exactly the number 1 (no error), its warning text is filled like a report text block (`{…}`
placeholders: FIXED, NUMTEXT, DECIMALS, POINTS_WHERE, CROSSOVER_POINT, SUMMARY_*, col_*, custom
functions) and shown amber. In a direction panel the line is prefixed with the direction label
("Ascending: …"); without directions, no prefix. DIR_NAME, DIR_UNIT, UUC_UNIT and REMARK are NOT
available in a warning (Verify refuses them; the label is prefixed automatically). The Crosshead
template (Phase 63) will use 0/1 flag columns + POINTS_WHERE, choosing between per-class flag columns
with `… if SUMMARY_X == 1 else …` — Task 5 proves that route works.

**Verified anchors (read by planner 2026-10-24 from C:\Users\seela\Desktop\LIMS-New). Locate each by
CONTENT and report the lines you find.**
- `src/types/index.ts` (71,659 B): `SummaryField` :956-964.
- `src/services/recorderTemplateMockup.ts` (27,439 B): `MockupResult` :97-115 (`texts?` added only
  when a text block exists, :107-114 — copy that pattern); `evaluateMockup` :329-338; text-block loop
  :585-599 (block context with `rows: filledRowData`, `summary: summaryValues`, `customFunctions`,
  `textPlaceholder`); return :601-606.
- `src/services/reportBlockText.ts`: `interpolateBlockText` :95-120; `extractPlaceholders` :65.
- `src/modules/recorder/formula/textFunctions.ts`: `TEXT_PLACEHOLDER_NAMES` :55.
- `src/services/recordRecalculation.ts` (4,215 B): `RecordRecalculationResult` :20-27; evaluateMockup
  call :77; return :91.
- `src/modules/recorder/hooks/useLiveRecalculation.ts` (14,319 B): `UseLiveRecalculationResult`
  :90-111; state :218-220; `recalc` :234-260; return :279-286.
- `src/modules/recorder/components/DirectionPanel.tsx` (23,364 B): `isReadOnly` prop :81; hook call
  :164-178; mount/inputs effect :184-187 (recalc also runs on a committed record); `label` :272;
  standard-warnings amber block :482-493.
- `src/pages/RecordEntryPage.tsx` (84,035 B): page hook :423-434 (no-direction template); no-direction
  standard-warnings amber block :1462-1473.
- `src/pages/RecorderTemplateBuilderPage.tsx` (183,910 B): `updateSummaryField` :1256-1260; summary
  field card :2225-2298; Formula input :2266-2275.
- `src/services/recorderTemplateValidation.ts` (32,238 B): summary loop in `verifyTemplate` :593-598;
  text-block placeholder validation :675-691 (pattern to copy); `extractPlaceholders` import :44.
- `src/services/templateIdRename.ts` (28,663 B): `ReferenceSite` :256-262; `renameInBlockText` :306;
  summary-field loop :462-474; block-text use :496-501 (pattern to copy).
- `src/services/calibrationRecordService.ts`: commit evaluates at :535 and picks keys explicitly
  (:557-589: rows, summary, `reportText` from `evaluation.texts`); second call :922, :980.
- Guards that must stay green unedited: `src/services/__tests__/phase49gSummaryInRowFormulas.test.ts`
  (byte-identical vs `phase49gPre49GMockup.ts`), `src/services/__tests__/recordRecalculation.test.ts`,
  `src/modules/recorder/hooks/__tests__/phase49f2HookDirection.test.tsx`,
  `src/services/__tests__/templateIdRename.test.ts`, `src/services/__tests__/recorderTemplateValidation.test.ts`.
- Test patterns to copy: `src/modules/recorder/components/__tests__/phase50d3RemarkBox.test.tsx`
  (DirectionPanel/record page with fake Firestore) and
  `src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx`.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_62_PROMPT_RECORD_WARNINGS.md — this file (anchors are in its Context)
  - the source files named in Context, ONLY around the anchors given
  - the two test files named under "Test patterns to copy"
Do not survey anything else. Do not redraw the map; this prompt supplies it.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub or any cloud
copy. Do not commit, do not push, do not deploy; do not require a clean tree.
61A/61B's uncommitted changes are expected in git status; do not touch them.

## Task 1 — Gate (nothing else starts until this passes)
1. `npm test` — record files / tests / pass (expect 236 / 4057). If the only failures are
   "Test timed out in 5000ms", re-run `npx vitest run --testTimeout=30000` and record both.
2. `npx tsc --noEmit` — record result.
3. Confirm the anchors in Context. If any is materially different, STOP and report.
4. Commit path: show every use of `evaluation` in calibrationRecordService.ts :530-600 and :915-990.
   If any spreads or stores the whole evaluation object (so a new key would be persisted), STOP.
5. Run (excluding __tests__): `git grep -n "summaryFields" -- src scripts`. List every place that
   rebuilds a SummaryField object key by key (so `warning` would be dropped on save, load, import,
   duplicate or rename). The builder's `{ ...next[index], ...patch }` and whole-array copies are fine.
   If one exists outside the files named here, STOP and report it.
6. Among existing tests, find any that compares a whole `evaluateMockup`, `recalculateRecord` or
   `useLiveRecalculation` result with `toEqual`/`toStrictEqual` (key-for-key). Report them. Task 2
   adds keys only conditionally (mockup, recalculation) — if a hook-result comparison would break
   from a new always-present key, STOP and report; do not edit it.

## Task 2 — Type and evaluation
- `types/index.ts` `SummaryField`: add `warning?: string` with a comment: Phase 62; text shown amber
  on the record page (draft and committed) when this field's value is exactly 1; `{…}` placeholders
  as in a report text block, except DIR_NAME/DIR_UNIT/UUC_UNIT/REMARK; never printed, never blocks
  commit or approval; absent/blank = no warning.
- `recorderTemplateMockup.ts`: `MockupResult` gains `warnings?: Record<string, InterpolationResult>`
  keyed by summary field id. After the text-block loop: let `warned` = summary fields whose
  `warning?.trim()` is non-empty. If none, add NOTHING (result identical to today). Otherwise
  `warnings` holds an entry ONLY for each warned field whose `summaryResults[id]` has no error and
  whose value `=== 1`, filled with `interpolateBlockText(field.warning, …)` evaluated exactly as the
  text-block loop does but with `textPlaceholder: {}` (so the four caller names are unavailable).
  Spread `...(warned.length > 0 ? { warnings } : {})` into the return.
- `recordRecalculation.ts`: `RecordRecalculationResult` gains `warnings?: …`; return
  `...(result.warnings ? { warnings: result.warnings } : {})`.
- `useLiveRecalculation.ts`: new `summaryWarnings: string[]` in the result interface and state
  (initial `[]`): the filled texts in template summary-field order, set in `recalc` beside
  `setSummary`. Doc comment: Phase 62, advisory only.

## Task 3 — Show them
- `DirectionPanel.tsx`: directly after the standard-warnings block, when
  `liveRecalc.summaryWarnings.length > 0`, the same amber box style, one
  `<p className="text-xs text-amber-800">` per text: `<span className="font-semibold">{label}:</span> {text}`,
  wrapper `data-testid="summary-warnings"`. Shown whether or not `isReadOnly` (owner decision).
- `RecordEntryPage.tsx`: same box after the no-direction standard-warnings block, text only (no
  prefix), same testid. Nothing else on either page changes.

## Task 4 — Builder, Verify, rename
- `RecorderTemplateBuilderPage.tsx`: in the summary field card, under the Formula block, a text input
  labelled "Warning on record page (shown when this field = 1)", font-mono, placeholder
  `e.g. {POINTS_WHERE(M_A, M_LOW)} mm are below the Lower Limit {NUMTEXT(SUMMARY_LL)} mm`,
  disabled when read-only; writes `{ warning: value }`, and `{ warning: undefined }` when cleared.
  No variable disclosure or suggest popup for it.
- `recorderTemplateValidation.ts` (`verifyTemplate`, after the summary loop): for each field with a
  non-blank warning: if `type !== 'number'` → issue "SUMMARY_<id>: a warning needs a number field
  (it shows when the value is 1)"; each placeholder validated as the text-block loop does
  (`context: 'block'`, `textPlaceholder: true`, shape with `blockColumns: []`), messages prefixed
  `SUMMARY_<id> warning, placeholder {…}: `; empty `{}` refused as text blocks do; any placeholder
  naming DIR_NAME, DIR_UNIT, UUC_UNIT or REMARK (whole word, use `TEXT_PLACEHOLDER_NAMES`) → issue
  "… is not available in a warning; the direction name is added in front automatically."
- `templateIdRename.ts`: add `'summary-warning'` to `ReferenceSite`; in the summary-field loop rewrite
  a non-blank `warning` with `noteExpression(changes, 'summary-warning', \`SUMMARY_${field.id}${label} — warning\`, …, renameInBlockText)`
  exactly as block text does. Nothing else in the file changes.

## Task 5 — Tests (new files only)
Create `src/services/__tests__/phase62SummaryWarnings.test.ts` and
`src/modules/recorder/components/__tests__/phase62WarningDisplay.test.tsx` (a page-level test may go
in `src/pages/__tests__/phase62RecordEntryWarnings.test.tsx` if that is where the pattern lives). At least:
  - evaluateMockup: rows A = 2, 3, 5, 10 with formula column LOW = `1 if M_A < 4 else 0` (use the
    template's real ternary syntax), summary LL = 4, LLW = `col_max(M_LOW)` with warning
    `{POINTS_WHERE(M_A, M_LOW)} mm are below the Lower Limit {NUMTEXT(SUMMARY_LL)} mm` →
    `warnings.LLW.text` = "2, 3 mm are below the Lower Limit 4 mm"; with all A ≥ 4 → `warnings` is `{}`.
  - Phase 63 route: two flag columns and a class summary C; warning text
    `{POINTS_WHERE(M_A, M_LA) if SUMMARY_C == 1 else POINTS_WHERE(M_A, M_LB)}` picks the right list for C = 1 and C = 2.
  - A template with no warning: result has NO `warnings` key and deep-equals the same template's
    result before the field existed (and recalculateRecord likewise has no key).
  - Value 2, value "1" (text), and an errored summary → no entry. DIR_NAME in a warning → unresolved marker text.
  - verifyTemplate: valid warning passes; unknown name, `{}`, DIR_NAME, and a text-type field each give
    the issue; a template without warnings gives exactly the same issues as before.
  - templateIdRename: renaming column A (or summary LL) rewrites the warning and lists a
    'summary-warning' change.
  - Display: DirectionPanel draft shows "Ascending: 2, 3 mm are below…"; committed (read-only) shows it
    too; a Force-like template shows no `summary-warnings` box; commit of a record with the warning
    active succeeds and the stored direction has no warning text anywhere.
Run `npm test` (and the 30 s re-run if needed), `npx tsc --noEmit`, `npm run build`.

## Task 6 — Report
Write docs/PHASE_62_RESULT.md containing: pre-work output; Task 1 findings (anchors, commit-path
uses, summaryFields grep, whole-result comparisons); test counts before and after (files / tests /
pass); tsc and build results; every file changed with a one-line reason; any statement in this
prompt found wrong; and a short "How to check by eye" list (see Done when). Then move any finished
phase files still in docs/ root into docs/completed/ (leave CROSSHEAD_E2309_SPEC.md,
FORMULA_REFERENCE.md, PHASE_61_STATUS.md and this phase's files).

## Constraints
  - Touch ONLY the files named above plus the new test file(s). Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change anything under src/modules/recorder/formula/ (evaluator, validator, builtins,
    textFunctions) — the warning reuses them as they are.
  - Do NOT store warning text in a record, snapshot or certificate; do NOT read `warning` in any PDF
    renderer or script; do NOT let it block commit or approval.
  - Do NOT add a warning to any column type, and do NOT add warnings to TestDataRecordPreview or the
    Builder's test grid.
  - Do NOT change any Force template, fixture, PDF script, record or certificate, and do not run any
    create/import script against Firestore. Do NOT set `warning` on any template in data.
  - Do NOT edit FORMULA_REFERENCE.md (Phase 63 documents the template side).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_62_RESULT.md` shows all old tests passing unedited plus the new ones, tsc and build clean,
only the named files changed. And the owner sees, on the dev server:
1. Recorder Template Builder → any template → Summary fields: each field has a new box
   "Warning on record page (shown when this field = 1)". **Do not save a Force template with text in it.**
2. A Force record (draft and committed) looks exactly as before — no new yellow box.
