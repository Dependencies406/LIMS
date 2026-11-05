# Phase 68D — Result (2026-11-04)

State: **built, not verified in a browser. Rules edited, NOT deployed. Nothing committed.**

## 1. Pre-work
- Branch `feature/trace-ui`; `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New`.
- Dev server: `vite.js` from `C:\Users\seela\Desktop\LIMS-New\node_modules` (npm run dev, PID 35904 / 2364). Nothing runs from LIMS-New-Backup.
- `git status --short` before: 183 lines (saved as scratch `status_before.txt`); dirty tree is normal.

## 2. Gate table (Task 1)
| Prompt fact | Real | Match |
|---|---|---|
| CustomerInstrumentPage 825 lines; Photos card, logs subscription, handlers, History | 825 lines; Photos :436-483, subscription :144-150, handlers :238-340, History :517-821 | yes |
| customerInstrumentLog.ts 250 lines, listed helpers | 257 lines; all listed helpers present | yes (count off by 7) |
| customerInstrumentLogService.ts 128 lines: subscribe / create / update / addLogAttachment (writes only `attachments`) | 128 lines, same | yes |
| customerInstrumentPhotos.ts 118 lines: PhotoRecord, photosOf, currentPhoto (newest uploadedAt), photoStoragePath | same | yes |
| customerInstrumentService: toInstrument :56, save :105-138, addInstrumentPhoto :140-166 | same lines | yes |
| a) stored shape | `photos = { instrument: PhotoRecord[], nameplate: PhotoRecord[] }`; PhotoRecord `{storagePath, url, uploadedAt (ISO), uploadedBy}`; attachment `{name, path, url, contentType, size, uploadedAt, uploadedBy}` | yes |
| **`photosOf`/`recordsOf` keeps unknown keys** | **No — it copies only the 4 known keys**, so a `hidden` flag would be dropped on read. Fixed: `hidden: true` is read when present (key absent otherwise, so the 68A `toEqual` test is unchanged). | **design-relevant, fixed** |
| b) user fields (useUsers / AuthContext `User`) | `uid`, `email`, `displayName?`, `firstName`, `lastName`, `role` | yes |
| c) route | `customers/:customerCode/instruments/:serialKey` in App.tsx :116, a child of the `ProtectedRoute` + `Layout` route (any signed-in user) | yes |
| d) admin helper in firestore.rules | **No shared helper.** `getUserRole()` lives only inside `/users`, `callerRole()` only inside `/customers`; other blocks inline `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin'`. I added a block-local `isAdminCaller()` using that same expression. storage.rules has **no** admin check and **no** `firestore.get` — new for this project. | partly |
| e) firebase.ts exports | `deleteObject`, `deleteDoc` already exported; firebase.ts not changed | yes |
| f) callers | `currentPhoto`: only the instrument page :443. Inline Details state (`openLogId`, `openRevisionsId`): only the instrument page. | yes |

Other findings (not design-changing):
- **Role case:** client `isAdmin` is `role.toLowerCase() === 'admin'`; rules compare `== 'admin'` exactly. A user whose stored role is e.g. `'Admin'` would see the Delete buttons and be refused by the rules. Same mismatch noted before in 50G3.
- Performed by uses `useAuth().currentUser` (same `User` type as `useUsers()` entries, already loaded because AuthProvider renders children after sign-in) instead of looking the user up in the `useUsers()` list.

## 3. Test fail-then-pass (Task 2)
- New file `src/services/__tests__/phase68dInstrumentRecord.test.ts` (8 tests), run alone before any code: **7 failed, 1 passed** (the "no hidden flags behaves as before" test). Scratch `test68d_fail.txt`.
- After the code: first run 1 failure (`performerName` left a double space for `' Somchai '` + `'Jaidee '`); fixed by trimming each part. Then **4 files / 34 tests passed** (68D + 68, 68A, 68B, unchanged). Scratch `test68d_pass.txt`.

