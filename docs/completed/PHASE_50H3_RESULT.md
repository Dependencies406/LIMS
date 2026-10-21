# Phase 50H3 — Result: built, all green

Status (2026-10-19, third round, §10): **built, uncommitted, undeployed.** Full suite **208 files / 3626
tests, all passed**; tsc 0. Owner browser checks (§9) pending.

Second round (§5–§9): built; 3 existing tests that compare a SHA-256 of the committed document failed
because of the ruling-A fixture line (§8). Owner ruling: Option A, re-record the hashes (§10).

First round (§0–§4): stopped at the Task 1 gate, nothing built. **12 existing test files** commit (or
open the Draft preview) against a Job with **neither `startDate` nor `receivedDate`** (§1c). Owner ruling
2026-10-19: **Option A** (add `startDate: '2026-01-01'` to each seeded Job, fixture only), rename the CSV
column too (Q2), and use the Add panel's display-name argument (Q3).

## 0. Pre-work

```
git branch          → * feature/trace-ui   (others: feature/analysis-module, feature/calculation-trace,
                       feature/ci-test-gate, feature/data-recorder, master,
                       recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list   → C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (one worktree only)
git status          → 310 entries, all from earlier uncommitted phases (M and ??); nothing from 50H3
node processes      → 15816  node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js
                      3124   npm-cli.js run dev
                      22568, 24524, 12712  @modelcontextprotocol/server-pdf (MCP helper, not the app)
```
- The dev server (vite) runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from `LIMS-New-Backup`.
- Baseline `npm.cmd test`: **206 files / 3609 tests, all passed** (matches the prompt).
- Baseline `npx.cmd tsc --noEmit`: **exit 0, no output**.

## 1. Task 1 answers

### a. User-visible "Start Date" and "Job Date (Received)" in `src/` (tests excluded)

| Where | Text | Labels the Job's `startDate`? | Typeable input? |
|---|---|---|---|
| `src/components/JobModal.tsx:2404` | `<label>Start Date</label>`, hint "When the job begins" at `:2405`; the `<input type="date">` at `:2408-2413` | Yes (`form.startDate`, `:2410-2411`) | The input next to it is; the label has no `htmlFor` |
| `src/services/dataSourceDiscoveryService.ts:155` | data source label "Start Date" (key `job.startDate`, `:154`) | Yes | No (builder list entry) |
| `src/modules/pdf-template-builder/components/sections/JobInformationSection.tsx:132` | component `name: 'Start Date'` (key `job.startDate`, `:141`) | Yes | No — **but this name is also a lookup key** (see note 1) |
| `src/modules/pdf-template-builder/components/sections/JobInformationSection.tsx:213` | data source label "Start Date" | Yes | No |
| `src/modules/pdf-template-builder/addPanelCatalog.ts:125` | `component('job-information', 'Start Date')` — the Add panel item name | Yes | No |
| `src/services/exportService.ts:173` | CSV line `Start Date,…` in the Job details export | Yes (`job.startDate`) | No (a downloaded file) |
| `src/services/dataSourceDiscoveryService.ts:148` | "Job Date (Received)" (key `job.date`, `:147`) | No — `job.date` | No (builder list entry) |
| `src/modules/pdf-template-builder/components/sections/JobInformationSection.tsx:211` | "Job Date (Received)" (key `job.date`) | No — `job.date` | No |

`JobModal.tsx:2401` is only a JSX comment (`{/* Start Date */}`).

Note 1 — the Add panel finds its component **by name**: `getCatalogComponent` does
`components.find((c) => c.name === componentName)` (`addPanelCatalog.ts:229-232`) and throws when nothing
matches. Renaming `JobInformationSection.tsx:132` to "Received Date" without also changing
`addPanelCatalog.ts:125` breaks the Add panel's "Start Date" item. The label-only way is the catalog's
third argument: `component('job-information', 'Start Date', 'Received Date')` (`addPanelCatalog.ts:46`),
which changes the shown name and keeps the key. The proposal did not list `:132`, `:213` or the catalog.

Note 2 — `exportService.ts:173` is a CSV header, not a screen label. The prompt says "every user-visible
label"; whether a CSV column counts is an owner call (§3, Q2).

"Job Date (Received)" is never on a typeable input — both are builder data-source list entries.

### b. Existing tests that find an element by "Start Date" or "Job Date (Received)"

**None.** Searched every `*.test.ts(x)` under `src/` and `scripts/`, case-insensitive, for
`start ?date`, `job date`, `received)`. No hit.

### c. Existing tests that commit a record or open the Draft preview

25 test files mention `commitRecord` / `buildDraftPreview`:

