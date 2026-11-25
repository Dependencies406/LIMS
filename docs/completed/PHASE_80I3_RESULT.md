# Phase 80I3 — RESULT: formula confirmation against the CP (the approver's section)

Date: 2026-11-22. Model: Claude Opus 5.5. Nothing committed, pushed, deployed or written to Firebase.

## 1. Pre-work

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `4cf4cb4` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New 4cf4cb4 [feature/trace-ui]` and `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 [claude/phase-75-email-code-login-5aad3b]` (not touched) |
| `git status --short \| Measure-Object -Line` | **206**, as the prompt expected (marked UNVERIFIED there; now verified) |
| node processes | PID 3968 `npm-cli.js run dev`; PID 13384 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (the dev server, from the main folder); PIDs 4952 / 16284 / 16944 / 30360 are the PDF MCP server (npm cache). Nothing runs from LIMS-New-Backup. |
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |

## 2. Baseline (run, because the list was not empty)

`$since` = LastWriteTime of `docs\completed\PHASE_80I2C_RESULT.md` = 2026-11-22 11:25:33. The changed-since list was
**not empty**:

    src/pages/TemplateVerificationListPage.tsx      (LastWriteTime 11:26:30, untracked)

(That file is the one 80I2C changed, `PHASE_80I2C_RESULT.md` row 25, written 57 s after the RESULT.) So the baseline
was run before any edit of this phase:

- `npx tsc --noEmit`: exit 0.
- `npx vitest run --reporter=dot` (11:46:00, 388.5 s): **314 files / 5738 tests, 1 failed** (exit 1). The failure:
  `phase79dCorrections.test.tsx:649` (`expect(buttonNamed(CORRECT)).toBeNull()`, 3c), a known flaky test. Run alone:
  25 / 25 passed, exit 0.
- Timing note: the run ended 11:52:28. The new model file was written at about 11:49 (after collection, so not
  in the 314). The page and test edits of Tasks 2b / 3 came after the run had ended.

## 3. The gate (Task 1)

`npx vitest run src/services/__tests__/phase80i3CpConfirmationModel.test.ts`: **1 file, 17 tests, 17 passed**, exit 0.

Row counts from the inventory (1g): **Force Rev.3 57, Crosshead E2309 Rev.2 46, Crosshead Speed E2658 45**, matching the
prompt. Keys and order equal the inventory's (`items[i].order === i` on all three); confirmed 0; unknownKeys [].

## 4. Files touched

| File | Lines before -> after | LF (CR bytes) | Git |
|---|---|---|---|
| `src/services/templateVerification/cpConfirmationModel.ts` | new -> 187 | 0 | untracked |
| `src/pages/TemplateVerificationCpConfirmation.tsx` | new -> 365 | 0 | untracked |
| `src/pages/TemplateVerificationPage.tsx` | 927 -> 942 | 0 | untracked |
| `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx` | 647 -> 650 | 0 | untracked |
| `src/pages/__tests__/phase80i2bPreparerSection.test.tsx` | 592 -> 595 | 0 | untracked |
| `src/services/__tests__/phase80i3CpConfirmationModel.test.ts` | new -> 249 | 0 | untracked |
| `src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx` | new -> 661 | 0 | untracked |
| `docs/PHASE_80I3_RESULT.md` | new | — | untracked |

Nothing else was changed. `git status --short` afterwards (before this RESULT): 209 lines (206 + the section file,
the two new test files; the model sits in `src/services/templateVerification/`, which is already an untracked
directory and so adds no line).

### Page diff (`TemplateVerificationPage.tsx`, untracked: written from the edits)

```diff
@@ header comment (after the line ending "Formula confirmation and approval are 80I3.") @@
+ * Phase 80I3 (V88-V90): the approver's formula confirmation against the CP is in TemplateVerificationCpConfirmation.tsx.
@@ imports @@
 import { PreparerSection } from './TemplateVerificationPreparer';
+import { CpConfirmationSection } from './TemplateVerificationCpConfirmation';
@@ constants @@
 const PREPARE = 'templateVerification.prepare';
+const APPROVE = 'templateVerification.approve';
@@ hooks @@
   const { hasPermission: canSaveRanges } = usePermission(RANGES);
