# Phase 50C correction — Result

**Status: done.** The Job item's certificate number, calibration date and method are frozen on the record
at commit. A blank certificate number or calibration date blocks commit and takes no number. A blank
method still commits. Old records read normally.

- New test: 16 tests. 15 failed before the source change, for the right reasons. All 16 pass after.
- Existing tests: changed only by F1/F2. Every changed line is listed in §4.
- `npm test`: **172 files, 3131 tests, 0 failed** (171 + 1 files, 3115 + 16 tests).
- `npx tsc --noEmit`: **0 errors**.
- Nothing committed, stashed, deployed or moved. No dev server started.

---

## 1. Pre-work (2026-10-12, before any edit)

```
git branch         -> * feature/trace-ui   (other local branches: feature/analysis-module,
                      feature/calculation-trace, feature/ci-test-gate, feature/data-recorder,
                      master, recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list  -> C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (one worktree only)
git status         -> 230 entries (M and ??), saved to the session scratchpad for the §10 comparison
```

node.exe processes (full command lines):

| PID | Command line |
|---|---|
| 15072, 9180, 16100 | `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs\node_modules\npm\bin\npx-cli.js" -y @modelcontextprotocol/server-pdf --stdio` |
| 38336, 29188, 31908 | `"node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio` |

- These are the PDF viewer helpers, run from the npx cache. None is the project.
- **No dev server was running.** None was started.
- `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` exists inside the project folder. No process runs from it.
- All work was done in `C:\Users\seela\Desktop\LIMS-New`.

**Baseline**
- `npm test`: **171 files passed, 3115 tests passed, 0 failed.**
- `npx tsc --noEmit`: **0 errors.**

Both match the totals the prompt expected.

Before editing, every file this session would touch was copied to the session scratchpad. This
covers the 15 existing test files and the two source files. 14 of the test files are untracked (`??`),
so `git diff` cannot show their history. Every before → after in §4 is a diff against those copies.

---

## 2. Task 1 — the new test, failing first, then passing

`src/services/__tests__/phase50cFreezeJobItem.test.ts`. It uses the fakeFirestore mock exactly as
`phase49bRecordUucVariables.test.ts:19-22` does. Its full content is in §6.

How the tests cover the 8 proofs:

| Proof | Test(s) |
|---|---|
| 1. Draft A/2026-10-01/M1 → Job edited to B/2026-10-05/M2 → commit freezes B/2026-10-05/M2 | "a draft shows the values as at creation; commit freezes the edited values" (checks the read and the stored document); also "trims the three values" |
| 2. Blank certificate number refused; message names it and says fill it on the Job; stays draft; counter unchanged | "certificate number blank" / "whitespace only" / "absent from the Job item" / "a draft created with a good number is refused when the Job number became blank" / "a revision is held to the same rule, and the counter keeps its number" (counter stays at 1 after a refused revision) |
| 3. Blank calibration date refused | "calibration date blank" / "whitespace only" / "absent from the Job item" |
| 4. Both blank → one refusal listing both | "both blank: one refusal listing both" |
| 5. Blank method commits, frozen '' | "method '': commits, frozen as ''" / "method absent from the Job item" |
| 6. Idempotent retry does not read the Job, same number | "does not read the Job again and returns the same number" (Job deleted before retry) |
| 7. Pre-50C record reads both keys as '' and everything else unchanged | "reads calibrationDate and calibrationMethods as '' and every other field unchanged" |
| 8. 49B resolution/unit still frozen in the same commit | "still freezes resolution and unit exactly as 49B did, and changes nothing else" |

Every refusal test goes through one helper, `expectRefused`. It checks:
- the error is `RecordNotCommittableError`;
- the stored record is the same object at the same version (nothing written);
- the counter document is unchanged;
- the record reads back as `draft` with no `recordNumber`.

### Failing output (new test alone; no source or fixture change yet)

```
 ❯ src/services/__tests__/phase50cFreezeJobItem.test.ts (16 tests | 15 failed) 89ms
   × ... > a draft shows the values as at creation; commit freezes the edited values
     → expected undefined to be '2026-10-01' // Object.is equality
   × ... > trims the three values before freezing them
     → expected 'A' to be 'B' // Object.is equality
   × ... > still freezes resolution and unit exactly as 49B did, and changes nothing else
     → expected { name: 'Load cell', …(9) } to deeply equal { name: 'Load cell', …(11) }
   × ... > certificate number blank: refused, naming the certificate number
     → expected { recordNumber: 'FRZ-001' } to be an instance of RecordNotCommittableError
   × ... > certificate number whitespace only: refused, naming the certificate number
     → expected { recordNumber: 'FRZ-001' } to be an instance of RecordNotCommittableError
   × ... > certificate number absent from the Job item: refused the same way
     → expected { recordNumber: 'FRZ-001' } to be an instance of RecordNotCommittableError
   × ... > a draft created with a good number is refused when the Job number became blank
     → expected { recordNumber: 'FRZ-001' } to be an instance of RecordNotCommittableError
   × ... > calibration date blank: refused, naming the calibration date
     → expected { recordNumber: 'FRZ-001' } to be an instance of RecordNotCommittableError
   × ... > calibration date whitespace only: refused, naming the calibration date
     → expected { recordNumber: 'FRZ-001' } to be an instance of RecordNotCommittableError
   × ... > calibration date absent from the Job item: refused the same way
     → expected { recordNumber: 'FRZ-001' } to be an instance of RecordNotCommittableError
   × ... > both blank: one refusal listing both
     → expected { recordNumber: 'FRZ-001' } to be an instance of RecordNotCommittableError
   × ... > a revision is held to the same rule, and the counter keeps its number
     → expected { recordNumber: 'FRZ-002' } to be an instance of RecordNotCommittableError
   × ... > method '': commits, frozen as ''
     → expected undefined to be '' // Object.is equality
   × ... > method absent from the Job item: commits, frozen as ''
     → expected undefined to be '' // Object.is equality
   ✓ ... > idempotent retry > does not read the Job again and returns the same number
   × ... > a record committed before 50C > reads calibrationDate and calibrationMethods as '' ...
     → expected undefined to be '' // Object.is equality
 Test Files  1 failed (1)
      Tests  15 failed | 1 passed (16)
```

