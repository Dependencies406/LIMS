# Phase 55 — Item Search (fill an item from a previous certificate)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to `JobModal.tsx` (204,333 bytes, used by JobsPage and JobDetailPage, six test files render it). The
hard part is not the UI: it is (a) loading jobs from inside JobModal without breaking the six existing test
files, whose `jobService` mock has no `getAllJobs`, and (b) copying exactly the right item fields — a wrong copy
puts a stale calibration date or another item's certificate number on a new job. STOP (do not work around) if
any fact in "Context" is wrong, or if the existing tests cannot stay green without editing them.

## Context for a fresh session
Previous phase: Phase 54 (closed, `docs/completed/PHASE_54_STATUS.md`). Last commit `1d40ce8`. Baseline at the
end of 54C3: 227 files / 3919 tests, tsc 0 — re-measure, do not trust this number.

Verified by the planner on 2026-10-22 from `C:\Users\seela\Desktop\LIMS-New` (locate every block by CONTENT and
report the line numbers you actually find):
- `src/types/index.ts:103-133` — `Equipment` (the job item): `name, manufacturer, model, serialNumber, assetTag?,
  calibrationPoint, calibrationMethods, accessories, machineLocation, remark, calibrationDate?, unit?, resolution?,
  id, certificateNumber?, equipmentTypeId?, spreadsheetData?, attachments?`, plus `no?`.
- `src/types/index.ts:225-262` — `Job`: `customerCode`, `status`, `equipment: Equipment[]`, `isDeleted?`, `createdAt`.
- `src/services/jobService.ts:140-163` — `getAllJobs(includeDeleted = false)` returns all non-deleted jobs,
  `createdAt` already a Date. No change to jobService is needed.
- `firestore.rules:754` — inside `match /jobs/{jobId}` (:727): `allow read: if request.auth != null;` No rules change.
- `src/services/customerEquipmentHistory.ts:70` — `formatDateDMY('YYYY-MM-DD') -> 'DD/MM/YYYY'`, anything else `'—'`.
  `:150` — Phase 44 skips `isDeleted`, `Void`, `Superseded` jobs. This phase uses the same exclusion.
- `src/components/JobModal.tsx`:
  - `:186` `currentJob` state (null for a new job). `:381` `equipment` state.
  - `:907-918` `applyCustomerFromRecord` sets `form.customerCode` when a customer is picked from the list.
  - `:944-959` `handleCompanyNameChange` clears `form.customerCode` when the typed name no longer matches.
  - `:1195-1206` `handleEquipmentTypeNameChange(index, value)` sets `name`, then resolves `equipmentTypeId`
    through `certificateNumberConfigService.getConfigByEquipmentName`.
  - `:1270-1300` `duplicateEquipment` — the precedent for "copy an item": never copies id, certificateNumber,
    attachments, spreadsheetData; never writes `undefined` (Firestore rejects it).
  - `:1629` `formDisabled = !canSave || permLoading`.
  - `:1694-1700` the in-file popup pattern: `fixed inset-0 ... z-[60]` backdrop + inner `onClick={(e) => e.stopPropagation()}`.
  - Card layout: `:2825` `equipment.map((eq, index) => {`; Duplicate icon button `:2899-2910`; its certificate
    "already has a number" check `:2993` `Boolean(String(eq.certificateNumber ?? '').trim())`.
  - Table layout: `:3357` `equipment.map((eq, index) => (`; "Dup" text button `:3460-3470`.
- The JobModal test files mock `jobService` WITHOUT `getAllJobs`, e.g. `JobModal.phase50h3.test.tsx:76-78`
  `jobService: { deleteJob: vi.fn() }`, and their job fixtures carry `customerCode: 'C1'`
  (`JobModal.phase48c`, `phase49c`, `phase50h3`, `JobModalCertificateNumberGenerateControl`, `JobAssignmentModal`).
  So the new load WILL run in those tests and `jobService.getAllJobs` will be undefined there.

The problem: when a customer brings back an instrument the lab calibrated before, staff retype every item field.
The owner wants a search button on each item: type/choose the old certificate number, and the item's details are
filled from that old item.

Owner decisions (2026-10-22), all final:
1. Source = items of this customer's jobs already in LIMS that have a certificate number. Nothing pre-LIMS.
2. Every certificate is listed (an instrument calibrated 3 times = 3 rows), newest first.
3. Copied: name (+ equipment type), manufacturer, model, serialNumber, assetTag, calibrationPoint, unit, resolution,
   calibrationMethods, accessories, machineLocation, remark.
   NOT copied — the row keeps its own value: certificateNumber, calibrationDate, attachments, plus id, no,
   spreadsheetData.
4. The result overwrites the item row whose button was pressed; if that row already has details, ask first.
5. A row that already has a certificate number cannot be searched (button disabled): that number is registered to
   the instrument in that row.
