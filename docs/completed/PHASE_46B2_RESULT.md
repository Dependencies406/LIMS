# Phase 46B-2 — Result: public form uses the company code; customers become private

Nothing was deployed, committed or pushed.

## ⚠️ Read first
1. **`lookupCustomerByPortalCode` is not deployed yet.** On 2026-10-05 the endpoint returned
   `HTTP 404 — Page not found`. Deploy step 1 below is required, not optional.
2. **Nobody issues a company code until deploy step 3 (rules) is live.** Until then
   `customers` is still publicly readable, so any code that exists can be read by anyone.
3. **The hosting deploy ships the whole working tree**, not just this phase. `firebase.json`
   hosting `predeploy` runs `npm test` and `npm run build` on the current files, so it also
   includes the uncommitted Phase 45, 46A and 46B-1 work.

## Deploy follow-up (2026-10-05, later the same day)
**What happened.** A full `firebase deploy` failed during functions discovery:
"User code failed to load. Cannot determine backend specification. Timeout after 10000".
- The CLI runs every predeploy, then every prepare, and only then deploys and releases
  (firebase-tools 15.29.0, `lib/deploy/index.js:191-199`). Discovery is a prepare step, so that
  run released **nothing**.
- The owner then ran `firebase deploy --only firestore:rules`, which succeeded.

**Live state after that:**

| | Live |
|---|---|
| Firestore rules | **new** (customers private) |
| Hosting | **old** |
| `lookupCustomerByPortalCode` | **not deployed** |

Until hosting is deployed, the live (old) public form has lost its company autocomplete and its
manufacturer and model suggestions. It still submits.

**Cause.** The CLI loads `functions/lib/index.js` to discover the functions and allows 10 s
(`lib/deploy/functions/runtimes/discovery/index.js:51-79`).
- `functions/src/exportToDrive.ts` imported `googleapis` at the top of the file, and every
  deploy loads it, whichever function is being deployed.
- That is 993 of the 1,577 files loaded (28 of 33 MB), including 828 API definition files for
  every Google API.
- From a warm cache this took 1.3 s, and a reproduction of the CLI's discovery succeeded in
  1.4 s.
- The failed run came straight after the hosting predeploy (tests and a vite build). The
  plausible explanation is a cold load of those ~1,000 files on Windows; no proxy variables are
  set. The CLI's debug log from the failed run no longer exists, because the CLI deletes it after
  the next successful command.

**Fix.** `exportToDrive.ts` now loads `googleapis` inside the backup handler
(`await import('googleapis')`) and keeps only a type import (`drive_v3`) at the top.
- Discovery now loads 616 files (5 MB) and no `googleapis` at all. The CLI-faithful repro
  completes in 0.63 s with all 4 functions.
- The backup function's manifest is unchanged: region, 540 s, 1 GiB, the 3 `DRIVE_*` secrets,
  callable.
- The lazy import resolves to the same `google.auth.OAuth2` and `google.drive`.
- Not yet proven by a real backup run: run one after `exportJobsToGoogleDrive` is next deployed.
- Fallback if discovery ever times out again: set `FUNCTIONS_DISCOVERY_TIMEOUT` in **seconds**
  (`discovery/index.js:15-17`), e.g. `$env:FUNCTIONS_DISCOVERY_TIMEOUT = "60"` before
  `firebase deploy`.

**Remaining order.**
1. Deploy the function: `firebase deploy --only functions:lookupCustomerByPortalCode`, then the
   IAM and wrong-code checks in step 1 below.
2. Deploy hosting: `firebase deploy --only hosting`.

Rules are already live; skip step 3. Check (a) can be run now. Issue real codes only after
hosting is live, because before that a code cannot be used anywhere.