**Mock the service — not affected (3):**
`src/components/__tests__/phase50g2CertificateLayoutScreens.test.tsx`,
`src/modules/recorder/components/__tests__/CalculationTraceModal.test.tsx`,
`src/modules/recorder/hooks/__tests__/useDraftAutosave.test.tsx`.

**Real service, Job has `receivedDate: '2026-01-01'`, no `startDate` (10)** — stay green with the
`startDate || receivedDate` fallback:

| File | Job fixture line |
|---|---|
| `src/services/__tests__/calibrationRecordService.test.ts` | `:40` |
| `src/services/__tests__/phase49bRecordUucVariables.test.ts` | `:89` |
| `src/services/__tests__/phase49dRecordInputs.test.ts` | `:99` |
| `src/services/__tests__/phase49eEnvironmentRounds.test.ts` | `:119` |
| `src/services/__tests__/phase49f2EmptyDirection.test.ts` | `:91` |
| `src/services/__tests__/phase49fDirections.test.ts` | `:154` |
| `src/services/__tests__/phase49fNoDirectionsGate.test.ts` | `:99` |
| `src/services/__tests__/phase49g2DirectionInputs.test.ts` | `:135` |
| `src/services/__tests__/phase50c2DraftPreview.test.ts` | `:87` |
| `src/services/__tests__/phase50cFreezeJobItem.test.ts` | `:103` |

**Real service, Job has NEITHER date (12) — the STOP condition:**

| File | Job seeded at | Commit / preview calls at |
|---|---|---|
| `src/services/__tests__/phase49gSummaryInRowFormulas.test.ts` | `:312` | `:346, 366, 382` |
| `src/services/__tests__/phase49hCertificateStandards.test.ts` | `:329` | `:416, 451, 494, 543, 565` |
| `src/services/__tests__/phase49kBlankRowsInSummaries.test.ts` | `:321` | `:404` |
| `src/services/__tests__/phase49lBlankRowsAndTraceCause.test.ts` | `:336` | `:418` |
| `src/services/__tests__/phase50d2CertificateText.test.ts` | `:403` | `:598, 732, 748` (`:734`, `:750` expect `preview.issues` to equal `[]`) |
| `src/services/__tests__/phase50d3FreeRemark.test.ts` | `:347` | `:449, 608` (`:610` expects `preview.issues` to equal `[]`) |
| `src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx` | `:97` | `:315` |
| `src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx` | `:89` | `:279` |
| `src/pages/__tests__/phase49hTemperatureInstrument.test.tsx` | `:75` | `:245` |
| `src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx` | `:177` | `:273` |
| `src/pages/__tests__/phase50eSignOffPosition.test.tsx` | `:118` | `:183` (commits, then reviews) |
| `src/pages/__tests__/phase50fVoidedNoPrintButton.test.tsx` | `:105` | `:170` |

The ones that commit successfully must already carry `certificateNumber` and `calibrationDate` on the
item, or the 50C checks would refuse them today (read in one file: `phase49hCertificateStandards.test.ts:342-343`). A blank Received Date check at commit adds a new
issue to every one of them. I did not run a trial build to count the exact failing tests; the numbers
above are from reading the files.

### d. Proposal anchors used in the prompt

| Fact in the prompt | Checked | Result |
|---|---|---|
| `buildContextSnapshot` at `calibrationRecordService.ts:1158`; `job.receivedDate \|\| ''` at `:1169` | read | Correct |
| Called at draft creation `:1384` and at revision `:1903` | read | Correct |
| Commit re-reads item fields at `:690-715` | read | Correct (`:683-716`, inside `readCommitInputs`, `:630`) |
| Written at `:1566-1580` | read | Correct |
| Draft preview the same at `:1645-1656` | read | Correct (`:1644-1656`) |
| `contextSnapshot.job` copied as stored at `:977-978`, `:1058-1059` | read | Correct (`:978`, `:1059`) |
| The 50C blank checks "next to `:690-715`" | read | **Off**: the read is there, but the blank refusals are in `evaluateForCommit` at `:828-833`, as `issues.push(...)` (shared with Draft preview) |
| Job form "Start Date", hint "When the job begins", `JobModal.tsx:2401-2414` | read | Correct |
| "Job Date (Received)" at `dataSourceDiscoveryService.ts:154` | read | **Wrong**: the label is at `:148`; `:154` is `key: 'job.startDate'` (label "Start Date" at `:155`) |
| "Job Date (Received)" at `JobInformationSection.tsx:111, 211` | read | **Half wrong**: `:211` is right; `:111` is `key: 'job.date'` of the component named "Job Date" (`:102`), not a "Job Date (Received)" text |
| Force template binds `record.contextSnapshot.job.receivedDate` at `scripts/createForceCertificatePdfTemplate.ts:356` | read | Correct (`job('receivedDate')`) |
| `calibrationRecordService.test.ts:158-167` expects `receivedDate: '2026-01-01'` | read | Correct |

