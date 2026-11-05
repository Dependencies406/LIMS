# Phase 68A — Instrument photo and nameplate photo: RESULT (2026-11-03)

Built as specified, with no STOP. Nothing was deployed, nothing was written to Firestore or Storage, nothing was committed.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)
- `git branch` → `* feature/trace-ui`
- `git worktree list` → `C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]` (one worktree only)
- `Get-CimInstance Win32_Process -Filter "Name='node.exe'"` → 12 node processes. 10 are `@modelcontextprotocol/server-pdf --stdio`
  (the PDF viewer, under `C:\Users\seela\AppData\Local\npm-cache\_npx\...`). The other two are the dev server:
  PID 35904 `npm-cli.js run dev` and PID 2364 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`.
  **The dev server runs from `C:\Users\seela\Desktop\LIMS-New`**, which is where these edits went. Nothing runs from `LIMS-New-Backup`.
- `git status --short` before: 158 lines (saved to scratch `status_before.txt`).

## 2. Task 1 — gate (real lines)
| Prompt fact | Found | Match |
|---|---|---|
| CustomerInstrumentPage.tsx 12,069 bytes | 12,069 | yes |
| imports :1-20, `formatDateDMY` :6 | :1-20, :6 | yes |
| subscription :57-67 (`subscribeToCustomerInstruments`) | :57-67 | yes |
| `item` :69-72 | :69-72; `instrument: CustomerInstrument \| null` at customerInstrumentList.ts:71, comment "null when the instrument is known only from job items" | yes |
| `handleSave` :102-131 | :102-131 | yes |
| data card opens :140, `message` :218-222, closes :223, `Calibration status` :225 | :140, :218-222, :223, :225 | yes |
| customerInstrumentService.ts 4,188 bytes | 4,188 | yes |
| imports from `./firebase` :1-13 | :1-13 | yes |
| `toInstrument` :29-51 | :29-51 | yes |
| update path :122, create path `addDoc` :125 | :122, :125 | yes |
| `InstrumentFields` :14-26, `CustomerInstrument` :29-40 | :14-26, :29-40 | yes |
| phase68CustomerInstruments.test.ts:55 `stored()` | :55 `function stored(overrides: Partial<CustomerInstrument> = {}): CustomerInstrument` | yes |
| firebase.ts `storage` :55, export block :67-98 | :55, :67-98; `storageRef` = `ref as storageRef` (:36), exported :92; `uploadBytesResumable` :93, `getDownloadURL` :94, `runTransaction` :88, `serverTimestamp` :81, `doc` :75 | yes |
| `arrayUnion` not exported | not in firebase.ts at all | yes |
| equipmentFileService.ts:87-122 upload pattern | :87-125 (`ref` → `uploadBytesResumable` → `getDownloadURL(uploadTask.snapshot.ref)`) | yes |
| storage.rules staff block :66-69, default deny :71 | :66-69, :71-74 | yes |
| firebase.json:25-26 | :25 `"storage": {`, :26 `"rules": "storage.rules"` | yes |
| firestore.rules customerInstruments: update while `customerCode` and `serialKey` unchanged | :108-117: update needs `request.resource.data.customerCode == resource.data.customerCode && ...serialKey == resource.data.serialKey`; delete `false` | yes |

**Save cannot touch photos.** `saveCustomerInstrument` builds `data` at :103-119 with exactly: customerCode, serialNumber, serialKey,
name, dossierNo, dossierKey, assetTag, manufacturer, model, type, location, softwareName, softwareVersion, updatedAt, updatedBy.
There is no `photos` key. `updateDoc` (:122) changes only the keys it is given, so stored photos stay. The page passes
`{ ...form, serialNumber, customerCode }`, where `form` is `{ ...item.display }` (`InstrumentFields`, built field by field in
`displayFromInstrument`, customerInstrumentList.ts:105-118), and the service ignores any extra key in any case.

**No other writer.** Grep for `CUSTOMER_INSTRUMENTS_COLLECTION` / `customerInstruments` over the repo (node_modules, dist and
LIMS-New-Backup excluded; functions/ and scripts/ included): code hits are in customerInstrumentService.ts only (:23 constant,
:60/:83 reads, :122 update, :125 create), plus firestore.rules:108 and docs.

Firebase names used: `auth`, `db`, `storage`, `doc`, `serverTimestamp`, `runTransaction`, `storageRef`, `uploadBytesResumable`, `getDownloadURL`.

## 3. Test first, then green
- `src/services/__tests__/phase68aInstrumentPhotos.test.ts` written first. Run alone → **FAIL**:
  `Error: Cannot find module '../customerInstrumentPhotos'`, Test Files 1 failed, no tests (scratch `test68a_fail.txt`).
- After creating `customerInstrumentPhotos.ts` → **5/5 pass** (scratch `test68a_pass.txt`). Tests 1-5 are the five required cases.

## 4. Suite, tsc, build (run one after another; full output kept in scratch)
| Run | Files | Tests | Failing | Exit |
|---|---|---|---|---|
| Baseline `npx.cmd vitest run --testTimeout=30000` | 265 passed | 4795 passed | none | 1 |
| After | **266 passed** (+1) | **4800 passed** (+5) | none | 1 |
| `npx.cmd tsc --noEmit -p tsconfig.json` | | | | **0** (no output) |
| `npm.cmd run build` | 1038 modules | | | **0** |

Both vitest exit-1s come from the known worker RPC timeout only: `Error: [vitest-worker]: Timeout calling "onTaskUpdate"`
(2 errors in the baseline, 1 after). No test failed in either run. Scratch files: `suite_before.txt`, `suite_after.txt`,
`tsc.txt`, `build.txt`.

## 5. Files changed (post-edit lines)
| File | Change |
|---|---|
| `src/services/customerInstrumentPhotos.ts` (new, 118 lines) | `PhotoKind`, `PHOTO_KINDS` (`{ kind, label }[]`), `PhotoRecord`, `InstrumentPhotos`, `PHOTO_MAX_EDGE` 2000, `PHOTO_JPEG_QUALITY` 0.85, `photosOf`, `currentPhoto`, `photoStoragePath`, `fitWithin`, `isAcceptedImage`, `shrinkImage`. No canvas code at module top level |
| `src/services/__tests__/phase68aInstrumentPhotos.test.ts` (new, 65 lines) | 5 tests |
| `src/services/customerInstrumentList.ts` | type import :6; optional `photos?: InstrumentPhotos` :41-42. Nothing else |
| `src/services/customerInstrumentService.ts` | imports :1-22 (`storage` :4, `runTransaction`/`storageRef`/`uploadBytesResumable`/`getDownloadURL` :15-18, photos module :22); `toInstrument` `photos: photosOf(data.photos)` :56; `addInstrumentPhoto` :140-166. `saveCustomerInstrument` unchanged (now :105-138) |
| `src/pages/CustomerInstrumentPage.tsx` | `useRef` :1; `addInstrumentPhoto` :16; photos imports :21-27; `formatUploadedAt` :33-39; photo state :60-63; `handlePhotoChosen` :154-179; "Photos" heading + card :273-320 (between the data card and "Calibration status", now :322). Nothing else changed |
| `storage.rules` | blank line :70 + new block :71-78, after the staff block, before the default deny (:80). No other rule changed. **Not deployed** |
| `docs/PHASE_68A_RESULT.md` (new), `docs/PHASE_68_STATUS.md` | this report; 68A row + R9-R12 |

`git status --short` after (before these two docs): 161 lines. The diff against "before" is exactly `M storage.rules`,
`?? src/services/__tests__/phase68aInstrumentPhotos.test.ts` and `?? src/services/customerInstrumentPhotos.ts`. The other three edited
files were already `??` (untracked since Phase 68), so git status does not show their change. `docs/PHASE_68A_RESULT.md` adds one more
`??` line; `docs/PHASE_68_STATUS.md` was already `??`. All edited files keep LF line endings (0 CR bytes, checked).

## 6. Prompt facts found wrong / decisions to note
I did not find a stated fact that is wrong. Every anchor matched. Points for the planner:
1. **`formatDateDMY` does not fit `uploadedAt`.** It accepts only `YYYY-MM-DD` (`isValidDateOnly`, customerEquipmentHistory.ts:73-77).
   An ISO timestamp would print "—". The page converts the ISO time to the **local** date and then calls `formatDateDMY`
   (`formatUploadedAt`). Slicing the ISO string would give the UTC date, a day early for uploads between 00:00 and 07:00 Thai time.
2. **Append keeps the stored lists as they are.** `addInstrumentPhoto` appends to the raw `photos[kind]` array read in the
   transaction, not to the `photosOf()` cleaned list. That way a stored entry `photosOf` would hide is never dropped from the record (R9).
   The other kind's list is written back unchanged.
3. **`shrinkImage` paints a white background first.** JPEG has no transparency, so a transparent PNG would come out black without it.
4. **Same upload state for both steps.** "Uploading..." shows (and both buttons are disabled) from the moment a valid file is chosen,
   so it covers the shrink as well as the upload.
5. `isAcceptedImage` accepts every `image/*`. An iPhone HEIC chosen on a PC that cannot decode it gets the "could not be read" message.
   A picker that reports an empty `file.type` gets the "Please choose a photo" message.
6. The shown photo is the newest `uploadedAt`, and that is the uploading device's clock. A device with a wrong clock could make an
   older upload look newest.
7. The download URL carries a token and opens for anyone who has the link. The Storage `read` rule covers SDK reads only. The URL is
   kept in Firestore, which only signed-in users can read. Photos are not in the portal, lists or certificates.
8. "Done when" item 2 says to deploy the storage rules. The constraints say **do NOT deploy**, so I did not. That step is the owner's.
   **Until the storage rules are deployed, every upload is refused** (default deny) and the page shows "Could not upload the photo".
   No Firestore rule change is needed.

## 7. Not verified (no signed-in session, rules not deployed, canvas not testable in vitest)
Browser checks ("Done when" 3-7): the greyed-out buttons and note for an unsaved instrument, a real upload from a PC and a phone,
EXIF rotation of a portrait phone photo, how readable the nameplate is after shrinking, the file size in Firebase Console, an old file
staying after "Change photo", and photos surviving an Edit → Save. `shrinkImage` and `addInstrumentPhoto` have no unit tests.
The pure helpers (`fitWithin`, `photoStoragePath`, `currentPhoto`, `photosOf`, `isAcceptedImage`) are covered by tests 1-5.
tsc and the build cover the page and the service compiling.
