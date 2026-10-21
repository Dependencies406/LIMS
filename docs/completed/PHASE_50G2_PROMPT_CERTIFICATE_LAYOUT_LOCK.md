# Phase 50G2 — A certificate remembers its layout (lock at first final print, admin change)

## Model and effort
**Claude Opus 5.5 · Effort: High**
A new service, two new Firestore rules blocks and one screen component with no test of its own. The design
is settled below. The hard part is that the failure is silent: a reprint that quietly uses the live
template instead of the locked version, or a final certificate shown before its lock is written, looks
fine on the day and only shows when a customer compares two copies of the same certificate. Stop the
session (do not work around it) if: the baseline differs from the one below, an anchor below is not
where this prompt says, an existing test fails after your change, or `fakeFirestore.ts` cannot do what
Task 1.4 asks.

## Context for a fresh session
- Governing: `docs/PHASE_50_STATUS.md` ("Owner decisions for 50G"). Previous phase:
  `docs/completed/PHASE_50G1_RESULT.md` (versions live in `pdfTemplateVersions/<templateId>_v<n>`, a
  template's `metadata.version` = stored `currentVersion ?? 1`). Record lifecycle: `docs/adr/ADR-005-record-lifecycle.md`.
- Baseline after 50G1: `npm test` **197 files / 3478 tests**, `npx tsc --noEmit` 0 errors.
- Owner decisions (2026-10-16), Calibration certificates (records) ONLY:
  1. The layout (PDF template + version) is locked the first time the certificate of an **Approved or
     Superseded** record is generated on screen. A DRAFT preview (draft / committed / reviewed) never locks.
     If the missing-data warning appears and the user presses Cancel, nothing is locked.
  2. Every later print of that record uses the locked template + version automatically: no picker.
  3. An **Admin** may change the layout: "Change layout" → picker → confirm → the record now uses the
     chosen template at its CURRENT version. Who and when are kept, as an immutable history line. No
     reason box. Choosing the same template again moves it to that template's current version.
  4. A revised record (revision) is a new record: it locks at its own first final print (no inheritance).
  5. A locked template that is archived later still reprints. Records approved before 50G2 lock at their
     next final print.
  6. (For 50G3, NOT built here) Reset of a template's versions will be refused when ANY certificate has
     EVER been locked to that template, even if later changed. So the history must be queryable by
     template: every lock and every change is an immutable event carrying the templateId.
- Verified by the planner on 2026-10-16 (sizes / mtimes):
  `src/components/TemplateBasedRecordPdfGenerator.tsx` 7,828 bytes 2026-10-12;
  `src/services/pdfTemplateService.ts` 12,790 bytes 2026-10-16; `firestore.rules` 46,592 bytes 2026-10-16;
  `src/hooks/useTemplatePdfWorkflow.ts` 7,221 bytes 2026-08-03;
  `src/services/recordTemplatePrintService.ts` 6,867 bytes 2026-10-16.
  - Today every record print opens the picker and nothing remembers the choice:
    `TemplateBasedRecordPdfGenerator.tsx` `handleStart` `:56-75` ends in `wf.setShowTemplateSelector(true)`
    `:74`; picker `:104-113`; preview Modal `:125-169`, opened by `!!wf.previewUrl && …` `:126`;
    "Change Template" button `:157`; `isDraft` `:51`.
  - `useTemplatePdfWorkflow.ts` `handleTemplateSelect(template)` `:104-120` validates, shows the
    missing-data warning or generates; the hook is shared with Job and Document index printing.
    It can be driven WITHOUT the picker by calling `wf.handleTemplateSelect(template)` directly.
  - `recordTemplatePrintService.generatePdfBlob(template, record, …)` `:123-149` renders whatever
    `PdfTemplate` it is given; `WATERMARK_BY_STATUS` `:38-43` (approved has none).
  - `pdfTemplateService.ts`: `VERSIONS_COLLECTION` `:29`; `documentToTemplate` `:95` (normalises
    elements/pages with `withPaginationDefaults`, sets `metadata.version`); `getTemplate` `:192-201`;
    `getVersions` `:282-288`. An archived template still loads through `getTemplate` (50G1).
  - Approved records cannot be written by the client: `firestore.rules` `records` block `:329-465` allows
    only listed status transitions with `hasOnly([...])` key lists → **the lock is NOT stored on the
    record**; it lives in its own collections. The `records` block is not touched.
  - Admin on screen: `useAuth().isAdmin` (`AuthContext.tsx:96`, role lower-cased == 'admin'), as the Void
    button `RecordEntryPage.tsx:1664`. Admin in rules: `callerRole() == 'admin'`, as the void transition
    inside the `records` block.
  - Every screen test that renders `RecordEntryPage` mocks `TemplateBasedRecordPdfGenerator` whole (7 files
    in `src/pages/__tests__/` + `src/modules/recorder/components/__tests__/phase50d3RemarkBox.test.tsx`),
    and no test renders the generator itself → its internals can change without touching those tests.
  - `src/services/__tests__/firestoreRulesPdfTemplateVersions.phase50g1.test.ts` requires that ONLY
    comments/whitespace sit between the `pdf_templates`, `pdfTemplateVersions` and `pdfTemplateArchive`
    blocks → new blocks go directly AFTER the `records` block (before `recordNumberCounters`, `:467`).
  - `TemplateSelectorModal` props `:14-22`: `onCreateNew` is optional; archived templates are already hidden.
  - `PdfTemplateHistoryModal.tsx` `formatSavedAt` `:20` — date format to reuse (DD/MM/YYYY HH:mm).
- The problem: an Approved certificate can be reprinted with any template, and an edited template changes
  every past certificate on reprint. ISO 17025 needs a reprint to be the same document as the one issued.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50G2_PROMPT_CERTIFICATE_LAYOUT_LOCK.md — this file
  - docs/completed/PHASE_50G1_RESULT.md §4, §6 — the version model this builds on
  - src/components/TemplateBasedRecordPdfGenerator.tsx — the screen you change
  - src/hooks/useTemplatePdfWorkflow.ts — read only; you drive it, you do not change it
  - src/services/pdfTemplateService.ts — you add one method and extract one helper
  - firestore.rules :329-470 — where the new blocks go, and the callerRole() pattern
  - src/services/__tests__/fakeFirestore.ts — what the fake supports
  - src/services/__tests__/phase50g1PdfTemplateVersions.test.ts :1-40 — how a service test mocks Firestore
  - src/services/__tests__/firestoreRulesPdfTemplateVersions.phase50g1.test.ts — pattern for the rules text test
  - src/components/PdfTemplateHistoryModal.tsx :17-30 — date format
Do NOT survey anything else; this prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in the local folder
C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub or a cloud copy. Do not
commit, stash or switch branch; many files are uncommitted on purpose.

## Task 1 — Gate (nothing else starts until every item passes)
1.1 Baseline: npm test → expect 197 files / 3478 tests; npx tsc --noEmit → 0. Record both.
1.2 Re-check every anchor in "Context" by CONTENT; report the line numbers you actually find and the
    sizes of the five files listed. Any mismatch in meaning (not just a line shift) → STOP.
1.3 Search src/, scripts/, functions/src, firestore.rules, firestore.indexes.json for
    "certificateLayouts" and "certificateLayoutEvents" → expect no hit. Report.
1.4 Confirm fakeFirestore.ts supports, inside runTransaction: transaction.get on a doc, transaction.set
    of a NEW doc and transaction.update of an existing one; and outside it: getDoc, getDocs on
    query(collection, where('recordId','==',…)). Do NOT edit fakeFirestore.ts. If something is
    missing → STOP and report what.

## Task 2 — Data, service, rules (with tests)
2.1 Types (src/modules/pdf-template-builder/types.ts, next to PdfTemplateVersion):
    CertificateLayout { recordId; templateId; templateName; version: number;
                        setAt: string (ISO); setByUid: string; setByName: string }
    CertificateLayoutEvent { id; recordId; action: 'locked' | 'changed';
                        templateId; templateName; version: number;
                        fromTemplateId?; fromTemplateName?; fromVersion?;   // 'changed' only
                        at: string (ISO); byUid: string; byName: string }
2.2 pdfTemplateService.ts:
    a) Extract the body of documentToTemplate into templateFromData(id: string, data: DocumentData);
       documentToTemplate(doc) = templateFromData(doc.id, doc.data()) with the same "no data" throw.
       Behaviour must be byte-for-byte the same (the existing service tests prove it).
    b) getTemplateAtVersion(templateId, version): Promise<PdfTemplate | null>
       - version doc pdfTemplateVersions/<templateId>_v<version> exists →
         templateFromData(templateId, { ...content, currentVersion: version })
       - it does not exist → live getTemplate(templateId); return it only if its metadata.version ===
         version (a template never saved since 50G1 is version 1 and its live content IS version 1);
       - otherwise null.