+  const { hasPermission: canApprove } = usePermission(APPROVE);
@@ after the draft block, before the record section closes @@
                       </>
                     )}
                   </>
                 )}
+
+                {(record.status === 'draft' || record.status === 'prepared') && snapshot && (
+                  <CpConfirmationSection
+                    key={record.id}
+                    record={record}
+                    template={snapshot}
+                    canApprove={canApprove}
+                    uid={uid}
+                    userName={userName}
+                  />
+                )}
               </section>
             )}
```

New lines: 18 (comment), 57 (import), 67 (APPROVE), 202 (canApprove), 621-631 (render).

### Task 3 diffs (additions only; both files untracked, written from the edits)

`src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx`:

```diff
@@ SVC @@
   listForTemplate: vi.fn(),
   get: vi.fn(),
+  getConfirmations: vi.fn(),
+  confirmFormula: vi.fn(),
 }));
@@ beforeEach @@
   SVC.getRanges.mockImplementation(async () => store.ranges);
+  SVC.getConfirmations.mockImplementation(async () => []);
 });
```

`src/pages/__tests__/phase80i2bPreparerSection.test.tsx`:

```diff
@@ SVC @@
   signPrepared: vi.fn(),
+  getConfirmations: vi.fn(),
+  confirmFormula: vi.fn(),
 }));
@@ beforeEach @@
   SVC.setPlatformValidationReport.mockImplementation(setText('platformValidationReport'));
+  SVC.getConfirmations.mockImplementation(async () => []);
 });
