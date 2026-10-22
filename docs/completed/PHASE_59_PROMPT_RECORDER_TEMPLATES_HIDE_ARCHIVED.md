# Phase 59 — Recorder Templates: hide archived templates

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
One small, fully specified display change on one page, copying a pattern that already exists
(PDF Template manager). No data, service or rule changes. STOP if any file other than
RecorderTemplatesListPage.tsx would need editing, or if any existing test fails.

## Context for a fresh session
Independent of Phase 58B (still awaiting owner check); do not touch 58B files.

**Problem.** The Recorder Templates page lists every template — draft, active and archived —
in one list. Archived templates clutter it. The owner wants them hidden like the PDF Template
manager does.

**Verified anchors (read by planner 2026-10-22). Locate each by CONTENT and report the lines you find.**

`src/pages/RecorderTemplatesListPage.tsx` (11,095 bytes, mtime 2026-08-01):
- `:16-20` `STATUS_STYLES` — status is `'draft' | 'active' | 'archived'` (type at `src/types/index.ts:1175`)
- `:28-34` page state (`templates`, `loading`, `saving`, `showCreate`, …)
- `:155-157` loading → "Loading…"; else `templates.length === 0` → "No recorder templates yet" box
- `:166-168` else `<div className="space-y-2">` with `templates.map(...)` — no filtering today
- `:190-209` Archive button (active only) and Delete button (draft only)
- Used only by `src/App.tsx:21,153`. No existing test renders this page.

The pattern to copy, `src/components/PdfTemplateManagerModal.tsx` (18,151 bytes, mtime 2026-10-18):
- `:55` `const [showArchived, setShowArchived] = useState(false);`
- `:61-62` filter: `if (!!t.archived !== showArchived) return false;`
- `:237-244` checkbox label "Show archived templates", `flex items-center gap-2 mb-4 text-sm text-gray-600`
- `:246-248` when ticked and nothing matches: `<p className="text-sm text-gray-500 mb-4">No archived templates</p>`

**Owner decisions (2026-10-22).**
1. Unticked (default): show only templates whose `status !== 'archived'` (draft + active).
2. Ticked: show ONLY archived templates (not mixed with the others) — same as PDF.
3. No Restore button. Archive/Delete/Edit buttons and their rules stay exactly as now.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_59_PROMPT_RECORDER_TEMPLATES_HIDE_ARCHIVED.md — this file
  - src/pages/RecorderTemplatesListPage.tsx — whole file
  - src/components/PdfTemplateManagerModal.tsx — ONLY lines ~50-65 and ~230-250 (the pattern)
  - src/pages/__tests__/RecorderTemplateBuilderPage.test.tsx — ONLY the top ~40 lines (mock setup to reuse)
Do not survey anything else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub or any cloud
copy. Do not commit; do not require a clean tree.

## Task 1 — Gate
1. `npm test` — record files/tests/pass.
2. Confirm the anchors in Context. If materially different, STOP and report.
3. `grep -rn "RecorderTemplatesListPage" src` — confirm the only importer is App.tsx.

## Task 2 — Filter (RecorderTemplatesListPage.tsx only)
- Add `const [showArchived, setShowArchived] = useState(false);` with the other state.
- Derive `visibleTemplates = templates.filter((t) => (t.status === 'archived') === showArchived);`
- In the list branch (the one that today renders `<div className="space-y-2">`), put above the list
  a checkbox label "Show archived templates", styled as PDF's (:237-244).
- Render `visibleTemplates.map(...)` instead of `templates.map(...)`; the row JSX stays unchanged.
- When ticked and `visibleTemplates` is empty: show
  `<p className="text-sm text-gray-500">No archived templates</p>`.
- Keep the `templates.length === 0` → "No recorder templates yet" branch as it is (it checks ALL templates).
- Nothing else in the file changes (Archive, Delete, Create modal, load()).

## Task 3 — Test (new file only)
Create `src/pages/__tests__/phase59RecorderTemplatesHideArchived.test.tsx` (jsdom, render the REAL
page inside MemoryRouter; mock AuthContext/usePermission as the builder test does; mock or spy
`recorderTemplateService.getAllTemplates` to return one draft, one active, one archived template,
and `certificateNumberConfigService.getActiveConfigs` to return []). Cases:
  a. default: draft and active names shown, archived name not shown; checkbox unticked
  b. tick: only the archived name shown
  c. untick again: back to draft + active
  d. no archived templates + ticked: "No archived templates" shown, other names hidden
  e. zero templates at all: "No recorder templates yet" still shown (unchanged)
  f. Archive button still on the active row and Delete still on the draft row (unticked view)

## Task 4 — Re-check
`npm test` (Task 1 count + new), `npx tsc --noEmit`, `npx vite build`, and
`git diff --stat` confirming no other src/ file changed in this phase.

## Task 5 — Report
Write docs/PHASE_59_RESULT.md: pre-work output, Task 1 outputs, changes with file:line,
test counts before/after, tsc, build, anything in this prompt that was wrong, and the
owner's by-eye check (Done-when list). Create docs/PHASE_59_STATUS.md with one row:
59 | Recorder Templates: hide archived | Run, awaiting owner check.

## Task 6 — Housekeeping
Phase 58A is CLOSED. If docs/PHASE_58A_PROMPT_TABLET_KEYBOARD.md and docs/PHASE_58A_RESULT.md
are still in docs/ root, move them into docs/completed/ (move, not copy). Move nothing else
(Phase 58B and PHASE_58_STATUS.md stay — 58B is still open).

## Constraints
  - Touch ONLY: src/pages/RecorderTemplatesListPage.tsx, the new test file,
    docs/PHASE_59_RESULT.md, docs/PHASE_59_STATUS.md, and the two 58A docs in Task 6.
    Anything else, stop and ask.
  - Do NOT change services, types, firestore rules, the PDF manager, or the builder page.
  - Do NOT add a Restore button or change any button's rule.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT commit, push, or work on any GitHub/cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
RESULT shows earlier tests unchanged and passing plus the new ones, tsc and build passing, and only the
named files changed. The owner opens Recorder Templates and sees:
1. Only draft and active templates; no ARCHIVED badge anywhere. A "Show archived templates" checkbox above the list.
2. Tick it: only the archived templates appear (or "No archived templates" if there are none).
3. Untick: back to draft and active. Archive / Delete / Edit buttons behave as before.
