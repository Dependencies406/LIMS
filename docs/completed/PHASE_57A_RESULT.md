# Phase 57A — Edit Role: permission group dropdown — RESULT

Run 2026-10-22 on branch `feature/trace-ui`, in `C:\Users\seela\Desktop\LIMS-New`. One src file changed. Nothing committed.
State: **run, awaiting owner check** (not looked at in a browser — the app opens on the login page and Claude does not enter credentials). No automated test covers this component (see "Test coverage" below).

## Pre-work (CLAUDE.md RULE 3/4/8)
- `git branch --show-current`: `feature/trace-ui`.
- `git worktree list`: one worktree — `C:/Users/seela/Desktop/LIMS-New  1d40ce8 [feature/trace-ui]`.
- `git status` at start: the 7 Phase 57 files modified, plus `App.tsx`, `JobModal.tsx` and its test (modified before Phase 57); untracked Phase 55/56/57/57A docs and the Item Search files. Nothing from 57A yet.
- Node processes (excluding the unrelated `server-pdf` MCP helpers): `npm run dev` PID 31592 and `vite.js` PID 24596, running from `C:\Users\seela\Desktop\LIMS-New\node_modules\...`. Nothing runs from `LIMS-New-Backup`.

## Task 1 — Gate
- Baseline `npm test`: **229 files, 3961 tests, all passed** (as expected).
- Anchors in `RoleManagementModal.tsx`, as found before editing: state block `:25-34` ✔; `handleCreateRole :96` ✔; `handleEditRole :105` ✔; `permissionsByCategory :238` ✔ (`roleService.getPermissionsByCategory()` builds `Record<category, {action, description}[]>` in `ALL_PERMISSIONS` order, `roleService.ts:634-648`); Permissions label with `({formData.permissions.length} selected)` `:412-419` ✔; scroll container with `grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3` `:421` ✔; category map `:422-470` ✔; Select All `disabled={selectedRole?.isSystemRole}` `:441` ✔; footer "N selected" `:476-479` ✔. File was 25,105 bytes, mtime 13:12, as stated. All anchors matched.

## What changed (`src/components/RoleManagementModal.tsx`, line numbers after the edit)
- `:10-11` new constant `ALL_PERMISSION_GROUPS = '__all__'` (the "All groups" option value).
- `:38-39` new state `permissionGroup` (string, default `'__all__'`). It sits with the other `useState` calls, above the `if (!isOpen) return null` early return, so hook order is safe.
- `:107` and `:122` `setPermissionGroup(ALL_PERMISSION_GROUPS)` in `handleCreateRole` and `handleEditRole` — the window always opens at "All groups".
- `:246-256` derived values after `permissionsByCategory`: `permissionEntries`; `tickedIn(perms)`; `totalPermissionCount` and `tickedPermissionCount` (both computed by summing across categories, nothing hard-coded); `singleGroup` (true only when a real category is chosen); `visiblePermissionEntries` (all entries, or just the chosen one).
- `:437-457` the "Group" `<select>` (`htmlFor` / `id="role-permission-group"`, class `input !w-80 max-w-full text-sm bg-white`), placed under the Permissions label and above the scroll area. First option `All groups (T/total)`; then one option per category in `Object.keys` order as `Category (t/n)`. Counts are computed from `formData.permissions` on every render, so they update immediately as boxes are ticked.
- `:459-465` the scroll container's column classes depend on `singleGroup` (`grid-cols-1` for one group, the existing 1/2/3 columns for all), and the map now iterates `visiblePermissionEntries` instead of `Object.entries(permissionsByCategory)`.
- `:489` inside a category box the checkbox list is `grid grid-cols-1 lg:grid-cols-2 gap-1` when one group is chosen, `space-y-1` otherwise.
- The category-box JSX (heading, Select All with its `disabled={selectedRole?.isSystemRole}`, checkbox handlers) is the same single block for both modes — not duplicated.
- **Not changed:** `formData.permissions`, `togglePermission`, `toggleCategoryPermissions`, `handleSaveRole`, validation, the permission list, `roleService`, `StatFilterDropdown`, any other file. The filter is display-only, so ticks in hidden groups stay in `formData` and are saved.
- Why `!w-80`: `.input` in `index.css` sets `width: 100%` unlayered, after Tailwind utilities, so a plain `w-80` would lose (same trap as Phase 57). Confirmed `!w-80` is in the built CSS.

## Task 4 — Re-check
- `npm test`: **229 files, 3961 tests, all passed** — same as the Task 1 baseline.
- `npx tsc --noEmit`: exit 0.
- `npx vite build`: succeeded ("built in 1m 26s", usual >500 kB chunk warning only).
- `git diff --stat -- src/components/RoleManagementModal.tsx`: `1 file changed, 77 insertions(+), 25 deletions(-)` — this is **cumulative with Phase 57** because Phase 57 is still uncommitted. The 57A part is the hunks listed above.
- No other src file changed in 57A: `find src -newer docs/PHASE_57A_PROMPT_PERMISSION_GROUP_DROPDOWN.md` lists only `RoleManagementModal.tsx`. File is still pure LF (0 CR bytes).

## Test coverage
No existing test imports `RoleManagementModal` (only `SettingsPage.phase48g.test.tsx` mocks the combined modal), so the 3961 passing tests do not exercise this change. The prompt's constraints allow touching only 3 files, so I did not add a test. The save-keeps-hidden-ticks guarantee rests on the code (the dropdown only changes which entries are rendered; `formData` is never filtered) and on your by-eye check below. A small test (render with a role, tick in group A, switch to group B, save, assert `updateRole` got both) would be a sensible follow-up if you want one.

## Things in the prompt that were wrong or imprecise
None found. Line numbers, the 63 permissions / 16 categories, and the described structure all matched. (I did not count 63/16 independently; the dropdown computes the total instead of hard-coding it, so the "x/63" you see is whatever `ALL_PERMISSIONS` actually holds.)

## How to check by eye (Settings → Users & Roles → Roles → Edit)
1. Open Edit on any role: a "Group" dropdown sits above the permission boxes and starts at "All groups (x/total)". All boxes show, 2 columns (3 on a very wide screen), as before.
2. Choose a group, e.g. "Jobs (3/10)": only that group's box shows, full width, with its permissions in 2 columns.
3. Tick / untick a permission: the numbers in the dropdown options change straight away, and the "N selected" count at the top and bottom still agree with the "All groups" number.
4. Tick one thing in group A, switch to group B, tick one thing there, press Update Role, reopen the role: **both ticks, and every tick from every other group, must still be there.** Check one tick in a group you did not have open when you saved.
5. Close the window and open it again (also try Create Role): the dropdown is back at "All groups".
6. On a system role (administrator / standard user): Select All is still greyed in both All-groups and single-group views; individual ticks still work.
7. Narrow the window below ~1024 px: the single-group view drops to one column.

## Deploy
Hosting only. No firestore.rules change.
