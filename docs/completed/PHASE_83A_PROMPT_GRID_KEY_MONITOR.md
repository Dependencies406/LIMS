# Phase 83A — key monitor for the Record grid (diagnosis only, no fix)

## Model and effort
**Claude Opus 5.5 · Effort: High**
A small, temporary, read-only addition to `RecordingGrid.tsx`, which has three callers and many tests. The work is
simple; the risk is changing typing behaviour by accident. The monitor must only listen: it never calls
`preventDefault` / `stopPropagation`, never writes to the sheet, and does nothing at all unless the page URL carries
`keylog=1`.
STOP, do not work around, if: the in-cell editor node is not `.treb-overlay-editor`; `sheetRef` does not hold the
live sheet after mount; or adding the monitor needs any change to an existing test.

## Context for a fresh session
Series status: `docs/PHASE_82_STATUS.md` (rulings M1-M8, Phase 82 closed; rulings M9-M11 for 83 added 2026-11-16).
Phase 82 RESULT: `docs/completed/PHASE_82_RESULT.md` (last counts: 297 files / 5295 tests).

Owner rulings for 83 (M6, M9-M11):
- On iPhone, iPad, Android phone and Android tablet, with the on-screen keyboard and with a physical keyboard, Enter /
  Tab confirms the typed value but the selected cell does not move. On the PC it moves (Enter -> next row, Tab -> next
  column).
- Technicians start typing with ONE tap on the cell.
- The cause is not known. 83A only shows what keys/events the grid receives on a real device; 83B fixes it and removes
  the monitor. The owner tests by running the dev server on his PC and opening it from the devices over the same Wi-Fi.

Facts read by the planner (TREB 38.6.2 source in `node_modules/@trebco/treb`, 2026-11-16):
- `treb-grid/src/util/ua.ts:39-49` — `is_mobile` = `/iPad|iPhone/` or `/android|samsung/i` in the userAgent. An iPad
  usually reports "Macintosh", so it takes the desktop path — yet the owner sees the fault on iPad too.
- `treb-grid/src/types/grid.ts:1880-1885` — `Focus()` focuses the container on `is_mobile`, the editor otherwise.
- `grid.ts:7335-7336` — the container's own keydown listener is commented out; the only key listener is on the
  editor node -> `OverlayKeyDown` (`grid.ts:5110`).
- `grid.ts:5120-5160` — while editing, `HandleKeyDown` (`editors/overlay_editor.ts:425`) returns `'commit'` for
  Enter/Tab (`overlay_editor.ts:452-454`); the value is written, then the same function goes on to the move:
  Tab `grid.ts:5363`, Enter `grid.ts:5369`.
- `editors/overlay_editor.ts:132` — the editor node is `.treb-overlay-editor`; `:139` TREB sets its `inputMode` to
  `'none'`; Phase 58A sets it back (`RecordingGrid.tsx:675-709`, call at `:1100`).
- `RecordingGrid.tsx:869` component, `:871` `containerRef`, `:872` `sheetRef`, `:972` mount effect, `:990`
  `CreateSpreadsheet` (`formula_bar: false`, `in_cell_editor: !isReadOnly` at `:1000`), `:1161` cleanup,
  `:1616` the single `<div ref={containerRef} …/>` returned.
- No code in `src/` reads a `keylog` URL parameter today (grep, 2026-11-16).
Unverified — Claude Code must confirm before relying on it: that the editor node sits inside the grid container.
The monitor below listens on `document` so this does not matter, but report what you find.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_83A_PROMPT_GRID_KEY_MONITOR.md — this file
  - src/modules/recorder/components/RecordingGrid.tsx — lines 869-875, 972-1010, 1095-1125, 1161-1175, 1610-1622 only
  - src/modules/recorder/components/__tests__/phase58aTabletKeyboard.test.tsx — the fake-TREB pattern to copy
Do NOT re-survey TREB or the rest of the app; the facts you need are in "Context" above.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New on this PC. Never move work to GitHub or any cloud copy.
Do not commit, and do not ask the owner to commit. The working folder holds uncommitted Phase 80E and Phase 82
code: leave it exactly as it is.

## Task 1 — Baseline and facts (nothing else starts until this is reported)
  a. Run `npm test`; record files / tests / failed and the exit code. If it exits 1 with 0 failed tests and a
     `[vitest-worker]: Timeout calling "onTaskUpdate"` message, record that, run it once more, and use the second
     run. Do not change vite.config.ts.
  b. Confirm, quoting the line: `.treb-overlay-editor` (overlay_editor.ts:132), `sheetRef` (RecordingGrid.tsx:872),
     and whether the editor node is inside the container passed to CreateSpreadsheet.

