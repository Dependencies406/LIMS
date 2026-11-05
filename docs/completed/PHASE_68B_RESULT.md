# Phase 68B — RESULT: manual work entries with attachments in the instrument History

Built 2026-11-04. **Not committed, not deployed, not checked in the browser** (the app needs the owner's sign-in).

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch            -> * feature/trace-ui   (also: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
                                               feature/data-recorder, master, recovery-before-20251128-113145,
                                               recovery/20251128-115142)
git worktree list     -> C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]      (one worktree only)
git status --short    -> 168 lines, saved to scratch status_before.txt (dirty tree is normal)
node.exe processes    -> 35904  "C:\Program Files\nodejs\node.exe" "...\npm-cli.js" run dev
                         2364   "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
                         24800/952, 21160/21060, 17584/11624  @modelcontextprotocol/server-pdf (npx cache, not the app)
```
The dev server (vite, PID 2364) runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from `LIMS-New-Backup`.
All edits went to `C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`.

## 2. Task 1 — Gate table

| Prompt fact | Real line(s) | Match |
|---|---|---|
| CustomerInstrumentPage `handlePhotoChosen` :154-179 | :154-179 | yes |
| "Photos" card :273-320 | :273-320 | yes |
| "Calibration status" :322 | :322 | yes |
| History follows Calibration status (line not recorded) | :354-390 | — (found) |
| History columns Calibration date / Calibration / Certificate No. / Due date / Status / Job, rows = `historyRows` | :362-367, `item.historyRows` :355/:371 | yes |
| `formatUploadedAt` :33-39 (ISO → local date → `formatDateDMY`) | :33-39 | yes |
| customerInstrumentList `CustomerInstrument` :29-42 | :29 doc comment, interface :30-43 | line shift (+1) |
| `photos?` :41-42 | :41-42 | yes |
| `instrument: CustomerInstrument \| null` :71 (null = only from job items) | :74 (comment :73) | line shift (+3) |
| `historyRows` newest calibration date first, undated last | sort :133-136 (`b.calibrationDate.localeCompare(a…)`, '' last) | yes |
| customerEquipmentHistory `CustomerEquipmentRow` :20-44 (+ assetTag, machineLocation) | :20-47 (assetTag :38, machineLocation :39) | line shift |
| `formatDateDMY` accepts YYYY-MM-DD only (`isValidDateOnly` :73-77) | `formatDateDMY` is :73-77; `isValidDateOnly` is :91 | **wrong line** (behaviour as stated) |
| customerInstrumentService imports :1-22 | :1-22 | yes |
| `saveCustomerInstrument` :105-138, writes updatedAt/updatedBy | :105-138 (:124-125) | yes |
| `addInstrumentPhoto` :140-166, upload → getDownloadURL → runTransaction append to raw array | :140-166 (:148, :149, :153-165) | yes |
| firebase.ts `auth` :53, `db` :54, `storage` :55 | :53, :54, :55 | yes |
| export block :67-98 incl. runTransaction :88, storageRef :92, uploadBytesResumable :93, getDownloadURL :94 | :67-98, :88, :92, :93, :94 | yes |
| `arrayUnion` NOT exported | not in :67-98 | yes |
| firestore.rules customerInstruments :105-117 (update only while customerCode + serialKey unchanged; delete false) | :105-117 | yes |
| storage.rules 68A photo block :71-78; default deny :80 | :71-78; deny comment :80, match :81-83 | yes |
| a) historyRows element fields | `calibrationDate` (YYYY-MM-DD or ''), `equipmentName`, `certificateNumber`, `dueDate`, `status`, link `jobDocId` + text `jobId` | yes, matches the design |
| b) identity written to `updatedBy` | `auth.currentUser?.uid ?? ''` (:109, :125) | — (used for every *By field) |
| c) grep "customerInstrumentLogs" (excl. node_modules, dist, LIMS-New-Backup) | 6 hits, all in `docs/PHASE_68B_PROMPT_INSTRUMENT_LOG.md` (this prompt); 0 in code/rules | yes (only the prompt itself) |

No fact was wrong in a way that changes the design; gate passed.

## 3. Prompt facts found wrong / design gaps fixed (please review)

1. **`isValidDateOnly` :73-77** — those lines are `formatDateDMY`; `isValidDateOnly` is :91. Line only.
2. **Storage would refuse files the app accepts.** The design accepts a file "by MIME OR extension" (test 3: `.xlsx` with an empty
   type), but the Storage rule checks `contentType`. A file with no browser type is uploaded as `application/octet-stream` and
   refused. Fix: `attachmentContentType(file)` gives the type from the extension when the browser gives none (or an unusable
   one), and `addLogAttachment` uploads with that `contentType` explicitly. Test 3b covers it.
3. **20 MB edge.** "over the limit → false" means exactly 20 MB is accepted in the app, but the rule text said `size < 20 MB`.
   The rule is written `request.resource.size <= 20 * 1024 * 1024` so the app and Storage agree. Comment in storage.rules says so.
4. **"Copy the 68A pattern" for attachments would break the edit trail.** `addInstrumentPhoto` also writes `updatedAt/updatedBy`.
   In 68B those two fields mean "who saved the current field values", and the next revision copies them as `savedAt/savedBy`.
   If adding a file bumped them, a user who only added a file would later be shown as having saved someone else's text.
   `addLogAttachment` therefore writes only `attachments` (each file has its own `uploadedAt/uploadedBy`). The Firestore rule
   allows that (it does not require updatedAt to change).
5. Not in the prompt but needed for "saved by X": the stored value is a uid. The page uses the existing `useUsers()` hook
   (users collection, readable by any signed-in user) to show displayName / first + last name / email, falling back to the uid.

## 4. Task 2 — test first, then green

Before `customerInstrumentLog.ts` existed:
```
FAIL src/services/__tests__/phase68bInstrumentLog.test.ts
Error: Failed to load url ../customerInstrumentLog (resolved id: ../customerInstrumentLog) ... Does the file exist?
Test Files  1 failed (1)   Tests  no tests   (exit 1)
```
After:
```
✓ src/services/__tests__/phase68bInstrumentLog.test.ts (9 tests) 157ms
Test Files  1 passed (1)   Tests  9 passed (9)   (exit 0)
```
Tests 1–8 as in the prompt, plus 3b (`attachmentContentType`). Test 3 also checks exactly 20 MB is accepted.
After the owner ruling in §10, test 3c was added: 10/10 passed (exit 0).

## 5. Task 6 — suite, tsc, build

| Run | Files | Tests | Failing | Exit |
|---|---|---|---|---|
| Suite before (baseline, `--testTimeout=30000`) | 267 passed | 4809 passed | none | 0 |
| Suite after | 268 passed (+1) | 4818 passed (+9) | none | 1 |
| `npx.cmd tsc --noEmit -p tsconfig.json` | | | | 0 |
| `npm.cmd run build` | | | | 0 (only the usual >500 kB chunk warning) |
| Suite after §10 (photos JPG/PNG/HEIC only) | 268 passed | 4819 passed (+1) | none | 1 (worker timeout only) |
| tsc / build after §10 | | | | 0 / 0 |

Suite-after exit 1 = 3 × `Error: [vitest-worker]: Timeout calling "onTaskUpdate"` (Unhandled Errors), the known worker RPC
timeout; no test failed. The baseline run happened not to hit it (exit 0).
Baseline is 267 / 4809 (the status file's 266 / 4800 after 68A plus the serial-bracket script test added since).

## 6. Files changed (post-edit lines)

| File | Change |
|---|---|
| `src/services/customerInstrumentLog.ts` (new, 250 lines) | pure: LOG_KINDS, WORK_STATUSES, types, logFromDoc, cleanLogInput, missingLogFields, kindLabel, workStatusLabel, attachmentContentType, isAcceptedAttachment, attachmentStoragePath, formatFileSize, logChanged, revisionOf, mergeHistory |
| `src/services/customerInstrumentLogService.ts` (new, 128 lines) | subscribeToInstrumentLogs, createInstrumentLog, updateInstrumentLog (transaction, revision only on change), addLogAttachment (upload → URL → transaction append to raw array; attachments only) |
| `src/services/__tests__/phase68bInstrumentLog.test.ts` (new, 153 lines) | 9 tests |
| `src/pages/CustomerInstrumentPage.tsx` (395 → 825 lines) | imports :28-47; LABEL/ATTACHMENT_ACCEPT/todayLocal/LogFormState :51-69; state :102-110; logs subscription :141-150; userName/form/save handlers + `historyItems` :238-342; History header, Add/Edit form, message, merged table with Details row :517-821. Data card, Photos card, Calibration status unchanged. |
| `firestore.rules` | new block :119-142 after customerInstruments; nothing else changed |
| `storage.rules` | new block :80-88 after the 68A block, before the default deny; nothing else changed |
| `docs/PHASE_68A_STATUS.md` | 68B row → built, not verified; R13–R18 added |
| `docs/PHASE_68B_RESULT.md` | this file |

All touched files: LF only (CR byte count 0, checked with `tr -cd '\r' | wc -c`).

## 7. git status --short vs status_before.txt

```
diff status_before.txt status_after.txt
> ?? docs/PHASE_68B_RESULT.md
> ?? src/services/__tests__/phase68bInstrumentLog.test.ts
> ?? src/services/customerInstrumentLog.ts
> ?? src/services/customerInstrumentLogService.ts
```
The other edited files were already in the before list, so they do not show as new lines: ` M firestore.rules`,
` M storage.rules`, `?? docs/PHASE_68A_STATUS.md`, `?? src/pages/CustomerInstrumentPage.tsx` (untracked since Phase 68).
No file outside the allowed list was touched.

## 8. How it behaves

- History is one table: Date | Work | Certificate / Ref. No. | Due date | Status | Job / Details. Newest first, undated last;
  same date → calibrations first, then entries newest-created first. Calibration rows render the same cells as before.
- Entry row: date, type label (Other → typed name) + grey "Edited" badge when it has revisions, Reference No., "—", Done/Pending/"—",
  "Details". Details row: description, performed by, file links (name + size, new tab), "Entered by X on date", Edit,
  "Previous versions (n)" (newest previous first, each "Saved by X on DD/MM/YYYY" + its fields).
- "Add work entry" opens the inline form (same form prefilled for Edit). Files are checked when chosen; refused ones are named
  and not added. Save: create/update first, then files one by one; a failed file does not undo the entry and the message names
  it. Edit with no field change and no file → "No changes to save." (nothing written).
- Unsaved instrument: button disabled + "Save the instrument data first to add work entries."
- No delete or remove control anywhere. Nothing reads these entries outside this page (R18): statuses, counts, Follow-up,
  portal, certificates and PDFs are untouched.

## 9. Not verified

- **Nothing was checked in the browser.** The built-in browser opened the dev server at the sign-in page; it needs the owner's
  sign-in. All "Done when" steps 3–8 are the owner's.
- **Rules not deployed.** Until `firestore.rules` is deployed, a saved instrument's page shows "Could not load the work entries"
  above the History (the calibration rows still show). Deploy Firestore + Storage rules before or with hosting.
- The rules blocks were not run in the emulator; checked by reading only.
- The edit transaction and attachment append were not run against Firestore (no writes allowed in this phase); the pure parts
  are tested.

## 10. Owner ruling after the build (2026-11-04): photos JPG/PNG/HEIC only

The prompt's `image/*` would have allowed SVG, which can run script when opened from Storage. Owner ruled: limit photos to
JPG, PNG and HEIC.
- `customerInstrumentLog.ts`: `ACCEPTED_TYPE` image part is `image/(jpeg|png|heic|heif)`; extension fallback adds
  jpg/jpeg → image/jpeg, png → image/png, heic → image/heic (Windows browsers often give HEIC no type). `image/heif` is
  accepted too because some devices report HEIC photos with it.
- `storage.rules` block: same pattern `image/(jpeg|png|heic|heif)`.
- Page: file picker list `.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.heic`; hint and refusal text say "JPG/PNG/HEIC photo".
- Test 3c: jpg, HEIC with no type, png by extension accepted; svg, gif, webp refused.
- Note: HEIC files are stored and linked as they are. A PC browser that cannot show HEIC will download the file instead.
