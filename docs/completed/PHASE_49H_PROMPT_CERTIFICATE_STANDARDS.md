# Phase 49H: Standards list for the certificate (temperature instrument, name, range, traceability)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Every part extends a path that already works: the standard snapshot frozen at commit (ADR-013 D6),
the commit issue list (49D/49E/49G2) and the Equipment edit form. The risk is silent: a
certificate that lists the wrong range, drops a device, or loses the thermometer would still look
fine. So Task 1 pins the frozen data and the list rules in tests before any screen work.
STOP if an existing test fails, or if a needed change touches a file not named here,
`firestore.rules` or any PDF file.

## Context for a fresh session
Previous: `docs/completed/PHASE_49A_RESULT.md` (C20 and gap 6), `PHASE_49G2_RESULT.md` (last
phase, 157 files / 2907 tests green). Status: `docs/PHASE_49_STATUS.md`. Verified by the planner on
2026-10-10 from `C:\Users\seela\Desktop\LIMS-New` (branch feature/trace-ui, HEAD 53d04b2 plus
uncommitted work):

- **Snapshot:** `ReferenceStandardSnapshot` is at `src/types/index.ts:791-836`. It has
  `displayName` ("<equipment name> — <equation name>"), `equipmentCode`, `serialNumber`,
  `rangeMin`/`rangeMax` (in `outputUnit`), `outputUnit`, `calibrationDate`, `dueDate`. It has no
  plain equipment name and no traceability.
- `toStandardSnapshot(equipment, equation)` is at `src/services/referenceStandardVariables.ts:349-390`.
  Existing tests (`referenceStandardVariables.test.ts:357-400`, `equipmentConstantVariables.test.ts:226-250`)
  check single fields, not the exact key set.
- **Equipment:** `EquipmentRecord` is at `src/types/index.ts:1425-1466` (`name`, `category` e.g.
  `TMP`/`FRC`, `serialNumber`, `capacity?`, `status`, `nextCalibrationDate?`, `lastCalibrationDate?`).
  No traceability field. The service read is `equipmentControlService.ts:~45-80`, `EquipmentInput`
  at `:~150-170`, `updateEquipment` at `:278-288` (strips undefined, writes the rest).
  `getAllEquipment()` at `:228`, `getEquipmentById` is used by `standardResolutionService.ts:107`.
- **Equipment edit screen:** `src/pages/equipment/EquipmentDetailPage.tsx` — the save payload is at
  `:259-285` (`capacity: form.capacity` at `:265`), the text-field list at `:302-308`, and the
  read view shows Capacity at `:554`.
- **Firestore rules:** `equipmentControl/{id}` allows any authenticated write with no field list
  (`firestore.rules:501-502`). `records` draft→draft and draft→committed updates have no field list
  (`firestore.rules:366-375`). So **no rules change is needed**.
- **Record service** (`src/services/calibrationRecordService.ts`):
  - Record read converter `:540-568` (snapshots are spread, dates converted at `:557-566`), write
    converter around `:619`. `standardSnapshotToDocument` at `:69-76` copies every defined key.
  - `updateDraftRecord` at `:959-990` writes only the fields named in its `Pick<>`.
  - Commit pre-read of standards (outside the transaction) at `:1020-1042`; the transaction
    re-reads and refuses a standard the pre-read did not capture (`:1130-1135`).
  - Commit issues: the environment checks at `:1105-1120` (`requiredRoundIndexes(snapshot,
    record.recordInputs)`). `snapshot` there is RAW version data.
  - The commit write at `:1257-1275`.
  - `createRevision` copies `environment`, `rows`, `recordInputs`, `directions` at `:1515-1535`.
- **Record page:** `src/pages/RecordEntryPage.tsx` renders `RecordInputsBlock` then
  `EnvironmentBlock` at `:1075-1092`. Save Draft / autosave / commit payloads name fields
  explicitly (`:629`, `:759`, `:896`).
- **Status warnings:** `checkOptionWarnings` (`src/services/referenceStandardOptions.ts:195-`) warns
  on status retired / out_of_service / halted / pending / calibration and on a past due date
  (`checkStandardDueDate`), never blocks. It needs an `equation`, so a thermometer cannot use it
  as-is.

**The problem:** the certificate (Stage 3) must print a "Reference Standards" table like the Excel
Report (`docs/reference/FORCE_RECORD_FINAL_CELLS.md`, Report!A64:Q71): Standard Name, Calibrated
Range, Serial Number, Due Date, Traceability, with the thermometer as the first line. Today a
committed record holds only the force standards picked in the `standard` column, with no plain
name, no traceability and no thermometer at all.

