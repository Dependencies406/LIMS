# Phase 77 — Work entry on its own "work note" page, with a leave-without-saving warning

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase edits files that other code calls and that have tests (`CustomerInstrumentPage.tsx`, `Layout.tsx`, `App.tsx`),
and a mistake would fail silently: a technician loses what he typed, and nobody sees it. The hard part is Task 1:
warning on the browser/phone **Back** button while the app uses `BrowserRouter`, where React Router's own
`useBlocker` does not work. **If Task 1 cannot be proven with a test, STOP and report. Do not build around it.**

## Context for a fresh session
Governing files: `docs/completed/PHASE_68B_PROMPT_INSTRUMENT_LOG.md`, `docs/completed/PHASE_68D_PROMPT_INSTRUMENT_RECORD_CHANGES.md`
(rulings R14, R17, R20–R23), `docs/completed/PHASE_68D_RESULT.md`. Previous phase: `docs/completed/PHASE_75_RESULT.md`.

Verified facts (planner read these on 2026-11-10; re-check before relying on them):
- The app uses `BrowserRouter` (`src/App.tsx:2`, `src/App.tsx:191`), not a data router. `react-router-dom` is `^7.18.3`
  (`package.json:40`). No file in `src/` uses `useBlocker`, `unstable_usePrompt` or `beforeunload` today.
- Routes: `src/App.tsx:117` instrument page, `src/App.tsx:118` work entry Details page (`.../logs/:logId`).
- The Add form opens INLINE on the instrument page, between the History heading and the History table:
  button `src/pages/CustomerInstrumentPage.tsx:428-438`, form `:442-453`, state `adding` `:78`, message `logMessage` `:79`, `:455-459`.
- The Details page opens the same form inline for Edit: `src/pages/InstrumentLogEntryPage.tsx:127-139`; Edit button `:155`.
- The form is `src/components/customers/InstrumentLogForm.tsx` (271 lines). Only these two pages import it.
  Save logic `:95-139` (create/update, then one-file-at-a-time upload, then `onDone` with a message). Existing message
  texts at `:89`, `:99`, `:111`, `:131`, `:135`, `:137` — keep their wording.
- Field rules: `LOG_KINDS` `src/services/customerInstrumentLog.ts:12-19`, `WORK_STATUSES` `:22-26` ('' = not stated),
  `cleanLogInput` `:158`, `missingLogFields` `:172-180`.
- A stored instrument is matched to the URL key as `instrument.serialKey || serialKeyOf(instrument.serialNumber)`
  (`src/services/customerInstrumentList.ts:158`). Instrument name field is `name` (`:20`, `:51`).
  Live lists: `subscribeToCustomerInstruments` (`src/services/customerInstrumentService.ts:68`),
  `subscribeToInstrumentLog` (`src/services/customerInstrumentLogService.ts:59`).
- `Layout.tsx` holds every app-wide way to leave a page: menu `<Link>`s at `src/components/Layout.tsx:263`, `:293`,
  mobile bottom bar `<Link>` at `:386`, Sign out buttons at `:328` and `:360` (`handleLogout` `:165`). `<Outlet />` at `:376`.
- **Test trap:** `src/components/__tests__/phase68gInstrumentFormPopups.test.tsx:41-45` mocks `react-router-dom` with ONLY
  `useNavigate`, `useParams` and `Link`, mocks `InstrumentLogForm` to null (`:63`) and renders `CustomerInstrumentPage`
  (`:381`, `:407`). So `CustomerInstrumentPage` must NOT start using `useLocation`, `useSearchParams` or any other
  router hook, or that test breaks — and existing tests may not be changed.
- Repo state on 2026-11-10: branch `feature/trace-ui`; 14 modified + several untracked files from Phases 71–75, none of
  them in this phase's scope; `git worktree list` also shows `claude/phase-75-email-code-login-5aad3b` marked prunable.

The problem: a technician presses "Add work entry" and the form appears in the middle of the instrument page, mixed in
with the photos, calibration status and History rows. It is easy to get confused or press the wrong thing, and if he
leaves the page, what he typed is lost with no warning.

Owner decisions (2026-11-10, planning chat):
- **D1** Add AND Edit both move to one separate page with a "work note" layout (like writing in a paper job sheet or
  notebook — layout and parts, not a picture or background image).
- **D2** Save is two steps: "Check and save" shows a summary; nothing is written until "Save" is pressed on the summary.
  "Back to edit" returns to the form with everything kept.
- **D3** Leave warning covers: the page's own Cancel and ← Back link, the app menu and mobile bottom bar, Sign out,
  the browser/phone Back button, and refresh/close tab. No router change for the whole app.
