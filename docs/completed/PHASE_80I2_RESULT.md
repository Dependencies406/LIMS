# Phase 80I2 RESULT: Template Verification screen, part 2 (hand values step by step, no signature)

Done 2026-11-20 on `feature/trace-ui` in `C:\Users\seela\Desktop\LIMS-New`. Prompt:
`docs/PHASE_80I2_PROMPT_HAND_ENTRY.md`. Model Opus 5.5, effort High.

- Nothing is committed, pushed or deployed. Nothing was written to the live Firestore or Storage.
- No STOP. The Task 1 gate passed with the 1g counts exactly (after one correction of my own test's coincidence
  rule, §4.3; the model was not changed).
- Where the prompt does not fit the code or itself: §8.1. Things the owner should look at: §8.2 (the aggregate
  result) and §8.3.
- Final checks:
  - full suite: **309 files / 5610 tests passed, 0 failed, exit 0**;
  - `npx tsc --noEmit`: exit 0;
  - `npm run build`: exit 0;
  - type check of the two new test files (scratch tsconfig outside the repo): exit 0, first run.

---

## 1. Pre-work

PowerShell, working directory `C:\Users\seela\Desktop\LIMS-New`, `$env:GIT_OPTIONAL_LOCKS = "0"`:

```
git branch
+ claude/phase-75-email-code-login-5aad3b
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142
git rev-parse --short HEAD
4cf4cb4
git worktree list
C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line
187
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List
12196  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
21364  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
36496, 17040  "C:\Program Files\nodejs\\node.exe" "...\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"
20964, 20560  "node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\...\server-pdf\dist\index.js" --stdio
netstat -ano | Select-String ":5173"
TCP [::1]:5173 LISTENING 21364
```

**What this shows:**
- Branch, HEAD and the worktrees are as expected. The phase-75 worktree was not touched.
- **Status count 187, not 186.** The extra line is `?? "Claude outputs/"`: a new folder, created 2026-11-20 10:43:52,
  that holds only `PHASE_80I2_PROMPT_HAND_ENTRY.md`, byte-identical to `docs/PHASE_80I2_PROMPT_HAND_ENTRY.md`
  (Get-FileHash equal). Every other line is as before. Not touched.
- **The dev server runs** (PID 21364, vite from `C:\Users\seela\Desktop\LIMS-New\node_modules`). The command line
  cannot show the folder it serves, so I probed a file only the main checkout has:
  `src/services/templateVerificationService.ts` exists in the main folder, not in `LIMS-New-Backup`, and
  `GET http://localhost:5173/src/services/templateVerificationService.ts` answered 200. So it serves
  `C:\Users\seela\Desktop\LIMS-New`, where every edit went. Nothing runs from LIMS-New-Backup (no command line names it).

## 2. Baseline (run)

```
$since = (Get-Item docs\completed\PHASE_80I1_CORRECTION_RESULT.md).LastWriteTime    -> 11/20/2026 10:15:12
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | Where-Object { ... -gt $since }
Claude outputs/PHASE_80I2_PROMPT_HAND_ENTRY.md
```

The list was not empty (the copy of the prompt above: no code), so by the prompt's rule I ran the suite once before
any edit: **307 files / 5578 tests passed, 0 failed, exit 0** (476 s); `npx tsc --noEmit` **exit 0**. Equal to the
80I1 correction's final counts.

## 3. Files

| File | Change | Lines (LF) | Line ends |
|---|---|---|---|
| `src/services/templateVerification/handEntryModel.ts` | new (Task 1) | 242 | LF |
| `src/services/__tests__/phase80i2HandEntryModel.test.ts` | new: 17 tests (the gate) | 271 | LF |
| `src/services/templateVerificationPhoto.ts` | new (Task 2) | 14 | LF |
| `src/pages/TemplateVerificationHandEntry.tsx` | new (Task 3) | 741 | LF |
| `src/pages/__tests__/phase80i2HandEntrySection.test.tsx` | new: 15 tests (Task 5) | 579 | LF |
| `src/pages/TemplateVerificationPage.tsx` | Task 4 (three edits + header comment) | 735 -> 744 | LF kept (0 CR bytes before and after) |
| `docs/PHASE_80I2_RESULT.md` | new: this file | | |

