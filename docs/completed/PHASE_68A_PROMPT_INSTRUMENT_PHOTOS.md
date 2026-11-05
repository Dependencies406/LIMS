# Phase 68A — Instrument photo and nameplate photo on the instrument page

## Model and effort
**Claude Opus 5.5 · Effort: High**
One new pure module + test, additions to one service and one page, one new block in storage.rules. The hard part is
silent: an instrument Save that overwrites the photo list, or a storage rule that lets photos be deleted, still looks
fine on screen. The pure test goes first (Task 2) and the gate (Task 1) proves Save cannot touch photos.
**STOP rather than work around it** if:
- any anchor below does not match by content;
- `saveCustomerInstrument`'s update path would write or clear a `photos` field;
- an existing test would have to change for your code to pass;
- the photo cannot be shrunk without a new dependency.

## Context for a fresh session
Previous phase: `docs/completed/PHASE_68_PROMPT_CUSTOMER_INSTRUMENT_REGISTER.md`, `docs/completed/PHASE_68_RESULT.md`
(265 files / 4795 tests, exit 1 from the known vitest worker RPC timeout only). Series status: `docs/PHASE_68_STATUS.md`.

Verified facts (planner read the real repo 2026-11-03; locate by CONTENT and report the lines you find):
- `src/pages/CustomerInstrumentPage.tsx` (12,069 bytes): imports :1-20 (`formatDateDMY` :6); instruments subscription
  :57-67 (`subscribeToCustomerInstruments`, live); `item` :69-72 (`item.instrument` is the stored document or `null`
  when the instrument is known only from jobs); `handleSave` :102-131; data card opens :140, `message` paragraph
  :218-222, card closes :223; `<h2 ...>Calibration status</h2>` :225.
- `src/services/customerInstrumentService.ts` (4,188 bytes): imports from `./firebase` :1-13; `toInstrument` :29-51;
  `saveCustomerInstrument` update path `updateDoc(doc(db, CUSTOMER_INSTRUMENTS_COLLECTION, existingId), data)` :122 —
  `data` lists the 10 fields + keys + updatedAt/updatedBy only, no `photos`; create path `addDoc` :125.
- `src/services/customerInstrumentList.ts`: `InstrumentFields` :14-26, `CustomerInstrument` :29-40 (extends it).
  `src/services/__tests__/phase68CustomerInstruments.test.ts:55` builds `CustomerInstrument` literals (`stored()`), so
  any new field on `CustomerInstrument` must be OPTIONAL.
- `src/services/firebase.ts`: `storage` :55; export block :67-98 includes `storageRef` (alias of `ref`),
  `uploadBytesResumable`, `getDownloadURL`, `runTransaction`, `serverTimestamp`, `doc`. `arrayUnion` is NOT exported.
  Pattern for uploads: `src/services/equipmentFileService.ts:87-122`.
- `storage.rules`: no path for `customerInstruments` → falls to `// Default: deny everything else` :71. Staff block
  :66-69 is the last block before it. `firebase.json:25-26` points storage at `storage.rules`.
- `firestore.rules` `match /customerInstruments/{instrumentId}` (Phase 68): update allowed to any signed-in user while
  `customerCode` and `serialKey` stay the same → a `photos` field needs NO Firestore rule change.

### The problem
The instrument page has no place for pictures. The owner wants two optional photos per instrument — the instrument
itself and its nameplate — shown on the instrument data page.

### Owner rulings (2026-11-03)
- R9  A new photo replaces the shown one; the old photo is KEPT in storage and in the record, just not shown.
- R10 No remove button — a photo can only be changed. Same authority as editing instrument data (R6: any signed-in user).
- R11 The system shrinks the photo before storing; nameplate text must stay readable.
- R12 Photos only for a SAVED instrument (`item.instrument !== null`). Unsaved → buttons disabled with a short note.

### Planner design decisions (yours to implement, not to re-decide)
- Stored on the instrument document: `photos: { instrument: PhotoRecord[]; nameplate: PhotoRecord[] }`,
  `PhotoRecord = { storagePath, url, uploadedAt (ISO string), uploadedBy (uid) }`. Appended, never removed.
  The shown photo = newest `uploadedAt`. (`serverTimestamp()` is not allowed inside arrays → ISO string; the document's
  own `updatedAt`/`updatedBy` are set with `serverTimestamp()` / uid as today.)
