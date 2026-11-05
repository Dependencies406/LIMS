# Phase 70B — Pop-ups in the Job form (7 fields) — RESULT

Built 2026-11-05 in `C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`. Not committed, not deployed. No Firestore writes.
Browser checks NOT done (see §9).

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch` → `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list` → one worktree: `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]`.
- `git status --short` → 217 lines (dirty tree, as expected); saved to the session scratchpad as `status_before.txt` before any edit.
- node processes: dev server `npm run dev` (PID 28796) → `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`
  (PID 13160). The other node processes are the PDF MCP server (`@modelcontextprotocol/server-pdf`), not the app.
  Nothing runs from `LIMS-New-Backup` (the folder exists inside the project; no process path names it).
- `netstat -ano | grep ":5173"` → no line (the vite process path is what was checked).

## 2. Task 1 — Gate

### 2.1 Facts in "Context"

| Fact | Found at | Match |
|---|---|---|
| `customers: Customer[]` prop :44 | JobModal.tsx:44 | yes |
| `itemsViewMode` 'card' \| 'table' :423, branch :2997 | :423, :2997 | yes |
| Master lists load once :327-352 (Promise.all, failure → []) | :327-352 | yes |
| Outside-click effect :354-363 | :354-363 | yes |
| `applyCustomerFromRecord` :918-929 fills email / contact | :918-929 | yes |
| `handleChange` :804; `handleEquipmentChange` :1182 functional update | :804, :1182-1193 | yes |
| `previousJobs` :1316-1345, `searchCustomerCode` :1320, auto-load :1347-1351 | :1316, :1320, :1322-1345, :1347-1351 | yes |
| `getAllJobs` drops deleted (`jobService.ts:157`), ordered `createdAt desc` (:142) | filter :157; `orderBy('createdAt','desc')` is at **:141** | yes (line :141, not :142) |
| Picker register subscription only while open :1395-1420 | :1396-1420 | yes |
| `instrumentPickItems` :1422-1425 | :1422-1425 | yes |
| `tci` :1783 | :1783 | yes |
| Contact Person :2748 (`required`, "Enter contact person name") | `<input` :2746, value :2748, `required` :2752 | yes |
| Email :2783 (`type="email"`, "Email address") | `<input` :2781, type :2782, value :2783 | yes |
| SoC textarea :2916, Decision rule textarea :2927, inside `=== 'Required'` | `<textarea` :2915/:2926, values :2916/:2927, condition :2909 | yes |
| Card Manufacturer combo :3214-3252 | :3214-3252 | yes |
| Card Accessories textarea :3343 (rows 2, resize-y, "Accessories") | `<textarea` :3342, value :3343 | yes |
| Card Unit :3392 ("Unit"); Card Location :3456 ("Location") | value :3392 / :3456 | yes |
| Table Unit :3586 ("—"), Location :3592, Accessories :3622, all `className={tci}` | :3586, :3592, :3622 | yes — but see note A |
| SuggestInput.tsx 89 lines; props id, className, value, disabled, readOnly, onChange, suggestions; `<input type="text">`; no placeholder; own-ref outside click; hidden when disabled/readOnly | 89 lines, as stated | yes |
| `locationChoices` :34, `filterSuggestions(names, query, max = 25)` :54 | :34, :54 | yes |
| `instrumentPick.ts:32-43` `instrumentChoices(jobs, customerCode, instruments, today)` | :32-43 | yes |
| `popupLists.ts` `JobPopupListKey` :83, `JOB_POPUP_LISTS` :97 (4 collections) | :83, :97-102 | yes |
| "`popupListService.loadPopupList(collection)` throws on failure" | `loadPopupList` is a **named export** of `popupListService.ts:32`; there is no `popupListService` object | wording only — see note B |
| `useInstrumentPopupNames.ts` = load pattern (failure → [] + console.error) | as stated | yes |
| `customerInstrumentService.ts:68` `subscribeToCustomerInstruments(code, onList, onError)`; no one-shot read | :68 | yes |
| InstrumentPickPopup test 11 :495-534; `not.toHaveBeenCalled()` :514; unsubscribe once :525; placeholder reads :466 | as stated | yes |
| JobModal tests mock `services/firebase` without `getDocs` / `collection` | phase48c/49c/50h3, CertificateNumberGenerateControl, ItemSearchPopup, InstrumentPickPopup, JobAssignmentModal: none has them | yes |
| No rules change needed | not changed | yes |

Note A — Table view: the Resolution column (:3583) also has placeholder "—", so "placeholder '—' of the Unit column" is not unique.
In each table row, Unit is the SECOND "—" box. The new test uses `getAllByPlaceholderText('—')[1]`.
Note B — wording only; the call is `loadPopupList(collection)`. I treated neither A nor B as a wrong fact that blocks the phase.

### 2.2 Test files that render JobModal, and what they query

| File | Renders JobModal | Placeholder / text / role queries relevant to 70B |
|---|---|---|
| InstrumentPickPopup.test.tsx | 3 renders (tests 10, 11, 11b) | `inputValue('Location')` (Table, :531, :556, :561), 'Type…', 'Manufacturer', 'Model', 'S/N', 'Tag', 'Remark'; `mockSubscribe` call counts |
| ItemSearchPopup.test.tsx | `renderJob` | `inputValue('Location')` :430, `inputValue('Accessories')` :431 (Table), others not in scope; `getByRole('listbox')` :373 (customer combo — one listbox must be open) |
| JobAssignmentModal.test.tsx | `renderJobModal` | `findByRole('option', { name: /Ann Smith/ })` (assignment modal, not the Job form boxes); save payload via `txUpdate` |
| JobModal.phase48c.test.tsx | yes | none of the listed placeholders |
| JobModal.phase49c.test.tsx | yes | none of the listed placeholders |
| JobModal.phase50h3.test.tsx | yes | none of the listed placeholders |
| JobModalCertificateNumberGenerateControl.test.tsx | yes | 'Certificate number' / 'Cert. no.' only |

None queries "Unit", "—", "Enter contact person name" or "Email address", and none counts textbox roles.

### 2.3 Baseline

| Run | Files | Tests | Exit |
|---|---|---|---|
| 7 JobModal files + 68G + 70A | 9 passed | 99 passed | 0 |
| Full suite, run 1 (`npx.cmd vitest run --testTimeout=30000`) | 275 passed | 4895 passed | **1** — no failed test; 1 unhandled error `[vitest-worker]: Timeout calling "onTaskUpdate"` (worker RPC timeout) |
| Full suite, run 2 (same command, re-run to check) | 275 passed | 4895 passed | 0 |

Matches the 70A §11 figure (275 / 4895).

## 3. Task 2 — New test `src/components/__tests__/phase70bJobFormPopups.test.tsx` (16 tests)

1 contact/email choices · 2 emailForContact · 3 lastPartQuery/replaceLastPart · 4 Card Unit · 4b Table Unit · 5 Card Accessories
(still 2-row textarea) · 5b Table Accessories (still single-line input) · 6 Card Location (register read only after focus; stored +
job-only) · 6b Table Location (other customer's Location not offered) · 7 SoC (empty focus → whole list, line break kept,
`whitespace-pre-line`, type filters, pick replaces, multi-line pick) · 7b Decision rule · 8 Contact pick fills empty Email from the
newest job · 8b Email already typed stays; Email list only this customer's · 9 no customer code → no Contact/Email/Location pop-up,
no register read · 10 values in no list saved exactly as typed (txUpdate payload) · 11 all lists fail → no list, no alert, still saves.

Failing first:
- Run 1 (before any code): file failed — `Failed to resolve import "../../utils/jobFieldSuggest"`; no tests ran.
- Run 2 (after `jobFieldSuggest.ts` only, before SuggestInput / hook / JobModal): **13 failed | 3 passed (16)** — tests 1–3 passed,
  every JobModal test (4–11) failed.
- Run 3 (after the build): **16 passed (16)**, exit 0.

## 4. Task 3 — Build

- `SuggestInput.tsx` (now 137 lines): optional `placeholder`, `required`, `type` ('text' default | 'email'), `multiline` + `rows`
  (textarea), `showAllWhenEmpty`, `pickMode` ('replace' default | 'appendComma'), `onFocus`, `onPicked(value)` (the picked list entry).
  With none of them passed, behaviour is as 68G (same open/close rules, `<input type="text">`, no placeholder/required attribute).
  List buttons get `whitespace-pre-line` (class only, also in the instrument forms). No keyboard navigation.
- NEW `src/utils/jobFieldSuggest.ts` (139 lines): `contactChoices`, `emailChoices`, `emailForContact`, `lastPartQuery`, `replaceLastPart`.
  `replaceLastPart` turns line breaks inside the picked item into spaces (a pick never inserts a line break).
- NEW `src/hooks/useJobPopupNames.ts` (48 lines): loads the 4 `JOB_POPUP_LISTS` once on mount; failure → [] + console.error.
- `JobModal.tsx`:
  - :41-44 imports.
  - :1436-1500 hook call; Location register subscription (separate from the picker's, which is unchanged) — starts when a Location
    box is focused while a customer code is set, ends on close or when the code changes (a new code needs a new focus);
    `locationSuggestions` = `locationChoices(instrumentChoices(previousJobs ?? [], code, instruments, new Date()))`;
    contact / email suggestions; `onContactPicked` (sets Email only when it is empty, functional `setForm`).
  - Boxes replaced: Contact :2816-2824, Email :2852-2859, SoC :2987-2995, Decision rule :3001-3009, Card Accessories :3420-3429
    (`multiline rows={2}`, `appendComma`), Card Unit :3471-3477, Card Location :3535-3542, Table Unit :3668, Table Location :3674,
    Table Accessories :3704 (`appendComma`, single-line input). Values, onChange targets, classes, placeholders, `required`,
    `type="email"` and rows kept. Saving, validation and prefill not touched.

Behaviour notes (decided here, not by a ruling — owner may want to look):
- Accessories: the list opens only when there is text after the last comma. "Load cell 10 kN, " alone shows no list until a letter
  is typed (the planner's "Load cell 10 kN, " + pick case is covered by the pure function, not the screen).
- SoC / Decision rule: the empty-box list is the whole list (not cut at 25); a typed filter is cut at 25 as every other pop-up.
- The boxes now carry `autoComplete="off"` (the old Contact / Email / Unit / Location / Accessories / SoC boxes had none), so the
  browser's own autofill list does not cover the pop-up.
- The open job's own saved contact / email can appear in its own pop-up (it is one of the customer's jobs).

## 5. Task 4 — Runs after the change

| File | Before | After |
|---|---|---|
| InstrumentPickPopup.test.tsx | 16 ✓ | 16 ✓ |
| ItemSearchPopup.test.tsx | 23 ✓ | 23 ✓ |
| JobAssignmentModal.test.tsx | 15 ✓ | 15 ✓ |
| JobModal.phase48c.test.tsx | 10 ✓ | 10 ✓ |
| JobModal.phase49c.test.tsx | 4 ✓ | 4 ✓ |
| JobModal.phase50h3.test.tsx | 2 ✓ | 2 ✓ |
| JobModalCertificateNumberGenerateControl.test.tsx | 6 ✓ | 6 ✓ |
| phase68gInstrumentFormPopups.test.tsx | 13 ✓ | 13 ✓ |
| phase70aJobPopupLists.test.tsx | 10 ✓ | 10 ✓ |
| phase70bJobFormPopups.test.tsx (new) | — | 16 ✓ |

No existing test file was edited.

- Full suite: before 275 files / 4895 tests (exit 1 worker timeout, then exit 0 on re-run) → after **276 files / 4911 tests, exit 0**
  (+1 file, +16 tests).
- `npx.cmd tsc --noEmit` → exit 0, no output.
- `npm.cmd run build` → exit 0 (1051 modules transformed, built in 47.62s).

## 6. Files changed

| File | Change |
|---|---|
| `src/components/customers/SuggestInput.tsx` | optional props (was untracked before this phase — 68G work; still untracked) |
| `src/components/JobModal.tsx` | ranges in §4 |
| `src/utils/jobFieldSuggest.ts` | NEW |
| `src/hooks/useJobPopupNames.ts` | NEW |
| `src/components/__tests__/phase70bJobFormPopups.test.tsx` | NEW |
| `docs/PHASE_70B_RESULT.md` | NEW (this file) |
| `docs/PHASE_70A_STATUS.md` | 70B row State only |

`git status --short` vs the scratch copy taken before editing: the only new lines are the three new src files
(`?? src/components/__tests__/phase70bJobFormPopups.test.tsx`, `?? src/hooks/useJobPopupNames.ts`, `?? src/utils/jobFieldSuggest.ts`);
JobModal.tsx was already ` M` and SuggestInput.tsx already untracked. (The two docs files are added after that comparison.)
Nothing deleted, nothing committed, nothing deployed.

## 7. Errors found in the prompt

1. `getAllJobs` orders by `createdAt desc` at `jobService.ts:141`, not :142.
2. "`popupListService.loadPopupList(collection)`" — there is no `popupListService` object; `loadPopupList` is a named export.
3. Table "Unit :3586 (placeholder '—')" is true, but Resolution (:3583) has the same placeholder; a test must take the 2nd "—".
4. Done-when / planner example "Load cell 10 kN, " + pick: on screen the list does not open with nothing after the comma (§4).
5. Context line numbers for Contact / Email / SoC / Decision / Card Accessories point at the `value=` line, not the opening tag
   (opening tags at :2746, :2781, :2915, :2926, :3342). Not wrong, noted for the next prompt.

## 8. Risks

- Table view sits in `overflow-x-auto` (JobModal :3528 before the change). A pop-up in a Table cell may be clipped or make the table
  scroll inside its box, mainly on the last rows. Not checked in a browser.

## 9. NOT verified

- No browser check (the app needs the owner's sign-in): the 8 Done-when checks, look of the pop-ups in Card and Table view,
  Table clipping (§8), phone width, real Firestore lists, real register read on Location focus.