6. Customer matched by `customerCode` only, never by name (Phase 44 rule). No code (name typed by hand) = button
   disabled with an explanation. A new, unsaved job works as soon as a customer is picked.
7. Void / Superseded / deleted jobs and the job currently open are not listed.
8. Data is loaded as soon as a customer code is on the form, so the popup opens ready.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_55_PROMPT_ITEM_SEARCH.md — this file
  - src/types/index.ts:103-133 and :225-262 — Equipment and Job
  - src/services/customerEquipmentHistory.ts:60-80 — formatDateDMY (import it, do not copy it)
  - src/components/JobModal.tsx — ONLY the ranges listed in this file's Context
  - src/components/__tests__/JobModal.phase50h3.test.tsx:60-130 — how the JobModal tests mock services
Do NOT survey the codebase beyond these. The map is above.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New on this PC. Never move work to
GitHub or any cloud copy. Do not commit; do not ask the owner to commit; a dirty tree is normal.

## Task 1 — Gate (nothing else starts until this passes)
1. Run `npm test` and `npx tsc --noEmit`; record files/tests and errors as the BASELINE.
2. Check every fact in the Context list by content; report the real line numbers. Any fact wrong -> STOP and report.
3. Confirm the five JobModal test files' jobService mocks lack getAllJobs and their fixtures have a customerCode.
   If any test renders JobModal in a way where the new load cannot be made harmless WITHOUT editing that test,
   STOP and report.

## Task 2 — Pure helper: src/utils/previousCertificates.ts (new) + src/utils/__tests__/previousCertificates.test.ts (new)
No Firebase, no React. Exports:
  export interface PreviousCertificate {
    key: string;               // `${job.id}::${item.id}` — unique row key
    certificateNumber: string; // trimmed
    jobDocId: string;          // job.id
    jobId: string;             // job.jobId (display number)
    calibrationDate: string;   // the item's value, '' when missing
    item: Equipment;           // the source item, untouched
  }
  listPreviousCertificates(jobs: Job[], customerCode: string, excludeJobDocId: string | null): PreviousCertificate[]
    - customerCode trimmed; '' -> [].
    - job matches when job.customerCode?.trim() === code. Never match by name.
    - skip job.isDeleted, status 'Void' or 'Superseded', and job.id === excludeJobDocId.
    - job.equipment missing -> no items. Skip items whose certificateNumber is blank after trim.
    - sort: calibrationDate descending (valid 'YYYY-MM-DD' only; invalid/blank sort after all dated rows),
      then job.createdAt descending.
  filterPreviousCertificates(list, text): PreviousCertificate[]
    - text trimmed; '' -> list unchanged. Case-insensitive "contains" on certificateNumber only. Order kept.
  itemHasDetails(item: Equipment): boolean
    - true when any of the 12 copied fields (decision 3, equipmentTypeId excluded) is non-blank after trim.
  fillItemFromCertificate(target: Equipment, source: Equipment): Equipment
    - returns a NEW object = target with the 12 copied fields taken from source, each `source.x ?? ''`
      (overwrite, so a field missing in the source clears it), and equipmentTypeId = source.equipmentTypeId
      if non-blank, else ''.
    - keeps target's id, no, certificateNumber, calibrationDate, attachments, spreadsheetData exactly.
    - the result never contains an `undefined` value for any key it sets.
Tests (at least): customer filter by code; name-only match not taken; Void/Superseded/deleted/current job skipped;
blank certificate skipped; missing equipment array; sort by date then createdAt with blank dates last; one
instrument with 3 certificates gives 3 rows; filter case-insensitive and on certificate number only; empty
filter text; itemHasDetails true/false; fillItemFromCertificate copies the 12 fields, keeps the 6 kept fields
(including a target with a certificateNumber and attachments), clears fields absent in source, never undefined;
equipmentTypeId copied / '' when blank.

## Task 3 — Popup: src/components/ItemSearchPopup.tsx (new) + src/components/__tests__/ItemSearchPopup.test.tsx (new)
Props: itemNumber: number; certificates: PreviousCertificate[]; loading: boolean; error: string;
onSelect(c: PreviousCertificate): void; onClose(): void.
- Same pattern as JobModal.tsx:1694-1700: `fixed inset-0 z-[60]` backdrop that calls onClose; inner box stops
  propagation so a click never reaches the Job form behind it. Small box (max-w-lg).
- Title "Find previous certificate — Item {itemNumber}". A text input (autofocus, placeholder
  "Certificate number") filters with filterPreviousCertificates as the user types.
- List in a scroll box (`max-h-80 overflow-y-auto`) so the popup never grows past the screen. Each row is a
  button showing: certificate number (bold), equipment name, "S/N {serial}", calibration date via formatDateDMY,
  "Job {jobId}". Clicking a row calls onSelect.
