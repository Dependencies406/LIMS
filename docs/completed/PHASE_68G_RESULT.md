# Phase 68G — Pop-ups in the three instrument forms — RESULT

Built 2026-11-04 by Claude Code (Opus 5.5) in `C:\Users\seela\Desktop\LIMS-New`, branch `feature/trace-ui`.
Nothing committed, nothing deployed. One finding (§9) was ruled by the owner (A: one `vi.mock` block in the 68E test) and applied.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch            → * feature/trace-ui (also: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
                         feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list     → C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]   (one worktree only)
git status --short    → 207 lines, saved to the session scratchpad as status_before.txt before any edit
node.exe processes    → 35904 "C:\Program Files\nodejs\node.exe" ".../npm-cli.js" run dev
                         2364  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
                         the rest: @modelcontextprotocol/server-pdf (npx cache) — not the app
```
Dev server (vite) runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from `LIMS-New-Backup`.

## 2. Task 1 — Gate

| Fact in "Context" | Real file:line | Match |
|---|---|---|
| `filterMasterListByQuery(names, query, max = 25)` trim/lower/includes, empty → [], first 25, not exported | `JobModal.tsx:113-117` (plain `function`) | yes |
| Manufacturer combo: `relative` wrapper with `data-jobitem-mfg-combo`, plain text input `autoComplete="off"`, onFocus opens only if non-empty, list only when open + matches + non-empty, `ul role=listbox` classes, `li role=option` › `button type=button onMouseDown preventDefault` | `JobModal.tsx:3214-3252` (label :3209; prompt said :3214-3248 — the block ends 4 lines later) | yes (line range drift only) |
| Opens on typing when non-empty | `handleManufacturerFieldChange` `JobModal.tsx:1219-1222` | yes |
| Outside click: document `mousedown` + `closest('[data-...-combo]')` | `JobModal.tsx:354-363` | yes |
| `POPUP_LISTS` field → collection (6 lists) | `popupLists.ts:36-43` | yes |
| `loadPopupList(collectionName)` → `{id,name,...}[]` sorted, throws on read failure | `popupListService.ts:32-45` | yes |
| `INSTRUMENT_FIELDS` (10, with labels) | `customerInstrumentList.ts:50-61` | yes |
| `InstrumentListItem.display` | interface `customerInstrumentList.ts:75-95`, `display` :79 | yes |
| Form 1 `RegisterInstrumentModal.tsx` 150 lines; `items` prop :18; grid :105-123; input :112-120; label `htmlFor` :108 | same | yes |
| `CustomerDetailPage.tsx:137-140` builds the list → `items={instrumentItems}` :355 | same | yes |
| Form 2 `InstrumentPickPopup.tsx` 278 lines; `items` :23-24; register grid :219-235; input :225-233 | same | yes |
| `instrumentChoices` → `JobModal.tsx:1422-1425` → `items` :1856; `instrumentPick.ts:32-43` | same | yes |
| Form 3 `CustomerInstrumentPage.tsx` 519 lines; `item` memo :103-106; Edit grid :266-281; input :272-279 in a wrapping `<label>`; Serial No. readOnly + disabled | same (grid closes at :281) | yes |
| 68E test: no mock of `services/firebase` / `popupListService`; 10 textboxes :242-243; labels :222 | same | yes — but see §9 |
| InstrumentPickPopup test mocks `services/firebase` :35-44 without `getDocs`, `collection`, `query`; labels :316 | same | yes |
| Rules: 4 new lists read = signed-in; manufacturerList / modelList read = anyone | `firestore.rules:584-620` (local file) | yes |

Grep for tests rendering the three forms (`src/**/*.test.*`):
- `src/components/__tests__/InstrumentPickPopup.test.tsx` — InstrumentPickPopup
- `src/components/__tests__/phase68eCustomerRegister.test.tsx` — RegisterInstrumentModal (and via CustomerDetailPage)
- **No test renders `CustomerInstrumentPage`** (confirmed). The new 68G test file now does (§5).

Baseline:
- The two test files alone: **2 files / 31 tests passed** (68E 15, InstrumentPickPopup 16).
- Full suite `npx.cmd vitest run --testTimeout=30000`: **273 files / 4872 tests passed, exit 0** (no RPC timeout this run;
  68F's exit 1 did not recur). Note: the run started 15:58:45 and ended 16:02:43; my first source edits were written in its last
  ~minute. The two files that render the forms had already passed alone before any edit.

No fact was wrong and no baseline test failed → went on.

## 3. Task 2 — new test failing first

`npx.cmd vitest run src/components/__tests__/phase68gInstrumentFormPopups.test.tsx` before any source file existed:
```
Failed to resolve import "../../utils/instrumentFieldSuggest" ... Does the file exist?
 Test Files  1 failed (1)
      Tests  no tests
