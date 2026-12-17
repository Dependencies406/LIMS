# Phase 99D — Equipment print buttons use the template picker; old drawing code removed

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to three existing pages that have callers and tests, plus the deletion of a 781-line service and of the
old-comparison parts of two recent test files. The work is settled and small; the risk is silent: a button that
prints the wrong rows (unsorted register, unfiltered logs) still "works". The gate pins the exact data each button
must hand to the print service. STOP rather than work around it if: any importer of `equipmentExportService` exists
beyond the ones listed below; an existing test other than the two named here fails or would need a change; or the
gate cannot be made to fail on today's code for the stated reason.

## Context for a fresh session
- Series status: `docs/PHASE_99C_STATUS.md` (rulings R0-R6, C1-C6). Owner ruling R1: the old printed forms stay
  until the owner has accepted the templates, then they are removed. 99C closed 2026-12-17: the owner accepted the
  three templates ("รับได้"); they are in the live database: Equipment Register `pdf_templates/w6SLIbr5TIPjb6N6kiLE`
  (scope `equipmentRegister`), Equipment Control Record `FEcSAt4xqWUqUe2PjjiN` (`equipmentControlRecord`),
  Equipment Usage Log `heLF91dhuDEfCnNu3iEs` (`equipmentUsageLog`).
- Previous RESULT: `docs/completed/PHASE_99C_CORRECTION_2_RESULT.md` — 370 files / 6,849 tests, 0 failed; tsc exit 0;
  build exit 0 (:8, :287). HEAD 53b74df, branch feature/trace-ui.
- Verified facts (planner read them on 2026-12-17, HEAD 53b74df plus the uncommitted tree):
  - The three old buttons, each a dynamic import of `src/services/equipmentExportService.ts`, result opened with
    `window.open(url, '_blank')` and the URL revoked after 30 s:
    - `src/pages/equipment/EquipmentDashboardPage.tsx` `printRegister` :152-164 →
      `generateEquipmentRegisterBytes(sorted)`; button "Print Register" :272-285 inside `{isAdmin && (...)}`.
      `sorted` :80-97 is the on-screen list (filter :75-78, then the column sort). Toast on error :161.
    - `src/pages/equipment/EquipmentDetailPage.tsx` (component `EquipmentDetailPage` :2842) `handlePreviewRecord`
      :2962-2975 → `generateEquipmentDatasheetBytes(equipment, calibrationEvents)`; `calibrationEvents` from
      `useEquipmentDetail` :2849-2852; button "Preview Record" :3053 (no role check). Toast on error :2972.
    - `src/pages/equipment/UsageLogHistoryPage.tsx` `previewPdf` :81-97 →
      `generateUsageLogReportBytes(equipment, filtered, dateFrom, dateTo)`; `filtered` :44-55, `dateFrom`/`dateTo`
      :38-39 (strings, '' when blank); busy flag `exportingPdf` :42; button "Preview PDF" :160-168. Toast :92.
  - `src/services/equipmentExportService.ts` (781 lines) exports only those three functions (:216, :450, :557).
    Its only importers: the three pages above, `src/services/__tests__/phase99aEquipmentPdf.test.ts` :105-109 and
    `src/services/__tests__/phase99cEquipmentTemplates.test.ts` :228-232. Four other files name it in comments only
    (`scripts/createEquipmentPdfTemplates.ts` :3, `src/services/companyLogo.ts` :20,
    `src/services/pdf-renderers/renderLabEquipmentTable.ts` :17 and :42, `src/modules/pdf-template-builder/types.ts` :913).
    It is tracked in 53b74df and has an uncommitted change of +15/-3 (app fix 28, the header address wrap) that
    affects only the old drawing.
  - The replacement: `src/services/equipmentTemplatePrintService.ts` — `EquipmentPrintData` :33-36
    (`{kind:'register', equipment}` | `{kind:'record', equipment, calibrationEvents}` |
    `{kind:'usageLog', equipment, logs, dateFrom?, dateTo?}`); `generatePdfBlob(template, data, options)` :224-238
    returns `{ blob, missingData }`. The register table prints rows in the order given (no sort in
    `renderLabEquipmentTable.ts`; only columns are sorted, :213).
  - The picker: `src/components/TemplateSelectorModal.tsx` props :14-22 (`isOpen`, `onClose`, `onSelect`, `scope`,
    `onCreateNew`); with `scope` it lists that scope plus templates with no scope or 'global' (:62-64); archived ones
    never (:59). `onSelect` does not close it (:71-74).
  - The pattern to copy: `src/pages/StaffPage.tsx` `handlePrintPdf` :680-693 and `<TemplateSelectorModal ...
    scope="staff" />` :732-737 (close the picker, generate, catch → toast). No missing-data window there.
  - `firestore.rules` :1386-1389: every signed-in user may read `pdf_templates`, so the picker works for non-Admins.
  - The old-comparison parts of the two tests: in `phase99aEquipmentPdf.test.ts`, the import :105-109 and the
    describe "Phase 99A Task 1 (GATE) — what the old equipment PDFs print today" starting :360; in
    `phase99cEquipmentTemplates.test.ts`, the import :228-232, the describe "Phase 99C Task 1 (GATE) - today's
    drawing against the Task 2 figures" :719-743, `OLD_RUN` :1025-1029, the describe "4a - frame and body equal
    today's..." :1051-1071, and in "4b - table cells equal the old autoTable head and body" :1073-1091 the old run and
    the two head/body comparisons. Tests are excluded from tsc (`tsconfig.json` exclude) and `noUnusedLocals` is false,
    so helpers left unused by the removal do not fail any check.
  - `jspdf-autotable` is imported in app code only by `equipmentExportService.ts` (plus `src/types/jspdf-autotable.d.ts`).
    It stays installed: this phase removes no dependency.