2.3 New file src/services/certificateLayoutService.ts. Collections:
    certificateLayouts/<recordId>      — the CURRENT lock (one doc per record)
    certificateLayoutEvents/<recordId>_<Date.now()>_<action> — immutable history
    Final status = 'approved' | 'superseded'.
    a) getLayout(recordId): CertificateLayout | null
    b) getLayoutEvents(recordId): events of that record, oldest first (sort in code; no new index)
    c) lockOnFirstFinalPrint(record, template, actor): in ONE runTransaction:
       - record.status not final → throw Error("Only an approved or superseded certificate is locked.")
       - lock doc exists → write NOTHING, return the existing lock
       - else set the lock { templateId: template.id, templateName: template.name,
         version: template.metadata?.version ?? 1, setAt now, setBy actor } and one 'locked' event;
         return the new lock.
    d) changeLayout(record, template, actor): in ONE runTransaction:
       - no lock doc → throw Error("This certificate has no locked layout yet. Print it first.")
       - same templateId AND same version → throw Error(`This certificate already uses "<name>" Version <n>.`)
       - else update the lock to the new template/version/setAt/setBy and write one 'changed' event
         carrying from* = the previous lock.
    e) resolveLockedTemplate(layout): pdfTemplateService.getTemplateAtVersion(...); null → throw
       Error(`The layout locked to this certificate ("<templateName>" Version <n>) no longer exists — it cannot be printed.`)
    The actor is pdfTemplateActorOf(currentUser) (types.ts, 50G1).
