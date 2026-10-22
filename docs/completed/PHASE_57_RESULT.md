# Phase 57 — Users & Roles: bigger, roomier layout — RESULT

Run 2026-10-22 on branch `feature/trace-ui`, in `C:\Users\seela\Desktop\LIMS-New`. Layout/classes only. Nothing committed.
State: **run, awaiting owner check** (no browser check done by Claude — the app opens on the login page and I do not enter credentials).

## Pre-work (CLAUDE.md RULE 3/4/8)
- `git branch`: on `feature/trace-ui` (others: analysis-module, calculation-trace, ci-test-gate, data-recorder, master, two recovery branches).
- `git worktree list`: one worktree only — `C:/Users/seela/Desktop/LIMS-New  1d40ce8 [feature/trace-ui]`.
- `git status` at start: modified `src/App.tsx`, `src/components/JobModal.tsx`, `src/components/__tests__/JobModal.phase49c.test.tsx`; untracked Phase 55/56/57 docs, `ItemSearchPopup.tsx` + test, `previousCertificates.ts` + test, one validation report. None of these were touched by this phase.
- Dev server: `vite.js` PID 24596 (under `npm run dev` PID 31592) running from `C:\Users\seela\Desktop\LIMS-New\node_modules\...`. Nothing runs from `LIMS-New-Backup`. The other node processes are `@modelcontextprotocol/server-pdf` (npx cache), unrelated.

## Task 1 — Gate
- Baseline `npm test`: **229 test files, 3961 tests, all passed.**
- `npx tsc --noEmit`: exit 0 (run after the edits; no baseline run before them — it was clean, so nothing to attribute).
- Caller search (all 7 names, `src/`): used only in the 7 scope files, `src/pages/SettingsPage.tsx:6,364` and the mock at `src/pages/__tests__/SettingsPage.phase48g.test.tsx:36`. No other caller. Gate passed.
- `index.css`: `@tailwind utilities` at line 3; `.modal-content` at lines 116-126, unlayered, after it, with `max-width: 56rem`, `max-height: 90vh`. Confirmed as described.
- Also checked: no existing test references "Search users", "Debug", "Quick Fix", "Basic Information" or `debugFirestoreAccess` (grep over `__tests__`, no matches).

## What changed (line numbers are in the edited files)

### Task 2 — `UsersAndRolesManagementModal.tsx`
- `:51` popup `modal-content !w-[96vw] !max-w-[1600px] !max-h-[92vh] h-[92vh] flex flex-col overflow-hidden` (was `max-w-7xl max-h-[min(92vh,960px)]`). `index.css` untouched.
- `:60-61` title `text-lg`, subtitle `text-sm`. `:76`, `:89` tab buttons `px-4 py-2 text-base`. `:103` close button `w-9 h-9`. tablist / aria attributes unchanged. "Access restricted" block untouched.

### Task 3 — Users tab
- `UserManagementModal.tsx` `:133-193`: one toolbar row (`flex flex-wrap items-center gap-4`): Show filter (`className="!w-auto"`), search input always visible (`w-80`, `aria-label`), `ViewToggle`, then `+ Create User` with `ml-auto`. Escape clears the search. The clear × is inside the input and appears only when there is text.
- Removed: `isSearchExpanded` state (was `:39`), the icon-only search button, the "🔍 Debug" button, and the `userService` import (was `:13`; its only use was the Debug button). `userService.debugFirestoreAccess` itself is untouched.
- Error state (`≈:205-212`): yellow "Quick Fix" box deleted; red heading kept; message now "Cannot load users. Please contact the system administrator."; `Error: {error}` line kept.
- `users/UserCardView.tsx`: grid adds `xl:grid-cols-4` (`:33`); position `text-sm` (`:51`); details block `text-base` (`:66`); Last Login row `text-sm` (`:85`). Name was already `text-lg`.
- `users/UserListView.tsx`: header cells `text-xs`→`text-sm` (`:37-56`); name / email / position / last-login cells `text-sm`→`text-base` (`:72,76,77,98`). Enable-account button untouched.
- `users/UserGridView.tsx`: name `text-base` (`:48`), position `text-sm` (`:51`).

### Task 4 — Roles tab (`RoleManagementModal.tsx`)
- `:246-251` search `w-80 max-w-full` (+ `aria-label`). `:292` grid adds `xl:grid-cols-4`. `:313` description `text-base`.
- `:322-341` Edit / Delete are now labelled buttons with the same icons (Delete red outline). Same `onClick`, same `title` tooltips, Delete still hidden for `admin` and `staff`.