Each failure has the right cause:
- The draft has no calibration date.
- Commit keeps the draft-time `'A'`.
- A blank certificate number or date still commits **and takes a number**: `FRZ-001`, and `FRZ-002` for the revision.
- The method is never frozen.
- An old record reads the keys as `undefined`.

Proof 6 passes before the change, as expected. It re-asserts existing behaviour.

### Passing output (after Task 3)

```
 ✓ ... (D1, D2, D4) > a draft shows the values as at creation; commit freezes the edited values
 ✓ ... (D1, D2, D4) > trims the three values before freezing them
 ✓ ... (D1, D2, D4) > still freezes resolution and unit exactly as 49B did, and changes nothing else
 ✓ ... (D5, D6) > certificate number blank: refused, naming the certificate number
 ✓ ... (D5, D6) > certificate number whitespace only: refused, naming the certificate number
 ✓ ... (D5, D6) > certificate number absent from the Job item: refused the same way
 ✓ ... (D5, D6) > a draft created with a good number is refused when the Job number became blank
 ✓ ... (D5, D6) > calibration date blank: refused, naming the calibration date
 ✓ ... (D5, D6) > calibration date whitespace only: refused, naming the calibration date
 ✓ ... (D5, D6) > calibration date absent from the Job item: refused the same way
 ✓ ... (D5, D6) > both blank: one refusal listing both
 ✓ ... (D5, D6) > a revision is held to the same rule, and the counter keeps its number
 ✓ ... (D7) > method '': commits, frozen as ''
 ✓ ... (D7) > method absent from the Job item: commits, frozen as ''
 ✓ ... idempotent retry > does not read the Job again and returns the same number
 ✓ ... a record committed before 50C > reads calibrationDate and calibrationMethods as '' and every other field unchanged
 Test Files  1 passed (1)
      Tests  16 passed (16)
```

**One fix to my own new test after the first full run.** In that run, proof 7 failed once. It
compared two reads of the same record, and `committedAt` differed by 1 ms.
- The cause is the fake, not the service. `fakeFirestore.ts:223` makes `Timestamp.now()` return
  `{ toDate: () => new Date() }`, so a `serverTimestamp()` field gives a new Date on every read.
- I changed the test to compare `committedAt` on the stored document by identity, and every other
  field by `toEqual`.
- The test still fails on the old code at the earlier `calibrationDate` check.
- After the fix it passed 5 times in a row alone, and in the full run.

This was the new file only. No existing test was involved.

---

## 3. Task 2a — page/hook tests that call `commitRecord(`

| Test | REAL or MOCKED | Evidence |
|---|---|---|
| `src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx` | **REAL** | `:27-28` mocks only `../../services/firebase` with `createFakeFirestore`; `:79` imports the real `calibrationRecordService`; `:314` commits and expects success |
| `src/pages/__tests__/phase49hTemperatureInstrument.test.tsx` | **REAL** | `:22-23` mocks only `../../services/firebase`; `:59` real service; `:244` commits and expects success |
| `src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx` | **REAL** | `:22-23` mocks only `../../services/firebase`; `:72` real service; `:278` commits and expects success |
| `src/modules/recorder/hooks/__tests__/useDraftAutosave.test.tsx` | **MOCKED** | `:12-15` `vi.mock('../../../../services/calibrationRecordService', ...)` with `commitRecord: (...args) => mocks.commitRecord(...args)`; `:78` asserts it is never called |

- The three REAL tests got F1 on their Job item seed. They are not in 50C RESULT §3, but Task 2a allows F1 on a REAL one.
- `useDraftAutosave` was not touched.

I also checked the two other files that mention `commitRecord`/`createRevision`:
- `CalculationTraceModal.test.tsx:26-28` mocks the service and asserts `commitRecord` is not called.
- `phase49gPre49GMockup.ts:68` mentions it only in a comment.

Neither needed a change.

---

## 4. Every changed line in existing tests

F1 values everywhere: `certificateNumber: 'CERT-TEST-001'`, `calibrationDate: '2026-10-01'`.

None of the seeds had a `calibrationMethods` key. The seeds are untyped `store().set` data, so the type
does not require one, and **none was added to any seed**.

Line numbers below are from the copies saved before editing (before) and the files now (after).

