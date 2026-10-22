# Phase 57 — Users & Roles: bigger, roomier layout

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Layout-only work (Tailwind classes) over settled code, fully specified. Nothing here
changes data, permissions or Firestore. The risk is quiet behaviour loss while
re-arranging JSX — a button that stops calling its handler, a disabled state dropped.
STOP (do not work around) if: any file outside the scope below would need editing; any
existing test fails or would need changing; or any of the four screens turns out to be
used from somewhere other than the Settings page.

## Context for a fresh session
Owner decisions (2026-10-22), agreed in the planning chat:
- D1 Keep it a popup opened from Settings, but near full screen. No route/page change.
- D2 All four screens in scope: Users tab, Roles tab, Edit Role window, Edit User window.
- D3 Remove the "🔍 Debug" button and the "Quick Fix" Firestore-rules advice box.
- D4 Do NOT change the global `.modal-content` rule — 24 other places use it.

Verified facts (read by the planner 2026-10-22 from C:\Users\seela\Desktop\LIMS-New,
branch `feature/trace-ui`). Locate each block by its CONTENT and report the line
numbers you actually find:
- Root cause of "narrow": `src/components/UsersAndRolesManagementModal.tsx:52` asks for
  `modal-content max-w-7xl max-h-[min(92vh,960px)]`, but `src/index.css:116-126`
  defines `.modal-content { max-width: 56rem; max-height: 90vh; ... }` AFTER
  `@tailwind utilities` (`index.css:3`), unlayered, same specificity — so it wins and
  the popup is capped at 896px. Tailwind is `^3.4.17` (`package.json:49`), so the `!`
  important modifier (e.g. `!max-w-none`) is available to beat it locally.
- `src/components/UserManagementModal.tsx`
  - `:136-154` "Show" filter dropdown (StatFilterDropdown) on its own row
  - `:161-207` search hidden behind an icon button (`isSearchExpanded`, `:39`)
  - `:223-232` "🔍 Debug" button calling `userService.debugFirestoreAccess()`
  - `:251-267` "Quick Fix (2 minutes)" box telling the user to set Firestore rules to
    `allow read, write: if request.auth != null`
  - `:13` imports `userService` — after removing the Debug button, check whether it is
    still used in this file; remove the import only if unused.
- `src/components/users/UserCardView.tsx:33` grid `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`.
  `UserListView.tsx` uses `text-xs`/`text-sm` throughout (`:37-116`).
  `UserGridView.tsx:33` grid already up to `xl:grid-cols-5`, text `text-xs`/`text-sm`.
- `src/components/RoleManagementModal.tsx`
  - `:291` role cards grid `md:grid-cols-2 lg:grid-cols-3`
  - `:321-338` Edit/Delete are 16px grey icon-only buttons
  - `:355` Edit Role window `max-w-4xl ... h-[85vh]` (its own div, NOT `.modal-content`)
  - `:372` content split fixed `grid-rows-[30fr_70fr_auto]` — permissions get 70%
  - `:442` permissions inside a category in `md:grid-cols-2`
  - 63 permissions in 16 categories (`roleService.ts`, `category:` entries)