```

No other line of either file changed. After the additions both pass in full: 20 / 20 and 15 / 15.

## 5. Sentences and button labels the section writes

Section `aria-label` and heading: **Formula confirmation against the CP**.

From `CP_SECTION_TEXT` (`TemplateVerificationCpConfirmation.tsx`):
- `Loading confirmations...` (only while nothing is loaded yet)
- `The confirmations could not be loaded: <reason>` (red) + button **Reload confirmations**
- totals (`data-testid="cp-totals"`): `<confirmed> / <items> formulas confirmed`, and in red ` · <n> do not conform to the CP`
- `Confirmations of formulas not in this template: <keys>.` (red, only if any)
- per row (`data-testid="cp-row"`): the label; `Column` / `Summary` / `Function`; the formula (monospace, line breaks
  kept, wraps): `name(param, ...)` on its own line, then the body, for a function, otherwise `readable`;
  `Template decimals: ` + `None set on the template` / `Fixed, d decimals` / `Fixed, 1 decimal` / `Scientific, d decimals`
- a confirmation: `Conforms to the CP` (green) or `Does not conform to the CP` (red; the row gets a red background);
  `CP clause: ...`; `Description: ...` (function); `Note: ...` (when not null);
  `Confirmed by <name> on <date and time>` (`toLocaleString()`, as the page's `when`); `Reason: ...` (n >= 2).
  An earlier one: the same, smaller, its first line prefixed `(replaced) `.
- success toast: `Formula '<label>' confirmed.`; refusal: the service's message in a 10 s error toast, and also in a
  red box in the section (`data-testid="cp-refusal"`), cleared by the next press.
- form: radios **Conforms to the CP** / **Does not conform** (neither chosen at first); boxes **CP clause**,
  **Description** (hint `What the function does`, function only), **Note (optional)**, **Reason** (only when changing);
  each with `<n> of 300 characters` (counted after trimming); buttons **Confirm formula**, **Cancel** (only when
  changing), **Change confirmation** (on a confirmed row).

From `CP_CONFIRMATION_TEXT` (`cpConfirmationModel.ts`, the blockers listed under the button, `data-testid="cp-blockers"`):
- `You do not hold the permission 'templateVerification.approve'.` (also the one sentence under the heading without
  the permission)
- `Formulas can be confirmed only while the record is a draft or prepared.`
- `Choose whether the formula conforms to the CP.`
- `Type the CP clause the formula was checked against.` / `The CP clause is <n> characters, over the 300 allowed.`
- `Type what the function does (its description).` / `The description is <n> characters, over the 300 allowed.`
- `The note is <n> characters, over the 300 allowed.`
- `Type why this confirmation replaces the earlier one.` / `The reason is <n> characters, over the 300 allowed.`

No "confirm all" of any kind. No text starting with "Prepared by:" or "Approved by:".

Behaviour details: one press at a time for the whole section (every control disabled while a press runs); after
every press the confirmations are reloaded; on success the row's form is cleared and closed; on a refusal every
typed text stays. V90: a CP clause box the user has not typed in shows `prefillClause` of the latest load; once typed
in, the program never changes it until a successful press clears that row. If a load fails the rows are hidden
(the confirmations are unknown, so the reason rule could be wrong) but the typed forms are kept in state and come
back after a successful Reload. `FormulaConfirmationInput` is imported with `import type` only.

## 6. New tests

- `src/services/__tests__/phase80i3CpConfirmationModel.test.ts`: 17 tests (1g ×3 templates; 1h ×3; 1i ×3; 1j ×3;
  1k ×4; 1l ×1). Uses `import type { FormulaConfirmationInput }` plus a typed constant, so no runtime import of the service.
- `src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx`: 12 tests, all passing:
  - the screen limit equals `MAX_VERIFICATION_TEXT_LENGTH`;
  - a: unlocked draft, 57 rows, `0 / 57 formulas confirmed`, the formula text of every row, 57 Confirm formula
    buttons and no other button in the section;
  - b: blind (see below);
  - c + d: one column confirmed (exact call, row, totals 1 / 57, toast); V90 on the 55 untouched rows, the typed row
    keeps `Own clause`;
  - e: function description blocker, then the trimmed description sent;
  - f: "Does not conform" on a summary, note trimmed, red row, totals with ` · 1 do not conform to the CP`;
  - g: Change confirmation (Cancel drops the text; reason blocker; the exact call; new latest + `(replaced)` history);
  - h: a refusal: toast + section box, one reload, clause / description / note / radio kept;
  - i: without APPROVE: one permission sentence on the whole page, no radio / input / button in the section, rows and
    a stored confirmation shown;
  - j: prepared record: the section inside the record section, after the `Prepared by:` line, 56 Confirm formula
    buttons + one Change confirmation, 112 radios;
  - k: approved record: no section, getConfirmations never called;
  - l: getConfirmations rejects: the red sentence, no rows, the record heading still there, no page error; Reload calls
    it again and the rows come back.
  - m: `expectNoSignatureText()` is called at the end of every test in which the section exists (all but k).
- **How 4b's getEntries check was done:** by spying on the section's own calls through call stacks. The mocked
  `getEntries` and `getConfirmations` record `new Error().stack` on each call. The test asserts that every
  getConfirmations stack names `TemplateVerificationCpConfirmation`, which shows the method can see the calling file.
  It then asserts that no getEntries stack names it, and that every getEntries stack names
  `TemplateVerificationHandEntry`. The "same count on the same page without the section's rows" option was not used:
  no record state shows the hand-entry section without this one (draft and prepared both render it), so there is
  nothing to compare with. The markers (`987654321.123`, `APPVALUE_MARKER`) were put in planJson (extra keys; the plan
  still parses), generatedReportJson, conclusionJson, and step 1's hand value. Neither marker is in the section's
  text or any of its input values. No plan app value of 8 or more characters is in the section's text.

## 7. Final checks

| Check | Result |
|---|---|
| `npx vitest run --reporter=dot` (11:55:38, 375.7 s) | **316 files / 5767 tests, 0 failed**, exit 0 (= baseline 314 / 5738 + 2 files / 29 tests: 17 model + 12 section). The known flaky 3c passed this run. The stderr lines in the output are the expected logs of `phase49f2EmptyDirection` refusals. |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | exit 0 (`✓ built in 1m 12s`; only the usual chunk-size warning) |

## 8. Deviations and prompt errors found

1. **Baseline expectation not met (not a code problem):** the prompt expected HEAD 4cf4cb4 and an empty
   changed-since list. HEAD was 4cf4cb4, but the list held `src/pages/TemplateVerificationListPage.tsx`, written 57 s
   after the 80I2C RESULT. Per the prompt, the baseline was run: 314 / 5738, the known 3c flake only.
2. **4b's first option cannot be done as written:** "the call count is the same as on the same page in a record
   without the section's rows". No such record exists, because the section shows on every draft and prepared record,
   which are exactly the states with the hand-entry section. The stack spy (the prompt's second option) was used.
3. **Facts the prompt left out, which the section had to respect (not errors in stated facts):**
   - `phase80i1TemplateVerificationPage.test.tsx:76` mocks the service module **without** `importOriginal`, so it
     exports only `templateVerificationService`. Any runtime import of a service constant (for example
     `MAX_VERIFICATION_TEXT_LENGTH`) by the page or the section would break that file. The model keeps its own
     `CP_TEXT_MAX_LENGTH`, and the section test asserts the two are equal.
   - That file also asserts **zero buttons** inside the record section of a prepared or approved record (:597, now
     :600). It asserts **zero `<input>`** on a locked draft (:527, now :530), and that the words `appValue`,
     `aggregates`, `conclusionJson` and `generatedReportJson` are absent from the page text (:535, now :538).
     `phase80i2bPreparerSection.test.tsx` waits for `queryByRole('status')` to be null (:460, :578, :589, now
     +3). The existing tests pass only because they never hold `templateVerification.approve`. The section therefore
     has no `role="status"` and none of those words, and shows no control without the permission.
     **For 80I3B:** a new test that holds APPROVE on a prepared record will meet the section's buttons inside the
     record section, which the 80I1 "no action buttons" test does not expect.
   - Rules: `cpConfirmations` can also be **deleted** (`firestore.rules:676-678`, prepare permission, draft only,
     together with the record), and `deleteDraft` lists them (`templateVerificationService.ts:1390`). So Done-when
     3g (Delete draft after confirmations) is allowed by the rules, but only for a user holding
     `templateVerification.prepare`.
4. **Placement in an unlocked draft:** the prompt says the section "follows the preparer's part". In an unlocked or
   unconfirmed draft there is no preparer part, so the section follows the test-data tables. It is still the last
   thing in the record section, as the prompt's code places it.
5. **Additions beyond the letter of the prompt (stated so the planner can object):** the refusal is also shown in the
   section (`cp-refusal`), not only in the toast, as the preparer section does. While a load has failed, the rows
   are hidden. Every control, not only Confirm formula, is disabled during a press.
6. Every other stated fact (line numbers in the service, types, inventory, page, rules and both tests; 206 status
   lines; 57 / 46 / 45) was checked and found correct.

## 9. What 80I3B (review, approve, approved view) needs from this section

- `confirmationView(inventory, confirmations)` gives `totals.confirmed === totals.items` and `notConforming`. These are
  what an approve check or button can show; approve itself refuses without every formula confirmed
  (service :1332-1346).
- The section is **not rendered for an approved record** (page condition). 80I3B decides the approved view. It can
  reuse `CpConfirmationSection` with `canApprove={false}` (read only: rows, latest, history), or a new read-only list
  built on `confirmationView`.
- Loading is local to the section (`getConfirmations` on mount and after each press). If the approve button lives on
  the page, the page will need its own `getConfirmations`, or an `onConfirmationsChange` callback like the hand-entry
  section's `onEntriesChange`.
- The 80I1 test's "no buttons in a prepared record" (see 8.3) will conflict with any 80I3B test that holds APPROVE
  on a prepared record.
- Firestore rules for `cpConfirmations` create have never been exercised live (prompt). The owner's check 3b is
  the first real write.

## 10. Files read beyond the list, and why

- `firestore.rules` around `cpConfirmations` (grep, lines 465-487 and 658-679), and a grep of
  `templateVerificationService.ts` for `VERIFICATION_CONFIRMATIONS_SUBCOLLECTION` / `confirmedAt`. Both were read to
  test the prompt's facts on the rules and to check that Delete draft (Done-when 3g) works with confirmations.
- The full `phase80i1TemplateVerificationPage.test.tsx` assertions (grep of its queries, and lines 376-647). Only
  :60-80 and :255-275 were listed, but the prompt's STOP rule depends on every existing assertion of that file
  passing, so they had to be read.
- The fixture files' export lines and `src/types/index.ts:605-609` (NumberFormat), to confirm the stated locations.
- `docs/completed/PHASE_80I2C_RESULT.md` (grep for the list page), for the baseline note.
