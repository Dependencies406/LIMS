# Phase 70A — Pop-up Lists: Unit, Accessories, SoC requirements, Decision rule

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to the Pop-up Lists screen built in 68F, whose Manufacturer / Model lists the Job form and Service Request read every
day and whose other lists the three instrument forms read (68G), plus new Firestore rules. The failure is silent: an Add
that writes to the wrong collection, a found value read from the wrong job field, or a change that shifts the existing
six lists looks fine on screen. STOP and report, rather than work around it, if Task 1 finds:
- that `useJobs()` does NOT already leave out deleted jobs;
- that `firestore.rules` has no 68F blocks for the Pop-up Lists, or a catch-all match that allows writes everywhere;
- that keeping `POPUP_LISTS` (the six existing entries) unchanged is impossible with the design below.

## Context for a fresh session
Series status: `docs/PHASE_70_STATUS.md` (rulings R1–R10). Built on 68F: `docs/completed/PHASE_68F_RESULT.md`; 68G
(instrument form pop-ups) in `docs/completed/PHASE_68G_RESULT.md`. Pop-ups inside the Job form are 70B — NOT here.

Verified facts (planner read them 2026-11-05):
- `src/services/popupLists.ts` (111 lines): `PopupListKey` union :14-20; `PopupListDef` :22-34 (`field: keyof
  InstrumentFields`, `fromJobRows`); `POPUP_LISTS` :36-43 (six entries); `popupCandidates` :59-78; `popupValueKey` :81-83;
  `findUnlistedValues` :90-111 (trim + lower-case compare, drops listed / hidden / empty, one entry per spelling, A–Z).
- `src/utils/instrumentFieldSuggest.ts:19` builds `field → collection` from `POPUP_LISTS` (68G instrument forms). It must not
  change behaviour.
- `src/services/popupListService.ts`: `POPUP_LIST_HIDDEN_COLLECTION = 'popupListHidden'` :22; `loadPopupList(collectionName)`
  :32; `addPopupItem` :48; `updatePopupItem` :66; `deletePopupItem` :85; `loadHiddenValues(listKey: PopupListKey)` :90;
  `hidePopupValue(listKey: PopupListKey, value, uid)` :103.
- `src/components/PopupListTab.tsx` (410 lines): props :29-35 (`list`, `instruments`, `rows`, `registerState`); `reload` uses
  `loadPopupList(list.collection)` and `loadHiddenValues(list.key)`; found list :92-100 =
  `findUnlistedValues(popupCandidates(list.key, instruments, rows), …)`; found value text :218; add `<input type="text">` :268
  (Enter adds) with Add / Cancel buttons; edit `<input type="text">` :333 (Enter saves) with Save / Cancel buttons; item name
  text :370; Found section :398-405, heading "Found in Register — not in list" :400.
- `src/components/MasterListsManagementModal.tsx` (147 lines): `MasterListsTab = 'methods' | PopupListKey` :15;
  `SHORT_LABELS` :24-32; `TABS` :34-37; `useJobs()` :56 and `rows` :57; `registerState` :74-75; `activeList` from
  `POPUP_LISTS` :77; `<PopupListTab>` :134-142.
- `src/hooks/useJobs.tsx:18` subscribes via `jobService.subscribeToJobs`; `src/services/jobService.ts:123`
  `.filter((j) => !j.isDeleted)` — that line being inside subscribeToJobs is unverified, Task 1 confirms.
- Job fields (`src/types/index.ts`): `Equipment.accessories: string` :113, `Equipment.unit?: string` :117;
  `Job.equipment: Equipment[]` :237; `Job.serviceInformation?: ServiceInformation` :247;
  `ServiceInformation.statementOfConformityRequirements?: string` :177, `decisionRule?: string` :179.
- No collection named unitList / accessoriesList / socRequirementList / decisionRuleList exists in src (grep 2026-11-05).
- `src/components/__tests__/phase68fPopupLists.test.tsx`: test 5 :103-132 checks `POPUP_LISTS` (six keys, collections,
  `fromJobRows` only manufacturers/models); test 9 :195-207 expects exactly 7 tabs. It mocks `useJobs` with `jobs: []` :39-41.
- `firestore.rules`: 68F added blocks for equipmentNameList, equipmentTypeList, softwareNameList, softwareVersionList and
  popupListHidden after the modelList block (68F RESULT §5: +594-633). Line numbers now unverified; 68G changed no rules.