- `src/components/UserModal.tsx`
  - `:270` `modal-content max-w-3xl` (768px)
  - `:282-296` a tab bar with ONE tab, "Basic Information" (comment: "Prepared for
    future features") — shown only when editing
  - `:342` Basic Information section, `:445` Role & status section, `:504` account
    metadata section (edit only), `:541` footer buttons
- Callers (planner grep, needs your confirmation in Task 1): these components are
  referenced only among themselves and from `src/pages/SettingsPage.tsx:6,364`.
  `src/pages/__tests__/SettingsPage.phase48g.test.tsx:36` mocks
  `UsersAndRolesManagementModal` to `null`.

The problem: the owner (lab quality manager, sole admin user of this screen) finds the
whole Users & Roles area small, narrow and cramped.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_57_PROMPT_USERS_ROLES_LAYOUT.md — this file
  - src/components/UsersAndRolesManagementModal.tsx — popup shell (whole file, 122 lines)
  - src/components/UserManagementModal.tsx — Users tab (whole file, 374 lines)
  - src/components/RoleManagementModal.tsx — Roles tab + Edit Role window (lines 1-587)
  - src/components/UserModal.tsx — Edit User window (lines 260-677: the JSX)
  - src/components/users/UserCardView.tsx, UserListView.tsx, UserGridView.tsx
  - src/index.css lines 1-3 and 101-126 — only to understand the override; do NOT edit
Do not survey other files. This prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub or any cloud
copy. Do not commit; do not require a clean tree (the owner commits himself).

## Task 1 — Gate (nothing else starts until this passes)
1. Run `npm test` and `npx tsc --noEmit`. Record test file count, test count, pass/fail.
2. Search src/ for every import/usage of: UsersAndRolesManagementModal,
   UserManagementModal, RoleManagementModal, UserModal, UserCardView, UserListView,
   UserGridView. Show the output. If any is used outside the 7 scope files +
   SettingsPage.tsx + SettingsPage.phase48g.test.tsx, STOP and report.
3. Confirm the `.modal-content` override described in Context (index.css order).
   If it is not as stated, STOP and report.

## Task 2 — Popup shell (UsersAndRolesManagementModal.tsx)
- Popup: width ~96vw, max ~1600px; height ~92vh. Beat `.modal-content` locally with
  Tailwind `!` classes (e.g. `!max-w-[1600px] w-[96vw] !max-h-[92vh] h-[92vh]`).
  Do NOT edit index.css.
- Header: title `text-lg`, subtitle `text-sm`; tab buttons a bit larger
  (`px-4 py-2 text-sm`→ readable). Keep tablist/aria attributes.
- The non-admin "Access restricted" block: leave as is.

## Task 3 — Users tab (UserManagementModal.tsx + users/*View.tsx)
- One toolbar row (wraps on small screens): Show-filter dropdown, search input
  (ALWAYS visible, ~w-80, keep Escape-to-clear and the clear × button), view toggle,
  then "+ Create User" pushed right. Remove `isSearchExpanded` state and the icon-only
  search button.
- Delete the "🔍 Debug" button (D3). Do NOT touch `userService.debugFirestoreAccess`
  in userService.ts. Remove the `userService` import only if it is now unused.
- Error state: delete the yellow "Quick Fix" box (D3). Keep the red heading, a one-line
  plain message "Cannot load users. Please contact the system administrator." and the
  `Error: {error}` line.
- UserCardView: grid up to 4 columns (`xl:grid-cols-4`); name `text-lg`, body `text-sm`
  → `text-base` where it is content (email, status row); keep truncation.
- UserListView: body cells `text-sm`→`text-base`, header `text-xs`→`text-sm`,
  row padding unchanged or slightly larger. Keep the Enable-account button behaviour.
- UserGridView: name `text-sm`→`text-base`, position `text-xs`→`text-sm`; grid stays.
- Section padding: outer `p-6` is fine; keep it.

## Task 4 — Roles tab (RoleManagementModal.tsx, list part)
- Search + "+ Create Role" toolbar: search ~w-80, same look as Users tab.
- Role cards grid up to 4 columns (`xl:grid-cols-4`); name `text-lg`, description
  `text-sm`→`text-base`.
- Replace icon-only Edit/Delete with small labelled buttons ("Edit", "Delete"; Delete in
  red outline). Keep: same onClick handlers, Delete hidden for `admin` and `staff`,
  same title tooltips.

## Task 5 — Edit Role window (RoleManagementModal.tsx, nested modal)
- Window: `max-w-[1200px] w-[94vw] h-[92vh]`, flex column.
- Header row (title + ×) fixed at top.
- Role Name and Description side by side in ONE compact row (name ~1/3, description
  ~2/3, description textarea rows={2}). Replace the fixed `grid-rows-[30fr_70fr_auto]`
  so the permissions area takes ALL remaining height (flex-1, scrolls inside).
- Permissions: categories laid out in columns — 1 col small, 2 cols `lg`, 3 cols `2xl`
  — each category a bordered box with its heading + Select All button; inside a
  category, permissions one per line. Permission name `text-sm` font-medium,
  description `text-xs`→`text-sm` muted.
- Footer (Cancel / Update Role / Create Role) fixed at the bottom of the window, always
  visible, with the "(N selected)" count shown beside the buttons as well.
- PRESERVE exactly: name input disabled for admin/staff; Select All
  `disabled={selectedRole?.isSystemRole}`; individual checkboxes enabled; all
  handlers; click-outside-to-close; delete-confirm modal untouched.

## Task 6 — Edit User window (UserModal.tsx)
- Window width ~1000px: change `max-w-3xl` to `!max-w-[1000px]` (beat `.modal-content`).
- Remove the single-tab bar `:282-296` (the tab buttons only). Keep `activeTab` state
  and the `activeTab === 'basic'` condition as they are — remove only the visible bar.
- Form body two columns on `lg`: left = Basic Information section; right = Role &
  status section, with the account metadata section (edit only) under it.
  Stack to one column below `lg`. Footer buttons stay full width below both columns.
- Headings `text-lg` stay; keep all inputs, validation, disabled banners, confirm
  overlays (`:586`, `:621`) and their behaviour unchanged.

## Task 7 — Re-check
- Run `npm test` and `npx tsc --noEmit` again. Test count must equal Task 1.
- `npx vite build` must succeed.
- git diff --stat: show it. Only the 7 scope files may appear (plus RESULT/STATUS md).

## Task 8 — Report
Write docs/PHASE_57_RESULT.md containing:
  - pre-work output (branch, worktrees, status summary, node processes with paths)
  - Task 1 gate outputs (tests before, tsc, caller search, index.css confirmation)
  - per task: what changed, file:line ranges actually edited
  - test counts before and after, tsc result, build result
  - git diff --stat
  - anything in this prompt that turned out to be wrong
  - a short "how to check by eye" list for the owner (which screen, what to look for)
Update docs/PHASE_57_STATUS.md: state "Run, awaiting owner check".

## Constraints
  - Touch ONLY: the 7 scope files, docs/PHASE_57_RESULT.md, docs/PHASE_57_STATUS.md.
    Anything else, stop and ask.
  - Do NOT edit src/index.css or any global style.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Layout/classes only. Do NOT change any handler, service call, permission check,
    Firestore access, validation, or text of toasts/confirm dialogs.
  - Do NOT delete userService.debugFirestoreAccess or anything outside the scope files.
  - Do NOT fix the Select-All-disabled-for-system-roles inconsistency (out of scope).
  - Do NOT commit, push, or work on any GitHub/cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner opens Settings → Users & Roles and sees:
1. The popup fills nearly the whole screen (not a narrow box in the middle).
2. Users tab: search box always visible, filter/search/view/Create on one row, cards up
   to 4 across on a wide screen, larger text; no "🔍 Debug" button.
3. Roles tab: cards up to 4 across, clear "Edit"/"Delete" buttons.
4. Edit Role: wide window, name + description on one row, permission boxes in 2–3
   columns using most of the height, Save/Cancel always visible at the bottom.
5. Edit User: wider window, two columns, no lone "Basic Information" tab.
6. Create/edit/delete user and role, enable/disable account, tick permissions — all
   still work. RESULT shows same test count before/after, tsc and build pass, and the
   diff touches only the 7 files.