- Storage path: `customerInstruments/{instrumentId}/photos/{kind}_{Date.getTime()}.jpg` — every upload a new file.
- Shrink in the browser with a canvas (no dependency): longest edge at most 2000 px (never enlarge), JPEG quality 0.85,
  content type `image/jpeg`. Load the file through an `<img>` element (browsers apply the phone's EXIF rotation).
- File input `accept="image/*"` without `capture` (phone offers camera or gallery; PC offers files).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_68A_PROMPT_INSTRUMENT_PHOTOS.md — this file (rulings and design are binding)
  - src/pages/CustomerInstrumentPage.tsx — the page you change
  - src/services/customerInstrumentService.ts — the service you extend
  - src/services/customerInstrumentList.ts :1-45 — the types
  - src/services/equipmentFileService.ts :80-125 — upload pattern only
  - src/services/firebase.ts :50-100 — export names
  - storage.rules — where the new block goes
Do NOT survey anything else; this file is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal. Save `git status --short` before and after.
Baseline: `npx.cmd vitest run --testTimeout=30000` (not `npm test`). Expected 265 files / 4795 tests.
Keep the FULL output of every suite run in a scratch file and name any failing test. Run suite, tsc and build one
after another, never at the same time. Work on this local folder only — never GitHub or any cloud copy.

## Task 1 — Gate (report before writing code)
With file:line evidence: every anchor in "Verified facts" (report the real lines); that the update path of
saveCustomerInstrument cannot write or clear `photos` (updateDoc changes only the keys it is given); that no other
file writes customerInstruments documents (grep CUSTOMER_INSTRUMENTS_COLLECTION / 'customerInstruments');
the firebase.ts names you will use. Any mismatch → STOP and report.

## Task 2 — Pure logic + test first
Write src/services/__tests__/phase68aInstrumentPhotos.test.ts FIRST, run it (must fail: module not found), then
create src/services/customerInstrumentPhotos.ts with:
  - `PhotoKind = 'instrument' | 'nameplate'`, `PHOTO_KINDS` with labels "Instrument photo", "Nameplate photo";
  - `PhotoRecord`, `InstrumentPhotos` (types as in the design);
  - `photosOf(value: unknown): InstrumentPhotos` — missing / malformed → both lists empty; drops entries without a
    string storagePath and url;
  - `currentPhoto(list: PhotoRecord[]): PhotoRecord | null` — newest uploadedAt;
  - `photoStoragePath(instrumentId, kind, now: Date): string`;
  - `fitWithin(width, height, maxEdge = 2000): { width, height }` — keeps ratio, rounds, never enlarges;
  - `isAcceptedImage(type: string): boolean` — true for `image/*`;
  - `shrinkImage(file: File): Promise<Blob>` — the canvas step from the design (browser only; not unit-tested;
    rejects if the image cannot be decoded or toBlob returns null). No canvas code at module top level.
Required test cases (each a named test):
  1 fitWithin: 4000×3000 → 2000×1500; 3000×4000 → 1500×2000; 800×600 → 800×600
  2 photoStoragePath: 'abc','nameplate', a fixed date → 'customerInstruments/abc/photos/nameplate_<ms>.jpg';
    two different times → two different paths
  3 currentPhoto: [] → null; three records out of order → the newest
  4 photosOf: undefined, 'x', {} → both empty; drops a record without url; keeps valid ones in order
  5 isAcceptedImage: image/jpeg, image/png true; application/pdf, '' false

## Task 3 — Service + storage rule
- customerInstrumentList.ts: add OPTIONAL `photos?: InstrumentPhotos` to CustomerInstrument (type import only).
- customerInstrumentService.ts:
  - toInstrument: `photos: photosOf(data.photos)`. Nothing else in it changes.
  - new `addInstrumentPhoto(instrumentId, kind, blob): Promise<void>`: upload to photoStoragePath with
    contentType 'image/jpeg' (uploadBytesResumable, then getDownloadURL), then runTransaction: read the document,
    append `{ storagePath, url, uploadedAt: new Date().toISOString(), uploadedBy: uid }` to `photos[kind]`, write
    `photos` + `updatedAt: serverTimestamp()` + `updatedBy: uid`. Document missing → throw.
  - saveCustomerInstrument: UNCHANGED.
- storage.rules: insert after the staff block (:69), before the default deny:
      // Customer instrument photos (Phase 68A) - added, never replaced or deleted
      match /customerInstruments/{instrumentId}/photos/{fileName} {
        allow read: if request.auth != null;
        allow create: if request.auth != null &&
          request.resource.contentType == 'image/jpeg' &&
          request.resource.size < 5 * 1024 * 1024;
        allow update, delete: if false;
      }
  Do NOT deploy. Do not change any other rule.

## Task 4 — Page
CustomerInstrumentPage.tsx: insert a "Photos" card between the data card (:223) and "Calibration status" (:225):
  - two tiles side by side (stacked on a phone), one per PHOTO_KINDS: label; the current photo (object-contain,
    max height ~16rem, click opens `url` in a new tab) or a grey "No photo" box; small grey "Uploaded <date>"
    under it (formatDateDMY if it fits the value, else DD/MM/YYYY); a button "Add photo" / "Change photo" that opens a
    hidden `<input type="file" accept="image/*">`.
  - choose file → not isAcceptedImage → "Please choose a photo (JPG or PNG)."; shrinkImage fails → "This photo could
    not be read. Please use a JPG or PNG photo."; else upload with addInstrumentPhoto; button shows "Uploading..." and
    both buttons are disabled meanwhile; error → "Could not upload the photo. Please try again." Messages inline in
    the card (same style as the data card's message). The live subscription shows the new photo; no manual reload.
  - `item.instrument === null` → both buttons disabled, note: "Save the instrument data (Edit → Save) before adding
    photos."
  - No remove button. Nothing else on the page changes.

## Task 5 — Report
Write docs/PHASE_68A_RESULT.md: pre-work output; Task 1 answers with lines; test failing first then green; suite
before/after (files/tests, full output kept, failures named); tsc and build exit codes; every file changed with
post-edit line ranges; `git status --short` before/after diff; any prompt fact found wrong; what could not be
verified (no signed-in session, rules not deployed, canvas not testable in vitest).
Update docs/PHASE_68_STATUS.md: fill the 68A row ("built, awaiting planner verification"); add R9–R12 under the
owner rulings. Do NOT rename the file (the planner does at close).

## Constraints
  - Touch ONLY:
      src/services/customerInstrumentPhotos.ts (new)
      src/services/__tests__/phase68aInstrumentPhotos.test.ts (new)
      src/services/customerInstrumentList.ts (the optional field + type import only)
      src/services/customerInstrumentService.ts (toInstrument line + addInstrumentPhoto + imports)
      src/pages/CustomerInstrumentPage.tsx (imports, photo state/handler, the Photos card)
      storage.rules (the new block only)
      docs/PHASE_68A_RESULT.md (new), docs/PHASE_68_STATUS.md (68A row + R9–R12)
    Anything else: stop and ask.
  - Do NOT modify existing tests. Do NOT change firestore.rules, firebase.ts, saveCustomerInstrument,
    CustomerDetailPage, the Customers list, certificates, the portal or the Job form.
  - Do NOT add dependencies. Do NOT deploy, write to Firestore/Storage, run scripts against them, or commit.
  - Do NOT add a remove/delete button, a photo history viewer, photos in lists/certificates/portal, or History
    attachments (68B).
  - Keep the code plain and readable (owner edits HTML/CSS/JS himself): no new abstractions beyond the files named.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_68A_RESULT.md` shows the new test failing first then green, the suite above 265 files / 4795 tests with
   nothing failing, tsc and build at exit 0, and only the allowed files changed.
2. You deploy the storage rules: `firebase deploy --only storage` (then hosting as usual).
3. An instrument never saved: both photo buttons are greyed out with the "Save the instrument data" note.
4. A saved instrument: add an instrument photo from the PC and a nameplate photo from a phone camera → both show,
   and are still there after a page refresh; a portrait phone photo is not sideways.
5. Open the nameplate photo (click it): the text on the nameplate is readable. In Firebase Console → Storage the file
   is clearly smaller than the original (usually well under 1 MB).
6. Change the instrument photo → the new one shows; in Firebase Console → Storage
   `customerInstruments/<id>/photos/` still holds the old file too.
7. There is no button anywhere to remove a photo. Editing and saving the instrument data does not make the photos
   disappear.