**Files newer than the prompt** (written 11/20/2026 10:47:16), outside and inside docs/, taken after the final
suite run and the build:

```
11:11:09  src/services/templateVerification/handEntryModel.ts
11:13:14  src/services/__tests__/phase80i2HandEntryModel.test.ts
11:14:01  src/services/templateVerificationPhoto.ts
11:16:34  src/pages/TemplateVerificationHandEntry.tsx
11:16:59  src/pages/TemplateVerificationPage.tsx
11:21:07  src/pages/__tests__/phase80i2HandEntrySection.test.tsx
11:25:33  docs/PHASE_80I2_RESULT.md
10:47:39  docs/PHASE_80D_STATUS.md
```

The first seven are exactly the files the Constraints allow. **`docs/PHASE_80D_STATUS.md` was not touched by me**:
no tool call of mine wrote or edited it. Its time is 23 s after the prompt file's; I take it to be the planner's
own write. `npm run build` wrote `dist/`, which git ignores. templateVerificationService.ts, every other
templateVerification/ file, the types, the rules files, firestore.indexes.json, roleService.ts, App.tsx, Layout.tsx,
RecorderTemplatesListPage.tsx and every existing test are untouched. `git status --short` now has 192 lines: 187 +
templateVerificationPhoto.ts, TemplateVerificationHandEntry.tsx, the two test files and this RESULT
(handEntryModel.ts is inside the already untracked `src/services/templateVerification/`; the page was already `??`).

### 3.1 The full diff of TemplateVerificationPage.tsx

The page is untracked (`??`), so git has no "before". I took no copy before editing; I rebuilt the "before" text from
the current file by undoing exactly my five replacements, each found exactly once (script
`reverse.mjs` in the scratchpad). That text has 735 lines, the count measured before the edit (735 LF bytes, 0 CR).

```diff
--- TemplateVerificationPage.before.tsx
+++ src/pages/TemplateVerificationPage.tsx
@@ -7,8 +7,9 @@
  * pick and save the ranges (one of the three approved default sets, V67),
  * create the draft (the generator makes the test sets), see and edit the test
  * sets before the lock (V64, V68), lock them, look at the hand-calculation
- * sample and confirm it, and delete the draft. Hand values, photos and
- * signatures are 80I2; formula confirmation and approval are 80I3.
+ * sample and confirm it, and delete the draft. Hand values and photos (80I2)
+ * are in TemplateVerificationHandEntry.tsx; signatures are 80I2B; formula
+ * confirmation and approval are 80I3.
  *
  * Every signed-in user may open the page (V69, not under AdminRoute); each
  * button works only for a user holding its permission, and says why when not.
@@ -16,7 +17,9 @@
  * BLIND (V52): the plan of a locked draft is read in ONE place, `planView`,
  * which returns only planStepRows (what each step is) and the totals. No value
  * the app calculated is rendered: no appValue, reads, aggregates, conclusion,
- * and generatedReportJson is never read here.
+ * and generatedReportJson is never read here. The hand-entry section
+ * (TemplateVerificationHandEntry.tsx) reads the plan itself, only through
+ * handEntryModel, and reveals a step's app value only after its hand value.
  *
  * Firestore only through recorderTemplateService and templateVerificationService.
  * Loaded lazily by App.tsx.
@@ -41,6 +44,7 @@
 import { useToast } from '../hooks/useToast';
 import { useUsers } from '../hooks/useUsers';
 import { usePermission } from '../hooks/usePermission';
+import { HandEntrySection } from './TemplateVerificationHandEntry';
 import type { RecorderTemplate, RecorderTemplateVersion } from '../types';
 import type { SetEdit, TemplateVerification, VerificationSignature } from '../types/templateVerification';
 
@@ -66,7 +70,8 @@
   fixIssues: 'Correct the values marked in red first.',
   noEdits: 'There are no unsaved edits.',
   lockConfirm: 'After locking, the test data cannot be changed.',
-  deleteConfirm: 'Delete this verification draft? Its test data, edits and plan are deleted. This cannot be undone.',
+  deleteConfirm:
+    'Delete this verification draft? Its test data, edits, plan, hand values and calculator photos are deleted. This cannot be undone.',
   noRecord: 'No verification of the latest version exists yet.',
 } as const;
 
@@ -485,6 +490,10 @@
                         )}
                       </section>
                     )}
+
+                    {locked && record.sampleConfirmedAt !== null && record.planJson !== null && (
+                      <HandEntrySection record={record} template={snapshot} canPrepare={canPrepare} uid={uid} userName={userName} />
+                    )}
                   </>
                 )}
               </section>
```

