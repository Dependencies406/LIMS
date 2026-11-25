# Phase 80I1 RESULT: Template Verification screen, part 1 (set-up and test data, no hand values)

Done 2026-11-19 on `feature/trace-ui` in `C:\Users\seela\Desktop\LIMS-New`. Prompt:
`docs/PHASE_80I1_PROMPT_VERIFICATION_SETUP_SCREEN.md`. Model Opus 5.5, effort High.

- Nothing is committed, pushed or deployed. Nothing was written to the live Firestore or Storage.
- No STOP. The Task 1 gate passed on its first run, with the 1f counts exactly. Three places where the prompt does not
  fit itself are in §8.1. I settled each from the prompt's own lines and did not stop.
- Final checks:
  - full suite: **307 files / 5578 tests passed, 0 failed, exit 0**;
  - `npx tsc --noEmit`: exit 0;
  - `npm run build`: exit 0;
  - type check of the two new test files (scratch tsconfig outside the repo): exit 0.

---

## 1. Pre-work

Run in PowerShell, working directory `C:\Users\seela\Desktop\LIMS-New`, `$env:GIT_OPTIONAL_LOCKS = "0"`:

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
179
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List
ProcessId 11144, 24228: "C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"
ProcessId 29788, 28704: "node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio
netstat -ano | Select-String ":5173"
(no line)
```

**What this shows:**
- The branch, HEAD, worktrees and the status count of 179 are as the prompt expects.
- No dev server was running. The only node processes are the PDF viewer tool, not the app. So no folder was being
  served, and nothing runs from `LIMS-New-Backup`: no command line names it.
- Every edit went to `C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`.
- The phase-75 worktree was not touched.
- After the work, `git status --short` has 182 lines. The 3 new lines are TemplateVerificationPage.tsx and the two
  test files. verificationScreenModel.ts is inside the already untracked `src/services/templateVerification/`, so it
  adds no line. App.tsx and RecorderTemplatesListPage.tsx were already `M`. This RESULT will add one line.

## 2. Baseline (carried, not run)

```
$since = (Get-Item docs\completed\PHASE_80H2_CORRECTION_RESULT.md).LastWriteTime   -> 11/19/2026 10:56:59
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
  Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }
(empty: count=0)
```

HEAD was 4cf4cb4 and the list was empty, so the suite was not run before the work. The baseline is carried from
PHASE_80H2_CORRECTION_RESULT: **305 files / 5528 tests, 0 failed, exit 0; tsc exit 0.**

## 3. Files

### 3.1 Created and changed

| File | Change | Lines | Line ends |
|---|---|---|---|
| `src/services/templateVerification/verificationScreenModel.ts` | new (Task 1) | 306 | LF |
| `src/services/__tests__/phase80i1VerificationScreenModel.test.ts` | new: 30 tests (Task 1 gate) | 296 | LF |
| `src/pages/TemplateVerificationPage.tsx` | new (Task 2) | 735 | LF |
| `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx` | new: 20 tests (Task 3) | 647 | LF |
| `src/App.tsx` | +13 lines: the lazy constant (4) and the route (9) | 226 -> 239 | LF kept (0 CR bytes) |
| `src/pages/RecorderTemplatesListPage.tsx` | +9 lines: the one button | 287 -> 296 | LF kept (0 CR bytes) |
| `docs/PHASE_80I1_RESULT.md` | new: this file | | |

The line counts are LF bytes. Both edited files were LF before the edit (0 CR bytes, counted before editing).

**Files newer than the prompt, outside docs/.** The prompt file was written 11/19/2026 11:28:22. The list was taken
after the final suite run and the build:

```
12:48:31  src/pages/TemplateVerificationPage.tsx
12:50:04  src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
12:43:40  src/services/__tests__/phase80i1VerificationScreenModel.test.ts
12:42:39  src/services/templateVerification/verificationScreenModel.ts
12:44:11  src/App.tsx
12:44:11  src/pages/RecorderTemplatesListPage.tsx
```

These are exactly the six code files the Constraints allow. `npm run build` wrote `dist/`, which git ignores.
templateVerificationService.ts, the other templateVerification/ files, the types, the rules files, roleService.ts,
TemplateValidationPage.tsx and its route, validationReport/, and every existing test are untouched.

### 3.2 The full diff of this phase in App.tsx and RecorderTemplatesListPage.tsx

Both files already had uncommitted lines from earlier phases (79B, 77), so `git diff` against HEAD shows those too.
I took no copy before the edit. Instead I rebuilt the "before" text from the current file by removing exactly the
inserted blocks, each found exactly once (script in the scratchpad, outside the repo). That text has 226 and 287
lines, the counts measured before the edit. The diff against it is this phase's change only:

```diff
--- App.before.tsx
+++ src/App.tsx
@@ -41,6 +41,10 @@ import './index.css';
 const TemplateValidationPage = React.lazy(() =>
   import('./pages/TemplateValidationPage').then((module) => ({ default: module.TemplateValidationPage })),
 );
