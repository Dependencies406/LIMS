# Phase 80I3B — RESULT: review of a prepared record, Approve with signature, the approved view

Date: 2026-11-23. Model: Claude Opus 5.5. Worked only in `C:\Users\seela\Desktop\LIMS-New`. Nothing signed, approved,
deployed, committed or pushed; nothing written to Firebase.

## 1. Pre-work

| Check | Result |
|---|---|
| Folder | `C:\Users\seela\Desktop\LIMS-New` |
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `4cf4cb4` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New 4cf4cb4 [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 [claude/phase-75-email-code-login-5aad3b]` (not touched) |
| `git status --short` lines | **211** before any work (the prompt's 211, which it marked UNVERIFIED, confirmed). **214** after the work (+ `src/pages/TemplateVerificationReview.tsx`, `src/pages/__tests__/phase80i3bReviewApprove.test.tsx`, `src/services/__tests__/phase80i3bReviewModel.test.ts`; `reviewModel.ts` is inside the already untracked `src/services/templateVerification/`). This RESULT file adds one more (215). |
| Dev server | PID 11000 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (parent npm `run dev` PID 34464), listening on `[::1]:5174`. Nothing runs from LIMS-New-Backup. The other node processes were two PDF MCP servers (npm-cache `_npx`). |

## 2. Baseline

HEAD is 4cf4cb4 and the list of non-docs files changed after `docs/completed/PHASE_80I3_RESULT.md` (LastWriteTime
2026-11-22 12:02:04) was **empty** (`count: 0`). Per the prompt the suite was not run. The baseline is carried from
80I3: **316 files / 5767 tests, 0 failed; tsc exit 0.**

## 3. The gate (Task 1)

`npx vitest run src/services/__tests__/phase80i3bReviewModel.test.ts`: **1 file / 25 tests passed** (0.8 s of tests).
Nothing else was started until it passed.

## 4. Files touched

| File | Lines before → after | Line endings |
|---|---|---|
| `src/services/templateVerification/reviewModel.ts` (new) | — → 328 | LF (0 CR) |
| `src/pages/TemplateVerificationReview.tsx` (new) | — → 542 | LF |
| `src/pages/TemplateVerificationPage.tsx` | 942 → 981 | LF |
| `src/pages/TemplateVerificationCpConfirmation.tsx` | 365 → 372 | LF |
| `src/services/__tests__/phase80i3bReviewModel.test.ts` (new) | — → 370 | LF |
| `src/pages/__tests__/phase80i3bReviewApprove.test.tsx` (new) | — → 655 | LF |
| `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx` (Task 4a) | 650 → 653 | LF |
| `src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx` (Task 4b) | 661 → 667 | LF |
| `docs/PHASE_80I3B_RESULT.md` (new) | this file | LF |

No other file was changed. The service, types, verificationRecord.ts, handEntryModel.ts, preparerModel.ts,
cpConfirmationModel.ts, rules, the hand-entry and preparer sections, RecordSignOffModal, Layout.tsx, App.tsx and the
list page are untouched.

### 4.1 Page diff (the file is untracked: written from the edits)

```diff
@@ header comment (BLIND paragraph)
  * The preparer section reads it only through signBlockers (step numbers and
- * which steps are numbers).
+ * which steps are numbers). The review section and the approval
+ * (TemplateVerificationReview.tsx, 80I3B) are rendered only for a prepared or approved record.
@@ imports
 import { CpConfirmationSection } from './TemplateVerificationCpConfirmation';
+import { ApproveSection, ReviewSection } from './TemplateVerificationReview';
 import type { RecorderTemplate, RecorderTemplateVersion } from '../types';
-import type { HandEntry, SetEdit, TemplateVerification, VerificationSignature } from '../types/templateVerification';
+import type { CpConfirmation, HandEntry, SetEdit, TemplateVerification, VerificationSignature } from '../types/templateVerification';
@@ state
   const [leftover, setLeftover] = useState<{ id: string; message: string } | null>(null);
+  // 80I3B 2c: the confirmations the CP section loaded and the hand values the review section loaded (for the approval).
+  const [cpConfirmations, setCpConfirmations] = useState<CpConfirmation[] | null>(null);
+  const [reviewEntries, setReviewEntries] = useState<HandEntry[] | null>(null);
@@ after `others`
+  const recordId = record?.id ?? null;
+  useEffect(() => {
+    setCpConfirmations(null);
+    setReviewEntries(null);
+  }, [recordId]);
@@ after SignedRecord
                 {record.status !== 'draft' && <SignedRecord record={record} />}