### Single-seed files (F1 only, the same two-line change in each)

| File | Before | After | Label |
|---|---|---|---|
| `src/services/__tests__/phase49fDirections.test.ts` | `:167` `certificateNumber: '',` | `:167` `certificateNumber: 'CERT-TEST-001',` `:168` `calibrationDate: '2026-10-01',` | F1 |
| `src/services/__tests__/phase49dRecordInputs.test.ts` | `:112` `certificateNumber: '',` | `:112-113` as above | F1 |
| `src/services/__tests__/phase49g2DirectionInputs.test.ts` | `:148` `certificateNumber: '',` | `:148-149` as above | F1 |
| `src/services/__tests__/phase49bRecordUucVariables.test.ts` | `:100` `certificateNumber: '',` | `:100-101` as above | F1 |
| `src/services/__tests__/phase49hCertificateStandards.test.ts` | `:343` `certificateNumber: '',` | `:343-344` as above | F1 |
| `src/services/__tests__/phase49eEnvironmentRounds.test.ts` | `:132` `certificateNumber: '',` | `:132-133` as above | F1 |
| `src/services/__tests__/phase49f2EmptyDirection.test.ts` | `:104` `certificateNumber: '',` | `:104-105` as above | F1 |
| `src/services/__tests__/phase49kBlankRowsInSummaries.test.ts` | `:333` `certificateNumber: '',` | `:333-334` as above | F1 |
| `src/services/__tests__/phase49lBlankRowsAndTraceCause.test.ts` | `:348` `certificateNumber: '',` | `:348-349` as above | F1 |
| `src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx` | `:109` `certificateNumber: '',` | `:109-110` as above | F1 |
| `src/pages/__tests__/phase49hTemperatureInstrument.test.tsx` | `:87` `certificateNumber: '',` | `:87-88` as above | F1 |
| `src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx` | `:101` `certificateNumber: '',` | `:101-102` as above | F1 |

### `src/services/__tests__/phase49gSummaryInRowFormulas.test.ts` (seed had no certificateNumber key)

```
- :317      equipment: [{ id: ITEM_ID, name: 'UTM', resolution: '0.1', unit: 'N', equipmentTypeId: 'eqtype1' }],
+ :317      equipment: [{ id: ITEM_ID, name: 'UTM', resolution: '0.1', unit: 'N', certificateNumber: 'CERT-TEST-001', calibrationDate: '2026-10-01', equipmentTypeId: 'eqtype1' }],
```
F1.

### `src/services/__tests__/calibrationRecordService.test.ts`

```
  seed (F1)
- :53           certificateNumber: '',
+ :53           certificateNumber: 'CERT-TEST-001',
+ :54           calibrationDate: '2026-10-01',

  "captures the context snapshot from job and item at creation"
- :178      certificateNumber: '',
+ :179      certificateNumber: 'CERT-TEST-001',      <- F1 (repeats the fixture value)
+ :180      calibrationDate: '2026-10-01',           <- F2
+ :181      calibrationMethods: '',                  <- F2 (the seed has no method, so the draft freezes '')
```

### `src/services/__tests__/phase49fNoDirectionsGate.test.ts`

`ITEM_SNAPSHOT` is **both** the Job item seed (`:117`: `equipment: [{ id: ITEM_ID, ...ITEM_SNAPSHOT, equipmentTypeId }]`)
**and** the expected item. So the F1 values go in the constant, which reaches both the seed and the
expectations. `calibrationMethods: ''` goes only at the expectation sites, so the seed is not given a
method.

```
  ITEM_SNAPSHOT (seed via :117, and expectation)
- :112   certificateNumber: '',
+ :112   certificateNumber: 'CERT-TEST-001',          <- F1 (seed; and the expectation repeats it)
+ :113   calibrationDate: '2026-10-01',               <- F1 (seed) and F2 (expectation)

  createDraftRecord writes exactly these fields
- :289      contextSnapshot: { job: JOB_SNAPSHOT, item: ITEM_SNAPSHOT, capturedAt: TS },
+ :290      contextSnapshot: { job: JOB_SNAPSHOT, item: { ...ITEM_SNAPSHOT, calibrationMethods: '' }, capturedAt: TS },   <- F2
  updateDraftRecord writes exactly the given fields
- :309      (same line as :289)
+ :310      (same replacement)                                                                                       <- F2
  commitRecord writes exactly these fields
- :350      (same line as :289)
+ :351      (same replacement)                                                                                       <- F2
  reads back through getRecordById
- :401    expect(record!.contextSnapshot.item).toEqual(ITEM_SNAPSHOT);
+ :402    expect(record!.contextSnapshot.item).toEqual({ ...ITEM_SNAPSHOT, calibrationMethods: '' });                <- F2
  createRevision writes exactly these fields
- :492      (same line as :289)
+ :493      (same replacement)                                                                                       <- F2
```

The prompt named `:344-350` and `:401`. The other three sites (`:289`, `:309`, `:492`) also compare
the whole item, because 50C Task 3a makes every draft carry the two keys. They are covered by "any
other place found that does the same".

**Check:**
- No assertion was removed, skipped, `.only`-ed, or loosened. Every `toEqual` is still a `toEqual`.
- No expected issue list, count or message was changed.
- Nothing in `src/services/__tests__/fixtures/` was touched.
- The diffs against the saved copies hold only the lines above. Line endings are unchanged in every file (see §9 item 6).