+// Phase 80I1: the Template Verification page, loaded on demand as the validation page is.
+const TemplateVerificationPage = React.lazy(() =>
+  import('./pages/TemplateVerificationPage').then((module) => ({ default: module.TemplateVerificationPage })),
+);
 
 // Protected Route Component
 const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
@@ -113,6 +117,15 @@ const AppContent: React.FC = () => {
           <Route path="jobs/:jobId" element={<JobDetailPage />} />
           {/* Recording sheet — every signed-in user (Phase 56, owner decision 2026-10-22); actions inside are gated by role permissions */}
           <Route path="jobs/:jobId/items/:itemId/record" element={<RecordEntryPage />} />
+          {/* Phase 80I1 (V69): Template Verification - every signed-in user; each action is gated by its permission */}
+          <Route
+            path="recorder-templates/:templateId/verification"
+            element={
+              <React.Suspense fallback={<div className="p-8 text-sm text-gray-400">Loading…</div>}>
+                <TemplateVerificationPage />
+              </React.Suspense>
+            }
+          />
 
           {/* Pending Requests */}
           <Route path="pending-jobs" element={<PendingJobsPage />} />
```

```diff
--- RecorderTemplatesListPage.before.tsx
+++ src/pages/RecorderTemplatesListPage.tsx
@@ -212,6 +212,15 @@ export const RecorderTemplatesListPage: React.FC = () => {
                       Validation
                     </button>
                   )}
