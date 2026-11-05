# Phase 68F — Pop-up Lists module in Settings: RESULT

Built 2026-11-04 by Claude Code (Opus 5.5). **Not committed, not deployed, no browser check, no real Firestore write.**

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch            → * feature/trace-ui   (others: feature/analysis-module, feature/calculation-trace,
                         feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
                         recovery/20251128-115142)
git worktree list     → C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]   (one worktree only)
node processes        → 35904 "C:\Program Files\nodejs\node.exe" ...npm-cli.js run dev
                        2364  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
                        5104/23824/28048/38616 + 40864/29408/40064/39484: @modelcontextprotocol/server-pdf (npx cache), not the app
```
- The dev server (vite) runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from `LIMS-New-Backup`.
- Branch is `feature/trace-ui` as expected. Work done only in `C:\Users\seela\Desktop\LIMS-New`.
- `git status --short` saved to a scratch file before any edit (199 lines) and compared at the end (§7).

## 2. Task 1 — Gate

### 2.1 Facts in "Context" → real file:line

| Fact (prompt) | Real file:line | Match |
|---|---|---|
| SettingsPage `showMasterLists` state :127 | `src/pages/SettingsPage.tsx:127` | yes |
| Modal rendered :376-379 | `:376-379` (before this phase) | yes |
| No `setShowMasterLists(true)`; only `setShow…(true)` at :188 :199 :217 :226 :244 :254 :270 :299 | grep: exactly those 8 lines; `setShowMasterLists` only at :127 and :378 (`false`) | yes |
| "Data & Equipment" section :259-312 | comment :259, `<SectionHeader>` :261, `</section>` :312 | yes |
| Card example :292-300 | Unit Conversions card :292-300 (title :297) | yes |
| App.tsx :142-149 Settings route in `<AdminRoute>` | `src/App.tsx:142-149`; `AdminRoute` :57 uses `isAdmin` | yes |
| MasterListsManagementModal 120 lines; type :6; heading :36; subtitle :37-39; tab buttons :42-91; bodies :104-116 | all as stated | yes |
| Manufacturer/ModelListSettingsModal 288 lines each, identical apart from names; only importer MasterListsManagementModal :3-4 | `wc -l` 288/288; `diff` after replacing the name = no difference; importers grep = :3, :4 only | yes |
| manufacturerListService 155 lines; collection :4; item :6-11; load :16-38; add :43-68; update :73-99; delete :104-112; getManufacturerNames :117; imports :1-2 | all as stated | yes |
| modelListService same shape, collection 'modelList' :4 | `diff` after name replace = no difference; :4 `'modelList'` | yes |
| Readers: JobModal :327-346; ServiceRequestModal :8-9, :288-289 | JobModal `useEffect` :327 loading `getManufacturerNames/getModelNames` :332-333; SRM imports :8-9, calls :288-289 | yes |
| customerInstrumentService :91 `subscribeToAllCustomerInstruments(callback, onError)` | `:91` | yes |
| customerInstrumentList :19-31 `InstrumentFields` (10 fields) | `:19-31` | yes |
| customerEquipmentHistory :20-45 row; manufacturer :34, model :35, equipmentName :32; builder :148 | all as stated | yes |
| CustomersPage :29-30 `useJobs()` → `buildEquipmentRows(jobs, new Date())` | `:29-30` | yes |
| AuthContext :18 `currentUser: User \| null`, :22 `isAdmin` | `:18`, `:22` | yes |
| SettingsPage.phase48g.test :40 mocks the modal; asserts card titles by text :58-66 | `:40`; `:58`, `:60`, `:66` | yes |
| firestore.rules admin check: no shared helper, inline `get(...users/$(request.auth.uid)).data.role == 'admin'` | No top-level helper. Several blocks define their own local helper (`getUserRole()` :9 :182 :739 :799 :1001, `callerRole()`, `isAdminCaller()`); many blocks use the inline expression (e.g. `reference_standards` :290-295) | yes (local helpers exist, none shared) |

### 2.2 firestore.rules — manufacturerList / modelList, wildcard

```
583    // Manufacturer List collection - allow public read for autocomplete
584    match /manufacturerList/{manufacturerId} {
585      allow read: if true; // Public read for autocomplete
586      allow write: if request.auth != null;
587    }
588
589    // Model List collection - allow public read for autocomplete
590    match /modelList/{modelId} {
591      allow read: if true; // Public read for autocomplete
592      allow write: if request.auth != null;
593    }
```
- Who may read: **anyone, even signed out** (`if true`). Who may write (create/update/delete): **any signed-in user**,
  not only Admin. Not changed (prompt: do not change these blocks).
- Wildcard: the only `{document=**}` match is the default rule at the end (`allow read, write: if false;`, was :1077,
  now :1116). It denies; no wildcard allows writes to unnamed collections. → no blocker.
- `calibrationMethodList` (:635-637 now): `allow read, write: if request.auth != null;`.
- Document shape: the only code that writes `manufacturerList` / `modelList` is `addManufacturerItem` / `updateManufacturerItem`
  (and the model twins): `{ name, createdAt, updatedAt }` and `{ name, updatedAt }`. grep over the repo (src, scripts,
  functions) finds no other writer. **Not verified against real Firestore data** (no Firestore read in this phase).
  → no blocker found.

### 2.3 Answers
- `currentUser` has `uid`: **yes** — `User` in `src/types/index.ts:47-48` (`uid: string`).
- `setDoc` exported from `src/services/firebase.ts`: **yes** (export block, `setDoc` at :76). Not used by this phase.
- `useJobs()` inside the modal: it only needs `useAuth()` (`src/hooks/useJobs.tsx:11`); `AuthProvider` wraps the whole app
  (`src/App.tsx:192-200`). → no blocker.

### 2.4 Baseline
- `SettingsPage.phase48g.test.tsx` alone: **1 file / 2 tests passed**.
- Full suite (`npx.cmd vitest run --testTimeout=30000`): **272 files / 4863 tests passed, exit 1** — "Errors 1 error":
  `[vitest-worker]: Timeout calling "onTaskUpdate"` (the known RPC timeout; no failing test). Matches 68E RESULT (272 / 4863).
  Note: I ran the single new test file alongside it, which added load.

## 3. Tests — failed first, then passed

New file `src/components/__tests__/phase68fPopupLists.test.tsx` (208 lines, 9 tests, numbered as in the prompt).

- **Before the code** (run alone): `1 failed` — `Failed to resolve import "../../services/popupLists"` (module did not exist);
  no tests ran. Exit 1.
- **After the code** (with SettingsPage.phase48g): `2 passed (2)`, `11 passed (11)`: phase68fPopupLists 9/9,
  SettingsPage.phase48g 2/2.

## 4. Suite, tsc, build

| Check | Before | After |
|---|---|---|
| SettingsPage.phase48g.test.tsx | 2/2 passed | 2/2 passed |
| Full suite (files / tests / exit) | 272 / 4863 / exit 1 (RPC timeout only) | **273 / 4872 / exit 1** (+1 file / +9 tests); all passed; "Errors 1 error" = the same `Timeout calling "onTaskUpdate"` RPC timeout, no failing test. Run alone (after tsc and build) |
| `npx.cmd tsc --noEmit` | — | exit 0 |
| `npm.cmd run build` | — | exit 0 (built in 40.83 s) |

## 5. Files changed

| File | Change | Lines |
|---|---|---|
| `src/services/popupLists.ts` | **new** — `POPUP_LISTS`, `getPopupList`, `popupCandidates`, `popupValueKey`, `findUnlistedValues` (pure) | 1-111 |
| `src/services/popupListService.ts` | **new** — `loadPopupList`, `addPopupItem`, `updatePopupItem`, `deletePopupItem`, `loadHiddenValues`, `hidePopupValue` | 1-117 |
| `src/components/PopupListTab.tsx` | **new** — list part (add / edit / delete) + "Found in Register — not in list" with Add to list / Hide | 1-410 |
| `src/components/MasterListsManagementModal.tsx` | rewritten — heading "Pop-up Lists", new subtitle, 7 tabs, register subscriptions | 1-147 (was 1-120) |
| `src/pages/SettingsPage.tsx` | one new `SettingsCard` "Pop-up Lists" in "Data & Equipment", after Unit Conversions | +301-309 |
| `src/components/__tests__/phase68fPopupLists.test.tsx` | **new** | 1-208 |
| `firestore.rules` | 5 new blocks after `modelList` | +594-633 |
| `docs/PHASE_68F_RESULT.md` | **new** (this file) | |
| `docs/PHASE_68E_STATUS.md` | 68F row; R32–R39 heading; open request 6 marked | as stated |

Not edited (checked): manufacturerListService.ts, modelListService.ts, CalibrationMethodListSettingsModal.tsx,
ManufacturerListSettingsModal.tsx, ModelListSettingsModal.tsx, JobModal.tsx, ServiceRequestModal.tsx,
CustomerInstrumentPage.tsx, InstrumentPickPopup.tsx, RegisterInstrumentModal.tsx, customerEquipmentHistory.ts,
customerInstrumentService.ts. No file deleted.

**Now unused (left in place, unedited, NOT deleted):** `src/components/ManufacturerListSettingsModal.tsx`,
`src/components/ModelListSettingsModal.tsx` — their only importer was MasterListsManagementModal.

### How it works
- `POPUP_LISTS` (popupLists.ts): manufacturers → `manufacturerList` / field `manufacturer` / job rows yes; models →
  `modelList` / `model` / yes; equipmentName → `equipmentNameList` / `name` / no; equipmentType → `equipmentTypeList` /
  `type` / no; softwareName → `softwareNameList` / `softwareName` / no; softwareVersion → `softwareVersionList` /
  `softwareVersion` / no.
- `popupCandidates` reads the entry's field from every saved instrument, plus `manufacturer` / `model` from job rows when
  `fromJobRows`. A row's `equipmentName` is never read.
- `findUnlistedValues` compares on `trim().toLowerCase()`; drops listed and hidden values and empties; one entry per
  spelling-group (first seen, trimmed); sorted with `localeCompare`.
- Modal: the outer component returns `null` when closed; the inner dialog holds `useJobs()` →
  `buildEquipmentRows(jobs, new Date())` and `subscribeToAllCustomerInstruments` (unsubscribe on unmount = on close). So
  jobs and instruments are read only while the screen is open. Tab bar: own row under the heading, `flex-wrap`; below
  `md` short labels (Methods, Mfr., Models, Name, Type, SW name, SW ver.).
- Found section shows "Loading…" until the list, hidden values, jobs and instruments have loaded; shows an error line (and
  no values) if any of them failed — so a failed load can never make every register value look "not in list".
- Add from Found → `addPopupItem(collection, value)` (same duplicate check) → reload list + hidden. Hide →
  `window.confirm('Hide "<value>" permanently? It will not be offered here again.')` → `hidePopupValue(listKey, value, uid)`
  → reload. Buttons disabled while one is in flight.

### Deviations from the prompt (small, decided here)
1. `POPUP_LISTS` entries have one extra field, `itemLabel` (singular wording: "Manufacturer", "Model", …), for the button and
   message texts ("Add Manufacturer", "Manufacturer item added successfully", "Manufacturer name already exists").
2. `loadPopupList` / `loadHiddenValues` **throw** on a read failure; `loadManufacturerList` returns `[]`. Reason: `[]` on
   failure would show every register value as "not in list" and would let the duplicate check pass silently. Document
   shape, sort and duplicate check are the same.
3. `PopupListTab` has one optional extra prop, `registerState` ('loading' | 'ready' | 'error'), so the Found section does
   not show "Nothing found." while jobs / instruments are still loading.
4. The service's own messages are generic ("Name already exists"); the tab turns them into "<Item> name already exists".

## 6. New rules blocks (not deployed)

```
    // Pop-up Lists (Phase 68F, R33-R37) - the four lists added beside
    // manufacturerList / modelList. Documents are { name, createdAt, updatedAt }.
    // Read: any signed-in user (the instrument forms read them in 68G).
    // Create / update / delete: Admin only (the Pop-up Lists screen is in Settings).
    match /equipmentNameList/{itemId} {
      allow read: if request.auth != null;
      allow create, update, delete: if request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    (equipmentTypeList, softwareNameList, softwareVersionList: identical blocks)

    // Values hidden from a Pop-up List's "Found in Register" section (Phase 68F, R37).
    // One document per hide: { listKey, value, hiddenAt, hiddenBy }. Hidden is
    // permanent: never updated, never deleted. Only an Admin hides, as themself.
    match /popupListHidden/{hiddenId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' &&
        request.resource.data.hiddenBy == request.auth.uid;
      allow update, delete: if false;
    }
```
Rules were not compiled or tested (no emulator run). Deploy them **before** the hosting build that contains this screen,
or Add / Hide on the new tabs is refused (catch-all denies).

Who can write `manufacturerList` / `modelList` today: **any signed-in user** (and anyone can read them, signed out too).
So on Manufacturers / Models the Admin-only limit comes from the screen being in Settings, not from rules.

## 7. git status compared with the scratch file

`diff before after` (before = 199 lines):
```
>  M src/components/MasterListsManagementModal.tsx
>  M src/pages/SettingsPage.tsx
> ?? src/components/PopupListTab.tsx
> ?? src/components/__tests__/phase68fPopupLists.test.tsx
> ?? src/services/popupListService.ts
> ?? src/services/popupLists.ts
```
`firestore.rules` and `docs/PHASE_68E_STATUS.md` were already ` M` / `??` before this phase, so they do not show as new
lines; both were edited only as stated. Plus `docs/PHASE_68F_RESULT.md` (this file, new). Nothing else changed.
`src/pages/SettingsPage.tsx` is CRLF in the working copy; `.gitattributes` (`* text=auto eol=lf`) normalises it, and the
diff is exactly the 9 added lines.

## 8. Found wrong in the prompt

1. **"Done when" check 4 can fail on real data while the code is right.** It expects the Machine/Equipment Name tab to show
   no calibration types like "Force". But the instrument page's Edit form is prefilled from the job row for an instrument
   that was never saved (`CustomerInstrumentPage.tsx:253` `setForm({ ...item.display })`; `customerInstrumentList.ts:99`
   `name: row?.equipmentName` = the calibration type). If someone pressed Edit → Save without retyping the name, the
   stored `name` is "Force", and R36 correctly offers it as found. If the owner sees such a value: it is a stored
   instrument name — Hide it, or correct that instrument's name.
2. Test 7 says hide is called with `(listKey, value)`; Task 3 defines `hidePopupValue(listKey, value, uid)`. Built and
   tested with the uid as third argument.
3. "No shared admin helper": true, but several blocks have their own local helper (`getUserRole`, `callerRole`,
   `isAdminCaller`). The new blocks use the inline expression, as asked.
4. Known carry-over (68D): the client's `isAdmin` is case-insensitive (`role?.toLowerCase() === 'admin'`,
   `AuthContext.tsx:96`); rules compare `role == 'admin'` exactly. An Admin whose stored role is e.g. "Admin" can open the
   screen, but Add / Edit / Delete / Hide on the four new tabs (and Hide on Manufacturers / Models) is refused.

## 9. Not verified
- No deploy (rules or hosting). Rules not compiled / emulator-tested.
- No browser check (Settings needs an Admin sign-in).
- No real Firestore read or write: real `manufacturerList` / `modelList` documents not inspected.
- The tab bar on a phone width was not looked at in a browser.
- The owner's "Done when" checks 1–8.