---

## 5. Task 2d — `npm test` after the fixture edits, before any source change

```
 Test Files  4 failed | 168 passed (172)
      Tests  22 failed | 3109 passed (3131)
```

| Failing | Why |
|---|---|
| 15 tests in the new `phase50cFreezeJobItem.test.ts` | Expected: no source change yet (§2) |
| `calibrationRecordService.test.ts` › captures the context snapshot from job and item at creation | **F2.** Expects `calibrationDate`/`calibrationMethods` on the draft item; the old `buildContextSnapshot` does not write them |
| `phase49fNoDirectionsGate.test.ts` › createDraftRecord writes exactly these fields | **F2**, same reason (draft document) |
| `phase49fNoDirectionsGate.test.ts` › updateDraftRecord writes exactly the given fields | **F2**, same reason |
| `phase49fNoDirectionsGate.test.ts` › commitRecord writes exactly these fields | **F2.** The old commit write-back does not add the keys |
| `phase49fNoDirectionsGate.test.ts` › reads back through getRecordById | **F2**, same reason |
| `phase49fNoDirectionsGate.test.ts` › createRevision writes exactly these fields | **F2.** The revision draft comes from the old `buildContextSnapshot` |
| `pdfTemplateRenderer.test.ts` › treb-table uses Thai-safe font pipeline for normal and merged cells | **Not a fixture effect: a timeout under full-suite load.** `Error: Test timed out in 5000ms` at `:459`. Re-run alone: 34/34 passed, this test in 843 ms. The file imports none of the edited files, and Vitest isolates each test file. It passed in both later full runs. Both `pdfTemplateRenderer.test.ts` and `pdfTemplateRenderer.ts` were already modified before this session (last written 8 Oct and 12 Oct 13:58) and were not touched. |

Every other pre-existing test passed, including all F1-only files and the three page tests. So F1 by
itself changed nothing the old code checks. The timeout is reported because the prompt says "nothing
else may fail". I judged it unrelated after checking the evidence above, and continued.

---

## 6. Source changes

### `src/types/index.ts` — `RecordContextSnapshot.item`, `:1241-1244` (added)
```ts
    /** Phase 50C: frozen from the Job item at commit (D4); '' when blank or on a record committed before 50C. */
    calibrationDate: string;
    /** Phase 50C: frozen from the Job item at commit (D4); '' when blank or on a record committed before 50C. */
    calibrationMethods: string;
```
This is 50C Task 2: the two keys are required on the snapshot item.

### `src/services/calibrationRecordService.ts`

| Lines (now) | Block | Change and reason |
|---|---|---|
| `:550-555` | `documentToRecord` (Task 3e, read) | `item` spreads the stored item, then sets `calibrationDate` / `calibrationMethods` to the stored value `?? ''`. A record committed before 50C reads both as `''` (proof 7). |
| `:749-751` | `buildContextSnapshot` (Task 3a) | Also copies `calibrationDate` and `calibrationMethods` (`\|\| ''`), so a draft shows them. |
| `:1103-1110` | 49B pre-read (Task 3b) | New variable `currentItemCertificate`, separate from `currentItemUuc` as 50C RESULT §5 asked. `currentItemUuc` still goes alone into `environmentToEnvMap` and `evaluateDirectionsForCommit`. |
| `:1121-1125` | 49B pre-read (Task 3b) | Filled from the **same** `item` lookup (`:1113`): `(item.x \|\| '').trim()` for all three. No second Job read. |
| `:1215` | transaction (fail-closed check) | `if (!currentItemUuc \|\| !currentItemCertificate)`. The two are set together, so this only gives TypeScript the narrowing. A draft whose pre-read was not a draft still throws "The record changed while committing". |
| `:1219-1226` | transaction, next to the other `issues.push` checks (Task 3c) | A blank certificate number pushes `Certificate number is blank on the Job item. Fill it in on the Job, then commit again.` A blank calibration date pushes `Calibration date is blank on the Job item. Fill it in on the Job, then commit again.` The method is not checked (D7). Both checks run before `issues.length > 0` refuses, which is before the number is allocated, so a refusal takes no number. |
| `:1371-1375` | `contextSnapshot` write (Task 3d) | Also sets `item.certificateNumber`, `item.calibrationDate`, `item.calibrationMethods` from the pre-read, beside `resolution`/`unit`. Every other key is still written back as stored. |

Not changed:
- `recordToDocument` `:621-624` (Task 3e, write) needed nothing. Its only callers are create (`:970`)
  and revision (`:1637`), and both pass a snapshot from `buildContextSnapshot`, which now has the keys.
- The idempotent retry still returns before any of this. The pre-read only runs for a draft.

**Revision path (Task 3f).** Nothing was changed there.
- `createRevision` builds the new draft's snapshot with `buildContextSnapshot(job, item)` (`:1610`) from
  the Job as it is when the revision is made. Through 3a, the revision draft now also shows that
  moment's calibration date and method.
- When the revision is committed, `commitRecord` re-reads the Job again. It freezes the three values as
  they are then, and refuses on a blank certificate number or date.
- The test "a revision is held to the same rule, and the counter keeps its number" proves this: the
  counter stays at 1.

