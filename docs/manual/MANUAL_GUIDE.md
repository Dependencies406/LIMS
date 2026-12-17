# LIMS User Manual — Working Guide (M0)

Read this first in every manual chapter chat (M1–M10), together with `docs/MANUAL_PLAN.md`
(claude.ai Project) and `docs/manual/FEATURE_INVENTORY.md`.

## 1. Owner decisions that bind every manual phase (2026-12-15)
- Readers: technicians, reviewers/approvers, Admin/QM. New-lab installer: out of scope.
- Output: one Word file. Thai text; on-screen English names kept exactly as the app shows them.
- The planner does the work itself in the chat (no Claude Code prompts for manual phases).
  This is the only exception to "the planner does not edit the repo", and it covers
  `docs/manual/` only. Never touch app code, branches, worktrees or commits.
- Screenshots: taken by the planner with Claude in Chrome from the dev server
  (http://localhost:5173, live scs-lims data), READ-ONLY, with real names masked on screen.
- Word font: TH Sarabun New 16 pt.
- One phase = one new chat. Talk to the owner in Thai; this guide and other scaffolding stay English.

## 2. Where things live (`C:\Users\seela\Desktop\LIMS-New\docs\manual\`)
| Path | What |
|---|---|
| `MANUAL_GUIDE.md` | this guide |
| `FEATURE_INVENTORY.md` | screens x permissions x roles, with chapter mapping |
| `manual.json` | cover data, output file name, and the ordered chapter list |
| `chapters/NN_TOPIC.md` | one source file per chapter, Thai (e.g. `01_GETTING_STARTED.md`) |
| `images/` | screenshots, named `<phase>_<screen>[_<step>].jpg`, e.g. `M2_jobs_list.jpg` |
| `build/build_manual.js` | builds the .docx from the files above |
| `build/mask_page.js` | on-screen masking script used before each screenshot |
| `LIMS_User_Manual.docx` | the built manual (rebuilt every phase; owner opens this) |

`00_SAMPLE.md` is the M0 format sample. Remove it from `manual.json` when M1 adds chapter 1
(delete the file only with the owner's permission).

## 3. Word style (set in build_manual.js; change there, never by hand in Word)
- A4, 1-inch margins. TH Sarabun New everywhere (Thai and Latin, incl. complex-script size).
- Body 16 pt. Heading 1 = 22 pt "บทที่ N  <title>", new page. Heading 2 = 19 pt numbered N.m.
  Heading 3 = 17 pt, unnumbered. Headings navy 1F3864.
- Cover page (from manual.json), then "สารบัญ" (Word TOC, levels 1-2), then chapters.
- Header: "คู่มือการใช้งาน LIMS" right-aligned; footer "หน้า n" centred; numbering starts at 1 after the cover.
- Figures centred, max 600 px wide, caption below: "รูปที่ N.k  <caption>" (numbered per chapter).
- Tables: full width, equal columns, blue header row repeated on each page.
- Boxes: หมายเหตุ (blue), ข้อควรระวัง (orange), สิทธิ์ที่ต้องมี (green).
- TOC is a Word field: Word asks "update the fields?" on opening; answer Yes. (LibreOffice does
  not fill it, so a LibreOffice preview shows an empty TOC.)

## 4. Chapter source format (the only Markdown the builder understands)
```
# Chapter title                 -> Heading 1 (adds "บทที่ N", page break)
## Section                      -> Heading 2 (adds N.m)
### Sub-section                 -> Heading 3
Plain line                      -> one paragraph per source line (do not wrap lines)
**Send code**                   -> bold = an on-screen name, spelled exactly as on screen
`jobs.create`                   -> code font = permission names, file names
1. step                         -> numbered steps (restart at 1 for each list)
- item                          -> bullets
![caption](images/M1_login.jpg) -> figure + numbered caption (path relative to docs/manual/)
| a | b |  (+ |---|---| line)   -> table, first row = header
> [!NOTE] / [!WARNING] / [!PERMISSION]
> text lines                    -> coloured box
```
Anything else (links, nested lists, HTML) is NOT supported; it prints as plain text.
A missing image prints a red "[ภาพยังไม่มี: …]" and the build exits with code 2.

## 5. Writing rules
- Every step and every on-screen name must come from the code or the live screen seen in
  that phase. Never describe a button or rule that was not seen (CLAUDE.md RULE 1/7).
- Say who can do it with the permission, e.g. "ต้องมีสิทธิ์ `records.commit`". Check the
  permission really gates the action first: FEATURE_INVENTORY lists many permissions with no
  use found in the code.
- Steps that need Save / Commit / Approve / Delete cannot be captured live (read-only rule):
  describe them in text, or show an existing record already in that state.

## 6. Screenshot method (proved 2026-12-15: capture-to-file and masking)
1. `tabs_context_mcp` → `tabs_create_mcp` (own new tab) → navigate to `http://localhost:5173/...`.
   If Chrome answers "Could not verify this site's safety category", wait a minute and retry
   (seen 3 times at 09:47, cleared by 09:53 on 2026-12-15).
2. The owner must already be signed in in his Chrome (sign-in needs his e-mailed code).
3. Read the visible names with `get_page_text`, paste `build/mask_page.js` with
   `javascript_tool`, then call `__limsMask({...})` with a real→fake map for every name in
   the visible area (customers, contact persons, staff if wanted), typed in the chat only.
   E-mails and Thai phone numbers are masked automatically (this includes the signed-in
   user's e-mail in the header). Require `realNamesStillVisible: 0`, then look at the
   screenshot for any real name, e-mail or phone left. Customer codes (CM-xxxxx), job and
   certificate numbers are kept (owner did not ask to hide them).
   Names are matched with any whitespace between words, because stored names can hold double
   spaces that the screen collapses (seen on /customers, 2026-12-15).
4. Hover the mouse to the bottom-right corner (1275, 626) so the cursor is out of the picture.
5. `computer` → `screenshot` with `save_to_disk: true` and scale 1 (default). The JPEG
   (1280 wide; height follows the Chrome window: 631 and 575 were both seen on 2026-12-15) lands in the planner workspace under
   `/tmp/claude-tool-results/...`; copy it to `images/<name>.jpg`. A scaled screenshot saves
   at the scaled size, so always use scale 1 for the manual.
6. Reload the page afterwards so the real data shows again. Never click Save / Commit / Approve / Delete or anything that opens a native dialog.
   Close the tab at the end.

## 7. Build and deliver (in the planner workspace)
1. Stage `docs/manual/` sources and images into the workspace (or keep the workspace copy current).
2. `cd docs/manual && NODE_PATH=/opt/npm-tools/node_modules node build/build_manual.js`
3. `zip -d LIMS_User_Manual.docx '*/'`, render to PDF with LibreOffice and look at every new page.
4. Copy changed files back to `C:\Users\seela\Desktop\LIMS-New\docs\manual\` (device_commit_files)
   and send the .docx to the owner for review.

## 8. M0 status — CLOSED 2026-12-15
- Done: decisions, feature inventory, builder, sample .docx with two real Chrome screenshots:
  the login page, and /customers with 9 names, contact, phones and e-mail masked
  (`realNamesStillVisible: 0`, checked by eye).
- Hint for M1: the window height changes between sessions. If screenshots of one chapter
  must match, ask the owner before resizing his Chrome window (`resize_window`).
- Next: M1 Getting started, in a new chat ("เริ่มเฟส M1").

## 9. M1 status — CLOSED 2026-12-15 (owner review passed, 21:05)
- Chapter 1 source: `chapters/01_GETTING_STARTED.md`; `manual.json` now lists chapter 1 only
  (`00_SAMPLE.md` removed from the list; the file is kept until the owner allows deleting it).
- Screenshots (all 1280 x 575, masked, read-only): `M1_login`, `M1_main_jobs_card`, `M1_nav_menu`,
  `M1_bell`, `M1_view_list`, `M1_view_grid`, `M1_search`. `M1_login.jpg` was re-taken in M1.
- Owner decisions in M1: the hidden password sign-in (D9) is NOT described anywhere in the manual;
  the code-entry step is described in text only (no screenshot).
- Sign-in in Claude's Chrome: the profile Claude in Chrome uses had no LIMS sign-in; the owner
  signed in inside the Claude tab group. Expect to ask for this again in later phases.
- Masking also replaced test job titles in the bell list ("Test", "rrrrr") with tidy fake titles.
- Facts used from the working tree (not yet deployed): code e-mail subject is
  "<systemName> sign-in code" in the working tree, "LIMS sign-in code" at HEAD; the chapter says
  "ends with sign-in code (e.g. LIMS sign-in code)". Re-check after the 98-series deploy.
- Found (code, not changed): non-admin roles with `settings.view` (Standard user has it by default)
  see the Settings menu item, but the route sends them back to /jobs. Chapter 1 states this.
- Not shown live: mobile bottom bar (needs a narrow window; owner not asked to resize),
  "Mark all as read" and unread highlight (all owner's notifications were already read).

## 10. M2 status — CLOSED 2026-12-15 (owner review passed, 21:05)
- Chapter 2 source: `chapters/02_REQUESTS_JOBS.md`; `manual.json` lists chapters 1-2 (version "ฉบับร่าง M2").
  Built .docx: 47 pages (chapter 2 = pages 15-45 in the LibreOffice render).
- Screenshots (23, masked, read-only): `M2_*.jpg`. Public form and Pending Requests at 1280 x 631;
  Jobs pages at 1280 x 575 (the Chrome window height changed during the session).
- Code read (branch `feature/trace-ui` + uncommitted working tree): PublicServiceRequestPage, ServiceRequestModal,
  PendingJobsPage, JobsPage, JobDashboardView, jobDashboardStats, jobTatStats, listExport/jobsWorkbook,
  JobDetailPage, JobModal, JobAssignmentModal, JobAttachmentsPanel, TemplateBasedPdfPreviewModal, jobCompletion.
- Not shown live: a pending request card (no Pending requests existed; layout described from code);
  the PDF preview after choosing a template (choosing writes `pdfTemplateId` to the job, so not clicked);
  Service tab "Required" state; signature pop-up.
- Findings (code, not changed):
  - Job status is changed by Admin only (`isAdmin`), not by `jobs.changeStatus`; the screen offers Pending,
    In Progress, Completed, Halt. Proceeding / Superseded / Void exist in the type and Overview, but no screen sets them.
  - `jobs.view`, `jobs.export`, `jobs.changeStatus`, `serviceRequests.view` gate nothing in M2 screens;
    Export Excel and Overview are open to every signed-in user.
  - Staff "New Service Request" creates a new customer automatically when the typed name matches no customer.
  - Assignment notifications are in-app only (no Cloud Function sends them by e-mail).
  - The Overview "Jobs per staff member" showed a raw user id for one job whose assignee is not in the user list.
- Screenshot method notes for later phases:
  - After a full page load the mask function must be pasted again; after any React re-render (opening a
    dropdown, switching tabs) call `__limsMask` again before the screenshot — inputs revert to real values.
  - `/request-service` renders blank for several seconds while signed in; wait about 10 s.
  - A screenshot taken with `scale` < 1 also saves at that scale; always save at scale 1.
  - The Jobs/Overview tab choice is stored in localStorage (`lims-jobs-tab`); switch back to Jobs afterwards.

## 11. M3A status — CLOSED 2026-12-15 (owner review passed, 21:05)
- Chapter 3 source: `chapters/03_RECORDING.md` ("การบันทึกผลสอบเทียบ (Recorder)"), Draft work only; Commit,
  Review/Approve, Revision, Void, certificate/data-record PDFs and Excel export/import are left for M3B (the chapter
  says "บทถัดไป"; M3B may be chapter 4). `manual.json` lists chapters 1-3 (version "ฉบับร่าง M3A").
  Built .docx: 64 pages in the LibreOffice render (chapter 3 = pages 47-63).
- Screenshots (10, 1280 x 575, masked): `M3A_*.jpg`, all from the TEST job SCS-CAL-26035 (owner confirmed it is a test job).
- Owner decision (M3A, clickable choice): Draft records may be opened ONLY in test job SCS-CAL-26035. Opening a Draft
  always writes once: useDraftAutosave saves the unchanged rows/environment/directions 1.5 s after load, and the local
  browser backup is overwritten with the server copy. Claude typed, picked and saved nothing; read-back after the session
  showed records 4Nzi56 (Force Rev.3 v2) and 9Z5VQv (Crosshead Speed) unchanged.
- Read-only record listing method (no page that could create a Draft): in the dev-server tab run
  `const f = await import('/src/services/firebase.ts')` and query `records`; `calibrationRecordService.resolveRecordForItem`
  (imported the same way) tells which record an item opens. NEVER open the record page of an item without a record:
  it creates a Draft (createdBy = the opener). Opening a Draft of a template WITHOUT directions also trims trailing blank rows (a write).
- Code read: RecordEntryPage, RecordInputsBlock, EnvironmentBlock, DirectionPanel, RecordingGrid (header, styles,
  deleteSelectedRow), CalculationTraceModal, DraftRecoveryBanner, useDraftAutosave, draftRecovery, calibrationRecordService
  (createDraftRecord, resolveRecordForItem, updateDraftRecord, trimDraftRows), referenceStandardOptions, firestore.rules (records).
- Findings (code/data, not changed):
  - Draft editing needs no permission (rules: draft->draft open to any signed-in user).
  - Opening a record page loses an older local backup unless Restore is clicked at once (backup overwritten on load).
    The 11/4/2026 backup of test record 9Z5VQv in the owner's Chrome was overwritten by this session's visit.
  - Job SCS-CAL-26035 has 2 non-superseded Drafts per item for all 3 items (resolveRecordForItem takes the first found).
  - 3 Approved Force records (FRC-001 x2, FRC-003) belong to items no longer on job 26035: their page shows
    "This item could not be found on the job." No Reviewed/Approved record is reachable for read-only screenshots. (Corrected in M3B: one Committed record is, 26007 on job SCS-CAL-26034.)
  - Force ISO 7500-1 Rev.3 v2 Standard list also offers displacement standards (CAL-DMN-001/002): no category filter on that version.
  - Dev-server record page took about 30 s to load; one tab stopped answering screenshots after scrolling the grid and
    left the Claude tab group (may still be open in the owner's Chrome).
- Not shown live: Committed/read-only view, number record inputs (Values group), column-unit selectors, Jump to:,
  trim notice, red calculation-error cell, native confirm of Delete Selected Row.

## 12. M3B status — CLOSED 2026-12-15
- Chapter 4 source: `chapters/04_REVIEW_CERTIFICATE.md` (Commit, Review, Approve, Create Revision, Void/Restore,
  certificate and data-record PDFs, layout lock, Excel export/import). `manual.json` lists chapters 1-4
  (version "ฉบับร่าง M3B"). Built .docx: 84 pages in the LibreOffice render (chapter 4 = printed pages 64-83).
- Owner decision: M3B is its own chapter 4, so every later chapter number moves up by one:
  M4 Customers = chapter 5, M5 Equipment = 6, M6 Staff = 7, M7 Templates = 8, M8 Settings/Documents = 9.
  The references in chapters 1-3 were changed to match. FEATURE_INVENTORY uses phase names (M4 ...), not chapter numbers.
- Owner decisions on screenshots: record 26007 (Committed, job SCS-CAL-26034, revision reason "test") may be opened to view;
  Drafts of test job SCS-CAL-26035 may be opened; Export Excel pressed ONCE on Draft 4Nzi56 (done 11:48, 2026-12-15);
  the sign-off window may be shown unlinked to any record.
- Screenshots (14, 1280 x 575, masked): `M3B_*.jpg`. The sign-off window is the app's real `RecordSignOffModal` component
  mounted on the page with sample name/position and empty callbacks (react, react-dom/client and the component imported
  from the URLs the page had already loaded, so React is not loaded twice). The customer name and address inside the PDF
  preview are covered by two fixed white boxes with sample text, because the mask script cannot reach inside the PDF.
- Import Excel pictures: the exported file was put into the file box by script and only Check file was pressed (writes
  nothing). The accepted picture uses an in-memory copy with a sample Performed by and date. Save import was not pressed.
- Read-back after the session: 4Nzi56 still draft, same row counts, 0 imports, only the Export record added; 26007 still
  committed; the Job item's calibration date still blank.
- Code read: RecordEntryPage, RecordSignOffModal, SignatureCanvas, CreateRevisionDialog, VoidRecordModal, ExcelImportModal,
  ExcelImportList, excelRecorder/*, TemplateBasedRecordPdfGenerator, useTemplatePdfWorkflow, TemplateSelectorModal,
  MissingDataWarningModal, certificateLayoutService, recordTemplatePrintService, VoidedRecordsPage,
  calibrationRecordService (commit, review, approve, void, restore, createRevision), firestore.rules (records, layouts).
- Findings (code, not changed):
  - Customer name/address, item name, manufacturer, model and location on the certificate are captured when the Draft is
    CREATED; commit refreshes only received date, staff, resolution, unit, certificate no., calibration date, method,
    serial, ID and accessories. A later correction on the Job does not reach the certificate (chapter 4 warns).
  - Create Revision marks the original Superseded at once; the dialog says "supersedes it once committed".
  - No screen opens a Superseded record, so its certificate cannot be reprinted from the app. Voiding a revision
    leaves the original Superseded; opening the item then creates a new blank Draft.
  - The Job / Item link on Voided Records opens the item's record page, not the voided record, and can create a Draft.
    The Void dialog says "recycle bin"; Restore is on Settings > Voided Records. Restore asks no confirmation and does
    not check for another live record on the item.
  - Create Revision is still shown on a Voided record; firestore.rules refuse voided -> superseded.
  - useTemplatePdfWorkflow.printPreview opens its window with `noopener`, for which browsers return null, so Print
    probably always ends in "Popup blocked" (read from code, not pressed). Chapter 4 tells users to use Download.
  - Approve checks the permission only: the creator of the record can approve it.
- Not shown live: Reviewed/Approved pages, the locked-layout lines and Change layout, Certificate text box, Excel imports
  list, the exported workbook itself.
- `docs/MANUAL_PLAN.md`, named at the top of this guide, was not in the Project docs nor in `docs/` on 2026-12-15.
- Owner review 2026-12-15 (about 21:00): chapter 4 passed as written; M3B CLOSED. Owner decision: the manual describes
  the app as it behaves now; the app problems found above are to be fixed later in separate phases, and the manual
  updated after each fix (list kept in `docs/MANUAL_PLAN.md`, claude.ai Project, section "App fixes found by the manual").
- Next: M4 Customers = chapter 5, in a new chat ("เริ่มเฟส M4").

## 13. M4 status — CLOSED 2026-12-15 (owner review passed, 21:05)
- Chapter 5 source: `chapters/05_CUSTOMERS.md` (Customers list, create / edit / delete, portal code, instrument register,
  instrument page, photos, History, work entries, Follow-up, Excel exports). `manual.json` lists chapters 1-5
  (version "ฉบับร่าง M4"). Built .docx: 109 pages in the LibreOffice render (chapter 5 = printed pages 84-108).
- Screenshots (21, 1280 x 631, masked): `M4_*.jpg`, from customers CM-26030 and CM-26317. Nothing was saved: after the
  session all 271 customers, 263 instruments and 1 work entry had unchanged `updatedAt`, and the next customer number
  was still 318. "Check and save" on the work note only opens the summary box; its Save was not pressed.
- Masking for this phase: the real-to-fake map was built in the page from the customers, jobs and users collections
  (names, contacts, addresses, phones, Tax IDs, portal codes), never written to a file. The portal code is shown as
  ABCDE-FGH23. The real instrument photo (taken inside a customer's lab) was replaced on screen by a drawing, and the
  text, reference and file names of the one real work entry by sample text.
- Method notes: change page inside the app (history.pushState + a popstate event) so the mask functions survive; a full
  page load removes them. The builder restarts numbered steps after a figure, so put figures after the whole list.
- Code read (branch `feature/trace-ui` at 53b74df + uncommitted working tree): CustomersPage, CustomerModal, the three
  list views, CustomerDetailPage, RegisterInstrumentModal, InstrumentPickPopup, CustomerInstrumentPage, InstrumentLogForm
  and its two pages, LeaveGuard, CustomerFollowUpPage, CalibratedInstrumentsTab, customerEquipmentHistory,
  customerInstrumentList / Log / Photos / Service, customerPortalService, customerIdService, listExport (customers,
  calibrated), firestore.rules and storage.rules (customers, customerInstruments, customerInstrumentLogs).
- Findings (code, not changed):
  - Several certificates of the same type for one machine in one job and on one date (CM-26030, serial 187559/2009:
    SCS-UTM-26059 to 26064) count as one calibration: the first item is "latest", the others show "Recalibrated" and
    are missing from Calibration status and All calibrated. Chapter 5 explains this.
  - `customers.edit` gates only the portal code; any signed-in user can create and edit customers (screen and rules).
    `customers.view`, `.create`, `.export` gate nothing.
  - Deleting a customer is a permanent delete, not a move to the Recycle Bin; its jobs and instruments stay.
  - Create Customer does not check for a duplicate name.
  - A saved instrument's Serial No. cannot be changed and no screen deletes an instrument (rules refuse it too).
  - A click outside the Create / Edit Customer and Register instrument windows closes them without asking.
  - Work note: ticking a box near the bottom scrolled the whole page up and left a blank area below (seen live at
    1280 x 631). A chosen file cannot be removed before saving.
- Not shown live: Confirm Delete, portal code confirmations, Equipment without Serial No., Previous versions, the
  "Being recalibrated" badge, the Pick instrument window in the Job form, both exported workbooks.
- Next: M5 Equipment = chapter 6, in a new chat ("เริ่มเฟส M5").

## 14. M5 status — CLOSED 2026-12-15 (owner review passed, 21:05)
- Chapter 6 source: `chapters/06_EQUIPMENT.md` (statuses, register, registration wizard, approval, equipment page, documents,
  usage logs, external calibration, return to service, conversion equations, constants, calibration plan, retirement,
  PDF/CSV). `manual.json` lists chapters 1-6 (version "ฉบับร่าง M5"). Built .docx: 143 pages in the LibreOffice render
  (chapter 6 = printed pages 109-142).
- Screenshots (29, 1280 x 631, masked): `M5_*.jpg`, mostly CAL-FRC-003. Nothing was saved: a hash of all 8 equipment
  documents and their 5 subcollections was the same before and after (f1cd58ced25476a6).
- Masking: staff, customers, external calibration laboratories and usage-log notes are sample text; NIMT is kept (a public
  institute, shown as Traceability). The wizard's step 2 used an in-memory file; "Submit with Failures?" only opens a window,
  Submit Anyway was not pressed.
- Method notes: the app code was read through a read-only grant on `C:\Users\seela\Desktop\LIMS-New` (ask for it at the start
  of each phase; only `docs` is connected by default). A PDF shown in an iframe stays on top of every later screenshot until
  ALL iframes are removed.
- Code read (branch `feature/trace-ui` at 53b74df + uncommitted working tree): the 7 pages in src/pages/equipment, JobSelector,
  UsageLogEditModal, FilePreviewModal, useEquipment, equipmentControlService, equipmentStatus, equipmentExportService,
  equipmentRegisterCsv, conversionEquationService, equipmentConstantService, referenceStandardOptions / Variables,
  certificateStandards, firestore.rules and storage.rules (equipmentControl, calPlanDocuments).
- Findings (data, read live 2026-12-15, not changed):
  - Range min / Range max are blank on all 16 load-cell equations (FRC-001 to FRC-004, 4 each). Then no out-of-range
    warning is given and the certificate's calibrated range prints "-".
  - Two live Completed jobs have the same number SCS-CAL-26037 (different customers).
  - Overdue: ELC-001, TMP-001, FRC-001, DMN-001. Due within 3 days: FRC-002, FRC-003, FRC-004.
- Findings (code, not changed):
  - Out of Service / Halted can be cleared on screen only by a calibration event with Pass (or dates and no result).
  - A usage log on overdue equipment is FAIL and sets Out of Service. It also overwrites Pending Approval and Retired.
  - On the due date itself the usage log preselects Expired from 07:00 Bangkok time (UTC midnight), while the status is Due Soon.
  - "Alert the lab manager" sends nothing; nobody is notified of a pending registration either.
  - A calibration event with a date but no result counts as Pass; an older event saved later moves the due date back.
  - Equipment that needs calibration but has no next date stays Active for ever; the wizard does not ask for the date.
  - Equipment documents: the stored path is date + name with every non-ASCII character replaced by "_", so two Thai-named
    files of one type on one day can overwrite each other. A failed upload during registration is not reported.
  - Equation window: an unreadable coefficient is saved as 0 without warning; blanking u_cal, A, B, C or Notes keeps the old value.
  - Usage Period is saved but shown nowhere. Upload Plan stores nothing. The plan says "Click any row" but only the ID is a link.
  - The retirement page offers a label print that does not exist. Retirement has no undo, and a retired standard stays in
    the record's Standard list while "Usable as Reference Standard" is on.
  - The History tab is called Audit Trail but holds only created / last updated.
  - Admin-only actions are gated on screen only; firestore.rules let any signed-in user write equipmentControl.
  - PDF LAB-FM-QP-05-005: the company address runs over the "Form No." line in the header (seen live).
- Delivery: the .docx in `docs/manual/` was still the M3B build when M5 started (the M4 build never reached the folder).
  device_commit_files refuses to replace a file this chat has not staged: stage the old .docx first, check it has no hand
  edits, then commit with its mtimeMs, and confirm the size on disk.
- Not shown live: Pending Approval rows (Approve / Reject), Record Receipt, the orange equation warning, the retired page,
  check 4 of the usage log, the PDFs and CSV files.
- Next: M6 Staff = chapter 7, in a new chat ("เริ่มเฟส M6").

## 15. M6 status — written 2026-12-15, waiting for owner review
- Chapter 7 source: `chapters/07_STAFF.md` (Staff list, personnel record, Training Records, Documents, Performance,
  Staff logs export, Print PDF, `/staff-performance`). `manual.json` lists chapters 1-7 (version "ฉบับร่าง M6").
  Built .docx: 160 pages in the LibreOffice render (chapter 7 = printed pages 143-159).
- Screenshots (9, 1280 x 575, masked): `M6_*.jpg`. Staff names, initials and e-mails replaced on screen (initials by an
  extra helper, because they are separate text nodes). No training records or staff documents of current users exist, so
  the Training History table and the Documents list show SAMPLE rows: `trainingRecordService.getRecordsForStaff` and
  `staffDocumentService.getDocumentsForStaff` were replaced in the page's memory only (module objects imported from the
  same URLs the page loaded); the page was reloaded afterwards. Performance tab and `/staff-performance` show real numbers.
- Nothing saved: Add Training Record opened and cancelled; Upload panel opened, no file chosen; Select PDF Template opened
  and cancelled; no delete window opened. Read-back after the session: trainingRecords 1, staffDocuments 0 (as before).
- Proof of the blank-field problem without writing: `writeBatch(db).set(doc, {completionDate: undefined})` threw
  "Unsupported field value: undefined" (batch never committed). The app uses `getFirestore` without
  `ignoreUndefinedProperties`, and TrainingTab passes `undefined` for blank Completion Date / Certificate URL / Remarks.
- Code read (branch `feature/trace-ui` at 53b74df + working tree): StaffPage, StaffPerformanceDashboard,
  staffPerformanceService, trainingRecordService, staffDocumentService, staffPdfService, TemplateSelectorModal,
  jobLoggingService, JobAssignmentModal (logs), listExport/exportStaffLogs + staffLogsWorkbook + listWorkbook,
  roleService (staff permissions), firestore.rules (staffLogs, staffDocuments, trainingRecords), storage.rules (staff/).
- Findings (data, 2026-12-15): the live Standard user role HAS `staffPerformance.view` (code default does not), so every
  user can open Staff; one training record belongs to a user id no longer in `users` (xBSZKE...), and the same id shows as a
  raw row on `/staff-performance` (1 job); no PDF template for Staff or unassigned exists ("No templates found for staff.");
  of 48 Completed assigned jobs only 3 have a Completed Date, so On Time / On-Time % are not yet meaningful.
- Findings (code, not changed): see `docs/MANUAL_PLAN.md` (claude.ai Project) "App fixes" items 29-35.
- Delivery note: device_commit_files timed out ("wall-clock timeout") on the 4 MB .docx and on a 1 MB part; 400 kB parts
  worked. The .docx was sent as 11 parts to `build/_transfer/`, joined with `cat`, and checked by SHA-256
  (3ca143da...f66d). Deleting was not allowed, so the parts were emptied (0 bytes) and remain; the owner may delete
  `build/_transfer/`.
- Not shown live: Access Denied page, Edit Training Record, delete windows, rename box, upload progress, an exported
  Staff logs workbook, a staff PDF.

## 16. M7A status — written 2026-12-15, waiting for owner review
- Owner decision context: at 21:13 the owner asked Claude to finish M6 and go straight on to the next phase while he was away.
  Claude split M7 (planner's choice, unattended): M7A = Recorder Templates (list + builder); M7B = PDF Template Builder and
  Template Verification. Both go into ONE chapter 8 (`chapters/08_TEMPLATES.md`, "แม่แบบบันทึกผลและการตรวจสอบแม่แบบ")
  so no chapter is renumbered; M7B appends its sections to the same file. Chapter 8 says which part is still to come.
- `manual.json` lists chapters 1-8 (version "ฉบับร่าง M7A"). Built .docx: 176 pages in the LibreOffice render
  (chapter 8 = printed pages 160-175).
- Screenshots (12, 1280 x 575, masked): `M7A_*.jpg`, from template "Crosshead Speed ASTM E2658" (active, v1). Masked: the
  signed-in e-mail and a customer name inside the Published Versions job titles. The publisher shows as a raw user id (kept).
- Nothing saved: Verify (pure check), Help, Test Data (says "Nothing here is saved"), New template window opened and
  cancelled. Save / Publish / Archive / Restore / Reset Version / Delete / Rename not pressed. Read-back: every template's
  updatedAt is older than 2026-12-15 (newest 2026-12-08, Force ISO 7500-1 Rev.3).
- Test with sample data shows "Loading…" for about 15 s (reference standard list) before the form appears.
- Code read: RecorderTemplatesListPage, RecorderTemplateBuilderPage (header, handlers, tabs, Settings tab, Published
  Versions, Rename dialog), recorderTemplateService (updateTemplate, publishTemplate), calibrationRecordService
  (createDraftRecord uses the active template's current version; revisions inherit the original's version), App.tsx
  (AdminRoute -> /jobs), SettingsPage (Recorder Templates card).
- Findings (code, not changed): see `docs/MANUAL_PLAN.md` "App fixes" items 36-38.
- Delivery: the .docx again went in 400 kB parts through `build/_transfer/` (new names m7_*, because emptied dp_* files
  count as changed); joined and checked by SHA-256 (8330501b...2e9f); all parts emptied afterwards (23 empty files).
- Not shown live: Rename dialog, a Verify failure list, conversion warnings, table block columns, selection options,
  archived/draft template pages, the native confirm windows.
- Next (unattended, same owner instruction): M7B PDF Template Builder + Template Verification, appended to chapter 8.

## 17. M7B status — written 2026-12-15 (owner away), waiting for owner review
- 21:56 owner instruction: do all remaining phases tonight (M7B, M8, M10) in this one chat; he reviews everything the next day.
  This overrides "one phase = one new chat" for this night only.
- Chapter 8 part 2 appended to `chapters/08_TEMPLATES.md`: PDF templates (Used for, versions on every Save, manager, History /
  Reset versions, builder, Add / Layers / Pages, Print this page / element, Record Table, Certificate Text, Preview PDF, Save)
  and Template Verification (principle, statuses, acceptance criterion, list and Re-verification, steps 1-7, report,
  Correction, delete draft / photos, permissions). 15 screenshots `M7B_*.jpg` (1280 x 631).
- Masking: user names only (no phone regex). The M0 phone regex corrupts numbers such as -0.0000188678 into "-0.02-000-0000";
  on pages full of numbers (verification steps) mask names and e-mails only.
- Nothing saved: PDF builder opened on Force ISO 7500-1 Certificate, closed with window.confirm stubbed to catch an unsaved-change
  prompt (none came); Preview PDF with Sample data only. Read-back: pdf_templates newest updatedAt 2026-12-06, the certificate
  still v12; templateVerifications 1 (approved); ranges unchanged.
- Not shown live: every draft step of Template Verification (no draft exists; creating one writes).
- Findings: `docs/MANUAL_PLAN.md` "App fixes" items 39-43.

## 18. M8 status — written 2026-12-15 (owner away), waiting for owner review
- Chapter 9 source: `chapters/09_ADMINISTRATION.md` (Settings cards, numbering, Company Information, Users & Roles, Equipment
  Types, Backup & Export, Unit Conversions, Pop-up Lists, Sender E-mail, Documents, Recycle Bin). 18 screenshots `M8_*.jpg`.
- Written before the 98B series is settled (owner's instruction); the Sender E-mail section is from the working tree and says so.
- Masking: user full names; single first/last names shorter than 4 letters or "Test"/"User" are NOT mapped (mapping "Test"
  turned "Testing Procedure" into Thai). Recycle Bin job titles holding customer names were replaced by sample names.
- Nothing saved: all windows opened and cancelled; Unit Conversions "Add rule" form opened and closed.
- Findings: `docs/MANUAL_PLAN.md` items 44-47 and the M8 data notes.

## 19. M10 status — written 2026-12-15 (owner away), waiting for owner review
- Chapter 10 source: `chapters/10_QUICKSTART_FAQ.md` (role quick-starts, FAQ, pre-go-live checklist for Admin, glossary).
  `manual.json` lists chapters 1-10, version "ฉบับร่างสมบูรณ์ (M10)". Built .docx: 224 pages in the LibreOffice render.
- Not done in M10: the "full check against the live app" of chapters 1-7 (each was checked live in its own phase);
  re-check chapter 1 (code e-mail subject) and chapter 9 (Sender E-mail) after the 98-series deploy.
- Quick-start tables were turned into numbered lists: 4 equal-width columns made very tall rows.
