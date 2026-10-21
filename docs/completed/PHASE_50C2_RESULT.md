# Phase 50C2 — Result: DRAFT-watermarked certificate preview

Date: 2026-10-12 · Branch `feature/trace-ui` · Working copy `C:\Users\seela\Desktop\LIMS-New`.
Nothing was committed to git, staged or stashed. No dev server was started, no login, no real Firestore.

## Summary

- A **draft** record now has a **Preview Certificate (Draft)** button. It evaluates the draft as it is on
  screen, exactly as Commit would, and prints it with **DRAFT** on every page. An amber box above the PDF
  lists what Commit would still refuse, in Commit's own words. Nothing is saved and no number is taken.
- **Committed** and **reviewed** records now print with **DRAFT** (was "UNAPPROVED — …"). Approved prints
  clean. Superseded is unchanged. Voided is untouched (Phase 50F).
- `commitRecord`'s pre-reads and evaluation were moved into two functions that the preview shares. The
  whole old suite passed unchanged after that step: 172 files / 3131 tests, no test edited.
- Final: **173 files / 3143 tests passed, 0 failures, tsc 0.**

## Owner rulings in this session (2026-10-12, before any file was edited)

I stopped before Task 1 because two stated facts were wrong (§9, items 1 and 2) and asked. The owner ruled:

- **R1.** `recordTemplatePrintService.test.ts:165-169` — a third old test that expects a draft to be refused,
  not named in P7 — **rewrite it to the new rule**.
- **R2.** The three fail-closed checks (temperature instrument changed, standard not pre-read, missing
  pre-read) **stay in the shared evaluation code, in today's order** — not in the transaction only.

## 1. Pre-work and baseline

```
git branch
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

git worktree list
C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]

git status
On branch feature/trace-ui
Your branch is ahead of 'origin/feature/trace-ui' by 5 commits.
(71 tracked files modified and many untracked files, all from earlier phases; saved to the session
 temp folder as git-status-start.txt and compared at the end, §10)
```

Node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`): 8, every one the PDF MCP
server, none of them the app:

```
15072, 9180, 16100, 17208  "C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" -y @modelcontextprotocol/server-pdf --stdio
38336, 29188, 31908, 18140 "node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio
```

- No dev server: nothing listens on port 5173.
- `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` exists; no process runs from it.
- All work was done in `C:\Users\seela\Desktop\LIMS-New`.

Backups made before editing, in
`C:\Users\seela\AppData\Local\Temp\claude\C--Users-seela-Desktop-LIMS-New\0d552d30-f2b9-4fb0-9f6b-ee968490d8d5\scratchpad\backup-50c2\`:

| File | Bytes before | Line endings |
|---|---|---|
| src/services/calibrationRecordService.ts | 74,897 | LF |
| src/services/recordTemplatePrintService.ts | 6,475 | LF |
| src/services/__tests__/recordTemplatePrintService.test.ts | 8,485 | LF |
| src/pages/RecordEntryPage.tsx | 76,083 | LF |
| src/components/TemplateBasedRecordPdfGenerator.tsx | 4,753 | LF |

Baseline: `npm test` → **Test Files 172 passed (172), Tests 3131 passed (3131)** (95.13 s).
`npx tsc --noEmit` → exit 0, no errors.

## 2. Gate outputs

**Task 1 — the new test, failing first** (`npx vitest run src/services/__tests__/phase50c2DraftPreview.test.ts`):

```
 × … 1. a complete draft has no issues, and its preview equals what commit then stores
 × … 2. both ticked: each direction equals the committed one
 × … 3. a direction that is not ticked has no entry in the preview, as at commit
 × … 4. every stored document, its version and the counter are unchanged; the draft passed in is not mutated
 × … 5. still previews; its issues are the ones commit refuses with, in order; only cells with an error are left out
 × … 6. a Job edited after the draft was created: the preview shows the edited values and evaluates with the edited resolution
 × … 7. status draft, no record number, no committedAt
 × … a standard that cannot be loaded is listed exactly as commit lists it (owner ruling 2026-10-12)
 × … a Job item that cannot be read throws, with the message commit gives
 × … a Job that cannot be read throws, with the message commit gives
 × … only a draft is previewed this way
 every one: TypeError: calibrationRecordService.buildDraftPreview is not a function
 Test Files  1 failed (1)
      Tests  11 failed (11)
```

**Task 2 — full old suite after the lift-out, no test edited.** The Task 1 file already existed and could
not pass yet, so it was left out of this run:
`npx vitest run --exclude "src/services/__tests__/phase50c2DraftPreview.test.ts"`

```
 Test Files  172 passed (172)
      Tests  3131 passed (3131)
   Duration  116.58s
```

- `npx tsc --noEmit` → exit 0.
- No test edited: every file changed since the session-start snapshot (`find … -newer git-status-start.txt`)
  is `src/services/calibrationRecordService.ts` and the new test file. Nothing else.
- The moved code is verbatim. A script cut the original line ranges out of the backup, removed the extra
  indentation and diffed them against the new function bodies:
  - original 1161-1300 + 1313-1332 vs `evaluateForCommit`: **identical**;
  - original 1042-1126 (without 1052, the `getRecordById` line that stays in commit) vs `readCommitInputs`:
    identical except one comment line, "frozen into conversionSnapshots below" → "… by evaluateForCommit".

**Task 3 — the new test passing:**

```
 ✓ src/services/__tests__/phase50c2DraftPreview.test.ts (11 tests) 171ms
 Test Files  1 passed (1)
      Tests  11 passed (11)