The section sits right after the `)}` that closes `{locked && plan && (`, inside `{record.status === 'draft' &&
snapshot && (`, so `snapshot` is not null there. `deleteConfirm` is split over two lines only for its length; the text
is exactly 4c's.

---

## 4. Task 1: the gate (passed)

### 4.1 The module

`handEntryModel.ts` is pure (no Firebase, React, clock or Math.random). Imports: the types `RecorderTemplate`,
`HandEntry`, `CalculationInventory`, `SamplePlan`, `SampleStep`, `HandComparison`; `compareHandValue` and
`latestEntries` (verificationRecord.ts); `isNumericStep` (verificationEvidence.ts); `planStepRows`
(verificationScreenModel.ts).

Exports: `SIGNIFICANT_DIGITS_SHOWN`, `shownValue`, `laterStepReads`, `nextStepNo`, `stepCard`, `stepResults`,
`resultTotals`, and the types `LaterStepRead`, `StepCard` (+ `StepCardFunction`, `StepCardInput`, `StepCardAggregate`),
`StepResult`, `ResultTotals`.

Details the prompt left to me:
- `shownValue`: a finite number -> `String(Number(value.toPrecision(12)))`, a result equal to 0 (so -0 too) -> "0";
  NaN / Infinity -> String(); text in double quotes; true / false; null / undefined -> "(no value)".
- `stepCard` refusals (one sentence each): `Step <n> is not in the hand-calculation plan.`;
  `Step <k> cannot be shown yet: step <j> has no hand value (steps are entered in order, V7).`; and, not asked but
  needed for "functions one to one", `Step <n> calls the function '<f>', which is not in the calculation inventory.`
  (never happens in the three plans). direction and row come from `planStepRows(template, { ...plan, steps: [step] })`.
- `stepResults` uses `latestEntries`, so two entries with the same step and n are refused as 80H does. Entries of a
  stepNo not in the plan are ignored.
- Steps are handled in stepNo order (sorted), so nothing depends on the order of `plan.steps`.

### 4.2 The gate run and the 1g counts

`npx vitest run src/services/__tests__/phase80i2HandEntryModel.test.ts` -> **17 passed (17)**.

| Template | Steps | laterStepReads | Reads (inputs over all cards) | Aggregates |
|---|---|---|---|---|
| Force ISO 7500-1 Rev.3 | 103 | 0 | 278 | 2 |
| Crosshead E2309 Rev.2 | 77 | 0 | 168 | 6 |
| Crosshead E2658 | 60 | 0 | 118 | 2 |

Exactly the 1g counts. Tests i-vii as 1f lists them; iv runs stepCard for every step of every plan with entries
1..k-1 (240 cards); v refuses k = 2 with none, k = 5 with 1-3, and a step past the end; vi uses Force steps 1-10 with
step 3 corrected (n = 1 wrong, n = 2 right: latest n = 2, agrees) and the first other numeric step wrong
(`resultTotals` = `{ entered: 10, total: 103, disagree: [that step] }`).

A scratch probe (outside the repo) also found: app values are numbers or texts only, no yes/no (so
`compareHandValue` never throws on these plans): Force 76 numbers / 27 texts, E2309 69 / 8, E2658 53 / 7. Force
step 1 is `col_max([Cal. point])` = 30 (no reads, one aggregate); the first Force text step is step 5 (`"-"`).

### 4.3 1f vii: checked and skipped

