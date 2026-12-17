# LIMS User Manual — Feature Inventory (M0)

Built 2026-12-15 by the planner, read-only, from branch `feature/trace-ui` at 53b74df
plus the uncommitted 98-series working tree. Re-check each module's rows at the start of
its chapter phase (code may change before then).

Sources read: `src/App.tsx:97-212` (routes), `src/components/Layout.tsx:127-231` (main menu),
`src/services/roleService.ts:23-180` (permissions and default roles),
`src/contexts/PermissionContext.tsx` and `src/contexts/AuthContext.tsx:107` (how checks work),
`src/pages/SettingsPage.tsx:244-410` (Settings cards), literal search of `src/pages`,
`src/components`, `src/hooks`, `src/contexts`, `firestore.rules`, `storage.rules` for each permission string.

## 1. How access works (verified)

- **Admin** = a user whose `role` is `admin` (`AuthContext.tsx:107`). Admin passes every
  permission check (`PermissionContext.tsx`, `can()`), and only Admin can open the routes
  wrapped in `AdminRoute` (`App.tsx:174-210`).
- **Every other user** gets the permission list of the role document `roles/<roleId>`.
  Changes take effect at once, without signing in again (onSnapshot).
- **Built-in roles**: `admin` (all permissions) and `staff`, shown as **"Standard user"**
  (`roleService.ts:121`). Further roles can be made in Settings → Users & Roles.
- The lab's reader groups (technician, reviewer/approver, Admin/QM) are NOT built-in roles.
  The manual must describe access as "needs permission X", then map reader groups to the
  lab's own roles in the M10 quick-start guides.

### Standard user default (roleService.ts:127-180)
Has every permission EXCEPT: `users.*`, `roles.*`, `equipmentTypes.*`, `recorderTemplates.*`,
`templateVerification.*`, `records.review`, `records.approve`, `settings.jobIdConfig`,
`settings.customerIdConfig`, `settings.companyInfo`, `customers.delete`, `jobs.delete`,
`serviceRequests.cancel`, `serviceRequests.convert`, `staffPerformance.view`,
`equipmentControl.deleteDocuments`, `staffTraining.view`, `staffTraining.manage`.

## 2. Main menu (Layout.tsx:140-152)

| Menu | Route | Shown to |
|---|---|---|
| Pending Requests | /pending-jobs | everyone signed in |
| Jobs | /jobs | everyone signed in |
| Customers | /customers | everyone signed in |
| Equipment | /equipment | everyone signed in |
| Staff | /staff | everyone signed in |
| Documents | /documents | everyone signed in |
| Recycle Bin | /recycle-bin | everyone signed in |
| Template Verification | /template-verification | users with `templateVerification.prepare` or `.approve` (Admin always) |
| Settings | /settings | Admin, or `settings.view` in the menu (`Layout.tsx:230`); the route itself is `AdminRoute` |

> Open point for M8: a non-admin with `settings.view` sees the Settings menu item, but the
> route is AdminRoute (`App.tsx:174-181`). Confirm in Chrome what that user gets before writing.

## 3. Screens (routes) and the manual chapter that covers them

"Open to": who can open the page. "Gated inside": permissions found by literal search in the
page or its modals; `isAdmin` = page also has Admin-only parts.

| Route | Page component | Open to | Gated inside | Chapter |
|---|---|---|---|---|
| /login | LoginPage | public | — | M1 |
| /request-service | PublicServiceRequestPage | public (no sign-in) | — | M2 |
| /pending-jobs | PendingJobsPage | signed in | serviceRequests.convert, .cancel | M2 |
| /jobs | JobsPage (incl. Dashboard tab) | signed in | via JobModal: jobs.create, .edit, .delete, .assign, .generatePdf | M2 |
| /jobs/:jobId | JobDetailPage | signed in | (JobModal as above) | M2 |
| /jobs/:jobId/items/:itemId/record | RecordEntryPage (Recorder) | signed in | records.commit, .review, .approve, .revise; isAdmin | M3A / M3B |
| /customers | CustomersPage | signed in | via CustomerModal: customers.delete | M4 |
| /customers/follow-up | CustomerFollowUpPage (incl. calibrated instruments tab) | signed in | — | M4 |
| /customers/:customerCode | CustomerDetailPage | signed in | customers.edit | M4 |
| /customers/:code/instruments/:serialKey | CustomerInstrumentPage | signed in | isAdmin | M4 |
| …/logs/new, …/logs/:logId/edit | InstrumentLogFormPage | signed in | — | M4 |
| …/logs/:logId | InstrumentLogEntryPage | signed in | isAdmin | M4 |
| /equipment | EquipmentDashboardPage | signed in | isAdmin | M5 |
| /equipment/new | RegistrationWizardPage | signed in | — | M5 |
| /equipment/calibration-plan | CalibrationPlanPage | signed in | — | M5 |
| /equipment/:id | EquipmentDetailPage | signed in | equipmentControl.deleteDocuments; isAdmin | M5 |
| /equipment/:id/usage-log/new | UsageLogNewPage | signed in | — | M5 |
| /equipment/:id/usage-log | UsageLogHistoryPage | signed in | isAdmin | M5 |
| /equipment/:id/retire | RetirementPage | signed in | isAdmin | M5 |
| /staff | StaffPage (training + performance) | signed in | staffTraining.view, .manage; staffPerformance.view, .exportLogs; isAdmin | M6 |
| /staff-performance | StaffPerformanceDashboard (legacy route) | signed in | staffPerformance.view; isAdmin | M6 |
| /recorder-templates | RecorderTemplatesListPage | Admin only | recorderTemplates.edit | M7 |
| /recorder-templates/:templateId | RecorderTemplateBuilderPage | Admin only | recorderTemplates.edit, .publish | M7 |
| /template-verification | TemplateVerificationListPage | signed in (menu: prepare/approve) | — | M7 |
| /recorder-templates/:id/verification | TemplateVerificationPage (+ HandEntry) | signed in | templateVerification.prepare, .approve; recorderTemplates.edit | M7 |
| /settings | SettingsPage | Admin only | pdfTemplates.view; modals: pdfTemplates.*; isAdmin | M8 |
| /documents | DocumentIndexPage | signed in | documentIndex.manage; isAdmin | M8 |
| /recycle-bin | RecycleBinPage | signed in | — | M8 |
| /records/voided | VoidedRecordsPage | Admin only | — | M8 |
| * (any other) | redirect to /jobs | — | — | M1 |