```

## 3. Source changes

Line numbers are of the file as it is now. Only this phase's changes are listed; these files already held
uncommitted work from earlier phases.

### src/services/calibrationRecordService.ts (74,897 → 81,205 bytes)

- **523-850 (new)** — Task 2: commit's pre-reads and evaluation, moved out unchanged:
  - `interface CommitInputs` (529-539): `standardSnapshots`, `instrumentPreRead`, `conversionRules`,
    `currentItemUuc`, `currentItemCertificate`.
  - `async function readCommitInputs(preRead: CalibrationRecord | null): Promise<CommitInputs>` (546-633).
    It reads, in today's order: pinned version via `getVersion` → standards → temperature instrument →
    conversion rules → Job item (UUC + 50C values). Everything except the conversion rules is for a draft
    only, as before. The conversion rules are read on every call, as before. It throws, as before, when the
    Job or the item cannot be read.
  - `interface CommitEvaluation` (636-651): `issues`, `rows`, `summary`, `directions`,
    `environmentInstrument`, `conversionSnapshots`, `itemUuc`, `itemCertificate`.
  - `function evaluateForCommit(snapshot, record, inputs, now): CommitEvaluation` (670-850). No Firestore
    access. It holds today's checks in today's order and wording (rounds → instrument → standards →
    missing-pre-read guard → certificate number/date → inspection → directions → rows → summary), then the
    conversion snapshots stamped with `now`. Per ruling R2 the three fail-closed checks are here. In a
    preview the instrument check and the guard can't fire, because the pre-read and the evaluation see the
    same draft.
- **1367-1487 `commitRecord`** — now calls `readCommitInputs(preRead)` before the transaction and
  `evaluateForCommit` inside it. The transaction keeps everything else: the authoritative re-read, the
  status / idempotent-retry checks, the version and counter reads, the refusal, the number and the write.
  `now` is now created just before evaluation instead of just after the refusal, because the conversion
  snapshots need it. The same `now` still allocates the number. What commit writes is unchanged; it now
  reads from `evaluation.*` / `inputs.standardSnapshots`.
- **1489-1552 `buildDraftPreview(draft)` (new)** — Task 3:
  - It refuses anything that is not a draft and calls `readCommitInputs(draft)` on the record passed in.
  - It reads the pinned version document **raw**, exactly as the transaction does (`getDoc` of
    `recorderTemplateVersions/{templateId}_v{version}`, same "no longer exists" message), and calls
    `evaluateForCommit(…, new Date())`.
  - It returns `{ record, issues }`. `record` is the draft with rows / summary / directions /
    standardSnapshots / environmentInstrument / conversionSnapshots filled, and the five Job item values on
    `contextSnapshot.item`. Status stays draft, with no number and no `committedAt`. It never writes.

The `commitRecord` body after the change:

```ts
  /**
   * Commits a Draft: validates completeness against the PINNED template
   * version (never the live template), evaluates row formulas and summary
   * fields via evaluateMockup, allocates the record number transactionally,
   * and freezes the record. Idempotent: calling this again on an
   * already-committed record returns the existing number without
   * re-allocating (see calibrationRecordService.test.ts for the retry proof).
   */
  async commitRecord(id: string, userId: string): Promise<{ recordNumber: string }> {
    try {
      const recordRef = doc(db, RECORDS_COLLECTION, id);

      // Phase 50C2: the reads made before the transaction (standards,
      // temperature instrument, conversion rules, Job item) are
      // readCommitInputs', shared with the draft preview.
      const preRead = await this.getRecordById(id);
      const inputs = await readCommitInputs(preRead);

      const result = await runTransaction(db, async (transaction) => {
        const recordSnap = await transaction.get(recordRef);
        if (!recordSnap.exists()) {
          throw new Error('Record not found');
        }
        const record = documentToRecord(recordSnap.data(), recordSnap.id);

        // Idempotent retry: a commit that already succeeded returns its
        // number rather than erroring or re-allocating.
        if (record.status === 'committed') {
          return { recordNumber: record.recordNumber! };
        }
        if (record.status !== 'draft') {
          throw new Error(`Cannot commit a record in status "${record.status}".`);
        }

        const versionRef = doc(db, 'recorderTemplateVersions', `${record.templateId}_v${record.templateVersion}`);
        const versionSnap = await transaction.get(versionRef);
        if (!versionSnap.exists()) {
          throw new Error('The pinned template version for this record no longer exists.');
        }
        const versionData = versionSnap.data() as any;
        const snapshot: RecorderTemplate = versionData.snapshot;

        const counterRef = doc(db, COUNTERS_COLLECTION, record.templateId);
        const counterSnap = await transaction.get(counterRef);
        const counterData = counterSnap.exists() ? (counterSnap.data() as any) : null;
        const counter: RecordNumberCounterState = {
          currentNumber: counterData?.currentNumber ?? 0,
          currentYear: counterData?.currentYear ?? new Date().getFullYear(),
          lastResetAt: counterData?.lastResetAt?.toDate() || undefined,
        };

        // Phase 50C2: the completeness checks and the evaluation are
        // evaluateForCommit's, shared with the draft preview. `now` is taken
        // before it because the conversion snapshots it freezes need the
        // commit time; the number below is allocated with the same one.
        const now = new Date();
        const evaluation = evaluateForCommit(snapshot, record, inputs, now);

        if (evaluation.issues.length > 0) {
          throw new RecordNotCommittableError(evaluation.issues);
        }

        // ── Allocate the number (ADR-008: on first commit, in this same transaction) ──
        const reset = shouldResetCounter(snapshot.recordNumberFormat, counter, now);
        const nextNumber = (reset ? 0 : counter.currentNumber) + 1;
        const currentYear = now.getFullYear();
        const recordNumber = formatRecordNumber(snapshot.recordNumberFormat, nextNumber, currentYear);

        transaction.set(counterRef, {
          currentNumber: nextNumber,
          currentYear,
          ...(reset ? { lastResetAt: Timestamp.now() } : counter.lastResetAt ? { lastResetAt: Timestamp.fromDate(counter.lastResetAt) } : {}),
        });

        transaction.update(recordRef, {
          status: 'committed',
          recordNumber,
          rows: evaluation.rows,
          summary: evaluation.summary,
          // Phase 49F: ONLY the ticked directions, so a direction that is not
          // ticked keeps nothing in the committed record (F4). Replaces the
          // draft's whole map. Absent for a template without directions.
          ...(evaluation.directions ? { directions: directionsToDocument(evaluation.directions) } : {}),
          // Frozen standards travel with the record (ADR-013 D6), so the
          // numbers above stay re-derivable after any recalibration.
          standardSnapshots: Object.fromEntries(
            Object.entries(inputs.standardSnapshots).map(([key, snap]) => [key, standardSnapshotToDocument(snap)]),
          ),
          // Phase 49H: the temperature instrument, frozen for the certificate.
          // Absent when the record has none (no required round, nothing picked).
          ...(evaluation.environmentInstrument
            ? { environmentInstrument: standardSnapshotToDocument(evaluation.environmentInstrument) }
            : {}),
          // ADR-015 D7: frozen per-cell conversion — see buildConversionSnapshots.
          conversionSnapshots: Object.fromEntries(
            Object.entries(evaluation.conversionSnapshots).map(([key, snap]) => [key, conversionSnapshotToDocument(snap)]),
          ),
          // Phase 49B (D1): freeze the Job item's resolution and unit that
          // UUC_* were just evaluated with. Built from the stored document's
          // own contextSnapshot so every other key — capturedAt included —
          // is written back exactly as read.
          contextSnapshot: {
            ...recordSnap.data().contextSnapshot,
            item: {
              ...recordSnap.data().contextSnapshot?.item,
              resolution: evaluation.itemUuc.uucResolution,
              unit: evaluation.itemUuc.uucUnit,
              // Phase 50C (D1, D2, D4): what the certificate prints, as on the
              // Job at commit.
              certificateNumber: evaluation.itemCertificate.certificateNumber,
              calibrationDate: evaluation.itemCertificate.calibrationDate,
              calibrationMethods: evaluation.itemCertificate.calibrationMethods,
            },
          },
          committedAt: serverTimestamp(),
          committedBy: userId,
        });

        return { recordNumber };
      });

      return result;
    } catch (error: any) {
      console.error('Error committing record:', error);
      if (error instanceof RecordNotCommittableError) throw error;
      if (error.message) throw error;
      throw new Error('Failed to commit record');
    }
  },
