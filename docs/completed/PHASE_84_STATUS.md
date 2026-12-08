# Mobile UX series status — Phase 84 CLOSED (2026-11-16, owner: passed on the Android phone); nothing open

Series: make LIMS easier to use on phones and tablets. Opened from a planning chat on 2026-11-15.
This file was `PHASE_83A_STATUS.md`; renamed when Phase 84 started (chat "เริ่มเฟส 84 ในแชทนี้", 2026-11-16).
**Planner: read `docs/reference/PROJECT_INSTRUCTION.md` first and follow it exactly.**
The template validation series is paused separately: see `docs/PHASE_80D_STATUS.md` (80E parked; 81 is reserved there).

| Phase | Work | State |
|---|---|---|
| 82 | Record grid shows only the record's rows and the template's columns; box as tall as its rows. | Built 2026-11-15; correction 1 (shrink) built 2026-11-16; **owner PC check FAILED twice**. Correction 2 (fit box) built and owner-checked 2026-11-16. **CLOSED 2026-11-16**; prompt, corrections and RESULT in `docs/completed/`. |
| 83A | Temporary key monitor on the Record grid (`?keylog=1`) to see what the devices send for Enter / Tab. No fix. | Built 2026-11-16; planner VERIFY passed. **CLOSED 2026-11-16** — owner: passed, no further device tests. Prompt and RESULT in `docs/completed/`. Monitor code still in the app (shows only with `?keylog=1`). |
| 83B | The fix: Enter -> next row, Tab -> next column on phones / tablets; removes the 83A monitor. | Owner (2026-11-16): Enter/Tab works on the Android tablet with today's code; no fix phase now. Removing the 83A monitor: owner to decide. |
| 84 | Job > Items tab on a phone: heading "Item Details" and the item title "Item N" squeezed (text one letter per line / covered by a button). | Built 2026-11-16 (Sonnet 5.5 · High); planner VERIFY passed; owner phone check passed. **CLOSED 2026-11-16**. Prompt and RESULT in `docs/completed/`. Not committed, not deployed. |

## Owner rulings (2026-11-15)
- **M1** The grid shows only the record's rows and the template's columns, on every device (PC too). Nothing outside
  can be typed into.
- **M2** Rows are added only with + Add Row. Enter on the last row stays on that row (no automatic new row).
- **M3** The grid box shrinks to its rows (no blank space under the last row). Planner's reading, agreed with the five
  statements: up to today's 500 px, beyond that it scrolls inside.
- **M4** The Summary tab is trimmed too.
- **M5** The six existing grid test files may change in two ways only: fake sheets gain the TREB methods the trim
  calls; the five "no DeleteRows" assertions are adjusted to ignore the mount-time trim.
- **M6** (83) Enter -> next row, Tab -> next column, as on the PC. Seen on iPhone, iPad, Android phone and Android
  tablet, with both the on-screen keyboard and a physical keyboard. The owner's devices have a Tab key.
  Today: Enter / Tab confirms the value but the cell does not move.
- **M7** (84) Other screens are in scope of the series; the first one named is the equipment list inside a Job.
- **M8** 80E stays paused; mobile work starts now. The 80E report code is still uncommitted in the working folder,
  so a hosting deploy would ship it (P1 in `PHASE_80D_STATUS.md`). Phase 82 needs no deploy (checked on the PC).
  83 and 84 need real devices: settle how the app reaches the phone BEFORE writing their prompts.

## Owner rulings for 84 (2026-11-16, planner INTERROGATE in the chat "เริ่มเฟส 84 ในแชทนี้")
- Owner's evidence: two screenshots, Android phone, Chrome, portrait, live site scs-lims.web.app. (1) "Item Details *"
  drawn one letter per line in Cards and Table view; (2) Cards view: "Item 1" squeezed, the Excel button on top of it.
- Planner reading (JobModal.tsx, 4cf4cb4, file has no uncommitted change): section header row :3052 does not wrap and
  its button group :3063 is shrink-0; card title button :3118 is `flex-1` (basis 0) beside six shrink-0 buttons.
  Which commit the live site was deployed from is NOT known.
- **M12** Layout option "ก": on a narrow screen the heading / item title takes the first line and the buttons go to
  the line below; PC unchanged. No "⋯" menu.
- **M13** The translucent sticky top bar (content faintly visible behind "Back to jobs") is not a problem; not in 84,
  no phase planned.
- **M14** Hand check on the owner's Android phone only; no iOS device is available to him now.
- Agreed scope: className of JobModal.tsx :3052 and :3118 + one new test. Not doing: Table columns, other tabs, other
  screens, the sticky bar, deploy.