### Line counts for this session's changes (against the saved copies)

```
src/services/calibrationRecordService.ts   +38 -2
src/types/index.ts                         +4  -0
src/services/__tests__/phase50cFreezeJobItem.test.ts   new, 402 lines
existing tests: see §4 (15 files, +37 -21 in total)
```

### `git diff --stat` for the tracked files touched

```
 .../__tests__/calibrationRecordService.test.ts     |  27 +-
 src/services/calibrationRecordService.ts           | 585 +++++++++++++++++++--
 src/types/index.ts                                 | 192 ++++++-
 3 files changed, 759 insertions(+), 45 deletions(-)
```
These counts are against HEAD (`53d04b2`). Most of them are uncommitted work from earlier phases that
was already there at the start. This session's part is the line counts above. The other 14 edited test
files are untracked, so `git diff` does not cover them.

Git also printed `warning: in the working copy of 'src/types/index.ts', CRLF will be replaced by LF`.
The file was already CRLF before this session, and its line endings are unchanged: 1733 CR / 1733 LF
before, 1737 / 1737 after.

### The new test file, in full

```ts
/**
 * phase50cFreezeJobItem.test.ts
 *
 * Phase 50C: commitRecord reads the Job item's certificate number,
 * calibration date and method AS THEY ARE AT COMMIT (owner decision D4) and
 * freezes them on the record, beside the 49B resolution and unit.
 *   - a blank certificate number (D5) or calibration date (D6) refuses the
 *     commit, keeps the draft, and takes no record number
 *   - a blank method (D7) still commits, frozen as ''
 *   - a record committed before 50C reads both new keys back as ''
 *
 * Uses the same fake Firestore, seeded the same way, as
 * phase49bRecordUucVariables.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, Job, RecorderTemplate } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

function baseTemplate(): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Freeze test',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['FRZ'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
          { id: 'RESN', label: 'Resolution in N', order: 1, type: 'formula', expression: 'UUC_RES * UUC_TO_N' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  };
}

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

const CERT_ISSUE = 'Certificate number is blank on the Job item. Fill it in on the Job, then commit again.';
const DATE_ISSUE = 'Calibration date is blank on the Job item. Fill it in on the Job, then commit again.';

type ItemFields = {
  certificateNumber?: string;
  calibrationDate?: string;
  calibrationMethods?: string;
  resolution?: string;
  unit?: string;
};

const FILLED: ItemFields = {
  certificateNumber: 'A',
  calibrationDate: '2026-10-01',
  calibrationMethods: 'M1',
  resolution: '0.01',
  unit: 'N',
};

function seedJob(item: ItemFields, overrides: Partial<Job> = {}) {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Test Job',
      customerName: 'Acme Labs',
      customerAddress: '123 Main St',
      customerContact: 'Jane Doe',
      customerEmail: 'jane@acme.test',
      customerPhone: '555-1234',
      assignedStaff: 'Tech One',
      receivedDate: '2026-01-01',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Load cell',
          manufacturer: 'Acme',
          model: 'X100',
          serialNumber: 'SN-1',
          assetTag: 'AT-1',
          accessories: 'None',
          machineLocation: 'Lab A',
          equipmentTypeId: EQTYPE_ID,
          ...item,
        },
      ],
      ...overrides,
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

/** Replaces fields of the job item in place, as an edit on the Job would. */
function editJobItem(item: ItemFields) {
  const entry = store().get(`jobs/${JOB_ID}`)!;
  const equipment = entry.data.equipment.map((eq: any) => (eq.id === ITEM_ID ? { ...eq, ...item } : eq));
  store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, equipment }, version: entry.version + 1 });
}

/** Removes a field from the job item, as a Job saved without it would be. */
function removeJobItemField(field: keyof ItemFields) {
  const entry = store().get(`jobs/${JOB_ID}`)!;
  const equipment = entry.data.equipment.map((eq: any) => {
    if (eq.id !== ITEM_ID) return eq;
    const { [field]: _removed, ...rest } = eq;
    return rest;
  });
  store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, equipment }, version: entry.version + 1 });
}

async function seedActiveTemplate(): Promise<string> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate();
  const id = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

async function setupFilledDraft(item: ItemFields = FILLED): Promise<{ templateId: string; recordId: string }> {
  seedJob(item);
  const templateId = await seedActiveTemplate();
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ CAL_NOM: 100 }] as CalibrationRecord['rows'],
    environment: [{ roundIndex: 1, temperatureC: 20 }],
    environmentInstrumentId: TMP_ID,
  });
  return { templateId, recordId };
}

/** Commits and expects a refusal; returns its issues. The record must be untouched. */
async function expectRefused(recordId: string, templateId: string): Promise<string[]> {
  const counterKey = `recordNumberCounters/${templateId}`;
  const counterBefore = store().get(counterKey);
  const recordBefore = store().get(`records/${recordId}`)!;

  const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
  expect(error).toBeInstanceOf(RecordNotCommittableError);

  // Nothing written: the draft is the same document, and no number was taken.
  const recordAfter = store().get(`records/${recordId}`)!;
  expect(recordAfter.version).toBe(recordBefore.version);
  expect(recordAfter.data).toBe(recordBefore.data);
  expect(store().get(counterKey)).toEqual(counterBefore);
  const still = await calibrationRecordService.getRecordById(recordId);
  expect(still!.status).toBe('draft');
  expect(still!.recordNumber).toBeUndefined();

  return (error as RecordNotCommittableError).issues;
}

// ── Proof 1 and 8: freeze as at commit, beside the 49B values ──────────────

describe('commitRecord — freezes the Job item as it is at commit (D1, D2, D4)', () => {
  it('a draft shows the values as at creation; commit freezes the edited values', async () => {
    const { recordId } = await setupFilledDraft();
    const draft = await calibrationRecordService.getRecordById(recordId);
    expect(draft!.contextSnapshot.item.certificateNumber).toBe('A');
    expect(draft!.contextSnapshot.item.calibrationDate).toBe('2026-10-01');
    expect(draft!.contextSnapshot.item.calibrationMethods).toBe('M1');

    editJobItem({ certificateNumber: 'B', calibrationDate: '2026-10-05', calibrationMethods: 'M2' });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const committed = await calibrationRecordService.getRecordById(recordId);
    expect(committed!.status).toBe('committed');
    expect(committed!.contextSnapshot.item.certificateNumber).toBe('B');
    expect(committed!.contextSnapshot.item.calibrationDate).toBe('2026-10-05');
    expect(committed!.contextSnapshot.item.calibrationMethods).toBe('M2');
    // The stored document itself, not only the read.
    const stored = store().get(`records/${recordId}`)!.data.contextSnapshot.item;
    expect(stored.certificateNumber).toBe('B');
    expect(stored.calibrationDate).toBe('2026-10-05');
    expect(stored.calibrationMethods).toBe('M2');
  });

  it('trims the three values before freezing them', async () => {
    const { recordId } = await setupFilledDraft();
    editJobItem({ certificateNumber: '  B  ', calibrationDate: ' 2026-10-05 ', calibrationMethods: ' M2 ' });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const committed = await calibrationRecordService.getRecordById(recordId);
    expect(committed!.contextSnapshot.item.certificateNumber).toBe('B');
    expect(committed!.contextSnapshot.item.calibrationDate).toBe('2026-10-05');
    expect(committed!.contextSnapshot.item.calibrationMethods).toBe('M2');
  });

  it('still freezes resolution and unit exactly as 49B did, and changes nothing else', async () => {
    const { recordId } = await setupFilledDraft();
    const draft = await calibrationRecordService.getRecordById(recordId);
    editJobItem({
      certificateNumber: 'B', calibrationDate: '2026-10-05', calibrationMethods: 'M2', resolution: '0.02', unit: 'kN',
    });
    // A field that is NOT re-read at commit must stay as captured.
    editJobItem({ serialNumber: 'SN-EDITED' } as ItemFields);

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = await calibrationRecordService.getRecordById(recordId);

    expect(committed!.rows[0].CAL_RESN).toBe(20);
    expect(committed!.contextSnapshot.job).toEqual(draft!.contextSnapshot.job);
    expect(committed!.contextSnapshot.capturedAt.getTime()).toBe(draft!.contextSnapshot.capturedAt.getTime());
    expect(committed!.contextSnapshot.item).toEqual({
      ...draft!.contextSnapshot.item,
      resolution: '0.02',
      unit: 'kN',
      certificateNumber: 'B',
      calibrationDate: '2026-10-05',
      calibrationMethods: 'M2',
    });
    expect(committed!.contextSnapshot.item.serialNumber).toBe('SN-1');
  });
});

// ── Proofs 2–4: a blank certificate number or calibration date blocks ──────

describe('commitRecord — a blank certificate number or calibration date blocks commit (D5, D6)', () => {
  it.each([
    ['blank', ''],
    ['whitespace only', '   '],
  ])('certificate number %s: refused, naming the certificate number', async (_label, value) => {
    const { templateId, recordId } = await setupFilledDraft();
    editJobItem({ certificateNumber: value });

    const issues = await expectRefused(recordId, templateId);
    expect(issues).toEqual([CERT_ISSUE]);
    expect(issues[0]).toMatch(/certificate number/i);
    expect(issues[0]).toMatch(/on the Job/);
  });

  it('certificate number absent from the Job item: refused the same way', async () => {
    const { templateId, recordId } = await setupFilledDraft();
    removeJobItemField('certificateNumber');

    expect(await expectRefused(recordId, templateId)).toEqual([CERT_ISSUE]);
  });

  it('a draft created with a good number is refused when the Job number became blank', async () => {
    const { templateId, recordId } = await setupFilledDraft();
    const draft = await calibrationRecordService.getRecordById(recordId);
    expect(draft!.contextSnapshot.item.certificateNumber).toBe('A');
    editJobItem({ certificateNumber: '' });

    expect(await expectRefused(recordId, templateId)).toEqual([CERT_ISSUE]);
  });

  it.each([
    ['blank', ''],
    ['whitespace only', '  '],
  ])('calibration date %s: refused, naming the calibration date', async (_label, value) => {
    const { templateId, recordId } = await setupFilledDraft();
    editJobItem({ calibrationDate: value });

    const issues = await expectRefused(recordId, templateId);
    expect(issues).toEqual([DATE_ISSUE]);
    expect(issues[0]).toMatch(/calibration date/i);
    expect(issues[0]).toMatch(/on the Job/);
  });

  it('calibration date absent from the Job item: refused the same way', async () => {
    const { templateId, recordId } = await setupFilledDraft();
    removeJobItemField('calibrationDate');

    expect(await expectRefused(recordId, templateId)).toEqual([DATE_ISSUE]);
  });

  it('both blank: one refusal listing both', async () => {
    const { templateId, recordId } = await setupFilledDraft();
    editJobItem({ certificateNumber: '', calibrationDate: '' });

    expect(await expectRefused(recordId, templateId)).toEqual([CERT_ISSUE, DATE_ISSUE]);
  });

  it('a revision is held to the same rule, and the counter keeps its number', async () => {
    const { templateId, recordId } = await setupFilledDraft();
    const first = await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(first.recordNumber).toBe('FRZ-001');
    const counterAfterFirst = store().get(`recordNumberCounters/${templateId}`)!.data;
    expect(counterAfterFirst.currentNumber).toBe(1);

    const revisionId = await calibrationRecordService.createRevision(recordId, 'reissue', 'tech1');
    editJobItem({ certificateNumber: '' });

    expect(await expectRefused(revisionId, templateId)).toEqual([CERT_ISSUE]);
    expect(store().get(`recordNumberCounters/${templateId}`)!.data.currentNumber).toBe(1);
  });
});

// ── Proof 5: a blank method still commits ──────────────────────────────────

describe('commitRecord — a blank method does not block (D7)', () => {
  it("method '': commits, frozen as ''", async () => {
    const { recordId } = await setupFilledDraft();
    editJobItem({ calibrationMethods: '' });

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = await calibrationRecordService.getRecordById(recordId);
    expect(committed!.status).toBe('committed');
    expect(committed!.contextSnapshot.item.calibrationMethods).toBe('');
    expect(store().get(`records/${recordId}`)!.data.contextSnapshot.item.calibrationMethods).toBe('');
  });

  it("method absent from the Job item: commits, frozen as ''", async () => {
    const { recordId } = await setupFilledDraft();
    removeJobItemField('calibrationMethods');

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = await calibrationRecordService.getRecordById(recordId);
    expect(committed!.status).toBe('committed');
    expect(store().get(`records/${recordId}`)!.data.contextSnapshot.item.calibrationMethods).toBe('');
  });
});

// ── Proof 6: the idempotent retry ──────────────────────────────────────────

describe('commitRecord — idempotent retry', () => {
  it('does not read the Job again and returns the same number', async () => {
    const { recordId } = await setupFilledDraft();
    const first = await calibrationRecordService.commitRecord(recordId, 'tech1');
    const storedAfterFirst = store().get(`records/${recordId}`)!;

    // With the Job gone, any read of it would throw.
    store().delete(`jobs/${JOB_ID}`);
    const retry = await calibrationRecordService.commitRecord(recordId, 'tech1');

    expect(retry.recordNumber).toBe(first.recordNumber);
    expect(store().get(`records/${recordId}`)!.data).toBe(storedAfterFirst.data);
  });
});

// ── Proof 7: a record committed before 50C ─────────────────────────────────

describe('getRecordById — a record committed before 50C', () => {
  it("reads calibrationDate and calibrationMethods as '' and every other field unchanged", async () => {
    const { recordId } = await setupFilledDraft();
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const asCommitted = await calibrationRecordService.getRecordById(recordId);

    // Strip the two keys from the stored document, as a pre-50C commit wrote it.
    const key = `records/${recordId}`;
    const entry = store().get(key)!;
    const { calibrationDate: _d, calibrationMethods: _m, ...oldItem } = entry.data.contextSnapshot.item;
    store().set(key, {
      data: { ...entry.data, contextSnapshot: { ...entry.data.contextSnapshot, item: oldItem } },
      version: entry.version + 1,
    });
    expect('calibrationDate' in store().get(key)!.data.contextSnapshot.item).toBe(false);
    expect('calibrationMethods' in store().get(key)!.data.contextSnapshot.item).toBe(false);

    const old = await calibrationRecordService.getRecordById(recordId);
    expect(old!.contextSnapshot.item.calibrationDate).toBe('');
    expect(old!.contextSnapshot.item.calibrationMethods).toBe('');
    // committedAt is compared on the stored document: the fake resolves
    // serverTimestamp() to a Timestamp whose toDate() is a fresh `new Date()`
    // on every read, so two reads of the same value can differ by 1 ms.
    expect(store().get(key)!.data.committedAt).toBe(entry.data.committedAt);
    expect(old!.committedAt).toBeInstanceOf(Date);
    const { committedAt: _oldAt, ...oldRest } = old!;
    const { committedAt: _asAt, ...asCommittedRest } = asCommitted!;
    expect(oldRest).toEqual({
      ...asCommittedRest,
      contextSnapshot: {
        ...asCommitted!.contextSnapshot,
        item: { ...asCommitted!.contextSnapshot.item, calibrationDate: '', calibrationMethods: '' },
      },
    });
  });
});
```