For each step k whose shown app value has 8 or more characters: the text must not occur in any string of card k (keys
and values walked, so JSON escaping cannot hide a text), nor in any string of the results of steps 1..k-1.

| Template | Checked | Skipped: occurs in a shown input of card k | Of the checked: an earlier step has the same shown value (results not checked for it) |
|---|---|---|---|
| Force | 32 | 0 | 6 |
| E2309 | 14 | 4 | 2 |
| E2658 | 27 | 1 | 0 |

**The first run failed, and why it was my test, not a leak.** E2658 step 11 is `M_EMAX` =
`MAX(ABS([Error run 1 (%)]), ABS([Error run 2 (%)]), ABS([Error run 3 (%)]))`, app value 0.991277271839; its first
input (the app value of an EARLIER step) is shown as `-0.991277271839`. The answer is a substring of its own input.
My first version skipped only an input EQUAL to the answer; 1f vii says "does not occur as a shown input value", so I
changed the skip to "occurs in a shown input" (`includes`). That is the 1 E2658 skip. The model did not change.

The third column: an earlier step's own app value shows the same text (e.g. the same formula on the same data in
another set). That earlier value is revealed legitimately, so the results check is skipped for those steps; the card
check still ran for them.

---

## 5. The section (`src/pages/TemplateVerificationHandEntry.tsx`)

`HandEntrySection({ record, template, canPrepare, uid, userName })`, a `<section aria-label="Hand values">` under the
plan table of a locked, confirmed draft.

### 5.1 Each state

| State | Shown | Offered |
|---|---|---|
| loading (first load) | "Loading hand values..." | nothing |
| load refused | the sentence in `data-testid="hand-entry-error"` (red, `role="alert"`), no card, no results | **Reload** |
| plan cannot be read / model error | the sentence (`hand-entry-model-error`) | nothing |
| blind-check failure (laterStepReads not empty) | progress line, one "This plan cannot be entered blind: step \<k\> shows the value of step \<j\>." per item, the results | Correct on results; no card |
| card (prepare held, a step left) | progress line; the 3c line after a submission; the step card (below); the results table | value box, photo box, **Submit**; Correct / View photo on results |
| all entered | progress line, "All \<total\> steps have a hand value.", results | Correct, View photo |
| no permission | progress line, "You do not hold the permission 'templateVerification.prepare'.", results | View photo only (no card, no Correct) |
| saving | "Saving step \<n\>..." (`role="status"`) | every button and box of the section disabled |
| correction form open (under its row) | "Correction of step \<n\>", New value, Reason, photo box | **Submit correction**, **Cancel**; Correct on another row moves the form there (one form at a time) |
| refusal (submit, correction, photo link) | the sentence in `hand-entry-refusal` (red box) and, for submits, an error toast for 10 s | inputs kept (value, photo, reason) |

