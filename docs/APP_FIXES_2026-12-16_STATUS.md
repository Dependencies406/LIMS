# App fixes from the user manual — run of 2026-12-16 (owner away)

Source list: docs/MANUAL_PLAN.md (Project) "App fixes found by the manual", items 1-47.

## Owner decisions for this run (clickable choices, 2026-12-16 09:30)
- Scope: security holes first, then all 47 items.
- Who: the planner (Claude) edits the code directly in chat; no Claude Code prompt.
- Safety copy first: LIMS-New-Backup/2026-12-16_before_app_fixes/ (worktree_snapshot.tar.gz of every tracked + untracked file, tracked_changes.patch, git_status.txt, HEAD.txt = 53b74df). git is not touched (no commit, branch, stash or checkout).
- An item that is a decision about how the lab works is skipped and listed under "Needs owner decision".
- No deploy (rules, functions, hosting) — standing rule "deploy only when needed".

## How it was checked
- Branch feature/trace-ui, 123 uncommitted files before the run (all kept).
- Dev server was NOT running (http://localhost:5173 refused), so nothing was checked on screen and no live data was read.
- tsc (tsconfig.json) and the full vitest suite were run in a Linux copy of the repo (synced from the working tree), in 4 shards.
- Baseline before any change: tsc clean; 365 test files, 6,669 tests, all passed.
- Rules are checked as text only (project convention: no Firestore emulator).

## Done
| # | Fix | Files |
|---|-----|-------|
| 1 | Create Revision dialog now says what happens: the record is marked Superseded straight away (behaviour unchanged). | CreateRevisionDialog |
| 2 | A record page can open one given record with ?record=<id> (never creates a Draft). The header links to the record this one replaced / that replaced it, so a Superseded record can be opened and reprinted. | RecordEntryPage |
| 4 | Print no longer opens with 'noopener' (that made window.open return null, so Print always said "Popup blocked"); the new tab's opener is cleared instead. Same fix in the Staff and Documents Index print services (item 32). | useTemplatePdfWorkflow, staffPdfService, documentsTemplatePrintService |
| 5 | Voided Records: Restore asks first, and is refused while the item has another live record (unless it goes back to Superseded). | VoidedRecordsPage, calibrationRecordService.restoreRecord |
| 6 | Create Revision is not shown on a Voided record. | RecordEntryPage |
| 7 | The Job link on Voided Records opens that voided record (?record=), not the item's current record; the Void dialog says "Voided Records page" instead of "recycle bin". | VoidedRecordsPage, VoidRecordModal |
| 9 | Several certificates of one type for one machine in the same job on the same date all stay current (no longer "Recalibrated"), so they show in Calibration status and All calibrated. | customerEquipmentHistory |
| 12 | Create Customer warns when a customer with the same name already exists (case and repeated spaces ignored) and asks before creating another. | CustomerModal |
| 14 | A click outside Create / Edit Customer and Register instrument no longer closes the window. | CustomerModal, RegisterInstrumentModal (+ test updated) |
| 15 | Work note: ticking a box no longer scrolls the page (hidden input kept inside its label); a chosen file can be removed before saving. | InstrumentLogForm |
| 10 | customers: create needs customers.create, edit needs customers.edit (rules + screen: Create / Edit / Export buttons; job form "Save to Customer Database" disabled without customers.create; staff New Service Request no longer auto-creates a customer without customers.create). customers.view still gates nothing (reads are needed by Jobs etc.). | firestore.rules, CustomersPage, CustomerDetailPage, JobModal, ServiceRequestModal |
| 16 | equipmentControl rules follow the screen: Pending create by anyone; edit/approve/retire/reject Admin; a usage log may only set Out of Service / Overdue (never from Pending or Retired); usage-log edit/delete, calibration events, equations, constants Admin; document rename/delete Admin or equipmentControl.deleteDocuments (Firestore + Storage). | firestore.rules, storage.rules |
| 18 | A usage log no longer overwrites Pending Approval or Retired, and writes no status that is already set. (The FAIL / Out of Service result for overdue equipment itself is kept.) | equipmentControlService.ts |
| 19 | Usage log: Document check is preselected from whole local days (Expired only after the due date, matching Due Soon), and the form's default date is today's local date (it was yesterday before 07:00). | UsageLogNewPage |
| 20 | A FAIL usage log and a new registration (Pending Approval) send an in-app notification (bell) to every active Admin; clicking it opens the equipment. | notificationService, NotificationBell, UsageLogNewPage, RegistrationWizardPage |
| 21 | (part) A calibration event dated before the equipment's last calibration changes nothing (it no longer moves the due date back). | equipmentStatus.statusAfterCalibrationEvent |
| 22 | Registration wizard asks for "Next Calibration Due" (required when calibration is required); the wizard's default date is local. | RegistrationWizardPage, equipmentControlService |
| 23 | Equipment and plan files get a unique part in the stored name (Thai names no longer overwrite each other); a failed upload during registration is reported. | equipmentControlService, RegistrationWizardPage |
| 24 | Equation window: a coefficient or divisor that is not a number is refused (was saved as 0); blanking u_cal, A, B, C or Notes now clears them. | EquipmentDetailPage |
| 25 | Usage Period shown on the equipment page; Upload Plan stores the file and lists it (Admin may delete); text "Click an equipment ID". | EquipmentDetailPage, CalibrationPlanPage |
| 26 | (part) Retirement page no longer promises a label print the app does not have. | RetirementPage |
| 27 | Equipment "Audit Trail" heading renamed "History". | EquipmentDetailPage |
| 28 | PDF LAB-FM-QP-05-005 (and the other equipment forms using the same header): company name/address/contact wrap inside the left column. | equipmentExportService |
| 30 | staffDocuments, trainingRecords and Storage staff/{uid}/documents: read by whoever may open Staff or the person it is about; write by Admin or staffTraining.manage. | firestore.rules, storage.rules |
| 29 | Training record Add / Edit no longer fails on a blank Completion Date, Certificate URL or Remarks (blank is left out on Add, cleared on Edit); a failed save now shows a message. | trainingRecordService, StaffPage |
| 31 | Staff > Performance counted like Jobs > Overview: Void / Superseded / deleted jobs left out; On-Time % = on time / (on time + late); Avg Days = days from Received Date to Completed Date. | staffPerformanceService |
| 32 | Staff Print PDF: see 4 (no 'noopener'). | staffPdfService |
| 33 | Staff page links to the performance overview (/staff-performance) for Admin / staffPerformance.view; its Export follows staffPerformance.exportLogs; "Total Staff" renamed "Staff with assigned jobs"; a deleted user shows as "Deleted user (abc123…)". | StaffPage, StaffPerformanceDashboard, staffPerformanceService |
| 35 | The open personnel record is in the URL (?staff=<uid>): a reload stays on it. | StaffPage |
| 36 | Published Versions shows the publisher's name. | RecorderTemplateBuilderPage |
| 37 | Rename with ticked certificate layouts now saves the template at once too, so layout and template always match; a failed template save is reported. | RecorderTemplateBuilderPage |
| 38 | Template builder asks "leave without saving?" (menu, Back button, ← Recorder Templates, refresh/close) when there are unsaved changes. No autosave was added. | RecorderTemplateBuilderPage, LeaveGuard (optional message) |
| 40 | Template Verification: with no stored ranges, the Default range set is preselected from the template name (Force / E2309 / E2658) or left as "— Choose a range set —"; Save ranges refuses no choice. | TemplateVerificationPage |
| 41 | The back link on Template Verification goes to the Template Verification list ("← Template Verification"). | TemplateVerificationPage (+ 3 tests updated) |
| 43 | PDF Template Builder toolbar: centred when there is room, scrollable when not, so Copy / Paste / Duplicate stay reachable at 1280 px. Margins still disabled (not applied in PDF output — a feature). | PdfTemplateBuilderModal |
| 44 | Create New User: the old "How to Create Users" (Firebase Console) box removed. | UserModal |
| 45 | Recycle Bin: Restore / Delete permanently need the type's delete permission (job/document: jobs.delete, customer: customers.delete, template: pdfTemplates.delete; Admin always). Rules: moving a job to or from the bin needs jobs.delete. | RecycleBinPage, firestore.rules |

Tests added: src/services/__tests__/appFixes20261216Rules.test.ts. phase95d1StorageRulesExcelImports.test.ts now puts the pre-fix storage blocks back (appFixes20261216StorageRules.ts) before checking its SHA-256.

## Before deploying the rules (owner)
- Open Settings > Users & Roles > Roles and check that every role that must create/edit customers has customers.create / customers.edit, and that the Standard user role's Staff permissions are what you want (the live Standard user role has staffPerformance.view, so every Standard user can still open Staff and read staff documents — untick it if medical certificates and ID copies must stay private).

## Needs owner decision (not changed)
- 3: should the record creator be refused at Approve (as at Review)?
- 8: should Commit refresh the customer/item data on the certificate (now captured when the Draft is created)?
- 11: should deleting a customer move it to the Recycle Bin instead of deleting it for good?
- 13: should a saved instrument's Serial No. be changeable, and should an instrument be deletable? (rules now say never)
- 17: how should Out of Service / Halted be cleared (now only by a calibration event with Pass)? A "Return to service" action is a new workflow.
- 21 (rest): should a calibration event with dates but no result count as Pass (as now)?
- 22 (data): equipment already registered with "requires calibration" and no next date stays Active — give them a date on the equipment page.
- 26 (rest): a Retired standard still appears in the Standard list with a warning — that is the Phase 45B rule "warn, never block" (a test proves it), so it was left. Retirement still has no undo.
- 34: what should staffPerformance.viewOwn and staffTraining.view each allow?
- 39: Extensometer ISO 9513 needs its own default range set (test ranges are metrology data the lab must give) before it can be verified from the screen.
- 42: may Approve go ahead when the conclusion is "NOT all agree"?
- 46: should deleting a user profile also disable/delete their sign-in (needs a Cloud Function change and deploy)?
- 47: should Document Index delete move the entry to the Recycle Bin instead of deleting it for good?

## Owner rulings on the 12 open items (2026-12-16 ~15:30, clickable choices, nothing changed yet)
- 3: keep as now — the record creator may Approve (Approve checks the permission only). Review still refuses the creator.
- 42: Template Verification Approve is refused while the conclusion is "NOT all agree"; fix the template or make a Correction first.
- 8: at Commit, if the Job's customer/item data differs from what the Draft captured, show the differences and let the user choose which value goes on the certificate (no silent refresh, no silent keep).
- 11: deleting a customer moves it to the Recycle Bin (restore / delete permanently there), like Jobs.
- 47: Document Index delete moves the entry to the Recycle Bin (the Documents type there).
- 46: deleting a user profile also DISABLES the Firebase Authentication account (not deleted). Needs a Cloud Function change + functions deploy.
- 13: Admin may change a saved instrument's Serial No. (logged: who, old value, new value) and may delete an instrument that has never been used on a job / certificate. Rules must be changed from "never" accordingly.
- 34: three levels — staffPerformance.viewOwn: own record, training and documents only; staffTraining.view: everyone's training records, no documents; staffPerformance.view: everything.
- 17: new Admin action "Return to service" for Out of Service / Halted, with a required reason and attached check evidence (e.g. intermediate check), logged with who and when.
- 21 (rest): a calibration event cannot be saved without a result (Pass / Fail); existing events with no result show as "no result".
- 26 (rest): (a) a Retired standard can no longer be picked in a record (changes the Phase 45B "warn, never block" rule for Retired only; overdue standards still warn only); (b) new Admin action to undo a retirement, with a required reason, logged.
- 39: owner: the Extensometer service is still being developed, there is no CMC yet and the lab is not accredited for it; find a way for this template to be used while not accredited. Planner read the code (grep, not tried on screen): the template already has no CMC (fixture X6, U rounded up to 2 s.f.); no verification gate found in calibrationRecordService / RecordEntryPage / modules/recorder, so records and certificates are not blocked. The range set is mock-up input data for the verification generator, not CMC; mockupRanges.ts supports displacement standards and per-record standards (E2658 SW), not yet tried for this template. Owner chose (clickable): (a) the planner drafts an Extensometer range set from the template and docs/EXTENSOMETER_ISO9513_SPEC.md for owner approval, as for Force / Crosshead (own phase); (b) check and fix every accreditation claim for this non-accredited service: the live Extensometer certificate PDF template (look read-only in Chrome first) and the Job Work auth text "...per current scope of accreditation" (JobModal.tsx:4104); propose the fix as choices before changing.

## Final check (2026-12-16, after all edits)
- tsc (tsconfig.json): clean.
- Full vitest suite, 4 shards: 366 test files, 6,685 tests, all passed (baseline 365 / 6,669; +1 file, +16 tests from appFixes20261216Rules.test.ts).
- Tests changed to the new behaviour: phase68eCustomerRegister (overlay no longer closes), phase95d1StorageRulesExcelImports (puts the pre-fix storage blocks back before its SHA-256), phase80i1 / phase80i3c / phase80j2 (back button now "← Template Verification").
- Not checked on screen (dev server was off). Owner to look at: Customers, Recycle Bin, Voided Records (?record= link), equipment wizard (Next Calibration Due), Calibration Plan upload, Staff (?staff=, Performance link), template builder leave prompt, Template Verification range picker.
- Nothing deployed; git not touched. Rules changes take effect only after a rules deploy.
- The user manual (docs/manual) still describes the app before these fixes.

## Rulings run (2026-12-16 afternoon, "แก้ 12 ข้อตามคำตัดสิน")
- Safety copy first: LIMS-New-Backup/2026-12-16_before_ruling_fixes/ (worktree_snapshot.tar.gz of 1,730 tracked + untracked files, tracked_changes.patch, git_status.txt, HEAD.txt = 53b74df). git not touched; nothing deployed.
- Dev server: running at http://localhost:5173 and serving this folder (checked: it served the new src/services/commitContextDiff.ts).
- Three follow-up choices by the owner (clickable): 42 -> add "Return to draft"; 21 -> a result is required only when a Calibration Date or Received Date is given (sent-out-only events stay); 26 -> a Retired temperature instrument is blocked too.

| # | Done | Files |
|---|------|-------|
| 3 | Not changed (owner: keep as now). | — |
| 42 | Approve is refused (screen, service and rules) while the conclusion is NOT all agree. New "Return to draft" on a prepared record (holders of prepare or approve, reason required): the preparer's signature is removed, hand values / confirmations / CP code stay; each return is kept in returnsToDraft and listed on the page. | reviewModel, templateVerificationService (approve, returnToDraft), TemplateVerificationReview / Page, types/templateVerification, firestore.rules (isApproval, isReturnToDraft) |
| 8 | At Commit, customer name / address / contact / e-mail / phone and item name / manufacturer / model / machine location are compared between the Draft and the Job. When any differ, a window lists them and the user picks Draft or Job now for each (nothing preselected); commit refuses until every one is chosen. Fields earlier phases already re-read from the Job are unchanged. | commitContextDiff (new), calibrationRecordService (commitRecord, ContextChoiceRequiredError), CommitContextChoiceModal (new), RecordEntryPage |
| 11 | Delete customer moves it to the Recycle Bin (children and files kept); Restore / Delete permanently there. Customers in the bin are left out of every customer list and of the portal-code lookup (Cloud Function). Rules: a bin move needs customers.delete and changes only the bin fields. | CustomerModal, firestoreDeletionService.deleteCustomer, customerService, CustomersPage, JobsPage, JobDetailPage, CustomerFollowUpPage, RecycleBinPage, functions/src/customerPortal.ts, firestore.rules |
| 47 | Document Index Delete moves the entry to the Recycle Bin (type Documents); Restore / Delete permanently there need documentIndex.manage (Admin always). | documentIndexService, DocumentIndexManagerModal, RecycleBinPage |
| 46 | Deleting a user profile first disables the Firebase Authentication account (new callable disableUserAccount, Admin only, not one's own); if that fails, nothing is deleted and the message says so. Needs a functions deploy: until then, deleting a user profile is refused. | functions/src/disableUserAccount.ts (new), functions/src/index.ts, userService, UserModal |
| 13 | Admin: "Change Serial No." on a saved customer instrument (logged in serialChanges: who, old, new; old key kept in previousSerialKeys so its job history stays with it) and "Delete instrument" (refused while any job, the Recycle Bin included, holds it or it has work entries). Rules changed from "never". | customerInstrumentService, customerInstrumentList, CustomerInstrumentPage, firestore.rules |
| 34 | Three levels: staffPerformance.viewOwn = own record, training, documents and performance only; staffTraining.view = everyone's training records, no documents; staffPerformance.view = everything (also Admin and staffTraining.manage). Screen, Firestore and Storage rules. Own records now need viewOwn (before, anyone could read their own). | staffAccess (new), StaffPage, firestore.rules, storage.rules |
| 17 | Admin "Return to service" on Out of Service / Halted equipment: reason + check evidence file (kept as a Verification document) required; new status follows the due date; logged in statusChanges (who, when) and shown on the History tab. | equipmentControlService, EquipmentStatusActionModal (new), EquipmentDetailPage, types, firestore.rules |
| 21 | A calibration event with a Calibration Date or Received Date cannot be saved without Pass / Fail (screen, service, rules). Existing dated events without a result show "NO RESULT" and no longer count as Pass. Sent-out-only events and Record Receipt unchanged. | equipmentStatus, equipmentControlService, EquipmentDetailPage, firestore.rules |
| 26 | A Retired reference standard, per-record standard or temperature instrument is no longer offered in a record (one a draft already holds shows "Retired, cannot be used") and commit refuses it; overdue ones still only warn. Admin "Undo retirement" with a reason, logged and added to the notes. | referenceStandardOptions, RecordEntryPage, calibrationRecordService, equipmentControlService, EquipmentDetailPage |
| 39 | Checked read-only: the live "Extensometer ISO 9513 Certificate" PDF template has no accreditation text, no CMC sentence and no accreditation mark (logo = company logo only). The claim "per current scope of accreditation" was in the Job Work auth checklist and the live "Service Request Form" PDF template. Owner chose (clickable): qualify it to accredited services only; planner edits the live template in Chrome. Now: "Calibration method is appropriate, validated, and up-to-date (per scope of accreditation, if accredited)" — shortened from the longer offered wording so it fits the line at 10 pt (checked in Preview PDF). Live template saved 2026-12-16 16:30 (+07) as version 2 (both stored copies of the label changed); the code label matches. Range set (39a) is its own phase. | JobModal.tsx; live pdf_templates "Service Request Form" |

Tests: new src/services/__tests__/appFixRulings20261216.test.ts; changed to the new behaviour: phase80hVerificationService (5d), phase80i3bReviewModel, phase80i3bReviewApprove, phase80i1TemplateVerificationPage, equipmentStatus, appFixes20261216Rules (fixes 10, 16, 30), appFixes20261216StorageRules.ts (fix 30 block as now), phase49bRecordUucVariables, and the three CustomerModal tests (AuthContext mocked).

### Final check (rulings run)
- tsc (tsconfig.json): clean. functions tsc: clean.
- Full vitest, 4 shards: 367 files, 6,703 tests, all passed (before: 366 / 6,685).
- On screen (Chrome, read-only, nothing saved): Equipment > Calibration form shows Result * and the refusal sentence with a Received Date and no result, Save Event disabled (form cancelled); Recycle Bin, Customers, Staff open without errors. The History tab's statusChanges read is refused by the LIVE rules (not deployed yet) — expected.
- Rules (firestore + storage) and functions must be deployed for 42, 11, 13, 17, 26 (log), 21 (rules part), 34 and 46 to work in the app. Before deploying: the live Standard user role holds staffPerformance.view — under ruling 34 that still means "everything"; give Standard users staffPerformance.viewOwn (and staffTraining.view if wanted) instead.
- The user manual (docs/manual) still describes the app before these fixes.