```

### src/services/recordTemplatePrintService.ts (6,475 → 6,553 bytes)

- **14-22** header comment: the lifecycle rule is now 50C2's (every status prints; DRAFT / SUPERSEDED / clean).
- **36-42** `WATERMARK_BY_STATUS`: `draft`, `committed`, `reviewed` → `'DRAFT'`. `superseded` unchanged.
  `voided` not added.
- **44-49** `assertPrintable` kept as an empty function with a comment (no status refuses now); still called
  by `validateTemplate` and `generatePdfBlob`.
- **109** `validateTemplate` doc comment: "for a draft or" removed.

### src/pages/RecordEntryPage.tsx (76,083 → 76,662 bytes)

- **873-882 (new)** `onScreenDraftFields()`: exactly the fields `handleCommit` saved (rows from
  `liveRecalc.getLatestRows()`, `environment`, `recordInputs`, `directions` when the template has them,
  `environmentInstrumentId` when set). Typed as `updateDraftRecord`'s own argument.
- **889** `handleCommit` now saves `onScreenDraftFields()`. One helper, so commit and preview can't drift.
- **1565-1580** the button shows at every status. A draft's label is "Preview Certificate (Draft)", every
  other status's is "Print Certificate". For a draft it passes
  `getDraft={() => ({ ...record, ...onScreenDraftFields() })}`, which assembles the draft and saves nothing.

### src/components/TemplateBasedRecordPdfGenerator.tsx (4,753 → 7,828 bytes)

- **9-14** header comment; **17, 23** imports (`useRef`, `calibrationRecordService`); **28-32** new
  optional prop `getDraft`.
- **44-75** draft state and `handleStart`. For a draft it calls
  `buildDraftPreview(getDraft ? getDraft() : record)` first, keeps the returned issues and passes the
  returned record to `useTemplatePdfWorkflow` (`printedRecord`, line 52). A failure shows like `wf.error`
  and nothing opens. The preview is used only while the record is a draft, so a committed record can never
  print an old draft preview.
- **84-100** trigger: `aria-busy` while preparing. The default (non-trigger) button label says
  "Preview Certificate (Draft)" for a draft.
- **129** closing the preview forgets the draft preview.
- **136-150** the amber box above the PDF: "Draft preview — not a certificate." and, when there are issues,
  "Not yet complete:" with one bullet per issue.
- **161-163** a draft downloads as `<record id>-draft-preview.pdf`; others as before. *Not asked for in the
  prompt — added so a downloaded draft is never named like a certificate. Easy to revert if unwanted.*
- **171-175** the preview-build error, styled like `wf.error`; **186-190** "Preparing draft preview…".
- `useTemplatePdfWorkflow.ts` was **not** edited.

## 4. recordTemplatePrintService.test.ts — every changed line (before → after)

Only the three spots allowed (P7 + ruling R1). No other existing test changed (§2, `find -newer`).

Old 97-102 → new 97-98 — draft moves to the does-not-throw list:

```diff
-describe('assertPrintable (Task 3: draft is blocked entirely)', () => {
-  it('throws RecordNotPrintableError for a draft', () => {
-    expect(() => assertPrintable(baseRecord({ status: 'draft' }))).toThrow(RecordNotPrintableError);
-  });
-
-  it.each(['committed', 'reviewed', 'approved', 'superseded'] as const)('does not throw for status %s', (status) => {
+describe('assertPrintable (Phase 50C2: a draft prints too, as a DRAFT-watermarked preview)', () => {
+  it.each(['draft', 'committed', 'reviewed', 'approved', 'superseded'] as const)('does not throw for status %s', (status) => {
```

Old 165-169 → new 161-166 — ruling R1, rewritten to the new rule:

```diff
-  it('rejects a draft record before ever resolving a template version', async () => {
+  it('prints a draft record too (Phase 50C2): resolves its pinned template version and renders it', async () => {
     const record = baseRecord({ status: 'draft' });
-    await expect(recordTemplatePrintService.generatePdfBlob(fakePdfTemplate, record)).rejects.toThrow(RecordNotPrintableError);
-    expect(mocks.getVersion).not.toHaveBeenCalled();
+    await recordTemplatePrintService.generatePdfBlob(fakePdfTemplate, record);
+    expect(mocks.getVersion).toHaveBeenCalledWith('tpl1', 2);
+    expect(mocks.renderTemplateWithContext.mock.calls[0][1].record).toBe(record);
   });
```

Old 201-205 → new 198-203 — committed/reviewed → `'DRAFT'`, plus a draft case:

```diff
   it.each([
-    ['committed', 'UNAPPROVED — NOT YET REVIEWED'],
-    ['reviewed', 'UNAPPROVED — PENDING FINAL APPROVAL'],
+    ['draft', 'DRAFT'],
+    ['committed', 'DRAFT'],
+    ['reviewed', 'DRAFT'],
     ['superseded', 'SUPERSEDED — SEE REVISION'],
```

The file now has 16 tests (was 15: the watermark table gained the draft row).

## 5. `git diff --stat` (tracked files) and the new test file

Compared with the session start, the only changed lines are:
- **new:** `TemplateBasedRecordPdfGenerator.tsx` (91), `recordTemplatePrintService.test.ts` (20),
  `recordTemplatePrintService.ts` (35);
- **grown:** `RecordEntryPage.tsx` 840 → 874, `calibrationRecordService.ts` 585 → 963 (both were already
  modified before this phase);
- **totals:** 71 → 74 files, 6363/1414 → 6762/1573 lines.

Every other line has the same numbers; only the width of its +/- bar changed.

```
 docs/FORMULA_REFERENCE.md                          |  96 +-
 docs/adr/ADR-006-rounds-and-environment.md         |   2 +
 docs/adr/ADR-009-environment-references.md         |   2 +
 ...R-010-evaluation-contexts-and-summary-fields.md |   2 +
 firestore.rules                                    |  49 +-
 package.json                                       |   3 +-
 src/App.tsx                                        |  10 +-
 src/components/FormulaHelpModal.tsx                |   4 +-
 src/components/JobModal.tsx                        | 128 ++-
 src/components/PdfTemplateBuilderModal.tsx         | 796 +++++++++++------
 src/components/PdfTemplateManagerModal.tsx         | 103 ++-
 src/components/StatementOfConformityPdfUpload.tsx  |  47 +-
 src/components/TemplateBasedPdfPreviewModal.tsx    | 179 +++-
 src/components/TemplateBasedRecordPdfGenerator.tsx |  91 +-
 src/components/TemplateSelectorModal.tsx           |  21 +-
 src/components/__tests__/FormulaHelpModal.test.tsx |   2 +-
 .../components/ElementPropertiesPanel.tsx          |  29 +-
 .../components/PdfTemplateBuilderCanvas.tsx        | 189 +++-
 .../pdf-template-builder/hooks/useClipboard.ts     |  43 +-
 .../pdf-template-builder/hooks/useUndoRedo.ts      | 158 ++--
 src/modules/pdf-template-builder/types.ts          |  16 +
 .../recorder/components/CalculationTraceModal.tsx  |  23 +-
 .../recorder/components/EnvironmentBlock.tsx       | 123 ++-
 src/modules/recorder/components/RecordingGrid.tsx  | 104 ++-
 .../components/__tests__/EnvironmentBlock.test.tsx |  19 +-
 .../components/__tests__/RecordingGrid.test.tsx    |   1 +
 .../__tests__/RecordingGridSelection.test.tsx      |   1 +
 .../recorder/formula/__tests__/builtins.test.ts    |   2 +-
 .../recorder/formula/__tests__/validator.test.ts   |   4 +-
 .../formula/__tests__/variableDocs.test.ts         |   8 +-
 src/modules/recorder/formula/builtinDocs.ts        |  48 +
 src/modules/recorder/formula/builtins.ts           |  20 +
 src/modules/recorder/formula/evaluator.ts          |  79 +-
 src/modules/recorder/formula/index.ts              |   1 +
 src/modules/recorder/formula/trace.ts              |  27 +-
 src/modules/recorder/formula/validator.ts          | 179 +++-
 src/modules/recorder/formula/variableDocs.ts       |  90 +-
 src/modules/recorder/hooks/useDraftAutosave.ts     |  22 +-
 src/modules/recorder/hooks/useLiveRecalculation.ts |  53 +-
 src/pages/RecordEntryPage.tsx                      | 874 ++++++++++++++-----
 src/pages/RecorderTemplateBuilderPage.tsx          | 408 ++++++++-
 src/pages/SettingsPage.tsx                         |  23 +-
 src/pages/__tests__/builderTabInventory.test.tsx   |  26 +-
 src/pages/equipment/EquipmentDetailPage.tsx        |   4 +
 .../__tests__/blockContextIsolation.test.ts        |   2 +-
 .../__tests__/calibrationRecordService.test.ts     |  27 +-
 src/services/__tests__/formulaVariableList.test.ts |   6 +-
 src/services/__tests__/pdfTemplateRenderer.test.ts |   5 +-
 src/services/__tests__/recordEnvironment.test.ts   |  45 +-
 .../__tests__/recordTemplatePrintService.test.ts   |  20 +-
 .../__tests__/recorderTemplateMockup.test.ts       |  23 +-
 .../__tests__/standardNamespaceIsolation.test.ts   |   4 +-
 src/services/calibrationRecordService.ts           | 963 +++++++++++++++++----
 src/services/draftRecovery.ts                      |  51 +-
 src/services/equipmentControlService.ts            |   3 +
 src/services/pdf-renderers/renderDocumentsTable.ts | 186 ++--
 src/services/pdf-renderers/renderEquipmentTable.ts | 211 +++--
 src/services/pdf-renderers/renderRecordTable.ts    | 128 ++-
 src/services/pdf-renderers/renderTrainingTable.ts  | 234 +++--
 src/services/pdfDataResolver.ts                    |   1 +
 src/services/pdfFontManager.ts                     |  50 +-
 src/services/pdfTemplateRenderer.ts                | 242 ++----
 src/services/pdfTemplateService.ts                 |  10 +-
 src/services/recordCalculationTrace.ts             | 709 ++++++++++++++-
 src/services/recordEnvironment.ts                  | 274 +++++-
 src/services/recordRecalculation.ts                |  31 +-
 src/services/recordTemplatePrintService.ts         |  35 +-
 src/services/recorderTemplateMockup.ts             | 298 ++++++-
 src/services/recorderTemplateService.ts            |  24 +
 src/services/recorderTemplateValidation.ts         | 376 +++++++-
 src/services/referenceStandardOptions.ts           |  54 +-
 src/services/referenceStandardVariables.ts         |   4 +
 src/services/thaiPdfFontService.ts                 |  18 +-
 src/types/index.ts                                 | 192 +++-
 74 files changed, 6762 insertions(+), 1573 deletions(-)
```

The full new test file, `src/services/__tests__/phase50c2DraftPreview.test.ts` (613 lines, untracked):

```ts
/**
 * phase50c2DraftPreview.test.ts
 *
 * Phase 50C2: calibrationRecordService.buildDraftPreview(draft) evaluates a
 * draft the way commitRecord would evaluate it now, for the DRAFT-watermarked
 * certificate preview, and writes nothing (owner decisions P1-P6).
 *   1. without directions, a complete draft's preview equals what commit stores
 *   2. with two ticked directions, each direction equals the committed one
 *   3. a direction that is not ticked is absent, as at commit
 *   4. nothing is written: every stored document, its version and the counter
 *      are unchanged, and the draft passed in is not mutated
 *   5. an incomplete draft still previews; its issues are commit's, in order,
 *      and only the cells with an error are left out
 *   6. a Job edited after the draft was created reaches the preview
 *   7. the result is still a draft: no record number, no committedAt
 * Also: a standard that cannot be loaded is listed as commit lists it (owner
 * ruling 2026-10-12: commit's fail-closed checks are shared with the preview),
 * a Job or item that cannot be read throws as commit does, and only a draft
 * is previewed.
 *
 * Uses the same fake Firestore as phase50cFreezeJobItem.test.ts. The
 * directions template is phase49fDirections.test.ts's, with two directions
 * and one direction input box.
 *
 * Every frozen snapshot carries `capturedAt`, the moment it was read, so the
 * preview's and commit's differ there by the time between the two calls.
 * They are compared with that one field left out (after checking it is a Date).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type {
  CalibrationRecord,
  RecordDirectionData,
  RecordInputField,
  RecorderTemplate,
  TemplateDirection,
} from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { unitConversionRuleService } from '../unitConversionRuleService';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

/** F = 10·R newtons. */
const STD_A = 'CAL-A::eq-a';
/** A key nothing can load. */
const STD_MISSING = 'NOPE::eq-0';

type ItemFields = {
  resolution?: string;
  unit?: string;
  certificateNumber?: string;
  calibrationDate?: string;
  calibrationMethods?: string;
};

function seedJob(item: ItemFields) {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Preview Job',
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
          name: 'Universal Testing Machine',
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
    },
    version: 0,
  });
  // Phase 49H: the temperature instrument every draft names (H2).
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

function seedStandard(key: string, slope: number) {
  const [equipmentId, equationId] = key.split('::');
  store().set(`equipmentControl/${equipmentId}`, {
    data: {
      name: `Transducer ${equipmentId}`,
      category: 'FRC',
      serialNumber: `SN-${equipmentId}`,
      isReferenceStandard: true,
      status: 'active',
      lastCalibrationDate: '2026-01-15',
      nextCalibrationDate: '2027-01-15',
    },
    version: 0,
  });
  store().set(`equipmentControl/${equipmentId}/conversionEquations/${equationId}`, {
    data: {
      name: 'range',
      inputUnit: 'mV/V',
      outputUnit: 'N',
      degree: 1,
      // Stored DESCENDING: [slope, 0] is F = slope·R.
      coefficients: [slope, 0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      divisor: 1,
      uCal: 0.05,
      createdAt: new Date('2026-01-15'),
    },
    version: 0,
  });
}

async function seedRule(): Promise<string> {
  return unitConversionRuleService.add({
    name: 'mV/V to %', fromUnit: 'mV/V', toUnit: '%', expression: 'VALUE * 100', active: true, createdBy: 'admin1',
  });
}

async function seedActiveTemplate(template: RecorderTemplate): Promise<string> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = template;
  const id = await recorderTemplateService.createTemplate(input as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

/** No directions. One required temperature round (roundCount 1, no round settings). */
function plainTemplate(): RecorderTemplate {
  return {
    id: 'tplPlain',
    name: 'Preview test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['PRV'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
          { id: 'NOM', label: 'Nominal', order: 1, type: 'number' },
          { id: 'R', label: 'Reading', order: 2, type: 'number' },
          { id: 'F', label: 'Force', order: 3, type: 'formula', expression: 'STD_C1 * M_R * STD_TO_N' },
          {
            id: 'ERR', label: 'Error', order: 4, type: 'formula', expression: 'M_F - M_NOM',
            unitMode: 'fixed', unit: '%', conversionEnabled: true, conversionSourceUnit: 'mV/V',
          },
          { id: 'RES', label: 'Resolution', order: 5, type: 'formula', expression: 'UUC_RES * UUC_TO_N' },
        ],
      },
    ],
    summaryFields: [
      { id: 'NPTS', label: 'Points', type: 'number', expression: 'col_count(M_NOM)' },
      { id: 'FMAX', label: 'Max force', type: 'number', expression: 'col_max(M_F)' },
    ],
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  };
}

const RECORD_INPUTS: RecordInputField[] = [
  { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
  { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
];

const DIRECTIONS: TemplateDirection[] = [
  { id: 'T', label: 'Tension', enabledBy: 'TENS' },
  { id: 'C', label: 'Compression', enabledBy: 'COMP' },
];

/** phase49fDirections.test.ts's template with two directions and one direction input box. */
function directionsTemplate(): RecorderTemplate {
  return {
    ...plainTemplate(),
    id: 'tplDir',
    name: 'Directions preview test',
    recordNumberFormat: {
      parts: ['FRC'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
          { id: 'NOM', label: 'Nominal', order: 1, type: 'number' },
          { id: 'R', label: 'Reading', order: 2, type: 'number' },
          { id: 'F', label: 'Force', order: 3, type: 'formula', expression: 'STD_C1 * M_R * STD_TO_N / REPORT_TO_N' },
          {
            id: 'ERR', label: 'Error', order: 4, type: 'formula', expression: 'M_F - M_NOM',
            unitMode: 'fixed', unit: '%', conversionEnabled: true, conversionSourceUnit: 'mV/V',
          },
          { id: 'RES', label: 'Resolution', order: 5, type: 'formula', expression: 'UUC_RES * UUC_TO_N / REPORT_TO_N' },
          { id: 'D', label: 'Direction code', order: 6, type: 'formula', expression: 'DIR_IS_T * 10 + DIR_IS_C' },
        ],
      },
    ],
    summaryFields: [
      { id: 'NPTS', label: 'Points', type: 'number', expression: 'col_count(M_NOM)' },
      { id: 'FMAX', label: 'Max force', type: 'number', expression: 'col_max(M_F)' },
      { id: 'DIRS', label: 'Direction code', type: 'number', expression: 'DIR_IS_T * 10 + DIR_IS_C' },
    ],
    recordInputs: RECORD_INPUTS,
    directions: DIRECTIONS,
    directionInputs: [{ id: 'Z1', label: 'Zero after run 1' }],
  };
}

const ENVIRONMENT: CalibrationRecord['environment'] = [{ roundIndex: 1, temperatureC: 21.5 }];

const PLAIN_ITEM: ItemFields = {
  resolution: '0.01',
  unit: 'N',
  certificateNumber: 'CERT-TEST-001',
  calibrationDate: '2026-10-01',
  calibrationMethods: 'M1',
};

const PLAIN_ROWS: CalibrationRecord['rows'] = [
  { M_STDSEL: STD_A, M_NOM: 24.9, M_R: 2.5 },
  { M_STDSEL: STD_A, M_NOM: 50.2, M_R: 5 },
  {}, // never used: dropped at commit
];

async function setupPlainDraft(rows: CalibrationRecord['rows'] = PLAIN_ROWS): Promise<{ recordId: string; templateId: string }> {
  seedJob(PLAIN_ITEM);
  seedStandard(STD_A, 10);
  await seedRule();
  const templateId = await seedActiveTemplate(plainTemplate());
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, { rows, environment: ENVIRONMENT, environmentInstrumentId: TMP_ID });
  return { recordId, templateId };
}

const DIRECTIONS_ITEM: ItemFields = {
  resolution: '0.001',
  unit: 'kN',
  certificateNumber: 'CERT-TEST-001',
  calibrationDate: '2026-10-01',
};

/** T reports in kN with the Job's UUC values; C reports in N and overrides both. */
function directionsData(): Record<string, RecordDirectionData> {
  return {
    T: {
      rows: [{ M_STDSEL: STD_A, M_NOM: 0.025, M_R: 2.5 }, { M_STDSEL: STD_A, M_NOM: 0.049, M_R: 5 }, {}],
      reportUnit: 'kN',
      inputs: { Z1: '0.5' },
    },
    C: {
      rows: [
        { M_STDSEL: STD_A, M_NOM: 25, M_R: 2.5 },
        { M_STDSEL: STD_A, M_NOM: 50, M_R: 5 },
        { M_STDSEL: STD_A, M_NOM: 99, M_R: 10 },
      ],
      reportUnit: 'N',
      uucResolution: '0.5',
      uucUnit: 'N',
      inputs: { Z1: '0.25' },
    },
  };
}

async function setupDirectionsDraft(recordInputs: Record<string, boolean | string>): Promise<{ recordId: string }> {
  seedJob(DIRECTIONS_ITEM);
  seedStandard(STD_A, 10);
  await seedRule();
  await seedActiveTemplate(directionsTemplate());
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    directions: directionsData(),
    environment: ENVIRONMENT,
    recordInputs,
    environmentInstrumentId: TMP_ID,
  });
  return { recordId };
}

// ── Helpers ─────────────────────────────────────────────────────────────────

async function readDraft(recordId: string): Promise<CalibrationRecord> {
  const draft = await calibrationRecordService.getRecordById(recordId);
  expect(draft!.status).toBe('draft');
  return draft!;
}

async function commitAndRead(recordId: string): Promise<CalibrationRecord> {
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  const committed = await calibrationRecordService.getRecordById(recordId);
  expect(committed!.status).toBe('committed');
  return committed!;
}

/** A frozen snapshot without its capturedAt, after checking it is a Date. */
function withoutCapturedAt<T extends { capturedAt: Date }>(snapshot: T | undefined): Omit<T, 'capturedAt'> | undefined {
  if (!snapshot) return undefined;
  const { capturedAt, ...rest } = snapshot;
  expect(capturedAt).toBeInstanceOf(Date);
  return rest;
}

function mapWithoutCapturedAt<T extends { capturedAt: Date }>(snapshots: Record<string, T> | undefined) {
  return Object.fromEntries(Object.entries(snapshots ?? {}).map(([key, snapshot]) => [key, withoutCapturedAt(snapshot)]));
}

/** What commit freezes on the record itself, capturedAt left out. */
function frozenValues(record: CalibrationRecord) {
  return {
    rows: record.rows,
    summary: record.summary,
    standardSnapshots: mapWithoutCapturedAt(record.standardSnapshots),
    environmentInstrument: withoutCapturedAt(record.environmentInstrument),
    conversionSnapshots: mapWithoutCapturedAt(record.conversionSnapshots),
    contextSnapshotItem: record.contextSnapshot.item,
  };
}

/**
 * A deep copy of a stored value. Timestamps are kept as they are: a fake
 * Timestamp.now() gives a new Date on every toDate(), so copying its date
 * would make two reads of an untouched document differ.
 */
function copyStored(value: unknown): unknown {
  if (value instanceof Date) return new Date(value.getTime());
  if (Array.isArray(value)) return value.map(copyStored);
  if (value !== null && typeof value === 'object' && typeof (value as { toDate?: unknown }).toDate !== 'function') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copyStored(item)]));
  }
  return value;
}

function storeContents() {
  return new Map(
    [...store().entries()].map(([path, entry]) => [path, { entry, version: entry.version, data: copyStored(entry.data) }]),
  );
}

/** Freezes every nested object, so any write to it throws (test modules are strict mode). */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item);
  }
  return value;
}

