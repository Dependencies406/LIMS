# Phase 70A — RESULT: Pop-up Lists for Unit, Accessories, SoC requirements, Decision rule

Run 2026-11-05 · Claude Opus 5.5 · prompt `docs/PHASE_70A_PROMPT_JOB_POPUP_LISTS.md`

**State: built; owner checks passed 2026-11-05 (see §10).** Not committed.

At build time nothing was deployed or checked in a browser, and the Firestore rules had to be deployed before the 4 new tabs could read or
write their lists. §1-§9 describe the build as it was then.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)
```
git branch --show-current  → feature/trace-ui
git worktree list          → C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]   (only one)
node.exe processes:
  28796  "C:\Program Files\nodejs\node.exe" ".../npm-cli.js" run dev
  13160  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
  13856 / 21064 / 24432 / 12452 / 29188 / 8340  — @modelcontextprotocol/server-pdf (npx cache, not the app)
```
The dev server (Vite) runs from `C:\Users\seela\Desktop\LIMS-New`, and nothing runs from LIMS-New-Backup. All edits were made in that same
directory. `git status --short` was saved before work started (214 lines).

## 2. Task 1 — Gate

### 2.1 Facts table
| Fact in "Context" | Real file:line | Match |
|---|---|---|
| popupLists.ts 111 lines | 111 lines | yes |
| `PopupListKey` :14-20 | :14-20 | yes |
| `PopupListDef` :22-34 (`field`, `fromJobRows`) | :22-34 | yes |
| `POPUP_LISTS` :36-43, six entries | :36-43 | yes |
| `popupCandidates` :59-78 | :59-78 | yes |
| `popupValueKey` :81-83 | :81-83 | yes |
| `findUnlistedValues` :90-111 (trim + lower-case, drops listed / hidden / empty, one per spelling, A–Z) | :90-111 | yes |
| instrumentFieldSuggest.ts:19 builds field → collection from POPUP_LISTS | :18-20 (`Object.fromEntries` on :19) | yes |
| popupListService `POPUP_LIST_HIDDEN_COLLECTION` :22 | :22 | yes |
| `loadPopupList` :32, `addPopupItem` :48, `updatePopupItem` :66, `deletePopupItem` :85 | same | yes |
| `loadHiddenValues(listKey: PopupListKey)` :90, `hidePopupValue` :103 | same | yes |
| PopupListTab.tsx 410 lines | 410 | yes |
| props :29-35 | :29-35 | yes |
| reload uses `loadPopupList(list.collection)` / `loadHiddenValues(list.key)` | :65-85 | yes |
| found :92-100 | :92-100 | yes |
| found value text :218 | :218 | yes |
| add `<input type="text">` :268, Enter adds | :268-283 | yes |
| edit `<input type="text">` :333, Enter saves | :333-346 | yes |
| item name :370 | :370 | yes |
| Found section :398-405, heading :400 | :398-405 / :400 | yes |
| MasterListsManagementModal.tsx 147 lines | 147 | yes |
| `MasterListsTab` :15, `SHORT_LABELS` :24-32, `TABS` :34-37 | same | yes |
| `useJobs()` :56, `rows` :57, `registerState` :74-75, `activeList` :77, `<PopupListTab>` :134-142 | same | yes |
| useJobs.tsx:18 subscribes via `jobService.subscribeToJobs` | :18 | yes |
| jobService.ts:123 `.filter((j) => !j.isDeleted)` | :123 | yes, inside `subscribeToJobs` (:103-133) |
| `Equipment.accessories: string` :113, `unit?: string` :117 | same | yes |
| `Job.equipment` :237, `Job.serviceInformation?` :247 | same | yes |
| `statementOfConformityRequirements?` :177, `decisionRule?` :179 | same | yes |
| No unitList / accessoriesList / socRequirementList / decisionRuleList in src | grep: none | yes |
| 68F test: test 5 :103-132 | test 5 is :103-131 (:132 closes the `describe`) | off by one — see §9 |
| 68F test: test 9 :195-207, 7 tabs | :195-207 | yes |
| 68F test mocks useJobs `jobs: []` :39-41 | :39-41 | yes |
| firestore.rules 68F blocks after modelList | :595-632 (see 2.3) | yes; 68F RESULT says +594-633 |

### 2.2 Deleted jobs
`jobService.ts:123` `.filter((j) => !j.isDeleted)` sits inside the `onSnapshot` success callback of `subscribeToJobs` (starts :103).
`useJobs` (:18) passes those jobs straight to state, so deleted jobs never reach `useJobs()`. This is not a blocker.

