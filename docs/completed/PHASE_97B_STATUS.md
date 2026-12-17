# Phase 96 series status — Follow-up "All calibrated" tab (then: Export review of every module)

**State (2026-12-11):** INTERROGATE done in the planner chat (owner choices, 13:30-14:1x): rulings O1-O11 are
listed in docs/PHASE_96_PROMPT_CALIBRATED_INSTRUMENTS_TAB.md ("Owner rulings"). Planner pre-work (read only):
feature/trace-ui 53b74df; `git status --short` 41 before the prompt, 43 with it and this file; worktrees main +
phase-75-email-code-login (prunable, left alone); dev server folder not visible from the planner shell.
Baseline check (files outside docs/ newer than docs/completed/PHASE_95E_CORRECTION_RESULT.md): empty.
Prompt written: `docs/PHASE_96_PROMPT_CALIBRATED_INSTRUMENTS_TAB.md` (Claude Opus 5.5 · High; LF).

**Open items carried in:** series 95 STATUS (docs/PHASE_95E_STATUS.md) still in docs/ — owner decides when to
commit series 95 and move that file; open point 14 (first real Save import on the live site) stays there.

**Next phase in this series (not started):** review the Export buttons of every module (Customers CSV,
Jobs CSV + summary, Equipment CSV, Usage log CSV/PDF, Staff logs, Document Index Excel) and the new
"All calibrated" tab's Export (O8). INTERROGATE in a new chat.

**Phase 96 planner VERIFY PASSED (2026-12-11 14:2x-14:4x, on disk + Chrome, read only):**
RESULT `docs/PHASE_96_RESULT.md` md5 a82aac1b8788db29cd8fc2a26c1c51ba = the owner upload. HEAD 53b74df, feature/trace-ui;
`git status --short` 55. Files outside docs/ newer than the prompt: exactly the 6 edited (customerEquipmentHistory,
CustomerFollowUpPage, CustomersPage, CustomerDetailPage, CustomerInstrumentPage, customerPortalService) + 5 new
(calibratedInstrumentsView, OpenJobBadge, CalibratedInstrumentsTab, the two phase96 tests). instrumentPick.ts,
MasterListsManagementModal.tsx and every tracked test: no diff. Task 4 diffs one line each. No .skip/.only, no
window.alert/confirm/prompt, no CR. Gate order by mtime: customerEquipmentHistory.ts 14:07:26 < gate run 14:08:05 <
calibratedInstrumentsView.ts 14:08:52. Final counts reported (355 / 6498 / 0, tsc 0, build 0), not re-run by the planner.
Planner Chrome check (dev server http://localhost:5173, owner's Chrome, nothing saved): Follow-up opens on
"Due / overdue (1)" (aria-selected, also on revisit); "All calibrated (104)" has the 14 O5 headers in order; default
calibration date newest first; Calibration date / Next due headers sort and reverse (asc/desc checked over all rows);
2 no-date rows always last; unlinked rows show the note; search "732721" -> 2 rows; type Extensometer -> 1; customer
CM-26043 -> 5 rows all CM-26043; due 2027-04..2027-06 -> 44 rows all in range; due 2027-01..03 -> 0 rows (empty
message); Clear resets all 5 inputs and 104 rows. No console errors. Completed-only effect: live site (old code)
Instruments card Total 311 / Overdue 1 / Due 0 / Not due 57; dev (new) 309 / 1 / 0 / 55 — the 2 dropped are the dated
items of the only open job, SCS-CAL-26035 (Halt). Badge: no live case (no Completed instrument sits in an open job);
covered by the phase96 tests only.
Planner errors found by Claude Code: "(prunable)" came from the planner's shell (the Windows worktree path does not
exist there), not from git on the owner's PC; CustomersPage Follow-up button is :213-218, not :212-217.
**Open items:** (a) customerPortalService.ts toJob comment still cites customerEquipmentHistory.ts:149-198 (stale);
(b) SCS-CAL-26035 (Halt, Pandora production Lamphun, created 11/12/2026) holds what looks like test data in the live
database (serials AAA222 / dsadsadasd / AADDD, cert nos test-001 / SSSEE / AAA123) — owner decides.