// ── Tests ───────────────────────────────────────────────────────────────────

describe('buildDraftPreview — a template without directions', () => {
  it('1. a complete draft has no issues, and its preview equals what commit then stores', async () => {
    const { recordId } = await setupPlainDraft();
    const preview = await calibrationRecordService.buildDraftPreview(await readDraft(recordId));
    expect(preview.issues).toEqual([]);

    const committed = await commitAndRead(recordId);
    expect(frozenValues(preview.record)).toEqual(frozenValues(committed));

    // Not equal by being empty: the blank row is dropped, both rows computed,
    // both errors converted, the standard and the instrument frozen.
    expect(preview.record.rows).toHaveLength(2);
    expect(preview.record.rows.map((row) => row.M_F)).toEqual([10 * 2.5 * 1, 10 * 5 * 1]);
    expect(preview.record.summary).toEqual({ NPTS: 2, FMAX: 10 * 5 * 1 });
    expect(Object.keys(preview.record.conversionSnapshots!)).toEqual(['0:M_ERR', '1:M_ERR']);
    expect(Object.keys(preview.record.standardSnapshots!)).toEqual([STD_A]);
    expect(preview.record.environmentInstrument!.equipmentId).toBe(TMP_ID);
  });
});

describe('buildDraftPreview — a template with two directions', () => {
  it('2. both ticked: each direction equals the committed one', async () => {
    const { recordId } = await setupDirectionsDraft({ TENS: true, COMP: true });
    const preview = await calibrationRecordService.buildDraftPreview(await readDraft(recordId));
    expect(preview.issues).toEqual([]);

    const committed = await commitAndRead(recordId);
    expect(Object.keys(preview.record.directions!)).toEqual(['T', 'C']);
    expect(Object.keys(committed.directions!)).toEqual(['T', 'C']);
    for (const id of ['T', 'C']) {
      const shown = preview.record.directions![id];
      const stored = committed.directions![id];
      expect(shown.rows).toEqual(stored.rows);
      expect(shown.summary).toEqual(stored.summary);
      expect(shown.inputs).toEqual(stored.inputs);
      expect(shown.reportUnit).toEqual(stored.reportUnit);
      expect(shown.uucResolution).toEqual(stored.uucResolution);
      expect(shown.uucUnit).toEqual(stored.uucUnit);
      expect(mapWithoutCapturedAt(shown.conversionSnapshots)).toEqual(mapWithoutCapturedAt(stored.conversionSnapshots));
    }
    // The record's own values too: with directions its rows and summary stay empty.
    expect(frozenValues(preview.record)).toEqual(frozenValues(committed));

    // Not equal by being empty.
    expect(preview.record.directions!.T).toMatchObject({ reportUnit: 'kN', uucResolution: '0.001', uucUnit: 'kN', inputs: { Z1: '0.5' } });
    expect(preview.record.directions!.C).toMatchObject({ reportUnit: 'N', uucResolution: '0.5', uucUnit: 'N', inputs: { Z1: '0.25' } });
    expect(preview.record.directions!.T.rows).toHaveLength(2);
    expect(preview.record.directions!.C.rows).toHaveLength(3);
    expect(preview.record.directions!.T.summary).toMatchObject({ NPTS: 2, DIRS: 10 });
    expect(preview.record.directions!.C.summary).toMatchObject({ NPTS: 3, DIRS: 1 });
    expect(Object.keys(preview.record.directions!.C.conversionSnapshots!)).toEqual(['0:M_ERR', '1:M_ERR', '2:M_ERR']);
  });

  it('3. a direction that is not ticked has no entry in the preview, as at commit', async () => {
    const { recordId } = await setupDirectionsDraft({ TENS: true, COMP: false });
    const draft = await readDraft(recordId);
    expect(Object.keys(draft.directions!)).toEqual(['T', 'C']); // the draft keeps Compression's rows (F4)

    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expect(preview.issues).toEqual([]);
    expect(Object.keys(preview.record.directions!)).toEqual(['T']);

    const committed = await commitAndRead(recordId);
    expect(Object.keys(committed.directions!)).toEqual(['T']);
    expect(preview.record.directions!.T.rows).toEqual(committed.directions!.T.rows);
  });
});