### 2.3 firestore.rules (before 70A)
```
595     // Pop-up Lists (Phase 68F, R33-R37) - the four lists added beside
596     // manufacturerList / modelList. Documents are { name, createdAt, updatedAt }.
597     // Read: any signed-in user (the instrument forms read them in 68G).
598     // Create / update / delete: Admin only (the Pop-up Lists screen is in Settings).
599     match /equipmentNameList/{itemId} {
600       allow read: if request.auth != null;
601       allow create, update, delete: if request.auth != null &&
602         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
603     }
605-609   match /equipmentTypeList/{itemId}   { same as above }
611-615   match /softwareNameList/{itemId}    { same as above }
617-621   match /softwareVersionList/{itemId} { same as above }
623     // Values hidden from a Pop-up List's "Found in Register" section (Phase 68F, R37).
626     match /popupListHidden/{hiddenId} {
627       allow read: if request.auth != null;
628       allow create: if request.auth != null &&
629         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' &&
630         request.resource.data.hiddenBy == request.auth.uid;
631       allow update, delete: if false;
632     }
```
- The only wildcard is the last match, `:1116 match /{document=**} { allow read, write: if false; }` (now :1144). It denies everything, so no
  rule allows writes to collections that are not named.
- The `popupListHidden` create rule does **not** check `listKey`, so `listKey: 'unit'` (etc.) is allowed as it is. I did not change it.

### 2.4 Baseline
| Run | Files | Tests | Exit |
|---|---|---|---|
| 68F + 68G test files alone | 2 passed | 22 passed (9 + 13) | 0 |
| Full suite `vitest run --testTimeout=30000` | 274 passed | 4885 passed | **0** (no RPC timeout this run) |

No blocker was found, so the work went ahead.

## 3. Task 2 — Tests first
New file `src/components/__tests__/phase70aJobPopupLists.test.tsx` (286 lines). It has 8 tests, numbered as in the prompt:
- Test 4 asserts the six `POPUP_LISTS` entries in full.
- Test 7 also checks the edit box (a textarea where Enter does not save and Escape cancels). As a control, it checks that the Unit tab keeps
  `<input>`, where Enter adds.
- Test 8 also opens Unit and Accessories and sees found values from the jobs that `useJobs` returns.

**Before the code:** exit 1, **8 failed / 8**. Tests 1-3 failed with `jobPopupCandidates is not a function`, test 4 with
`expected undefined to deeply equal [...]`, and tests 5-8 because `JOB_POPUP_LISTS` was undefined or there were only 7 tabs.
**After the code:** 8 passed / 8.

Test 9 change in `phase68fPopupLists.test.tsx` (ruling R9). Nothing else in that file changed:
```diff
-  it('9 heading reads "Pop-up Lists" and the 7 tabs are in R34 order', () => {
+  it('9 heading reads "Pop-up Lists" and the 11 tabs are in R34 order', () => {
@@
       'Software Version',
+      'Unit',
+      'Accessories',
+      'SoC requirements',
+      'Decision rule',
     ]);
```

