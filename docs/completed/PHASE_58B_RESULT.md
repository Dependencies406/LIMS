# Phase 58B — Result: Record inputs grouped

**Date:** 2026-10-22 · **Status:** Run, awaiting owner check · **Nothing committed.**

## Pre-work (CLAUDE.md RULE 3/4/8)
- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
- `git worktree list`: one worktree only, `C:/Users/seela/Desktop/LIMS-New  1d40ce8 [feature/trace-ui]`
- `git status`: the uncommitted work from Phases 55–58A (11 modified src files, untracked docs/tests) — as
  in the start-of-session snapshot; not touched.
- Node processes: dev server `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (PID 24596, parent `npm run dev` PID 31592). The rest are the PDF MCP server from the npm cache.
  Nothing runs from LIMS-New-Backup.

## Task 1 — Gate
1. `npm test` before changes: **230 files / 3969 tests, all passed** (= Phase 58A final count).
2. Anchors in `src/modules/recorder/components/RecordInputsBlock.tsx` (pre-change, 86 lines) all matched:
   props `:19-33`, `isNormal` `:35-37`, outer div + title `:39-40`, `fields.map` `:41-79` (map body
   `:42-78`), status line `:80-82` (prompt said `:79-81`, off by one, same content). Used by
   `RecordEntryPage.tsx:1143` and `TestDataRecordPreview.tsx:494`.
3. Tests that touch this block (grep `RecordInputsBlock|record-inputs-block|machine-condition`):
   - `src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx:194`
   - `src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx:193`
   - `src/modules/recorder/components/__tests__/phase50d3RemarkBox.test.tsx:305, :331, :342`
   - `src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx:335, :397, :421`
   - `src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx:150, :341`

   Every one only waits for `record-inputs-block` to appear (`findByTestId`) before acting on the page.
   No test queried `machine-condition`, the "(required)" tag or the title text. None needed changing.

## Wrong facts in the prompt (found at the gate)
The prompt's description of the Force template does not match the fixture
`src/services/__tests__/fixtures/forceIso7500Template.ts:28-68`:
- The fixture has **six** required checks, **INS1–INS6** (`:29-64`), not INS1–INS4.
- The fixture's record inputs have **no text field** (only the 6 required checks + TENS, COMP and REV).
  So the Force template built from this fixture would show **no "Note / หมายเหตุ" group**. Done-when
  item 3 would only hold if the live template has a note field added outside the fixture.
  I could not check the live Firestore template.

The code does not depend on either point, because groups come from the template's own fields. I did
not stop, but the owner's by-eye list below uses the corrected expectations. Test case (a) uses the
real fixture (6 required + 3 optional) plus one added note field, not the prompt's "4 required".

## Changes
`src/modules/recorder/components/RecordInputsBlock.tsx` (only src file edited):
- `:15-19` header note for Phase 58B.
- `:40-43` `fields.length === 0 → null` and `isNormal` are the same as before.
- `:44-48` the status line `<p data-testid="machine-condition">` with the same text and classes, now in a variable.
- `:49-65` three groups made by filter (template order kept). Machine = checkbox + `mustBeTicked`.
  Runs = checkbox without `mustBeTicked`. Note = text. Empty groups are dropped.
- `:66` `statusInMachineGroup`.
- `:68-103` `renderField`, the old checkbox/text row JSX moved unchanged (with "(required)",
  `REC_<ID>` grey name, read-only "—", `onChange(id, checked, true)`, `onChange(id, text, false)`,
  `onBlur={onTextBlur}`).
- `:105-121` the outer div and title are unchanged. Each shown group is a `<section
  data-testid="record-inputs-group-{machine|runs|note}">` with a `text-xs font-bold` heading. Groups
  after the first get `border-t border-gray-200 pt-3`. The status line is the last child of the machine
  group, or after all groups when there is no machine group.

New test `src/modules/recorder/components/__tests__/phase58bRecordInputGroups.test.tsx` has 7 cases (a–g as specified).

No props, parent files, types, templates, services, rules or existing tests changed.

## Task 4 — Re-check
| Check | Before | After |
|-------|--------|-------|
| `npm test` | 230 files / 3969 tests passed | **231 files / 3976 tests passed** (3969 + 7) |
| `npx tsc --noEmit` | — | exit 0 |
| `npx vite build` | — | built (exit 0; usual chunk-size warning only) |

`git diff --stat` / `git status src`: compared with the session start, the only new changes are
`RecordInputsBlock.tsx` (modified) and the new test file (untracked). The other modified src files are
the earlier uncommitted phases, which were not touched.

No browser check was run here (the Record page needs the owner's sign-in).

## Owner by-eye check (Done when)
Open a draft Force record, and the template's Test Data in the builder:
1. **Machine condition / ตรวจสภาพเครื่อง (ต้องติ๊กครบ)**: the **six** inspection boxes (INS1–INS6), each
   with "(required)", then the Normal/Abnormal line.
2. A divider line, then **Calibration runs / รอบการสอบเทียบ**: Tension performed, Compression performed,
   Customer requested reverse run 3′.
3. **Note / หมายเหตุ** appears only if the live template has a text record input. The fixture has none,
   so expect no third group unless one was added.
4. Ticking works as before: the Tension/Compression panels appear when ticked, and Commit is still
   refused while any inspection box is unticked.
5. In Test Data with variable names on, each checkbox still shows its grey `REC_<ID>`.