## 2. Other things found that the prompt does not say

1. **Draft preview and the new refusal share one list.** "Same mechanism as the 50C blank checks" means
   `issues.push` in `evaluateForCommit`. That list is also the Draft preview's `issues`, shown as
   "Not yet complete:" in an amber note above the preview (`TemplateBasedRecordPdfGenerator.tsx:327-340`);
   the preview still renders. So a blank date in preview shows **both** that "Not yet complete" line and a
   missing-data line. That matches how a blank calibration date behaves today, and the preview stays
   allowed, but it is not "only a missing-data line". Tests `phase50d2CertificateText.test.ts:734, 750` and
   `phase50d3FreeRemark.test.ts:610` check that this list is empty.
2. **Add panel name is a key** (§1a note 1). Renaming the component at `JobInformationSection.tsx:132`
   needs a matching change in `addPanelCatalog.ts:125` (or the third-argument display name). That file is
   not on the prompt's touch list except as a "label file found in Task 1a".
3. **Two builder data-source lists.** "Job Date (Received)" / "Start Date" appear in both
   `dataSourceDiscoveryService.ts` and `JobInformationSection.tsx:211-213`. Task 4 test 8 must name which
   list it checks; the plan would be to change and test both.
4. **Excel copy text row "Received"** (`JobModal.tsx:861`) reads `currentJob?.receivedDate || form.startDate`
   — the old key first. The prompt forbids changing it. For a Job that still has an old `receivedDate`, the
   Excel row and the certificate (which will use `startDate` first) can show different dates. I did not read
   the database, so I do not know if any Job has an old `receivedDate`.

## 3. Owner ruling needed

**Q1 — the 12 test files with no date on their Job (§1c).** Options:

| Option | What changes | Effect |
|---|---|---|
| **A (recommended)** | Add one line `startDate: '2026-01-01',` to the seeded Job in each of the 12 files. Fixture only; no assertion, no expected value changed. | Decision 5 is built as written; those tests keep testing what they test now. |
| B | Refuse at commit only (a check inside `commitRecord`, not in `evaluateForCommit`), so the preview list is untouched. | Still breaks the 9 files that commit successfully; only saves the 3 preview-`[]` assertions. Does not avoid test edits. |
| C | No refusal at commit; blank date only prints "-" with the missing-data line. | No test edits, but it drops owner decision 5. |

**Q2 — the CSV column** `Start Date,…` in the Job details export (`exportService.ts:173`): rename to
"Received Date" too, or leave it?

**Q3 — the Add panel item** (§2 item 2): OK to change `addPanelCatalog.ts:125` to
`component('job-information', 'Start Date', 'Received Date')` (display name only, key unchanged), and rename
nothing in `JobInformationSection.tsx:132`?

## 4. Files changed (first round)

None, apart from this report. Tests and tsc were run only for the baseline (§0).

---

# Second round — after owner ruling A (2026-10-19)

## 5. Files changed

Source:

| File | Lines | Change |
|---|---|---|
| `src/services/calibrationRecordService.ts` | `:623-624` | `CommitInputs.currentJobReceivedDate: string \| null` |
| | `:701-704`, `:720`, `:723-730` | `readCommitInputs` reads `jobReceivedDate(job).trim()` from the same Job read as the 50C item fields (draft only; otherwise `null`), and returns it |
| | `:755-756` | `CommitEvaluation.jobReceivedDate` |
| | `:782-789` | `evaluateForCommit` takes it from `inputs` |
| | `:845` | fails closed (`The record changed while committing…`) when it is `null`, like the 50C inputs |
| | `:857-860` | blank → `issues.push('Received Date on the Job is blank. Enter it on the Job, save, then commit again.')`, after the 50C calibration-date check |
| | `:976` | returned as `jobReceivedDate` |
| | `:1185-1194` | new helper `jobReceivedDate(job) = job.startDate \|\| job.receivedDate \|\| ''` |
| | `:1207-1208` | `buildContextSnapshot`: `receivedDate: jobReceivedDate(job)` (used at draft creation and at revision) |
| | `:1609-1613` | commit writes `contextSnapshot.job` = the stored job snapshot with `receivedDate` replaced |
| | `:1691` | Draft preview: `job: { ...draft.contextSnapshot.job, receivedDate }` |
| `src/components/JobModal.tsx` | `:2401`, `:2404-2405` | label "Received Date"; hint "Item received at the lab, or arrival on site — printed on certificates"; JSX comment. Form state, key and save unchanged |
| `src/services/dataSourceDiscoveryService.ts` | `:148-149`, `:155-156` | labels "Job Date (not used)" / "Received Date", and their descriptions (§7.1) |
| `src/modules/pdf-template-builder/components/sections/JobInformationSection.tsx` | `:211`, `:213` | labels "Job Date (not used)" / "Received Date". Component name at `:132` unchanged (ruling Q3) |
| `src/modules/pdf-template-builder/addPanelCatalog.ts` | `:125-126` | `component('job-information', 'Start Date', 'Received Date')` + comment (ruling Q3) |
| `src/services/exportService.ts` | `:173` | CSV line `Received Date,…` (ruling Q2) |

