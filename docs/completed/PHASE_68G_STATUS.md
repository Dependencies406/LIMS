# Customer instrument register series status — last closed: Phase 68G (2026-11-05)

Phase 68 files: `docs/completed/PHASE_68_PROMPT_CUSTOMER_INSTRUMENT_REGISTER.md`, `docs/completed/PHASE_68_RESULT.md`.
Phase 68A files: `docs/completed/PHASE_68A_PROMPT_INSTRUMENT_PHOTOS.md`, `docs/completed/PHASE_68A_RESULT.md`.
Phase 68B files: `docs/completed/PHASE_68B_PROMPT_INSTRUMENT_LOG.md`, `docs/completed/PHASE_68B_RESULT.md`.
Phase 68D files: `docs/completed/PHASE_68D_PROMPT_INSTRUMENT_RECORD_CHANGES.md`, `docs/completed/PHASE_68D_RESULT.md`.
Phase 68C files: `docs/completed/PHASE_68C_PROMPT_JOB_PICKS_INSTRUMENT.md`, `docs/completed/PHASE_68C_RESULT.md`.
Phase 68E files: `docs/completed/PHASE_68E_PROMPT_CUSTOMER_PAGE_REGISTER.md`, `docs/completed/PHASE_68E_RESULT.md`.
Phase 68F files: `docs/completed/PHASE_68F_PROMPT_POPUP_LISTS_MODULE.md`, `docs/completed/PHASE_68F_RESULT.md`.
Phase 68G files: `docs/completed/PHASE_68G_PROMPT_INSTRUMENT_FORM_POPUPS.md`, `docs/completed/PHASE_68G_RESULT.md`.

