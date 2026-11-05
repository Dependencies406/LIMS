# Phase 68F — Pop-up Lists module in Settings

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to the Settings page and to the list screen whose Manufacturer / Model lists the Job form and Service Request read
every day, plus new Firestore rules. The failure is silent: an Add that writes to the wrong collection, a "found" value
compared wrongly against the list, or a Hide that hides the wrong value looks fine on screen. STOP and report, rather than
work around it, if Task 1 finds:
- that `manufacturerList` / `modelList` documents hold anything other than `name`, `createdAt`, `updatedAt`;
- that `firestore.rules` has no block for `manufacturerList` / `modelList`, or has a catch-all match that already allows
  writes to every collection;
- that `useJobs()` cannot be used inside the modal (e.g. it needs a provider the Settings page does not have).

## Context for a fresh session
Series status: `docs/PHASE_68E_STATUS.md` (rulings R1–R31, open request 6). Previous phase: `docs/completed/PHASE_68E_RESULT.md`.
This phase is the first half of open request 6. The second half (pop-ups inside the three instrument forms) is 68G — NOT here.

Verified facts (planner read them 2026-11-04):
- `src/pages/SettingsPage.tsx:127` — `showMasterLists` state; `:376-379` renders `<MasterListsManagementModal isOpen={showMasterLists}>`.
  No code anywhere calls `setShowMasterLists(true)` (only `setShow…(true)` calls are :188 :199 :217 :226 :244 :254 :270 :299).
  So the list screen exists but cannot be opened. "Data & Equipment" section: `:259-312`; a card example: `:292-300`
  (`SettingsCard` with icon, iconBg, iconColor, accentHover, title, description, onClick).
- `src/App.tsx:142-149` — the Settings route is wrapped in `<AdminRoute>` (Admin only).
- `src/components/MasterListsManagementModal.tsx` (120 lines): `MasterListsTab` type `:6`; heading "Equipment master lists" `:36`;
  subtitle `:37-39`; tab buttons `:42-91`; tab bodies `:104-116` (CalibrationMethodListSettingsModal, ManufacturerListSettingsModal,
  ModelListSettingsModal, each `embedded`).
- `src/components/ManufacturerListSettingsModal.tsx` and `ModelListSettingsModal.tsx`: 288 lines each, identical apart from
  the names. Only importer: `MasterListsManagementModal.tsx:3-4`.
- `src/services/manufacturerListService.ts` (155 lines): collection `'manufacturerList'` `:4`; item `{id, name, createdAt?, updatedAt?}`
  `:6-11`; load sorted A–Z `:16-38`; add with case-insensitive duplicate check `:43-68`; update with the same check `:73-99`;
  delete `:104-112`; `getManufacturerNames` `:117`. Imports `db, doc, collection, query, getDocs, deleteDoc, updateDoc` from
  `./firebase` and `addDoc` from `firebase/firestore` (`:1-2`). `modelListService.ts`: same shape, collection `'modelList'` `:4`.