Existing tests, fixture only (ruling A): one line `startDate: '2026-01-01',` added after
`customerName: 'Acme Labs',` in the seeded Job of each of the 12 files in §1c. Nothing else in them changed.
`phase49lBlankRowsAndTraceCause.test.ts` is CRLF; the inserted line is CRLF too (CR count 452 → 453).

New tests:
- `src/components/__tests__/JobModal.phase50h3.test.tsx` (2 tests)
- `src/services/__tests__/phase50h3ReceivedDate.test.ts` (15 tests)

Not changed: firestore.rules, Cloud Functions, `scripts/createForceCertificatePdfTemplate.ts`, any PDF
template, the Excel copy-text row, the `startDate` key, any Job document.

## 6. Tests

| | Files | Tests | tsc |
|---|---|---|---|
| Before (baseline) | 206 passed | 3609 passed | 0 |
| After | 206 passed, **2 failed** (208) | 3623 passed, **3 failed** (3626) | 0 |

New tests, all green:

| # (prompt Task 4) | Test | Status |
|---|---|---|
| 1 | JobModal: label "Received Date" + new hint; no "Start Date" / "When the job begins" | pass |
| 1 | JobModal: the Received Date input holds the saved `startDate` | pass |
| 2 | startDate `'2026-09-11'` → snapshot `'2026-09-11'` | pass |
| 3 | only old `receivedDate` → used; both → `startDate` wins; neither → `''` | pass (3 tests) |
| 4 | draft with blank date, then Job startDate set → preview shows it (no issues; only `receivedDate` differs on the job snapshot), commit freezes it | pass |
| 4 | startDate changed after the draft → commit freezes the new one | pass |
| 5 | blank → refused with exactly the 50H3 message; same document version, no counter, stays Draft, no number | pass |
| 5 | startDate of spaces counts as blank | pass |
| 5 | blank → Draft preview still opens, lists the message, date `''` | pass |
| 5 | refused, then date entered → the same draft commits | pass |
| 6 | revision picks up the Job's current startDate; the original keeps its own | pass |
| 7 | Force certificate (built by the 50H2 script) rendered from the **Draft preview record**: page 1 `'Received Date:'` then `'11/09/2026'`; missingData has no `record.contextSnapshot.job.receivedDate` | pass |
| 8 | data-source discovery: `job.startDate` → "Received Date", `job.date` → "Job Date (not used)"; no "Start Date" / "Job Date (Received)" label left | pass |
| 8 | `jobInformationSectionDataSources` shows the same two labels | pass |
| 8 | Add panel Job item reads "Received Date" and still builds a `job.startDate` element | pass |

Mutation check: with the helper put back to `job.receivedDate || ''`, 7 of the 15 service tests fail
(2, 3-both, 4 ×2, 5-then-commits, 6, 7). Restored afterwards; the helper line is back (1 match).

## 7. Things to know