| Phase | Work | State |
|---|---|---|
| 68 | Register: one row per instrument (customer + Serial No.) on the customer page, instrument page with stored data (10 fields), Calibration status per type and History; `customerInstruments` collection + rules block; Customers counts by instrument | **CLOSED 2026-11-03** — RESULT verified by planner: pre-work reported (one worktree, no dev server, nothing from LIMS-New-Backup); test failed first (module not found), then 11/11; suite 265 files / 4795 tests (+1 / +11), no failing test, exit 1 from the known RPC timeout only (also in baseline); tsc and build exit 0; git status diff = exactly the allowed files. Planner errors found, non-blocking: firebase.ts export block is :67-98; portalForm.test.ts:61 builds a whole row literal (type gap only, still green). Owner reported done 2026-11-03 (rules deploy + browser checks). Known: an unsaved instrument shows the job item (calibration type) name until edited. Files in docs/completed/. |
| 68A | Two optional photos on the instrument page: instrument photo and nameplate photo (owner request 2026-11-03) | **CLOSED 2026-11-04** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); test failed first (module not found), then 5/5; suite 266 files / 4800 tests (+1 / +5), no failing test, exit 1 from the known RPC timeout only; tsc and build exit 0; git status diff = storage.rules + 2 new files (other edited files already untracked since 68); storage.rules block checked (create jpeg < 5 MB only, update/delete false); saveCustomerInstrument unchanged. Owner deployed storage rules and reported all Done-when checks passed 2026-11-04. Known: shown photo = newest by uploading device's clock; HEIC on a PC that cannot decode it gets "could not be read". Files in docs/completed/. |
| 68B | Manual work entries with attachments in History (R13–R19) | **CLOSED 2026-11-04** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); test failed first (module not found), then 10/10; suite 267/4809 → 268 files / 4819 tests, no failing test, exit 1 from the known RPC timeout only; tsc and build exit 0; git status diff = allowed files only. Planner errors found and fixed by Claude Code: Storage contentType for files with no browser type; 20 MB edge (<=); attachment append must not touch updatedAt/updatedBy (edit trail); image/* allowed SVG (→ R19); isValidDateOnly is :91. Performed by / saved-by shown via useUsers(). Owner deployed rules and reported all 8 Done-when checks passed 2026-11-04. Files in docs/completed/. |
| 68C | Job form picks instruments from the register (R25–R28) | **CLOSED 2026-11-04** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); gate answers match (job item has no machine-name field; `name` = calibration type); test failed first (module not found), then 16/16; suite 270/4832 → 271 files / 4848 tests, no failing test, exit 1 from the known RPC timeout only; six JobModal files 60/60 before and after; tsc and build exit 0; git status diff = allowed files + `ItemSearchPopup.test.tsx` :362/:406. Planner error found at the gate: "same tooltips" made two existing tests find two buttons → owner ruling A (those two lines select the Item Search button only; meaning unchanged). Owner reported all tests passed 2026-11-04. Known: a serial typed only in an open, undated job is not in the pick list (same as the customer page); the job list in the popup is a snapshot from when the form opened. Files in docs/completed/. |
| 68D | Instrument record changes requested 2026-11-04 (see Open requests 1–3): automatic Performed by, work entry on its own page, Admin delete of photo / file / entry (R20–R24) | **CLOSED 2026-11-04** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); test failed first (7 of 8), then green; suite 269/4824 → 270 files / 4832 tests, exit 0, no failing test; tsc and build exit 0; files changed = allowed list only (firebase.ts not needed). Planner error found and fixed by Claude Code: `recordsOf` dropped unknown keys, so `hidden` is now read explicitly. Owner deployed rules and reported all Done-when checks passed 2026-11-04. Known: a crafted write could set `hidden` without deleting (rules cannot compare array elements); if the Storage delete of a photo fails the file stays orphaned in Storage; entry page does not check the entry belongs to the instrument in the URL; client isAdmin is case-insensitive, rules compare 'admin' exactly. Files in docs/completed/. |
| 68E | Register an instrument from the customer page; register-only instruments counted in Instruments (R29–R31, open request 5) | **CLOSED 2026-11-04** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); gate stopped on two planner errors (CustomerCalibrationDashboard is the Customers list stat card, not a customer-page summary; `customerName` not in the register) → owner ruling A + A; test failed first (module not found), then 15/15; suite 271/4848 → 272 files / 4863 tests, exit 0; tsc and build exit 0; git status diff = allowed files only; no rules change. Owner reported all browser checks passed 2026-11-04. Known: a stored instrument whose only calibration is on a job saved without a customer code is counted twice in the stat card (views unaffected); Customers page reads the whole register on every visit. Files in docs/completed/. |
| 68F | Pop-up Lists module in Settings: the "Equipment master lists" screen renamed "Pop-up Lists", opened from a new Settings card; 4 new lists; "Found in Register — not in list" with Add / Hide (R32–R39, open request 6, first half) | **CLOSED 2026-11-04** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); test failed first (module not found), then 9/9; suite 272/4863 → 273 files / 4872 tests, exit 1 from the known RPC timeout only; SettingsPage.phase48g 2/2 before and after; tsc and build exit 0; git status diff = allowed files only. Planner errors found: Done-when 4 can show a calibration type as a found Name when an instrument was saved with the prefilled job-row name (correct behaviour — Hide it or fix that instrument); test 7 hide also takes uid. Owner deployed rules and reported the pop-up lists working 2026-11-04. Known: manufacturerList / modelList rules let any signed-in user write (and anyone read) — unchanged; client isAdmin is case-insensitive, rules compare 'admin' exactly; ManufacturerListSettingsModal.tsx and ModelListSettingsModal.tsx now unused (left in place). Next: 68G (pop-ups in the three instrument forms, R32/R38/R39). Files in docs/completed/. |
| 68G | Pop-ups in the three instrument forms (customer-page Register, Job form "+ Register new instrument", instrument page Edit): Name, Manufacturer, Model, Type, Software name/version from the Pop-up Lists; Location from the customer's own instruments (R32, R38–R40) | **CLOSED 2026-11-05** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); test failed first (module not found), then 13/13; 68E 15/15 and InstrumentPickPopup 16/16 before and after; suite 273/4872 → 274 files / 4885 tests, exit 1 from the known RPC timeout only; tsc and build exit 0; git status diff = allowed files only; no rules change. Planner error found: the 68E test does not mock Firebase, so it would have called the real production `loadPopupList` → owner ruling A: one `vi.mock` block for `popupListService` added to `phase68eCustomerRegister.test.tsx` (:44-47, RESULT said :52-55), no assertion changed. JobModal combo block is :3214-3252. Owner reported all Done-when checks passed 2026-11-05. Known: in the instrument page form the open list sits inside the field's label (screen readers may read the names); a list on the bottom row of the register modal may need scrolling on a phone. Files in docs/completed/. |

## Owner rulings (2026-11-03)
- **R1** One instrument = one Serial No. per customer. A UTM calibrated for Force and Crosshead is ONE row; the row shows every
  calibration type and the most urgent status; inside, due dates are shown per calibration type.
- **R2** Stored fields: Machine/Equipment Name*, Dossier No.*, Serial No.*, Asset Tag/ID, Manufacturer*, Model*, Type, Location*,
  Software name, Software version (* required). Type = manufacturer's code type (e.g. BT-2TXM), optional.
- **R3** Dossier No. is unique across ALL customers (one number per machine for life).
- **R4** Existing data: every serial already in a customer's jobs appears as an instrument at once, filled from its newest
  calibration; fields the jobs lack stay empty and the row shows an "Incomplete" badge until completed.
- **R5** Rows without a Serial No. are shown separately under "Equipment without Serial No."
- **R6** Editing instrument data is at the same level as editing the customer (any signed-in user; no delete).
- **R7** The Customers list counts (Instruments / Due ≤ 60 days / Overdue, all three views and the stat card) count INSTRUMENTS by
  R1, not calibration types. The Follow-up page is unchanged (it lists calibrations due).
- **R8** Certificates and job items are untouched: they keep the data as typed in the job.
- **R9** A new photo replaces the shown one; the old photo is KEPT in storage and in the record, just not shown.
- **R10** No remove button — a photo can only be changed. Same authority as editing instrument data (R6: any signed-in user).
  *(changed by R24 (Admin): Admin can delete the shown photo.)*
- **R11** The system shrinks the photo before storing; nameplate text must stay readable.
- **R12** Photos only for a SAVED instrument. Unsaved → buttons disabled with a short note.

## Owner rulings (2026-11-04)
- **R13** Entry types: Repair, PM, Installation, User Training, Retrofit, Other. Other requires a typed name.
- **R14** Fields: Date*, Type*, Description*, Performed by, Reference No. (service report / quotation / PO), Work status
  (Done / Pending, optional). (* required)
- **R15** An entry can be edited; every edit keeps the previous version with who saved it and when. "Edited" shows on the entry
  and the previous versions can be opened.
- **R16** Attachments: several files per entry; PDF, images, Word, Excel; max 20 MB per file. Files can be added when creating or
  editing. No remove button, no delete of an entry. *(changed by R22/R23: Admin can delete a file or an entry.)*
- **R17** Entries only for a SAVED instrument (same as R12). Unsaved → button disabled with a short note.
- **R18** Entries do not change instrument status, Due/Overdue counts, the Follow-up page, certificates, the portal or PDFs.
  Same authority as editing instrument data (R6: any signed-in user).
- **R19** Image attachments are JPG, PNG and HEIC only (owner ruling after the 68B build; SVG/GIF/WebP refused).

## Owner rulings (2026-11-04, Phase 68D)
- **R20** Performed by is filled automatically with the first + last name of the account that CREATES the entry; it cannot be
  typed or changed. Editing an entry later does not change it (who edited is already kept in Previous versions). Entries saved
  before 68D keep their typed value.
- **R21** History column "Job / Details" becomes "Details" with a "Details" button on every row: a calibration row goes to its
  Job (same target as today), a work entry goes to its own entry page. The entry page holds everything the inline Details row
  held (description, Performed by, files, Entered by, Edit, Previous versions). The inline Details row is removed.
- **R22** Admin can permanently delete a work entry. Its files and its previous versions are deleted with it; no trace is kept.
  Replaces the "no delete of an entry" part of R16.
- **R23** Admin can permanently delete a single attached file of a work entry. Replaces the "no remove button" part of R16.
- **R24** Admin can permanently delete the SHOWN photo (instrument or nameplate). Older replaced photos stay stored and are still
  not shown; the slot stays empty until a new photo is uploaded. Replaces R10 for Admin only. Every delete asks for confirmation.
  Non-admin users see no delete control and the database/storage refuse their deletes.

## Owner rulings (2026-11-04, Phase 68C)
- **R25** Picking from the register is optional. Typing by hand works as today.
- **R26** Picking fills Manufacturer, Model, Serial No., Asset Tag and Location into the job item. Staff may still edit them in
  the job, and that edit does NOT change the register (R8). The row's Name (calibration type) is never changed by a pick.
- **R27** Registering a new instrument from the job requires every required field (R2), with the same Dossier No. check as the
  instrument page (R3). It is saved to the register at once and stays there even if the job is then cancelled.
- **R28** "Pick from register" is a separate button next to Item Search. Item Search is unchanged.

## Owner rulings (2026-11-04, Phase 68E)
- **R29** The customer page's instrument list gets a "+ Register instrument" button. Same form and checks as
  "+ Register new instrument" in the Job form (10 fields of R2, required fields, Dossier No. unique across all customers,
  Serial No. not already stored for this customer). Same authority as editing the customer (R6).
- **R30** After a successful save, the new instrument's page opens.
- **R31** An instrument in the register with no calibration yet IS counted in Instruments (Customers list: all three views
  and the stat card; and the customer page summary). It is NOT counted in Due / Overdue.
  Gate ruling A (2026-11-04): the customer page has no summary; there R31 is met by the instrument appearing in the list.

## Owner rulings (2026-11-04, Phase 68F/68G)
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
- **R38** Location is not in the module; its pop-up shows that customer's own instruments' Locations. *(built in 68G)*
- **R39** Pop-ups only suggest; any text can still be typed. Matching as in the Job form. *(built in 68G)*
- **R40** (owner, 2026-11-04, Phase 68G) Location source = every instrument in that customer's instrument list: saved
  instruments AND instruments known only from old jobs (their Location = the newest job's), i.e. `items[].display.location`.
  *(built in 68G)*
Also stated: deleting or editing a name in a list never changes instrument or job data.

## Open requests (owner, 2026-11-04, after 68B checks) — not yet interrogated
Instrument record (→ 68D):
1. Performed by should be based on the account's first name + last name.
2. Make a work entry a sub-page like a Job; replace the "Job / Details" column with a button worded like "Details" (go in and view).
3. Admin can delete photos / log entries on the instrument record (changes R10 and R16 — interrogate how deletion is recorded).
Certificate & Record (separate series, not 68 — Phase 69+):
4. Printing a certificate today: the Record page does not carry Serial, ID and Accessory into the Certificate Template or the Data Record.
5. There is no PDF template for the Data Record.
   → 4–5 DONE in the Phase 69 series (69A, 69B), closed 2026-11-04 — see `docs/completed/PHASE_69B_STATUS.md`.

## Open requests (owner, 2026-11-04, after 68C checks) — not yet interrogated
5. "Machine/Equipment List has no Register button" — which screen is meant is not yet confirmed (interrogate first). → 68E — customer page; DONE, closed 2026-11-04
6. Register form: when typing Machine/Equipment Name, Model, Type, Manufacturer, Location, Software Name or Software Version, show a
   pop-up of values already in the database, like typing Manufacturer / Model in the Job form. → 68F (module) + 68G (form pop-ups)
   Owner then asked (2026-11-04) whether every input field in the app could behave the same way — interrogate which fields
   (not unique IDs, numbers, dates) and whether to roll it out form by form.
