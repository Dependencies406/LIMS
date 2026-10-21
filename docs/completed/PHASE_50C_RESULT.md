# Phase 50C — Result: STOPPED at the Task 1 gate

**Status: stopped before any code change.** The prompt says to stop "if any existing test would need
changing". Two separate parts of the plan would break existing tests, so nothing was built. No source
file, test file or rules file was edited. The only file this session wrote is this report.

---

## 1. Pre-work (2026-10-12)

```
git branch            -> * feature/trace-ui   (as expected)
git worktree list     -> C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (one worktree only)
git status            -> the same uncommitted work as at session start (not repeated here)
```

node.exe processes (full command lines):

| PID | Command line |
|---|---|
| 33652 | `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev` |
| 14720 | `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |
| others | `@modelcontextprotocol/server-pdf --stdio` (PDF viewer helpers, from the npx cache, not the project) |

- The dev server (vite) runs from `C:\Users\seela\Desktop\LIMS-New`.
- `LIMS-New-Backup` exists inside the project folder. No process runs from it.

**Baseline**
- `npm test`: **171 test files passed, 3115 tests passed, 0 failed.**
- `npx tsc --noEmit`: **0 errors.**

---

## 2. Task 1a — rules: no constraint on contextSnapshot

I read `firestore.rules:325-424` (the `match /records/{recordId}` block starts at `:329`).
- **create** (`:363-365`) checks only `status == 'draft'` and that there is no `recordNumber`.
- **draft→committed** (`:372-376`) checks only the statuses and `callerHasPermission('records.commit')`.
  It has no `affectedKeys()` / `hasOnly` check.
- The `hasOnly` key lists at `:386-388`, `:403-405` and `:414` apply only to review, approve and
  supersede. None of those transitions writes `contextSnapshot`.

**Finding:** no rule limits the keys or shape of `contextSnapshot` or `contextSnapshot.item`. This gate
passed.

## 3. Task 1b — not started: existing tests would have to change

I did not create the new test file, because the stop condition was already met.

### Problem A: D5/D6 refuse every existing commit test

Every Job fixture that existing tests commit against has a **blank certificate number** and **no
calibration date**:

| Test file | Job item fixture | `commitRecord(` calls |
|---|---|---|
| `calibrationRecordService.test.ts` | `:53` `certificateNumber: ''`, no calibrationDate | 39 |
| `phase49fDirections.test.ts` | `:167` `certificateNumber: ''` | 16 |
| `phase49dRecordInputs.test.ts` | `:112` `certificateNumber: ''` | 8 |
| `phase49g2DirectionInputs.test.ts` | `:148` `certificateNumber: ''` | 7 |
| `phase49bRecordUucVariables.test.ts` | `:100` `certificateNumber: ''` | 6 |
| `phase49fNoDirectionsGate.test.ts` | `:112` `certificateNumber: ''` | 6 |
| `phase49hCertificateStandards.test.ts` | `:343` `certificateNumber: ''` | 5 |
| `phase49eEnvironmentRounds.test.ts` | `:132` `certificateNumber: ''` | 4 |
| `phase49f2EmptyDirection.test.ts` | `:104` `certificateNumber: ''` | 4 |
| `phase49gSummaryInRowFormulas.test.ts` | no certificateNumber key found by grep | 3 |
| `phase49kBlankRowsInSummaries.test.ts` | `:333` `certificateNumber: ''` | 1 |
| `phase49lBlankRowsAndTraceCause.test.ts` | `:348` `certificateNumber: ''` | 1 |

(All files are in `src/services/__tests__/`.)

- A grep for `calibrationDate:` in `src/services/__tests__/` finds no Job item that sets one. The only
  hits are standard or instrument snapshots: `phase49hCertificateStandards.test.ts:463` and
  `phase49fNoDirectionsGate.test.ts:373`.
- With D5 and D6 in place, every commit in these files that expects success would get a
  `RecordNotCommittableError` instead.
- Every refusal test that asserts the **exact** issue list would also get two extra issues. An example
  is `phase49fNoDirectionsGate.test.ts:404` ("refuses … with exactly these issues").
- Four page/hook tests also call `commitRecord(` once each:
  - `phase49f2RecordEntryDirections`
  - `phase49hTemperatureInstrument`
  - `phase49g2RecordDirectionInputs`
  - `useDraftAutosave`

  I did not check whether they reach the real service or a mock.

**Not measured:** I did not make the change and run it, so I have no exact count of failing tests.
What the evidence shows is that these fixtures cannot pass a commit that requires a certificate number
and a calibration date.

### Problem B: adding the two keys breaks exact-shape assertions, even without D5/D6

Task 2 makes `calibrationDate` and `calibrationMethods` required keys on the item. Task 3a/3d always
write them, as '' when blank. These existing assertions compare the item exactly:
- `calibrationRecordService.test.ts:168-179`: `expect(record!.contextSnapshot.item).toEqual({...10 keys...})`
  after draft creation.
- `phase49fNoDirectionsGate.test.ts:102-113`: `ITEM_SNAPSHOT` with 10 keys, used in:
  - `:344-350`, the exact stored document after commit (`contextSnapshot: { job, item: ITEM_SNAPSHOT, capturedAt }`)
  - `:401`, `expect(record!.contextSnapshot.item).toEqual(ITEM_SNAPSHOT)`

`toEqual` fails when a key with the value `''` is extra. So the change can't land without editing these
expectations.

`phase49bRecordUucVariables.test.ts:345` builds its expectation from the draft's own item, so it would
survive Problem B. It would still fail on Problem A.

---

## 4. Other facts in the prompt that proved wrong

1. **`src/types/index.ts:357-371` is not the Job item.**
   - Those lines are `ServiceRequestEquipment`, the customer intake form.
   - The Job item type is `Equipment` at `src/types/index.ts:103-133`. Its fields:
     - `calibrationMethods: string` at `:112`. This is **required**, not optional.
     - `calibrationDate?: string` at `:116`.
     - `certificateNumber?: string` at `:124`.
   - The field names match, so the plan would still work. But the line reference and the "optional"
     claim for the method are wrong.
2. **The Task 4 files are already moved.**
   - `docs\` holds only these files:
     - `.gitkeep`
     - `FORMULA_REFERENCE.md`
     - `PHASE_50C_PROMPT_FREEZE_JOB_ITEM_AT_COMMIT.md`
     - `PHASE_50_STATUS.md`
   - `PHASE_49_STATUS.md`, `PHASE_50A_*` and `PHASE_50B_*` are already in `docs\completed\`.
   - No Move-Item was run.
3. The service line numbers in the prompt are accurate:
   - `:527-531`, `:548-551`, `:621-624`, `:720-746`, `:943`, `:1030`, `:1087-1104`, `:1186-1210`,
     `:1271`, `:1332-1340`, `:1574`
   - The pre-read and transaction structure match the description.

## 5. Notes for the follow-up prompt (for the owner/planner to decide; not done)

- **Problem A needs fixture-only edits.** Give the Job item in each seed above a certificate number and
  a calibration date. Assertions such as `certificateNumber: ''` at
  `calibrationRecordService.test.ts:178` and `phase49fNoDirectionsGate.test.ts:112` would then change
  to the new fixture values.
- **Problem B needs two keys added** to the exact-shape expectations listed above.
- Both are changes to existing tests. The owner has to approve them explicitly.
- I found no way to deliver D4–D7 without them:
  - Leaving out Task 3a (no copy at draft creation) still breaks the gate test at commit (`:344-350`, `:401`).
  - Writing the keys only when they are not blank would break D7 ("frozen as ''").
- **Do not merge the new values into `currentItemUuc`.**
  - That object is passed straight into `environmentToEnvMap` (`:1197`) and
    `evaluateDirectionsForCommit` (`:1217`).
  - Keep the three new values in a separate variable from the same item lookup at `:1097`.

## 6. git status compared with the start

- Added: `docs/PHASE_50C_RESULT.md` (this file).
- Nothing else changed. `npm test` writes `test-results/vitest-report.json`, which `.gitignore:66`
  ignores.