Settings cards (SettingsPage.tsx:244-410), all for M8: Numbering & IDs (Request Number,
Customer ID) · Organization (Company Information, Users & Roles) · Documents & Certificates
(PDF Templates, Equipment Types) · Data & Equipment (Backup & Export, Equipment Lists,
Recorder Templates, Unit Conversions, Pop-up Lists, Voided Records) · Email (Sender E-mail,
Send Test Email). The 98B series may still change the Email cards.

## 4. Permissions (roleService.ts:23-118)

UI = found in pages/components; Rules = found in firestore.rules / storage.rules.
"none found" = no literal use found in either; it may be built dynamically or not enforced.
**A chapter must not claim a permission controls something unless that phase confirms it.**

| Permission | Std user | UI | Rules |
|---|---|---|---|
| serviceRequests.view | yes | none found | none found |
| serviceRequests.convert | no | PendingJobsPage | yes |
| serviceRequests.cancel | no | PendingJobsPage | yes |
| serviceRequests.delete | yes | none found | yes |
| jobs.view | yes | none found | none found |
| jobs.create / .edit | yes | JobModal | none found |
| jobs.delete | no | JobModal | yes |
| jobs.assign | yes | JobModal | yes |
| jobs.changeStatus, .export, .import, .viewDeleted | yes | none found | none found |
| jobs.generatePdf | yes | JobModal | none found |
| customers.view / .create / .export | yes | none found | none found |
| customers.edit | yes | CustomerDetailPage | yes |
| customers.delete | no | CustomerModal | yes |
| documentIndex.view | yes | none found | none found |
| documentIndex.manage | yes | DocumentIndexPage + 2 modals | none found |
| spreadsheetTemplates.* (5) | yes | none found | none found |
| pdfTemplates.view | yes | SettingsPage | none found |
| pdfTemplates.create / .edit / .delete / .duplicate | yes | PdfTemplateManagerModal | create/edit/delete yes |
| users.* (6), roles.* (4) | no | none found (screens are Admin-gated) | none found |
| settings.view | yes | Layout (menu) | none found |
| settings.jobIdConfig / .customerIdConfig / .companyInfo | no | none found | none found |
| certificateNumbers.view / .edit | yes | none found | none found |
| equipmentTypes.view / .edit | no | none found | none found |
| equipmentControl.deleteDocuments | no | EquipmentDetailPage | none found |
| recorderTemplates.view | no | none found | none found |
| recorderTemplates.edit | no | Builder, List, TV page | yes |
| recorderTemplates.publish | no | Builder | none found |
| templateVerification.prepare | no | Layout, TV page, HandEntry | yes (+ storage) |
| templateVerification.approve | no | Layout, TV page | yes |
| records.commit / .revise | yes | RecordEntryPage | yes |
| records.review / .approve | no | RecordEntryPage | yes |
| staffPerformance.view | no | StaffPage, Dashboard | yes |
| staffPerformance.viewOwn | yes | none found | none found |
| staffPerformance.exportLogs | yes | StaffPage | none found |
| staffTraining.view / .manage | no | StaffPage | none found |

Count: 64 permissions in 17 categories (the earlier survey's "about 20" was too low).

## 5. Status values (from MANUAL_PLAN survey; re-confirm in M2/M3)
- Job: Pending, Proceeding, In Progress, Completed, Halt, Superseded, Void.
- Record: draft, committed, reviewed, approved, superseded, voided.
