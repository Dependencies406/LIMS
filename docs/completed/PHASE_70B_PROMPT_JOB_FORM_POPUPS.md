# Phase 70B — Pop-ups in the Job form (7 fields)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Targeted edits to `JobModal.tsx` (4235 lines, 7 test files render it) and to the 68G `SuggestInput`, which the three
instrument forms use. The hard part is keeping every existing test green WITHOUT editing it: they find boxes by placeholder,
and `InstrumentPickPopup.test.tsx` test 11 requires that the instrument register is NOT read before "Pick from register" is
opened. STOP and report (do not work around) if an existing test fails after the change, or if any fact in "Context" is wrong.

## Context for a fresh session
Series status: `docs/PHASE_70A_STATUS.md` (rulings R1–R16; R13 revised, R16 withdrawn). 70A (the 4 lists) closed: `docs/completed/PHASE_70A_RESULT.md`.
68G built `SuggestInput` and the instrument-form pop-ups: `docs/completed/PHASE_68G_RESULT.md`.

Owner rulings this phase implements (full text in the status file): R2, R4, R5, R6 and
- **R12** Unit, Accessories, Location pop-ups in BOTH Card and Table view (Manufacturer / Model / Methods in Table: not this phase).
- **R13 (revised)** Accessories stays ONE line, as today: picking adds the item after ", " (an item has several accessories).
  Reason: a line break in Accessories prints badly on the PDF (blank line between lines, clipped or overlapping —
  `pdfTemplateRenderer.ts:1278-1283`, `:862`, `:869-874`). The PDF renderer is NOT changed in this phase.
- **R14** SoC requirements, Decision rule: clicking the EMPTY box shows the whole list; typing filters it; picking replaces the text.
- **R15** Picking a Contact Person fills Email from the same earlier job, only when the Email box is empty.
- **R16** WITHDRAWN — Table Accessories stays a single-line box.

Planner design (not an owner ruling — report if it cannot work): Accessories matches on the text after the LAST comma only;
picking replaces that last part with the picked item (so "Load cell 10 kN, Cab" + pick "Cable 5 m" → "Load cell 10 kN, Cable 5 m";
"Load cell 10 kN, " + pick → "Load cell 10 kN, Cable 5 m"; an empty box → just the item). A pick never inserts a line break.
Text before the last comma is never changed.

Verified facts (planner read `C:\Users\seela\Desktop\LIMS-New\src` 2026-11-05; locate by CONTENT, report the lines you find):
- `src/components/JobModal.tsx`:
  - `customers: Customer[]` prop :44; `itemsViewMode` 'card' | 'table' :423, branch :2997.
  - Master lists load once in an effect :327-352 (Promise.all, failure → []); outside-click effect :354-363.
  - `applyCustomerFromRecord` :918-929 fills customerEmail / customerContact from the customer record.
  - `handleChange(field, value)` :804; `handleEquipmentChange(index, field, value)` :1182 (functional update).
  - `previousJobs` (all jobs, `jobService.getAllJobs()`) :1316-1345, auto-loaded when `searchCustomerCode` (:1320 =
    `form.customerCode` trimmed) is set :1347-1351. `getAllJobs` drops deleted jobs (`jobService.ts:157`) and is ordered
    `createdAt desc` (:142).
  - Register for "Pick from register": subscription only while the picker is open :1395-1420;
    `instrumentPickItems = instrumentChoices(previousJobs, searchCustomerCode, pickInstruments, new Date())` :1422-1425.
  - `tci` (table cell input classes) :1783.
  - Header: Contact Person input :2748 (`required`, placeholder "Enter contact person name"); Email input :2783
    (`type="email"`, placeholder "Email address"); SoC requirements textarea :2916 and Decision rule textarea :2927 (both
    inside `form.statementOfConformity === 'Required'`).
  - Card view: Manufacturer combo :3214-3252 (pattern); Accessories textarea :3343 (rows 2, resize-y, placeholder
    "Accessories"); Unit input :3392 (placeholder "Unit"); Location input :3456 (placeholder "Location").
  - Table view: Unit :3586 (placeholder "—"), Location :3592 (placeholder "Location"), Accessories :3622 (single-line
    input, placeholder "Accessories") — all `className={tci}`.
- `src/components/customers/SuggestInput.tsx` (89 lines): props id, className, value, disabled, readOnly, onChange,
  suggestions; always `<input type="text">`; NO placeholder prop; own-ref outside click; list hidden when disabled/readOnly.
- `src/utils/instrumentFieldSuggest.ts`: `locationChoices(items)` :34, `filterSuggestions(names, query, max = 25)` :54.
- `src/utils/instrumentPick.ts:32-43` `instrumentChoices(jobs, customerCode, instruments, today)`.
- `src/services/popupLists.ts`: `JobPopupListKey` :83, `JOB_POPUP_LISTS` :97 (unit→unitList, accessories→accessoriesList,
  socRequirement→socRequirementList, decisionRule→decisionRuleList). `popupListService.loadPopupList(collection)` throws on
  failure. `src/hooks/useInstrumentPopupNames.ts` = the load pattern (failure → [] + console.error, no message).
