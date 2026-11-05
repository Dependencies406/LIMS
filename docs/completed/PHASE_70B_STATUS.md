# Job form pop-ups series status — last closed: Phase 70B (2026-11-05) — series complete

Takes over the follow-up of open request 6 from `docs/completed/PHASE_68G_STATUS.md` (owner, 2026-11-04: "could every input
field in the app behave the same way?"). Rolled out form by form; this series is the Job form.

| Phase | Work | State |
|---|---|---|
| 70A | Pop-up Lists: 4 new tabs (Unit, Accessories, SoC requirements, Decision rule) with "Found in Jobs — not in list" | **CLOSED 2026-11-05** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); new test failed first (8/8), then green; only 68F test 9 changed (R9, diff checked on disk); suite 274/4885 → 275/4893, then after the SoC fix (§11) 275 files / 4895 tests, exit 0; tsc and build exit 0; files changed = allowed list (+ SoC fix per R11); rules blocks :623-650. Planner errors: "Problem" paragraph wrong (Manufacturers/Models already found values in old jobs since 68F); test 5 range off by one; baseline exit was 0. Owner deployed rules and reported all Done-when checks passed 2026-11-05. Known: SoC tests 9–10 written with the fix, not before it. Files in docs/completed/. |
| 70B | Pop-ups in the Job form for the 7 fields of R2 | **CLOSED 2026-11-05** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); new test failed first (import, then 13/16), then 16/16; 7 JobModal test files + 68G + 70A unchanged and green (planner checked file dates: none edited); suite 275/4895 → 276 files / 4911 tests, exit 0; tsc and build exit 0; files changed = allowed list (planner checked: only SuggestInput, JobModal, jobFieldSuggest, useJobPopupNames, the new test changed in src since 70A; PDF renderer untouched; picker subscription unchanged). Planner errors: getAllJobs orderBy at jobService :141 not :142; 'popupListService.loadPopupList' wording (named export); Table '—' placeholder not unique (Resolution too); 'Load cell 10 kN, ' + pick example — on screen the list opens only after a letter is typed. Owner ran all Done-when checks in the browser 2026-11-05: all passed. Files in docs/completed/. |

## Owner rulings (2026-11-05)
- **R1** App-wide pop-ups are rolled out form by form. First form: the Job form.
- **R2** Job form fields that get a pop-up — equipment item: Unit, Accessories, Location; job header: Contact person, Email,
  Statement of Conformity requirements, Decision rule. (Manufacturer, Model, Calibration methods already have one; Equipment
  type is already a select; Calibration point / Resolution are numbers — not included.)
- **R3** Unit, Accessories, SoC requirements, Decision rule: values from lists an Admin keeps in Settings → Pop-up Lists
  (4 new tabs).
- **R4** Location: as 68 R40 — the Locations of that customer's own instruments.
- **R5** Contact person, Email: that customer's own values only — the customer record and earlier jobs with that customer
  code. Never a shared list (customer confidentiality, ISO/IEC 17025 §4.2). Jobs saved without a customer code are not used.
- **R6** Pop-ups only suggest; any text can still be typed (as 68 R39).
- **R7** The 4 new tabs have "Found — not in list" with Add / Hide, as 68 R36/R37. Source: values typed in jobs.
- **R8** Split: 70A = the 4 tabs (needs a rules deploy); 70B = pop-ups in the Job form.
- **R9 (70A)** Test 9 of `phase68fPopupLists.test.tsx` may change: the 4 new tab labels are appended to its expected list;
  nothing else in that test changes.
- **R10 (70A)** SoC requirements and Decision rule tabs use a multi-line box to add / edit; line breaks are shown as typed.
- **R11 (70A)** (owner, 2026-11-05, "Fix it to SoC") Texts on the SoC tab keep the capitals "SoC" (not "soc").
Planner note: deleted jobs are not used — `useJobs()` already leaves them out (`jobService.ts:123`).

## Owner rulings for 70B (2026-11-05)
- **R12** Unit, Accessories, Location pop-ups in both Card and Table view. (Manufacturer / Model / Methods in Table: not in 70B.)
- **R13 (revised 2026-11-05)** Accessories stays one line, as today: picking adds the item after ", ". (First answer was "new line";
  changed because a line break in Accessories prints badly on the certificate PDF — owner chose option A.)
- **R14** SoC requirements, Decision rule: clicking the empty box shows the whole list; typing filters; picking replaces the text.
- **R15** Picking a Contact Person fills Email from the same earlier job, only when the Email box is empty.
- **R16** WITHDRAWN (owner, option A) — Table Accessories stays a single-line box.
Planner design (70B): Accessories matches on the text after the last comma; picking replaces that last part.