## 4. Tasks 3-5 — What was built
- **popupLists.ts**: `PopupListKey`, `PopupListDef`, `POPUP_LISTS` and `popupCandidates` are unchanged. New code:
  - `JobPopupListKey`, `JobPopupListDef`, and `JOB_POPUP_LISTS` (in the prompt's order and values).
  - `isJobPopupList` (a type guard: `'multiline' in def`).
  - `JobPopupSource` (the job fields that are read; a full `Job` fits).
  - `jobPopupCandidates`, which keeps strings only, as typed, with line breaks. It skips non-strings, missing or non-array `equipment`, and
    missing `serviceInformation`.
- **popupListService.ts**: only types changed. `loadHiddenValues` / `hidePopupValue` now take `PopupListKey | JobPopupListKey`; their
  behaviour is unchanged.
- **PopupListTab.tsx**:
  - `list` is now `PopupListDef | JobPopupListDef`. `instruments` / `rows` are optional (register lists), and `jobs` is a new optional prop
    (job lists).
  - Job lists find values with `jobPopupCandidates`. Their heading is "Found in Jobs — not in list", their text is "`<itemLabel>` values
    typed in jobs that this list does not have yet.", and a failed jobs load says "Could not load the jobs — found values are not shown."
  - Multi-line lists add and edit in a `<textarea rows={4}>`. Enter makes a new line, Escape cancels, and the Save / Cancel buttons are
    unchanged. Item names and found values get `whitespace-pre-line`.
  - The six 68F lists render the same headings, texts, inputs and classes as before (the 68F test is green).
- **MasterListsManagementModal.tsx**:
  - Tabs are now the 7 existing ones, then the 4 job lists. Short labels: Unit / Acc. / SoC / Rule.
  - `jobsState` is derived from the existing `useJobs()` `loading` / `error` only, so there is no second subscription.
  - The job-list tab gets `jobs={jobs}`, and `MasterListsTab` now includes `JobPopupListKey`.
- **firestore.rules**: the new blocks are at :623-650. They are a copy of the equipmentNameList block and are **not deployed**:
```
    // Job Pop-up Lists (Phase 70A, R3/R7) - Unit, Accessories, SoC requirements,
    // Decision rule. Same shape and rules as equipmentNameList above.
    // Read: any signed-in user (the Job form reads them in 70B).
    // Create / update / delete: Admin only (the Pop-up Lists screen is in Settings).
    match /unitList/{itemId} {
      allow read: if request.auth != null;
      allow create, update, delete: if request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    match /accessoriesList/{itemId}    { same }
    match /socRequirementList/{itemId} { same }
    match /decisionRuleList/{itemId}   { same }
```

## 5. Results after
| Run | Files | Tests | Exit |
|---|---|---|---|
| 70A + 68F + 68G test files alone | 3 passed | 30 passed (8 + 9 + 13) | 0 |
| Full suite `vitest run --testTimeout=30000` | **275 passed** | **4893 passed** | 1 — only 3 × `[vitest-worker]: Timeout calling "onTaskUpdate"` (unhandled RPC errors, 0 failing tests) |
| `npx tsc --noEmit` | | | **0** |
| `npm run build` | | | **0** (chunk-size warning only, as before) |

There are 8 more tests than the baseline (4885 → 4893), which is this phase's new file. The RPC timeout is the known kind seen in 68F and
68G. This run hit it 3 times, while 68G noted 1, and the baseline run hit none.

## 6. Files changed (line ranges in the files after the change)
All of these files were already uncommitted before 70A (68F work), so the diffs below were taken against copies saved before work started.
| File | Change |
|---|---|
| `src/services/popupLists.ts` (111 → 176) | +:13 type import; +:76-139 job lists |
| `src/services/popupListService.ts` (117 → 121) | :20 import; :90 and :103-107 signatures |
| `src/components/PopupListTab.tsx` (410 → 483) | :15-20 imports; :32-35 doc; :38-61 props/defaults; :114-120 found; :225-227 error text; :241-247 found value; :296-330 add box; :376-409 edit row; :433-439 item name; :467-477 Found heading/text |
| `src/components/MasterListsManagementModal.tsx` (147 → 166) | :4 import; :14-17 doc + type; :34-37 short labels; :43 tabs; :84-88 jobsState / activeJobList; :152-159 job tab |
| `src/components/__tests__/phase70aJobPopupLists.test.tsx` | new, 286 lines |
| `src/components/__tests__/phase68fPopupLists.test.tsx` | test 9 only (:195, :206-209) |
| `firestore.rules` | +:623-650 |
| `docs/PHASE_70A_RESULT.md` | new (this file) |
| `docs/PHASE_70_STATUS.md` | 70A row State only |

`git status --short` compared with the saved list: the only new line is `?? src/components/__tests__/phase70aJobPopupLists.test.tsx`. The
RESULT doc and the status file are already covered by `?? docs/...` lines, and every other file was already `M` or `??`.

## 7. Not touched
JobModal.tsx, ServiceRequestModal.tsx, SettingsPage.tsx, instrumentFieldSuggest.ts, manufacturerListService.ts, modelListService.ts,
CalibrationMethodListSettingsModal.tsx and the instrument forms were not changed. No job or instrument data was changed, and nothing was
written to Firestore.

## 8. Not verified
- The rules are **not deployed**, and they have not been tested against the emulator.
- Nothing was checked in a browser, and there was no real Firestore read or write. The service layer was mocked in the tests.
- Nothing was checked on a small screen (short labels).
- The owner checks 1-7 in the prompt's "Done when" are all pending.

## 9. Errors in the prompt
1. **The "Problem" paragraph** says the screen "can only find values in the instrument register, not in jobs". That is not quite right:
   since 68F, Manufacturers / Models also find values in old jobs (`fromJobRows`, rows from `buildEquipmentRows(jobs)`). It has no effect on
   the design.
2. **Test 5 range**: the prompt gives :103-132, but test 5 ends at :131 (:132 closes the `describe`).
3. **Baseline expectation**: the prompt expects "exit 1 from the known RPC timeout". The baseline this run exited **0**, as 68G's own baseline
   did.
4. **Not a fact error, but a wording issue left as it is**: shared messages lower-case `itemLabel`. On the SoC tab this gives "No soc
   requirement items found…", "Failed to add soc requirement item", and the info line "Manage the list of soc requirement values…". This was
   not changed, because the text is shared with the 68F tabs. One small difference: the multi-line add box placeholder reads "Enter soc
   requirement" (without " name"); the single-line placeholder is unchanged. The owner can rule on whether the "SoC" capitals should be kept.

## 10. Owner checks (2026-11-05)
The owner reports that the checks in the prompt's "Done when" have all been run and **all passed**. They cover:
- 11 tabs in the right order
- Unit and Accessories show found values from jobs
- SoC requirements / Decision rule keep line breaks and use Enter for a new line
- Hide asks first and the hidden value stays gone
- duplicates are refused
- the older tabs and the Job form / instrument form pop-ups are unchanged

The checks need the 4 new rules blocks, so their passing means those blocks were live in Firestore. I did not check the deploy myself.

Still open: the "soc requirement" lower-case wording in §9 item 4 (no owner ruling yet). Nothing is committed.

## 11. "SoC" wording fix (owner ruling 2026-11-05: "Fix it to SoC")
This was changed after §1-§10 were written. §9 item 4 is now resolved, and nothing else in this file was changed.

### 11.1 What changed (line ranges in the files after the change)
| File | Lines | Change |
|---|---|---|
| `src/services/popupLists.ts` (176 → 188) | +:145-156 | New `itemLabelInSentence(itemLabel)`: puts a label in lower case for use mid-sentence, but a word with a capital after a small letter (`/[a-z][A-Z]/`, e.g. "SoC") keeps its capitals. |
| `src/components/PopupListTab.tsx` (483 → 484) | +:18, :77 | Import added; `itemLower = itemLabelInSentence(itemLabel)` (was `itemLabel.toLowerCase()`). |
| `src/components/__tests__/phase70aJobPopupLists.test.tsx` (286 → 308) | :8, +:61, +:260-279 | Header line for tests 9–10; import; new `describe` with tests 9 and 10. |

- No other list changes: none of the other 9 item labels matches `/[a-z][A-Z]/`. Test 9 asserts each one gives exactly
  `itemLabel.toLowerCase()`, as before. "Machine/Equipment" does not match, because its "E" follows "/", not a small letter.
- On the SoC tab, the empty-list text, info line, placeholder and failure messages now read "SoC requirement". Test 10 checks the
  empty-list text, the info line and the placeholder ("Enter SoC requirement"), and that "soc requirement" appears nowhere on the tab.
- Not tests-first: tests 9 and 10 were written together with the fix and were not run before it.

### 11.2 Runs (all after the last code change)
| Run | How run | Files | Tests | Exit |
|---|---|---|---|---|
| phase70aJobPopupLists + phase68fPopupLists + phase68gInstrumentFormPopups alone | `npx.cmd vitest run …` (PowerShell) | 3 passed | 32 passed (10 + 9 + 13) | 0 |
| Full suite | `npx vitest run --testTimeout=30000` (Bash) | 275 passed | 4895 passed | **0** (no RPC timeout this run) |
| `tsc --noEmit` | `npx.cmd tsc --noEmit` (PowerShell) | | | **0** (no output) |
| Build | `npm run build` (Bash) | | | **0** |

The full suite and build used the same commands without `.cmd`, run from Bash straight after the change. No code changed after that
run. The test count is 4893 + 2 = 4895, from the 2 new tests.

### 11.3 `git status --short` compared with the list saved before 70A
The saved list has 214 lines; the list now has 216. Two lines are new:
```
> ?? docs/PHASE_70A_RESULT.md
> ?? src/components/__tests__/phase70aJobPopupLists.test.tsx
```
Every other line is unchanged.

**Correction to §6:** §6 said the RESULT doc was "already covered by `?? docs/...` lines". That is wrong. Git lists
`docs/PHASE_70A_RESULT.md` on its own line, as above. `docs/PHASE_70_STATUS.md` was already `??` before 70A, so it adds no line.
