# Phase 57 — status

| Phase | Work | State |
|---|---|---|
| 57 | Users & Roles layout: near-full-screen popup, roomier Users/Roles tabs, wider Edit Role / Edit User windows, Debug button + Quick Fix box removed. Prompt: `docs/PHASE_57_PROMPT_USERS_ROLES_LAYOUT.md`. Result: `docs/PHASE_57_RESULT.md` | **CLOSED 2026-10-22** — RESULT verified by planner (229 files / 3961 tests before=after, tsc + build pass, 7 files only); owner checked by eye. Uncommitted (owner commits). |
| 57A | Edit Role: permission group dropdown (All groups + per-group ticked/total). Prompt: `docs/PHASE_57A_PROMPT_PERMISSION_GROUP_DROPDOWN.md` | **CLOSED 2026-10-22** — RESULT verified by planner (3961 tests before=after, tsc + build pass, RoleManagementModal.tsx only); owner checked by eye. No automated test covers this component. Uncommitted. |

## Owner decisions (2026-10-22)
- D1 Stay a popup from Settings, near full screen.
- D2 All four screens: Users tab, Roles tab, Edit Role, Edit User.
- D3 Remove "🔍 Debug" button and "Quick Fix" Firestore-rules box.
- D4 Global `.modal-content` rule (index.css) is not changed.
- 57A: dropdown chooses group; first option "All groups"; options show ticked/total; opens at All groups.

## Owner checks
Done 2026-10-22 for 57 and 57A.

## Deploy
Hosting only. No firestore.rules change.