**Owner decisions (2026-10-10):**
- H1. The technician **picks the temperature instrument on every record**, one per record (not per
  direction). The list offers **only Equipment Control items with category `TMP`**.
- H2. **No instrument picked = commit refused.**
- H3. **Traceability is a new text field on the equipment record**, typed once per device (e.g.
  "NIMT"). Blank prints "-".
- H4. A force standard's Calibrated Range is **the range of the conversion equation used**
  (e.g. "2–20 kN").
- H5. **One line per device.** If one device was used with several equations, its line shows
  **every range used, smallest first, joined by ", "** (e.g. "2–20 kN, 20–200 kN").
- H6. The thermometer's Calibrated Range is its **Capacity** from the equipment record.
- Standing rule (Equipment Control): a retired / out-of-service / halted / pending / overdue device
  **warns, never blocks**.

**Design (planner's decision, follow it):**
- `EquipmentRecord.traceability?: string` (+ `EquipmentInput`, service read, edit form, read view).
- `ReferenceStandardSnapshot` gains `equipmentName?: string` and `traceability?: string`, filled by
  `toStandardSnapshot` from the equipment. Optional, so older snapshots still load.
- `CalibrationRecord.environmentInstrumentId?: string` (draft choice, written through
  `updateDraftRecord`) and `CalibrationRecord.environmentInstrument?: EnvironmentInstrumentSnapshot`
  (frozen at commit): `{ equipmentId; name; capacity?; serialNumber?; calibrationDate?; dueDate?;
  traceability?; capturedAt }`. Dates converted both ways like the standard snapshot.
- H2 applies when the record has at least one required temperature round
  (`requiredRoundIndexes(snapshot, record.recordInputs).length > 0`). A template with no rounds is
  unaffected.
- One pure function, `certificateStandardsList(record)` in a new file
  `src/services/certificateStandards.ts`, returns the lines Stage 3 will print:
  `{ equipmentId; name; calibratedRange; serialNumber; dueDate?: Date; traceability }`, text fields
  never empty (blank → "-"). Order: the thermometer first, then force devices sorted by equipment
  id ascending. Range text: `${rangeMin}–${rangeMax} ${outputUnit}` (en dash, numbers as
  `String(n)`), only when both numbers are present; a device with no known range shows "-".
  Name: `equipmentName`, falling back to `displayName` for a snapshot written before 49H.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_49H_PROMPT_CERTIFICATE_STANDARDS.md — this file
  - src/types/index.ts — ReferenceStandardSnapshot (:791), EquipmentRecord (:1425), CalibrationRecord (:1263)
  - src/services/referenceStandardVariables.ts — toStandardSnapshot (:349)
  - src/services/equipmentControlService.ts — read converter, EquipmentInput, updateEquipment
  - src/pages/equipment/EquipmentDetailPage.tsx — edit form and read view
  - src/services/calibrationRecordService.ts — converters, updateDraftRecord, commitRecord, createRevision
  - src/services/referenceStandardOptions.ts — checkOptionWarnings / checkStandardDueDate (reuse the rules)
  - src/pages/RecordEntryPage.tsx — around RecordInputsBlock / EnvironmentBlock (:1075) and the save payloads
  - docs/completed/PHASE_49G2_RESULT.md — test baseline and the commit-check pattern

Work ONLY in C:\Users\seela\Desktop\LIMS-New on the PC. Never use a GitHub or cloud copy. Do not
commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Then run `npm test` and `npx tsc --noEmit` and record the
baseline (expected 157 files / 2907 tests green, 0 tsc errors). If the baseline differs, STOP.

## Task 1 — Gate: frozen data and list rules (tests first; nothing else starts until green)
New test file src/services/__tests__/phase49hCertificateStandards.test.ts covering:
  a. toStandardSnapshot copies equipment.name → equipmentName and equipment.traceability →
     traceability; no traceability on the equipment → the key is absent (not "").
     buildStandardVariables(snapshot) is unchanged by the new fields.
  b. certificateStandardsList:
     - thermometer line first: name, calibratedRange = capacity, serial, dueDate, traceability;
       blank capacity / serial / traceability → "-".
     - one device used with two equations (2–20 kN and 20–200 kN, keys in reverse order) →
       ONE line, calibratedRange "2–20 kN, 20–200 kN".
     - two devices → sorted by equipment id (CAL-FRC-003 before CAL-FRC-004).
     - equation without rangeMin or rangeMax → that range is skipped; no range at all → "-".
     - snapshot without equipmentName (pre-49H) → name falls back to displayName.
     - record with no thermometer and no standards → [].
  c. Commit (mocked Firestore, the way phase49g2DirectionInputs.test.ts does it):
     - template with required rounds, no environmentInstrumentId → refused, issues include
       exactly "Environment: Temperature instrument has not been selected."
     - environmentInstrumentId names an equipment that does not exist → refused with
       "Environment: Temperature instrument <id> was not found in Equipment Control."
     - picked and present → committed record holds environmentInstrument with name, capacity,
       serialNumber, dueDate, traceability as on the equipment; standardSnapshots carry
       equipmentName / traceability.
     - template with no rounds and no pick → H2 does not apply (no new issue).
     - the transaction re-reads the record: if environmentInstrumentId changed after the pre-read,
       refuse (fail closed, same reasoning as :1130-1135).
  d. Converters: environmentInstrumentId and environmentInstrument round-trip (dates as Date);
     a record without them loads with both undefined.
  e. createRevision copies environmentInstrumentId and does NOT copy environmentInstrument.
Implement the types, toStandardSnapshot fields, certificateStandards.ts, the converters,
updateDraftRecord's Pick (add environmentInstrumentId), commit (pre-read the equipment next to
the standards pre-read; issue check next to the environment checks at :1105-1120; write
environmentInstrument in the commit update) and createRevision until this file is green.
Run the full suite: everything green before Task 2.