describe('buildDraftPreview — writes nothing (P5)', () => {
  it('4. every stored document, its version and the counter are unchanged; the draft passed in is not mutated', async () => {
    const { recordId, templateId } = await setupPlainDraft();
    // A counter that already holds a number, so "unchanged" is not just "still absent".
    store().set(`recordNumberCounters/${templateId}`, { data: { currentNumber: 7, currentYear: 2026 }, version: 3 });
    const draft = await readDraft(recordId);
    const draftCopy = structuredClone(draft);
    deepFreeze(draft); // any write to the draft, or to a stored row it shares, now throws

    const before = storeContents();
    const preview = await calibrationRecordService.buildDraftPreview(draft);
    const after = storeContents();

    expect(preview.issues).toEqual([]);
    expect([...after.keys()]).toEqual([...before.keys()]);
    for (const [path, read] of before) {
      // Every write in the fake replaces the entry, so the same entry means no write.
      expect(after.get(path)!.entry, path).toBe(read.entry);
      expect(after.get(path)!.version, path).toBe(read.version);
      // And nothing that was read was changed in place.
      expect(after.get(path)!.data, path).toEqual(read.data);
    }
    expect(store().get(`recordNumberCounters/${templateId}`)).toEqual({
      data: { currentNumber: 7, currentYear: 2026 },
      version: 3,
    });
    expect(draft).toEqual(draftCopy);
    expect(preview.record).not.toBe(draft);
  });
});

