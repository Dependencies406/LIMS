# Phase 67C — Per-record standards in the standards tables (certificate + data record)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Small edits to two files that every Force and Displacement certificate and data record print through. The failure
mode is silent: a standards line that moves, disappears or changes text on an accredited certificate. The
byte-identical tests (Task 3) are what catch it.
STOP the session, do not work around it, if: any existing test changes result; an existing test must be edited; a
file outside the Touch list is needed; or a stated fact below is wrong.

## Context for a fresh session
- Series status: `docs/PHASE_67B_STATUS.md`. Spec: `docs/CROSSHEAD_E2658_SPEC.md` §2, §7.
  Audit: `docs/completed/PHASE_67_RESULT.md` §1 item A (Print), §3 row 67C. Previous phases:
  `docs/completed/PHASE_67A_RESULT.md`, `docs/completed/PHASE_67B_RESULT.md`.
- Facts read by the planner on 2026-10-30 from `C:\Users\seela\Desktop\LIMS-New` (both files LF, no CR):
  - `src/services/certificateStandards.ts` (7231 bytes, 180 lines). `certificateStandardsList` (:164-180) takes
    `Pick<CalibrationRecord, 'environmentInstrument' | 'standardSnapshots'>` and returns the thermometer line first
    (:168, `instrumentLine` :128-140, Calibrated Range = its Capacity :134), then one line per row-standard device by
    equipment id (:170-178, `deviceLine` :142-158). `CertificateStandardLine` (:21-30) has no "kind" field.
    `toRecordStandardSnapshot` (:80-85) = thermometer snapshot + `constants`.
  - `src/services/pdf-renderers/renderStandardsTable.ts` (20351 bytes, 537 lines). Three cell builders call
    `certificateStandardsList`: `standardsTableCells` (:75-96), `standardsTableManufacturerCells` (:122-144),
    `dataRecordStandardsTableCells` (:206-247); `renderStandardsTable` calls it again for the used-line count (:500).
    The data-record builder decides the thermometer by POSITION: `index === 0 && Boolean(record.environmentInstrument)`
    (:221); a non-thermometer line looks up its equation in `standardSnapshots` by equipment id (:225-237). Limit of
    6 lines, refused above (:54, :81, :128, :213).
  - `src/types/index.ts`: `RecordStandardSnapshot extends EnvironmentInstrumentSnapshot` + `constants` (:884-886);
    `CalibrationRecord.recordStandardSnapshots?: Record<string, RecordStandardSnapshot>` keyed by the template's
    record-standard id, e.g. `SW` (:1467). Committed records get it at commit (`calibrationRecordService.ts:889-901`);
    the draft preview record carries it too (`calibrationRecordService.ts:1857`).
  - Non-test callers of `certificateStandardsList`: only `renderStandardsTable.ts` (:80, :127, :212, :500).
    Existing tests that call these functions: `src/services/__tests__/phase49hCertificateStandards.test.ts`,
    `src/services/__tests__/phase54c3aStandardLabelAndRemark.test.ts`, and in
    `src/services/pdf-renderers/__tests__/`: `phase50eStandardsTable.test.ts`, `phase51StandardsUsedLines.test.ts`,
    `phase54c1StandardsDataRecord.test.ts`, `phase61bStandardsManufacturer.test.ts`, `phase65a2RecordDateFormat.test.ts`.

**The problem.** A speed record freezes its stopwatch in `recordStandardSnapshots` (67A), but the standards tables read
only `environmentInstrument` and `standardSnapshots`, so the stopwatch never prints on the certificate or the data
record (spec §7 requires it). And the data-record layout identifies the thermometer by line position, not by what the
line is.

**Owner decisions (2026-10-27, R3, and 2026-10-30):**
- Order: thermometer → per-record standards → row-standard devices (unchanged order among those).
- A per-record standard prints like the thermometer: Calibrated Range = its frozen **Capacity**; Name, Serial Number,
  Due Date, Traceability, Manufacturer from its snapshot; "-" for a blank value (as `instrumentLine`).