### Task 5 — Edit Role window (`RoleManagementModal.tsx:358-501`)
- Window `w-[94vw] max-w-[1200px] h-[92vh] flex flex-col`; header row fixed at top; name (1/3) and description (2/3, `rows={2}`) in one row; the old `grid-rows-[30fr_70fr_auto]` is gone, the permissions area is `flex-1 min-h-0` and scrolls inside.
- Permission categories: bordered boxes in `grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3`; permissions one per line; description `text-sm`.
- Footer fixed at the bottom with "N selected" on the left and Cancel / Update Role / Create Role on the right. The "(N selected)" next to the Permissions label is kept too.
- Preserved verbatim: name `disabled` for admin/staff, Select All `disabled={selectedRole?.isSystemRole}`, checkbox handlers, `handleSaveRole`, click-outside-to-close. Delete-confirm modal untouched.

### Task 6 — Edit User window (`UserModal.tsx`)
- `:270` `max-w-3xl` → `!max-w-[1000px]`.
- Tab bar removed (was `:282-296`, the visible buttons only). `activeTab` state and the `activeTab === 'basic'` condition kept (`noUnusedLocals` is false in tsconfig, so the now-unused `setActiveTab` is not an error).
- `:324` the fragment became `grid grid-cols-1 lg:grid-cols-2 gap-6 items-start`: left = Basic Information; right (`space-y-6`, `:427`) = Account Settings, then Account Information (edit only). Those two sections are re-indented by 2 spaces only. Footer buttons stay full width below.
- Added `break-all` to the User ID line (half-width column).
- Header, disabled banner, validation, both confirm overlays and the "How to Create Users" help box untouched.

## Task 7 — Re-check
- `npm test`: **229 files, 3961 tests, all passed** — identical to the Task 1 baseline.
- `npx tsc --noEmit`: exit 0.
- `npx vite build`: succeeded ("built in 1m 20s"; the usual >500 kB chunk warning only). I also confirmed in the built CSS that Tailwind emitted `!max-w-[1600px]`, `!w-[96vw]`, `!max-h-[92vh]`, `!max-w-[1000px]`, `!pr-9`, `!w-auto`, `xl:grid-cols-4`, `2xl:grid-cols-3`, `h-[92vh]`, `w-[94vw]`.
- `git diff --stat` for the 7 scope files:
```
 src/components/RoleManagementModal.tsx          |  55 ++++---
 src/components/UserManagementModal.tsx          | 114 ++++-----------
 src/components/UserModal.tsx                    | 182 +++++++++++-------------
 src/components/UsersAndRolesManagementModal.tsx |  12 +-
 src/components/users/UserCardView.tsx           |   8 +-
 src/components/users/UserGridView.tsx           |   4 +-
 src/components/users/UserListView.tsx           |  22 +--
 7 files changed, 167 insertions(+), 230 deletions(-)
```
  (`UserModal.tsx` is large only because two sections were re-indented; `git diff -w` shows the real change is small.) The full `git status` also lists `App.tsx`, `JobModal.tsx` and its test as modified — those were already modified before this phase. All 7 files are still pure LF (0 CR bytes).

## Things in the prompt that were wrong or imprecise
1. `.modal-content` also sets `width: 100%`, which beats a plain `w-[96vw]` — so the shell needed `!w-[96vw]`, not just `!max-w` / `!max-h`.
2. The right column of Edit User is titled "Account Settings", not "Role & status".
3. The prompt's "keep the clear × button" assumed a button that is always there; with an always-visible search I show it only when the box has text.
4. Phase 56's prompt/result/status files were at `docs/` when I started and are now under `docs/completed/` — I did not move them.
Everything else (line numbers, callers, tab bar, grids, class strings) matched.

## How to check by eye (Settings → Users & Roles)
1. **Popup**: fills nearly the whole window (about 96% wide, up to 1600 px, 92% tall) instead of a narrow box.
2. **Users tab**: Show filter, search box, view toggle and "+ Create User" on one row; search box visible without clicking; type, then press Esc and the × to clear it. No "🔍 Debug" button. Card view shows up to 4 across on a wide screen; try List and Grid views for the larger text. Disabled user: "Enable account" still works.
3. **Roles tab**: up to 4 cards across; "Edit" and red-outline "Delete" buttons. System roles (administrator, standard user) show no Delete.
4. **Edit Role** (click Edit): wide window; name and description side by side; permission boxes in 2 columns (3 on a very wide screen) using the full height; Cancel / Update Role always visible at the bottom with the count. For a system role: the name is greyed, Select All is greyed, individual ticks still work. Save a change and check it persists.
5. **Edit User** (click a user): wider window; two columns on a wide screen, one on a narrow one; no lone "Basic Information" tab; "+ Create User" shows the same two columns (password fields on the left). Check Deactivate / Reactivate and Delete profile still open their confirmations.
6. Resize the browser narrower than ~1024 px: Edit User should stack to one column and nothing should overflow.

## Deploy
Hosting only. No `firestore.rules` change.