1. **Data-source descriptions.** In `dataSourceDiscoveryService.ts` the two legacy entries are shadowed by
   the Job Information section's own entries (`addLegacyDataSource` returns when the key exists, `:416-418`).
   So the builder shows the section's labels and the description "From Job Information section". The
   legacy labels and descriptions I changed (the descriptions said "Job received date" and "Date the job
   work was started") are not on screen today. Text only; tell me if you want the descriptions put back.
2. **Draft preview with a blank date** lists the refusal under "Not yet complete" (same list as 50C), and
   the certificate prints "-" with the missing-data line. The preview still opens.
3. The Excel copy-text row "Received" (`JobModal.tsx:861`) still reads `currentJob?.receivedDate` first
   (not changed, per the prompt). For a Job that still has an old `receivedDate`, it can differ from the
   certificate.
4. A third test file was not needed: the print test sits in `phase50h3ReceivedDate.test.ts` beside the
   service tests (same fake Firestore through `../firebase`, plus the 50H2 fake jsPDF).

## 8. STOP — 3 existing tests pin a SHA-256 of the committed document

Failing:
- `phase50d2CertificateText.test.ts` — "E. … NO text block (Force, two directions) …" (`:715`,
  `FORCE_COMMIT_SHA256_BEFORE_50D2` at `:646`)
- `phase50d2CertificateText.test.ts` — "E. … NO text block (without directions) …" (`:722`,
  `PLAIN_COMMIT_SHA256_BEFORE_50D2` at `:647`)
- `phase50d3FreeRemark.test.ts` — "F. … no text block at all, T remark "x" …" (`:598`,
  `FORCE_COMMIT_SHA256_BEFORE_50D2` at `:487`)

Cause, proven: I dumped each committed document (50D2's own `PHASE_50D2_DUMP` switch; for 50D3 a temporary
copy of the file that wrote the JSON instead of hashing it, deleted right after). Each document has
one `"receivedDate":"2026-01-01"`. With that value put back to `""`, all three hash to **exactly the
recorded values**. So the documents are the pre-50D2 ones in every key except
`contextSnapshot.job.receivedDate`. That value comes from the ruling-A fixture line, which these
tests must have: without a date the record cannot commit any more. No fixture-only change can make them pass.

Options:

| Option | Change | Note |
|---|---|---|
| **A (recommended)** | Replace the recorded hashes: Force `e5f60c8a1d43e28ad3a5923eec2111ee59319dc6b6fc6c98b6c5cd145380b6a8` (both files), plain `0ba8948ca4132db4c1f8866bc8b08bcd2e4afc2863623918315d187af52442f7`. Add a comment: "re-recorded in 50H3: the pre-50D2 document with only contextSnapshot.job.receivedDate '' → '2026-01-01' (the fixture's startDate)". | Edits 3 expected values; the test still proves "nothing else changed" |
| B | Keep the old hashes; set `contextSnapshot.job.receivedDate` back to `''` in the normalised document before hashing | Edits test code instead; keeps the old constants, but hides one real field |

## 9. Owner checks (after §8)

- Open a Job: the field reads "Received Date" with the new hint. Enter a date and Save.
- On a Force draft for that Job, open Draft preview: page 1 shows the date as DD/MM/YYYY and the
  missing-data list has no Received Date line.
- On a Job with a blank Received Date, try Commit: refused with "Received Date on the Job is blank…".
- In the PDF builder: the Job list shows "Received Date" and "Job Date (not used)"; the Add panel's Job
  group shows "Received Date".

---

# Third round — after owner ruling on §8 (Option A, 2026-10-19)

## 10. Hashes re-recorded

| File | Line | Constant | Before 50H3 | Now |
|---|---|---|---|---|
| `src/services/__tests__/phase50d2CertificateText.test.ts` | `:652` | `FORCE_COMMIT_SHA256_BEFORE_50D2` | `ce97dffe…bda16f6` | `e5f60c8a1d43e28ad3a5923eec2111ee59319dc6b6fc6c98b6c5cd145380b6a8` |
| `src/services/__tests__/phase50d2CertificateText.test.ts` | `:653` | `PLAIN_COMMIT_SHA256_BEFORE_50D2` | `af5a7b14…f7ef934d` | `0ba8948ca4132db4c1f8866bc8b08bcd2e4afc2863623918315d187af52442f7` |
| `src/services/__tests__/phase50d3FreeRemark.test.ts` | `:492` | `FORCE_COMMIT_SHA256_BEFORE_50D2` | `ce97dffe…bda16f6` | `e5f60c8a1d43e28ad3a5923eec2111ee59319dc6b6fc6c98b6c5cd145380b6a8` |

Each constant's doc comment now says: "Re-recorded in Phase 50H3 (owner ruling, 2026-10-19): the same pre-50D2
document(s) with only contextSnapshot.job.receivedDate changed, '' → '2026-01-01' (the seeded Job's
startDate, which commit now requires)", and keeps the old hash(es) written out in full. Constant names are
unchanged. Nothing else in either file changed. Both files are LF.

## 11. Final run

| | Files | Tests | tsc |
|---|---|---|---|
| Baseline | 206 passed | 3609 passed | 0 |
| Final | **208 passed** | **3626 passed** (+17 new) | **0** |

Existing tests edited, all with an owner ruling: the 12 Job fixtures (one `startDate` line each, ruling A)
and the 3 hash constants above (ruling on §8). Not committed. Not deployed (hosting only; no rules or
Cloud Function change).