describe('buildDraftPreview — an incomplete draft (P3)', () => {
  it('5. still previews; its issues are the ones commit refuses with, in order; only cells with an error are left out', async () => {
    const { recordId } = await setupPlainDraft([
      { M_STDSEL: STD_A, M_NOM: 25, M_R: 2.5 },
      { M_STDSEL: STD_A, M_NOM: 50, M_R: null }, // no reading, so M_F and M_ERR cannot be calculated
    ]);
    await calibrationRecordService.updateDraftRecord(recordId, { environment: [] }); // the required temperature is missing
    editJobItem({ certificateNumber: '' });

    const preview = await calibrationRecordService.buildDraftPreview(await readDraft(recordId));

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect(preview.issues).toEqual((error as RecordNotCommittableError).issues);
    expect(preview.issues).toEqual([
      "Environment: 'Round 1' has no temperature.",
      'Certificate number is blank on the Job item. Fill it in on the Job, then commit again.',
      'Row 2, M_F: M_R has no value yet.',
      "Row 2, M_ERR: M_ERR has no value because its dependency 'M_F' does not have a value.",
      'Summary SUMMARY_FMAX: M_F is not filled in for every row yet.',
    ]);

    // Cells without an error are computed. Row 2's M_F and M_ERR have an error,
    // so they are absent from that row, exactly as commit leaves them out.
    expect(preview.record.rows).toEqual([
      { M_STDSEL: STD_A, M_NOM: 25, M_R: 2.5, M_F: 10 * 2.5 * 1, M_ERR: 10 * 2.5 * 1 - 25, M_RES: 0.01 * 1 },
      { M_STDSEL: STD_A, M_NOM: 50, M_R: null, M_RES: 0.01 * 1 },
    ]);
    // A summary field with an error is left out of the summary the same way.
    expect(preview.record.summary).toEqual({ NPTS: 2 });
    // Commit refused: still a draft, no number.
    expect((await readDraft(recordId)).recordNumber).toBeUndefined();
  });
});