**Phase 96 CLOSED 2026-12-11 14:29 by the owner ("ปิดเลย").** Prompt and RESULT moved to docs/completed/ (md5 before =
after: prompt 2ceb6845cb1bdcb6a1578c9139adbf55, RESULT a82aac1b8788db29cd8fc2a26c1c51ba). Not committed (owner's timing);
hosting NOT deployed (batched at the end of the series, agreement 5). Open items (a) and (b) above stay open.

**Earlier next step (done):** owner opens a NEW chat in this Project and starts the Export review of every module (the
next phase of this series, INTERROGATE first).

## Phase 97A — Excel export for Customers and Jobs (2026-12-11, chat "เริ่มเฟส Export")
INTERROGATE done: owner choices P1-P9 (listed in the prompt, "Owner rulings for 97A"); the Export review is split
into 97A (shared list-workbook builder + Customers + Jobs with Jobs / Items / Summary sheets) and 97B (Follow-up
"All calibrated" tab Export + Staff logs as Excel). Equipment Control, Usage log, Datasheet and Document Index
exports are left as they are (P2). Planner pre-work (read only): feature/trace-ui 53b74df; `git status --short`
55 before the prompt; worktrees main + phase-75 (left alone); dev server folder not visible from the planner shell.
Prompt written: `docs/PHASE_97A_PROMPT_EXCEL_LIST_EXPORT.md` (Claude Opus 5.5 · High; 229 lines, LF,
md5 83578f4420c397ed0f33535fb21e3833).
Found and left alone (owner's call later): exportService.ts functions exportEquipmentToCSV, exportJobDetailsToCSV,
exportToJSON have no callers; after 97A the customer / job / summary functions there also stop being called.

**97A planner VERIFY PASSED (2026-12-11 15:3x-15:4x, on disk + Chrome):**
RESULT `docs/PHASE_97A_RESULT.md` md5 aee467098d78ba2525601efa3ae8732b = the owner upload. HEAD 53b74df, feature/trace-ui;
`git status --short` 60. Files outside docs/ newer than the prompt: exactly CustomersPage.tsx, JobsPage.tsx, the 4 new
files in src/services/listExport/ and phase97aListExport.test.ts (12 tests; no .skip/.only, no CR, no alert/confirm).
exportService.ts, documentIndexExcelExportService.ts, jobDashboardStats.ts, jobTatStats.ts, JobDashboardView.tsx,
CustomerListView.tsx not newer than the prompt. jobsWorkbook.ts calls no compute function (Summary fed from inputs);
JobsPage computes dashboard / tat with the Overview's calls on ALL jobs. Gate order by mtime as reported (gate 15:09:54
before downloadWorkbook.ts 15:10:04). Final counts reported 356 / 6510 / 0, tsc 0, build 0 (not re-run by the planner).
Planner Chrome check (dev server, owner's Chrome): Customers (271 customers, counts loaded) -> Export Excel -> toast
"Customers exported to Excel", no console error (clicked twice: the first click was before console tracking started,
so the owner's Downloads has two Customers files); Jobs (List tab, Overview not opened yet = export starts the load)
-> toast "Jobs exported to Excel", no console error; Overview opened afterwards loads normally. Overview numbers for
the owner's comparison: Jobs counted 50, Instrument items 148, Unique instruments 61, Void/Superseded 0; status
Completed 49, Halt 1; TAT average 12 days (2 jobs), on time 0 of 3. Jobs tab set back to "Jobs".
Accepted deviations / notes from the RESULT §7: Customers counts blank while jobs are loading (owner ruled "keep it"
during the run); Summary "Totals" heading and an always-present Later row; Items "Equipment type" goes by type id
only, so an item with no id is "Type not set" in Items but grouped by name in the Summary (owner to decide).
Seen, not caused by 97A: Overview "Jobs per staff member" shows one raw uid (xBSZKEoWLzWdFLqnUwTcLQdXWQ03) — an
assigned-staff value that matches no user; the Jobs sheet / Summary will show the same raw value.

Owner Excel check (Done-when 4, 2026-12-11): "ถูกต้องทั้งหมด" — Thai text, sheets and Summary numbers correct.
Owner ruling Q1 (97A VERIFY): Items "Equipment type" stays by type id only ("Type not set" when no id); no correction.

**Phase 97A CLOSED 2026-12-11 by the owner ("ปิดเลย").** Prompt and RESULT moved to docs/completed/ (md5 before = after:
prompt 83578f4420c397ed0f33535fb21e3833, RESULT aee467098d78ba2525601efa3ae8732b); this file renamed from
PHASE_96_STATUS.md. Not committed (owner's timing); hosting NOT deployed (batched at the end of the series).
Open items carried: 96 (a) stale comment in customerPortalService.ts, 96 (b) test data in SCS-CAL-26035;
exportService.ts functions no longer called (owner's call); the raw-uid staff value in the Overview.

**Next step:** owner opens a NEW chat in this Project and types "เริ่ม 97B" (Follow-up "All calibrated" tab Export +
Staff logs as Excel, reusing src/services/listExport/), INTERROGATE first.

## Phase 97B — Excel export for the "All calibrated" tab and Staff logs (2026-12-11, chat "เริ่ม 97B")
INTERROGATE done: owner choices R1-R5 (listed in the prompt, "Owner rulings for 97B"): All calibrated export =
rows on screen + 14 columns + Open job; Staff logs as readable Excel from BOTH buttons (Staff page Performance tab
and /staff-performance), one staff member per file; five statements agreed. Planner pre-work (read only):
feature/trace-ui 53b74df; `git status --short` 60 before the prompt; worktrees main + phase-75 (left alone);
dev server folder not visible from the planner shell.
Found while planning: phase96FollowUpTabs.test.tsx renders the Follow-up page with no AuthProvider (useAuth throws),
so the tab looks up "Exported by" at click time; staff logs store the job document id (JobAssignmentModal.tsx:140),
so the export resolves it to the readable Job ID.
Prompt written: `docs/PHASE_97B_PROMPT_EXCEL_CALIBRATED_STAFFLOGS.md` (Claude Opus 5.5 · High; LF).

**Next step:** owner runs the 97B prompt in Claude Code (Opus 5.5 · High), then brings back docs/PHASE_97B_RESULT.md
for VERIFY in this chat.

**97B planner VERIFY PASSED (2026-12-11 16:5x-17:0x, on disk + Chrome):**
RESULT `docs/PHASE_97B_RESULT.md` md5 f243bd2a43e4b8a25d0bea63d1252934 = the owner upload. HEAD 53b74df, feature/trace-ui;
`git status --short` 65 (64 + the RESULT). Files outside docs/ newer than the prompt: exactly the 7 named
(CalibratedInstrumentsTab.tsx, StaffPage.tsx, StaffPerformanceDashboard.tsx, calibratedWorkbook.ts,
staffLogsWorkbook.ts, exportStaffLogs.ts, phase97bListExport.test.ts). 0 CR; no .skip/.only, no alert/confirm/prompt;
the tab does not call useAuth; StaffPage / Dashboard diffs = only the export handlers, a currentUser prop and labels.
Final counts reported 357 / 6522 / 0, tsc 0, build 0 (not re-run by the planner).
Owner ruling during the run (RESULT §7.1): file-name regex keeps Thai marks (\p{M}).
Planner Chrome check (dev server, owner's Chrome): Follow-up > All calibrated (104) > customer CM-26043 -> "Showing 5
of 104" -> Export Excel -> toast "All calibrated exported to Excel", no console error; Staff > Issraphong Phudonpho >
Performance > "Export Logs (Excel)" -> toast "Logs exported to Excel", no console error; /staff-performance:
clicked Nattawat Rooplor "Export" (toast not caught on screen — may or may not have downloaded), then Issraphong
Phudonpho "Export" -> toast "Staff logs exported to Excel", no console error.
RESULT §7 notes carried as open items: (2) three different staff-name formulas (title / file name can differ
between the two buttons); (3) getAllUsers returns [] on permission-denied, so no "Staff names not available" line
in that case; (4) the /staff-performance raw-uid row (xBSZKEoWLzWdFLqnUwTcLQdXWQ03) exports its own staffLogs path;
(5) Staff page button hidden when no metrics (as before); (8) Claude Code wrote and removed a marker file on the
Desktop (outside the project) during the run.

Owner Excel check (Done-when 4, 2026-12-11): "ถูกต้อง" — All calibrated and Staff logs files correct.

**Phase 97B CLOSED 2026-12-11 by the owner ("ถูกต้อง ปิดเฟส 97B").** Prompt and RESULT moved to docs/completed/
(md5 before = after: prompt 738cf919ee41e07b377f2f65433e7c75, RESULT f243bd2a43e4b8a25d0bea63d1252934); this file
renamed from PHASE_97A_STATUS.md. Not committed (owner's timing). The Export review series (96, 97A, 97B) is done.
This STATUS file stays in docs/ (not moved to completed/) only because it carries what outlives the series and no
next series exists yet: the batched hosting deploy for 96 / 97A / 97B (NOT deployed); 96 (a) stale comment in
customerPortalService.ts; 96 (b) test data in SCS-CAL-26035; exportService.ts and
jobLoggingService.exportStaffLogsToText / exportJobLogsToText no longer called (owner's call); the raw-uid staff
value; 97B notes (2)-(5) above. Move these to the next series' STATUS file, then move this file to docs/completed/.

**Next step:** nothing in flight. Owner brings the next piece of work in a NEW chat in this Project.
