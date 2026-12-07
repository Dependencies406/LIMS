# PDF Builder Preview series status — opened 2026-12-07

Series: a Preview PDF button inside the PDF Template Builder, so a template's output can be seen while building it
(today only from a Job / record after assigning the template).
**Planner: read `docs/reference/PROJECT_INSTRUCTION.md` first and follow it exactly.**

Owner rulings (planner chat 2026-12-07): P1 all five modules (Job, Staff, Document index, Certificate, Data record);
P2 preview the template as on screen (unsaved); P3 view on screen only, no download / print; P4 data = pick an
existing job / staff / record (read-only), and when none exists a `[Placeholder]` text fallback (89B); P5 must work
for templates created later with no new code. Typed sample data (like Recorder Test Data) was considered and
dropped by the owner in favour of P4.

| Phase | Work | State |
|---|---|---|
| 89A | Preview PDF button + panel: pick existing job / staff / record, render the unsaved template with the existing print services, iframe without toolbar; no writes, no layout lock | **CLOSED 2026-12-07** — RESULT verified (336 files / 6179 tests, 0 failed, tsc 0, build 0; 4 files only) and planner Chrome check passed on all 5 modules incl. a new unsaved template. Owner: job-list order fix goes into 89B. |
| 89B | `[Placeholder]` sample data + job picker by job number | **CLOSED 2026-12-07** — RESULT verified (337 files / 6199 tests, 0 failed, tsc 0, build 0; renderers / resolver / print services untouched; 89A test lines 237 + 407 only, both authorised) and planner Chrome check passed. |

Other paused work noted 2026-12-07: chart + fitted calibration equation on certificates (all four types,
cubic fit, certificate only) — owner PAUSED it after hearing no standard requires it; scope estimate was 89A code +
per-type certificate scripts (numbers to be re-assigned if resumed).

Next step: 89B CLOSED 2026-12-07 (prompt + RESULT moved to docs/completed/, md5 before = after). Phase 89 series
COMPLETE; only the batched hosting deploy remains (owner's timing). Nothing in flight.

2026-12-07 (89A VERIFY, planner chat): RESULT read; pre-work OK (feature/trace-ui f78d7d6, no dev server, nothing from
LIMS-New-Backup; status 198 -> 202 lines, the 4 named files only); baseline carried from 88F (empty change list);
gate 1a anchors OK, 1b 5 builder files 70/70 on unchanged code, 1c no write / layout-service import; final 336 files /
6179 tests, 0 failed, tsc 0, build 0; +20 new tests; existing builder tests unchanged (planner: file times
2026-10-07..10-26). Planner re-checked on disk: modal 1505 lines; panel imports only read services + render paths, no
Firestore write, no layout service; buildDraftPreview :1877-1939 and readCommitInputs :660-856 have no write call.
Owner ruling A (mid-phase): a draft record is evaluated with buildDraftPreview before rendering, Commit issues shown
in an amber box. Planner errors: (1) draft records not foreseen (would print blank results); (2) tooltip said "Used
by", the field is "Used for"; (3) builder keyboard shortcuts behind the panel not foreseen (panel now blocks keydown
on window while open). Import cycle builder -> panel -> TemplateBasedPdfPreviewModal -> builder reported, harmless.
NOT CLOSED: planner Chrome check (Done when 2) still to do.
2026-12-07 11:25-11:40 planner Chrome check (dev server, read-only, no Save, tabs closed): Extensometer ISO 9513
Certificate — logo moved X 28 -> 148 unsaved, Preview (job SCS-CAL-26053, draft record) shows the logo at the new place,
real customer / dates / temperature 23.4, DRAFT watermark, no PDF toolbar; Ctrl+Z with the panel open changed nothing
(X stayed 148), Esc closed the panel; undo restored X 28; History still "Version 1" afterwards. New unsaved template:
Preview PDF disabled while Not assigned ("Choose the module (Used for) first"); Job (SCS-CAL-26028, two job fields
filled), Staff, Document index and Calibration data record (SCS-CAL-26040 draft, amber "Commit would still refuse"
box listing 4 issues) all render; typing in the job search works. Not seen on screen: an Approved record (none found
in jobs 26040 / 26051 / 26053; unit tests 10-11 cover the no-lock rule).
FINDING: job picker is NOT newest first — order 26028, 26025 ... 26002, then 26044, 26042 ... and the default job
differs between openings (26032, 26028, 26008); the newest job SCS-CAL-26054 is not first. Test 15 passes on mocks
only; real createdAt values likely of mixed types. Display order only, no data effect.

