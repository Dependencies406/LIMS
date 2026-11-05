# Phase 63A — Neutral Conversion Equation texts; hide Reporting unit when a template does not use it

## Model and effort
**Claude Opus 5.5 · Effort: High**
Small edits, but in screens shared by every Force record (`DirectionPanel`, `RecordEntryPage`). The risk
is silent: a Force record that loses its Reporting unit box would compute every REPORT_TO_N column as
awaiting input. The gate proves which templates keep the box before anything is edited.
**Stop, do not work around:** if an existing test queries the Reporting unit box on a template that does
not reference the reporting unit, or asserts any text you are asked to change, stop and report it.

## Context for a fresh session
- Found in the owner's by-eye check of Phase 63 (`docs/PHASE_63_RESULT.md`, verified by the planner
  2026-10-26). A third finding (no standard in the picker) was equipment data, fixed by the owner — not
  in scope.
- **Problem 1.** The Conversion Equation screen still speaks of load cells and force. Visible texts found
  by the planner in `src/pages/equipment/EquipmentDetailPage.tsx` (139,069 B):
  - :1909 placeholder `e.g. Load Cell Calibration Curve`
  - :1924 placeholder `e.g. mV/V, kN, N`
  - :1956 option suffix `(not a known force unit)`
  - :1998 placeholder `e.g. 1, 1000, 9.81`
  The screen's parts: `TrialPanel` :1577, `EquationConfigModal` :1702, `ConversionEquationTab` :2194
  (ends before `ConstantsTab` :2414). Other force-specific visible text may exist in these three — find
  it (Task 1). Code comments are not visible text and are not changed.