## 4. Suite, tsc, build (Task 7)
- Baseline before Task 2: **269 files / 4824 tests, exit 0**.
- After: **270 files / 4832 tests, exit 0**, no failing test (+1 file, +8 tests). The known RPC-timeout exit 1 did not occur in either run.
- `npx.cmd tsc --noEmit -p tsconfig.json`: exit 0 (tsconfig includes `src`; `noUnusedLocals` is off, so unused imports were checked by hand).
- `npm.cmd run build`: exit 0 (only the usual chunk-size warning).

## 5. Files changed (post-edit lines)
- `src/services/customerInstrumentLog.ts` (278): `performerName`, `attachmentsWithout` added before `formatFileSize`; header comment updated.
- `src/services/customerInstrumentPhotos.ts` (154): `PhotoRecord.hidden?`, `recordsOf` reads it, `currentPhoto` skips hidden, new `photosAfterDelete`.
- `src/services/customerInstrumentLogService.ts` (195): `subscribeToInstrumentLog`, `deleteLogAttachment`, `deleteInstrumentLog`. `createInstrumentLog`, `updateInstrumentLog`, `addLogAttachment` untouched.
- `src/services/customerInstrumentService.ts` (204): `deleteInstrumentPhoto`. `saveCustomerInstrument`, `addInstrumentPhoto` untouched.
- `src/components/customers/InstrumentLogForm.tsx` (new, 271): the Add/Edit form moved out; owns state, validation, file checks, save and upload; Performed by read-only.
- `src/pages/InstrumentLogEntryPage.tsx` (new, 258): entry page; Edit (same form), Previous versions, admin-only Delete file / Delete entry (`window.confirm`); not-found message; entry delete returns to the instrument page.
- `src/pages/CustomerInstrumentPage.tsx` (519, was 825): history column "Details" with a Details link per work-entry row (calibration row still links to its Job); inline Details row and inline Edit removed; Add uses the form; admin-only "Delete photo" under each shown photo. Data card, Calibration status and calibration-row cells untouched.
- `src/App.tsx`: one import + route `customers/:customerCode/instruments/:serialKey/logs/:logId` (:117-118).
- `firestore.rules`: `customerInstruments` (:105-127) — photo count may shrink only for admin; `customerInstrumentLogs` (:129-157) — delete admin only, `attachments` may shrink only for admin. No other rule changed.
- `storage.rules` (:71-95): delete allowed on the 68A photo path and the 68B log-file path only for admin (`firestore.get(...users/{uid}).data.role == 'admin'`); update stays false.
- `docs/PHASE_68B_STATUS.md`: 68D row "built, not verified"; R20–R24 added; R10 and R16 marked changed.

`git status --short` vs `status_before.txt`: new files `InstrumentLogForm.tsx`, `InstrumentLogEntryPage.tsx`, `phase68dInstrumentRecord.test.ts`; `firestore.rules` was already modified before (line only differs by a BOM artefact in the scratch file). All other 68-series files were already modified/untracked before. Line endings: 0 CR bytes in every file touched (LF).

## 6. Known gaps and not verified
- **Known gap (as stated in the prompt):** the rules cannot compare array elements, so a crafted write could set `hidden` on a photo without deleting anything; non-admins can still do that (it does not shrink the count). Not fixed.
- Photo delete order: Firestore transaction first, then the Storage object. If the Storage delete fails (not "not found"), the photo is already gone from the page and a message says its stored file could not be deleted; the orphan stays in Storage.
- Entry delete: files are deleted one by one; on a failure the entry is kept and the message names that file. A file record with no `path` field is skipped in Storage and cannot be removed singly (none created by the app).
- The entry page does not check that the entry belongs to the instrument in the URL.
- **Not verified:** rules were not compiled or deployed (no dry run) — the `data.get('photos', {}).get('instrument', [])` map-get syntax and `firestore.get` in storage.rules are untested until deployed. Storage reading Firestore is **new** for this project; Firebase may ask to allow it on deploy. No browser check, no real Firestore/Storage write or delete, no non-admin account tried. The pages have no component tests; only the pure helpers are tested.
- Nothing deployed, committed, pushed, or written to Firestore/Storage.