---

## 7. Totals after

```
npm test          ->  Test Files  172 passed (172)
                      Tests  3131 passed (3131)
npx tsc --noEmit  ->  0 errors
```
171 + 1 files, 3115 + 16 tests, 0 failures. tsc is unchanged at 0.

---

## 8. What the technician sees when commit is refused for a blank certificate number

The page was read, not changed. `src/pages/RecordEntryPage.tsx`:

```tsx
// :873-902 handleCommit
  const handleCommit = async () => {
    if (!currentUser) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      await calibrationRecordService.updateDraftRecord(record.id, { ... });
      await calibrationRecordService.commitRecord(record.id, currentUser.uid);
      ...
    } catch (error) {
      if (error instanceof RecordNotCommittableError) {
        setActionError(error.issues);
      } else {
        setActionError([error instanceof Error ? error.message : 'Failed to commit record.']);
      }
    } finally {
      setIsSubmitting(false);
    }
  };
```

```tsx
// :1050-1059
      {actionError && actionError.length > 0 && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm font-semibold text-red-800 mb-1">This record is not ready:</p>
          <ul className="list-disc list-inside text-sm text-red-700 space-y-0.5">
            {actionError.map((issue, i) => (
              <li key={i}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
```

So the technician sees a red box headed **"This record is not ready:"**, with one bullet:

