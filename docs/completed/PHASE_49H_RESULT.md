# Phase 49H Result — certificate standards list, temperature instrument, traceability

Date: 2026-10-10. Prompt: `docs/PHASE_49H_PROMPT_CERTIFICATE_STANDARDS.md` with
`docs/PHASE_49H_CORRECTION_TEST_FIXTURES.md` (owner ruling: Option A). The first run's stop report
was renamed to `docs/PHASE_49H_RESULT_STOPPED.md` (kept). Nothing committed.

## Pre-work
- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
  recovery/20251128-115142)
- `git worktree list`: one, `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`
- `git status --short | Measure-Object -Line`: 160 (158 at the stop + the stop report + the
  correction prompt)
- node processes: only 6 × `@modelcontextprotocol/server-pdf` (npm-cache). **No dev server is
  running.** Nothing runs from LIMS-New-Backup.

## Test counts and tsc

| | Files | Tests | tsc errors |
|---|---|---|---|
| Before | 157 | 2907 | 0 |
| After | 160 | 2938 | 0 |

Reconciliation: +3 new files, +31 new tests (23 + 2 + 6). 2907 + 31 = 2938. No existing test was
removed or skipped.

## New test files
| File | Tests |
|---|---|
| `src/services/__tests__/phase49hCertificateStandards.test.ts` (Task 1 gate) | 23 |
| `src/pages/equipment/__tests__/phase49hEquipmentTraceability.test.tsx` (Task 2) | 2 |
| `src/pages/__tests__/phase49hTemperatureInstrument.test.tsx` (Task 3) | 6 |

Task 1 gate coverage (all green):
- a. `toStandardSnapshot` copies `equipmentName` and `traceability`. Blank or whitespace-only
  traceability leaves the key absent. `buildStandardVariables` is unchanged.
- b. `certificateStandardsList`:
  - The thermometer is first, with Capacity as its range.
  - Blank capacity, serial and traceability print "-".
  - Two equations on one device give one line, "2–20 kN, 20–200 kN", even when the keys come in
    reverse order and the ids sort the other way.
  - The same range twice prints once (Change 2).
  - Mixed units keep equation-id order (Change 2).
  - Devices sort by id (003 before 004).
  - An equation missing rangeMin or rangeMax is skipped. A device with no range at all prints "-".
  - A pre-49H snapshot falls back to its displayName.
  - No thermometer and no standards gives `[]`.
- c. Commit:
  - No pick gives exactly `Environment: Temperature instrument has not been selected.`
  - A pick of `""` is treated the same as no pick.
  - A missing device gives `Environment: Temperature instrument CAL-TMP-999 was not found in
    Equipment Control.`, even with no required round (Change 2).
  - A pick that is present is frozen with name, capacity, serial, calibration and due date, and
    traceability. The standards carry equipmentName and traceability, and the stored document has
    no `undefined` values.
  - No required round and no pick: no new issue, and no instrument key is written.
  - A pick changed after the pre-read is refused (fails closed).
- d. The converters round-trip the new fields, with dates read back as `Date`. A record without them
  loads with both undefined.
- e. `createRevision` copies `environmentInstrumentId` and not `environmentInstrument`.

## Files changed (production), with reasons
- `src/types/index.ts`
  - `:832-839`: `ReferenceStandardSnapshot.equipmentName?` and `traceability?`.
  - `:846-860`: new `EnvironmentInstrumentSnapshot`.
  - `:1355-1363`: `CalibrationRecord.environmentInstrumentId?` and `environmentInstrument?`.
  - `:1488-1489`: `EquipmentRecord.traceability?`.
- `src/services/referenceStandardVariables.ts:369,376-377`: `toStandardSnapshot` writes
  `equipmentName` always, and `traceability` only when it is non-blank (trimmed).
- `src/services/certificateStandards.ts` (new):
  - `toEnvironmentInstrumentSnapshot`: writes a key only for a value that exists.
  - `certificateStandardsList`: implements the H4/H5/H6 rules and the Change 2 rules.
- `src/services/equipmentControlService.ts:74`: the read converter reads `traceability`.
  `:167-168`: `EquipmentInput.traceability?`.