- `src/services/customerInstrumentService.ts:68` `subscribeToCustomerInstruments(code, onList, onError)` — the only reader
  of one customer's register (no one-shot read exists).
- `src/components/__tests__/InstrumentPickPopup.test.tsx` test 11 :495-534: `expect(mockSubscribe).not.toHaveBeenCalled()`
  before the picker opens (:514); `unsubscribe` called exactly once after picking (:525); reads boxes by placeholder (:466).
- JobModal tests (`JobModal.phase48c/49c/50h3`, `JobModalCertificateNumberGenerateControl`) mock `services/firebase`
  without `getDocs` / `collection` → `loadPopupList` throws there → [] (as 68G).
- Rules: the 4 lists readable by any signed-in user (70A, deployed); customers and jobs already read by this form. No rules change.

The problem: Unit, Accessories, Location, Contact Person, Email, SoC requirements and Decision rule are bare boxes; staff
retype them and spelling variants pile up. 70A built the four lists; this phase makes the Job form offer them (and the
customer's own Location / Contact / Email).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_70B_PROMPT_JOB_FORM_POPUPS.md — this file (the map; do not re-survey JobModal)
  - docs/PHASE_70A_STATUS.md — rulings
  - src/components/customers/SuggestInput.tsx — whole file (you extend it)
  - src/hooks/useInstrumentPopupNames.ts — load pattern to copy
  - src/utils/instrumentFieldSuggest.ts :30-60; src/utils/instrumentPick.ts :32-43
  - src/services/popupLists.ts :80-140
  - src/components/JobModal.tsx — ONLY the line ranges named in "Context"
  - src/components/__tests__/InstrumentPickPopup.test.tsx :460-534 — test 11 constraint
  - src/components/__tests__/phase68gInstrumentFormPopups.test.tsx — must stay green unedited

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New — never GitHub or any cloud copy. Do not commit, do not
ask the owner to commit, a dirty tree is normal. Save `git status --short` to a scratch file before any edit.

## Task 1 — Gate (nothing else starts until this is reported)
1. Table: every fact in "Context" → real file:line → match yes/no.
2. grep src tests for every file that renders JobModal; for each, list which of these placeholders / texts it queries:
   "Unit", "—", "Location", "Accessories", "Enter contact person name", "Email address", and any textbox / role count.
3. Baseline: those test files + phase68gInstrumentFormPopups + phase70aJobPopupLists alone, then the full suite
   (`npx.cmd vitest run --testTimeout=30000`). Record files / tests / exit. Expected ~275 files / 4895 tests (70A §11).
If a fact is wrong or a baseline test fails, STOP and report.

## Task 2 — Tests first
New `src/components/__tests__/phase70bJobFormPopups.test.tsx` (copy the JobModal mock block from
InstrumentPickPopup.test.tsx; mock `popupListService.loadPopupList` per collection with literal collection names; mock
`customerInstrumentService.subscribeToCustomerInstruments`). Write it before the code, run it, record the failure. At least:
 1 Pure: `contactChoices` / `emailChoices` (customer record + jobs with the SAME customer code only; another customer's
   values never offered; jobs with empty code ignored; trimmed, one per spelling ignoring case, A–Z).
 2 Pure: `emailForContact` = customerEmail of the NEWEST job whose contact matches (ignoring case / outer spaces) and has
   an email; else the record's email when the record's contact matches; else ''.
 3 Pure: `lastPartQuery` / `replaceLastPart` (Accessories rule, see "Planner design"), incl. empty box, trailing ", ",
   no comma at all, and a picked value that is joined with ", " and contains no line break.
 4 Card: Unit "k" → option "kN" (from unitList); pick → box "kN". Same in Table view (placeholder "—" of the Unit column).
 5 Card + Table: Accessories box "Load cell 10 kN, Cab" → option "Cable 5 m"; pick → "Load cell 10 kN, Cable 5 m".
   Table Accessories is still a single-line input.
 6 Card + Table: Location "lab" → a Location of this customer's instruments (stored AND job-only); register read only
   after a Location box is focused; another customer's Location not offered.
 7 SoC requirements: focus the EMPTY box → every socRequirementList entry shown (multi-line entry keeps its break);
   type → filtered; pick → box = that text. Same for Decision rule.
 8 Contact Person "so" → this customer's contact from an earlier job; pick with Email empty → Email filled from that job;
   pick with Email already typed → Email unchanged.
 9 No customer code → no Contact / Email / Location pop-up.
10 A value in no list is saved exactly as typed (save payload checked).
11 All lists fail to load → no list, no alert, the job still saves.

## Task 3 — Build (targeted edits only)
- `SuggestInput.tsx`: add OPTIONAL props, all default to today's behaviour so the three instrument forms are unchanged:
  `placeholder`, `required`, `type` ('text' | 'email'), `multiline` + `rows` (renders a textarea), `showAllWhenEmpty`
  (focus on an empty box opens the whole list), `pickMode` ('replace' default | 'appendComma'), `onFocus`, `onPicked(value)`
  (called after a pick). Multi-line names in the list keep their breaks (`whitespace-pre-line`). No keyboard navigation.
- NEW `src/utils/jobFieldSuggest.ts` (pure): `contactChoices`, `emailChoices`, `emailForContact`, `lastPartQuery`,
  `replaceLastPart` as Task 2.
- NEW `src/hooks/useJobPopupNames.ts`: loads the 4 `JOB_POPUP_LISTS` once on mount, pattern of useInstrumentPopupNames.
- `JobModal.tsx`: replace ONLY the 10 boxes named in "Context" (Contact, Email, SoC, Decision rule; Card Unit / Accessories /
  Location; Table Unit / Location / Accessories) with `SuggestInput`, keeping value, onChange, classes, placeholder,
  `required`, `type`, rows. Card Accessories stays a textarea (`multiline rows={2}`, same classes); Table Accessories stays a
  single-line input. Both use `pickMode="appendComma"`.
  Location source: a NEW register subscription (same `subscribeToCustomerInstruments`) started the first time a Location box
  is focused while `searchCustomerCode` is set; unsubscribed on close / customer change. Do NOT change the picker's
  subscription :1395-1420 (test 11). Locations = `locationChoices(instrumentChoices(previousJobs ?? [], code, those
  instruments, new Date()))`.
  Contact / Email: from `customers` (record with that code) + `previousJobs` with that code. Contact `onPicked` → if
  `form.customerEmail.trim() === ''` set it to `emailForContact(...)` (when non-empty).
  Do not change saving, validation, prefill or anything else.

## Task 4 — Run
New file, every JobModal test file (unchanged), 68G and 70A test files (unchanged), full suite, `npx.cmd tsc --noEmit`,
`npm.cmd run build`.

## Task 5 — Report and files
Write docs/PHASE_70B_RESULT.md: pre-work output; Task 1 table + grep; new test failing first then passing; each existing
test file before / after counts; full suite files / tests / exit before and after; tsc and build exit codes; files changed
with line ranges; `git status --short` vs scratch; anything in this prompt found wrong; NOT verified (browser, phone width).
In docs/PHASE_70A_STATUS.md: 70B row State → "built, not verified — see docs/PHASE_70B_RESULT.md". Nothing else; do not
rename or move any docs file.

## Constraints
  - Touch ONLY: SuggestInput.tsx, JobModal.tsx (the 10 boxes + the hook / Location subscription / Contact-Email wiring),
    the 2 new src files, the new test file, docs/PHASE_70B_RESULT.md, docs/PHASE_70A_STATUS.md (as stated). Anything else,
    stop and ask.
  - Do NOT edit ServiceRequestModal.tsx, the instrument forms, popupLists.ts, popupListService.ts, PopupListTab.tsx,
    customerInstrumentService.ts, instrumentPick.ts, instrumentFieldSuggest.ts, firestore.rules.
  - Do NOT add pop-ups to Manufacturer / Model / Methods in Table view, to Phone, or to any other field.
  - Do NOT touch the PDF renderer or templates (pdfTemplateRenderer.ts, pdf-renderers/, pdf-template-builder/).
  - Pop-ups never write to any list and never change saved data on their own; no "add to list" from the form.
  - Do NOT modify existing tests. If one fails after your change, STOP and explain.
  - Do NOT add dependencies. Do NOT deploy. Do NOT commit. Do NOT write to Firestore. Do NOT delete any file.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
RESULT shows pre-work correct, the new test failing first then passing, every existing test file unchanged and green, suite
+1 file, tsc and build exit 0, only the allowed files changed. Then the owner, signed in, opens a job of a customer picked from
the customer list:
1. Card view — Unit: type part of a unit → list from Settings → Pop-up Lists → Unit; click → fills the box.
2. Card view — Accessories: with one accessory already in the box, type ", " and part of another → pick → the box reads
   "<first>, <picked>" on one line; the first part unchanged.
3. Card view — Location: type part of a location → this customer's instrument locations only.
4. Steps 1–3 also work in Table view.
5. SoC = Required → click the empty SoC requirements box → the whole list; pick → the text fills in with its lines. Same for
   Decision rule.
6. Clear Email, type part of a contact name → this customer's contacts only; pick → Email fills from that earlier job.
   With Email already filled, picking a contact does not change it.
7. Type a value in no list and save → saved exactly as typed.
8. A job without a picked customer: Contact, Email, Location show no pop-up.