- Owner rulings for 99D (2026-12-17, clickable choices):
  - D1 Every button opens the template picker every time (no auto-pick when there is one template), then opens the
    PDF; the picker shows the form's own templates plus "Not assigned" ones, as for Staff and Job.
  - D2 Delete `equipmentExportService.ts` and cut from the two tests only the parts that run the old drawing; the
    tests of the new templates stay.
  - D3 `documentPdfService.ts` is not touched in 99D.
  - D4 The Usage Log form code (C6) is typed into its template by the owner before the batched deploy; not in 99D.
- Planner decisions: the PDF opens in a new tab exactly as today (`window.open(url, '_blank')`, revoke after 30 s);
  `generatePdfBlob` is called with no options (as Staff) and `missingData` is ignored, because a blank equipment
  field prints "—"; the toasts keep today's texts; Print Register stays Admin only.

The problem this phase fixes: R0 says no form is drawn inside a module. The three Equipment buttons still draw their
PDFs in code, ignoring the templates the owner has accepted.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified) and RULE 2 (diff before delete)
  - docs/PHASE_99D_PROMPT_EQUIPMENT_PRINT_BUTTONS.md — this file (the Context section is your map; do not re-survey)
  - src/pages/equipment/EquipmentDashboardPage.tsx :36-97, :150-165, :265-290 — the register button
  - src/pages/equipment/EquipmentDetailPage.tsx :2842-2860, :2960-2976, :3048-3062 — the record button
  - src/pages/equipment/UsageLogHistoryPage.tsx :28-100, :150-172 — the usage log button
  - src/components/TemplateSelectorModal.tsx :1-80 — the picker you reuse (do NOT edit it)
  - src/pages/StaffPage.tsx :676-693, :730-738 — the pattern to copy
  - src/services/equipmentTemplatePrintService.ts :33-36, :224-240 — the service you call (do NOT edit it)
  - src/pages/equipment/__tests__/phase49hEquipmentTraceability.test.tsx :1-80 — how a page test mocks firebase,
    AuthContext and usePermission
  - the two test files named in Task 5, only at the line ranges given there

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at 53b74df. The worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` exists: leave it alone.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_99C_CORRECTION_2_RESULT.md — final 370 files / 6,849 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_99C_CORRECTION_2_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now. The baseline is 370 / 6,849 / 0 failed;
say so in the RESULT and show the empty list. (Planner check of 2026-12-17: empty.) Otherwise: report the list, then
run npx vitest run and npx tsc --noEmit once and record those counts as the baseline.

## Task 1 — GATE: the data each button hands to the print service (nothing else starts until this is done)
1a) Confirm, read only, and record in the RESULT with the command output:
    - `git grep -n "equipmentExportService" -- src scripts functions` lists exactly the files named in the Context
      (3 pages, 2 tests, 4 comment-only files). Any other file: STOP.
    - `git diff --stat -- src/services/equipmentExportService.ts` (expected: 1 file, 15 insertions, 3 deletions).
1b) Write src/pages/equipment/__tests__/phase99dEquipmentPrintButtons.test.tsx. Mock firebase, AuthContext and
    usePermission as phase49hEquipmentTraceability.test.tsx :15-30 does (or mock the page hooks `useEquipment` /
    `useEquipmentDetail` directly if simpler — your choice, say which). Mock `pdfTemplateService.getAllTemplates` to
    return, among others, one template of each Equipment scope, one archived Equipment template and one 'jobs'
    template. Mock `equipmentTemplatePrintService.generatePdfBlob` to resolve `{ blob: new Blob(['x']), missingData: [] }`
    and stub `window.open` and `URL.createObjectURL`. For each page:
    a) Register, signed in as Admin, with at least three equipment records and a sort that is NOT the default
       (click a column head so the order changes): click "Print Register" → "Select PDF Template" shows the
       equipmentRegister template, not the archived one and not the 'jobs' one; click it → generatePdfBlob is
       called once with (that template, { kind: 'register', equipment: <the rows in the on-screen order> });
       window.open is called once with the blob URL and '_blank'. As a non-Admin: no "Print Register" button.
    b) Record (Preview Record) with two calibration events → picker lists the equipmentControlRecord template →
       generatePdfBlob(template, { kind: 'record', equipment, calibrationEvents: <the two events> }).
    c) Usage Log (Preview PDF) with at least three logs, a Date from that excludes one of them → picker lists the
       equipmentUsageLog template → generatePdfBlob(template, { kind: 'usageLog', equipment,
       logs: <the filtered logs, in screen order>, dateFrom: '<the from date>', dateTo: '' }).
    d) For one page: generatePdfBlob rejects → today's toast text for that page is shown, window.open not called.
    e) The picker's × closes it and calls nothing.
1c) Run the new file alone on today's code. It MUST fail, and only because "Select PDF Template" never appears
    (the buttons still draw directly). Record the failing test names and the first failure message. If it fails
    for any other reason (a mock, an import, a crash), fix the TEST, not the app, until the only reason is that one.

## Task 2 — EquipmentDashboardPage: Print Register uses the picker
In src/pages/equipment/EquipmentDashboardPage.tsx only:
  - Add `const [showRegisterPicker, setShowRegisterPicker] = useState(false);` (name your choice).
  - The "Print Register" button opens the picker instead of calling `printRegister` directly. Keep it inside
    `{isAdmin && (...)}` and keep its label, icon and classes.
  - Replace the body of `printRegister` with: take the chosen template; close the picker; dynamic-import
    `equipmentTemplatePrintService`; `generatePdfBlob(template, { kind: 'register', equipment: sorted })`; open the
    blob URL as today (:157-159). Keep the catch and its toast text 'Failed to generate register PDF'.
  - Render `<TemplateSelectorModal isOpen=... onClose=... onSelect={printRegister} scope="equipmentRegister" />`
    (static import of the component, as StaffPage :22 does). Pass no `onCreateNew`.

## Task 3 — EquipmentDetailPage: Preview Record uses the picker
In src/pages/equipment/EquipmentDetailPage.tsx, inside `EquipmentDetailPage` (:2842) only, the same change:
`handlePreviewRecord(template)` → `generatePdfBlob(template, { kind: 'record', equipment, calibrationEvents })`;
scope "equipmentControlRecord"; keep the `if (!equipment) return;` guard, the button's look and the toast
'Failed to generate equipment record PDF'. Do not touch any other component in this file.

## Task 4 — UsageLogHistoryPage: Preview PDF uses the picker
In src/pages/equipment/UsageLogHistoryPage.tsx only, the same change: `previewPdf(template)` →
`generatePdfBlob(template, { kind: 'usageLog', equipment, logs: filtered, dateFrom, dateTo })`; scope
"equipmentUsageLog"; keep `setExportingPdf(true/false)` around the generation, the button's disabled state and label,
and the toast 'Failed to generate PDF'. The CSV export (:62-79) is NOT touched.

Then run the gate file alone: it must pass. Record the count.

## Task 5 — Remove the old drawing code (owner ruling D2; RULE 2 output already in the RESULT from Task 1a)
5a) In src/services/__tests__/phase99aEquipmentPdf.test.ts remove ONLY: the import of the three functions (:105-109)
    and the whole describe "Phase 99A Task 1 (GATE) — what the old equipment PDFs print today" (starts :360; ends at
    its closing `});`, about :415). Nothing else in the file changes: the PINNED_* constants and the Task 5 tests stay.
5b) In src/services/__tests__/phase99cEquipmentTemplates.test.ts remove ONLY: the import of the three functions
    (:228-232); the describe "Phase 99C Task 1 (GATE) - today's drawing against the Task 2 figures" (:719-743);
    `OLD_RUN` (:1025-1029); the whole describe "4a - frame and body equal today's, within 0.5 pt, ..." (:1051-1071);
    and in the describe "4b - table cells equal the old autoTable head and body" (:1073-1091) the lines that run the
    old drawing and compare with its head/body (`resetRecorder(); await OLD_RUN[p]();`, the `hoisted.autoTables[0]`
    line, the `squash` line, the `expect(squash(...))` line and the head-label loop). Keep in 4b: `printForm`, the
    `table` lookup and the style `expect` (Sarabun, black, DD/MM/YYYY). Rename that describe to
    "4b - table style: Sarabun, black text, DD/MM/YYYY". Every other describe (4c-4g, Task 4 setup) stays as it is.
    Helpers that become unused (figures, oldItems, compareWithToday, intendedDifferences, the autoTable recorder)
    stay in the file: do not delete them.
5c) Delete src/services/equipmentExportService.ts with a plain file delete (Remove-Item). Do NOT use `git rm`, do
    not stage, do not commit (the owner commits himself).
5d) `git grep -n "equipmentExportService" -- src scripts functions` must now list only the four comment-only files.
    Do not edit those comments.
5e) Count the tests removed from each file and record "removed: N tests (names)" per file in the RESULT.

## Task 6 — Final checks
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    npm run build       (required — existing source files are edited and a source file is deleted)
Read only each run's summary: test files / tests / failed, and the exit code. Expected arithmetic:
6,849 − (tests removed in Task 5) + (tests added in Task 1) = final count; show the sum. If anything fails, list the
failing files, run each alone once, and report both results. Do not change them.
Also report: whether the build output still contains a chunk named equipmentExportService (it must not) and the name
and size of the chunk that holds equipmentTemplatePrintService.

## Task 7 — Report
Write docs/PHASE_99D_RESULT.md containing:
  1. Pre-work output with HEAD, branch, worktrees, node processes (full paths).
  2. Baseline: carried (with the empty change list shown) or run (list + counts).
  3. Task 1a outputs (git grep, git diff --stat) verbatim.
  4. The gate: file, test names, the failing run on today's code (names + first message), the passing run after
     Tasks 2-4 (count), and which mocking approach you chose.
  5. Per page: the lines changed (file:line before → after), in a short table.
  6. Task 5: per test file, the removed blocks with their old line ranges and the removed test names and count;
     confirmation that no other line of those files changed (`git diff --stat` of each and a one-line description
     of what the diff contains); 5d output.
  7. Final counts with the arithmetic, tsc exit, build exit, the chunk facts from Task 6.
  8. Every place where this prompt was wrong (line numbers that had moved, facts that did not hold), or "none found".

## Constraints
  - Touch ONLY: the three page files, the new gate test file, the two test files in Task 5 (only the blocks named),
    the deletion of src/services/equipmentExportService.ts, and docs/PHASE_99D_RESULT.md. Anything else: stop and ask.
  - Do NOT edit TemplateSelectorModal.tsx, equipmentTemplatePrintService.ts, pdfTemplateRenderer or any renderer,
    StaffPage.tsx, documentPdfService.ts, scripts/, firestore.rules, storage.rules, package.json, or any template.
  - Do NOT modify any other existing test. If phase49hEquipmentTraceability or phase63aEquationTexts (they render
    EquipmentDetailPage) fail, stop and explain; do not change them.
  - Do NOT add or remove dependencies (jspdf-autotable stays installed).
  - Do NOT touch the CSV exports or the SCS form codes on these screens (Phase 99E).
  - Do NOT write to Firestore or Storage, do not run any script, do not deploy, do not commit, do not stage.
  - Do NOT open the app in a browser; the planner does the screen check.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Planner VERIFY of `docs/PHASE_99D_RESULT.md` passes: pre-work correct; the gate failed on today's code for the
   stated reason and passes after the change; only the named files changed; no other existing test changed; final
   vitest 0 failed, tsc 0, build 0; `equipmentExportService.ts` gone and no importer left.
2. Planner Chrome check on the dev server (http://localhost:5173, the owner signed in as Admin, read only, nothing
   saved): Equipment Control → "Print Register" opens "Select PDF Template" with "Equipment Register" → the PDF opens
   in a new tab with the rows in the on-screen order; CAL-FRC-003 → "Preview Record" → "Equipment Control Record" →
   2 calibration events (MFT-0363-24, MFT-0356-24); CAL-FRC-003 → Usage Log → "Preview PDF" → "Equipment Usage Log"
   → 12 logs, 2 pages. Same PDFs as the Builder's Preview PDF in 99C.
3. Not part of 99D: the live site keeps the old buttons until the batched hosting deploy at the end of the series
   (after 99E); before that deploy the owner types the new Usage Log form code into its template (D4/C6) and the
   planner checks it.