+
+                {record.status !== 'draft' && snapshot && (
+                  <ReviewSection
+                    key={`review-${record.id}`}
+                    record={record}
+                    template={snapshot}
+                    userName={userName}
+                    confirmations={cpConfirmations}
+                    onEntriesLoaded={setReviewEntries}
+                  />
+                )}
@@ the CP section, then the approval
-                {(record.status === 'draft' || record.status === 'prepared') && snapshot && (
+                {(record.status === 'draft' || record.status === 'prepared' || record.status === 'approved') && snapshot && (
                   <CpConfirmationSection
                     key={record.id}
                     ...
                     userName={userName}
+                    onConfirmationsChange={setCpConfirmations}
                   />
                 )}
+
+                {record.status === 'prepared' && snapshot && (
+                  <ApproveSection
+                    key={`approval-${record.id}`}
+                    record={record}
+                    template={snapshot}
+                    entries={reviewEntries}
+                    confirmations={cpConfirmations}
+                    canApprove={canApprove}
+                    uid={uid}
+                    signerName={uid ? userName(uid).trim() : ''}
+                    signerPosition={currentUser?.position?.trim() ?? ''}
+                    onChanged={async () => {
+                      await load();
+                    }}
+                  />
+                )}
```

The draft block (old :517-622) is untouched. The keys differ from the prompt's `key={record.id}`; see §8.1.

### 4.2 CP section diff (untracked: written from the edits)

```diff
-import React, { useCallback, useEffect, useMemo, useState } from 'react';
+import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
@@ props
   userName: (uid: string | null) => string;
-}> = ({ record, template, canApprove, uid, userName }) => {
+  /** 80I3B 2b: called with what each load sets (the list, or null on failure). */
+  onConfirmationsChange?: (confirmations: CpConfirmation[] | null) => void;
+}> = ({ record, template, canApprove, uid, userName, onConfirmationsChange }) => {
   const { success, error: showError } = useToast();
+  const notifyConfirmations = useRef(onConfirmationsChange);
+  notifyConfirmations.current = onConfirmationsChange;
@@ load
-      setConfirmations(await templateVerificationService.getConfirmations(recordId));
+      const list = await templateVerificationService.getConfirmations(recordId);
+      setConfirmations(list);
+      notifyConfirmations.current?.(list);
     } catch (e: any) {
       setConfirmations(null);
+      notifyConfirmations.current?.(null);
       setLoadError(messageOf(e));
@@ the permission sentence
-      {!canApprove && <p className="text-sm text-gray-600">{CP_CONFIRMATION_TEXT.noPermission}</p>}
+      {!canApprove && open && <p className="text-sm text-gray-600">{CP_CONFIRMATION_TEXT.noPermission}</p>}
```

The callback is held in a ref so that `load` keeps its `[recordId]` dependency (a new callback never reloads). The
BLIND rule stands: the section still reads only record.id, record.status, the snapshot and getConfirmations.

### 4.3 Task 4 diffs, exactly (`diff -u` against copies taken before the edit)

```diff
--- phase80i1TemplateVerificationPage.test.tsx (before)
+++ src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
@@ -74,6 +74,8 @@
   get: vi.fn(),
   getConfirmations: vi.fn(),
   confirmFormula: vi.fn(),
+  getEntries: vi.fn(),
+  approve: vi.fn(),
 }));
 vi.mock('../../services/templateVerificationService', () => ({ templateVerificationService: SVC }));
 
@@ -269,6 +271,7 @@
   SVC.listForTemplate.mockImplementation(async () => store.records.map((r) => ({ ...r })));
   SVC.getRanges.mockImplementation(async () => store.ranges);
   SVC.getConfirmations.mockImplementation(async () => []);
+  SVC.getEntries.mockImplementation(async () => []);
 });
 
 afterEach(async () => {
@@ -592,12 +595,12 @@
         approvedSignature: signature('appr1', 'Alex Approver', '2026-11-19T07:00:00.000Z'),
       },
     ],