89A CLOSED 2026-12-07. Next: 89B (placeholder fallback + job picker newest-first fix).

2026-12-07 (89B INTERROGATE, planner chat): owner rulings B1 job list by job number, highest first; B2 "Sample data
[placeholders]" always offered in every module, chosen automatically (once, at opening) when nothing to pick;
B3 bracket text = the builder field list name (`getDataSourceDiscovery().getDataSource(key).label`), else the key;
B4 tables 3 rows, each cell `[column name]`. Agreed planner decisions: company data stays real; treb-table and chart
get no sample data; fields that cannot show a bracket without a renderer change show "-" and are listed; Document
index offers Sample but never auto-selects; no watermark / download / print. One 89A test line
(phase89aBuilderPreview.test.tsx:407, "records empty -> Preview disabled") changes by ruling B2 — authorised in the
prompt, no other existing test may change. No renderer / resolver / print service change allowed.
Next: owner runs the 89B prompt in Claude Code (Opus 5.5 · High), then brings docs/PHASE_89B_RESULT.md back to THIS
chat for VERIFY.

2026-12-07 (89B VERIFY, planner chat): RESULT read; pre-work OK (feature/trace-ui f78d7d6; dev server PID 43080 from the
main folder, nothing from LIMS-New-Backup; status 203 -> 210, the 3 new 89B files + 4 Phase 90 docs from another chat);
baseline carried from 89A (empty change list). Mid-phase owner rulings: 89A test line 237 authorised (the prompt missed
that a "Fill with" select breaks "documents has no combobox"); training-table Completion Date / Certificate cells stay
"—" (per column, not the whole table). Planner errors: (1) line 237 not foreseen; (2) training date rule too coarse.
Planner re-checked on disk: no git change in pdfTemplateRenderer / pdfDataResolver / pdf-renderers / the three print
services; helper and panel have no Firestore write or layout-service call; test lines 237 and 407 as reported.
Planner Chrome check (dev server, read-only, Save never clicked, tabs closed): Force ISO 7500-1 Certificate opened
on Sample by itself (default job SCS-CAL-26054, first item has no record; message "No records to preview with yet."),
renders company logo / address real, fields as [record.contextSnapshot...] keys (record keys have no builder name, so
the key is shown, ruling B3), "Condition of Machine" prints Normal (true-word field), signature images "-", Machine
Classification table 3 rows of [Cal. point] [q mean (%)] ... [Class]. Existing data: job list starts 26054, 26053,
26052 ... ; default SCS-CAL-26054 on two openings. Service Request Form (Job): [Request No.], [Customer Name] ...
(builder names), equipment table 3 rows. Documents List: stays on Existing (never auto), Sample = 3 rows of
[Document Code] ... [DAR Number]. Extensometer ISO 9513 Data Record: auto Sample, brackets, standards table
"[Standard Name] / S/N [Serial Number] / [Calibrated Range]", "n/a", "None" (as RESULT notShown). Staff: no staff
template exists; a new unsaved template set to Staff renders Sample and Existing (5 staff) — staff brackets covered by
unit tests only. Versions after: Force Certificate 12, Service Request Form 1, Documents List 1, Extensometer Data
Record 1 (same as before); 10 templates, no Untitled saved.

89B CLOSED 2026-12-07 (prompt + RESULT moved to docs/completed/, md5 before = after). Phase 89 series COMPLETE.
Uncommitted, undeployed: one hosting deploy at the end of the series (no rules change). Next: nothing in flight —
owner brings the next piece of work in a new chat.