## Pre-work (2026-10-05)
- Working dir `C:\Users\seela\Desktop\LIMS-New`; branch `feature/trace-ui`; HEAD `3158461`.
- `git worktree list`: one worktree only (`C:/Users/seela/Desktop/LIMS-New`).
- **Two** dev servers, both serving this same directory, so edits reach both:
  - `:5173`: vite PID 16404, `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
    (parent `npm run dev` PID 8100)
  - `:5174`: vite PID 7456, same path (parent `npm run dev` PID 24992)
- Uncommitted earlier work present as expected. Nothing committed, stashed, restored or cleaned.

## Task 1a — Baseline
101 files / 2096 tests passed; `npx tsc --noEmit` clean; `npm --prefix functions run build` clean.

## Task 1b — Every read of `customers` in `src/`, and whether it runs without sign-in
Public routes are only `/login`, `/customer-sign/:token` and `/request-service` (`App.tsx:88-90`).
Everything else sits under `<ProtectedRoute>` (`App.tsx:93-176`).

| Read | Where it is called | Without sign-in? |
|---|---|---|
| `customerService.subscribeToCustomers` (`customerService.ts:40`) | `useCustomers` hook | No (staff pages) |
| `customerService.getAllCustomers` (`:70`) | `RecycleBinPage:92`, `PendingJobsPage:83` | No |
| | **`ServiceRequestModal:135` (loadData)** | **Yes, in standalone mode (`/request-service`)** |
| `customerService.getCustomerByCode` (`:93`) | `CustomerDetailPage:50`, `useCustomers:82`, `pdfService:533`, `pdfTemplateRenderer:2124` | No (staff; PDF paths are staff-only) |
| `customerService.createCustomer` existence `getDoc` (`:122`) | `JobModal:728`, `useCustomers:36` | No |
| | **`ServiceRequestModal:404` (submit auto-create)** | **Yes, in standalone mode** |
| Direct queries | `CustomersPage:54`, `CustomerFollowUpPage:29`, `JobsPage:57`, `JobDetailPage:49` | No |
| `issuePortalCode` uniqueness query (`customerPortalService.ts:119`) | `CustomerDetailPage` | No |
| `customers/{id}/…` subcollection paths | `firestoreDeletionService` (staff deletion) | No |

- `CustomerSignPage` imports only `jobShareTokenService` and types, so it reads no customers.
- `LoginPage` reads no customers.

**Result.** The prompt expected only one unauthenticated reader, and there were two, both in
`ServiceRequestModal` standalone mode:
- `getAllCustomers` at load, which the prompt expected;
- the submit auto-create, which reads `customers` before writing. The prompt did not list this
  one.

After this phase **neither runs in standalone mode**, so no unauthenticated path reads
`customers`. See "What proved wrong" 1.

## Verified facts (actual lines, before editing)
| # | Prompt fact | Found |
|---|---|---|
| 1 | customers block `firestore.rules:53-74`, `allow read: if true` ~:71, helpers present | ✓ block is :52-80 (header comment :52), `allow read: if true` :71, `callerRole`/`callerHasPermission` :54-66 |
| 2 | `standalone` :41/:49; public page `isOpen={true}` :111 | ✓ (`PublicServiceRequestPage.tsx:109-116`) |
| 2 | `loadData` :133-150, customers first in one try | ✓. All three list loaders swallow their own errors, so only `getAllCustomers` can throw here |
| 2 | name UI :540-590, handlers :158/:184 | ✓ (:545-592; handler :159, its comment :158) |
| 2 | submit :385-420 name match + auto-create; "fails quietly today" for a public visitor | ✓ for a visitor who is **not** signed in. See "What proved wrong" 1 |
| 2 | default row :75-90; `ServiceRequestEquipment` `types/index.ts:349-371` | ✓ |
| 3 | `lookupCustomerByPortalCode` → `{ customer, rows }`; not-found rejects; `formatDateDMY` | ✓. The SDK error code is `functions/not-found` (`@firebase/functions` `FunctionsError`: `` `${FUNCTIONS_TYPE}/${code}` ``) |
| 4 | the card's gate is UI-only | ✓ (until this phase's rule) |

## What proved wrong or incomplete in the prompt
1. **"Without a code, behave exactly as today" conflicts with this prompt's own STOP condition,
   and "standalone" does not mean "not signed in".**
   - The no-code submit path auto-creates through `customerService.createCustomer`, which
     **reads** `customers` first (`customerService.ts:122`). Kept as is, that would still be an
     unauthenticated `customers` read after the lock.
   - `PublicServiceRequestPage` wraps the form in its own `AuthProvider`, which uses
     `onAuthStateChanged` (`AuthContext.tsx:44`). A staff member already signed in on that
     browser is therefore `currentUser` on `/request-service`. There is no customer list to match
     against anymore, so for them the kept auto-create would **create a duplicate customer on
     every no-code submit**. Today the public list stops that, by exact name match.
   - **Resolution:** the public form never name-matches and never auto-creates. Its only
     customer link is an applied company code.
   - For a visitor who is not signed in, the outcome is unchanged. Their auto-create always
     failed: `customers` create needs sign-in, and `system/customerIdSettings` needs sign-in too.
   - Requests without a code are still linked at conversion by the existing exact-name fallback
     (`PendingJobsPage.tsx:77-94`, staff only).
   - Staff mode is untouched.
   - "Exactly as today" was impossible for the name match anyway, because the list is gone.
2. **A blank name or address on the customer record would make the form impossible to submit.**
   The prompt said to set and lock them. `CustomerModal` requires only code and name, so some
   records have no address. Locking an empty required field leaves the customer stuck.
   - **Resolution:** `applyPortalCustomer` keeps what was typed when the record's value is
     blank, and the form locks only the fields the record actually supplies.
3. **Check (d) cannot be done in the UI as written.**
   - The card hides Issue and Remove from users without `customers.edit`.
   - Both roles that exist hold `customers.edit`. `DEFAULT_ROLE_PERMISSIONS.standardUser`
     includes it (`roleService.ts:128-176`), and Phase 36 recorded only `admin` and `staff` roles
     in the database.
   - So there is no such user to try. Check (d) is replaced with Rules Playground simulations
     (below).
4. **Deploy note precision.** "If rules go out before hosting, the old public form loses its
   equipment/manufacturer lists" is not quite right. The old form loses its **manufacturer and
   model** suggestion lists, because `getAllCustomers` throws first in the shared try. Public
   visitors never had the equipment-type list or the calibration-method list:
   `certificate_number_configs` (`firestore.rules:208-209`) and `calibrationMethodList` both
   need sign-in today. The live public page logs "Missing or insufficient permissions" for both.
5. **The function was not deployed** (HTTP 404 above), so the deploy order's step 1 is required.

## Observations (not changed; for a later phase)
- **A public request's `customerCode` is whatever the browser sends.** `serviceRequests` is
  `allow create: if true` with no field checks, and conversion trusts `request.customerCode`
  (`PendingJobsPage.tsx:79`).
  - Anyone can post a request carrying any customer code. This was already true before this
    phase.
  - Company codes will make linked public requests common, so staff should glance at the linked
    customer when converting.
  - A later phase could flag on conversion when the request's company name and the linked
    customer differ.
- **The client and the rule disagree about admins.** The client's `can()` grants admins
  everything without reading `roles/admin` (`PermissionContext.tsx:50-53,88-90`). The rule reads
  `roles/admin`. If `customers.edit` is ever removed from a role document, issuing fails with
  permission-denied while an admin still sees the button. This is the same pattern as Phase 36.
- The public page logs permission errors for the equipment-type and calibration-method lists on
  every load. This happened before this phase and is harmless, because the form falls back to
  free text.

## Test counts and builds
| | Before | After |
|---|---|---|
| `npm test` | 101 files / 2096 tests | **102 files / 2115 tests** (+19 new, none modified) |
| `npx tsc --noEmit` | clean | clean |
| `npm --prefix functions run build` | clean | clean |
| `npm run build` | — | clean (`✓ built`; the 500 kB chunk-size message is a warning) |

New `src/utils/__tests__/portalForm.test.ts` (19 tests):
- `applyPortalCustomer` (5):
  - sets name, address and code;
  - contact, phone and email are taken (trimmed) only when non-blank, otherwise typed values
    are kept;
  - a blank record name or address keeps the typed value;
  - other fields are untouched and the input is not mutated.
- `equipmentFromPortalRow` (2): the four fields, everything else `''`, exactly the default row's
  keys (no date or certificate carried over).
- `addPortalRow` (10):
  - a single untouched row (blank or whitespace-only) is replaced;
  - it appends when the single row has any content, or when there are 2+ rows;
  - an empty list gets the instrument;
  - no duplicate on the same serial and name (case-insensitive, trimmed), including against a
    manually typed row;
  - the same serial with a different name is added (one unit, two equipment types), and so is
    the same name with a different serial;
  - rows with a blank serial are never de-duplicated;
  - no mutation.
- **Rule pattern vs alphabet** (2): reads `firestore.rules` and checks that the one
  `portalCode.matches('…')` pattern accepts exactly the 32 alphabet characters (scanning
  U+0000–U+024F), with 10 required. It rejects 9, 11 and lower case.

**Hand check of the regex (Task 4):** `[A-HJ-NP-Z2-9]` is `A-H` (8) + `J-N` (5) + `P-Z` (11)
+ `2-9` (8), which is 32: `ABCDEFGH` `JKLMN` `PQRSTUVWXYZ` `23456789`, exactly
`PORTAL_CODE_ALPHABET` (`src/utils/portalCode.ts`), without I, O, 0 and 1. The test above
confirms it.

**Browser check** (`http://localhost:5173/request-service`, signed out = a real public visitor):
- The company code box and the "Look up" button render above the company name, with the help
  text.
- An empty code is ignored: no message, no call.
- Enter in the code box runs the lookup and does **not** submit the form.
- With the function undeployed, the call is blocked by CORS, which the SDK reports as
  `functions/internal`. The form shows "The company code could not be checked just now…", not
  "not recognised", so a missing function never looks like a wrong code.
- The company name is a plain box: "Enter your company or organization name.", no suggestions.
- At 375 px wide, nothing extends past the viewport (no horizontal scroll).

Not exercised here: the success path and "not recognised". Both need the deployed function and
an issued code; they are deploy checks (b) and (c). The form was not submitted, because that
would create a real request. Staff mode could not be opened because it needs sign-in. Its code
path is unchanged (see the diff).