Problem: the Job form (70B) needs pop-ups for Unit, Accessories, Statement of Conformity requirements and Decision rule,
drawn from lists an Admin keeps (R3). Those lists do not exist yet, and the Pop-up Lists screen can only find values in the
instrument register, not in jobs.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_70A_PROMPT_JOB_POPUP_LISTS.md — this file
  - docs/PHASE_70_STATUS.md — rulings R1–R10
  - src/services/popupLists.ts — whole file (111 lines)
  - src/services/popupListService.ts :1-30, :86-117 — types and hidden-value functions
  - src/components/PopupListTab.tsx — whole file (the tab you extend)
  - src/components/MasterListsManagementModal.tsx — whole file (147 lines)
  - src/utils/instrumentFieldSuggest.ts :1-25 — must keep working unchanged
  - src/services/jobService.ts :95-130 — subscribeToJobs, deleted-job filter
  - src/types/index.ts :103-118, :172-182, :225-262 — Equipment, ServiceInformation, Job
  - src/components/__tests__/phase68fPopupLists.test.tsx — must stay green (only test 9 may change, see Task 2)
  - firestore.rules — the 68F Pop-up Lists blocks and any match that covers all paths

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never move work to GitHub or any cloud copy. Do not commit. A dirty tree is normal. Save `git status --short` to a
scratch file for the end comparison.

## Task 1 — Gate (nothing else starts until this is reported)
1. Table: every fact in "Context" → real file:line → match yes/no.
2. Confirm jobService.ts :123 is inside subscribeToJobs (deleted jobs never reach useJobs). If not → STOP.
3. firestore.rules: quote the 68F Pop-up Lists blocks with line numbers; say whether any wildcard match allows writes to
   unnamed collections. Any blocker under "Model and effort" → STOP.
4. Baseline: phase68fPopupLists.test.tsx and phase68gInstrumentFormPopups.test.tsx alone, then the full suite
   (`npx.cmd vitest run --testTimeout=30000`). Record files / tests / exit. Expected around 274 files / 4885 tests, exit 1
   from the known RPC timeout only (68G RESULT).

## Task 2 — Tests first
New `src/components/__tests__/phase70aJobPopupLists.test.tsx`. Write it before the code, run it alone, record the failure.
Pure:
  1 jobPopupCandidates('unit', jobs) and ('accessories', jobs) return the field of EVERY equipment item of every job;
    items without the field are skipped
  2 jobPopupCandidates('socRequirement', jobs) / ('decisionRule', jobs) return
    serviceInformation.statementOfConformityRequirements / decisionRule; jobs without serviceInformation are skipped
  3 a multi-line value comes back with its line breaks; findUnlistedValues on it still drops it when the list holds the
    same text in other capitals / outer spaces
  4 POPUP_LISTS is unchanged (six entries); JOB_POPUP_LISTS has unit→'unitList', accessories→'accessoriesList',
    socRequirement→'socRequirementList', decisionRule→'decisionRuleList'
Tab (services mocked, as in the 68F test):
  5 Unit tab: Found section heading "Found in Jobs — not in list" shows a unit typed in a job; Add calls addPopupItem with
    'unitList'
  6 Hide on the Unit tab asks first; on confirm calls hidePopupValue('unit', value, uid)
  7 SoC requirements tab: the add box is a multi-line box (textarea); Enter in it does NOT add; a list item whose name has a
    line break is shown with the break kept (text content contains the newline)
  8 Modal shows 11 tabs: the 7 of 68F in their order, then Unit, Accessories, SoC requirements, Decision rule
Existing test change (owner ruling R9, the ONLY one allowed): in phase68fPopupLists.test.tsx test 9, append
'Unit', 'Accessories', 'SoC requirements', 'Decision rule' to the expected tab list (and "7 tabs" → "11 tabs" in its title).
Nothing else in that file changes.

## Task 3 — Lists (data)
- `src/services/popupLists.ts`: leave `PopupListKey`, `PopupListDef`, `POPUP_LISTS`, `popupCandidates` exactly as they are.
  Add:
  - `JobPopupListKey = 'unit' | 'accessories' | 'socRequirement' | 'decisionRule'`
  - `JobPopupListDef { key, label, itemLabel, collection, multiline: boolean }`
  - `JOB_POPUP_LISTS` in this order:
      unit — 'Unit' / 'Unit' / 'unitList' / false
      accessories — 'Accessories' / 'Accessories' / 'accessoriesList' / false
      socRequirement — 'SoC requirements' / 'SoC requirement' / 'socRequirementList' / true
      decisionRule — 'Decision rule' / 'Decision rule' / 'decisionRuleList' / true
  - `jobPopupCandidates(listKey, jobs): string[]` (pure) as tests 1–3: unit / accessories from `job.equipment[].unit` /
    `.accessories`; socRequirement / decisionRule from `job.serviceInformation?.statementOfConformityRequirements` /
    `.decisionRule`. Strings only, as typed (findUnlistedValues trims and merges).