## Task 2 — Traceability on the equipment record
- EquipmentRecord.traceability?, EquipmentInput.traceability?, service read converter.
- EquipmentDetailPage: a "Traceability" text box in the edit list next to Capacity, sent in the
  save payload (send "" when cleared, so clearing is saved); a "Traceability" FieldRow in the
  read view next to Capacity. Do NOT touch the registration wizard or the CSV export.
- One test on the real EquipmentDetailPage: typing "NIMT" and saving sends traceability: "NIMT".

## Task 3 — Temperature instrument picker on the record page
- In RecordEntryPage, directly above EnvironmentBlock, when template.roundCount > 0: a select
  "Temperature instrument" listing equipmentControlService.getAllEquipment() filtered to
  category === 'TMP', labelled "<id> — <name>", with an empty "— select —" option.
- On change: update state and save at once with updateDraftRecord({ environmentInstrumentId }).
  Include environmentInstrumentId in the Save Draft and Commit payloads where the other fields are
  named. Choosing the empty option clears it.
- Under the select, show warnings for the chosen device using the SAME rules as
  checkOptionWarnings (the status list and checkStandardDueDate); warn, never block. Write a small
  exported helper beside checkOptionWarnings rather than copying the rule list.
- Read-only (committed) record: show the frozen environmentInstrument as text
  ("<id> — <name>"), no select.
- Tests on the real RecordEntryPage: only TMP items listed; choosing saves the id; an overdue
  device shows the due-date warning; a committed record shows the frozen text; a template with
  roundCount 0 shows no picker.

## Task 4 — Report
Write docs/PHASE_49H_RESULT.md containing: pre-work output, test counts and tsc before and after
with reconciliation, every file:line changed with the reason, new test files with counts, anything
in this prompt that proved wrong or incomplete, and the owner checks below copied unchanged.

## Constraints
  - Touch ONLY the files named above plus the new test files and src/services/certificateStandards.ts.
    Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT touch firestore.rules, any PDF file, the registration wizard,
    equipmentExportService.ts, equipmentRegisterCsv.ts, FormulaHelpModal.tsx, formulaSuggestions.ts,
    formulaVariableList.ts, or Handsontable.
  - The thermometer does NOT reach formulas. No new formula variable.
  - Do NOT print anything: certificateStandardsList is for Stage 3; nothing calls it from a PDF now.
  - A missing value is "-" on the list, never an invented default.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
Owner checks on the dev server.
**Do not commit a record with complete data. A successful commit takes a real certificate number.**
1. **Equipment → CAL-FRC-003 → Edit:** type `NIMT` in Traceability and save. Reload: Traceability
   shows NIMT.
2. Open a record for a Compression Testing Machine item (template "test"). Above the temperature
   rounds there is **"Temperature instrument"**. Its list shows only CAL-TMP-… devices. Pick one,
   reload the page: it is still picked. If the chosen device is overdue or not Active, a warning
   appears under it.
3. Choose "— select —" (none) and press **Commit**: it is refused, and the list includes
   **"Environment: Temperature instrument has not been selected."**
4. RESULT file shows Task 1 green: one line per device with all ranges joined, the thermometer
   first with its Capacity, and "-" for any blank field.