## What changed
- **`firestore.rules`, customers block only:**
  - `allow read: if request.auth != null` (public read removed, comment explains Phase 46B);
  - `create` additionally requires that `portalCode` is absent;
  - `update` additionally requires that, when `portalCode` or `portalCodeIssuedAt` is touched,
    the caller has `customers.edit` and the new `portalCode` is absent or matches
    `^[A-HJ-NP-Z2-9]{10}$`;
  - two local functions (`touchesPortalCode`, `portalCodeAbsentOrValid`) declared next to the
    block's existing helpers;
  - delete, and every other block, unchanged.
  - Ordinary edits that don't touch the code stay open to any signed-in user, as before.
- **`src/utils/portalForm.ts`** (new, pure): `applyPortalCustomer`, `equipmentFromPortalRow`,
  `addPortalRow`.
- **`src/components/ServiceRequestModal.tsx`:**
  - `loadData` (:150): the customer list is loaded only when **not** standalone, in its own try.
    The three master lists load through `Promise.allSettled`, each independent.
  - Company name handler (:185): in standalone mode it only sets the name. No suggestions, and
    no customer-code changes from typing.
  - Company code UI (:658): "Company code (if you have one)" plus "Look up" and the help text.
    - Lookup (:232): an empty input is ignored and the button is disabled while looking up.
    - On success: `applyPortalCustomer`, and the name and address supplied by the record become
      read-only (grey). A green bar shows the applied code with "Use a different code" (:257),
      which unlocks the fields, drops the link and keeps what was typed.
    - On not-found: "Company code not recognised. Check the code, or fill in your details
      below." Nothing else changes.
    - Any other error shows a "could not be checked just now" message.
  - "Your instruments in our system" (:941), shown at the top of Equipment Information: name,
    model, S/N, last calibration and due date (dd/mm/yyyy or '—'), newest calibration first.
    Each row's "Add to request" becomes "Added" (`addPortalRow`, :266).
  - Submit (:460-481), standalone only: the customer code comes only from an applied company
    code. No name match, no auto-create.
  - `handleClose` also resets the company-code state.
  - Staff mode: same expressions, same autocomplete, same auto-create. The one difference is
    in a failure case: if the customer list fails to load, the master lists now still load
    (before, the shared try skipped them).

## Owner deploy order (the order matters)
**Before you start:** nobody presses "Issue new code" until step 3 is done.

1. **Deploy the function** (46B-1 steps 1–3):
   ```
   firebase deploy --only functions:lookupCustomerByPortalCode
   gcloud run services get-iam-policy lookupcustomerbyportalcode --region=asia-southeast1
   ```
   If there is no `allUsers → roles/run.invoker` binding:
   ```
   gcloud run services add-iam-policy-binding lookupcustomerbyportalcode --region=asia-southeast1 --member=allUsers --role=roles/run.invoker
   ```
   Wrong-code check. Expect `404` with "Company code not recognised.", **not** the HTML
   "Page not found" it returns today:
   ```powershell
   try { Invoke-RestMethod -Uri "https://asia-southeast1-scs-lims.cloudfunctions.net/lookupCustomerByPortalCode" -Method Post -ContentType "application/json" -Body '{"data":{"code":"AAAAA-AAAAA"}}' }
   catch { $_.Exception.Response.StatusCode.value__; $_.ErrorDetails.Message }
   ```
2. **Deploy hosting first:** `firebase deploy --only hosting` (or your usual way). Its predeploy
   runs the tests and the build, and it ships the whole working tree. The new public form does
   not read `customers`, so it works under the old rules too.
3. **Then deploy the rules:** `firebase deploy --only firestore:rules`. The CLI compiles the rules
   before releasing them, and a compile error stops the deploy without touching the live rules.
   Rules could not be compiled on this machine.
4. **Checks:**
   - **(a)** Unauthenticated list of customers. Expect `HTTP 403`:
     ```
     curl.exe -s -w "\nHTTP %{http_code}\n" "https://firestore.googleapis.com/v1/projects/scs-lims/databases/(default)/documents/customers?pageSize=1"
     ```
   - **(b)** In a **private window** (signed out), open `/request-service`.
     - Enter `AAAAA-AAAAA` and press Look up. Expect "Company code not recognised. Check the
       code, or fill in your details below."
     - "Could not be checked just now" means the function is unreachable: recheck step 1.
     - Type a few letters into Manufacturer and Model. Suggestions should appear: the lists
       still load. Equipment types and calibration methods never loaded for public visitors;
       that is unchanged.
   - **(c)** Signed in, open a customer and press "Issue new code", then Copy. In a private
     window on `/request-service`, paste the code and press Look up. Expect:
     - company name and address grey and locked;
     - contact, phone and email filled where the record has them;
     - "Your instruments in our system" listing them;
     - "Add to request" turns to "Added" and the instrument appears under Equipment.

     Submitting creates a real request; cancel it in Pending Requests if it was only a test.
   - **(d)** Rules Playground (Firebase Console → Firestore → Rules → Rules Playground; the
     simulations change no data). Use simulation type `update`, location `customers/<a real
     customer id>`, Authenticated on:

     | | Auth UID | New data | Expect |
     |---|---|---|---|
     | d1 | your own UID (admin) | adds `portalCode` = `ABCDEFGHJK` | ALLOW |
     | d2 | your own UID | `portalCode` = `ABCDEFGHJ0` (0 not allowed) | DENY |
     | d3 | your own UID | `portalCode` = `abcdefghjk` (lower case) | DENY |
     | d4 | `nobody` (no users document → no role) | adds `portalCode` = `ABCDEFGHJK` | DENY |
     | d5 | `nobody` | changes only `phone` | ALLOW (ordinary edits stay open to any signed-in user) |
     | d6 | type `create`, location `customers/TEST-NEW`, your UID | data includes `portalCode` | DENY (without it: ALLOW) |
     | d7 | type `get`, location `customers/<id>`, Authenticated **off** | — | DENY |

     Testing (d) in the UI would need a role without "Edit existing customers", and none exists
     today.
   - **Staff mode** (Done-when 2): Pending Requests → new request (staff modal). The company name
     autocomplete should work as before.

If the rules go out before hosting, the old public form loses its manufacturer and model
suggestions and its customer autocomplete until hosting is deployed. It still submits.

