# Phase 69 — RESULT: Record grid number cells open the full keyboard

Built 2026-11-04 on `feature/trace-ui`, uncommitted. State: **built, RESULT written, not verified** (the real proof is the
owner's test on a physical iOS and a physical Android device — see "Not verified").

## Pre-work (CLAUDE.md RULE 3/4/8)
- `git branch`: `feature/analysis-module`, `feature/calculation-trace`, `feature/ci-test-gate`, `feature/data-recorder`,
  **`* feature/trace-ui`**, `master`, `recovery-before-20251128-113145`, `recovery/20251128-115142`.
- `git worktree list`: one worktree only — `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- `git status --short`: 174 lines before the work (many earlier uncommitted phases). Saved as `status_before.txt` in the scratchpad
  `C:\Users\seela\AppData\Local\Temp\claude\C--Users-seela-Desktop-LIMS-New\66b58470-791f-400e-90a6-6e6821c4c062\scratchpad\status_before.txt`.
- node processes: the dev server is `npm run dev` (PID 35904) → `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (PID 2364), i.e. it runs from `C:\Users\seela\Desktop\LIMS-New`. The other node processes are `@modelcontextprotocol/server-pdf`
  (npx cache). **Nothing runs from `LIMS-New-Backup`.**
- Both files I edited were clean against HEAD before the work (`git diff --stat` now shows only this phase's changes in them).

## Task 1 — gate table
| Prompt fact | Real line(s) (pre-edit) | Match |
|---|---|---|
| comment block, type `EditorInputMode`, `setEditorInputMode`, `editorInputModeForSelection` at :517-572 | comment :517-543, type :544, `setEditorInputMode` :547-550, `editorInputModeForSelection` :553-572 | yes |
| role from `columnRoleFor`; `column.type` picks 'decimal' (number) / 'text' | :570 `columnRoleFor(column.column) !== 'input'` → 'none'; :571 `column.column.type === 'number' ? 'decimal' : 'text'` | yes |
| mount-time call `if (!isReadOnly) setEditorInputMode(container, 'decimal')` at :878-880 | :878-880 (comment :878-879, call :880) | yes |
| `selection` branch sets inputMode after unchanged `onCellSelect`, when `!isReadOnly`, at :899-904 | :898 Subscribe, :899-905 (onCellSelect :900, inputMode :901-903) | yes (off by one line) |
| 58A test has 8 tests; **a** and **c** expect 'decimal' | tests a, b, c, c2, c3, d, e, f = 8; 'decimal' expected at old :157 (a) and :172 (c) | yes |
| `RecordingGrid` used by `DirectionPanel.tsx` and `TestDataRecordPreview.tsx` | not read — the prompt said not to survey other files. Not needed for the change. | not checked |
| 'none' cases equal 58A §1 (formula, standard, header rows, Summary tab, multi-cell range, no selection; read-only keeps 'none') | `editorInputModeForSelection` :559-570 returns 'none' for each; mount call and selection branch both gated by `!isReadOnly` | yes |

Every line of RecordingGrid.tsx containing 'decimal', before: **:535** (comment: "mount-time 'decimal'"), **:539** (comment:
"'decimal' (readings, may be negative)"), **:544** (type), **:571** (return), **:880** (mount call).
After: **:543** (the Phase 69 comment line) and **:545** (type, kept as instructed). No STOP condition was hit.

Baseline suite (before): `npx.cmd vitest run --testTimeout=30000` → **268 files / 4819 tests passed**, exit 0
(`suite_before.txt` in the scratchpad).

## Task 2 — test first
Changed only: title and expected value of test **a** ('decimal' → 'text'), title of test **c** and its expected value for the number
input cell. File run alone, before the code change: **2 failed | 6 passed (8)**, exit 1:
- `a. draft grid: the editor is set to text at mount` — `expected 'decimal' to be 'text'`
- `c. number input cell -> text; formula -> none; header row -> none; multi-cell range -> none` — `expected 'decimal' to be 'text'`

## Task 3 — the change (after the change, same file alone: **8 passed (8)**, exit 0)
`src/modules/recorder/components/RecordingGrid.tsx` (post-edit line numbers):
- :535 comment `the mount-time 'text' covers the` (was 'decimal')
- :538-543 keyboard-per-cell paragraph now says every input column (`number`, `text`, `selection`) gets 'text'; ends with the line
  `Phase 69 R1: number cells use 'text' — the 'decimal' pad has no minus key on iPhone / some Android keyboards.`
- :572 `return 'text';` (was `return column.column.type === 'number' ? 'decimal' : 'text';`)
- :881 `if (!isReadOnly) setEditorInputMode(container, 'text');` (was `'decimal'`)

`src/modules/recorder/components/__tests__/phase58aTabletKeyboard.test.tsx`: :155 and :157 (test a), :167 and :172 (test c).
Both files are still LF-only (CR count 0).

## Task 4 — suite, tsc, build (run one after another)
| Step | Result |
|---|---|
| `npx.cmd vitest run --testTimeout=30000` (after) | **268 files / 4819 tests passed**, exit 0, no failing test (`suite_after.txt`); before: same counts |
| `npx.cmd tsc --noEmit` | exit 0 |
| `npm.cmd run build` | exit 0 (only the usual chunk-size and dynamic-import warnings) |

## git status
`git status --short` after vs `status_before.txt`: the only difference is the two files above, which are new `M` lines. Everything
else is unchanged. Docs touched: this file and the 69 row in `docs/PHASE_69_STATUS.md`.

## Prompt facts found wrong / worth knowing
- Nothing in the prompt's stated facts was wrong (line numbers are off by at most one).
- The prompt says to replace the sentence(s) saying number cells get 'decimal'. The comment also had line 535 ("the mount-time
  'decimal' covers the first tap"), which would have become false, so I changed that word too. I also reworded the 2026-10-22 paragraph
  rather than leaving it contradicting the new line.
- `EditorInputMode` still includes `'decimal'` (kept as instructed); nothing sets it any more.
- The header comment of the 58A test file (lines 5-8) still says "'decimal' for number input cells". The prompt allowed only
  expected values and titles to change in that file, so it is now stale. Test **c2**'s title ("not decimal") is still true.
- The DirectionPanel / TestDataRecordPreview callers were not read (prompt forbids surveying); both get the change through
  `RecordingGrid`, as the prompt says.

## Not verified
- **No device keyboard was tested.** jsdom only shows which `inputMode` value the editor node receives. Whether iOS/Android show a
  keyboard with "123" → minus key, whether `-0.5` survives Save Draft / reopen, and whether the first tap shows the right keyboard
  (the `selection` event runs after TREB has already focused the editor — see the 58A comment) all need the owner's check in
  PHASE_69_PROMPT "Done when" step 2 (a-f).
- No browser check on the PC either (the Record page needs an owner sign-in).