describe('buildDraftPreview — the Job item as it is now (P6)', () => {
  it('6. a Job edited after the draft was created: the preview shows the edited values and evaluates with the edited resolution', async () => {
    const { recordId } = await setupPlainDraft();
    editJobItem({
      certificateNumber: '  CERT-EDITED-9 ',
      calibrationDate: '2026-10-11',
      calibrationMethods: 'Method edited',
      resolution: '0.5',
      unit: 'kN',
    });
    const draft = await readDraft(recordId);
    // The draft itself still holds what the Job said when it was created.
    expect(draft.contextSnapshot.item).toMatchObject({ certificateNumber: 'CERT-TEST-001', resolution: '0.01', unit: 'N' });

    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expect(preview.issues).toEqual([]);
    expect(preview.record.contextSnapshot.item).toMatchObject({
      certificateNumber: 'CERT-EDITED-9', // trimmed, as commit freezes it
      calibrationDate: '2026-10-11',
      calibrationMethods: 'Method edited',
      resolution: '0.5',
      unit: 'kN',
    });
    // UUC_RES * UUC_TO_N with the edited resolution and unit: 0.5 kN in N.
    expect(preview.record.rows.map((row) => row.M_RES)).toEqual([0.5 * 1000, 0.5 * 1000]);

    const committed = await commitAndRead(recordId);
    expect(frozenValues(preview.record)).toEqual(frozenValues(committed));
  });
});

describe('buildDraftPreview — the result is still a draft', () => {
  it('7. status draft, no record number, no committedAt', async () => {
    const { recordId } = await setupPlainDraft();
    const preview = await calibrationRecordService.buildDraftPreview(await readDraft(recordId));
    expect(preview.record.status).toBe('draft');
    expect(preview.record.recordNumber).toBeUndefined();
    expect(preview.record.committedAt).toBeUndefined();
    expect(preview.record.committedBy).toBeUndefined();
  });
});

describe('buildDraftPreview — what commit refuses or throws on', () => {
  it('a standard that cannot be loaded is listed exactly as commit lists it (owner ruling 2026-10-12)', async () => {
    const { recordId } = await setupPlainDraft([
      { M_STDSEL: STD_A, M_NOM: 25, M_R: 2.5 },
      { M_STDSEL: STD_MISSING, M_NOM: 50, M_R: 5 },
    ]);
    const preview = await calibrationRecordService.buildDraftPreview(await readDraft(recordId));

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect(preview.issues).toEqual((error as RecordNotCommittableError).issues);
    expect(preview.issues[0]).toBe(
      `A row references reference standard '${STD_MISSING}', which could not be loaded. Reopen the record and re-select it.`,
    );
  });

  it('a Job item that cannot be read throws, with the message commit gives', async () => {
    const { recordId } = await setupPlainDraft();
    const entry = store().get(`jobs/${JOB_ID}`)!;
    store().set(`jobs/${JOB_ID}`, { data: { ...entry.data, equipment: [] }, version: entry.version + 1 });
    const draft = await readDraft(recordId);

    const commitError = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(commitError.message).toMatch(/is no longer on job/);
    await expect(calibrationRecordService.buildDraftPreview(draft)).rejects.toThrow(commitError.message);
  });

  it('a Job that cannot be read throws, with the message commit gives', async () => {
    const { recordId } = await setupPlainDraft();
    store().delete(`jobs/${JOB_ID}`);
    const draft = await readDraft(recordId);

    const commitError = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(commitError.message).toBe(`Job ${JOB_ID} not found`);
    await expect(calibrationRecordService.buildDraftPreview(draft)).rejects.toThrow(commitError.message);
  });

  it('only a draft is previewed this way', async () => {
    const { recordId } = await setupPlainDraft();
    const committed = await commitAndRead(recordId);
    await expect(calibrationRecordService.buildDraftPreview(committed)).rejects.toThrow(/Only a draft/);
  });
});
```

## 6. Totals after

`npm test`:

```
 Test Files  173 passed (173)
      Tests  3143 passed (3143)
   Duration  112.79s