## Owner rulings for 83 (2026-11-16)
- **M9** Devices reach the app by the dev server on the PC (`npm run dev -- --host`) over the same Wi-Fi; no deploy
  (80E and 82 code stay uncommitted). All four devices are on the same Wi-Fi as the PC.
- **M10** Technicians start typing with one tap on the cell.
- **M11** 83 is split: 83A key monitor (diagnosis), then 83B fix. Planner note: an iPad usually reports "Macintosh",
  so it takes TREB's desktop path (ua.ts:39-49) yet still fails — `is_mobile` alone does not explain the fault.

## Phase 82 — planner VERIFY (2026-11-16)
- Pre-work reported: `feature/trace-ui` 4cf4cb4, two worktrees (phase-75 untouched), nothing from LIMS-New-Backup, no dev
  server running. BEFORE count taken with `npx vitest run --testTimeout=30000`, not `npm test` (same tests).
- Tests 296 / 5278 -> 297 / 5289 (+11, all in the new `phase82GridTrim.test.tsx`), 0 failed; tsc and build exit 0;
  mutation check done (row trim off -> test a fails).
- Scope checked by the planner with `git diff` on the real folder: 4 source files (RecordingGrid.tsx +127/-12; one
  className line in each of the 3 callers), the 6 existing test files, 1 new test file. Nothing else.
- M5 kept: the six fakes gained `DeleteColumns` and `SerializeDocument` (both called by the trim); only the five named
  assertions changed, each to "no DeleteRows that starts inside the record". No other existing test line changed.
- **Planner error:** the prompt's anchor `grid.ts:6663-6670` is the Shift+arrow branch. The plain move (arrow / Enter /
  Tab) is clamped at `grid.ts:6747-6756` (re-read by the planner 2026-11-16). M2 is not affected.