> • Certificate number is blank on the Job item. Fill it in on the Job, then commit again.

- If the date is also blank, a second bullet names the calibration date.
- Any other issue (environment, rows) is listed in the same box.
- `handleCommit` saves the draft before it commits, so the technician's entries are kept.
- The record stays a draft with no number.

---

## 9. What proved wrong or needs noting

1. **The F2 list was incomplete.** `ITEM_SNAPSHOT` in `phase49fNoDirectionsGate.test.ts` is compared at
   `:289`, `:309`, `:350`, `:401` and `:492`, not only `:344-350` and `:401`. It is **also the Job item
   seed** (`:117`). So F1 and F2 meet in one constant. This is resolved as shown in §4.
2. **50C RESULT §3 left out three files that need F1.** The three page tests in §3 use the real service
   and commit expecting success. Task 2a covers them, so they were edited under F1. In total, 15 test
   files needed F1, not 12.
3. **Task 2d's premise is only half true.** It said these edits "only add data the old code ignores".
   - The old code ignores `calibrationDate`.
   - It does **not** ignore `certificateNumber`: `buildContextSnapshot` already copied it into the draft.
   - The premise held in practice only because the two assertions that repeated `''` were updated
     under F1 in the same step.
4. **The 49F gate test says in its header "left unedited afterwards"** (`phase49fNoDirectionsGate.test.ts:5`).
   It has now been edited under F2, with owner approval. I did not change the header comment, since
   only F1/F2 edits are allowed.
