# Phase 54A — Result: STOPPED at the Task 1 gate (owner ruling needed)

Date: 2026-10-20 · Branch: `feature/trace-ui` · Nothing committed. **No source or test file changed.**
The only file written is this one.

Stop reason (prompt Task 1): three existing tests need an assertion change that is neither
pre-approved kind (a fixture Staff line, or a re-recorded SHA-256). See §2.

## 0. Pre-work

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status` | 338 changed/untracked entries (earlier uncommitted phases), as expected |
| node processes | vite: `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (PID 26232, parent `npm run dev` PID 4208). The rest are the PDF MCP server from the npm cache. **Nothing runs from LIMS-New-Backup.** |
| `npm.cmd test` (baseline) | **214 files / 3685 tests, all passed**. The prompt expected 3684 (the Phase 53 result recorded 3684). One test was added after Phase 53. |
| `npx.cmd tsc --noEmit` | exit 0, no output |

## 1. Task 1 answers

### a. Can a non-admin (staff) user read users?
**Yes.** `firestore.rules:21`: `allow read: if request.auth != null;` inside `match /users/{userId}` (`:7`).
This covers both get and list, and has no role check.

- One user by uid: `userService.getUserById(uid)` (`src/services/userService.ts:197-218`). It throws
  `'User not found'` when the document is missing, and logs `console.error('Error fetching user:', …)` first.
  It returns the raw document fields, so `displayName` can be absent.
- All users: `userService.getAllUsers()` (`:151-189`). It fills `displayName` itself with
  `displayName || "first last" || email`. On `permission-denied` it returns `[]` silently.
- `matchUserFromAssignedStaffValue(raw, users)` (`:52-80`) matches in the order uid → email → "first last" → displayName.

### b. Does the records commit clause restrict keys inside contextSnapshot?
**No.** Draft → Committed (`firestore.rules:369-374`) checks only `resource.data.status == 'draft'`,
`request.resource.data.status == 'committed'` and `callerHasPermission('records.commit')`. It has no
`affectedKeys()` list. `contextSnapshot` does not appear anywhere in firestore.rules. The commit itself never
reads users; the users read happens on the client before the transaction, under the rule in (a).

### c. Existing tests that commit a record or open Draft preview (26 files)

**Mock the service, so not affected (3):** `src/components/__tests__/phase50g2CertificateLayoutScreens.test.tsx`,
`src/modules/recorder/components/__tests__/CalculationTraceModal.test.tsx`,
`src/modules/recorder/hooks/__tests__/useDraftAutosave.test.tsx`.

**Real service, and the seeded Job already has `assignedStaff: 'Tech One'` (10).** No fixture change is needed.
Every later Job write in these files spreads `entry.data`, so the Staff value is kept.

| File | Staff line |
|---|---|
| `src/services/__tests__/calibrationRecordService.test.ts` | `:39` (and `:166`, the expected snapshot) |
| `src/services/__tests__/phase49bRecordUucVariables.test.ts` | `:88` |
| `src/services/__tests__/phase49dRecordInputs.test.ts` | `:98` |
| `src/services/__tests__/phase49eEnvironmentRounds.test.ts` | `:118` |
| `src/services/__tests__/phase49f2EmptyDirection.test.ts` | `:90` |
| `src/services/__tests__/phase49fDirections.test.ts` | `:153` |
| `src/services/__tests__/phase49fNoDirectionsGate.test.ts` | `:98` |
| `src/services/__tests__/phase49g2DirectionInputs.test.ts` | `:134` |
| `src/services/__tests__/phase50c2DraftPreview.test.ts` | `:86` |
| `src/services/__tests__/phase50cFreezeJobItem.test.ts` | `:102` |