2.4 firestore.rules — two new TOP-LEVEL blocks directly after the records block (after :465, before the
    "Record Number Counters" comment). Each defines its own callerRole() exactly as the records block does.
    match /certificateLayouts/{recordId}:
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.recordId == recordId && request.resource.data.setByUid == request.auth.uid && get(/databases/$(database)/documents/records/$(recordId)).data.status in ['approved', 'superseded'];
      allow update: if request.auth != null && callerRole() == 'admin' && request.resource.data.recordId == recordId && request.resource.data.setByUid == request.auth.uid;
      allow delete: if false;
    match /certificateLayoutEvents/{eventId}:
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.byUid == request.auth.uid && get(/databases/$(database)/documents/records/$(request.resource.data.recordId)).data.status in ['approved', 'superseded'] && (request.resource.data.action == 'locked' || (request.resource.data.action == 'changed' && callerRole() == 'admin'));
      allow update: if false;
      allow delete: if false;
    Nothing else in firestore.rules changes.
2.5 Tests (new files only):
    src/services/__tests__/phase50g2CertificateLayout.test.ts (fakeFirestore), at least:
      - first final print of an approved record writes the lock + exactly one 'locked' event
      - a second call writes nothing and returns the first lock (even with another template)
      - superseded locks; draft / committed / reviewed / voided are refused and write nothing
      - THE KEY TEST: lock template T at version 2, then updateTemplate(T) (→ v3, live content changed);
        resolveLockedTemplate returns the v2 content, not the live one
      - a template never saved since 50G1 (no currentVersion, no version doc) locks as version 1 and
        resolves to its live content; after it is saved once, the lock still resolves to the old content
      - an archived locked template still resolves
      - changeLayout: update + one 'changed' event with from*/to; same template+version refused;
        no lock → refused; events never updated (count grows, old ones unchanged)
      - getTemplateAtVersion returns null when neither the version doc nor a matching live version exists
    src/services/__tests__/firestoreRulesCertificateLayouts.phase50g2.test.ts (text only, like 50G1):
      the exact allow lines above; both blocks top-level, directly after the records block; one match
      block each; the records block text identical to before (compare with a copy taken in Task 1).

## Task 3 — The record print screen (TemplateBasedRecordPdfGenerator.tsx only)
3.1 isFinal = record.status is 'approved' or 'superseded'. For a final record load getLayout +
    getLayoutEvents on mount and after every lock/change.
3.2 Print, final record WITH a lock: resolveLockedTemplate → wf.handleTemplateSelect(resolved). The
    picker never opens. A resolve error shows in red like wf.error.
3.3 Print, final record WITHOUT a lock: picker as today. After a template is chosen and the PDF is
    generated (wf.previewUrl set, missing-data warning not showing), call lockOnFirstFinalPrint with
    wf.selectedTemplate BEFORE the preview Modal is allowed to open: the Modal's open condition gains
    "and, for a final record, the lock for the rendered template is confirmed". Then:
      - lock fails → wf.reset() and red text: "The certificate layout could not be locked, so the certificate is not shown: <message>"
      - the returned lock names another template or version (someone locked it first) → wf.reset() and red
        text: "This certificate was just locked to "<name>" Version <n> by <byName>. Press Print Certificate again."
      - Cancel on the missing-data warning → no lock call.
3.4 Non-final records (draft / committed / reviewed): behaviour exactly as today, never call the lock.
3.5 "Change Template" in the preview Modal: shown only for non-final records.
3.6 Under the trigger, for a final record with a lock, small grey text:
      Certificate layout: <templateName> · Version <n>
    and one line per event, oldest first, date as formatSavedAt in PdfTemplateHistoryModal:
      Locked: <templateName> v<n> — <DD/MM/YYYY HH:mm> by <byName>
      Changed from <fromName> v<fromVersion> to <templateName> v<n> — <DD/MM/YYYY HH:mm> by <byName>