- **Problem 2.** The Reporting unit select lists force units only (`FORCE_UNITS`). The Crosshead template
  (`src/services/__tests__/fixtures/crossheadE2309Template.ts`, Phase 63) is mm only and never reads the
  reporting unit, so the box is meaningless there. Where the box is:
  - `src/modules/recorder/components/DirectionPanel.tsx` (24,140 B) :295-313 (per direction; record page
    AND the Builder's Test Data, which renders the same panel)
  - `src/modules/recorder/components/TestDataRecordPreview.tsx` (33,509 B) :572-588 (no-direction templates)
  - `src/pages/RecordEntryPage.tsx` (84,534 B) :1241-1255 (no-direction templates)
- The reporting unit is read by: `REPORT_TO_N` (`src/services/recordEnvironment.ts:157`);
  `templateReferencesReportUnit` (`src/services/recordingGridDocument.ts:152-158`, formulas and summary
  fields only, pattern :150); `findColumnUnitReportUnitMismatches` (`recordingGridDocument.ts:221+`,
  silent without a unit); `{DIR_UNIT}` in report text (files using `DIR_UNIT`: `calibrationRecordService.ts`,
  `pdf-renderers/renderRecordTable.ts`, `recorderTemplateMockup.ts`, `recorderTemplateValidation.ts`).
  This list is from grep, not a full trace — unverified that it is complete; Task 1 confirms it.
- Owner decisions (2026-10-26): problem 1 → neutral texts with **no unit examples**; problem 2 → **hide the
  box** for a template that does not use the reporting unit. Force (uses REPORT_TO_N) must look and work
  exactly as today. Hiding must not change any calculation.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_63A_PROMPT_EQUATION_TEXT_REPORT_UNIT.md — this file
  - src/pages/equipment/EquipmentDetailPage.tsx :1577-2413 only (TrialPanel, EquationConfigModal,
    ConversionEquationTab)
  - src/modules/recorder/components/DirectionPanel.tsx
  - src/modules/recorder/components/TestDataRecordPreview.tsx :560-620
  - src/pages/RecordEntryPage.tsx :1230-1300
  - src/services/recordingGridDocument.ts :140-240
Do not survey anything else. Work only in C:\Users\seela\Desktop\LIMS-New on this PC.
Never use GitHub or any cloud copy. Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted 61A/61B/62/63 work is expected — leave it alone.

## Task 1 — Gate (nothing else is edited until this passes)
1. Tests before: `npx vitest run --testTimeout=30000` (not `npm test`). Record files / tests / pass.
   `npx tsc --noEmit` — record result.
2. Confirm every anchor in "Context" by content; report any that moved.
3. Text inventory: list EVERY user-visible string (labels, placeholders, help text, option text, empty
   state, buttons, warnings shown) in the three equation components that names a load cell, force, a force
   unit (N, kN, kgf, gf …), mV/V, or a force-only example number (9.81). For each: line, current text,
   and whether it is written in EquipmentDetailPage.tsx or comes from another file (e.g. a service message).
   Then `git grep -n` each string in `src` tests: report any test that asserts it.
4. Reporting-unit readers: `git grep -n "reportUnit\|REPORT_TO_N\|DIR_UNIT" -- src` (non-test). List every
   place that READS the value for a calculation, a check or printed text. Say which ones a recorder
   template can trigger (formula, summary field, summary warning, report block text) — these define
   "the template uses the reporting unit".
5. Existing tests that touch the box: `git grep -n -i "reporting unit\|report-unit\|test-data-report-unit" -- src`
   (tests). For each hit, name the template it renders and whether that template uses the reporting unit
   by the rule from step 4. Any test that queries the box on a template that does NOT use it → STOP.

## Task 2 — Neutral equation texts (EquipmentDetailPage.tsx only)
Rewrite each string from step 3 that is written in EquipmentDetailPage.tsx: same meaning, no load cell,
no force word, no unit examples. At least:
  :1909 `e.g. Load Cell Calibration Curve` → `e.g. Calibration curve`
  :1924 `e.g. mV/V, kN, N`                 → `Unit of the standard's reading`
  :1956 `(not a known force unit)`         → `(unknown unit)`
  :1998 `e.g. 1, 1000, 9.81`               → `e.g. 1`
Any other string: your neutral wording, shown in the RESULT table. A string that comes from another file
(e.g. a service warning message): do NOT change it — list it in the RESULT for the owner to decide.
Change nothing else (no logic, no option lists, no layout).

## Task 3 — Hide the Reporting unit box when the template does not use it
1. One exported helper next to `templateReferencesReportUnit` in recordingGridDocument.ts, e.g.
   `templateUsesReportUnit(template)`: true when the template uses the reporting unit by the step-4 rule
   (at least REPORT_TO_N in formulas/summary fields, and {DIR_UNIT} in report block text). Do NOT change
   `templateReferencesReportUnit` itself (it drives the existing hints).
2. DirectionPanel, TestDataRecordPreview (no-direction box) and RecordEntryPage (no-direction box): render
   the Reporting unit control (select or read-only text) only when the helper is true. Nothing else in
   those files changes. The stored `reportUnit` of an existing record is not touched or cleared.
3. A template that uses the reporting unit shows the box exactly as today (same label, options, ids,
   aria-labels).

## Task 4 — Tests (NEW files only)
  a. Every Force fixture (FORCE_TEMPLATE, FORCE_CERT_TEMPLATE, FORCE_REV3_TEMPLATE) → helper true;
     CROSSHEAD_TEMPLATE → false; a template with {DIR_UNIT} in a report block only → true.
  b. DirectionPanel: Force template → the Reporting unit select is there (by its aria-label);
     Crosshead template → no Reporting unit label or select, drafting and read-only.
  c. TestDataRecordPreview and RecordEntryPage no-direction box: shown for a no-direction template that
     uses REPORT_TO_N, hidden for one that does not (render with the existing test harness pattern; if
     RecordEntryPage cannot be rendered without new mocks beyond the existing pattern, test the condition
     through the helper and say so).
  d. Crosshead recalculation is identical with and without a reportUnit passed (golden case-b rows of
     phase63CrossheadTemplate.test.ts, both directions) — proves hiding changes no number.
  e. EquipmentDetailPage: the four new texts render; none of the old four strings is in the document.

## Task 5 — Report
Write docs/PHASE_63A_RESULT.md containing: pre-work output; tests before/after (files / tests / pass,
--testTimeout=30000); tsc before/after; `npm run build` after; every file changed or created; the step-3
text table (before → after, or "not changed — from <file>"); the step-4 reader list and the helper's rule;
the step-5 test list; any statement in this prompt found wrong; and a Thai owner check of at most 8 steps
(Equipment → Conversion Equations → Add Equation shows the neutral texts; Crosshead template Test Data,
tick Ascending → no Reporting unit; Force template Test Data or a Force record → Reporting unit still there).

## Constraints
  - Touch ONLY EquipmentDetailPage.tsx (texts), recordingGridDocument.ts (one new helper),
    DirectionPanel.tsx, TestDataRecordPreview.tsx, RecordEntryPage.tsx, new test files and the RESULT.
    Anything else, stop and ask.
  - Do NOT modify existing tests or fixtures. If you think you must, stop and explain.
  - Do NOT change any calculation, REPORT_TO_N, FORCE_UNITS, commit logic, templates, records or PDFs.
  - Do NOT change service warning messages (list them instead).
  - Do NOT add dependencies.
  - Work only in C:\Users\seela\Desktop\LIMS-New. No GitHub, no cloud copy, no commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_63A_RESULT.md` แสดงว่า test เดิมผ่านครบโดยไม่ถูกแก้ test ใหม่ผ่าน tsc และ build ผ่าน และแก้เฉพาะไฟล์ที่ระบุ
2. หน้า Equipment → Conversion Equations → Add Equation ไม่มีคำว่า Load Cell, kN, mV/V และไม่มีตัวอย่างหน่วย
3. template Crosshead → แท็บ Test Data → ติ๊ก Ascending → **ไม่มีช่อง Reporting unit**
4. template Force (หรือ record Force) → ช่อง Reporting unit **ยังอยู่เหมือนเดิม**
5. ทำ owner check ของเฟส 63 (RESULT §6 ข้อ 5–10) ต่อจนจบ ได้ Class A, Reported U 0.36 / 0.36, LL 4