```

3143 = 3131 + 1 (draft row in the watermark table) + 11 (new file). `npx tsc --noEmit` → exit 0.

Extra check, not kept: two **temporary** UI tests were run from the git-ignored folder `test-results/tmp50c2/`
and then deleted (copies and output are in the session temp folder, `tmp-ui-checks/`). They are outside
the suite above. 6/6 passed:
- **Generator:**
  - a draft builds its preview from `getDraft()` and the evaluated record is the one validated and printed;
  - the amber box sits above the PDF with each issue as a bullet;
  - a complete draft shows the heading only;
  - a build failure shows as an alert and opens nothing;
  - a committed record goes through unchanged;
  - a draft preview held from earlier is never printed once the record is committed.
- **Real `RecordEntryPage` over the fake Firestore:**
  - the draft button reads "Preview Certificate (Draft)";
  - `getDraft()` calls no `updateDraftRecord`;
  - Commit saves exactly the fields `getDraft()` returned;
  - after commit the button reads "Print Certificate" and `getDraft` is gone.

## 7. What the owner sees

1. Open a draft record. Where committed records show "Print Certificate", the draft shows **Preview
   Certificate (Draft)**.
2. Click it. "Preparing draft preview…" may show for a moment while the draft is evaluated. Then the usual
   **template picker** opens: calibration-record templates, plus Create New Template.
3. Pick a PDF template. If it prints a value the draft doesn't have yet (for example the record number, or a
   summary that can't be calculated), the existing **missing-data window** lists those first. Continue
   prints them as "-" (§8); Cancel stops.
4. The **Certificate Preview** window opens. Above the PDF is an **amber box**: "Draft preview — not a
   certificate." When Commit would still refuse, a second line "Not yet complete:" follows, with one bullet
   per issue, in the same words Commit shows when it refuses.
5. The PDF has **DRAFT** in red, at 45°, on every page. Values come from the screen (rows, temperatures,
   ticks, directions) and the Job item as it is now (certificate number, calibration date, method,
   resolution, unit). A cell that can't be calculated yet is blank.
6. **Change Template**, **Print** (the browser's print window) and **Download** work as before. A draft
   downloads as `<record id>-draft-preview.pdf`.
7. Close it. The record is **still a Draft with no number**. Previewing saves nothing and takes no number.
   This is proven by the tests, not in a browser:
   - Test 4: every stored document, its version and the counter are unchanged;
   - Test 7: the preview has no number and no `committedAt`;
   - the temporary page check: `getDraft` does not save.

   Normal autosave still saves typing on its own, as before.

## 8. How a missing value prints

- **A record-table cell left out** (a cell with an error, or one not filled in): **blank**.
  `formatRecordValueForPdf` returns `''` for `null`/`undefined`
  (`src/services/pdf-renderers/renderRecordTable.ts:190`).
- **A bound field** (a text element with a data source, e.g. a summary value or the record number):
  `pdfDataResolver.validateTemplate` lists it in the missing-data window first
  (`src/services/pdfDataResolver.ts:532-550`). With Continue it prints **"-"**
  (`src/services/pdfTemplateRenderer.ts:939`, `MISSING_DATA_LABEL = '-'` at `:90`).
- Existing quirk, not changed: `recordTemplatePrintService` passes `missingDataLabel: 'N/A'`
  (`recordTemplatePrintService.ts:127`). The renderer declares that option (`pdfTemplateRenderer.ts:50`) but
  never reads it, so "-" prints, not "N/A".

## 9. What in the prompt proved wrong

1. **Three old test spots encode the reversed rules, not two.** `recordTemplatePrintService.test.ts:165-169`
   ("rejects a draft record before ever resolving a template version") also expects a draft to be refused.
   It fails as soon as `assertPrintable` lets a draft through. → Stopped and asked; ruling R1.
2. **"Standards not pre-read" is not only a "changed while committing" check.**
   - `resolveStandardsByKeys` silently skips a key it can't load (`standardResolutionService.ts:103, 110, 116`).
     So the check at old `:1204-1211` is also what reports a deleted standard on a template without
     directions. The directions path already has the same check inside `evaluateDirectionsForCommit`.
   - Kept in the transaction only, the preview would have listed "No reference standard has been selected
     for this row yet…" instead of commit's "…could not be loaded" (see the new test's output).
   - Separately, "one evaluation function" + "those checks in the transaction" + "same issue order" can't
     all hold: the checks sit in the middle of the order.
   - → Stopped and asked; ruling R2.
3. **The conversion-rule pre-read runs on every commit call, not "for a draft only"** (old `:1093`). Kept so.
4. **Two snapshots of the pinned version.** The pre-read's `recorderTemplateService.getVersion` runs the
   snapshot through `documentToTemplate`. That converter sets `environmentRounds`, `recordInputs`,
   `directions` and `directionInputs` to `[]` when missing, and `roundCount` to 1. Commit evaluates the
   **raw** document. The preview therefore reads the raw document the same way.
5. **Task 1.1: standard and instrument snapshots carry `capturedAt` too**
   (`referenceStandardVariables.ts:392`, `certificateStandards.ts:63`). Like the conversion snapshots, they
   equal commit's apart from that one field. The test compares them without `capturedAt`, after checking it
   is a Date.
6. **Task 2's "172 / 3131" needs the Task 1 file excluded.** That file exists by then and must fail until
   Task 3. Run with `--exclude` (§2).
7. **"phase49fDirections.test.ts (its seed of a two-direction template)"** — that seed has three directions
   (Tension, Compression, Extra). The new test uses two (Tension, Compression) and adds one direction input
   box so `inputs` is covered.
8. **Line offsets:**
   - `commitRecord` starts at 1038 (said 1039);
   - the standards pre-read is 1052-1074 (said 1052-1076);
   - the conversion rules are at 1093 (said 1094);
   - the write is 1334-1380 (said 1349-1380): counter set at 1334, record update at 1340.

## 10. `git status` compared with the start

Everything listed at the start is still listed. Added:

```
 M src/components/TemplateBasedRecordPdfGenerator.tsx
 M src/services/__tests__/recordTemplatePrintService.test.ts
 M src/services/recordTemplatePrintService.ts
?? src/services/__tests__/phase50c2DraftPreview.test.ts
```

`src/services/calibrationRecordService.ts` and `src/pages/RecordEntryPage.tsx` were already ` M` at the
start and are still ` M`. Plus this report, `docs/PHASE_50C2_RESULT.md` (untracked).

## Owner checks still open

Admin, a test Job — **do not commit a complete record**:

1. Open a draft record. The button reads **Preview Certificate (Draft)**.
2. Pick a PDF template. **DRAFT** is on every page, the amber box lists what is still missing, and
   **Download** and **Print** work.
3. Close it. The record is still a Draft with no number.
4. A committed test record prints with **DRAFT** too. If a record table is set to one direction, check that
   it shows that direction's points (also the open 50B check).