## `git diff --stat` (this phase's files marked ★; "earlier work" = already modified when this session started)
```
 firestore.rules                                |  47 ++++-     ★ customers block (+ earlier Phase 46A hunk)
 functions/src/index.ts                         |   1 +        (earlier work, 46B-1)
 src/components/EquipmentSpreadsheetModal.tsx   |  14 +-       (earlier work)
 src/components/JobSelector.tsx                 |   9 +-       (earlier work)
 src/components/ServiceRequestModal.tsx         | 252 ++++++++++++++++++++++---  ★
 src/components/UsageLogEditModal.tsx           |  69 ++++---   (earlier work)
 src/pages/CustomerDetailPage.tsx               | 105 +++++++++++  (earlier work, 46B-1)
 src/pages/CustomerSignPage.tsx                 |  22 +--      (earlier work)
 src/pages/equipment/EquipmentDetailPage.tsx    |  30 ++-      (earlier work)
 src/pages/equipment/RegistrationWizardPage.tsx |  17 +-       (earlier work)
 src/pages/equipment/RetirementPage.tsx         |  52 ++++-     (earlier work)
 src/pages/equipment/UsageLogHistoryPage.tsx    |  37 +++-     (earlier work)
 src/pages/equipment/UsageLogNewPage.tsx        |  17 +-       (earlier work)
 src/services/equipmentControlService.ts        |  38 ++++     (earlier work)
 src/services/equipmentExportService.ts         |   8 +-       (earlier work)
 src/services/referenceStandardOptions.ts       |  17 ++      (earlier work)
 src/services/referenceStandardVariables.ts     |   2 +-       (earlier work)
 src/types/index.ts                             |   8 +        (earlier work, 46B-1)
 18 files changed, 627 insertions(+), 118 deletions(-)
```
New untracked files this phase (★): `src/utils/portalForm.ts`, `src/utils/__tests__/portalForm.test.ts`.

Not touched: the function, `customerPortalService`, `CustomerDetailPage`, every other rule,
every existing test, dependencies.