3.7 Admin only (useAuth().isAdmin), final record with a lock: a "Change layout" link next to that line.
    It opens a second TemplateSelectorModal (scope "calibrationRecords", NO onCreateNew). On select:
      window.confirm(`Future prints of this certificate will use "<new name>" (Version <new n>) instead of "<old name>" (Version <old n>). Copies already printed are not changed. Continue?`)
    OK → changeLayout(record, template, actor) → reload → green text "Layout changed." Any error → red text.
    No signed-in user → red text, nothing written (as 50G1 §6 finding 3).
3.8 Test (new file) src/components/__tests__/phase50g2CertificateLayoutScreens.test.tsx — mock
    certificateLayoutService, recordTemplatePrintService/pdf rendering as needed, and useAuth. At least:
    approved without lock → picker, lock called once with the chosen template, preview opens only after
    the lock resolves; lock rejects → no preview, red message; approved with lock → no picker,
    getTemplateAtVersion/resolveLockedTemplate used, preview opens; "Change Template" absent for
    approved, present for committed; draft/committed never call lock; "Change layout" shown for admin
    only; confirm OK → changeLayout called; confirm Cancel → not called; history lines rendered.

## Task 4 — docs housekeeping
List the docs/ root. Any PHASE_* prompt/result/correction file of a CLOSED phase (not 50G2) or a finished
STATUS file → move it to docs/completed/ and list each move. Expected: nothing to move. Do not edit
PHASE_50_STATUS.md (the planner updates it after verification).

## Task 5 — Report
Write docs/PHASE_50G2_RESULT.md containing:
  - pre-work output (full paths)
  - test files/tests and tsc before and after, with the arithmetic of the difference
  - Task 1 results (anchors table, searches, fake capability)
  - the diff of every CHANGED existing file (this phase's hunks only, as 50G1 §4 did), and the list of
    new files
  - `git status --short` entries gained this session
  - anything in this prompt that proved wrong, and every decision you took that the prompt did not state
  - Thai owner steps (ขั้นตอนสำหรับเจ้าของ): deploy order and the owner check below, written for him

## Constraints
  - Touch ONLY: TemplateBasedRecordPdfGenerator.tsx, pdfTemplateService.ts,
    src/modules/pdf-template-builder/types.ts, firestore.rules, the new
    certificateLayoutService.ts, the three new test files, the RESULT file, and Task 4 moves.
    Anything else, stop and ask.
  - Do NOT change: useTemplatePdfWorkflow.ts, recordTemplatePrintService.ts, RecordEntryPage.tsx,
    TemplateSelectorModal.tsx, PdfTemplateHistoryModal.tsx, PdfTemplateManagerModal.tsx, fakeFirestore.ts,
    the records / pdf_templates / pdfTemplateVersions / pdfTemplateArchive rules blocks, Job / Staff /
    Document index printing.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies or Firestore indexes.
  - Do NOT build 50G3 (reset), automatic template choice by equipment type, a reason box, or revert.
  - Never write the lock or its events onto the record document.
  - No commit, no deploy, no Firestore writes against the real project.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
Claude Code: Task 1 passed; all old tests still pass unchanged; the new tests pass; tsc 0; the RESULT lists
exactly the files allowed above.

Owner check (after **deploying the rules FIRST**, then running the new code — the record page reads the
two new collections, so new code with old rules fails to print any Approved certificate):
1. Settings → PDF Templates → Duplicate the certificate template → name it "TEST 50G2 - delete me".
   (Do not use the real Force certificate template: once a certificate locks to it, its version history
   can never be reset in 50G3.)
2. Open an **Approved** record (e.g. the one used for the 50E check) → Print Certificate → pick
   "TEST 50G2 - delete me" → the certificate shows, with no "Change Template" button. Close it.
   Under the button: "Certificate layout: TEST 50G2 - delete me · Version 1" and "Locked: … — <now> by <you>".
3. Edit "TEST 50G2 - delete me" (e.g. move a text box clearly) → Save.
4. Back on the record → Print Certificate → no picker; the certificate looks as in step 2 (NOT moved).
5. Click "Change layout" → pick "TEST 50G2 - delete me" again → confirm says Version 1 → Version 2 → OK
   → "Layout changed." and a new "Changed from … v1 to … v2" line → Print → the moved text box now shows.
6. Open a Draft record → Preview Certificate (Draft) → the picker still opens; no layout line appears.