- `src/services/calibrationRecordService.ts`
  - `:35,66-67`: new imports.
  - `:72-76`: `standardSnapshotToDocument` also accepts the instrument snapshot.
  - `:577-586`: read converter. A stored `""` reads back as absent.
  - `:646-647`: write converter.
  - `:981-984,1010-1011`: `updateDraftRecord` Pick and write.
  - `:1068-1078`: pre-read of the picked equipment, beside the standards pre-read.
  - `:1163-1178`: H2, the not-found check and the changed-pick check, placed right after the
    environment checks.
  - `:1323-1325`: the commit writes `environmentInstrument`, only when there is one.
  - `:1583-1585`: `createRevision` copies the pick.
- `src/services/referenceStandardOptions.ts:202,234-265`: new exported `checkEquipmentWarnings`
  (the status list and `checkStandardDueDate`). `checkOptionWarnings` now calls it, so the rule list
  lives in one place. Messages and order are unchanged.
- `src/pages/equipment/EquipmentDetailPage.tsx`
  - `:267`: the save payload sends `traceability` (trimmed, `""` when cleared).
  - `:309`: Traceability text box next to Capacity.
  - `:558`: Traceability row in the read view next to Capacity.
- `src/pages/RecordEntryPage.tsx`
  - `:49-56,76`: imports.
  - `:267-270`: TMP list state.
  - `:353-371`: the TMP list loads once, for a draft with roundCount > 0. A failed read shows a
    message and never blocks opening the record.
  - `:662-664`: the Save Draft payload includes the pick.
  - `:789-803`: `handleEnvironmentInstrumentChange` saves at once. A cleared pick stays as `""` in
    state, so Save Draft and Commit send the clear too.
  - `:948`: the Commit payload includes the pick.
  - `:1134-1194`: the picker above EnvironmentBlock. It holds "— select —" and "`<id> — <name>`",
    and shows warnings below. A committed record shows the frozen text instead of the select.

Not touched: `firestore.rules`, PDF files, the registration wizard, `equipmentExportService.ts`,
`equipmentRegisterCsv.ts`, FormulaHelpModal, formulaSuggestions, formulaVariableList, Handsontable.
No new formula variable. Nothing calls `certificateStandardsList` from a PDF.

## The 11 existing test files (Change 1)
| File | Before | After |
|---|---|---|
| src/services/__tests__/calibrationRecordService.test.ts | 88/88 | 88/88 |
| src/services/__tests__/phase49fDirections.test.ts | 46/46 | 46/46 |
| src/services/__tests__/phase49g2DirectionInputs.test.ts | 32/32 | 32/32 |
| src/services/__tests__/phase49dRecordInputs.test.ts | 41/41 | 41/41 |
| src/services/__tests__/phase49eEnvironmentRounds.test.ts | 40/40 | 40/40 |
| src/services/__tests__/phase49fNoDirectionsGate.test.ts | 14/14 | 14/14 |
| src/services/__tests__/phase49f2EmptyDirection.test.ts | 4/4 | 4/4 |
| src/services/__tests__/phase49bRecordUucVariables.test.ts | 30/30 | 30/30 |
| src/services/__tests__/phase49gSummaryInRowFormulas.test.ts | 25/25 | 25/25 |
| src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx | 10/10 | 10/10 |
| src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx | 8/8 | 8/8 |

"Before" means before any 49H code. With the 49H code and no fixture edits, 101 tests failed in
these 11 files.

**49F gate SHA-256:**
- Before: `579A3A1748167BF5F82F636B956E488AE989DB90BC4455F57F7852DF9815A4BE`
- After: `808929879FB2D5C8B044182A2E93DC737CEAB79B99B1A30BAEFE2F48F8FF682D`

**How the diffs were made:** 10 of the 11 files are untracked, and `calibrationRecordService.test.ts`
already had uncommitted changes, so `git diff` against HEAD would not isolate this phase. Each file
was copied before any edit, and the diffs below are `git diff --no-index` against those copies.

**Only allowed kinds of edit:**
- **a.** A TMP seed in `seedJob` (the gate has a new `seedThermometer()` called from
  `createGateDraft`), and `environmentInstrumentId: TMP_ID` in the shared helper. Where a test fills
  its own draft, the key is added to that call.
- **b.** The new keys in the gate's exact expectations.