5. **A flaky timeout** in `pdfTemplateRenderer.test.ts` during Task 2d. It is not related to this
   phase (§5).
6. **My own process error, found and fixed before testing.**
   - I applied the 12 identical single-line F1 edits with Git Bash `sed -i`. That runs in text mode
     and turned every CRLF in `phase49lBlankRowsAndTraceCause.test.ts` into LF. It was the only CRLF
     file of the 12.
   - I found it by checking byte counts against the saved copies. I restored the file from its copy
     and redid the edit with the Edit tool.
   - It now has 451 → 452 CRLF line endings, and the diff is the one edit only.
   - The other 11 files were LF to begin with and are unchanged apart from the edit.
7. **The fake's `Timestamp.now()`** gives a fresh `new Date()` on every `toDate()` call. A test that
   compares two reads of a committed record by `toEqual` can fail by 1 ms. This hit my new test only
   (§2), and was fixed there.
8. **Two details of the code as built:**
   - The draft (`buildContextSnapshot`) copies the three values untrimmed, as 50C Task 3a specifies. The
     commit trims them. A draft can show `'  B  '` and freeze `'B'`.
   - The "item is no longer on job" error at `:1116` still says "so its resolution and unit cannot be
     read". That is still true, but it no longer names everything that is read. It was left as is
     because it is outside the named changes.
9. The facts checked from the correction prompt were all right:
   - the baseline (171 / 3115 / 0);
   - `Equipment` at `src/types/index.ts:103-133`, with `calibrationMethods: string` required at `:112`,
     `calibrationDate?` at `:116` and `certificateNumber?` at `:124`;
   - `calibrationRecordService.test.ts:178` and `phase49fNoDirectionsGate.test.ts:112` holding
     `certificateNumber: ''`;
   - the service line numbers `:1097`, `:1197` and `:1217` (before the edit).

   The Task 4 file moves were already done, and none was attempted.

---

## 10. `git status` compared with the start

Start: 230 entries. Before this report was written: 231 entries. After writing it, 232.

| Entry | Start | Now |
|---|---|---|
| `src/services/__tests__/phase50cFreezeJobItem.test.ts` | — | `??` (new) |
| `docs/PHASE_50C_CORRECTION_RESULT.md` | — | `??` (new, this file) |

The other files edited in this session were already in `git status` at the start, with the same code.
Their content changed, as listed in §4 and §6:
- `src/services/calibrationRecordService.ts` (`M`)
- `src/types/index.ts` (`M`)
- `src/services/__tests__/calibrationRecordService.test.ts` (`M`)
- the other 14 edited test files (`??`)

Nothing else changed. `npm test` writes `test-results/vitest-report.json`, which is git-ignored.