- Data record: per-record standard line → equation "n/a", Unit Conversion "None", as the thermometer.
- More than one per-record standard: ordered by record-standard id ascending (planner's choice; only SW exists).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_67C_PROMPT_STANDARDS_TABLES.md — this file (its Context is the map; do not re-survey)
  - src/services/certificateStandards.ts and src/services/pdf-renderers/renderStandardsTable.ts — the two files edited
  - The seven existing test files named in Context — read only, to see how records are built; never edit them

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. The tree is dirty on purpose
(Phases 61A–67B uncommitted) — do NOT commit, stash, or ask for a commit, and
work ONLY in C:\Users\seela\Desktop\LIMS-New (never GitHub or any cloud copy).

## Task 1 — Gate (nothing else starts until this passes)
a. Baseline: npx vitest run --reporter=default --testTimeout=30000
   Expected 259 files / 4613 tests (67B close). Record the counts. (phase50g2 is
   known to flake once under a full run; rerun it alone before calling it a failure.)
b. Confirm every anchor in Context by CONTENT and report the line numbers you find.
   Report any that is wrong.
c. Confirm, with file:line, that no other non-test code builds a standards list
   from environmentInstrument/standardSnapshots for printing (e.g. a certificate
   text placeholder or the PDF Template Builder preview). Search src/ for
   certificateStandardsList, standardsTableCells, environmentInstrument and
   standardSnapshots; list each hit with one line saying whether it prints standards.
   If another printing path exists, STOP and report — do not extend it.

## Task 2 — The change
1. certificateStandards.ts
   - Widen certificateStandardsList's parameter to also Pick 'recordStandardSnapshots'
     (optional, so every existing caller and test still compiles unchanged).
   - After the thermometer line and before the device lines, add one line per entry
     of recordStandardSnapshots, ordered by its key (record-standard id) ascending,
     built exactly as instrumentLine builds the thermometer's (reuse it; Capacity as
     Calibrated Range).
   - Add an optional `kind` to CertificateStandardLine:
     'environment' | 'recordStandard' | 'device'. Set it on every line. It must not
     change any printed cell. If adding a key breaks an existing test that compares
     whole line objects (toEqual on the list), STOP and report instead of adding it —
     then propose another way to carry the kind.
   - Absent recordStandardSnapshots, or {}, must give exactly today's list.
2. renderStandardsTable.ts
   - Widen the Pick types of the three cell builders the same way (optional field).
   - dataRecordStandardsTableCells: decide "n/a"/"None" from the line's kind
     ('environment' or 'recordStandard'), not from index 0. A 'device' line keeps
     today's equation/unit logic unchanged.
   - Nothing else in this file changes (column headers, percents, 6-line limit and its
     message, drawing, fonts, wrapping).

## Task 3 — Tests (new file(s) only)
Put them in src/services/__tests__/phase67cRecordStandardsTables.test.ts (and/or
src/services/pdf-renderers/__tests__/ if the renderer needs a jsPDF test). Cover:
  a. Thermometer + stopwatch (SW: CAL-ELC-001, name, capacity, S/N 2O0140,
     manufacturer SEIKO, due date, traceability) + two DMN devices: certificateStandardsList
     order and every field; Calibrated Range = Capacity; kinds.
  b. Same record through standardsTableCells, standardsTableManufacturerCells and
     dataRecordStandardsTableCells: exact cell arrays; stopwatch data-record cells
     "n/a" and "None", its "Name / Serial No. / Capacity" text.
  c. No thermometer, stopwatch + one DMN: stopwatch is line 1, still "n/a"/"None";
     the DMN keeps its equation text.
  d. Stopwatch snapshot with no capacity/serial/traceability/manufacturer/due date:
     "-" where the thermometer would print "-", manufacturer cell "-".
  e. Two record standards (keys SW and AB): AB before SW.
  f. 6-line limit counts the stopwatch: thermometer + stopwatch + 5 devices is refused
     with tooManyStandardsMessage(7); thermometer + stopwatch + 4 devices prints 6.
  g. Force-shaped and Displacement-shaped records (thermometer + row snapshots, no
     recordStandardSnapshots), and the same records with recordStandardSnapshots: {}:
     all three cell builders give arrays deep-equal to what they give with the field
     absent, and renderStandardsTable makes the same jsPDF calls (mock pdf, compare
     call lists) for the certificate, manufacturer and data-record layouts.
Run tsc after.

## Task 4 — Report
Write docs/PHASE_67C_RESULT.md containing: pre-work output; gate answers with
file:line (a, b, c); what changed, per file, one line why; new tests (file, count, what
each group proves); test counts before and after (files and tests) and tsc result;
git status --short before and after (the lines this phase added); any fact in this
prompt found wrong; the owner browser check below.

## Constraints
  - Touch ONLY: src/services/certificateStandards.ts,
    src/services/pdf-renderers/renderStandardsTable.ts, new test files,
    docs/PHASE_67C_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Handsontable stays on v12.
  - Do NOT change: the thermometer or device lines' content/order, column headers,
    widths, the 6-line limit, the PDF Template Builder (canvas, properties panel),
    any PDF template, script or fixture, commit code, snapshot shapes, types/index.ts,
    firestore.rules, Firestore data. Do NOT make RSTD_ formulas work in PDF block tables.
  - Do NOT commit, push, stash, or switch branches; local folder only.
  - npm test writes test-results/vitest-report.json — run vitest with --reporter=default instead.
  - Keep each file's line endings (both edited files are LF).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
`docs/PHASE_67C_RESULT.md` shows: pre-work reported; gate answers with file:line; all tests pass with the count
= 4613 + the new tests, no existing test edited; `tsc` clean; the Force/Displacement identical-output tests (3g) pass.
Owner browser check: generate the certificate PDF and the data record PDF of an existing committed **Force** record
and of **SCS-CAL-26040** — the standards table looks exactly as before (same lines, same order, same text). (The
stopwatch line itself appears in a real PDF only once the speed template exists, 67E/67G. Before then, make sure
CAL-ELC-001 has its **Capacity** filled in Equipment Control, or the stopwatch's Calibrated Range will print "-".)