**Every removed line:** the diff has 5, and each is a one-line call re-added with only
`environmentInstrumentId: TMP_ID` appended. No `expect` was removed, loosened or changed.

**Check that no test passes because of H2:** the 49H code was in place, but no test's fixture had a
pick yet. The test "refuses to commit a row whose standard cannot be loaded" in
`calibrationRecordService.test.ts` was still passing, but only because H2 now refused it. It got the
pick too, so it again proves the standard check. To confirm none remain, a temporary
`console.warn` marker in the H2 branch was run over the full suite (158 files / 2930 tests green).
It fired exactly twice, both in the new 49H tests ("a required round and no instrument…" and "a
cleared pick…"). No existing test reaches H2. The marker was removed.

### Full diffs

```diff
#### src/services/__tests__/calibrationRecordService.test.ts
@@ -60,2 +60,7 @@ function seedJob(jobId: string, itemId: string, equipmentTypeId: string, overrid
   });
+  // Phase 49H: the temperature instrument every committed draft names (H2).
+  store.set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
 }
@@ -103,2 +108,3 @@ const ITEM_ID = 'item1';
 const EQTYPE_ID = 'eqtype1';
+const TMP_ID = 'CAL-TMP-001';
 
@@ -108,2 +114,3 @@ async function setupDraft(): Promise<{ templateId: string; recordId: string }> {
   const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
+  await calibrationRecordService.updateDraftRecord(recordId, { environmentInstrumentId: TMP_ID });
   return { templateId, recordId };
@@ -337,3 +344,3 @@ describe('commitRecord — number allocation only at first commit', () => {
     const id1 = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
-    await calibrationRecordService.updateDraftRecord(id1, { rows: completeRows(), environment: completeEnvironment() });
+    await calibrationRecordService.updateDraftRecord(id1, { rows: completeRows(), environment: completeEnvironment(), environmentInstrumentId: TMP_ID });
     const result1 = await calibrationRecordService.commitRecord(id1, 'tech1');
@@ -341,3 +348,3 @@ describe('commitRecord — number allocation only at first commit', () => {
     const id2 = await calibrationRecordService.createDraftRecord('job2', 'item2', 'tech1');
-    await calibrationRecordService.updateDraftRecord(id2, { rows: completeRows(), environment: completeEnvironment() });
+    await calibrationRecordService.updateDraftRecord(id2, { rows: completeRows(), environment: completeEnvironment(), environmentInstrumentId: TMP_ID });
     const result2 = await calibrationRecordService.commitRecord(id2, 'tech1');
@@ -361,3 +368,3 @@ describe('commitRecord — number allocation only at first commit', () => {
     const id2 = await calibrationRecordService.createDraftRecord('job3', 'item3', 'tech1');
-    await calibrationRecordService.updateDraftRecord(id2, { rows: completeRows(), environment: completeEnvironment() });
+    await calibrationRecordService.updateDraftRecord(id2, { rows: completeRows(), environment: completeEnvironment(), environmentInstrumentId: TMP_ID });
     const result2 = await calibrationRecordService.commitRecord(id2, 'tech1');
@@ -387,3 +394,3 @@ describe('commitRecord — number allocation only at first commit', () => {
     await Promise.all(
-      ids.map((id) => calibrationRecordService.updateDraftRecord(id, { rows: completeRows(), environment: completeEnvironment() })),
+      ids.map((id) => calibrationRecordService.updateDraftRecord(id, { rows: completeRows(), environment: completeEnvironment(), environmentInstrumentId: TMP_ID })),
     );
@@ -835,2 +842,3 @@ describe('commitRecord — reference standard snapshotting (ADR-013 D6, ADR-014
       environment: completeEnvironment(),
+      environmentInstrumentId: TMP_ID,
     });
@@ -918,2 +926,3 @@ describe('commitRecord — reference standard snapshotting (ADR-013 D6, ADR-014
       environment: completeEnvironment(),
+      environmentInstrumentId: TMP_ID,
     });
@@ -951,2 +960,3 @@ describe('commitRecord — ADR-015 D7: conversion snapshot frozen at commit', ()
     const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
+    await calibrationRecordService.updateDraftRecord(recordId, { environmentInstrumentId: TMP_ID });
     return { templateId, recordId };
#### src/services/__tests__/phase49fDirections.test.ts
@@ -65,2 +65,3 @@ const ITEM_ID = 'item1';
 const EQTYPE_ID = 'eqtype1';
+const TMP_ID = 'CAL-TMP-001';
 
@@ -172,2 +173,7 @@ function seedJob() {
   });
+  // Phase 49H: the temperature instrument every draft names (H2).
+  store().set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
 }
@@ -254,3 +260,3 @@ async function setupDraft(
   const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
-  await calibrationRecordService.updateDraftRecord(recordId, { directions, environment: ENVIRONMENT, recordInputs });
+  await calibrationRecordService.updateDraftRecord(recordId, { directions, environment: ENVIRONMENT, recordInputs, environmentInstrumentId: TMP_ID });
   return { recordId, ruleId };
#### src/services/__tests__/phase49g2DirectionInputs.test.ts
@@ -59,2 +59,3 @@ const ITEM_ID = 'item1';
 const EQTYPE_ID = 'eqtype1';
+const TMP_ID = 'CAL-TMP-001';
 
@@ -153,2 +154,7 @@ function seedJob() {
   });
+  // Phase 49H: the temperature instrument every draft names (H2).
+  store().set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
 }
@@ -168,2 +174,3 @@ async function setupDraft(
     recordInputs,
+    environmentInstrumentId: TMP_ID,
   });
@@ -394,2 +401,3 @@ describe('commitRecord — a blank direction input blocks commit (G2-1)', () =>
       recordInputs: { TENS: true },
+      environmentInstrumentId: TMP_ID,
     });
@@ -452,2 +460,3 @@ describe('commitRecord — a direction template WITHOUT directionInputs is uncha
       recordInputs: { TENS: true },
+      environmentInstrumentId: TMP_ID,
     });
#### src/services/__tests__/phase49dRecordInputs.test.ts
@@ -85,2 +85,3 @@ const ITEM_ID = 'item1';
 const EQTYPE_ID = 'eqtype1';
+const TMP_ID = 'CAL-TMP-001';
 
@@ -119,2 +120,7 @@ function seedJob(item: { name?: string; equipmentTypeId?: string } = {}, overrid
   });
+  // Phase 49H: the temperature instrument every draft names (H2).
+  store().set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
 }
@@ -146,2 +152,3 @@ async function setupFilledDraft(
     ...(recordInputs ? { recordInputs } : {}),
+    environmentInstrumentId: TMP_ID,
   });
#### src/services/__tests__/phase49eEnvironmentRounds.test.ts
@@ -105,2 +105,3 @@ const ITEM_ID = 'item1';
 const EQTYPE_ID = 'eqtype1';
+const TMP_ID = 'CAL-TMP-001';
 
@@ -137,2 +138,7 @@ function seedJob() {
   });
+  // Phase 49H: the temperature instrument every draft names (H2).
+  store().set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
 }
@@ -162,2 +168,3 @@ async function setupDraft(
     recordInputs,
+    environmentInstrumentId: TMP_ID,
   });
#### src/services/__tests__/phase49fNoDirectionsGate.test.ts
@@ -87,2 +87,3 @@ const EQUATION_ID = 'eq-1-10N';
 const STD_ID = `${EQUIP_ID}::${EQUATION_ID}`;
+const TMP_ID = 'CAL-TMP-001';
 
@@ -149,2 +150,10 @@ function seedStandard() {
 
+/** Phase 49H: the temperature instrument the draft names (H2). */
+function seedThermometer() {
+  store().set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
+}
+
 async function seedRule(): Promise<string> {
@@ -251,2 +260,3 @@ async function createGateDraft(): Promise<{ templateId: string; recordId: string
   seedStandard();
+  seedThermometer();
   const ruleId = await seedRule();
@@ -263,2 +273,3 @@ async function fillGateDraft(recordId: string) {
     recordInputs: INPUT_VALUES,
+    environmentInstrumentId: TMP_ID,
   });
@@ -305,2 +316,3 @@ describe('49F gate — the draft document of a template without directions', ()
       reportUnit: 'kN',
+      environmentInstrumentId: TMP_ID,
       createdAt: TS,
@@ -345,2 +357,3 @@ describe('49F gate — commitRecord for a template without directions', () => {
       reportUnit: 'kN',
+      environmentInstrumentId: TMP_ID,
       createdAt: TS,
@@ -352,2 +365,3 @@ describe('49F gate — commitRecord for a template without directions', () => {
           displayName: 'Force transducer — 1-10 N',
+          equipmentName: 'Force transducer',
           equipmentCode: EQUIP_ID,
@@ -363,2 +377,3 @@ describe('49F gate — commitRecord for a template without directions', () => {
       },
+      environmentInstrument: { equipmentId: TMP_ID, name: 'Thermometer', serialNumber: 'TMP-SN-1', capturedAt: TS },
       conversionSnapshots: {
@@ -396,2 +411,3 @@ describe('49F gate — commitRecord for a template without directions', () => {
       recordInputs: { REV: true },
+      environmentInstrumentId: TMP_ID,
     });
@@ -422,2 +438,3 @@ describe('49F gate — commitRecord for a template without directions', () => {
       recordInputs: INPUT_VALUES,
+      environmentInstrumentId: TMP_ID,
     });
@@ -444,2 +461,3 @@ describe('49F gate — commitRecord for a template without directions', () => {
       recordInputs: INPUT_VALUES,
+      environmentInstrumentId: TMP_ID,
     });
@@ -479,2 +497,3 @@ describe('49F gate — createRevision for a template without directions', () =>
       recordInputs: INPUT_VALUES,
+      environmentInstrumentId: TMP_ID,
       supersedes: recordId,
#### src/services/__tests__/phase49f2EmptyDirection.test.ts
@@ -34,2 +34,3 @@ const ITEM_ID = 'item1';
 const EQTYPE_ID = 'eqtype1';
+const TMP_ID = 'CAL-TMP-001';
 
@@ -109,2 +110,7 @@ function seedJob() {
   });
+  // Phase 49H: the temperature instrument every draft names (H2).
+  store().set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
 }
@@ -123,2 +129,3 @@ async function setupDraft(
     recordInputs,
+    environmentInstrumentId: TMP_ID,
   });
#### src/services/__tests__/phase49bRecordUucVariables.test.ts
@@ -75,2 +75,3 @@ const ITEM_ID = 'item1';
 const EQTYPE_ID = 'eqtype1';
+const TMP_ID = 'CAL-TMP-001';
 
@@ -107,2 +108,7 @@ function seedJob(item: { resolution?: string; unit?: string }, overrides: Partia
   });
+  // Phase 49H: the temperature instrument every draft names (H2).
+  store().set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
 }
@@ -130,2 +136,3 @@ async function setupFilledDraft(item: { resolution?: string; unit?: string }): P
     environment: [{ roundIndex: 1, temperatureC: 20, relativeHumidity: 50 }],
+    environmentInstrumentId: TMP_ID,
   });
#### src/services/__tests__/phase49gSummaryInRowFormulas.test.ts
@@ -310,2 +310,3 @@ const JOB_ID = 'job1';
 const ITEM_ID = 'item1';
+const TMP_ID = 'CAL-TMP-001';
 
@@ -321,2 +322,7 @@ function seedJob() {
   });
+  // Phase 49H: the temperature instrument every draft names (H2).
+  store().set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
 }
@@ -337,2 +343,3 @@ describe('commitRecord stores the row values computed from FN', () => {
       environment: ENVIRONMENT,
+      environmentInstrumentId: TMP_ID,
       reportUnit: 'N',
@@ -357,2 +364,3 @@ describe('commitRecord stores the row values computed from FN', () => {
       environment: ENVIRONMENT,
+      environmentInstrumentId: TMP_ID,
       reportUnit: 'N',
@@ -371,2 +379,3 @@ describe('commitRecord stores the row values computed from FN', () => {
       environment: ENVIRONMENT,
+      environmentInstrumentId: TMP_ID,
       recordInputs: { TENS: true, COMP: true },
#### src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx
@@ -93,2 +93,3 @@ const ITEM_ID = 'item1';
 const EQTYPE_ID = 'eqtype1';
+const TMP_ID = 'CAL-TMP-001';
 
@@ -114,2 +115,7 @@ function seedJob() {
   });
+  // Phase 49H: the temperature instrument every draft names (H2).
+  store().set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
 }
@@ -305,2 +311,3 @@ describe('a template WITH directions', () => {
       recordInputs: { TENS: true, COMP: false },
+      environmentInstrumentId: TMP_ID,
     });
#### src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx
@@ -85,2 +85,3 @@ const ITEM_ID = 'item1';
 const EQTYPE_ID = 'eqtype1';
+const TMP_ID = 'CAL-TMP-001';
 
@@ -106,2 +107,7 @@ function seedJob() {
   });
+  // Phase 49H: the temperature instrument every draft names (H2).
+  store().set(`equipmentControl/${TMP_ID}`, {
+    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
+    version: 0,
+  });
 }
@@ -269,2 +275,3 @@ describe('direction input boxes on the record screen', () => {
       recordInputs: { TENS: true, COMP: false },
+      environmentInstrumentId: TMP_ID,
     });
```

## What in the prompts proved wrong or incomplete
1. **H2 broke 99/101 existing tests, and the claim about snapshot tests was wrong.** Both were
   reported in `PHASE_49H_RESULT_STOPPED.md` and settled by the correction. With the final code,
   101 tests failed before the fixture edits. The extra 2 (in 49E) are exact issue-list
   assertions that the stop probe's one-line check did not reach.
2. **"A template with no rounds" cannot exist once published.** `verifyTemplate` refuses
   `roundCount < 1` (`recorderTemplateValidation.ts:131`). The commit test reaches "no required
   round" through a round gated by an unticked box (`requiredWhen`). The page test for
   "roundCount 0 shows no picker" edits the pinned snapshot directly. In practice every published
   template shows the picker. H2 applies only when a round is actually required.
3. **The 49F gate's own header says it is "left unedited afterwards".** It was edited here under the
   owner's Option A ruling (additions only, see diff). Its header comment was not changed, because
   comments are not an allowed edit.
4. **A `traceability?` field already existed** on the retired `ReferenceStandard` type
   (`src/types/index.ts:770`, present in HEAD). 49H does not use or change it.
5. **Line numbers in the prompt had drifted a little** (e.g. the read converter is `:532-595`, not
   `:540-568`). The places themselves were all as described.
6. **Change 2 sort rule, as implemented.** When every ranged equation of a device has the same
   outputUnit, the ranges sort by rangeMin (then rangeMax). When the units differ, the whole list
   keeps equation-id order, with no partial sort within each unit. Repeated range text is dropped
   after sorting.
7. **Not covered by the prompt (my choices, please confirm):**
   - A pick that changes between the pre-read and the transaction is refused with the new message
     `Environment: Temperature instrument changed while committing. Reopen the record and try
     again.`
   - Clearing the pick stores `""`, which reads back as absent.
   - A saved pick that is no longer a TMP item still shows in the select, as
     "`<id>` — not in the temperature instrument list", so the screen never shows "— select —"
     while a value is stored.
   - A committed record with no frozen instrument (pre-49H, or nothing picked) shows "—".
   - The equipment read view shows Traceability only when set, the same as Capacity.
8. **Warnings follow the reference-standard rules exactly.** "Due soon" does not warn: it is not on
   the status list, and the due date has not yet passed. An overdue device warns through the
   due-date rule.
9. **Registration wizard and CSV export** have no Traceability (constraint). A new device gets its
   traceability through Edit after registration.

## Not verified in a browser
No dev server is running, and the screens need the owner's sign-in, so the owner checks below are
pending. Everything above is from the test suite.

## Owner checks (dev server)
**Do not commit a record with complete data. A successful commit takes a real certificate number.**
1. **Equipment → CAL-FRC-003 → Edit:** type `NIMT` in Traceability and save. Reload: Traceability
   shows NIMT.
2. Open a record for a Compression Testing Machine item (template "test"). Above the temperature
   rounds there is **"Temperature instrument"**. Its list shows only CAL-TMP-… devices. Pick one,
   reload the page: it is still picked. If the chosen device is overdue or not Active, a warning
   appears under it.
3. Fill in every required temperature (the Commit button stays grey until they are filled),
   choose "— select —" for Temperature instrument, and press **Commit**: it is refused, and the
   list includes **"Environment: Temperature instrument has not been selected."**
4. RESULT file shows Task 1 green: one line per device with all ranges joined, the thermometer
   first with its Capacity, and "-" for any blank field.
