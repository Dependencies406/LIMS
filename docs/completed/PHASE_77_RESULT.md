# Phase 77 — Result: work entry on its own "work note" page, with a leave-without-saving warning

Date: 2026-11-10 · Branch: `feature/trace-ui` · Nothing committed or pushed.
Status: **built; Task 1 gate passed; all automated checks green. The owner's browser/phone checks (below) are not done yet.**

## 1. Pre-work

- `git branch` → `* feature/trace-ui` (expected).
- `git worktree list` (full paths):
  - `C:/Users/seela/Desktop/LIMS-New` — 4cf4cb4 `[feature/trace-ui]`
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` — 0a77e73 `[claude/phase-75-email-code-login-5aad3b]`
    — left untouched. **It is NOT marked prunable** (`git worktree list --porcelain` prints no `prunable` line); see §6.
- `git status` at start: the 14 modified files from Phases 71–75 (functions/package-lock.json, functions/package.json,
  functions/src/index.ts, CustomerModal.tsx, LoginPage.tsx, CustomerCardView.tsx, AuthContext.tsx, CustomerDetailPage.tsx,
  SettingsPage.tsx, referenceStandardVariables.test.ts, customerService.ts, firebase.ts, forceUnits.ts, types/index.ts)
  plus untracked docs/tests/services. None of them is in this phase's scope; none was touched.
- Dev server (node processes):
  - PID 41856: `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - PID 38832: `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (port 5173)
- LIMS-New-Backup check: the command line cannot show vite's folder, so a main-only file was probed.
  `src/services/loginCodeService.ts` exists in `C:\Users\seela\Desktop\LIMS-New` and NOT in `LIMS-New-Backup` or in the
  phase-75 worktree; `GET http://localhost:5173/src/services/loginCodeService.ts` → HTTP 200. The dev server serves the
  main checkout, not LIMS-New-Backup.

## 2. Tests

| | Files | Tests | Failed |
|---|---|---|---|
| Before (baseline, `npx vitest run --testTimeout=30000`) | 282 | 4994 | 0 |
| After (same command) | 284 (+2) | 5013 (+19) | 0 |

New test files:
- `src/components/__tests__/phase77LeaveGuard.test.tsx` — 9 tests, the Task 1 gate, under a real `BrowserRouter` in jsdom.
  After the last code change, both Phase 77 files were run 5 times in a row: 19/19 every time.
- `src/pages/__tests__/phase77WorkEntryPage.test.tsx` — 10 tests, through the REAL `App` routes, `Layout` and
  `BrowserRouter` (all other pages stubbed, services mocked).

The untouched `phase68gInstrumentFormPopups.test.tsx` (the router-mock trap) still passes 13/13. No existing test was changed.

## 3. How browser / phone Back is caught

`BrowserRouter` cannot use `useBlocker`, so `src/components/LeaveGuard.tsx` does it by hand:

