# Phase 68G — Pop-ups in the three instrument forms

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to three existing forms that already have callers and tests (68C, 68E). The hard part is not the pop-up itself —
it is keeping the existing tests green WITHOUT editing them: they find inputs by label and count `textbox` roles, and one
of them mocks `services/firebase` without `getDocs`. Stop the session (do not work around) if an existing test fails
after the change, or if any fact in "Context" is wrong.

## Context for a fresh session
Governing: `docs/PHASE_68F_STATUS.md` (rulings R32, R38, R39, R40 below); previous phase `docs/completed/PHASE_68F_RESULT.md`.

Owner rulings this phase implements:
- **R32** Pop-ups go in all three instrument forms: instrument page (Edit), "+ Register new instrument" in the Job form,
  "+ Register instrument" on the customer page.
- **R38** Location is not in the Pop-up Lists module; its pop-up shows that customer's own instruments' Locations.
- **R39** Pop-ups only suggest; any text can still be typed. Matching as in the Job form.
- **R40** (owner, 2026-11-04, this phase) Location source = every instrument in that customer's instrument list: saved
  instruments AND instruments known only from old jobs (their Location = the newest job's), i.e. `items[].display.location`.

Verified facts (planner read these files 2026-11-04 from `C:\Users\seela\Desktop\LIMS-New`; locate blocks by CONTENT and
report the lines you actually find):
- Job form matching — `src/components/JobModal.tsx:113-117` `filterMasterListByQuery(names, query, max = 25)`: trimmed,
  lower-case, `includes`, empty query → `[]`, first 25. Not exported. Manufacturer combo :3214-3248: wrapper `relative`
  with `data-jobitem-mfg-combo`; plain `<input type="text" autoComplete="off">`; onFocus opens only if the value is
  non-empty; the list shows only when open AND matches exist AND value non-empty; `<ul role="listbox" class="absolute z-50
  mt-1 max-h-52 w-full overflow-y-auto ...">`, each `<li role="option"><button type="button" onMouseDown={e =>
  {e.preventDefault(); apply(...)}}>`. Outside click closes: document `mousedown` + `closest('[data-...-combo]')` :354-363.
- Lists: `src/services/popupLists.ts:36-43` `POPUP_LISTS` — field → collection: name→`equipmentNameList`,
  manufacturer→`manufacturerList`, model→`modelList`, type→`equipmentTypeList`, softwareName→`softwareNameList`,
  softwareVersion→`softwareVersionList`. `src/services/popupListService.ts:32` `loadPopupList(collectionName)` returns
  `{id,name,...}[]` sorted, THROWS on read failure. Manufacturer/Model are the same collections the Job form reads (R35).
- Fields: `src/services/customerInstrumentList.ts:50-61` `INSTRUMENT_FIELDS` (10, with labels); `InstrumentListItem.display`
  :75-95.
- Form 1 — customer page: `src/components/customers/RegisterInstrumentModal.tsx` (150 lines); prop `items:
  InstrumentListItem[]` :18 (= this customer's list, passed from `src/pages/CustomerDetailPage.tsx:137-140` → :355);
  field grid :105-123, input :112-120, id `customer-register-${f.key}`, label `htmlFor` :108.
- Form 2 — Job form: `src/components/InstrumentPickPopup.tsx` (278 lines); prop `items` :23-24 (= `instrumentChoices(...)`,
  `JobModal.tsx:1422-1425` → :1856; built with `buildInstrumentList`, `src/utils/instrumentPick.ts:32-43`); register grid
  :219-235, input :225-233, id `instrument-register-${f.key}`.
- Form 3 — instrument page: `src/pages/CustomerInstrumentPage.tsx` (519 lines); `item` memo :103-106 builds
  `buildInstrumentList(customerCode, rows, instruments).items` and keeps only `.find(...)`; Edit grid :266-280, input
  :272-279 inside a wrapping `<label>`; Serial No. input is readOnly + disabled.
- Existing tests that render forms 1 and 2:
  `src/components/__tests__/phase68eCustomerRegister.test.tsx` — does NOT mock `services/firebase` or
  `popupListService`; :242-243 expects exactly 10 `getAllByRole('textbox')`; finds inputs by `getByLabelText(^label)` :222.
  `src/components/__tests__/InstrumentPickPopup.test.tsx` — mocks `services/firebase` :35-44 WITHOUT `getDocs`,
  `collection`, `query`; finds inputs by label :316. No existing test renders `CustomerInstrumentPage` (planner grep —
  confirm in Task 1).
- Rules: the four new lists are readable by any signed-in user; manufacturerList / modelList by anyone (68F RESULT §6).
  No rules change needed.

The problem: in all three forms every field is a bare `<input>`. Staff retype Name, Manufacturer, Model, Type, Software
name/version and Location by hand, so the register fills with spelling variants. 68F built the lists; this phase makes
the forms offer them.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_68G_PROMPT_INSTRUMENT_FORM_POPUPS.md — this file (the map; do not re-survey)
  - src/components/JobModal.tsx :113-117 and :3214-3248 and :354-363 only — the behaviour to copy (do NOT edit JobModal)
  - src/services/popupLists.ts, src/services/popupListService.ts :1-46 — list definitions and loader
  - src/services/customerInstrumentList.ts :19-95 — fields and InstrumentListItem
  - src/components/customers/RegisterInstrumentModal.tsx, src/components/InstrumentPickPopup.tsx — forms 1 and 2
  - src/pages/CustomerInstrumentPage.tsx :50-110 and :260-300 — form 3
  - src/components/__tests__/phase68eCustomerRegister.test.tsx, src/components/__tests__/InstrumentPickPopup.test.tsx —
    the tests that must stay green unedited

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New — never GitHub or any cloud copy. Do not commit, do not
ask the owner to commit, do not require a clean tree. Save `git status --short` to a scratch file before any edit.

## Task 1 — Gate (nothing else starts until this is reported)
1. Check every fact in "Context" against the real file:line; table it (fact / real line / match).
2. grep src for tests rendering CustomerInstrumentPage, RegisterInstrumentModal, InstrumentPickPopup; list them.
3. Baseline: run the two test files above alone, then the full suite (`npx.cmd vitest run --testTimeout=30000`).
   Expected from 68F: 273 files / 4872 tests, exit 1 from the known `Timeout calling "onTaskUpdate"` RPC timeout only.
If any fact is wrong or a baseline test fails, STOP and report.

## Task 2 — Pure suggestion logic + shared input (test first)
Write the new test file FIRST (Task 4 list), run it, show it fails, then build:
- NEW `src/utils/instrumentFieldSuggest.ts` (pure, no Firebase/React):
  - `SUGGEST_LIST_FIELD`: which instrument field reads which `POPUP_LISTS` entry (take the collection from POPUP_LISTS by
    its `field`, do not retype collection names). Fields with a list: name, manufacturer, model, type, softwareName,
    softwareVersion. `location` = special (R38/R40). dossierNo, serialNumber, assetTag = no pop-up.
  - `locationChoices(items)`: distinct `items[].display.location`, trimmed, empties dropped, one per
    `trim().toLowerCase()` (first seen), sorted `localeCompare`.
  - `filterSuggestions(names, query, max = 25)`: identical behaviour to JobModal `filterMasterListByQuery` (copy it; do
    not export it from JobModal).
- NEW `src/hooks/useInstrumentPopupNames.ts`: `useInstrumentPopupNames(enabled: boolean)` → names per list field.
  Loads each list once with `loadPopupList(collection)` when `enabled` becomes true. A failed list (throw, or a missing
  mocked export) gives `[]` for that field and `console.error` — NO message in the form, the form still saves (R39).
- NEW `src/components/customers/SuggestInput.tsx`: a plain `<input type="text" autoComplete="off">` (NO `role`
  attribute — it must stay a `textbox`) that passes through `id`, `className`, `value`, `disabled`, `readOnly`, and an
  `onChange(value)`; plus a `suggestions: string[]` prop. Behaviour copied from the Job form combo: opens on typing when
  the value is non-empty, on focus only if non-empty; list = `filterSuggestions(suggestions, value)`; shown only when
  open AND non-empty matches; same `ul`/`li`/`button` markup and classes; pick on `onMouseDown` with preventDefault →
  `onChange(picked)` and close; outside `mousedown` closes. Typed text is never replaced unless a row is picked.
  No keyboard navigation, no Escape handling (the Job form has none — do not add).

## Task 3 — Use it in the three forms (targeted edits only)
In each form, replace ONLY the field `<input>` with `<SuggestInput>` keeping the same id, classes, value, disabled /
readOnly, and the same label structure. Fields without a pop-up get `suggestions={[]}` (or stay a plain input — your
choice, report which). Location suggestions = `locationChoices(<that form's customer items>)`.
- Form 1 `RegisterInstrumentModal.tsx`: items = its `items` prop. Hook enabled = true.
- Form 2 `InstrumentPickPopup.tsx`: register form only (not the pick search box); items = its `items` prop. Hook enabled
  while the register form is shown.
- Form 3 `CustomerInstrumentPage.tsx`: split the :103-106 memo so the customer's full `items` list is kept and `item` is
  still `items.find(...)` (same result as today). Hook enabled while `form !== null`. Serial No. stays readOnly/disabled
  with no pop-up.
Do not change saving, validation, messages, prefill, or anything else in these files.

## Task 4 — Tests: NEW `src/components/__tests__/phase68gInstrumentFormPopups.test.tsx`
Mock `popupListService.loadPopupList` per collection. At least:
1. filterSuggestions: "ins" matches "Instron" and "MTS Instruments"; case-insensitive; "" → []; caps at 25.
2. locationChoices: saved + job-only items, "Lab 2"/"lab 2 " → one entry, empties dropped, sorted.
3. dossierNo / serialNumber / assetTag have no list (SUGGEST_LIST_FIELD).
4. RegisterInstrumentModal: type "ins" in Manufacturer → option "Instron"; mousedown → input = "Instron"; list gone.
5. RegisterInstrumentModal: Machine/Equipment Name, Type, Software name, Software version each show their own list's
   match (proves each field reads the right collection).
6. RegisterInstrumentModal: Location typing "lab" shows a Location from `items` (incl. a job-only item).
7. RegisterInstrumentModal: a value not in any list is saved exactly as typed (`saveCustomerInstrument` args).
8. loadPopupList rejects → no option, no alert, typing and save still work.
9. InstrumentPickPopup register form: Model pop-up shows and picks.
10. Still exactly 10 `textbox` roles in RegisterInstrumentModal.
Then run: the new file, the two existing files (unchanged), the full suite, `npx.cmd tsc --noEmit`, `npm.cmd run build`.

## Task 5 — Report
Write docs/PHASE_68G_RESULT.md containing: pre-work output; Task 1 table and grep; new test failing first (output) then
passing; the two existing test files before/after (counts); full suite files/tests/exit before and after; tsc and build
exit codes; every file changed with line ranges; `git status --short` compared with the scratch file; how each form was
wired; anything in this prompt found wrong; what was NOT verified (browser, phone width).
Then in docs/PHASE_68F_STATUS.md: add a 68G row (state "built — awaiting planner verification"), add R40 under the
68F/68G rulings, and mark R32/R38/R39 "built in 68G". Do not rename the status file and do not move any files (the
planner does that when 68G closes).

## Constraints
  - Touch ONLY: the 3 new files of Task 2, the 3 forms of Task 3, the new test file, docs/PHASE_68G_RESULT.md,
    docs/PHASE_68F_STATUS.md. Anything else, stop and ask.
  - Do NOT edit JobModal.tsx, ServiceRequestModal.tsx, popupLists.ts, popupListService.ts, the Pop-up Lists screen,
    customerInstrumentList.ts, instrumentPick.ts, firestore.rules, storage.rules.
  - Do NOT modify existing tests. If one fails after your change, STOP and explain — do not add mocks to it.
  - Do NOT add dependencies.
  - Pop-ups never write to any list and never change saved data on their own (R39); no "add to list" from the form.
  - No pop-up on Dossier No., Serial No., Asset Tag/ID.
  - Do not commit. Local folder only.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error and
    find it.
```

## Done when
Owner, signed in, in the browser:
1. Customer page → "+ Register instrument": type "ins" (or part of a name you have) in Manufacturer → a list from
   Settings → Pop-up Lists appears under the box; click a name → it fills the box.
2. Same form: Machine/Equipment Name, Model, Type, Software name, Software version each show names from their own
   Pop-up List tab.
3. Same form: Location shows Locations of this customer's instruments (including ones known only from old jobs).
4. Type a name that is in no list and save → the instrument is saved with exactly what you typed.
5. Dossier No., Serial No., Asset Tag/ID show no pop-up.
6. Checks 1–5 also work in a Job → "Pick from register" → "+ Register new instrument", and on an instrument page → Edit.
7. RESULT shows the new test failing first then passing, the two existing test files unchanged and green, suite +1 file,
   tsc and build exit 0.