- **D4** After saving a NEW entry → back to the instrument page, showing the message there. (Planner's choice, not yet
  stated by the owner: after saving an EDIT → back to that entry's Details page, as today.)
- **D5** Labels stay in English like the rest of the app. On phone width the form is one column.
- **D6** Branch: stay on `feature/trace-ui`. No new dependencies.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_77_PROMPT_WORK_ENTRY_PAGE.md — this file (it is the map; do not re-survey the codebase)
  - src/components/customers/InstrumentLogForm.tsx — the form being reshaped
  - src/pages/CustomerInstrumentPage.tsx:70-80, :420-460 — Add button and inline form being removed
  - src/pages/InstrumentLogEntryPage.tsx — Edit being moved out
  - src/components/Layout.tsx:157-175, :255-410 — the links and Sign out that must ask before leaving
  - src/App.tsx:110-120 — where the two new routes go
  - src/components/__tests__/phase68gInstrumentFormPopups.test.tsx:35-70 — the router mock you must not break
  - src/services/customerInstrumentLog.ts:1-40, :150-200 — field lists and cleanLogInput

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. The prunable worktree claude/phase-75-email-code-login-5aad3b: report it, do NOT
touch or prune it. Run the full test suite once now and record the counts (files / tests / failed).

## Task 1 — GATE: the leave guard (nothing else starts until this passes)
Create src/components/LeaveGuard.tsx with:
  - LeaveGuardProvider — holds "is there unsaved work, and what to ask". Works as a no-op when absent
    (a page rendered without the provider, as in tests, must not crash).
  - useLeaveGuard(dirty: boolean) — for the work note page. While dirty is true:
      * refresh / close tab: add a beforeunload listener (the browser shows its own wording; that is expected).
      * browser / phone Back: must show the in-app dialog below and keep the user on the page with the URL
        unchanged when they choose Stay; Leave goes back as normal. Because BrowserRouter cannot use useBlocker,
        you must find a way that works with BrowserRouter. One candidate (UNVERIFIED — you must prove or disprove it):
        push one extra history entry for the same URL while dirty, and on popstate show the dialog; Stay re-pushes,
        Leave goes back past it. Whatever you use must not leave a stray extra history entry behind after a normal
        Save or a clean exit, and must not fire when dirty is false.
      * returns a function requestLeave(go: () => void) the page uses for its own Cancel / ← Back.
  - useGuardedAction() — for Layout: wraps a leave action (menu link, bottom-bar link, Sign out) so that, when the
    current page is dirty, the dialog is shown first and the action runs only on Leave.
  - The dialog: one small in-app dialog (role="dialog", aria-modal="true"), not window.confirm. Title
    "Leave without saving?", text "You've written in this work note. If you leave now, it won't be saved.",
    buttons "Stay" (default focus) and "Leave". Style with the existing Tailwind classes (btn, btn-secondary, card).
Write src/components/__tests__/phase77LeaveGuard.test.tsx proving, under a real BrowserRouter in jsdom:
  (a) not dirty → no beforeunload listener, Back navigates, links navigate, no dialog;
  (b) dirty → beforeunload listener present;
  (c) dirty → history Back shows the dialog; Stay keeps the same pathname and the page mounted; Leave navigates back;
  (d) dirty → a guarded action shows the dialog; Stay does nothing; Leave runs the action;
  (e) after dirty goes back to false, the extra history entry (if any) is gone and Back behaves as in (a).
If (c) or (e) cannot be made to pass reliably, STOP here and write docs/PHASE_77_RESULT.md explaining what you tried
and why it fails. Do not continue with Tasks 2–5. Do not switch the app to createBrowserRouter.

## Task 2 — The work note form (src/components/customers/InstrumentLogForm.tsx, targeted edits)
Keep all save logic (:95-139), file rules, R20 (Performed by read-only) and message wording. Change the look and add:
  - New props: header {customerLabel, instrumentName, serialNumber} shown as a "printed" top block, and
    onDirtyChange(dirty: boolean).
  - Layout, top to bottom: heading "Work note" + "New work entry" / "Edit work entry"; the printed block (Customer,
    Instrument, Serial No. — read-only text on an underline, small caption label below); then numbered sections:
      1 "Date and type of work" — Date * as an underlined field; Type * as a row of tick boxes (one choice, built on
        radio inputs so keyboard and screen readers work); "Other" shows its name field (OTHER_LABEL_FIELD) inline.
      2 "What was done" — Description * as a textarea with ruled lines drawn with CSS (no image files).
      3 "Reference and status" — Reference No. (same placeholder as now); Work status as tick boxes Done / Pending,
        where no tick = '' (not stated) and clicking the ticked box clears it.
      4 "Attached files" — same file input, accept list, size note, "Already attached" and chosen-file list.
    Bottom: Performed by as a signature line (read-only, caption "Performed by (filled in automatically)"), and the
    buttons Cancel and "Check and save".
  - Fields are underline-style (bottom border only), labels as small captions under the line. One column below the
    sm breakpoint, as now. Tap targets at least 40 px high for phone use.
  - "Check and save" runs missingLogFields first (same error text as :99). If OK, show a summary panel in place of
    the buttons: "Save this work entry?" with Date (DD/MM/YYYY), Type, Work status, Reference No., file count,
    and buttons "Back to edit" and "Save". Only "Save" calls the existing save code. While saving, both disabled.
  - Dirty = cleanLogInput(current) differs from cleanLogInput(starting values), OR any new file is chosen.
    Report it through onDirtyChange. After a successful save, report false BEFORE onDone is called.

## Task 3 — The page (new file src/pages/InstrumentLogFormPage.tsx)
One page for both routes added in Task 4:
  - New (logs/new): load the customer (customerService.getCustomerByCode) and the stored instruments
    (subscribeToCustomerInstruments); find the one whose `serialKey || serialKeyOf(serialNumber)` equals the URL
    serialKey. Not found → plain message "Save the instrument data first to add work entries." + back link (R17).
  - Edit (logs/:logId/edit): subscribeToInstrumentLog; use the FIRST loaded value as the form's start; later
    snapshots must not refill the form while the user is typing. Missing entry → "This work entry no longer exists."
    + back link (same wording as InstrumentLogEntryPage.tsx:70).
  - Wrap the form with useLeaveGuard(dirty). Page ← Back link and Cancel go through requestLeave.
    New → back to the instrument page; Edit → back to the entry's Details page.
  - onDone: put the message in a one-time flash store (new file src/utils/flashMessage.ts: setFlash / takeFlash,
    module-level, read once then cleared), then navigate: New → instrument page; Edit → the entry's Details page.
    This is how the message travels, because CustomerInstrumentPage may not use useLocation (see test trap).

## Task 4 — Wire it in (targeted edits only)
  - src/App.tsx: add `customers/:customerCode/instruments/:serialKey/logs/new` and
    `customers/:customerCode/instruments/:serialKey/logs/:logId/edit`, both → InstrumentLogFormPage, next to :118.
    Confirm (with a test) that `logs/new` does not open the Details page.
  - src/pages/CustomerInstrumentPage.tsx: "Add work entry" stays a button with the same name and the same disabled
    rule (!item.instrument); onClick navigates to logs/new with useNavigate. Remove the `adding` state and the inline
    form. On mount, takeFlash() into logMessage. No new router hooks.
  - src/pages/InstrumentLogEntryPage.tsx: Edit navigates to logs/:logId/edit; remove the `editing` branch; on mount
    takeFlash() into message.
  - src/components/Layout.tsx: wrap the layout in LeaveGuardProvider; the Links at :263, :293, :386 and the Sign out
    buttons at :328, :360 go through useGuardedAction (prevent the default click only when the page is dirty).
Add src/pages/__tests__/phase77WorkEntryPage.test.tsx covering: Add opens the page (not inline); Check and save with a
missing field shows the error and writes nothing; summary → Back to edit keeps values and writes nothing; summary →
Save calls createInstrumentLog once and lands on the instrument page with "Work entry saved."; Edit page loads the
entry, a second snapshot does not overwrite typed text; opening and leaving without typing shows no dialog.

## Task 5 — Report
Write docs/PHASE_77_RESULT.md containing:
  1. Pre-work output (branch, worktrees with full paths, dev server command line, LIMS-New-Backup check).
  2. Test counts before and after (files / tests / failed), and the names of the new test files.
  3. How browser Back is caught, in plain words, and any limit found (for example a browser that ignores it).
  4. git status and git diff --stat for this phase's files only, set apart from the pre-existing Phase 71–75 changes.
  5. `npx tsc --noEmit` and `npm run build` results.
  6. Anything in this prompt that turned out to be wrong.
  7. The owner's manual check list (copy "Done when" below) — leave the boxes for the owner.

## Constraints
  - Touch ONLY: src/components/LeaveGuard.tsx (new), src/utils/flashMessage.ts (new),
    src/pages/InstrumentLogFormPage.tsx (new), src/components/customers/InstrumentLogForm.tsx,
    src/pages/CustomerInstrumentPage.tsx, src/pages/InstrumentLogEntryPage.tsx, src/App.tsx,
    src/components/Layout.tsx, the two new test files, docs/PHASE_77_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT switch to createBrowserRouter / RouterProvider.
  - Do NOT change services, types, Firestore data, firestore.rules, field names, field rules (R14) or Performed by (R20).
  - Do NOT touch the instrument Edit form, photos, Calibration status, the History table, or delete actions (R22/R23).
  - Do NOT touch the 14 pre-existing modified files or the prunable worktree. Do NOT commit or push.
  - Targeted edits only; do not rewrite working files.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner checks, on a computer and on a phone, with `npm run dev`:
1. On an instrument page, "Add work entry" opens a separate page that looks like a work note; nothing appears mixed
   into the History list any more.
2. "Check and save" with an empty Type or Description shows "Please fill in: …" and saves nothing.
3. "Check and save" with all required fields shows the summary. "Back to edit" keeps everything and saves nothing.
   "Save" returns to the instrument page with "Work entry saved." and the new row in History.
4. Type something, then try to leave each way — Cancel, ← Back, the app menu, the phone bottom bar, Sign out, the
   browser/phone Back button, refresh. Every way warns. "Stay" keeps what was typed.
5. Open the page and leave without typing anything: no warning.
6. On an entry's Details page, "Edit" opens the same work note page with the entry filled in; points 2–5 hold; Save
   returns to the Details page with the change shown.
7. docs/PHASE_77_RESULT.md shows 0 failed tests and the test count went up, not down.