## Full diff of this phase's files
The `firestore.rules` diff below is against HEAD, so it also shows the Phase 46A
`jobShareTokens` hunk, which was already deployed. This phase's hunk is the customers block.
```diff
diff --git a/firestore.rules b/firestore.rules
index af53d66..d65567d 100644
--- a/firestore.rules
+++ b/firestore.rules
@@ -49,7 +49,7 @@ service cloud.firestore {
     
     // Jobs collection and subcollections - handled below with explicit subcollection rules
     
-    // Customers collection - allow public read for autocomplete, authenticated users can write
+    // Customers collection - authenticated users only (Phase 46B); portal codes need customers.edit
     match /customers/{customerId} {
       function callerRole() {
         return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
@@ -65,14 +65,37 @@ service cloud.firestore {
           action in get(/databases/$(database)/documents/roles/$(role)).data.permissions;
       }
 
-      // PUBLIC READ IS DELIBERATE AND MUST STAY. The unauthenticated service
-      // request form autocompletes the customer name against this collection;
-      // requiring auth here breaks that form for the customers who use it.
-      allow read: if true;
+      // Portal codes (Phase 46B). Issuing, changing or removing a code
+      // (portalCode / portalCodeIssuedAt) needs customers.edit, and a code
+      // must be 10 characters from the alphabet in src/utils/portalCode.ts —
+      // A-Z and 2-9 without I, O, 0 or 1.
+      function touchesPortalCode() {
+        return request.resource.data.diff(resource.data).affectedKeys()
+          .hasAny(['portalCode', 'portalCodeIssuedAt']);
+      }
+      function portalCodeAbsentOrValid() {
+        return !('portalCode' in request.resource.data) ||
+          request.resource.data.portalCode.matches('^[A-HJ-NP-Z2-9]{10}$');
+      }
+
+      // Signed-in users only. The public service-request form no longer reads
+      // this collection: a customer types their company code and the
+      // lookupCustomerByPortalCode Cloud Function (Admin SDK, which bypasses
+      // these rules) returns that one customer (Phase 46B). Public read
+      // exposed every customer's name, contact, address, email, phone and
+      // portal code.
+      allow read: if request.auth != null;
 
       // Creating and editing a customer stays open to any authenticated user
-      // — unchanged in effect from the blanket write this replaces.
-      allow create, update: if request.auth != null;
+      // — unchanged in effect from the blanket write this replaces — except
+      // for the portal code: never set at creation (codes are issued by an
+      // update), and changed only with customers.edit.
+      allow create: if request.auth != null &&
+        !('portalCode' in request.resource.data);
+      allow update: if request.auth != null && (
+        !touchesPortalCode() ||
+        (callerHasPermission('customers.edit') && portalCodeAbsentOrValid())
+      );
 
       // Deleting is destructive and now requires the permission the Roles
       // screen already offers (Phase 36).
@@ -822,14 +845,18 @@ service cloud.firestore {
     }
 
     // Job Share Tokens — temporary customer-signing links
-    // Public read: the unauthenticated CustomerSignPage must be able to load the token.
+    // Public get, staff-only list: the unauthenticated CustomerSignPage opens ONE token by its
+    //   random id (get). Listing is restricted to signed-in staff, because every token carries a
+    //   jobSnapshot (customer, contact, equipment) and a public list would expose all of them.
     // Authenticated create: only logged-in staff may generate signing links.
     // Unauthenticated update: the customer-sign page (no auth) may set ONLY
     //   `customerSignature` and `used` on a token that is not yet used and not expired.
     // Authenticated delete: staff can clean up consumed tokens after importing.
     match /jobShareTokens/{tokenId} {
-      // Anyone can read (needed for the public sign page)
-      allow read: if true;
+      // Anyone can fetch a single token by id (needed for the public sign page)
+      allow get: if true;
+      // Only authenticated users can list/query tokens
+      allow list: if request.auth != null;
 
       // Only authenticated users can create tokens
       allow create: if request.auth != null;
diff --git a/src/components/ServiceRequestModal.tsx b/src/components/ServiceRequestModal.tsx
index 611759e..a4d845b 100644
--- a/src/components/ServiceRequestModal.tsx
+++ b/src/components/ServiceRequestModal.tsx
@@ -8,6 +8,10 @@ import { getManufacturerNames } from '../services/manufacturerListService';
 import { getModelNames } from '../services/modelListService';
 import { certificateNumberConfigService } from '../services/certificateNumberConfigService';
 import { getCalibrationMethodNames } from '../services/calibrationMethodListService';
+import { lookupCustomerByPortalCode, type PortalCustomer } from '../services/customerPortalService';
+import { formatDateDMY, type CustomerEquipmentRow } from '../services/customerEquipmentHistory';
+import { applyPortalCustomer, addPortalRow } from '../utils/portalForm';
+import { formatPortalCode } from '../utils/portalCode';
 import { useToast } from '../hooks/useToast';
 import { useAuth } from '../contexts/AuthContext';
 
@@ -120,6 +124,19 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
   const [calibrationMethodNames, setCalibrationMethodNames] = useState<string[]>([]);
   const [calibrationMethodSuggestRow, setCalibrationMethodSuggestRow] = useState<number | null>(null);
 
+  // Company code — public form only (Phase 46B-2). The public form cannot read
+  // the customer list; a customer types the code the laboratory gave them and
+  // lookupCustomerByPortalCode returns their record and instruments.
+  const [portalCodeInput, setPortalCodeInput] = useState('');
+  const [portalLookingUp, setPortalLookingUp] = useState(false);
+  const [portalMessage, setPortalMessage] = useState('');
+  const [portalCustomer, setPortalCustomer] = useState<PortalCustomer | null>(null);
+  const [portalRows, setPortalRows] = useState<CustomerEquipmentRow[]>([]);
+  const [addedPortalRows, setAddedPortalRows] = useState<Set<number>>(() => new Set());
+  // Locked only when the record actually has a value (see applyPortalCustomer).
+  const lockCompanyName = !!portalCustomer?.name.trim();
+  const lockAddress = !!portalCustomer?.address.trim();
+
   const customerInputRef = useRef<HTMLInputElement>(null);
 
   // Single effect: stable deps [isOpen, standalone] (same length every render) for HMR / Fast Refresh.
@@ -131,21 +148,30 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
       certificateNumberConfigService.subscribeToEquipmentNames(setCertificateEquipmentTypeNames);
 
     const loadData = async () => {
-      try {
-        const customersData = await customerService.getAllCustomers();
-        setCustomers(customersData);
-
-        const [manufacturersData, modelsData, calibrationMethodsData] = await Promise.all([
-          getManufacturerNames(),
-          getModelNames(),
-          getCalibrationMethodNames(),
-        ]);
-        setManufacturers(manufacturersData);
-        setModels(modelsData);
-        setCalibrationMethodNames(calibrationMethodsData);
-      } catch (err) {
-        console.error('Error loading data:', err);
+      // Staff form only. `customers` is readable only when signed in (Phase
+      // 46B-2); the public form looks a customer up by company code instead.
+      if (!standalone) {
+        try {
+          const customersData = await customerService.getAllCustomers();
+          setCustomers(customersData);
+        } catch (err) {
+          console.error('Error loading customers:', err);
+        }
       }
+
+      // Master lists load on their own, each independent of the others, so a
+      // failure in one (or in the customer list above) cannot blank the rest.
+      const [manufacturersResult, modelsResult, calibrationMethodsResult] = await Promise.allSettled([
+        getManufacturerNames(),
+        getModelNames(),
+        getCalibrationMethodNames(),
+      ]);
+      if (manufacturersResult.status === 'fulfilled') setManufacturers(manufacturersResult.value);
+      else console.error('Error loading manufacturers:', manufacturersResult.reason);
+      if (modelsResult.status === 'fulfilled') setModels(modelsResult.value);
+      else console.error('Error loading models:', modelsResult.reason);
+      if (calibrationMethodsResult.status === 'fulfilled') setCalibrationMethodNames(calibrationMethodsResult.value);
+      else console.error('Error loading calibration methods:', calibrationMethodsResult.reason);
     };
 
     void loadData();
@@ -157,6 +183,13 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
 
   // Handle customer company name input with auto-complete
   const handleCustomerCompanyNameChange = (value: string) => {
+    if (standalone) {
+      // Public form: no customer list to suggest from, and the company code —
+      // not the typed name — is what links the customer.
+      setForm((prev) => ({ ...prev, customerCompanyName: value }));
+      return;
+    }
+
     setForm((prev) => {
       let nextCode = prev.customerCode || '';
       if (nextCode) {
@@ -195,6 +228,48 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
     setCustomerSuggestions([]);
   };
 
+  // Company code lookup (public form). A miss changes nothing on the form.
+  const handlePortalLookup = async () => {
+    const code = portalCodeInput.trim();
+    if (!code || portalLookingUp) return;
+    setPortalLookingUp(true);
+    setPortalMessage('');
+    try {
+      const { customer, rows } = await lookupCustomerByPortalCode(code);
+      setForm((prev) => applyPortalCustomer(prev, customer));
+      setPortalCustomer(customer);
+      // Newest calibration first, as on the staff customer page.
+      setPortalRows([...rows].sort((a, b) => b.calibrationDate.localeCompare(a.calibrationDate)));
+      setAddedPortalRows(new Set());
+    } catch (err) {
+      if ((err as { code?: string } | null)?.code === 'functions/not-found') {
+        setPortalMessage('Company code not recognised. Check the code, or fill in your details below.');
+      } else {
+        console.error('Error looking up company code:', err);
+        setPortalMessage('The company code could not be checked just now. Please try again, or fill in your details below.');
+      }
+    } finally {
+      setPortalLookingUp(false);
+    }
+  };
+
+  // Unlock name and address and drop the customer link; everything typed stays.
+  const handleUseDifferentCode = () => {
+    setPortalCustomer(null);
+    setPortalRows([]);
+    setAddedPortalRows(new Set());
+    setPortalCodeInput('');
+    setPortalMessage('');
+    setForm((prev) => ({ ...prev, customerCode: undefined }));
+  };
+
+  const handleAddPortalRow = (rowIndex: number) => {
+    const row = portalRows[rowIndex];
+    if (!row) return;
+    setForm((prev) => ({ ...prev, equipment: addPortalRow(prev.equipment, row) }));
+    setAddedPortalRows((prev) => new Set(prev).add(rowIndex));
+  };
+
   // Handle equipment field changes with auto-complete
   const handleEquipmentChange = (
     index: number,
@@ -383,18 +458,27 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
 
     try {
       // ── Customer lookup / auto-create ─────────────────────────────────────
+      // Public form (Phase 46B-2): the ONLY link is an applied company code.
+      // No name match (there is no customer list) and no auto-create: creating
+      // a customer reads `customers` first (customerService.createCustomer),
+      // which a public visitor cannot do, and a signed-in user on this page,
+      // with no list to match against, would create a duplicate customer every
+      // time. Without a code the request carries no customer code, and staff
+      // link it on conversion (PendingJobsPage name fallback), as for any
+      // public request.
       // Trim both sides before comparing so trailing spaces never cause a miss.
       const formName = form.customerCompanyName.trim().toLowerCase();
-      const existingCustomer = customers.find(
-        c => c.name.trim().toLowerCase() === formName
-      );
+      const existingCustomer = standalone
+        ? undefined
+        : customers.find(c => c.name.trim().toLowerCase() === formName);
 
       // resolvedCustomerCode: the code we'll attach to the service request.
       // Start from whatever the user selected in the dropdown (may be empty for new customers).
-      let resolvedCustomerCode: string | undefined =
-        existingCustomer?.customerCode || form.customerCode || undefined;
+      let resolvedCustomerCode: string | undefined = standalone
+        ? portalCustomer?.customerCode || undefined
+        : existingCustomer?.customerCode || form.customerCode || undefined;
 
-      if (!existingCustomer) {
+      if (!standalone && !existingCustomer) {
         // New customer — generate an ID and create the record.
         // Errors are logged but do NOT abort the service request; the SR will
         // still be saved with the resolved code so conversion can link it later.
@@ -507,6 +591,11 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
     setShowCustomerSuggestions(false);
     setShowEquipmentSuggestions({ manufacturer: false, model: false });
     setCalibrationMethodSuggestRow(null);
+    setPortalCodeInput('');
+    setPortalMessage('');
+    setPortalCustomer(null);
+    setPortalRows([]);
+    setAddedPortalRows(new Set());
     onClose();
   };
 
@@ -541,14 +630,75 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
           {/* Customer Information */}
           <div className="space-y-4">
             <h3 className="text-lg font-semibold text-gray-900">Customer Information</h3>
-            
+
+            {standalone && (
+              <div>
+                {portalCustomer ? (
+                  <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
+                    <div className="flex flex-wrap items-center justify-between gap-2">
+                      <span>
+                        Company code{' '}
+                        <span className="font-mono font-medium">{formatPortalCode(portalCodeInput.trim())}</span>{' '}
+                        applied. Your company details are filled in from our records.
+                      </span>
+                      <button
+                        type="button"
+                        onClick={handleUseDifferentCode}
+                        className="text-sm font-medium text-primary-600 hover:underline"
+                      >
+                        Use a different code
+                      </button>
+                    </div>
+                    <p className="mt-1 text-xs text-green-700">
+                      Your instruments are listed under Equipment Information below.
+                    </p>
+                  </div>
+                ) : (
+                  <>
+                    <label htmlFor="sr-company-code" className="block text-sm font-medium text-gray-700 mb-1">
+                      Company code (if you have one)
+                    </label>
+                    <p className="text-xs text-gray-500 mb-1">Your company code is provided by the laboratory.</p>
+                    <div className="flex gap-2">
+                      <input
+                        id="sr-company-code"
+                        type="text"
+                        value={portalCodeInput}
+                        onChange={(e) => setPortalCodeInput(e.target.value)}
+                        onKeyDown={(e) => {
+                          // Enter looks the code up instead of submitting the whole form.
+                          if (e.key === 'Enter') {
+                            e.preventDefault();
+                            void handlePortalLookup();
+                          }
+                        }}
+                        className="input w-full font-mono uppercase"
+                        placeholder="XXXXX-XXXXX"
+                        autoComplete="off"
+                        spellCheck={false}
+                      />
+                      <button
+                        type="button"
+                        onClick={() => void handlePortalLookup()}
+                        className="btn btn-secondary whitespace-nowrap"
+                        disabled={portalLookingUp}
+                      >
+                        {portalLookingUp ? 'Looking up…' : 'Look up'}
+                      </button>
+                    </div>
+                    {portalMessage && <p className="mt-1 text-sm text-red-600">{portalMessage}</p>}
+                  </>
+                )}
+              </div>
+            )}
+
             <div className="relative">
               <label className="block text-sm font-medium text-gray-700 mb-1">
                 Company / organization name <span className="text-red-500">*</span>
               </label>
               <p className="text-xs text-gray-500 mb-1">
                 {standalone
-                  ? 'Start typing your company name — existing customers will be suggested automatically.'
+                  ? (lockCompanyName ? 'Filled in from your company code.' : 'Enter your company or organization name.')
                   : 'Type to search your customer directory (same field as the job form). Choosing a row links the customer code for conversion to a job.'}
               </p>
               <input
@@ -562,16 +712,17 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
                     setShowCustomerSuggestions(true);
                   }
                 }}
-                className="input w-full"
+                readOnly={lockCompanyName}
+                className={lockCompanyName ? 'input w-full bg-gray-100 text-gray-700 cursor-not-allowed' : 'input w-full'}
                 required
-                placeholder="Type to search existing customers..."
+                placeholder={standalone ? 'Company or organization name' : 'Type to search existing customers...'}
               />
               {form.customerCode ? (
                 <p className="mt-1 text-xs text-gray-600">
                   Linked to customer code <span className="font-mono font-medium">{form.customerCode}</span>
                 </p>
               ) : null}
-              {showCustomerSuggestions && customerSuggestions.length > 0 && (
+              {!standalone && showCustomerSuggestions && customerSuggestions.length > 0 && (
                 <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                   {customerSuggestions.map((customer) => (
                     <button
@@ -598,7 +749,8 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
               <textarea
                 value={form.address || ''}
                 onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
-                className="input w-full"
+                readOnly={lockAddress}
+                className={lockAddress ? 'input w-full bg-gray-100 text-gray-700 cursor-not-allowed' : 'input w-full'}
                 rows={3}
                 required
               />
@@ -784,6 +936,54 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
               </button>
             </div>
 
+            {standalone && portalCustomer && (
+              <div className="rounded-lg border border-gray-200 bg-gray-50/80 p-4">
+                <h4 className="font-medium text-gray-900">Your instruments in our system</h4>
+                {portalRows.length === 0 ? (
+                  <p className="mt-1 text-sm text-gray-500">No instruments are on record for your company yet.</p>
+                ) : (
+                  <div className="mt-3 overflow-x-auto">
+                    <table className="min-w-full text-sm">
+                      <thead>
+                        <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-500">
+                          <th className="py-2 pr-4">Instrument</th>
+                          <th className="py-2 pr-4">Model</th>
+                          <th className="py-2 pr-4">S/N</th>
+                          <th className="py-2 pr-4 whitespace-nowrap">Last calibration</th>
+                          <th className="py-2 pr-4 whitespace-nowrap">Due date</th>
+                          <th className="py-2"><span className="sr-only">Add</span></th>
+                        </tr>
+                      </thead>
+                      <tbody className="divide-y divide-gray-200">
+                        {portalRows.map((r, rowIndex) => {
+                          const added = addedPortalRows.has(rowIndex);
+                          return (
+                            <tr key={`${r.jobDocId}-${r.serialNumber}-${r.equipmentName}-${rowIndex}`}>
+                              <td className="py-2 pr-4 text-gray-900">{r.equipmentName || '—'}</td>
+                              <td className="py-2 pr-4 text-gray-600">{r.model || '—'}</td>
+                              <td className="py-2 pr-4 text-gray-600 whitespace-nowrap">{r.serialNumber || '—'}</td>
+                              <td className="py-2 pr-4 text-gray-600 whitespace-nowrap">{formatDateDMY(r.calibrationDate)}</td>
+                              <td className="py-2 pr-4 text-gray-600 whitespace-nowrap">{formatDateDMY(r.dueDate)}</td>
+                              <td className="py-2 text-right">
+                                <button
+                                  type="button"
+                                  onClick={() => handleAddPortalRow(rowIndex)}
+                                  className="btn btn-secondary btn-sm whitespace-nowrap"
+                                  disabled={added}
+                                >
+                                  {added ? 'Added' : 'Add to request'}
+                                </button>
+                              </td>
+                            </tr>
+                          );
+                        })}
+                      </tbody>
+                    </table>
+                  </div>
+                )}
+              </div>
+            )}
+
             {form.equipment.map((eq, index) => {
               const calibrationMethodMatches = filterMasterListByQuery(
                 calibrationMethodNames,
diff --git a/src/utils/portalForm.ts b/src/utils/portalForm.ts
new file mode 100644
index 0000000..5992818
--- /dev/null
+++ b/src/utils/portalForm.ts
@@ -0,0 +1,96 @@
+/**
+ * Public service-request form + company code (Phase 46B-2) — pure helpers.
+ *
+ * A customer types their company code on the public form; the lookup
+ * (customerPortalService.lookupCustomerByPortalCode) returns their customer
+ * record and their instruments. These helpers apply that result to the form.
+ * No Firebase, no React.
+ */
+
+import type { ServiceRequestEquipment, ServiceRequestInput } from '../types';
+import type { CustomerEquipmentRow } from '../services/customerEquipmentHistory';
+import type { PortalCustomer } from '../services/customerPortalService';
+
+const hasText = (value: unknown): value is string =>
+  typeof value === 'string' && value.trim() !== '';
+
+/**
+ * Fill the form from the customer record.
+ *
+ * Company name and address come from the record (the form then locks them).
+ * A blank value on the record keeps what was typed instead — CustomerModal
+ * does not require an address, and locking an empty required field would
+ * leave the form impossible to submit. Contact, phone and email take the
+ * record's value only when it has one, like picking a customer from the staff
+ * autocomplete (ServiceRequestModal handleSelectCustomer).
+ */
+export function applyPortalCustomer(form: ServiceRequestInput, customer: PortalCustomer): ServiceRequestInput {
+  return {
+    ...form,
+    customerCompanyName: hasText(customer.name) ? customer.name : form.customerCompanyName,
+    address: hasText(customer.address) ? customer.address : form.address,
+    customerCode: customer.customerCode,
+    contactName: hasText(customer.contact) ? customer.contact.trim() : form.contactName,
+    phoneNumber: hasText(customer.phone) ? customer.phone.trim() : form.phoneNumber,
+    email: hasText(customer.email) ? customer.email.trim() : form.email,
+  };
+}
+
+/**
+ * An instrument from the lookup as a request line: name, manufacturer, model
+ * and serial number from the row; every other field '' — the same shape as
+ * the form's default row (ServiceRequestModal.tsx, initial `equipment`).
+ */
+export function equipmentFromPortalRow(row: CustomerEquipmentRow): ServiceRequestEquipment {
+  return {
+    name: row.equipmentName,
+    manufacturer: row.manufacturer,
+    model: row.model,
+    capacity: '',
+    serialNumber: row.serialNumber,
+    calibrationPoint: '',
+    calibrationMethods: '',
+    unit: '',
+    resolution: '',
+    assetTag: '',
+    note: '',
+    accessories: '',
+    machineLocation: '',
+    calibrationDate: '',
+    certificateNumber: '',
+  };
+}
+
+/** True when every field of the line is missing or blank — the untouched default row. */
+function isEmptyEquipment(eq: ServiceRequestEquipment): boolean {
+  return Object.values(eq).every((v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === ''));
+}
+
+const sameText = (a: string | undefined, b: string | undefined): boolean =>
+  (a ?? '').trim().toUpperCase() === (b ?? '').trim().toUpperCase();
+
+/**
+ * Add an instrument from the lookup to the request.
+ * - A list that is exactly one untouched row is replaced, not appended to.
+ * - The same instrument is never added twice: same serial number and same
+ *   name (case-insensitive, trimmed), when the serial number is not blank.
+ *   One unit calibrated as two types (e.g. a UTM's Force and Extensometer)
+ *   shares a serial number but has two names, so both can be added.
+ * Returns the list unchanged when the instrument is already on it.
+ */
+export function addPortalRow(
+  equipmentList: ServiceRequestEquipment[],
+  row: CustomerEquipmentRow
+): ServiceRequestEquipment[] {
+  const item = equipmentFromPortalRow(row);
+
+  if (item.serialNumber.trim() !== '') {
+    const alreadyListed = equipmentList.some(
+      (eq) => sameText(eq.serialNumber, item.serialNumber) && sameText(eq.name, item.name)
+    );
+    if (alreadyListed) return equipmentList;
+  }
+
+  if (equipmentList.length === 1 && isEmptyEquipment(equipmentList[0])) return [item];
+  return [...equipmentList, item];
+}
diff --git a/src/utils/__tests__/portalForm.test.ts b/src/utils/__tests__/portalForm.test.ts
new file mode 100644
index 0000000..c0dac5f
--- /dev/null
+++ b/src/utils/__tests__/portalForm.test.ts
@@ -0,0 +1,245 @@
+/**
+ * Public form + company code (Phase 46B-2): the pure helpers that apply a
+ * lookup result to the service-request form, and agreement between the
+ * customers rule's portal-code pattern and the code alphabet.
+ */
+
+import { describe, it, expect } from 'vitest';
+import { readFileSync } from 'node:fs';
+import { fileURLToPath } from 'node:url';
+import type { ServiceRequestEquipment, ServiceRequestInput } from '../../types';
+import type { CustomerEquipmentRow } from '../../services/customerEquipmentHistory';
+import type { PortalCustomer } from '../../services/customerPortalService';
+import { applyPortalCustomer, equipmentFromPortalRow, addPortalRow } from '../portalForm';
+import { PORTAL_CODE_ALPHABET, PORTAL_CODE_LENGTH } from '../portalCode';
+
+/** The form's default equipment row (ServiceRequestModal.tsx, initial state). */
+const EMPTY_ROW: ServiceRequestEquipment = {
+  name: '',
+  manufacturer: '',
+  model: '',
+  capacity: '',
+  serialNumber: '',
+  calibrationPoint: '',
+  calibrationMethods: '',
+  unit: '',
+  resolution: '',
+  assetTag: '',
+  note: '',
+  accessories: '',
+  machineLocation: '',
+  calibrationDate: '',
+  certificateNumber: '',
+};
+
+function baseForm(overrides: Partial<ServiceRequestInput> = {}): ServiceRequestInput {
+  return {
+    customerCompanyName: '',
+    address: '',
+    contactName: '',
+    email: '',
+    phoneNumber: '',
+    fax: '',
+    customerReference: '',
+    requestedCalibrationDate: '',
+    generalRemarks: '',
+    serviceInformation: { serviceRequested: 'Calibration', statementOfConformity: 'Not required' },
+    equipment: [{ ...EMPTY_ROW }],
+    ...overrides,
+  } as ServiceRequestInput;
+}
+
+const CUSTOMER: PortalCustomer = {
+  customerCode: 'CM-25001',
+  name: 'Acme Testing Co.',
+  address: '1 Test Road, Bangkok',
+  contact: 'K. Somchai',
+  email: 'qa@acme.example',
+  phone: '02-000-0000',
+};
+
+function row(overrides: Partial<CustomerEquipmentRow> = {}): CustomerEquipmentRow {
+  return {
+    jobDocId: 'job-1',
+    jobId: 'J-001',
+    customerCode: 'CM-25001',
+    customerName: 'Acme Testing Co.',
+    jobCustomerContact: '',
+    jobCustomerPhone: '',
+    jobCustomerEmail: '',
+    equipmentName: 'Force',
+    certificateNumber: 'CERT-1',
+    manufacturer: 'Instron',
+    model: '5982',
+    serialNumber: 'SN-1',
+    calibrationDate: '2026-01-10',
+    dueDate: '2027-01-10',
+    daysUntilDue: 100,
+    status: 'not-due',
+    isLatest: true,
+    ...overrides,
+  };
+}
+
+describe('applyPortalCustomer', () => {
+  it('sets company name, address and customer code from the record', () => {
+    const next = applyPortalCustomer(
+      baseForm({ customerCompanyName: 'acme', address: 'typed address' }),
+      CUSTOMER
+    );
+    expect(next.customerCompanyName).toBe('Acme Testing Co.');
+    expect(next.address).toBe('1 Test Road, Bangkok');
+    expect(next.customerCode).toBe('CM-25001');
+  });
+
+  it("contact, phone and email take the record's value when it has one (trimmed)", () => {
+    const next = applyPortalCustomer(
+      baseForm({ contactName: 'typed', phoneNumber: 'typed', email: 'typed@x.example' }),
+      { ...CUSTOMER, contact: '  K. Somchai ', phone: ' 02-000-0000', email: 'qa@acme.example ' }
+    );
+    expect(next.contactName).toBe('K. Somchai');
+    expect(next.phoneNumber).toBe('02-000-0000');
+    expect(next.email).toBe('qa@acme.example');
+  });
+
+  it('contact, phone and email keep what was typed when the record has none', () => {
+    const next = applyPortalCustomer(
+      baseForm({ contactName: 'Typed Contact', phoneNumber: '081-111-1111', email: 'typed@x.example' }),
+      { ...CUSTOMER, contact: '', phone: '   ', email: '' }
+    );
+    expect(next.contactName).toBe('Typed Contact');
+    expect(next.phoneNumber).toBe('081-111-1111');
+    expect(next.email).toBe('typed@x.example');
+  });
+
+  it('a blank name or address on the record keeps what was typed (the form leaves it unlocked)', () => {
+    const next = applyPortalCustomer(
+      baseForm({ customerCompanyName: 'Typed Co.', address: 'Typed address' }),
+      { ...CUSTOMER, name: ' ', address: '' }
+    );
+    expect(next.customerCompanyName).toBe('Typed Co.');
+    expect(next.address).toBe('Typed address');
+    expect(next.customerCode).toBe('CM-25001');
+  });
+
+  it('leaves every other field alone and does not mutate the input', () => {
+    const equipment = [{ ...EMPTY_ROW, name: 'Force', serialNumber: 'X' }];
+    const form = baseForm({ fax: '02-999', customerReference: 'PO-7', generalRemarks: 'r', equipment });
+    const snapshot = JSON.parse(JSON.stringify(form));
+
+    const next = applyPortalCustomer(form, CUSTOMER);
+
+    expect(next.fax).toBe('02-999');
+    expect(next.customerReference).toBe('PO-7');
+    expect(next.generalRemarks).toBe('r');
+    expect(next.equipment).toBe(equipment);
+    expect(next.serviceInformation).toBe(form.serviceInformation);
+    expect(form).toEqual(snapshot);
+  });
+});
+
+describe('equipmentFromPortalRow', () => {
+  it('copies name, manufacturer, model and serial number; every other field is the default empty string', () => {
+    expect(equipmentFromPortalRow(row())).toEqual({
+      ...EMPTY_ROW,
+      name: 'Force',
+      manufacturer: 'Instron',
+      model: '5982',
+      serialNumber: 'SN-1',
+    });
+  });
+
+  it('has exactly the default row\'s fields — no calibration date, certificate or due date carried over', () => {
+    const item = equipmentFromPortalRow(row());
+    expect(Object.keys(item).sort()).toEqual(Object.keys(EMPTY_ROW).sort());
+    expect(item.calibrationDate).toBe('');
+    expect(item.certificateNumber).toBe('');
+  });
+});
+
+describe('addPortalRow', () => {
+  it('replaces a list that is exactly one untouched row', () => {
+    const next = addPortalRow([{ ...EMPTY_ROW }], row());
+    expect(next).toEqual([equipmentFromPortalRow(row())]);
+  });
+
+  it('treats a whitespace-only row as untouched', () => {
+    const next = addPortalRow([{ ...EMPTY_ROW, note: '   ' }], row());
+    expect(next).toHaveLength(1);
+    expect(next[0].serialNumber).toBe('SN-1');
+  });
+
+  it('appends when the single row has anything in it', () => {
+    for (const field of ['name', 'note', 'calibrationDate', 'machineLocation'] as const) {
+      const start = [{ ...EMPTY_ROW, [field]: 'x' }];
+      const next = addPortalRow(start, row());
+      expect(next).toHaveLength(2);
+      expect(next[0]).toBe(start[0]);
+    }
+  });
+
+  it('appends when there are two or more rows, even if one is empty', () => {
+    const start = [{ ...EMPTY_ROW }, { ...EMPTY_ROW }];
+    expect(addPortalRow(start, row())).toHaveLength(3);
+  });
+
+  it('an empty list gets the instrument', () => {
+    expect(addPortalRow([], row())).toEqual([equipmentFromPortalRow(row())]);
+  });
+
+  it('does not add the same instrument twice (serial number + name, case-insensitive, trimmed)', () => {
+    const once = addPortalRow([{ ...EMPTY_ROW }], row());
+    expect(addPortalRow(once, row())).toBe(once);
+
+    const typed = [{ ...EMPTY_ROW, name: ' force ', serialNumber: 'sn-1 ', manufacturer: 'typed' }];
+    expect(addPortalRow(typed, row())).toBe(typed);
+  });
+
+  it('adds the same serial number under a different name (one unit, two equipment types)', () => {
+    const once = addPortalRow([{ ...EMPTY_ROW }], row());
+    const next = addPortalRow(once, row({ equipmentName: 'Extensometer' }));
+    expect(next.map((e) => e.name)).toEqual(['Force', 'Extensometer']);
+  });
+
+  it('adds the same name under a different serial number', () => {
+    const once = addPortalRow([{ ...EMPTY_ROW }], row());
+    expect(addPortalRow(once, row({ serialNumber: 'SN-2' }))).toHaveLength(2);
+  });
+
+  it('never de-duplicates an instrument without a serial number', () => {
+    const once = addPortalRow([{ ...EMPTY_ROW }], row({ serialNumber: '' }));
+    const twice = addPortalRow(once, row({ serialNumber: '  ' }));
+    expect(twice).toHaveLength(2);
+  });
+
+  it('does not mutate the list it is given', () => {
+    const start = [{ ...EMPTY_ROW, name: 'Torque', serialNumber: 'T-9' }];
+    const snapshot = JSON.parse(JSON.stringify(start));
+    addPortalRow(start, row());
+    expect(start).toEqual(snapshot);
+  });
+});
+
+describe('firestore.rules customers block: portal-code pattern', () => {
+  // The rule validates a written portalCode with a regex; it must accept
+  // exactly the alphabet the app generates codes from (src/utils/portalCode.ts).
+  const rules = readFileSync(fileURLToPath(new URL('../../../firestore.rules', import.meta.url)), 'utf8');
+  const patterns = [...rules.matchAll(/portalCode\.matches\('([^']+)'\)/g)].map((m) => m[1]);
+
+  it('appears exactly once', () => {
+    expect(patterns).toHaveLength(1);
+  });
+
+  it('accepts exactly the 32 alphabet characters, 10 of them, nothing else', () => {
+    const re = new RegExp(patterns[0]);
+    const accepted: string[] = [];
+    for (let c = 0; c < 0x250; c++) {
+      const ch = String.fromCharCode(c);
+      if (re.test(ch.repeat(PORTAL_CODE_LENGTH))) accepted.push(ch);
+    }
+    expect(accepted.join('')).toBe([...PORTAL_CODE_ALPHABET].sort().join(''));
+    expect(re.test('A'.repeat(PORTAL_CODE_LENGTH - 1))).toBe(false);
+    expect(re.test('A'.repeat(PORTAL_CODE_LENGTH + 1))).toBe(false);
+    expect(re.test('abcdefghjk')).toBe(false); // stored codes are upper case
+  });
+});
```