EXIT=1
```
After the build: **13/13 passed** (§5).

## 4. What was built

- **`src/utils/instrumentFieldSuggest.ts`** (new, 65 lines, pure)
  - `SUGGEST_LIST_FIELD` — built from `POPUP_LISTS` (`field → collection`); no collection name typed. `location`, `dossierNo`,
    `serialNumber`, `assetTag` are absent.
  - `LOCATION_FIELD = 'location'` (R38).
  - `locationChoices(items)` — distinct `display.location`, trimmed, empties dropped, first spelling per `trim().toLowerCase()`,
    sorted `localeCompare`.
  - `filterSuggestions(names, query, max = 25)` — copy of JobModal `filterMasterListByQuery` (JobModal not touched).
  - `suggestionsFor(field, names, locations)` — list names / the Locations / `[]` (one shared empty array).
- **`src/hooks/useInstrumentPopupNames.ts`** (new, 43 lines) — `useInstrumentPopupNames(enabled)`: the first time `enabled` is
  true, calls `loadPopupList` once per list. Each list on its own: a rejection OR a synchronous throw (missing mocked export)
  → `[]` + `console.error`, no message in the form. Loads are not repeated when `enabled` goes false → true again (Form 2
  "Back to list" → register again). No state update after unmount.
- **`src/components/customers/SuggestInput.tsx`** (new, 89 lines) — plain `<input type="text" autoComplete="off">`, no `role`
  attribute; passes `id`, `className`, `value`, `disabled`, `readOnly`, `onChange(value)`; `suggestions` prop. Behaviour as the
  Job form combo: typing opens when non-empty (closes when emptied), focus opens only if non-empty, list = `filterSuggestions`,
  shown only when open AND matches AND non-empty; same `ul`/`li`/`button` markup and classes; pick on `onMouseDown` +
  `preventDefault` → `onChange(picked)` and close. No keyboard navigation, no Escape.
  Two deliberate differences, both small:
  1. Outside-click test uses the wrapper's `ref.contains(target)` instead of `closest('[data-…-combo]')`. With one shared
     attribute, a mousedown in ANOTHER pop-up box would count as "inside" and leave the first list open; the Job form avoids
     that by one attribute per field. Same effect as the Job form.
  2. The list is not shown while the box is `disabled` or `readOnly` (e.g. while saving), so a pick cannot change the form
     during a save.

## 5. Task 3 — wiring (targeted edits only)

All ten fields in each form use `<SuggestInput>` (choice reported: fields without a pop-up get `suggestionsFor(...) = []`
rather than staying plain inputs, so the map stays one element). Same id, classes, value, disabled/readOnly and label structure.
Saving, validation, messages and prefill unchanged.

| Form | File : lines changed | Hook enabled | Location source |
|---|---|---|---|
| 1 customer page "+ Register instrument" | `RegisterInstrumentModal.tsx` :1 (`useMemo` import), :13-15 (imports), :54-56 (hook + locations), :118-125 (input → SuggestInput) | `true` (the modal is only mounted when open) | `locationChoices(items)` (prop = `buildInstrumentList` items of this customer) |
| 2 Job form "+ Register new instrument" | `InstrumentPickPopup.tsx` :17-19 (imports), :81-83 (hook + locations), :231-238 (input → SuggestInput). The pick search box is unchanged. | `form !== null` (register form shown) | `locationChoices(items)` (prop = `instrumentChoices`) |
| 3 instrument page Edit | `CustomerInstrumentPage.tsx` :34-36 (imports), :106-117 (memo split + hook + locations), :283-290 (input → SuggestInput) | `form !== null` | `locationChoices(customerItems)` |

Form 3 memo split: `customerItems = buildInstrumentList(customerCode, buildEquipmentRows(jobs, new Date()), instruments).items`
(deps `jobs, instruments, customerCode`), then `item = customerItems.find(i => i.serialKey === serialKey) ?? null`
(deps `customerItems, serialKey`) — the same result as before. The hook is called above the page's early returns.
Serial No. stays readOnly + disabled; it gets `[]` and SuggestInput never shows a list for a readOnly/disabled box.
Form 3 side effect: its ten inputs now carry `autoComplete="off"` (they had none). This stops the browser's own autofill list
from covering the pop-up.

Files touched (all were already untracked `??` before this phase, so there is no git diff for the three forms):
- new: `src/utils/instrumentFieldSuggest.ts`, `src/hooks/useInstrumentPopupNames.ts`, `src/components/customers/SuggestInput.tsx`,
  `src/components/__tests__/phase68gInstrumentFormPopups.test.tsx`, `docs/PHASE_68G_RESULT.md`
- edited: the three forms above, `docs/PHASE_68F_STATUS.md`

## 6. Task 4 — tests

New file `src/components/__tests__/phase68gInstrumentFormPopups.test.tsx` (13 tests; `loadPopupList` mocked per collection with
literal collection names, so a field wired to the wrong list fails):
1. filterSuggestions: "ins" → Instron + MTS Instruments; " INS " same; "" and "   " → []; 30 names → 25; `max` honoured.
2. locationChoices: "Lab 2" / "lab 2 " → one; empties dropped; sorted; via `buildInstrumentList`: a job-only serial's Location is
   its NEWEST job's ("New Bay", not "Old Bay") and a stored instrument's Location is included (R40).
3. `SUGGEST_LIST_FIELD` has no dossierNo / serialNumber / assetTag / location and maps the six fields to the six collections;
   `suggestionsFor` returns [] for the three no-pop-up fields.
4. RegisterInstrumentModal: Manufacturer "ins" → options Instron, MTS Instruments; mousedown Instron → box = "Instron", list gone.
5. Name, Manufacturer, Model, Type, Software name, Software version typed "alpha" → exactly that list's own "Alpha …" name;
   an outside mousedown closes each list.
5b. Dossier No., Serial No., Asset Tag/ID → no list.
6. Location "lab" → "Lab 2" (stored) and "Lab North" (job-only); another customer's "Lab Other" not offered; pick fills.
7. "Instr" typed with Instron offered and not picked → saved exactly as typed (`saveCustomerInstrument` args checked in full).
8. Every list fails (five reject, one throws synchronously) → 6 console.error, no list, no alert, Save still saves typed values.
9. InstrumentPickPopup: nothing loaded and no pop-up on the pick search box; after "+ Register new instrument" Model "59" →
   5982 picked; Location "bay" → the item's Location.
10. Still exactly 10 `textbox` roles, also with a list open.
11. CustomerInstrumentPage Edit: lists load; Location "store" offers the customer's OTHER instrument's Location (proves the full
    list is kept after the memo split); Manufacturer "zw" → Zwick; Serial No. disabled + readOnly.
11b. CustomerInstrumentPage: no list loaded before Edit.

Results:

| Run | Before | After |
|---|---|---|
| new 68G file | 1 failed (import not found), no tests | **13/13 passed** |
| `phase68eCustomerRegister.test.tsx` (unedited) | 15/15 | **15/15** |
| `InstrumentPickPopup.test.tsx` (unedited) | 16/16 | **16/16** (24 expected `console.error` lines: its firebase mock has no `getDocs`) |
| full suite `npx.cmd vitest run --testTimeout=30000` | 273 files / 4872 tests, exit 0 | **274 files / 4885 tests, exit 0** (+1 file / +13 tests), no failing test |
| `npx.cmd tsc --noEmit` | — | **exit 0** |
| `npm.cmd run build` | — | **exit 0** (`✓ 1049 modules transformed`, `✓ built in 26.55s`) |

## 7. git status compared with the scratch file

`diff status_before.txt status_after.txt` (both `git status --short`) — only five new lines:
```
> ?? docs/PHASE_68G_RESULT.md
> ?? src/components/__tests__/phase68gInstrumentFormPopups.test.tsx
> ?? src/components/customers/SuggestInput.tsx
> ?? src/hooks/useInstrumentPopupNames.ts
> ?? src/utils/instrumentFieldSuggest.ts
```
The three forms and `docs/PHASE_68F_STATUS.md` were already untracked (`??`) before this phase, so they show no new line.
No other file changed status. JobModal, popupLists, popupListService, customerInstrumentList, instrumentPick, rules and the
existing tests were not touched.

## 8. Things in the prompt found wrong or imprecise

- JobModal combo block is `:3214-3252`, not `:3214-3248` (content as described).
- Baseline expectation "exit 1 from the known RPC timeout": this run exited 0 (same counts).
- The prompt's facts about the 68E test are true, but their consequence was not foreseen — §9.

## 9. FINDING — the unedited 68E test now calls the real production Firestore (needs a ruling)

`phase68eCustomerRegister.test.tsx` mocks neither `services/firebase` nor `popupListService`. Form 1's hook is enabled at
once (as the prompt says), so every time that test mounts `RegisterInstrumentModal`, the real `loadPopupList` runs against the
real Firebase app built from `src/config/firebase.ts` — project **`scs-lims` (production)**, not signed in.

Verified with a temporary `console.log` in the hook (removed afterwards; `grep -rn 68G-DEBUG src` → nothing left):
68E alone → **54 real `loadPopupList` calls** (9 modal mounts × 6 lists), **0 settled** before the test file ended; test file
15/15 passed. Not verified: whether the requests left the machine before the test worker closed. If they do, they are
anonymous READS only: `manufacturerList` / `modelList` would return production names (rules allow anyone to read), the other
four would be refused (signed-in only). Nothing is written. The test cannot be affected by those names in its current
assertions (it types full values and finds buttons by exact name), but a unit test that depends on, or talks to, production
is not what any earlier phase allowed.

I did not work around it (prompt: do not add mocks to existing tests). Options for the planner/owner:
- **A (recommended)** Allow one added block in `phase68eCustomerRegister.test.tsx`:
  `vi.mock('../../services/popupListService', () => ({ loadPopupList: vi.fn(async () => []) }));` — no assertion changes.
- B Accept as is (anonymous reads from the test run; the test stays green).
- C Something structural (e.g. the page passes the names into the modal) — touches `CustomerDetailPage.tsx`, outside this
  phase's allowed files.

**Owner ruling (2026-11-04): A.** Added to `src/components/__tests__/phase68eCustomerRegister.test.tsx` (after the
`customerInstrumentService` mock, :52-55; no assertion changed):
```ts
// Phase 68G ruling A: the Register form loads the Pop-up Lists; keep this test off the real Firestore.
vi.mock('../../services/popupListService', () => ({
  loadPopupList: vi.fn(async () => []),
}));
```
Re-checked with the same temporary log (removed again; `68G-DEBUG` not in the hook): 68E alone → 54 calls, **54 settled
at once with 0 names** (before: 0 settled), 0 errors, 15/15 passed. After the ruling:
- full suite: **274 files / 4885 tests passed**, exit 1 from the known `[vitest-worker]: Timeout calling "onTaskUpdate"`
  RPC timeout only (1 unhandled error, no failing test — as in 68F's baseline)
- `npx.cmd tsc --noEmit` exit 0; `npm.cmd run build` exit 0
- `git status --short`: the 68E test was already untracked (`??`), so no new line.

The InstrumentPickPopup test is not affected: its `services/firebase` mock has no `getDocs`, so each load throws, gives [] and
logs `console.error` (24 lines in its stderr — expected, as the prompt foresaw).

## 10. Not verified

- No browser check (owner Done-when 1–6 need a signed-in session and real lists).
- Phone width: the list is `absolute w-full` under the box, as in the Job form; inside the register modal (`max-h-[90vh]
  overflow-y-auto`) a list on the bottom row may need the modal scrolled to be seen — not checked on a device.
- Form 3: the list sits inside the field's `<label>`, so while open the label's text also contains the offered names (labels
  still start with the field name). Not a visible change; screen readers may read the names with the label.
- Deployed rules were not checked; the local `firestore.rules` has the read rules listed in §2.