-  ])('a %s record: status, names and dates only; no action buttons', async (status, over) => {
+  ])('a %s record: names and dates; no button that changes the record without the approve permission', async (status, over) => {
     store.ranges = storedRanges();
     store.records = [lockedRecord({ sampleConfirmedAt: new Date('2026-11-19T05:00:00.000Z'), sampleConfirmedBy: 'prep1', ...over })];
     await renderPage();
     const section = screen.getByRole('region', { name: 'Verification record' });
-    expect(within(section).queryAllByRole('button')).toHaveLength(0);
+    for (const b of within(section).queryAllByRole('button')) expect(['View photo', 'Reload hand values']).toContain(b.textContent);
     expect(within(section).getByText(status)).toBeTruthy();
     expect(within(section).getByText(/^Prepared by: Pat Preparer, /)).toBeTruthy();
     if (status === 'approved') expect(within(section).getByText(/^Approved by: Alex Approver, /)).toBeTruthy();
```

```diff
--- phase80i3CpConfirmationSection.test.tsx (before)
+++ src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx
@@ -623,7 +623,7 @@
     expectNoSignatureText();
   });
 
-  it('k: an approved record: no section, and no confirmations read', async () => {
+  it('k: an approved record: the section read only', async () => {
     store.records = [
       confirmedRecord({
         status: 'approved',
@@ -633,8 +633,14 @@
     ];
     await renderPage();
     expect(screen.getByText(/^Approved by: Alex Approver, /)).toBeTruthy();
-    expect(screen.queryByRole('region', { name: HEADING })).toBeNull();
-    expect(SVC.getConfirmations).not.toHaveBeenCalled();
+    await loaded();
+    expect(rows()).toHaveLength(57);
+    expect(SVC.getConfirmations).toHaveBeenCalled();
+    expect(within(section()).queryAllByRole('radio')).toHaveLength(0);
+    expect(within(section()).queryAllByRole('textbox')).toHaveLength(0);
+    expect(within(section()).queryByRole('button', { name: 'Confirm formula' })).toBeNull();
+    expect(within(section()).queryByRole('button', { name: 'Change confirmation' })).toBeNull();
+    expect(within(section()).queryByText(CP_CONFIRMATION_TEXT.noPermission)).toBeNull();
   });
```

`getEntries` and `approve` were added at the end of SVC (still inside :65-77's object); no other line of either
file changed.

## 5. Sentences and button labels the new files write

`REVIEW_TEXT` (reviewModel.ts), in approveBlockers' order:

| Key | Sentence |
|---|---|
| notSignedIn | You are not signed in. |
| noPermission | You do not hold the permission 'templateVerification.approve'. |
| notPrepared | Only a record the preparer has signed can be approved. |
| noPlan (added, §8.3) | This record has no confirmed hand-calculation sample. |
| positionBlank | Your Position is blank in User Management. Ask an admin to fill it in, then approve. |
| notLoaded | The hand values or the formula confirmations are not loaded yet. |
| noPreparer (added, §8.3) | This record has no signature of its preparer. |
| isPreparer | You signed this record as its preparer; the approver is someone else. |
| enteredByApprover(steps) | You entered hand values in this record (steps 1, 2); the approver enters none. |
| unconfirmed(n) | `<n>` formula(s) not confirmed against the CP yet. |
| notYours(n) | The latest confirmation of `<n>` formula(s) is not yours; the approver confirms every formula. |
| (conclusionOf's sentence) | e.g. These steps have no hand value: 103. |
| tooLarge | This verification record is too large to hold the approval. |
| busy | Wait for the current work to finish. |
| noStoredConclusion | This record holds no stored conclusion. |
| storedConclusionUnreadable(m) | The stored conclusion cannot be read: `<m>` |
| storedConclusionInvalid | The stored conclusion is not a verification conclusion. |

`REVIEW_SECTION_TEXT` (TemplateVerificationReview.tsx):

- Headings: "Review of the verification", "Approval".
- "Loading hand values..." (no role="status"); "The hand values could not be loaded: `<message>`";
  "This record has no hand-calculation plan."
- Summary, prepared: "`<total>` steps, `<n>` do not agree[: steps a, b]";
  "`<confirmed>` / `<total>` formulas confirmed against the CP, `<n>` not per CP[: label, ...]";
  "Conclusion that will be stored: all steps agree and every formula conforms to the CP" (green) or
  "Conclusion that will be stored: NOT all agree" (red); otherwise the problem sentence in red.
- Summary, approved (storedConclusion only): "Stored conclusion: all steps agree and every formula conforms to the CP"
  / "Stored conclusion: NOT all agree" (red); "`<total>` steps, `<n>` do not agree[: steps ...]";
  "`<itemsTotal>` formulas confirmed against the CP, `<n>` not per CP[: labels]"; or the problem in red.
- "Calculator used: `<text or —>`", "Platform Validation Report: `<text or —>`".
- Per step: "Step `<k>` of `<total>`"; Set / Direction / Row / Formula name; the formula (`review-formula`);
  "Functions called" with `name(params)` and body; the inputs table (Value / Name / From / Shown value, "app value"
  or "test data"); "`<fn>` of `<label>` (`<column>`)" and "Values: ..."; Hand value / App value / Result ("Agrees"
  or "Does not agree (`<reason>`[; relative difference x.xxe-y])", copied from resultText) / Photo ("View photo"
  button or "No photo") / Entered by "`<name>`, `<date>`"; each earlier value:
  "Earlier value `<v>` (`<id>`), replaced by `<id>` on `<date>` by `<name>`: `<reason>`" with its photo cell;
  "Step `<k>` has no hand value." in red when a step has none.
- Approval: "Approving..." (no role), the refusal in red (`approve-refusal`), the blockers list (`approve-blockers`);
  modal title "Approve verification `<id>`"; toast "Verification `<id>` approved."; a drawing over the room:
  "The signature is `<n>` characters, but this verification record can hold at most `<m>`. Draw it again, or upload
  a smaller image." (the preparer's wording).
- Buttons: "View photo", "Reload hand values" (review); "Approve" (approval). No text in either file starts with
  "Prepared by:" or "Approved by:".

## 6. New tests

- `src/services/__tests__/phase80i3bReviewModel.test.ts`: **25 tests**. 1f all agree = conclusionOf, allAgree,
  totals (steps, 57); 1g a corrected-wrong step and a re-confirmed non-conforming item, still = conclusionOf;
  1h missing step → conclusionOf's sentence, confirmations null → notLoaded; a stray entry `s{k}_3` without `s{k}_2`
  is not counted (approve's chain, §8.2); 1i the valid case with a disagreeing step and a non-conforming formula → [],
  the base case → [], each reason alone (13 cases: notSignedIn, noPermission, notPrepared, positionBlank,
  notLoaded ×2, isPreparer, enteredByApprover, unconfirmed, notYours, conclusionOf's problem, tooLarge, busy), the
  order of several reasons together, and noPlan / noPreparer; 1j room = limit − documentBytes(record as approve
  stores it, drawing ''), and 0 for a padded record; 1k valid / null / '{"a":1}' / not JSON.
- `src/pages/__tests__/phase80i3bReviewApprove.test.tsx`: **17 tests**, a-i as the prompt lists them (d: six
  single-reason cases + without APPROVE; g: with and without APPROVE, plus an unreadable stored conclusion).
  In d "uid = 'prep1'" the entries are by 'tech1' and the confirmations by 'prep1' so that isPreparer is the only
  reason (otherwise enteredByApprover and notYours would also be true).
- Run alone: 1 file / 17 passed (35.5 s). The six existing page-test files together (80I1, 80I2, 80I2B ×2, 80I2C,
  80I3): **6 files / 78 tests passed**, 60 s, no "same key" or "Maximum update depth" warning in the output.

## 7. Final checks

| Command | Result |
|---|---|
| `npx vitest run --reporter=dot` (10:53:50-11:01:52, 475.6 s) | **318 files / 5809 tests: 1 failed, 5808 passed**, exit 1. = baseline 316 / 5767 + 2 files / 42 tests (25 + 17). The failure: `phase80dPlatformValidationField.test.tsx` "signDossier refuses while the field is null and while it is blank, writing nothing; it signs once the field is saved", a known flaky test ("changed since you opened it": opened at .359, updated at .360, one millisecond). **Run alone: 1 file / 19 tests passed, exit 0.** |
| `npx tsc --noEmit` | exit 0, no output |
| `npm run build` | exit 0, 1095 modules, built in 49.0 s |

## 8. Deviations and prompt errors

1. **Prompt error (it hung the tests): duplicate React keys.** Task 2c said `<ReviewSection key={record.id} …>` and
   `<ApproveSection key={record.id} …>`. Both are children of the same record `<section>` as `CpConfirmationSection`,
   which already has `key={record.id}`. Three siblings with one key: React keeps one fiber per key and mounts the
   others again on every update; each new ReviewSection calls getEntries and onEntriesLoaded, the page re-renders,
   and it mounts again, without end. The first run of the six existing page files did not finish in over an hour,
   with two test workers at ~3.5 GB each; the owner allowed me to stop the processes (`taskkill /PID 28340 /T /F`;
   the dev server was not touched). Fix: `key={`review-${record.id}`}` and `key={`approval-${record.id}`}`: still
   new on a record change, unique among siblings. The CP section's key is unchanged.
2. **Gap: what approve reads.** approve does not use getEntries / getConfirmations: inside the transaction it reads,
   for each PLAN step, `s{step}_1`, `s{step}_2`, … and for each INVENTORY item `{key}_1`, `{key}_2`, …, each chain
   stopping at the first missing n (`stepEntries` :590, `itemConfirmations` :601). getEntries / getConfirmations
   return every document. So reviewSummary and approveBlockers first narrow the lists to those chains; only then is
   "conclusion = exactly what approve would store from the same data" true (a stray step, an unknown item or a gap in
   n would otherwise give a different result or a throw). Tested ("only the chains approve reads count").
3. **Two blockers added** to mirror refusals the prompt's list left out: `noPlan` (approve :1323 confirmedPlanOf:
   sets not locked, no plan, or sample not confirmed) after notPrepared, and `noPreparer` (:1324-1325, no
   preparedSignature) in the isPreparer slot. Neither can happen for a record the service prepared, but without them
   the button could invite a refusal. So approveBlockers has 14 sentences plus conclusionOf's.
4. **The problem slot** is pushed only when no reason from entries / confirmations already applies (enteredBy,
   unconfirmed, notYours) and both lists are loaded, so a missing confirmation is not said twice (once as the count,
   once as conclusionOf's "These formulas have no confirmation…").
5. **Room without a conclusion.** When reviewSummary's conclusion is null, another reason always blocks (notLoaded,
   noPlan or the problem); the room is then measured with `'null'` as conclusionJson so that tooLarge is not shown
   spuriously.
6. **The approved summary** cannot show "`<confirmed>` / `<total>`": the stored conclusion has no confirmed count.
   It shows "`<itemsTotal>` formulas confirmed against the CP, `<n>` not per CP" (approve refuses unless every
   formula is confirmed, so all were).
7. **No role="status" anywhere in the new file**, also not for "Approving..." (the prompt asked it only of
   ReviewSection; kept for the 80I3 §8.3 reason).
8. **Stale comment left as instructed**: the CP section's header still says it is shown "never on an approved one".
   Task 2b said nothing else changes, so it was not edited; the planner may want it corrected.
9. ReviewSection takes an extra prop `confirmations` (as 2c asked); it reads them only for the prepared summary.
10. The 80I3 test fixture's Position is "Laboratory Manager"; the new test uses "Laboratory manager" as this prompt
    says. Every other stated fact (line numbers, function locations, test lines) matched what I read.

## 9. What 80I3C (correction of an approved record) needs from this phase

- `storedConclusion(record)` reads an approved record's conclusion for the superseded record's view; a correction
  record (`_c{n}`, `supersedes`) goes through the same draft → prepared → approved path, so ReviewSection,
  ApproveSection and approveBlockers apply to it unchanged.
- The approved view now always renders the CP section (read only) and the review; 80I3C's "start a correction"
  button will be the first button in an approved record's section other than "View photo" / "Reload hand values",
  so the Task 4a assertion and test g's `expectOnlyReadButtons` must be revisited then.
- If a correction copies hand values or confirmations, approve's chain-by-id reads (§8.2) decide what counts;
  reviewSummary already mirrors them.
- The Firestore rule `isApproval` is still never exercised live; the first live Approve (with the rules deployed)
  is its first real test.

## 10. Files read beyond the list, and why

- `templateVerificationService.ts` :585-610 (`stepEntries`, `itemConfirmations`): to see what approve reads (§8.2).
- `TemplateVerificationHandEntry.tsx` :1-130 (wider than :108-118): its header and imports, to copy resultText and the
  photo pattern.
- `RecordSignOffModal.tsx` :1-60 (props, as the listed :25-40).
- `phase80i2bPreparerSection.test.tsx` :88-121 and :390-424: its RecordSignOffModal stub and the signing test, copied
  into the new page test.
- `phase80i2HandEntrySection.test.tsx` :30-48 (named by Task 3).
- `calculationInventory.ts` InventoryItem (:52-77, the label field); `useToast.ts` (success / error signatures);
  `validationDossierBuild.ts` imports and the two exports (that reviewModel stays free of Firebase, as preparerModel).
- `vite.config.ts` and a grep of `docs/completed/PHASE_80I3_RESULT.md` for durations: while diagnosing the hang
  (§8.1), to tell a slow run from a stuck one.

Nothing was moved; the planner moves closed phases' files.