- Readers of those two lists: `src/components/JobModal.tsx:327-346` and `src/components/ServiceRequestModal.tsx:8-9, :288-289`.
- `src/services/customerInstrumentService.ts:91` — `subscribeToAllCustomerInstruments(callback, onError)` (every customer's stored instruments).
- `src/services/customerInstrumentList.ts:19-31` — `InstrumentFields`: name, dossierNo, serialNumber, assetTag, manufacturer,
  model, type, location, softwareName, softwareVersion.
- `src/services/customerEquipmentHistory.ts:20-45` — `CustomerEquipmentRow` (rows built from jobs): `manufacturer` :34, `model` :35;
  `equipmentName` :32 is the job item name = calibration type (68C finding), NOT a machine name. `:148` `buildEquipmentRows(jobs, today)`.
- `src/pages/CustomersPage.tsx:29-30` — `useJobs()` then `buildEquipmentRows(jobs, new Date())`.
- `src/contexts/AuthContext.tsx:18` `currentUser: User | null`, `:22` `isAdmin`. Whether `User` has `uid` — unverified, Task 1 confirms.
- `src/pages/__tests__/SettingsPage.phase48g.test.tsx:40` mocks MasterListsManagementModal; it asserts card titles by text (:58-66).
- Admin check in `firestore.rules`: no shared helper; blocks inline
  `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin'` (68D RESULT). Line numbers unverified.

Problem: the owner wants the instrument form fields to offer pop-up values (68G), drawn from lists an Admin curates. The list
screen exists but has no button, has only three lists, and has no way to see which values are already typed in the register.

### Owner rulings (2026-11-04) — add to the status file as R32–R39
- **R32** Pop-ups go in all three instrument forms: instrument page (edit), "+ Register new instrument" in the Job form,
  "+ Register instrument" on the customer page. *(built in 68G)*
- **R33** The lists live in the existing "Equipment master lists" screen, renamed **"Pop-up Lists"**, opened from a card in
  Settings. Admin only (Settings is Admin only).
- **R34** Tabs: Calibration methods, Manufacturers, Models (existing) + Machine/Equipment Name, Type, Software Name,
  Software Version (new). Each list: add, edit, delete names by hand, as today.
- **R35** Manufacturers and Models are the SAME lists the Job form and Service Request already use.
- **R36** Every tab except Calibration methods shows "Found in Register — not in list": values already typed in the register
  that are not in the list, each with an Add button. Manufacturer / Model: from saved instruments AND rows built from old jobs.
  Name / Type / Software Name / Software Version: from saved instruments only.
- **R37** Each found value also has a Hide button. Hidden is permanent — no un-hide screen. (Typing the value into the list by
  hand still works.)
- **R38** Location is not in the module; its pop-up shows that customer's own instruments' Locations. *(68G)*
- **R39** Pop-ups only suggest; any text can still be typed. Matching as in the Job form. *(68G)*
Also stated: deleting or editing a name in a list never changes instrument or job data.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_68F_PROMPT_POPUP_LISTS_MODULE.md — this file
  - src/components/MasterListsManagementModal.tsx — the screen you change (whole file, 120 lines)
  - src/components/ManufacturerListSettingsModal.tsx — behaviour the new tab must copy (whole file)
  - src/services/manufacturerListService.ts — service shape to copy (whole file)
  - src/pages/SettingsPage.tsx :120-130, :255-312, :370-385 — card section and modal render
  - src/services/customerEquipmentHistory.ts :20-45, :148 — row type and builder signature only
  - src/services/customerInstrumentService.ts :85-104 — subscribeToAllCustomerInstruments
  - src/hooks/useJobs.tsx :1-40 — what the hook needs
  - src/contexts/AuthContext.tsx :10-30 — currentUser / isAdmin types
  - firestore.rules — the manufacturerList, modelList and calibration-method blocks, and any match that covers all paths
  - src/pages/__tests__/SettingsPage.phase48g.test.tsx — must stay green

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
2. firestore.rules: quote the manufacturerList and modelList blocks with line numbers (who may read / write), and say whether
   any wildcard match allows writes to unnamed collections. Any blocker under "Model and effort" → STOP.
3. Does `currentUser` have `uid`? Is `setDoc` exported from src/services/firebase.ts? (Answer only; the design below does not need setDoc.)
4. Baseline: run SettingsPage.phase48g.test.tsx alone, then the full suite (`npx.cmd vitest run --testTimeout=30000`).
   Record files / tests / exit. Expected around 272 files / 4863 tests (68E RESULT).

## Task 2 — Tests first
New `src/components/__tests__/phase68fPopupLists.test.tsx`. Write it before the code, run it alone, record the failure.
Pure (`src/services/popupLists.ts`):
  1 findUnlistedValues: a candidate already in the list is dropped, ignoring case and outer spaces ('instron ' vs 'Instron')
  2 a hidden value is dropped, ignoring case and outer spaces
  3 'Instron' and 'INSTRON ' among candidates → one entry (first spelling seen, trimmed)
  4 empty / spaces-only candidates are dropped; result sorted A–Z (localeCompare)
  5 popupCandidates: manufacturer / model come from instruments AND equipment rows; name, type, softwareName,
    softwareVersion come from instruments only (a row's equipmentName is never a candidate)
Tab (services mocked):
  6 found value shown under "Found in Register — not in list"; Add calls the add function with THAT tab's collection;
    after reload the value is in the list and gone from Found
  7 Hide asks for confirmation; on confirm calls hide with (listKey, value); the value disappears; on cancel nothing is called
  8 Calibration methods tab renders no Found section
  9 Modal heading reads "Pop-up Lists" and shows the 7 tabs in the order of R34

## Task 3 — Lists and hidden values (data)
- New `src/services/popupLists.ts` (pure, no Firebase):
  - `POPUP_LISTS`: for each of manufacturers, models, equipmentName, equipmentType, softwareName, softwareVersion →
    { key, label, collection, field (key of InstrumentFields), fromJobRows: boolean }.
    Collections: 'manufacturerList', 'modelList' (existing), 'equipmentNameList', 'equipmentTypeList',
    'softwareNameList', 'softwareVersionList' (new). fromJobRows true only for manufacturers and models.
  - `popupCandidates(listKey, instruments, rows): string[]` and `findUnlistedValues(candidates, listNames, hiddenValues): string[]`
    exactly as tests 1–5.
- New `src/services/popupListService.ts`: load / add / update / delete for a collection name passed in, with the SAME
  document shape, sort and case-insensitive duplicate check as manufacturerListService.ts. Plus
  `loadHiddenValues(listKey)` and `hidePopupValue(listKey, value, uid)` on collection 'popupListHidden'
  (addDoc of { listKey, value: trimmed, hiddenAt: new Date(), hiddenBy: uid }; no update, no delete).
  Do NOT edit manufacturerListService.ts or modelListService.ts — the Job form and Service Request keep using them on the
  same collections.

## Task 4 — Screen
- New `src/components/PopupListTab.tsx` (props: the POPUP_LISTS entry, instruments, rows): the list part behaves like
  ManufacturerListSettingsModal (add / edit / delete with confirm, same messages with the tab's label), using
  popupListService on the entry's collection. Under it, section "Found in Register — not in list": each value with
  "Add to list" and "Hide" (window.confirm "Hide "<value>" permanently? It will not be offered here again."). After Add or
  Hide, reload list and hidden values. Show "Nothing found." when empty.
- `MasterListsManagementModal.tsx`: heading "Pop-up Lists"; subtitle "Values offered as pop-ups in forms. Add values found in
  the Register, or type them in."; tabs in order Calibration methods, Manufacturers, Models, Machine/Equipment Name, Type,
  Software Name, Software Version. Calibration methods keeps CalibrationMethodListSettingsModal unchanged. The other six use
  PopupListTab. Instruments via subscribeToAllCustomerInstruments while the modal is open (unsubscribe on close);
  rows via useJobs() → buildEquipmentRows(jobs, new Date()). Keep the tab bar usable on a phone (wraps; short labels on small
  screens like today).
  Leave ManufacturerListSettingsModal.tsx and ModelListSettingsModal.tsx files in place, unedited (they become unused —
  list them in RESULT; do NOT delete).
- `SettingsPage.tsx`: one new SettingsCard in "Data & Equipment": title "Pop-up Lists", description "Lists of values offered
  as pop-ups in forms — pick which values from the Register go in.", onClick `setShowMasterLists(true)`. Reuse an icon
  already imported in the file. Nothing else on the page changes.

## Task 5 — Rules (do NOT deploy)
In firestore.rules add blocks for equipmentNameList, equipmentTypeList, softwareNameList, softwareVersionList: read = any
signed-in user (68G forms read them); create / update / delete = admin only (inline admin expression as other blocks).
popupListHidden: read = signed-in; create = admin only and `request.resource.data.hiddenBy == request.auth.uid`;
update, delete = false. Do NOT change the manufacturerList / modelList blocks — report in RESULT who can write them today.

## Task 6 — Report
Write docs/PHASE_68F_RESULT.md: pre-work output; Task 1 table and answers; test failure first then pass; suite before /
after (files / tests / exit) and SettingsPage.phase48g before / after; tsc (`npx.cmd tsc --noEmit`) and build exit codes;
files changed with line ranges; `git status --short` compared with the scratch file; the new rules blocks quoted; anything
in this prompt found wrong; what was NOT verified (no deploy, no browser check, no real Firestore write).
In docs/PHASE_68E_STATUS.md: add a 68F row "built, not verified"; add R32–R39 under a heading
"Owner rulings (2026-11-04, Phase 68F/68G)"; mark open request 6 as "→ 68F (module) + 68G (form pop-ups)". Change nothing
else. Do not rename or move it.

## Constraints
  - Touch ONLY: src/services/popupLists.ts (new), src/services/popupListService.ts (new),
    src/components/PopupListTab.tsx (new), src/components/MasterListsManagementModal.tsx, src/pages/SettingsPage.tsx,
    src/components/__tests__/phase68fPopupLists.test.tsx (new), firestore.rules (new blocks only),
    docs/PHASE_68F_RESULT.md (new), docs/PHASE_68E_STATUS.md (as stated). Anything else, stop and ask.
  - Do NOT edit manufacturerListService.ts, modelListService.ts, CalibrationMethodListSettingsModal.tsx,
    ManufacturerListSettingsModal.tsx, ModelListSettingsModal.tsx, JobModal.tsx, ServiceRequestModal.tsx,
    CustomerInstrumentPage.tsx, InstrumentPickPopup.tsx, RegisterInstrumentModal.tsx, customerEquipmentHistory.ts,
    customerInstrumentService.ts.
  - Do NOT add pop-ups to any form (that is 68G). Do NOT add an un-hide screen. Do NOT add a Location list.
  - Do NOT delete any file. Do NOT change any instrument or job data.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT deploy. Do NOT commit. Do NOT write to Firestore.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
RESULT shows: pre-work correct, the new test failed first then passed, full suite and SettingsPage.phase48g still green,
tsc and build exit 0, only the allowed files changed. Then the owner deploys the Firestore rules and checks as Admin:
1. Settings → "Data & Equipment" has a "Pop-up Lists" card; it opens a screen titled "Pop-up Lists" with 7 tabs.
2. Manufacturers and Models show the same names the Job form pop-up offers today.
3. Manufacturers tab → "Found in Register — not in list" shows manufacturers typed in instruments / old jobs that are not in
   the list. "Add to list" → the name moves into the list. Open a Job form → that name now appears in the Manufacturer pop-up.
4. Machine/Equipment Name tab → found values are machine names of saved instruments (no calibration types like "Force").
5. "Hide" on a found value → asks first → the value disappears and does not come back after closing and reopening.
6. Add, edit and delete a name by hand in a new tab (e.g. Type) works; a duplicate name (different capitals) is refused.
7. Calibration methods tab works as before and has no Found section.
8. Instrument pages and jobs show exactly the same data as before.