**Real service, and the Job has NO Staff (13).** Each file seeds one Job. One line
`assignedStaff: 'Tech One',` after its `startDate: '2026-01-01',` (or after `customerName` in 50h3's `seedJob`)
is enough for the blank-Staff refusal (pre-approved kind a):

| File | Job seeded at | Insert after |
|---|---|---|
| `src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx` | `:97` | `:102` |
| `src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx` | `:89` | `:94` |
| `src/pages/__tests__/phase49hTemperatureInstrument.test.tsx` | `:75` | `:80` |
| `src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx` | `:177` | `:182` |
| `src/pages/__tests__/phase50eSignOffPosition.test.tsx` | `:118` | `:123` |
| `src/pages/__tests__/phase50fVoidedNoPrintButton.test.tsx` | `:105` | `:110` |
| `src/services/__tests__/phase49gSummaryInRowFormulas.test.ts` | `:312` | `:317` |
| `src/services/__tests__/phase49hCertificateStandards.test.ts` | `:329` | `:334` |
| `src/services/__tests__/phase49kBlankRowsInSummaries.test.ts` | `:321` | `:326` |
| `src/services/__tests__/phase49lBlankRowsAndTraceCause.test.ts` (**CRLF**, 453 CR) | `:336` | `:341` |
| `src/services/__tests__/phase50d2CertificateText.test.ts` | `:403` | `:408` |
| `src/services/__tests__/phase50d3FreeRemark.test.ts` | `:347` | `:352` |
| `src/services/__tests__/phase50h3ReceivedDate.test.ts` | `:145` (`seedJob`) | `:149` |

For `phase50h3ReceivedDate.test.ts` the fixture line is **not enough**; see (d), item 4.

### d. Tests that pin a hash or a full `toEqual` of a committed document or `contextSnapshot.job`

**SHA-256 of the whole committed document. These will move, and that is pre-approved kind (b):**

| File | Constant | Asserted at |
|---|---|---|
| `src/services/__tests__/phase50d2CertificateText.test.ts` | `FORCE_COMMIT_SHA256_BEFORE_50D2` `:652` | `:721` |
| `src/services/__tests__/phase50d2CertificateText.test.ts` | `PLAIN_COMMIT_SHA256_BEFORE_50D2` `:653` | `:728` |
| `src/services/__tests__/phase50d3FreeRemark.test.ts` | `FORCE_COMMIT_SHA256_BEFORE_50D2` `:492` | `:603` |

Once the fixture line is in, the only differences should be `contextSnapshot.job.assignedStaff` `''` → `'Tech One'`
and the new `assignedStaffName: 'Tech One'`. I would prove that with a dump before re-recording, as 50H3 did.

**Not affected:**
- `phase49kBlankRowsInSummaries.test.ts:426` and `phase49lBlankRowsAndTraceCause.test.ts:426` hash only
  `directions.T/C.rows` and `summary`.
- `firestoreRulesCertificateLayouts.phase50g2.test.ts:103` hashes the rules records block, and the rules do not change.
- `calibrationRecordService.test.ts:158` `toEqual` is the draft at creation. `buildContextSnapshot` does not change.

**Full `toEqual` of `contextSnapshot.job`. These break, and the change needed is NOT a pre-approved kind (the STOP):**

| # | File:line | Assertion today | Why it fails after 54A |
|---|---|---|---|
| 1 | `src/services/__tests__/phase49bRecordUucVariables.test.ts:344` | `expect(committed!.contextSnapshot.job).toEqual(draft!.contextSnapshot.job)` ("changes nothing else in contextSnapshot") | committed job gains `assignedStaffName: 'Tech One'` |
| 2 | `src/services/__tests__/phase50cFreezeJobItem.test.ts:235` | same assertion ("…changes nothing else") | same |
| 3 | `src/services/__tests__/phase50h3ReceivedDate.test.ts:234` | `expect(preview.record.contextSnapshot.job).toEqual({ ...draft.job, receivedDate: '2026-09-11' })` ("Only receivedDate changes on the job snapshot") | preview job gains `assignedStaffName` |
| 4 | same file, `:232` | `expect(preview.issues).toEqual([])` | fixed by the kind-(a) fixture line alone |

### e. Readers of `contextSnapshot.job.assignedStaff` in `src/` (tests excluded)

**None.** The only code that touches the key is the writer, `calibrationRecordService.ts:1206` (`buildContextSnapshot`).
The record is read back with `job: { ...docData.contextSnapshot.job }` (`:1006`) and written with `{ ...record.contextSnapshot.job }` (`:1087`),
so a new key survives both trips. `scripts/` and `functions/src` contain no `assignedStaff`. The other
`assignedStaff` readers in src read the **Job** (`JobModal`, `JobCardView`, `exportService`,
`staffPerformanceService`, and `pdfTemplateRenderer.ts:2098`, the Job PDF path), not the record.

### f. Anchors in the prompt

All confirmed against today's files:
- `types/index.ts:236`; `RecordContextSnapshot` `:1227-1256`, `assignedStaff` `:1236`.
- `JobModal.tsx:626-627`, `JobAssignmentModal.tsx:191`, `userService.ts:52`, `JobCardView.tsx:19-30`.
- `calibrationRecordService.ts`, 90,490 bytes:
  - `CommitInputs` `:613-625`; Job read `:706-721`.
  - Received Date message `:859`; evaluation return `:966-977`.
  - `jobReceivedDate` `:1192-1194`; `buildContextSnapshot` `:1196`, `:1206`.
  - `commitRecord` `:1510`; commit write `:1607-1613`.
  - `buildDraftPreview` `:1655`, `:1689-1691`; `createRevision` `:1901`.
- firestore.rules has no `contextSnapshot` text.

**Found wrong:**
1. Baseline count: 3685, not 3684 (see §0).
2. The pre-approval covers fixture lines and hashes, but not the three `toEqual` assertions in (d). Each one
   pins `contextSnapshot.job` as a whole, so any new key under `contextSnapshot.job` breaks it.

## 2. Owner ruling needed

| Option | Change | Note |
|---|---|---|
| **A (recommended)** | Update the expected value of the 3 assertions to include the keys 54A writes: #1 and #2 become `toEqual({ ...draft!.contextSnapshot.job, assignedStaffName: 'Tech One' })`; #3 becomes `toEqual({ ...draft.job, receivedDate: '2026-09-11', assignedStaffName: 'Tech One' })` (with the 50h3 fixture line). Each gets the comment "Phase 54A (owner ruling 2026-10-20)". | Each test still proves that nothing commit does *not* re-read changes. 49B also edits `customerName` and still checks that it stays as captured. Same idea as the 50H3 hash re-records. |
| B | Store the name outside `contextSnapshot.job`, e.g. a record-level `recordedByName`. | No assertion edits. But it departs from the prompt's Task 2 placement, and 54B would read a different path. |
| C (not recommended) | Write `assignedStaffName` only when it differs from `assignedStaff`. | It passes the tests only because the fixtures use a typed name. It is a workaround: 54B would need a fallback. |

## 3. Plan for Task 2 once ruled (no code yet)

- **Users read:** when the Job's Staff is not blank, read `users/{value}` with `getDoc` first.
  - I would call `getDoc` directly rather than `getUserById`, so a legacy typed name does not log
    "Error fetching user: User not found" on every commit and preview.
  - A value that cannot be a document id, such as one containing `/`, is caught.
  - If no document is found, call `userService.getAllUsers()` and then `matchUserFromAssignedStaffValue`.
  - The name follows the JobCardView rule: displayName → "first last" → email → the raw value. A value that matches no user prints as typed.
- **Fixtures:** the 13 fixture lines in §1c, all `'Tech One'`, matching the other 10 files. CRLF kept in 49l.
- **Hashes:** the 3 hashes in §1d, re-recorded only after a dump shows that the Staff keys are the only difference.

## 4. Nothing changed

No file under `src/`, `scripts/`, `firestore.rules` or `functions/` was edited.
`docs/PHASE_54_STATUS.md` is not created yet (Task 4).

---

# Second round — after owner ruling (Option A, 2026-10-20): STOPPED again, after Task 2

Task 2 is done, and so are the approved test edits. **One more existing test fails, and the change it needs is not
covered by the ruling.** That is the ruling's "if anything else breaks, STOP" condition, so Tasks 3 and 4 are not started.
Nothing is committed.

## 5. Pre-work (again)

`feature/trace-ui`; one worktree `C:/Users/seela/Desktop/LIMS-New 53d04b2`. `git status` shows 339 entries: the
338 from before plus this file. vite: `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
(PID 26232). Nothing runs from LIMS-New-Backup. Baseline 214 files / 3685 tests (first round, §0).

## 6. STOP — `phase49fNoDirectionsGate.test.ts:345` pins the whole committed document

`src/services/__tests__/phase49fNoDirectionsGate.test.ts:345`, test "49F gate — commitRecord for a template
without directions › writes exactly these fields…":
`expect(storedRecord(recordId)).toEqual({ … contextSnapshot: { job: JOB_SNAPSHOT, … } … })` (job at `:351`;
`JOB_SNAPSHOT` at `:90-100` already has `assignedStaff: 'Tech One'`). The diff from the run:

```
      "job": {
        "assignedStaff": "Tech One",
+       "assignedStaffName": "Tech One",
```

That is the only difference. **My Task 1 (d) missed this test.** (d) asked for "a full toEqual of a committed record
document", but my search looked only for `contextSnapshot` equality and hashes. The Job already had Staff, so it
did not appear in (c) either.

| Option | Change |
|---|---|
| **A (recommended)** | `:351` → `contextSnapshot: { job: { ...JOB_SNAPSHOT, assignedStaffName: 'Tech One' }, item: …, capturedAt: TS },` with the comment "Phase 54A (owner ruling 2026-10-20)". `JOB_SNAPSHOT` itself stays unchanged: it also seeds the drafts at `:290, :310, :493`. |
| B | Same, but add the key to the `JOB_SNAPSHOT` const. Not recommended: this would also change the draft documents the other tests seed. |

To be sure no other test like this is left: with the ruling's edits in, the whole suite has only this one
failure (§8). So no other existing test pins the committed document or `contextSnapshot.job`.

## 7. Files changed

| File | Lines | Change |
|---|---|---|
| `src/types/index.ts` (CRLF, kept: 1772 CR / 1772 LF) | `:1237-1238` | `assignedStaffName?: string` on `RecordContextSnapshot.job`, with the doc comment from the prompt |
| `src/services/calibrationRecordService.ts` (LF) | `:72` | import `matchUserFromAssignedStaffValue`, `userService` |
| | `:626-627` | `CommitInputs.currentJobStaff` |
| | `:707-710`, `:726-728`, `:738` | `readCommitInputs`: in the same Job read as the Received Date, `assignedStaff = (job.assignedStaff \|\| '').trim()`, then `resolveStaffName`. Draft only; otherwise `null` |
| | `:766-767`, `:800`, `:993` | `CommitEvaluation.jobStaff`, taken from inputs, returned |
| | `:857` | fails closed when it is `null`, like the 50C/50H3 inputs |
| | `:873-876` | blank → `'Staff is blank on the Job. Choose the Staff on the Job, save, then commit again.'`, after the Received Date check |
| | `:1213-1240` | new `resolveStaffName` (§3 plan): `getDoc(users/{value})` when the value can be a document id (no `/`, not `.`/`..`/`__x__`); if not found, `userService.getAllUsers()` + `matchUserFromAssignedStaffValue`; name = displayName → "first last" → email → the raw value; no match → the raw value |
| | `:1658-1661` | commit writes `contextSnapshot.job.assignedStaff` and `.assignedStaffName` |
| | `:1738-1745` | Draft preview: the same two keys |

`buildContextSnapshot` and `createRevision` are unchanged.

Existing tests changed, all of an approved kind:

| File:line | Kind | Old → new |
|---|---|---|
| 13 Job fixtures: `phase49f2RecordEntryDirections.test.tsx:103`, `phase49g2RecordDirectionInputs.test.tsx:95`, `phase49hTemperatureInstrument.test.tsx:81`, `phase50d2CertificateTextScreens.test.tsx:183`, `phase50eSignOffPosition.test.tsx:124`, `phase50fVoidedNoPrintButton.test.tsx:111` (pages), `phase49gSummaryInRowFormulas.test.ts:318`, `phase49hCertificateStandards.test.ts:335`, `phase49kBlankRowsInSummaries.test.ts:327`, `phase49lBlankRowsAndTraceCause.test.ts:342`, `phase50d2CertificateText.test.ts:409`, `phase50d3FreeRemark.test.ts:353`, `phase50h3ReceivedDate.test.ts:150` (services) | pre-approval (a) | (no line) → `assignedStaff: 'Tech One', // Phase 54A (owner pre-approval 2026-10-20)`. 49l is CRLF and stays CRLF (CR 453 → 454, LF 454) |
| `phase49bRecordUucVariables.test.ts:344-345` | ruling | `toEqual(draft!.contextSnapshot.job)` → `toEqual({ ...draft!.contextSnapshot.job, assignedStaffName: 'Tech One' })` |
| `phase50cFreezeJobItem.test.ts:235-236` | ruling | same |
| `phase50h3ReceivedDate.test.ts:235-240` | ruling | `{ ...(await getRecord(recordId)).contextSnapshot.job, receivedDate: '2026-09-11' }` → the same plus `assignedStaffName: 'Tech One'`. The spread source is the draft read, as written in the test, and is unchanged |
| `phase50d2CertificateText.test.ts:659` `FORCE_COMMIT_SHA256_BEFORE_50D2` | pre-approval (b) | `e5f60c8a…380b6a8` → `eec2ff00d224031eeece367dcbe98592166b19c73ed6be98e2ce0919ddb0b09a` |
| `phase50d2CertificateText.test.ts:660` `PLAIN_COMMIT_SHA256_BEFORE_50D2` | pre-approval (b) | `0ba8948c…f52442f7` → `7ec759096f37a248f4e1fdba58222ff140455ea840e736d60dd0c1a5e63fc3b3` |
| `phase50d3FreeRemark.test.ts:498` `FORCE_COMMIT_SHA256_BEFORE_50D2` | pre-approval (b) | `e5f60c8a…380b6a8` → `eec2ff00d224031eeece367dcbe98592166b19c73ed6be98e2ce0919ddb0b09a` |

Each hash constant's doc comment now says why and keeps the old hash written out in full. Constant names are unchanged.

### 7a. The hash dump (proof that only the Staff keys differ)

I ran 50D2's own switch, `PHASE_50D2_DUMP=<scratchpad>\dump54a`, on the 2 "NO text block" tests and got
`dump54a-force.json` (20,875 B) and `dump54a-plain.json` (2,155 B). A scratchpad script parsed each one, set **only**
`contextSnapshot.job.assignedStaff` back to `''`, deleted **only** `assignedStaffName`, and hashed the result again:

```
force: now sha256 eec2ff00d224031eeece367dcbe98592166b19c73ed6be98e2ce0919ddb0b09a
force: contextSnapshot.job = {"assignedStaff":"Tech One","assignedStaffName":"Tech One","customerAddress":"","customerContact":"","customerEmail":"","customerName":"Acme Labs","customerPhone":"","jobId":"job50d2","receivedDate":"2026-01-01","title":"Certificate text 50D2"}
force: Staff keys undone -> e5f60c8a1d43e28ad3a5923eec2111ee59319dc6b6fc6c98b6c5cd145380b6a8 == recorded (match)
plain: now sha256 7ec759096f37a248f4e1fdba58222ff140455ea840e736d60dd0c1a5e63fc3b3
plain: contextSnapshot.job = {"assignedStaff":"Tech One","assignedStaffName":"Tech One","customerAddress":"","customerContact":"","customerEmail":"","customerName":"Acme Labs","customerPhone":"","jobId":"job50d2","receivedDate":"2026-01-01","title":"Certificate text 50D2"}
plain: Staff keys undone -> 0ba8948ca4132db4c1f8866bc8b08bcd2e4afc2863623918315d187af52442f7 == recorded (match)
```

For 50D3, its constant has always been 50D2's Force value. With the new Force hash in, the 50D3 test passes, so
its committed document is byte-identical to the 50D2 Force document checked above. No temporary copy of the test
file was needed. All dump files and the script are in the scratchpad only.

## 8. Tests now

| | Files | Tests | tsc |
|---|---|---|---|
| Baseline | 214 passed | 3685 passed | 0 |
| Task 2, before any test edit | 16 failed / 198 passed | 66 failed / 3619 passed | 0 |
| Now (Task 2 + approved test edits) | **1 failed** / 213 passed | **1 failed** / 3684 passed | **0** |

The one failure is §6. Before the test edits, the 66 failures were the 13 no-Staff files refusing with the new
message (fixed by the fixture lines), the 3 `toEqual` checks (ruling), the 3 hashes (re-recorded), and §6.

## 9. Not done yet (waiting on §6)

- Task 3: `src/services/__tests__/phase54aRecordedByStaff.test.ts` (6 tests).
- Task 4: `docs/PHASE_54_STATUS.md` and the final report.

Unchanged, as the prompt requires: firestore.rules, Cloud Functions, JobModal, the Job form, any PDF template, the
builder, any Job document.

---

# Third round — after owner ruling on §6 (Option A, 2026-10-20): built, all green

## 10. The ruled assertion

`src/services/__tests__/phase49fNoDirectionsGate.test.ts:351-352` (LF). The comment
`// Phase 54A (owner ruling 2026-10-20)` sits at `:351`. The line below it changed:
`contextSnapshot: { job: JOB_SNAPSHOT, item: { ...ITEM_SNAPSHOT, calibrationMethods: '' }, capturedAt: TS },` →
`contextSnapshot: { job: { ...JOB_SNAPSHOT, assignedStaffName: 'Tech One' }, item: { ...ITEM_SNAPSHOT, calibrationMethods: '' }, capturedAt: TS },`.
I edited it by line number: the same text also appears in the two draft "writes nothing" checks (`:290`, `:310`) and at `:494`,
and those are unchanged. `JOB_SNAPSHOT` is unchanged. No other assertion changed.

## 11. New tests — `src/services/__tests__/phase54aRecordedByStaff.test.ts` (14 tests, all pass)

It uses the same fake Firestore as `phase50h3ReceivedDate.test.ts`, as is. `users/{uid}` documents are seeded in the store.

| # (prompt Task 3) | Test | Status |
|---|---|---|
| 1 | Staff = uid → stored `assignedStaff` = uid, `assignedStaffName` = displayName (read back and as stored) | pass |
| 1 | no displayName → "first last" | pass |
| 1 | neither → the email (JobCardView rule) | pass |
| 1 | `'  uid  '` → trimmed, still resolves | pass |
| 2 | typed legacy name that matches no user → that text | pass |
| 2 | typed name with `/` (cannot be a document id) → printed as typed | pass |
| 2 | an email (case-insensitive), or "first last", resolves through the user list; the Job's own value is kept | pass |
| 3 | draft opened with blank Staff, Staff then set → Draft preview shows the name with no issues; commit freezes the same | pass |
| 3 | Staff changed after the draft replaces the one captured at creation | pass |
| 4 | blank → refused with exactly the 54A message; same document version, no counter, stays Draft, no number | pass |
| 4 | Staff of spaces counts as blank | pass |
| 4 | refused, then Staff chosen → the same draft commits | pass |
| 5 | Draft preview with blank Staff → `issues` = [the message]; a record is returned (Draft, rows present), both Staff keys `''` | pass |
| 6 | revision → its commit picks up the Job's current Staff and name; the original keeps its own | pass |

Mutation check: I made two changes in the source. The name became the raw value (no lookup), and the blank-Staff
check was removed. With both in, **12 of 14 fail**. The 2 that pass are the legacy-name tests, which give the same
text either way. Afterwards I copied the source back from a backup; `cmp` shows it identical.

## 12. Final run

| | Files | Tests | tsc |
|---|---|---|---|
| Baseline | 214 passed | 3685 passed | 0 |
| Final | **215 passed** | **3699 passed** (+14 new) | **0** |

## 13. All files changed in Phase 54A

- Source: `src/types/index.ts`, `src/services/calibrationRecordService.ts` (§7).
- New test: `src/services/__tests__/phase54aRecordedByStaff.test.ts`.
- Existing tests:
  - 13 fixture lines (pre-approval a).
  - 3 hash constants (pre-approval b, dump §7a).
  - 4 assertions under owner rulings: 49b `:344-345`, 50c `:235-236`, 50h3 `:235-240`, 49F gate `:351-352`.
- Docs: `docs/PHASE_54A_RESULT.md`, `docs/PHASE_54_STATUS.md` (new).

Not changed: firestore.rules, Cloud Functions, JobModal, the Job form, any PDF template, the builder, any Job
document, `buildContextSnapshot`, `createRevision`. No dependency added. Nothing committed or deployed. This is
hosting only; no rules deploy is needed (§1b).

## 14. Things to know

1. Every commit and Draft preview with a non-blank Staff now does one more pre-read: `users/{value}`. When that
   document does not exist (legacy values), the whole `users` list is read too.
2. `getAllUsers` returns `[]` on `permission-denied` without an error. Under today's rules (§1a) that cannot happen to
   a signed-in user. If it ever did, a uid would still resolve through the direct read; only legacy emails and names
   would print as typed.
3. A deactivated user's name still prints. The record shows who did the work.
4. Records committed before 54A have no `assignedStaffName` (the type marks it optional). 54B needs a rule for them.

## 15. Owner screen check

- On a Job with no Staff, open a Force draft. Draft preview lists "Staff is blank on the Job…" under
  "Not yet complete", and Commit is refused with the same sentence.
- Choose the Staff on that Job, Save, and Commit again. It commits.
