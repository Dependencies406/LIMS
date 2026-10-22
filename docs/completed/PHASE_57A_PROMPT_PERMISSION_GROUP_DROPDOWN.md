# Phase 57A — Edit Role: choose permission group from a dropdown

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Small, fully specified UI change in one file. The silent failure to guard against: the
group filter must only change what is DISPLAYED — saving must still send every ticked
permission from every group. STOP if any file other than RoleManagementModal.tsx would
need editing, or if any existing test fails.

## Context for a fresh session
Follows Phase 57 (`docs/PHASE_57_RESULT.md` — verified by planner 2026-10-22: 3961
tests before/after, tsc + build pass, 7 files only). Phase 57 is awaiting the owner's
eye check; 57A builds on its edited `RoleManagementModal.tsx` (25,105 bytes, 627 lines,
mtime 2026-10-22 13:12 local, read by planner).

Owner decisions (2026-10-22):
- D1 A dropdown above the permission list chooses which group is shown; the main area
  shows only that group's permissions for ticking.
- D2 The dropdown's first option is "All groups", showing every group as now.
- D3 Each option shows ticked/total, e.g. `Jobs (3/10)`; first option
  `All groups (12/63)`.
- D4 (planner) Every time the Edit/Create Role window opens, the dropdown starts at
  "All groups".

Verified anchors in `src/components/RoleManagementModal.tsx` (locate by CONTENT,
report the lines you actually find):
- `:25-34` component state (`useState` block)
- `:96` `handleCreateRole`, `:105` `handleEditRole` — the two ways the window opens
- `:238` `const permissionsByCategory = roleService.getPermissionsByCategory();`
  — returns `Record<category, {action, description}[]>` in ALL_PERMISSIONS order
  (`roleService.ts:634-646`); 63 permissions, 16 categories
- `:412-419` "Permissions" label with `({formData.permissions.length} selected)`
- `:421` scroll container `grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3`
- `:422-470` `Object.entries(permissionsByCategory).map(...)` rendering one bordered
  box per category: heading, Select All button (`disabled={selectedRole?.isSystemRole}`
  at `:441`), checkbox list
- `:476-479` footer "N selected"
- Shared `src/components/common/StatFilterDropdown.tsx` takes a numeric `count` only
  and is used by 3 files — do NOT use or change it.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_57A_PROMPT_PERMISSION_GROUP_DROPDOWN.md — this file
  - src/components/RoleManagementModal.tsx — lines 1-130 and 230-500 only
Do not read or survey other files.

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
1. `npm test` — record files/tests/pass. Expected 229 files, 3961 tests (Phase 57).
   If different, report it before continuing.
2. Confirm the anchors listed in Context exist as described. If not, STOP and report.

## Task 2 — Dropdown
In RoleManagementModal.tsx only:
- New state: `permissionGroup`, string, `'__all__'` = All groups.
- Reset it to `'__all__'` inside `handleCreateRole` and `handleEditRole`.
- Above the permission scroll area (inside the Permissions block, after the label),
  a plain native `<select>` with label "Group" (`htmlFor`/`id`, e.g.
  `role-permission-group`), class `input` with a sensible width (~w-80, max-w-full):
    - first option `__all__`: `All groups (T/63)` where T = ticked permissions that
      are in ALL_PERMISSIONS, total = number of entries across permissionsByCategory
      (compute, do not hard-code 63)
    - then one option per category, in `Object.keys(permissionsByCategory)` order:
      `<Category> (t/n)` with t = ticked in that category, n = permissions in it
  Counts must update live as boxes are ticked.

## Task 3 — Filtered display
- `__all__`: render exactly as now (all category boxes, grid
  `grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3`).
- One category chosen: render only that category's box, full width; inside the box
  the permission checkboxes laid out `grid grid-cols-1 lg:grid-cols-2 gap-1` (instead
  of one per line). Same heading, same Select All button with the same
  `disabled={selectedRole?.isSystemRole}`, same checkbox handlers.
- Reuse the existing category-box JSX (extract a small inner render helper or filter
  the entries) — do NOT duplicate the checkbox/Select All logic.
- `formData.permissions`, `togglePermission`, `toggleCategoryPermissions`,
  `handleSaveRole` must not change. Filtering is display-only: ticks in hidden groups
  stay ticked and are saved.

## Task 4 — Re-check
- `npm test` (count must equal Task 1), `npx tsc --noEmit`, `npx vite build`.
- `git diff --stat -- src/components/RoleManagementModal.tsx` and confirm no other
  src/ file changed in this phase.

## Task 5 — Report
Write docs/PHASE_57A_RESULT.md containing:
  - pre-work output
  - Task 1 outputs, anchors as actually found
  - what changed, with file:line ranges
  - test counts before/after, tsc, build results
  - git diff --stat
  - anything in this prompt that was wrong
  - "how to check by eye" for the owner, including: tick in one group, switch group,
    Save, reopen — all ticks in all groups still present
Update docs/PHASE_57_STATUS.md: add a 57A row "Run, awaiting owner check".

## Constraints
  - Touch ONLY src/components/RoleManagementModal.tsx, docs/PHASE_57A_RESULT.md,
    docs/PHASE_57_STATUS.md. Anything else, stop and ask.
  - Do NOT modify StatFilterDropdown or any shared component, index.css, roleService.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change save logic, permission list, validation, or the Select All lock for
    system roles.
  - Do NOT commit, push, or work on any GitHub/cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner opens Settings → Users & Roles → Roles → Edit on any role and:
1. Sees a "Group" dropdown above the permissions; it starts at "All groups (x/63)".
2. Picks e.g. "Jobs (3/10)" — only Jobs permissions show, in 2 columns, for ticking.
3. Ticks/unticks — the numbers in the dropdown change immediately.
4. Ticks something in two different groups, saves, reopens — all ticks are still there.
5. RESULT shows same test count before/after, tsc and build pass, only one src file changed.