- States: loading -> "Loading previous certificates…"; error -> the error text; none for the customer ->
  "No previous certificates for this customer."; filter with no match -> "No certificate matches “{text}”."
- A "Cancel" button calls onClose.
Tests: rows render in the given order; typing filters; clicking a row calls onSelect with that row; the list
container has overflow-y-auto; the empty, no-match and loading texts; backdrop click calls onClose, box click
does not.

## Task 4 — Wire it into src/components/JobModal.tsx (targeted edits only)
1. State: the loaded jobs (null until loaded), loading flag, error text, and `searchRow: number | null`.
2. Load: when form.customerCode is non-blank and jobs are not yet loaded/loading, call
   `jobService.getAllJobs()` ONCE for this form. The call itself must sit inside try/catch (a missing mock method
   throws a TypeError synchronously) so nothing escapes as an unhandled rejection. On failure set the error text
   "Could not load previous certificates." and allow a retry when the popup is opened again. A customer change
   re-filters the already-loaded jobs; it does not reload.
3. `useMemo` list = listPreviousCertificates(loadedJobs ?? [], form.customerCode, currentJob?.id ?? null).
4. A search button in EACH layout, placed directly before Duplicate: card layout = icon button styled like the
   Duplicate icon button (magnifier icon, inline svg); table layout = small text button "Find" styled like "Dup".
   Disabled when: formDisabled; or form.customerCode blank; or the row's certificateNumber is non-blank
   (same check as :2993). `title` explains: "Fill this item from a previous certificate" / "Pick the customer
   from the customer list first" / "This item already has a certificate number".
5. Render `<ItemSearchPopup>` when searchRow !== null. onSelect: if itemHasDetails(target) ask
   window.confirm(`Replace the details in Item ${n} with certificate ${cert}?`); on No do nothing. On Yes (or no
   details): functional setEquipment that replaces row searchRow with fillItemFromCertificate(row, c.item); then,
   if the copied equipmentTypeId is '' and the copied name is non-blank, call
   handleEquipmentTypeNameChange(index, name) so the type resolves the same way as typing a name. Close the popup.
Do not change duplicateEquipment, saving, certificate-number generation, attachments handling, or any other
JobModal behaviour.

## Task 5 — Report
Write docs/PHASE_55_RESULT.md containing:
  - pre-work output (full paths), baseline and final `npm test` files/tests and `npx tsc --noEmit` result;
  - every Context fact with the line numbers actually found, and any that were wrong;
  - files created/edited with line ranges; a statement that no other file and no existing test was touched;
  - how the five JobModal test files stay green (what happens to the load in them);
  - judgement calls, and anything the owner should check;
  - an owner screen check list in Thai (copy "Done when" below, adjusted to what was built).
Nothing to move into docs/completed/ this time (the docs root has no closed-phase files); move nothing.

## Constraints
  - Touch ONLY: src/utils/previousCertificates.ts, src/utils/__tests__/previousCertificates.test.ts,
    src/components/ItemSearchPopup.tsx, src/components/__tests__/ItemSearchPopup.test.tsx,
    src/components/JobModal.tsx, docs/PHASE_55_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Handsontable stays on v12.
  - Do NOT touch jobService.ts, firestore.rules, customerEquipmentHistory.ts (import only), PendingJobsPage,
    ServiceRequestModal, the public service-request form, or the Customer pages.
  - Do NOT fix the Duplicate button's missing equipment type — owner left it out of scope.
  - Do NOT commit, push, or deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- Claude Code reports: all tests green with only new tests added (none edited), tsc 0, only the six files above touched.
- เจ้าของตรวจบนหน้าจอเอง:
  1. เปิด Job ใหม่ ยังไม่เลือกลูกค้า → ปุ่มค้นหาในแถว item กดไม่ได้ เอาเมาส์ชี้แล้วขึ้นว่าให้เลือกลูกค้าก่อน
  2. เลือกลูกค้าที่เคยมีใบรับรอง → กดปุ่มค้นหา → pop-up เล็ก แสดงใบรับรองทุกใบของลูกค้ารายนี้ ใหม่→เก่า ถ้ายาวจะ scroll ในกรอบ
  3. พิมพ์เลขบางส่วน → รายการกรองทันที
  4. เลือกใบหนึ่ง → แถวนั้นได้ชื่อเครื่อง/Manufacturer/Model/S/N/… ครบ ส่วนเลขที่ใบรับรอง, Calibration Date และไฟล์แนบยังว่าง
  5. แถวที่มีข้อมูลอยู่แล้ว → ถามยืนยันก่อนทับ; แถวที่มีเลขใบรับรองแล้ว → ปุ่มกดไม่ได้
  6. ใช้ได้ทั้งมุมมองการ์ดและมุมมองตาราง
