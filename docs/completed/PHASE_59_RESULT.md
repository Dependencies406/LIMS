# Phase 59 — Recorder Templates: hide archived — RESULT

Run 2026-10-22 on branch `feature/trace-ui`, in `C:\Users\seela\Desktop\LIMS-New`. Nothing committed.

## Pre-work output
- `git branch`: current `feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree only — `C:/Users/seela/Desktop/LIMS-New  1d40ce8 [feature/trace-ui]`.
- `git status`: tree was already dirty from earlier phases (App.tsx, JobModal, Users/Roles modals, RecordInputsBlock, RecordingGrid, plus untracked 55–58 files). Not touched.
- Dev server: PID 24596 listening on `[::1]:5173`, command line `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` → serves the main project. Parent `npm run dev` is PID 31592.
- No node process has `Backup` in its command line (nothing runs from LIMS-New-Backup).

## Task 1 — Gate
- Baseline `npm test`: **231 files / 3976 tests, all pass**.
- Anchors matched the prompt (STATUS_STYLES, state block, loading/empty branches, `templates.map`, Archive active-only, Delete draft-only; PDF manager `:55`, `:61-62`, `:237-244`, `:246-248`).
- `grep -rn RecorderTemplatesListPage src`: the only importer is `src/App.tsx:21,153`. Other hits are comments only (`VoidedRecordsPage.tsx:16`, `phase49i2ImportTemplate.test.ts:97`).

## Changes
`src/pages/RecorderTemplatesListPage.tsx` (+16 / −1):
- `:33-34` `showArchived` state (with comment).
- `:59` `visibleTemplates = templates.filter((t) => (t.status === 'archived') === showArchived)`.
- `:~170-182` checkbox label "Show archived templates" (PDF manager's classes) and the `No archived templates` paragraph, inside the list branch above the list.
- `:183` `visibleTemplates.map(...)`; row JSX unchanged.
- The `templates.length === 0` → "No recorder templates yet" branch is unchanged (checks all templates), so the checkbox does not appear when there are no templates at all.

New test: `src/pages/__tests__/phase59RecorderTemplatesHideArchived.test.tsx` — 6 tests (cases a–f) against the real page; service methods spied, firebase/auth/permission mocked as in the builder test.

## Results
| Check | Before | After |
|---|---|---|
| `npm test` | 231 files / 3976 | **232 files / 3982 passed** (+1 file, +6 tests) |
| `npx tsc --noEmit` | — | exit 0, no output |
| `npx vite build` | — | built OK (usual >500 kB chunk warning only) |

`git diff --stat` for this phase: only `RecorderTemplatesListPage.tsx` changed in `src/`; the new test file is untracked. The tree was already dirty from other phases, so "no other src file changed" is shown by the per-file diff plus the fact that this run edited nothing else, not by a clean `git status`.

## Prompt discrepancies
1. **Task 6 was already done.** `PHASE_58A_PROMPT_TABLET_KEYBOARD.md` and `PHASE_58A_RESULT.md` were already in `docs/completed/`, not `docs/`. Nothing moved.
2. The prompt says Phase 58B docs and `PHASE_58_STATUS.md` stay in `docs/` root. They are already in `docs/completed/` too (untracked). I left them there; 58B is still awaiting the owner check, so you may want them back in `docs/`.
3. Minor: the PDF manager filters on `!!t.archived` (a boolean); recorder templates use `status === 'archived'`. The prompt's filter is right for this page.

No other stated fact was wrong.

## Owner by-eye check (Done-when)
Open Recorder Templates:
1. Only draft and active templates show; no ARCHIVED badge. A "Show archived templates" checkbox sits above the list.
2. Tick it: only archived templates show (or "No archived templates" if there are none).
3. Untick: draft and active return. Archive (active rows), Delete (draft rows) and Edit/View behave as before.