**The step card:** "Step \<n\> of \<total\>"; Set, Direction, Row, Formula name; the formula (`readable`, monospace);
"Functions called" with `name(params)` and the body; the inputs table (Value = label or name, Name, From = "app
value" / "test data", Shown value); each aggregate as "\<function\> of \<column label\> (\<column\>)" and
"\<shown values, comma-separated\> → \<shown result\>"; "Values are shown to 12 significant digits."; "Your hand
value" box (exactly as typed, never trimmed); the photo box; "A submitted value is kept for good; a later correction
is added next to it, with its reason."; Submit with its reason next to it.

**Submit is disabled with the first reason that applies** (3e):
1. `The value cannot be stored: <handValueTextIssue>.` (also for an empty box: "...: it is empty.");
2. number step, not HAND_NUMBER_PATTERN or not finite: "Not a number the app can compare: digits, one decimal point,
   an optional exponent such as 1.5E-3; no commas or spaces.";
3. number step, no photo: "A calculator photo is required for a number step.";
4. a photo with an evidenceIssue: that clause as a sentence, e.g. `The calculator photo is of type "image/gif"; it
   must be image/png or image/jpeg.`

A text step may be submitted with or without a photo. The correction form uses the same rules, then the reason:
"A reason for the correction is required." (empty after trimming) / "The reason is \<n\> characters, over the 300
allowed." (MAX_VERIFICATION_TEXT_LENGTH). The reason is passed as typed; the service trims it.

**The photo box (V72):** a focusable area (`tabIndex=0`, role button) "Click here and press Ctrl+V to paste the
calculator screen capture" that takes the first clipboard item of kind 'file' with an `image/` type; with none:
"The clipboard holds no image. Copy a screen capture of the calculator (Windows + Shift + S), then paste it here.";
a file input "Or choose a file" (`accept="image/png,image/jpeg"`). Attached: "Photo attached: \<type\>, \<bytes\>
bytes", **Remove photo**, the evidenceIssue sentence at once if any, and a preview only when `URL.createObjectURL`
exists (revoked when replaced or unmounted). An unacceptable photo (GIF, over 10 MiB) stays attached with its
sentence so the user sees why; Submit stays disabled.

**The results table** (every step with an entry, for every user): Step, Set, Direction, Row, Formula name, Hand value
(latest valueText), App value (appShown), Result ("Agrees" / "Does not agree (\<reason\>[; relative difference
\<r.toExponential(2)\>])"), Photo ("View photo" -> verificationPhotoUrl(evidence) then `window.open(url, '_blank',
'noopener')`, or "No photo"), Entered by, When, and Correct (prepare only). Under a row, each earlier entry of the
chain: "Earlier value \<valueText\> (\<id\>), replaced by \<next id\> on \<when\> by \<name\>: \<reason\>", with its
own View photo.

### 5.2 Every sentence the section writes

- Headings and labels: "Hand values"; "Step \<n\> of \<total\>"; "Set", "Direction", "Row", "Formula name"; "Functions
  called"; "Value", "Name", "From", "Shown value"; "app value" / "test data"; "\<function\> of \<label\> (\<column\>)";
  "Your hand value"; "Submit"; the results headers above; "Correct"; "Correction of step \<n\>", "New value",
  "Reason", "Submit correction", "Cancel"; "Reload"; "Remove photo"; "View photo" / "No photo".
- Lines: "Loading hand values..."; "\<entered\> of \<total\> steps have a hand value; \<n\> do not agree.";
  "Step \<n\>: your value \<valueText\>; app value \<appShown\>; Agrees" / "...; Does not agree (\<reason\>[; relative
  difference \<r\>])"; "This plan cannot be entered blind: step \<k\> shows the value of step \<j\>."; "All \<total\>
  steps have a hand value."; "You do not hold the permission 'templateVerification.prepare'."; "Values are shown to
  12 significant digits."; "A submitted value is kept for good; a later correction is added next to it, with its
  reason."; "Saving step \<n\>..."; "Photo attached: \<type\>, \<bytes\> bytes"; the paste and no-image sentences;
  "Or choose a file"; "This record has no confirmed plan." (not reachable from the page, which checks planJson).
- Reasons: the four of 3e and the two reason sentences (§5.1).
- Toasts: "Step \<n\> saved."; "Correction of step \<n\> saved."; a refusal as an error toast for 10 s.
- Shown as they come: the getEntries error, every service refusal, the photo-link error, a model error.

### 5.3 Task 5: the 15 section tests (`npx vitest run src/pages/__tests__/phase80i2HandEntrySection.test.tsx` -> 15 passed)

| Test | What it shows |
|---|---|
| a (2) | "Step 1 of 103", the formula, step 1's aggregate (`col_max` of M_PT: "30 → 30") and 0 input rows (step 1 has no reads, §8.1); the 12-digit note; for every step whose shown app value has 8+ characters and does not occur in a card-1 input (more than 20 such), the text is NOT in the section; no result rows; "0 of 103 ...". A second test: the first step with reads shows each input as label / name / origin / shown value |
| b | Submit disabled: empty, "1,0", " 1", "1e400" (each reason exact), "30.0" without a photo; enabled after a pasted PNG; `submitEntry(RECORD_ID, 1, '30.0', 'prep1', file)` once; the box still holds "30.0" exactly |
| c | text-only paste -> the no-image sentence; a PNG attaches; a GIF and an 11 MiB PNG -> their evidenceIssue sentences, Submit disabled; Remove photo; "Or choose a file" attaches a JPEG, and Submit passes that file |
| d | entries 1-5, step 1 wrong ("31"): 5 rows, each with its app value; "Does not agree (the relative difference is over 1e-8; relative difference 3.23e-2)"; "5 of 103 steps have a hand value; 1 do not agree."; the card is step 6; shown app values of steps 6-103 (8+ chars, not in a card-6 input, not equal to an earlier step's shown or typed value) are not in the section |
| e | after a submit: the toast "Step 1 saved.", the line "Step 1: your value 30; app value 30; Agrees", the card on step 2 with an empty box, no photo, one result row, getEntries called twice |
| f | a refusal sentence in `hand-entry-refusal` and a toast; getEntries reloaded; "30" and the photo kept; still step 1; no `action-error` |
| g | the first text step (Force step 5, "-"): Submit enabled with no photo; `submitEntry(..., 5, '-', 'prep1', null)` |
| h (2) | Correct moves the one form between rows; step 3: photo required, then reason required (also for "   "), 301 characters refused; then `submitCorrection(RECORD_ID, 3, value, reason, 'prep1', file)`; the chain line "Earlier value 31.3 (s3_1), replaced by s3_2 on ... by Pat Preparer: \<reason\>" with View photo; the row now agrees; the toast. Cancel closes the form |
| i | without prepare: no card, no Correct, the permission sentence, 5 result rows |
| j | all 103: "All 103 steps have a hand value.", no card, 103 rows, "103 of 103 ...; 0 do not agree." |
| k (2) | View photo calls verificationPhotoUrl with the entry's evidence and `window.open(url, '_blank', 'noopener')`; a refused link shows its sentence in the section and opens nothing; a text entry without a photo says "No photo" |
| l | getEntries rejects: the sentence in `hand-entry-error` with Reload, no `action-error`, no card; Reload loads and shows step 1 |

The 20 existing 80I1 page tests ran unchanged after Task 4: 20 passed. In their confirmed-draft tests the section runs
with a service mock that has no `getEntries`; the TypeError is caught and shown inside the section, and every check
still passes.

---

## 6. How blindness is kept (V52)

- **Where planJson is read in the section:** only `planOf` (TemplateVerificationHandEntry.tsx :85-87), called once,
  in the `model` memo (:196-204). A grep of the file for
  `planJson|appValue|\.reads|\.aggregates|outcomes|covers|generatedReportJson|conclusionJson|plan\.steps|toPrecision|toFixed`
  finds only the header comment, planOf, its one call and its null check, and `card.aggregates` (:527), which is the
  StepCard's own list.
- **How the plan is used:** `laterStepReads(plan)` (:200), `stepResults`, `resultTotals`, `stepCard`, `nextStepNo`
  (:209-222). Nothing else touches it; the total comes from resultTotals (`plan.steps.length`).
- **What is rendered:** the card of the NEXT step only (stepCard: its formula, functions, its inputs and aggregates,
  12 digits), and the results of steps WITH an entry (stepResults returns nothing for a step without one). The
  results rows take set / direction / row / formula name from stepCard of that (entered) step. If laterStepReads
  finds anything, no card is shown at all.
- **No rounding but shownValue:** the section formats no value itself; only the relative difference of a
  disagreement is printed with `toExponential(2)` (3c says so), and it is not an app value.
- **The page** still reads the plan only in `planView` (planStepRows and totals); unchanged.
- **Tested:** model test vii (every card of the three plans) and section tests a and d (the rendered text).

---

## 7. Final runs

| Run | Result |
|---|---|
| Baseline (before any edit) | 307 files / 5578 tests passed, 0 failed, exit 0; tsc exit 0 |
| Task 1 gate, alone | 17 passed (first run: 16 passed, 1 failed, my test's rule, §4.3) |
| 80I1 page tests after Task 4 | 20 passed; tsc exit 0 |
| Task 5 section tests, alone | 15 passed (first run: 12 of 14 passed; two of my expectations were wrong: step 1 has no reads, and my "one form" check assumed the other Correct buttons are disabled, §8.1 / §8.3; I then added the inputs test of a) |
| **`npx vitest run --reporter=dot`** (whole suite, after all code) | **309 files / 5610 tests passed, 0 failed, exit 0** (395 s). That is 307 + 2 files and 5578 + 32 tests (17 + 15). No known-flaky item failed. |
| **`npx tsc --noEmit`** (final) | **exit 0** |
| **`npm run build`** | **exit 0**, "✓ built in 32.75s". The page chunk `TemplateVerificationPage-CIZ7dHGG.js` is 128.02 kB (80I1: 109.41 kB), the section being in it. The warnings are the usual ones: "firebase.ts is dynamically imported by ... but also statically imported by ..." (the list now also names templateVerificationPhoto.ts) and the large-chunk notes. PowerShell shows vite's stderr as NativeCommandError; the exit code is 0. |
| **test-file type check** | **exit 0**, first run |

**Test-file type check.** Config
`C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\0cfd8477-0ae6-4dc5-9e02-f181074d87cb\scratchpad\tsc80i2\tsconfig.json`
(outside the repo): extends the project tsconfig with `types: []`, `exclude: []`, and includes the two new test files,
`src/types/linebreak.d.ts`, `src/types/jspdf-autotable.d.ts` and `node_modules/vite/client.d.ts` (as 80I1; not
`src/types/vitest.d.ts`, the stub that hides vitest's real types). `--listFilesOnly` shows handEntryModel.ts,
templateVerificationPhoto.ts and TemplateVerificationHandEntry.tsx were checked with them.

---

## 8. Where the prompt was wrong, and choices it did not decide

### 8.1 Where the prompt does not fit the code or itself

1. **Task 5a "its formula and inputs": Force step 1 has no inputs.** It is `col_max([Cal. point])` (SUMMARY_FN),
   `reads: []`, one aggregate. Test a checks the formula and the aggregate; a second test checks the inputs table on
   the first step that has reads.
2. **1f vii "does not occur as a shown input value".** Read as "equal to an input", E2658 step 11 fails (§4.3);
   read as "occurs in an input", it passes. I used the second, which is the prompt's wording.
3. **MAX_VERIFICATION_TEXT_LENGTH and the 80I1 page tests.** The prompt says the section runs in those tests; their
   factory mock of templateVerificationService (:65-76) returns only `templateVerificationService`, so the constant
   is not on it. As far as I know vitest throws when code reads an export a factory mock does not define (I did not
   test that case here). So the section reads the constant only inside the reason check of the correction form,
   which those tests never open. My own test mocks the module with `importOriginal` and the real constant (300).
4. **Line numbers that are off** (no effect): in the page, `canPrepare` is :171 (prompt :176), `uid` :173 (:178),
   `userName` :176-181 (:181-187); `storage.rules` :119 is inside `isLockedConfirmedDraft()`, the "any signed-in user
   may read" line is :122; `submitCorrection` ends at :1192 (:1199), `submitEntry` at :1139 (:1140). Every other
   stated line and fact I checked held: the service object :1468-1490, getEntries :413-420, checkedPhoto :1019-1035,
   MAX_VERIFICATION_TEXT_LENGTH :133; the types :103-112, :115-131; verificationRecord :372-380, :383, :399-430,
   :435-446; verificationEvidence :20, :23, :46-48, :79; samplePlan :80-124; InventoryItem :52-74,
   buildCalculationInventory :131; planStepRows :296-306; firebase.ts :37, :39, :56, :94, :96; the page's 735 lines,
   TEXT.deleteConfirm :69, the section close :487, the draft block :420; the 80I1 test lines :65-75, :545, :570, :594;
   the 1g counts.
5. **The status count** was 187, not 186 (§1), and the baseline list was not empty, so the baseline was run (§2).

### 8.2 For the owner: the aggregate result can be the answer

1d asks the card to show each aggregate's shown values AND its result. When a step's formula is a bare aggregate
(`col_max([Class (number)])`), the result IS the step's app value, shown before the hand value. I measured all 10
aggregate steps of the three plans: in every one the aggregate has exactly ONE value and the result equals it (e.g.
"99 → 99"), so nothing is revealed that the values list does not already show. On a published template whose sets
have several rows, a bare `col_mean` step would show the app's mean before the hand value. I kept 1d as written.
**Question for 80I2B:** show only the values (hide the result) when the step's formula is the aggregate alone, or
always?

### 8.3 Choices the prompt left open

- **Corrections:** the toast is "Correction of step \<n\> saved." (3i says "as 3g"; a distinct text is clearer), the
  button is "Submit correction" (two Submit buttons can be on screen). Correct on another row moves the one form
  there (its typed inputs are dropped); the open row's own Correct is disabled. A correction's numeric rule comes
  from stepCard of that step.
- **A photo that cannot be stored** (wrong type, too big) stays attached, with its sentence, so the user sees why;
  Submit stays disabled until it is removed or replaced.
- **"Shown once"** (the kept-for-good sentence) is in the step card only.
- **The results rows** take set, direction, row and formula name from `stepCard` of that step (1d), because
  StepResult does not carry them and the plan may only be read through the helpers.
- **A failed reload** after a submit: the section shows the load error and Reload, and hides the card and results
  until the load succeeds; the typed value and photo stay in memory and come back.
- **View photo opens after an await** (`getDownloadURL`, then `window.open`). Browsers allow a pop-up for a few
  seconds after the click, so this should open; with `noopener` window.open returns null, so a blocked pop-up cannot
  be detected. Not tested in a browser here (owner check d).
- **The paste area** has role button and the label "\<box name\>: Click here and press Ctrl+V ..."; it handles
  `paste` only while focused (clicked or tabbed to).

## 9. What 80I2B needs

- **Signing:** `signPrepared` once every step has a hand value (the progress line gives the count; the conclusion
  needs every number step's photo, V58). The page has no signature UI yet.
- **The two texts:** calculator used (`setCalculator`, V46 needs at least 10 digits) and the Platform Validation
  Report (`setPlatformValidationReport`), on the draft.
- **The way in for a Technician (V71):** a side-menu item for holders of prepare or approve; the Roles must give the
  role `templateVerification.prepare`. Today the only link is on the admin-only Recorder Templates list.
- **Leftover photos:** a button for `deleteLeftoverEvidence` (a photo whose entry write failed and whose removal
  failed is left in Storage; the refusal sentence says so).
- **The 80I1 Save-edits refusal:** the page's `run()` drops unsaved set edits after any refusal (80I1 RESULT §8.2);
  V70 puts "keep unsaved set edits after a refused save" in 80I2B. The hand-entry section already keeps its inputs.
- **The aggregate-result question of §8.2.**

## 10. Files read beyond the list, and why

- `src/hooks/useToast.tsx` (first 70 lines): the toast API (`success`, `error(message, duration)`), and that the list
  is global, so the test's Toasts helper sees the section's toasts.
- `src/modules/recorder/formula/evaluator.ts` (a grep for `export type FormulaValue`): FormulaValue is
  `number | string | boolean`, so shownValue's parameter type covers every read and app value.
- `tsconfig.json` and the `src/types/*.d.ts` listing: for the scratch type-check config.
- `C:\Users\seela\.claude\...\memory\dev-server-folder-probe.md`: how to tell which folder the dev server serves.
- `storage.rules` :112-124: to check the read line the prompt names (:119 -> :122).
- Wider reads of listed files: the page test :236-275 (renderPage, beforeEach, afterEach) and the 80I1 model test
  :60-69; samplePlan.ts :1-30 (its header) and calculationInventory.ts :1-32 (with the listed ranges).

**Read-only scripts** in the scratchpad, run with `npx tsx` / `node` from the repo folder, importing the repo by
absolute path; none writes to the repo or to Firebase:
- `probe/probe.ts`: app value and read types per plan, step 1 and the first text step, the read count, that every
  called function is in the inventory;
- `probe/probe2.ts`: E2658 step 11 and Force step 1 in full;
- `probe/probe3.ts`: every aggregate step, its values, result and app value (§8.2);
- `reverse.mjs`: the "before" text of §3.1.