1. As soon as the work note has unsaved work, one extra history entry **for the same address** is added (a "guard
   entry", marked in the browser's history state). Nothing changes on screen.
2. Pressing Back moves from the guard entry to the page's own entry. Because the address is the same, the router keeps
   the page as it is, with everything typed. The guard sees this, **puts the guard entry back at once**, and shows
   "Leave without saving?".
   - **Stay** → nothing else happens. The guard entry is in place again, so the next Back asks again.
   - **Leave** → goes back two steps (past the page's own entry) to the page before.
3. When the work note stops being dirty (the text is cleared back to how it started), or the user leaves through
   Cancel / ← Back / the menu / the bottom bar / Sign out / Save, the guard entry is **removed first** (one silent Back),
   and only then does the leave happen. So Back afterwards behaves exactly as if the guard had never been there. The
   tests check this by counting Back presses (two Backs from the next page reach the page before the work note).
4. Refresh / close tab: a `beforeunload` listener while dirty; the browser shows its own wording.
5. The app menu, bottom bar and Sign out are wrapped with `useGuardedAction()` in `Layout.tsx`. When the page is not
   dirty, a link click is a normal link click (nothing prevented).

Limits found or expected (not provable in jsdom; the owner's phone check covers them):
- **Chrome on Android skips history entries added without a user tap/keypress.** The guard entry is added while the user
  is typing, which counts as user input, so it should be kept. If a phone ever goes straight back without asking, this
  is the cause.
- **Leave after Back when the work note was the first page opened in the tab** (for example a bookmark opened in a new
  tab): there is no app page to go back to, so Leave goes to the work note's normal back page (instrument page or
  Details page) instead.
- **Refresh while dirty, then "Reload" in the browser's prompt:** the typed text is lost (as the browser says), and the
  guard entry from before the reload is still in the history. The page removes it by itself when it loads clean (tested).
- An entry removed with Back still exists as a *Forward* entry until the next navigation overwrites it. Going Forward onto
  it lands on the clean work note, which removes it again. No dialog is shown.
- The dialog does not trap the Tab key; Escape = Stay; Stay has the focus when it opens.

## 4. git status / diff for this phase's files only

This phase (5 modified, 5 new):
```
 M src/App.tsx
 M src/components/Layout.tsx
 M src/components/customers/InstrumentLogForm.tsx
 M src/pages/CustomerInstrumentPage.tsx
 M src/pages/InstrumentLogEntryPage.tsx
?? src/components/LeaveGuard.tsx                          (317 lines)
?? src/components/__tests__/phase77LeaveGuard.test.tsx    (286 lines)
?? src/pages/InstrumentLogFormPage.tsx                    (167 lines)
?? src/pages/__tests__/phase77WorkEntryPage.test.tsx      (373 lines)
?? src/utils/flashMessage.ts                              (26 lines)
?? docs/PHASE_77_RESULT.md                                (this file)

git diff --stat (this phase's modified files):
 src/App.tsx                                    |   4 +
 src/components/Layout.tsx                      |  22 +-
 src/components/customers/InstrumentLogForm.tsx | 360 ++++++++++++++++++-------
 src/pages/CustomerInstrumentPage.tsx           |  41 ++-
 src/pages/InstrumentLogEntryPage.tsx           |  32 +--
 5 files changed, 311 insertions(+), 148 deletions(-)
```
Pre-existing, NOT touched by this phase: the 14 modified files listed in §1 (the working tree now shows 19 modified files
= 14 + these 5) and the untracked Phase 71–76 docs, tests and services.

What changed, file by file:
- `InstrumentLogForm.tsx` — new look only. The save code (create/update, one-file-at-a-time upload, the `onDone`
  messages) is unchanged, except for 3 added lines before `onDone`: mark saved, report "not dirty". All message texts
  are kept. New props: `header`, `onDirtyChange`. "Check and save" → summary → "Back to edit" / "Save".
- `CustomerInstrumentPage.tsx` — "Add work entry" (same name, same disabled rule `!item.instrument`) navigates to
  `logs/new`. `adding` state and the inline form are removed. The flash message is taken on mount. The only new router
  hook is `useNavigate`, which the 68G mock already provides.
- `InstrumentLogEntryPage.tsx` — Edit navigates to `logs/:logId/edit`. The `editing` branch is removed. The flash
  message is taken on mount.
- `App.tsx` — two routes: `.../logs/new` (before `.../logs/:logId`) and `.../logs/:logId/edit`.
- `Layout.tsx` — `Layout` is now `<LeaveGuardProvider><LayoutContent/></LeaveGuardProvider>`. The 3 `Link` groups and
  2 Sign out buttons go through `guardLeave`.

## 5. `npx tsc --noEmit` and `npm run build`

- `npx tsc --noEmit` → exit 0, no output.
- `npm run build` → exit 0, `✓ built in 1m 16s` (only the existing "chunks larger than 500 kB" warning). The built CSS has
  the tick-box rule (`.peer:checked~.peer-checked\:after\:content-\['✓'\]:after{content:"✓"}`).
- Dev server: the login page loads on http://localhost:5173 with the new code and shows no console errors. Signing in
  needs the owner's email code, so no screen past the login page was opened.

## 6. What in the prompt turned out to be wrong (or had to be bent)

1. **"`claude/phase-75-email-code-login-5aad3b` marked prunable"** — not true today: `git worktree list` and
   `--porcelain` show no `prunable` mark, and its folder exists. It was left untouched as asked. This does not affect
   the phase, so the work went on and it is reported here.
2. **"CustomerInstrumentPage must NOT start using … any other router hook"** contradicts Task 4 ("navigates to logs/new
   with useNavigate"). `useNavigate` is the hook the 68G mock already gives, so it was used; no other hook was added.
3. **`useLeaveGuard(dirty)` returning only `requestLeave(go)` is not enough for Save.** After a save, the form reports
   "not dirty" and calls `onDone` in the same moment, before React has re-rendered, so the page's `dirty` is still
   `true` and a plain `requestLeave` would show the dialog. Added: `requestLeave(go, { withoutAsking: true })` (still
   removes the guard entry first). Also an optional 2nd argument `useLeaveGuard(dirty, fallback)` for the
   "first page in the tab" case in §3. A race found while building is fixed: the "no longer dirty" cleanup was able to
   wipe out the waiting Save navigation. The gate test's Save button reproduces this exact order.
4. **`setFlash / takeFlash`** got a page path: `setFlash(message, forPath)` / `takeFlash(forPath)`, so a message
   meant for the instrument page can never show on a different page. Still module-level and read once.
5. `serialKeyOf` lives in `src/services/customerEquipmentHistory.ts:138`, not in `customerInstrumentList.ts`. The prompt
   gave the location of the *expression* (`customerInstrumentList.ts:158`), which is correct.
6. Tick marks are drawn with CSS (`::after`), not as text. A text "✓" inside the label made the label read "✓Repair"
   for screen readers (found by the page test).
7. While the summary is shown, the fields are locked (`<fieldset disabled>`), so the summary always matches what will be
   saved. "Back to edit" unlocks them.

## 7. Owner's manual check list ("Done when")

The owner checks, on a computer and on a phone, with `npm run dev`:
- [ ] 1. On an instrument page, "Add work entry" opens a separate page that looks like a work note; nothing appears mixed
  into the History list any more.
- [ ] 2. "Check and save" with an empty Type or Description shows "Please fill in: …" and saves nothing.
- [ ] 3. "Check and save" with all required fields shows the summary. "Back to edit" keeps everything and saves nothing.
  "Save" returns to the instrument page with "Work entry saved." and the new row in History.
- [ ] 4. Type something, then try to leave each way — Cancel, ← Back, the app menu, the phone bottom bar, Sign out, the
  browser/phone Back button, refresh. Every way warns. "Stay" keeps what was typed.
- [ ] 5. Open the page and leave without typing anything: no warning.
- [ ] 6. On an entry's Details page, "Edit" opens the same work note page with the entry filled in; points 2–5 hold; Save
  returns to the Details page with the change shown.
- [ ] 7. docs/PHASE_77_RESULT.md shows 0 failed tests and the test count went up, not down.