## Task 2 — The monitor component (new file)
Create src/modules/recorder/components/GridKeyMonitor.tsx. Props: the grid container element and a function that
returns the live sheet (or null). While mounted it:
  1. Adds listeners on `document`, CAPTURE phase, for: keydown, keyup, beforeinput, input, compositionstart,
     compositionend, focusin. Never call preventDefault or stopPropagation. Remove them all on unmount.
  2. For each event appends one line:
       time (ms since monitor start) · event type · key · code · keyCode · isComposing ·
       inputType and data (beforeinput/input only) · focus = "editor" if document.activeElement is
       `.treb-overlay-editor`, "grid" if it is the container, else its tagName ·
       cell = sheet.GetSelection(false) at that moment (or "-").
  3. For a keydown whose key is Enter or Tab, adds one more line 150 ms later: "after <key>: cell = <selection>".
  4. First line, once: the userAgent, `navigator.maxTouchPoints`, and whether TREB's mobile test matches
     (the same two regexes as ua.ts:39-49, written out in this file — do not import TREB internals).
  5. Shows the last 20 lines in a box: position fixed, top of the screen, full width, max height 35 % of the screen,
     scrolls inside, small monospace text, light background, high z-index, `pointer-events: none` so taps reach the
     grid underneath. Plain Tailwind/inline style; no new dependency.

## Task 3 — Hook it into RecordingGrid (targeted edit)
In RecordingGrid.tsx only:
  - Read once at mount: show the monitor only if `new URLSearchParams(window.location.search).get('keylog') === '1'`.
  - Return `<>` the existing div unchanged `{showMonitor && <GridKeyMonitor … />}</>`. Nothing else in the file
    changes. Without `keylog=1` the rendered output must be identical to today's.

## Task 4 — Tests (new file only)
Create src/modules/recorder/components/__tests__/phase83aKeyMonitor.test.tsx (jsdom, own minimal fake TREB copied
from phase58aTabletKeyboard.test.tsx). Cases:
  a. No `keylog` in the URL -> no monitor element rendered.
  b. `?keylog=1` (window.history.replaceState) -> monitor rendered; a keydown Enter dispatched on a
     `.treb-overlay-editor` node produces a line containing "keydown", "Enter" and "focus" ; after 150 ms
     (fake timers) an "after Enter" line exists.
  c. The dispatched event's `defaultPrevented` is false.
  d. After unmount, dispatching keydown adds no line and throws nothing.
Mutation check: make the monitor ignore the URL (always shown) -> case a must fail; restore and say so.
Then: npm test · npx tsc --noEmit · npm run build.

## Task 5 — Report
Write docs/PHASE_83A_RESULT.md containing:
  - pre-work output (full paths, branch, worktrees, node processes)
  - Task 1 a/b with quoted lines, and whether the editor node is inside the container
  - test counts before and after (files / tests / failed, exit code), tsc and build exit codes
  - mutation check result
  - `git status --short` before and after, and the list of files this phase touched
  - any fact in this prompt found wrong
  - the exact text one monitor line looks like (copied from a test run)

## Constraints
  - Touch ONLY: RecordingGrid.tsx (Task 3 edit), the new GridKeyMonitor.tsx, the new phase83aKeyMonitor.test.tsx,
    docs/PHASE_83A_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT patch or upgrade TREB or Handsontable.
  - Do NOT try to fix Enter/Tab. That is Phase 83B.
  - Do NOT deploy, commit, push, or touch Phase 80E files.
  - The monitor must never write to the sheet, the record, Firestore or localStorage.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
On the PC:
1. Run `npm run dev -- --host`. Open a test Record as usual, then add `?keylog=1` to the end of the address
   (the Record address is `…/jobs/<job>/items/<item>/record`, App.tsx:115, so it has no `?` yet) and reload. A box appears at the top. Tap/click a cell, type `12`, press Enter, then Tab: lines appear for each key,
   including an "after Enter" and an "after Tab" line.
2. Remove `?keylog=1` and reload: no box, and typing works exactly as before.

On the devices (same Wi-Fi as the PC):
3. The dev server window shows a "Network:" address such as `http://192.168.x.x:5173`. On each of iPhone, iPad,
   Android phone, Android tablet open that address, sign in, open the same test Record, add `?keylog=1`, reload.
4. Tap one input cell, type `12`, press Enter; tap another, type `12`, press Tab. Do it once with the on-screen
   keyboard and once with the attached keyboard. Take a photo/screenshot of the box after each, and send them to
   the planner with the RESULT file.
(If Windows asks about the firewall the first time, allow it for Private networks. Over this address some "copy"
buttons elsewhere in the app do not work; only the Record grid is being tested.)