- Not provable by tests (jsdom cannot run TREB) — the owner's checks decide: the trimmed grid on screen, + Add Row,
  the box height (measured from TREB's `.treb-grid` / `.treb-top-header` / `.treb-contents` nodes), Ctrl+Z.
- Known limits, as built: (1) the box height is measured after mount, + Add Row and Delete row only; switching to the
  Summary tab does not re-measure, so a Summary shorter than Sheet 1 has space under it and a taller one scrolls.
  (2) After Ctrl+Z undoes an + Add Row the height is not re-measured.
- Found, older than Phase 82, not changed: pressing Ctrl+Z many times right after opening a record (up to 15) reaches
  TREB's first snapshot, an empty 30 x 20 sheet with none of the record's values. TREB has no public way to clear its
  undo history. Whether the emptied grid then reaches the saved draft is NOT known.

## Phase 82 — owner check failed (2026-11-16)
- Owner: a 5-row Force record still shows many blank rows below the record; box full height.
- Cause (planner, TREB source): `SerializeDocument()` defaults to `shrink: true` (embedded-spreadsheet.ts:4404-4408),
  which reports the used area + 2 rows / + 1 column, not the sheet size (sheet.ts:2756-2768). The trim therefore cut
  2 rows instead of 23. The test fakes returned 30 x 20 regardless, so all tests stayed green.
- Planner miss: VERIFY checked the diff and the RESULT's source citations but not the default argument of the call.

## Phase 82 — correction 1 verified, owner check failed again (2026-11-16)
- Correction 1 RESULT read: cause confirmed, one-argument change, 297 / 5290 green, tsc/build 0, mutation done.
  Its finding that shrink reports used rows + 1 (not + 2) corrects my prompt; it does not change the fix.
- Owner: same picture after the fix. Planner inspected the live page in the owner's Chrome (localhost:5173):
  Data Record 19 x 54, Summary 19 x 2 after mount. TREB pads rows/columns to fill a box larger than the sheet
  (base_layout.ts:2312-2329) and drawing then creates those cells, so the trim is undone by the 500 px box.
  A 230 px box kept 8 rows. Also: the RESULT's height measurement counts the frozen header rows twice.
- Correction 2: size the box from the sheet's own row heights / column widths before TREB lays out.
  Consequence to tell the owner: with few columns, and on the Summary tab, the box is narrower than the page.

## Phase 82 — correction 2: owner check of rows PASSED; RESULT incomplete (2026-11-16)
- Owner (2026-11-16): the rows now behave as in "Done when". Raised: the last column shown is "Dist. factor u_lin",
  not "Reported U (%)".
- Planner, live page (localhost:5173, Force ISO 7500-1 Rev.3 v2 record): the sheet has 54 columns = the template's 54,
  in template order. "Reported U (%)" (REPU) is column 39 of 54; 15 helper columns (B20 ... YLIN) follow it, YLIN last.
  Phase 82 neither drops nor reorders columns. Not a Phase 82 defect; column order is a template matter (owner to decide).
  Summary sheet 7 x 2 (trimmed). 17-row record: box capped at 500 px and scrolls, as designed.
- RESULT "Correction 2" stops after F2 (gate + plan): no tests run, counts, tsc, build, mutation or git status written.
  Tests k, l, l2, m, n exist in phase82GridTrim.test.tsx; no MUTATION marker left in RecordingGrid.tsx.
  Phase 82 stays open until Tasks 4-5 of PHASE_82_CORRECTION_FIT_BOX.md are reported.

## Phase 82 — correction 2 RESULT verified, phase CLOSED (2026-11-16)
- RESULT "Correction 2 — fit box" (F1-F8) now complete, written 2026-11-16 10:55 (+07). Every item Task 5 asked for is
  there: pre-work, gate quotes, 13 failed -> 17 passed, 297 / 5290 -> 297 / 5295 (+5 = k, l, l2, m, n), tsc 0,
  build 0, mutation (fixed 500 px -> k fails, restored), `git status --short` = the same 4 files, prompt facts wrong.
- Planner errors (my prompt), all reported in F7: `'view-change'` is zoom, a tab switch is `selection` with
  `reason: 'sheet-change'`; cells are created by `CellData` -> `EnsureCell`, not `GetCell(…, true)`; padding block
  is base_layout.ts:2316-2334; TREB's header size is part of the padding test (Summary 60 x 25 px).
- Open, not a Phase 82 defect: full `npm test` exits 1 with 0 failed tests because Vitest reports
  `[vitest-worker]: Timeout calling "onTaskUpdate"` (no test named; recorder area alone exits 0). Cause not proven.
  Watch whether it appears again in the next full run.
- Owner (2026-11-16): the column order ("Reported U (%)" not last) is accepted — closed, no change.
- Not re-run by the planner: the tests, tsc and build (the docs folder only is connected to this chat).

## Planner facts for 83 (read 2026-11-15, TREB 38.6.2 source in node_modules; not device-tested)
- TREB has no key handling of its own for phones: Enter / Tab go through one keydown listener on the in-cell editor
  node (`treb-grid/src/types/grid.ts:7336` -> `OverlayKeyDown`; Tab :5363, Enter :5369; commit in
  `treb-grid/src/editors/overlay_editor.ts:452-454`).
- On `is_mobile`, `Focus()` focuses the container, not the editor (`grid.ts:1880-1885`); the container's own keydown
  listener is commented out (:7335). Whether this is why the cell does not move is NOT known.

## Phase 83A — planner VERIFY (2026-11-16)
- Pre-work reported: `feature/trace-ui` 4cf4cb4; two worktrees (phase-75 untouched); dev server (plain `npm run dev`)
  serves C:\Users\seela\Desktop\LIMS-New; nothing runs from LIMS-New-Backup.
- Tests 297 / 5295 (1 failed: phase80dPlatformValidationField "Task 2d", passes alone and in the after-run) ->
  298 / 5301, 0 failed, exit 0 (+6 = new phase83aKeyMonitor.test.tsx). tsc 0, build 0. Mutation done (a, a2 fail).
  New flaky test under full-suite load: phase80dPlatformValidationField Task 2d (not onTaskUpdate). Watch it.
- Scope checked by the planner on the real folder: files changed after 11:15 (+07) = RecordingGrid.tsx,
  GridKeyMonitor.tsx (new), phase83aKeyMonitor.test.tsx (new). No existing test file changed. RecordingGrid edit =
  useState import, GridKeyMonitor import, `showMonitor` (:874-877), fragment return (:1620-1627). Monitor uses
  document capture listeners only; no preventDefault/stopPropagation/storage/sheet writes (grep).
- **Planner errors (my prompt):** (1) "grid = the container" — on mobile TREB focuses its own inner `.treb-grid` div
  (grid.ts:1592-1593, :1663), not the RecordingGrid div; owner ruled a separate `treb-grid` label. (2) A container
  element prop would be null at first render; Claude Code passed `getContainer()` instead — correct.
- RESULT's "App.tsx:115 is wrong, it is :114" is itself wrong: planner grep 2026-11-16 shows the route at App.tsx:115.
- Device test: PowerShell's `npm` drops `--`; start with `npm.cmd run dev -- --host` (RESULT, not yet seen by planner).

## Phase 83A — owner device check, first photos (2026-11-16 13:00)
- PC (Chrome, `?keylog=1`): box shown; typed 1, 2 then Tab -> `after Tab: cell = E4` (from D4). Monitor works on PC.
- Android tablet (Chrome, http://192.168.68.108:5173, Std Run 1 column): photo 2 typing `12` in row 1 with the
  on-screen keyboard; photo 3 the selection is on row 2 (moved down); photo 4 after Tab on the physical keyboard the
  selection is on UUC Run 2 row 2 (moved right). So on this device, with today's working-folder code (incl. Phase 82),
  Enter and Tab MOVE. The monitor box is not visible in the tablet photos (address bar cut off; `?keylog=1` not seen).
- Not known yet: which keyboard pressed Enter in photo 3; iPhone, iPad, Android phone; whether the original fault
  (M6) was seen on the live site (code without Phase 82) rather than this build.
- Android tablet with the box (13:03): `maxTouchPoints=5 · TREB mobile=true`. Three Enters on empty cells (no input
  events, keyCode 13, code=Enter; Shift has code=ShiftLeft -> likely the physical keyboard): D3->D4, D4->D5, D5->D6,
  each moved. After every Enter, focus goes editor -> `treb-grid` (TREB's mobile Focus(), grid.ts:1880-1881); the
  next `focusin editor` comes ~1.2 s later (a tap? not known). The container has no keydown listener (grid.ts:7335),
  so a key pressed while focus is on `treb-grid` would reach no TREB handler — planner hypothesis, NOT proven.
  Asked the owner for the real flow: tap once, type, Enter, type the next value WITHOUT tapping, Enter.

## Phase 83A — CLOSED (2026-11-16 13:04)
- Owner: "passed, enough testing". No test of iPhone / iPad / Android phone, nor of the type-without-tapping flow.
  The hypothesis above stays unproven; if the fault is reported again, start from it.
- The 83A monitor (GridKeyMonitor.tsx + 3 lines in RecordingGrid.tsx + its test) is still in the working folder,
  uncommitted; it appears only with `?keylog=1`. Removal not yet decided by the owner.

## Phase 84 — planner VERIFY (2026-11-16)
- Pre-work reported: `feature/trace-ui` 4cf4cb4; two worktrees (phase-75 untouched); dev server (vite --host, PID 19476)
  from C:\Users\seela\Desktop\LIMS-New\node_modules; nothing from LIMS-New-Backup.
- Tests 298 / 5301 (1 failed = the known flaky phase80dPlatformValidationField "Task 2d", 19/19 alone) ->
  299 / 5304, 0 failed (+3 = new phase84JobItemsMobile.test.tsx a, b, c). tsc 0, build 0. Mutation done both ways.
- Gate: built CSS order `.flex-1` 12381 < `.basis-full` 12528 < `.sm\:basis-0` 67795 (inside @media min-width:640px).
- Scope checked by the planner on the real folder: `git diff -- src/components/JobModal.tsx` = exactly the 2 lines
  (:3052 flex-row -> flex-wrap; :3118 + `basis-full sm:basis-0`). Mocks in the new test identical to
  JobModal.phase50h3.test.tsx (diff). No existing test changed. `git status --short` 144 -> 148 = JobModal.tsx, new
  test, RESULT, and `docs/reference/PROJECT_INSTRUCTION.md` (modified 13:44 +07, after the RESULT; "Checks" section
  dated owner decision 2026-11-16 — not Phase 84 work by its content; author not proven by the planner).
- **Planner error (my prompt):** "copy the `savedJob` fixture unchanged" — its item has only id / name / serialNumber,
  and the Items tab throws on `.trim()` of undefined fields. Claude Code gave the item every text field as '' inside the
  new test only and reported it (RESULT section 7) instead of stopping; accepted, nothing else affected.
- Open, not a Phase 84 defect, unverified: the same crash would hit a real Job whose stored item lacks a text field
  (JobModal load fills only unit / calibrationDate / assetTag / certificateNumber, :551-563). Real items are created
  by the form with all fields; legacy data not checked.
- Owner hand check (2026-11-16 14:03, Android phone, dev server): passed. Photo shows Cards view: "Item Details *" on one
  line, Cards / Table / + below; "Item 1", "Item 2" readable with their buttons on the line below. Table view and PC
  covered by the owner's word, not by a photo.