+                  {template.version > 0 && (
+                    <button
+                      type="button"
+                      onClick={() => navigate(`/recorder-templates/${template.id}/verification`)}
+                      className="px-2.5 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
+                    >
+                      Verification
+                    </button>
+                  )}
                   {canEdit && template.status === 'active' && (
                     <button
                       type="button"
```

The route sits right after the recording sheet route, directly under the `ProtectedRoute` + `Layout` route, and is
not inside `AdminRoute` (V69). React Router ranks routes by how specific they are, so the place among the
`recorder-templates/...` routes does not matter.

---

## 4. Task 1: the gate (passed)

### 4.1 The module

`verificationScreenModel.ts` is pure: no Firebase, no React, no clock, no Math.random. It imports:
- `RecorderTemplate` (type);
- `environmentRoundName` from `../recordEnvironment`;
- the types `MockInputSet` and `SamplePlan`;
- `HAND_NUMBER_PATTERN` from `./verificationRecord`.

**Exports:**
- `SetLeaf`, `SetLeafValue`;
- `editableLeaves(template, set)`;
- `applyLeafEdit(template, sets, setId, keys, input)` and `LeafEditResult`. The `template` argument was added (§8.1);
- `planStepRows(template, plan)` and `PlanStepRow`;
- `MAX_SET_TEXT_LENGTH` (64).

**applyLeafEdit.** It copies only the objects and lists on the path to the edited value. It builds each copied
object from `Object.keys` of the original, so the key order stays as generated. The other sets stay the same
objects, and nothing is mutated (the test checks this).

### 4.2 Every leaf pattern of the generated sets, and its rule

Found by walking every generated set of the three fixtures (each with its default ranges re-keyed to the fixture
id). `<n>`/`<i>`/`<r>` = a list position.

| Pattern (kind) | Templates | Rule | Kind given |
|---|---|---|---|
| `setId` (string) | all | read-only | text |
| `uucResolution` (string) | all | editable | text |
| `uucUnit` (string) | all | read-only | text |
| `recordInputs.<id>` (boolean) | all | editable (every boolean) | boolean |
| `environment.<i>.roundIndex` (number) | all | read-only | number |
| `environment.<i>.temperatureC` (number) | all | editable | number |
| `standards.<id>.coefficients.<n>` (number) | all | editable | number |
| `standards.<id>.constants.<k>` (number) | all | editable | number |
| `standards.<id>.outputUnit` (string) | all | read-only | text |
| `directions.<d>.rows.<r>.<column>` (number) | all | editable, blankAllowed | number |
| `directions.<d>.rows.<r>.<column>` (null): M_U3R / M_S3R | Force | editable, blankAllowed | number |
| `directions.<d>.rows.<r>.M_STD` (string) | all | read-only | text |
| `directions.<d>.inputs.<box>` (string): Z1-Z3 | Force | editable | text |
| `directions.<d>.reportUnit` (string "kN") | Force | read-only | text |
| `directions.<d>.reportUnit` (**null**) | E2309, E2658 | read-only (§8.1 item 2) | text |
| `recordStandards.declared.<n>.id` / `.label` (string) | E2658 | read-only | text |
| `recordStandards.picks.SW.equipmentId` (string) | E2658 | read-only | text |
| `recordStandards.picks.SW.constants.<k>` (number) | E2658 | editable (every number) | number |
| `addedRowsFor.<n>` (string) | Force (one set) | read-only | text |

No other pattern occurs. A leaf that fits no rule throws `Set <id>: the value at '<path>' (<kind>) fits no rule of
what may be edited (80I1 1a).` The gate checks this with a null `uucUnit` and an extra string key. Under
`addedRowsFor`, every leaf is read-only, whatever its kind; only strings occur there.

### 4.3 `where`

| Leaf | `where` | Example (Force S01) |
|---|---|---|
| row cell | `<Direction label>, row <r+1>, <column label> (<column key>)`; the column label is from the section column whose `${section.id}_${column.id}` is the key | `Tension, row 1, UUC Run 1 (M_U1)` |
| `recordInputs.<id>` | `<label> (<id>)` | `Customer requested reverse run 3′ (REV)` |
| `environment.<i>.temperatureC` | `<environmentRoundName(template, roundIndex of that entry)>, temperature (°C)` | `environment.6` -> `Compression Run 1 start, temperature (°C)` (round 9; rounds 7-8 are not generated without REV) |
| direction input | `<Direction label>, <box label or id>` | `Tension, Zero after Run 1` |
| `standards.<id>.<field...>` | `Standard <id>, <field path>` | `Standard MOCK-FRC-T::mock, coefficients.1` |
| `uucResolution` | `UUC resolution` | |
| not given by the prompt (§8.2) | `Set id`, `UUC unit`, `<round>, round number`, `<Direction>, report unit`, `Record standards, <path>`, `Rows added for, item <n+1>` | |

When a label is missing, `where` is the path. The test removes directions, sections, record inputs, rounds and
direction inputs from the template. The leaves are still all there, with the path as `where`. Round names fall back
to `Round n` through environmentRoundName, and nothing throws.

### 4.4 The gate run and the 1f counts

`npx vitest run src/services/__tests__/phase80i1VerificationScreenModel.test.ts` -> **30 passed (30), first run**
(8.69 s).

| Template | Sets | Leaves | Editable | Read-only | S01 leaves | S01 editable | Steps |
|---|---|---|---|---|---|---|---|
| Force ISO 7500-1 Rev.3 | 11 | 866 | 661 | 205 | 86 | 66 | 103 |
| Crosshead E2309 Rev.2 | 8 | 414 | 270 | 144 | 54 | 35 | 77 |
| Crosshead E2658 | 4 | 288 | 200 | 88 | 72 | 50 | 60 |

These are exactly the 1f numbers. I also derived them by hand from the pattern counts of §4.2 before writing the
module. For example, E2309 read-only is 8 setId + 8 uucUnit + 90 roundIndex + 8 outputUnit + 15 M_STD + 15 null
reportUnit = 144.

**What the gate tests (for each template):**
- **i.** No key of any generated set contains ".". The stored sets are the generated ones, byte for byte.
- **ii.** The counts above. blankAllowed is true exactly on the editable numbers under `directions.<d>.rows`.
  `path` is the keys joined with ".".
- **iii.** Every editable leaf of S01 (66 / 35 / 50) is edited: a number to value + 1, a null to 1, a boolean
  negated, a text to "7" (or "8" if it was "7"). Each edit:
  - gives exactly one `diffSets(generated, edited)` difference, at the leaf's path, with originalJson = the
    generated value and valueJson = the new one;
  - leaves the other sets as the same objects;
  - leaves the input unchanged.

  Also, a filled row number blanked ("") gives `valueJson 'null'`, and filled back (typed with spaces around it)
  gives no difference.
- **iv.** Every read-only leaf of every set (205 / 144 / 88) refuses '1', 'X' and `true` with "cannot be edited",
  and the sets stay unchanged.
  - A blank refuses on each non-row number.
  - "1,0", " ", "abc", "1e400" and `true` refuse on each editable number, in a row and outside one.
  - A string refuses on a tick box.
  - On a text value, "" and "   " refuse ("cannot be blank"), 65 characters refuse ("over the 64 allowed"), and
    `false` refuses.
  - An unknown set refuses: `There is no test set 'S99'.`
  - An unknown path refuses: `Set S01 has no value at 'nothing.here'.`
  - A group (`environment`, `environment.0`) is not a leaf and refuses.
  - Every issue names the leaf's `where`.
  - A text value is stored as typed (`' 0.5'`), and 64 characters are accepted.
- **v.** `orderLikeGenerated(generated, JSON.parse(setsJson))` gives setsJson byte for byte. Then every editable
  S01 leaf is edited, giving 66 / 35 / 50 differences. All are edited back, giving no difference, and the
  JSON.stringify of the sets equals setsJson byte for byte, with and without orderLikeGenerated.
- **vi.** planStepRows gives 103 / 77 / 60 rows.
  - Every row's keys are exactly `direction, functionsCalled, label, readable, row, setId, stepNo`.
  - The JSON of the rows contains none of "appValue", "reads", "aggregates", "outcomes" or "covers".
  - Each row matches its step: stepNo, setId, "Row r+1" / "Direction summary", the direction label, and a copied
    functionsCalled.

---

## 5. The page

`src/pages/TemplateVerificationPage.tsx`, route `recorder-templates/:templateId/verification`.

### 5.1 Load

1. `getTemplateById` and `getAllVersions` run together, as TemplateValidationPage does. latest = the highest
   version number.
2. Only when a version exists: `listForTemplate(templateId)` and `getRanges(templateId)`, together.
3. The record shown is the latest version's record with the highest correctionNo: the last one of that version in
   listForTemplate's order. Every other record is listed with its id and status only.
4. A `getRanges` refusal (stored ranges that cannot be read, or that belong to another template) does not break the
   page. Its sentence is shown in the Ranges section, and Create is disabled (§8.2).
5. After every action the page loads again, without the "Loading…" screen.

### 5.2 Each state

| State | Shown | Offered |
|---|---|---|
| no published version | heading, template name, "This template has no published version yet." | nothing (only the back link); listForTemplate and getRanges are not called |
| version, no ranges | "No ranges are stored for this template."; the "Create" card | select of the three default labels + **Save ranges** (no confirm); **Create verification draft** disabled with "Save the ranges first: the draft is generated from them." |
| ranges stored | "Ranges stored \<when\> by \<name\> (the default set "\<label\>")." (the label part only when the stored ranges equal a default re-keyed to this id; the select is then preset to it); "Show the stored ranges" opens a `<pre>` of the stored ranges JSON | Save ranges (asks `Ranges are stored for this template. Replace them with "<label>"?`); Create verification draft |
| creating | "Generating test data..." | every button disabled while it runs |
| draft, sets not locked | "Status: DRAFT · created \<when\> by \<name\>"; "Test data: \<n\> sets. Check the values; edit any that should be different, then save and lock them."; the stored setEdits table ("Edited values": Set, Where, Original → new, By, When), or "No value of the test data has been edited."; each set as a collapsed `<details>` (setId as heading) with one table per group (Record, Environment, Standards, Record standards, Direction: \<label\>), one row per leaf: where + value | text boxes for editable numbers and texts (the value as `String()` = shown() precision; a blank as empty), check boxes for booleans, read-only leaves as text; each edit goes through applyLeafEdit, and its issue is written under the box (in red); "\<n\> unsaved edit(s)"; **Save edits** (saveSets), **Discard edits** (restores the stored sets), **Lock test data** (confirm, then lockSets), **Delete draft** (confirm, then deleteDraft) |
| draft, locked | "Test data locked \<when\> by \<name\>."; the setEdits table; the sets read-only (same tables, no inputs); "Hand-calculation sample": "\<items\> formulas, \<outcomes\> branch outcomes, \<steps\> steps" and the plan table (Step, Set, Direction, Row, Formula name, Formula, Functions called) | **Confirm sample** (confirmSample), Delete draft |
| draft, sample confirmed | as locked, with "Sample confirmed \<when\> by \<name\>." instead of the button | Delete draft only (no further action in 80I1) |
| prepared | "Status: PREPARED"; "Prepared by: \<signerName\>, \<signedDate\>" | no action button in the record (the Ranges section stays, see §8.1 item 4) |
| approved | as prepared, plus "Approved by: \<signerName\>, \<signedDate\>" | as prepared |

### 5.3 Permission checks (usePermission)

| Button | Needs | When it may not be used |
|---|---|---|
| Save ranges | `recorderTemplates.edit` | disabled; "You do not hold the permission 'recorderTemplates.edit'." next to it |
| Create verification draft | `templateVerification.prepare`; ranges stored and readable; no record of the latest version | the first reason that applies is written next to it: the permission sentence, then the unreadable-ranges sentence, then "Save the ranges first: ..." |
| Save edits | prepare; no box with an issue; at least one unsaved edit | the permission sentence / "Correct the values marked in red first." / "There are no unsaved edits." |
| Discard edits | (no permission: it changes nothing stored) | "There are no unsaved edits." |
| Lock test data | prepare; no unsaved edit and no box with an issue | the permission sentence / "Save or discard the edits first." |
| Confirm sample | prepare | the permission sentence |
| Delete draft | prepare; status draft | the permission sentence (not shown for prepared / approved) |

**Notes on the checks:**
- A user without `templateVerification.prepare` sees the sets as text, not as inputs.
- The page itself has no permission check: every signed-in user can read it (V69).
- While an action runs, every button is disabled.
- While the permissions load, they count as not held.

### 5.4 Every sentence the page itself writes

**Page text:**
- "Template Verification"
- "\<template name\> — latest published version v\<n\>"
- "This template has no published version yet."
- "Ranges"
- "No ranges are stored for this template."
- "Ranges stored \<when\> by \<name\>[ (the default set "\<label\>")]."
- "Show the stored ranges"
- "Default range set"
- "Verification of v\<n\>"
- "No verification of the latest version exists yet."
- "Save the ranges first: the draft is generated from them."
- "The stored ranges cannot be used, so no draft can be created. Save one of the default range sets again."
- "Generating test data..." and "Working..."
- "You do not hold the permission '\<permission\>'."
- "Verification \<id\>"
- "Status: \<status\>[ · created \<when\> by \<name\>]"
- "Test data: \<n\> sets. Check the values; edit any that should be different, then save and lock them."
- "Correct the values marked in red first."
- "There are no unsaved edits."
- "Save or discard the edits first."
- "\<n\> unsaved edit(s)"
- "Edited values" and "No value of the test data has been edited."
- "Test data"
- "\<n\> value(s) to correct" (in a set's heading)
- "Ticked" / "Not ticked" / "(no value)"
- "Test data locked \<when\> by \<name\>."
- "Hand-calculation sample"
- "\<items\> formulas, \<outcomes\> branch outcomes, \<steps\> steps"
- "Sample confirmed \<when\> by \<name\>."
- "Prepared by: \<name\>, \<date\>" and "Approved by: \<name\>, \<date\>"
- "Other verification records of this template"

**Confirm dialogs:**
- `Ranges are stored for this template. Replace them with "<label>"?`
- "Lock the test data? After locking, the test data cannot be changed."
- "Delete this verification draft? Its test data, edits and plan are deleted. This cannot be undone."

**Toasts:**
- "Ranges saved."
- "Verification draft created."
- "Edits saved."
- "Test data locked."
- "Sample confirmed."
- "Draft deleted."

**Load errors:**
- "Recorder template '\<id\>' was not found."
- "Failed to load the template verification"

**Field issues** come from applyLeafEdit. Each starts `Set <id>, <where>: ` and goes on:
- "this value cannot be edited."
- "'\<text\>' is not a number. Type digits with an optional sign, point and exponent (e.g. 12.5, -0.003, 1e-6), without spaces or commas."
- "'\<text\>' is not a finite number."
- "this number cannot be left blank."
- "a tick box is only ticked or not ticked, not '\<x\>'."
- "a number is typed, not ticked." and "this value is typed, not ticked."
- "this value cannot be blank."
- "'\<text\>' is \<n\> characters, over the 64 allowed."

These two have no `Set <id>, <where>: ` part:
- "There is no test set '\<id\>'."
- "Set \<id\> has no value at '\<path\>'."

**Refusals (2j).** Every service refusal is shown exactly as it is:
- on the page, in a red box (`role="alert"`);
- in an error toast, for 10 s.

Then the record is loaded again, and unsaved edits are dropped (§8.2). There are no retries.

### 5.5 Task 3: the 20 page tests (first run: 20 passed)

| Test | What it shows |
|---|---|
| a | "Verification" is absent for a never published template and present, right after "Validation", for a published one; it opens `/recorder-templates/<id>/verification`; "Validation" is still there |
| b | the REAL App (as phase77 renders it, every other page stubbed) with a NON-admin user and no permissions renders the page at the new route, with the template name and version, and Save ranges disabled with its reason; the old `/validation` route still sends a non-admin to Jobs |
| c (3) | Save calls `saveRanges(TID, { ...DEFAULT_TEMPLATE_RANGES[1].ranges, templateId: TID }, 'prep1')` with a template id that is NOT the fixture's; no confirm when none are stored; the stored line names the default; disabled with the reason without `recorderTemplates.edit`; with ranges stored the confirm is asked and a No saves nothing; the `<pre>` is the stored ranges' JSON |
| d (2) | `createDraft(TID, 2, 'prep1')` (latest of versions 1 and 2), "Generating test data..." while it runs with every button disabled, then 11 sets; disabled with the reason without prepare; disabled without stored ranges |
| e (2) | one number cell (S01 T row 1 M_U1 +1) and one tick box (REV): "2 unsaved edits"; saveSets called once; `diffSets(generated, sets)` is exactly those two differences; after the reload the edit table shows "30 → 31", the where and the name. An invalid number ("1,0") shows the issue, Save and Lock are disabled, Discard restores the value |
| f (2) | Lock disabled with "Save or discard the edits first." after an edit; after Save, enabled; the confirm text holds "After locking, the test data cannot be changed."; `lockSets(id, 'prep1')`; a No locks nothing |
| g | a locked record (planJson = planFromSets on Force): 103 plan rows; totals "57 formulas, 104 branch outcomes, 103 steps"; no input on the page; for every step whose String(appValue) has 8 or more characters (there are such steps), that string is NOT in `document.body.textContent`; a set value of 8+ characters IS (so the text check is real); the words appValue, aggregates, conclusionJson, generatedReportJson are not in the text |
| h (2) | `confirmSample(id, 'prep1')`; then "Sample confirmed … by Pat Preparer." and no Confirm button; without prepare, Confirm and Delete are disabled with the reason |
| i (5) | `deleteDraft(id, 'prep1')` after the confirm, and the page returns to "Create verification draft"; a prepared and an approved record: no button in the record section, no action button anywhere, the status and "Prepared by" / "Approved by" lines, no plan rows; records of another version are listed; no published version: only the sentence and the back link |
| j | lockSets rejects with a service-style sentence: the page's alert holds exactly that sentence, a toast holds it, and the record is loaded once more |

---

## 6. How blindness is kept (V52)

**Where planJson is read.** In the page, planJson is read in exactly one function, `planView`
(TemplateVerificationPage.tsx :130-139). A grep of the page for
`planJson|generatedReportJson|appValue|reads|aggregates|conclusionJson|covers|outcomes` finds:
- the header comment :18-19;
- planView :130-137;
- its one call :271;
- the totals line :476 (`plan.totals.outcomes`, the count of branch outcomes).

**What planView returns:** `{ rows: planStepRows(snapshot, plan), totals: { items, outcomes, steps } }`. The parsed
plan does not leave the function. planStepRows (verificationScreenModel.ts) reads only these fields of each step:
stepNo, setId, directionId, rowIndex, label, readable and functionsCalled.

**What is rendered from the plan:** the step number, set, direction label, "Row n" / "Direction summary", the formula
name, the formula text and the names of the functions called, plus the three totals.

**What is never read or rendered:**
- generatedReportJson. The unsaved-edit count is measured against the stored sets, not the generated ones.
- conclusionJson.
- Any appValue, reads or aggregates.

**What else the page shows.** The test data itself is input, not computed: the generated set values and the stored
ranges JSON. A scratch check outside the repo, on the Force plan, found:
- 36 of the 103 steps have an app value of 8 or more characters;
- none of those strings equals or is inside a set value, the ranges JSON, or a step's label or formula text.

Test g checks the same thing on the rendered page.

## 7. Final runs

| Run | Result |
|---|---|
| Task 1 gate, alone | 1 file, 30 tests passed, first run |
| Task 3 page tests, alone | 1 file, 20 tests passed, first run |
| `npx tsc --noEmit` (after the page, before the tests) | exit 0 |
| **`npx vitest run --reporter=dot` (whole suite, after all code)** | **307 files / 5578 tests passed, 0 failed, exit 0** (335.89 s). That is 305 + 2 files and 5528 + 50 tests. No known-flaky item failed. |
| **`npx tsc --noEmit` (final)** | **exit 0** |
| **`npm run build`** | **exit 0**, "✓ built in 29.18s". The new page is its own chunk: `TemplateVerificationPage-DQZEPvdT.js` 109.41 kB. The warnings are the usual ones ("dynamically imported ... but also statically imported", "Some chunks are larger than 500 kB"). A second build through `cmd`, run to read those warnings, also gave exit 0. |
| **test-file type check** | **exit 0** (see below) |

**Test-file type check.** The config is
`C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\593c279c-b644-4dca-a204-d3c540e3b6ad\scratchpad\tsc80i1\tsconfig.json`,
outside the repo. It extends the project tsconfig with `types: []` and `exclude: []`, and includes:
- the two new test files;
- `src/types/linebreak.d.ts` and `src/types/jspdf-autotable.d.ts`;
- `node_modules/vite/client.d.ts`.

`--listFilesOnly` confirms that verificationScreenModel.ts, TemplateVerificationPage.tsx, App.tsx and fakeFirestore.ts
were checked with them. It took three runs:
1. Exit 2. The page test reaches App, so pdfTextLayoutService.ts, which needs the repo's `linebreak.d.ts`, which the
   config did not include yet.
2. Exit 2. With `src/types/*.d.ts` included, `src/types/vitest.d.ts`, a stub that declares `vitest` with only five
   `any` members, hid vitest's real types (no `vi`, no `beforeAll`).
3. Exit 0. With only the two other `.d.ts` files.

Neither failure was in the new files. No code changed between the runs.

---

## 8. Where the prompt was wrong, and choices it did not decide

### 8.1 Where the prompt does not fit itself

1. **`applyLeafEdit(sets, setId, keys, input)` has no template, but its issue must name `where`, which 1a builds
   from the template.**
   - What I did: `applyLeafEdit(template, sets, setId, keys, input)`. The template comes first, as in the other two
     helpers, and nothing else changed.
   - The page passes the record's snapshot.
2. **1a's STOP example "a null outside the rows" vs the read-only rule `directions.<d>.reportUnit`.**
   - In E2309 and E2658, `reportUnit` is null in every direction of every set: 15 and 8 leaves.
   - The 1f counts (144 and 88 read-only) hold only if these nulls are read-only. So the path rule wins: a null
     reportUnit is read-only, kind 'text'.
   - Every other null outside the rows still throws.
3. **1b "empty text -> null only when blankAllowed" with "trimmed text" vs 1d iv "' ' refuses".**
   - If "empty" were judged after trimming, " " would become a blank row cell instead of a refusal.
   - What I did: "empty" means exactly "", so a whitespace-only text is refused on every number. A number typed
     with spaces around it is trimmed and accepted.
4. **3i "a prepared and an approved record show no action buttons" vs 2e "Always offer ... Save ranges".**
   - The Ranges section, with Save ranges, stays on the page for every state that has a version.
   - The test checks that the record section has no button, and that no record action button exists on the page.
5. **Done-when step 3: `firebase deploy --only firestore:rules,storage`.**
   - The project's earlier finding (my memory note "PowerShell comma in arguments") is that in PowerShell an
     unquoted comma passed through `firebase.ps1` becomes a space. I did not re-test this here.
   - The owner should type `firebase deploy --only "firestore:rules,storage"`.
6. **Small line-number slips** (no effect):
   - the lazy validation page is :39-43 (the prompt says :38-43);
   - the recording-sheet route is :115 (:114);
   - the Validation button is :206-214 (:207-215);
   - `SetEdit` is :38-49 and `TemplateVerification` :51-88 (:38-46, :51-89).

   Every other stated line and fact I checked held, among them:
   - the service function lines and the service object :1468-1490;
   - diffSets :296-311, diffValue :253-286, joinPath :62-64, orderLikeGenerated :327-329,
     HAND_NUMBER_PATTERN :383, buildDraftContent :195, planFromSets :341;
   - DEFAULT_TEMPLATE_RANGES :393-397 and its labels;
   - the permission lines `types/index.ts:20` and `roleService.ts:102-103`, and `firestore.rules:483` and :701;
   - usePermission's shape;
   - the 226 lines of App.tsx;
   - the 1f counts.

### 8.2 Choices the prompt left open

**The set tables:**
- Each set is a collapsed `<details>` with setId as its heading.
- The leaves are grouped by their first key: Record, Environment, Standards, Record standards, Direction: \<label\>.
- One row per leaf (where | value). A rows × columns grid would be easier to scan; it can come later.
- A text box shows a number as `String(value)`, which is shown()'s precision, and a text as typed. I did not use
  shown()'s quotes, because they would become part of the typed value. Read-only values use shown().

**`where` texts the prompt does not give** (§4.3): setId, uucUnit, roundIndex, reportUnit, recordStandards and
addedRowsFor.

**What a refusal does to edits:**
- After any refusal, the unsaved edits on screen are dropped when the record reloads, so the page always shows the
  record as stored.
- An invalid box keeps its text and its issue until the user corrects it or discards.

**Ranges:**
- A `getRanges` refusal is shown in the Ranges section instead of failing the whole page, so the user can save a
  default again.
- When the stored ranges equal a default re-keyed to this id, the select is preset to that default and the stored
  line names it.

**The plan table** has a seventh column, "Functions called". planStepRows provides it, and it is a function name, not
a value.

**Confirm dialogs:**
- The lock dialog is "Lock the test data? " followed by the prompt's sentence.
- Delete has its own sentence (§5.4).
- Confirm sample has no dialog, because the prompt names none.

**Permissions:** while they load, they count as not held, so a reason may show for a moment. A user without
`templateVerification.prepare` sees the sets as text.

**The back link** "← Recorder Templates" goes to `/recorder-templates`. That route is admin-only, so it sends a
non-admin to Jobs.

**Refusal toasts** last 10 s. The default is 3 s, and the sentences are long.

## 9. What 80I2 needs

**Deploy the rules first.** The rules for `templateVerifications`, `templateVerificationRanges` and the Storage
evidence paths have never been deployed or compiled (80H §6.3, 80H2). On the dev server with live Firebase, Save
ranges and Create verification draft fail until they are deployed. Owner check 5 therefore needs Done-when steps 3
and 4 first.

**Where hand entry plugs in.** TemplateVerificationPage, in the locked section, after the line "Sample confirmed …"
(`record.sampleConfirmedAt !== null`). 80I2 adds there:
- the next step to enter (V7), from `getEntries` and the plan;
- the calculator photo;
- the calculator and PVR texts;
- `signPrepared`.

**Blindness (V52).** A step's app value may be shown only after its hand value is submitted.
- A new helper next to planStepRows should read a step's appValue only for steps that have an entry, so planView
  stays the one place the plan is read.
- The planner measured 0 steps that read a later step's cell, which keeps that safe.

**How a Technician reaches the page.**
- The page is open to every signed-in user, but the only link to it is on the Recorder Templates list, which is
  admin-only.
- 80I2 needs a way in: a menu item, or a link from somewhere a Technician can open.
- The Roles must give that role `templateVerification.prepare`.

**The test data is already in place.**
- The record's setsJson (edited) is what the hand values are calculated from.
- `editableLeaves(snapshot, set)` gives each value's `where`, so a step's inputs can be shown with readable names.

**Ranges.** V67 allows only the three defaults. A published template whose columns differ from its fixture makes
createDraft refuse with the V18 list, and a range editor would be needed (80H RESULT §9).

## 10. Files read beyond the prompt's list, and why

**Wider reads of listed files:**
- `docs/completed/PHASE_80H_RESULT.md`: a page read returned lines 1-838, not only §5.3 / §5.4. I then read §9 (80I)
  at :973-1032.
- `templateVerificationService.ts` :385-391 and :931-932, just outside the listed ranges, and
  `verificationRecord.ts` :1-400, wider than the listed ranges: each was part of the same read.

**Other files read:**
- `src/types/index.ts`:
  - RecordColumn :620-639, RecordSection :976-1000, RecordInputField and the following types :1090-1299: the labels
    of `where` (`${section.id}_${column.id}`, record inputs, direction inputs, round settings);
  - DigitalSignature :192-211: the signer name and date shown for prepared and approved records.
- `src/services/recorderTemplateService.ts` :875-894 (and a grep for `getTemplateById`): the signatures of
  getAllVersions and getVersion.
- `src/hooks/useToast.tsx` (first 60 lines): the toast API, and that `error()` takes a duration.
- `src/components/Layout.tsx` (its import lines only, a grep): which contexts to mock for the App test.
- `src/services/recordEnvironment.ts` (its import lines, a grep): that it is pure enough to import.
- `src/services/__tests__/fixtures/` (the listing, and a grep for the three export names): the fixture files.
- `firestore.rules` (a grep): to check the permission lines :483 / :701.
- `src/pages/__tests__/phase77WorkEntryPage.test.tsx` :110-199: the rest of its App render pattern (startAt,
  afterEach).
- `src/services/__tests__/phase79bDossierScreen.test.tsx` :61-120 and :396-404: versionDoc, templateAt and the
  Toasts helper, as part of the same reads.
- `tsconfig.json` and `src/types/vitest.d.ts`; the `src/types/*.d.ts` listing: for the scratch type-check config.
- `docs/completed/PHASE_80H2_CORRECTION_RESULT.md` :565-589 (and a grep): how 80H2 ran the test-file type check, as
  Task 4 asks.

**Read-only scripts.** Three scripts ran in the scratchpad, outside the repo, with `npx tsx` and `node`:
- explore.ts: the leaf patterns of the generated sets (§4.2);
- explore2.ts: the Force plan and the overlap check of §6;
- reverse.mjs: the "before" text of §3.2.

None of them writes to the repo or to Firebase.