- `src/services/popupListService.ts`: type-only change — `loadHiddenValues` and `hidePopupValue` accept
  `PopupListKey | JobPopupListKey`. No behaviour change.

## Task 4 — Screen
- `PopupListTab.tsx`: also accepts a `JobPopupListDef` plus `jobs`. For a job list:
  - found = `findUnlistedValues(jobPopupCandidates(list.key, jobs), …)`; heading "Found in Jobs — not in list"; text
    "<itemLabel> values typed in jobs that this list does not have yet."
  - when `multiline`: the add and edit boxes are `<textarea>` (Enter = new line; the existing Add / Save / Cancel buttons
    save or cancel; Escape still cancels); item names and found values are shown with line breaks kept
    (`whitespace-pre-line`).
  The six 68F lists behave exactly as today (same headings, texts, inputs).
- `MasterListsManagementModal.tsx`: tabs = the 7 existing in their order, then the 4 job lists. Short labels on small
  screens: 'Unit', 'Acc.', 'SoC', 'Rule'. Pass `jobs` (already loaded by useJobs :56) to a job-list tab; the job-list tabs
  use the same loading / error state for jobs (a failed jobs load must never show every value as "not in list").
  Do not add a second jobs subscription.

## Task 5 — Rules (do NOT deploy)
In firestore.rules add blocks for unitList, accessoriesList, socRequirementList, decisionRuleList — identical to the 68F
equipmentNameList block: read = any signed-in user (the Job form reads them in 70B); create / update / delete = admin only
(same inline admin expression). popupListHidden is NOT changed (its create rule does not check listKey — confirm and report).

## Task 6 — Report and files
Write docs/PHASE_70A_RESULT.md: pre-work output; Task 1 table and answers; new test failed first then passed; the test 9
change shown as a diff; 68F and 68G test files before / after; full suite before / after (files / tests / exit); tsc
(`npx.cmd tsc --noEmit`) and build (`npm.cmd run build`) exit codes; files changed with line ranges; `git status --short`
compared with the scratch file; the new rules blocks quoted; anything in this prompt found wrong; what was NOT verified
(no deploy, no browser check, no real Firestore read or write).
In docs/PHASE_70_STATUS.md: change the 70A row State to "built, not verified — see docs/PHASE_70A_RESULT.md". Change
nothing else. Do not rename or move any docs file.

## Constraints
  - Touch ONLY: src/services/popupLists.ts, src/services/popupListService.ts (type-only), src/components/PopupListTab.tsx,
    src/components/MasterListsManagementModal.tsx, src/components/__tests__/phase70aJobPopupLists.test.tsx (new),
    src/components/__tests__/phase68fPopupLists.test.tsx (test 9 only, as stated), firestore.rules (new blocks only),
    docs/PHASE_70A_RESULT.md (new), docs/PHASE_70_STATUS.md (as stated). Anything else, stop and ask.
  - Do NOT edit JobModal.tsx (that is 70B), ServiceRequestModal.tsx, SettingsPage.tsx, instrumentFieldSuggest.ts,
    manufacturerListService.ts, modelListService.ts, CalibrationMethodListSettingsModal.tsx, or any instrument form.
  - Do NOT change the six existing lists, their collections, texts or behaviour. Do NOT change any job or instrument data.
  - Do NOT add pop-ups to any form. Do NOT add an un-hide screen. Do NOT add Location / Contact / Email lists (R4, R5).
  - Do NOT modify existing tests beyond the test 9 change above. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT deploy. Do NOT commit. Do NOT write to Firestore. Do NOT delete any file.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
RESULT shows: pre-work correct, the new test failed first then passed, the 68F test green with only test 9 changed, the 68G
test and full suite still green (RPC timeout aside), tsc and build exit 0, only the allowed files changed. Then the owner
deploys the Firestore rules and checks as Admin:
1. Settings → Pop-up Lists shows 11 tabs: the 7 from before, then Unit, Accessories, SoC requirements, Decision rule.
2. Unit tab → "Found in Jobs — not in list" shows units typed in jobs (e.g. kN, mm) that are not in the list. "Add to list"
   → the unit moves into the list.
3. Accessories tab → found values are accessories typed in jobs.
4. SoC requirements and Decision rule tabs → found values are the texts typed in jobs, with their line breaks. Adding a new
   text by hand: Enter makes a new line; the Add button saves it.
5. "Hide" on a found value → asks first → the value disappears and stays gone after closing and reopening.
6. A duplicate (same text, different capitals) is refused.
7. The 7 older tabs work as before; the Job form's Manufacturer / Model pop-ups and the instrument forms' pop-ups are
   unchanged.
