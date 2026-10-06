# Phase 46B-1 — Result: customer portal code (server lookup + staff controls)

## ⚠️ Read first: do not issue a real code until Phase 46B-2's rule lock is deployed

`customers` is still `allow read: if true` (firestore.rules:68-71; 46B-2 changes it).
`portalCode` is stored on the customer document, so **any code that exists is publicly
readable**: anyone can list `customers` without signing in, read every `portalCode`, and
pass it to `lookupCustomerByPortalCode`. That returns the customer's jobs (job numbers,
certificate numbers, instruments), which today need a sign-in (`jobs` rule, :675).

The function is harmless while no codes exist, because it can only return not-found. So:
- Deploying the function now is safe (owner steps 1–3 below).
- **Issuing a code** (owner step 4, or a staff member pressing "Issue new code") opens that
  customer's jobs to the public **until 46B-2's rule lock is live**. The prompt's step 4
  told the owner to do exactly that on a real customer. Step 4 is rewritten below.
- Don't deploy hosting with this card before 46B-2, or tell staff not to press "Issue new code"
  until then. The local dev server at :5173 already shows the card, and it talks to the live
  database.

Nothing was deployed, committed or pushed.

## Pre-work (2026-10-05)
- Working dir `C:\Users\seela\Desktop\LIMS-New`; branch `feature/trace-ui`; HEAD `3158461`.
- `git worktree list`: one worktree only (`C:/Users/seela/Desktop/LIMS-New`).
- Dev server: vite PID 16404, `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (parent `npm run dev`, PID 8100). Edits and server are in the same directory.
- Uncommitted Phase 45 / 46A work present as expected. Nothing committed, stashed,
  restored or cleaned.

## Verified facts (actual lines)
| # | Prompt fact | Found |
|---|---|---|
| 1 | functions exports `index.ts:14-16`; onCall pattern `allocateCertificateNumber.ts:112-123` | ✓ (onCall at :112, auth guard to :122) |
| 2 | `firebase.ts:41,64`; `certificateNumberGeneratorService.ts:15,185` | ✓ |
| 3 | `Customer` at `types/index.ts:137-148`; spreads at `customerService.ts:48,76,102`; CSV columns `exportService.ts:96-105` | ✓ — but see "What proved wrong" 1 and 2 |
| 4 | `buildEquipmentRows` inputs; `createdAt` must be a Date (`:125-127`) | ✓ |
| 5 | `CustomerDetailPage` loads by code `:26-50`; Edit button `~:103`; `customers.edit` at `roleService.ts:45` | ✓ |
| 6 | tests only under `src/`; `tsc --noEmit` covers `src/` only | ✓ (`vite.config.ts:17`; root `tsconfig.json` also excludes tests) |
| 7 | 2nd-gen callable may deploy without `allUsers → run.invoker` | ✓ recorded in `docs/completed/PHASE_38_RESULT.md:345-347` (Phase 35C) |

No function in `functions/src` reads `customers`, so no other server path would ship the new field.

## What proved wrong or incomplete in the prompt
1. **Customer documents do not store `customerCode`.** The document **id** is the code
   (`customerService.ts:47` "Document ID is the customer code"; `createCustomer` and
   `CustomerModal.tsx:100-115` write only name/contact/address/email/phone/timestamps).
   "jobs where customerCode == customer.customerCode" only works if the function takes the
   code from `doc.id`. Read from the document data, it would be `undefined`, and the Admin SDK
   query would throw, so every valid code would fail with `internal`. The function uses `doc.id`,
   with a comment.
2. **`portalCodeIssuedAt` arrives as a Firestore `Timestamp`, not a `Date`.** customerService
   spreads the raw document and converts only createdAt/updatedAt. The type is `Date` as the
   prompt specified. The field's doc comment says to read it through `firestoreToDate()`. The
   card does not display it.
3. **Owner deploy step 4 would expose a real customer's jobs** (see the warning at the top).
4. Observation (not changed): this page's `useToast()` state is never rendered. `App.tsx:82,181`
   renders its own separate instance, so the existing `success('Customer updated successfully')`
   at the page's edit modal is silently dropped. The new card shows its feedback inline instead.
5. Observation for 46B-2 (not changed): the `customers.edit` gate on the card is UI-only. The rule
   is `allow create, update: if request.auth != null`, so any signed-in user could write any
   `portalCode`, including a short or guessable one, through the SDK. 46B-2's rule could:
   - require `customers.edit` when `portalCode` changes;
   - require the value to be a 10-character string from the alphabet.

## Test counts and builds
| | Before | After |
|---|---|---|
| `npm test` | 99 files / 2062 tests | **101 files / 2096 tests** (+34 new, none modified) |
| `npx tsc --noEmit` | clean | clean |
| `npm --prefix functions run build` | clean | clean (`lib/index.js` exports `lookupCustomerByPortalCode`) |

The 34 new tests:
- `src/utils/__tests__/portalCode.test.ts` (23):
  - generation: length, alphabet, never 0/O/1/I, scripted bytes ≥ 224 redrawn, the 223/224
    boundary, a broken source throws;
  - normalise: accepts `abcde-fghjk` and ` ABCDE FGHJK ` plus NBSP and en/em dash; rejects 9/11
    characters, O/0/1/I in both cases, empty input, punctuation, non-strings, and non-ASCII
    look-alikes `ſ` and `ß`;
  - format/normalise round-trip;
  - **twin agreement**: the app and function copies give identical output on 218 inputs. It
    imports `functions/src/portalCode.ts` from the test only, as
    `certificateNumberGeneratorService.test.ts:35` already does.
- `src/services/__tests__/customerPortalService.test.ts` (11):
  - issue writes a valid normalised code plus a resolved timestamp and touches nothing else;
  - a code held by another customer is regenerated, and the other customer is untouched;
  - a reissue always changes the code;
  - it gives up after 5 taken draws without writing, and fails rather than creating a missing
    customer;
  - remove clears both fields only;
  - lookup calls the function by name, maps `createdAtMs` to a `Date` (proved by a same-date
    tie only a real Date can break), returns only this customer's latest rows (a foreign job in
    the response is filtered out), handles a null `createdAtMs`, and passes not-found through.

UI check: the dev server serves and compiles `CustomerDetailPage.tsx`, `customerPortalService.ts`
and `portalCode.ts` (HTTP 200 from vite). I could not view the rendered card: the browser pane was
not signed in, and signing in would send credentials to the live Firebase Auth. The owner should
open a customer page to look at it.

## What was built
- `src/utils/portalCode.ts` (pure):
  - `PORTAL_CODE_ALPHABET`, `PORTAL_CODE_LENGTH`;
  - `generatePortalCode(randomBytes)`, with rejection sampling and a guard against a broken
    byte source;
  - `normalizePortalCode`: removes whitespace and ASCII/Unicode dashes. It checks the alphabet
    case-insensitively *before* upper-casing, so only ASCII letters are ever upper-cased;
  - `formatPortalCode`.
- `functions/src/portalCode.ts`: exact twin of the alphabet, the length and
  `normalizePortalCode`, with a twin header in the same convention as `certificateNumberMath.ts`.
- `functions/src/customerPortal.ts`: `lookupCustomerByPortalCode`, `onCall({ region:
  'asia-southeast1', invoker: 'public' })`, no auth check.
  - **Every miss returns the same `not-found` / "Company code not recognised."**: input not a
    string, input over 64 characters, malformed, no match, 2+ customers holding the code
    (`limit(2)`), a re-check mismatch, or `isActive === false`.
  - Jobs are queried by `customerCode == doc.id`. `isDeleted` and `Void`/`Superseded` jobs are
    dropped on the server.
  - The response is built field by field from an allow-list, with no spreads. Non-string
    fields become `''`, which is what `buildEquipmentRows`' own `str()` does with them.
  - `createdAtMs` mirrors `firestoreToDate` branch for branch. `null` means "fallback", and the
    client applies the same fallback (`new Date()`), so instruments order exactly as on the
    staff page.
  - Logging: one line per call with `outcome` (found / not-found), a `reason` on not-found,
    and `customerCode` plus job count on success. A duplicate code logs a warning naming the
    customers that share it, so staff can reissue. **The code is never logged**, and
    unexpected error messages have it redacted. Unexpected errors become `internal`.
- `functions/src/index.ts`: export added.
- `src/services/customerPortalService.ts`:
  - `lookupCustomerByPortalCode(input)`: returns `{ customer, rows }`, where rows are the
    `buildEquipmentRows` rows with `isLatest` and this customerCode;
  - `issuePortalCode(customerDocId)`: `crypto.getRandomValues`, redraws if *any* customer
    holds the code (this one included), up to 5 attempts, then writes
    `{ portalCode, portalCodeIssuedAt: serverTimestamp() }`;
  - `removePortalCode(customerDocId)`: `deleteField()` on both.
- `src/types/index.ts`: `Customer.portalCode?`, `Customer.portalCodeIssuedAt?` (nothing else).
- `src/pages/CustomerDetailPage.tsx`: a "Customer portal code" card under the header.
  - Everyone who can open the page sees the formatted code and a Copy button, or "No code issued".
  - Users with `customers.edit` also see "Issue new code" (confirms first if a code exists) and
    "Remove code" (confirms first).
  - The customer reloads after each action, and feedback is shown inline.

## Exact response shape
The callable SDK returns this as `data`. Over raw HTTP it is wrapped as `{ "result": … }`.
```json
{
  "customer": {
    "customerCode": "CM-25001",
    "name": "…", "address": "…", "contact": "…", "email": "…", "phone": "…"
  },
  "jobs": [
    {
      "id": "<job document id>",
      "jobId": "…",
      "status": "Completed",
      "customerCode": "CM-25001",
      "customerName": "…",
      "certificateNumber": "…",
      "createdAtMs": 1767225600000,
      "equipment": [
        { "name": "…", "manufacturer": "…", "model": "…", "serialNumber": "…",
          "calibrationDate": "YYYY-MM-DD", "certificateNumber": "…" }
      ]
    }
  ]
}
```
All strings are `''` when missing, and `createdAtMs` is a number or `null`. A miss is HTTP 404,
`{"error":{"message":"Company code not recognised.","status":"NOT_FOUND"}}`.

## Owner deploy steps
1. Deploy the function only:
   ```
   firebase deploy --only functions:lookupCustomerByPortalCode
   ```
2. Check the public invoker binding (the Phase 35C lesson):
   ```
   gcloud run services get-iam-policy lookupcustomerbyportalcode --region=asia-southeast1
   ```
   If there is no `allUsers → roles/run.invoker` binding:
   ```
   gcloud run services add-iam-policy-binding lookupcustomerbyportalcode --region=asia-southeast1 --member=allUsers --role=roles/run.invoker
   ```
3. Wrong-code check. Expect `404` and the not-found message, **not** a 403 HTML page:
   ```powershell
   try { Invoke-RestMethod -Uri "https://asia-southeast1-scs-lims.cloudfunctions.net/lookupCustomerByPortalCode" -Method Post -ContentType "application/json" -Body '{"data":{"code":"AAAAA-AAAAA"}}' }
   catch { $_.Exception.Response.StatusCode.value__; $_.ErrorDetails.Message }
   ```
4. **Real-code check: do this AFTER 46B-2's `customers` rule lock is deployed** (see the top).
   Issue a code for one customer on its page and run the step 3 command with that code. Expect
   `result.customer` to be that customer and `result.jobs` to be their jobs only.
   - If you must test before 46B-2: use a customer whose job data you are willing to expose for a
     few minutes. Press "Remove code" right after the check, and confirm the step 3 command then
     returns not-found for that code.

## `git diff --stat` (whole working tree; this phase's files marked ★; "earlier work" = already modified when this session started)
```
 firestore.rules                                |  10 ++-     (Phase 46A)
 functions/src/index.ts                         |   1 +       ★
 src/components/EquipmentSpreadsheetModal.tsx   |  14 ++--    (earlier work)
 src/components/JobSelector.tsx                 |   9 ++-     (earlier work)
 src/components/UsageLogEditModal.tsx           |  69 +++++++++++-----  (earlier work)
 src/pages/CustomerDetailPage.tsx               | 105 +++++++++++++++++++++++++  ★
 src/pages/CustomerSignPage.tsx                 |  22 +++---   (earlier work)
 src/pages/equipment/EquipmentDetailPage.tsx    |  30 +++++--   (earlier work)
 src/pages/equipment/RegistrationWizardPage.tsx |  17 +---     (earlier work)
 src/pages/equipment/RetirementPage.tsx         |  52 +++++++++++-  (earlier work)
 src/pages/equipment/UsageLogHistoryPage.tsx    |  37 ++++++---  (earlier work)
 src/pages/equipment/UsageLogNewPage.tsx        |  17 +++-    (earlier work)
 src/services/equipmentControlService.ts        |  38 +++++++++  (earlier work)
 src/services/equipmentExportService.ts         |   8 +-     (earlier work)
 src/services/referenceStandardOptions.ts       |  17 ++++    (earlier work)
 src/services/referenceStandardVariables.ts     |   2 +-      (earlier work)
 src/types/index.ts                             |   8 ++      ★
```
New untracked files this phase (★):
- `functions/src/customerPortal.ts`
- `functions/src/portalCode.ts`
- `src/services/customerPortalService.ts`
- `src/services/__tests__/customerPortalService.test.ts`
- `src/utils/portalCode.ts`
- `src/utils/__tests__/portalCode.test.ts`

Not touched: `firestore.rules`, `ServiceRequestModal`, `PublicServiceRequestPage`,
`CustomerModal`, `exportService`, `fakeFirestore.ts` and every existing test. The test mocks
`deleteField` in its own `vi.mock` factory instead of changing the shared fake.

## Full diff of this phase's files
```diff
diff --git a/functions/src/index.ts b/functions/src/index.ts
index 94b7d31..3105941 100644
--- a/functions/src/index.ts
+++ b/functions/src/index.ts
@@ -14,3 +14,4 @@ if (!getApps().length) {
 export { exportJobsToGoogleDrive } from './exportToDrive';
 export { pingFunctions } from './ping';
 export { allocateCertificateNumber } from './allocateCertificateNumber';
+export { lookupCustomerByPortalCode } from './customerPortal';
diff --git a/src/pages/CustomerDetailPage.tsx b/src/pages/CustomerDetailPage.tsx
index 4712314..9ba5787 100644
--- a/src/pages/CustomerDetailPage.tsx
+++ b/src/pages/CustomerDetailPage.tsx
@@ -5,12 +5,15 @@ import { customerService } from '../services/customerService';
 import { CustomerModal } from '../components/CustomerModal';
 import { useJobs } from '../hooks/useJobs';
 import { useToast } from '../hooks/useToast';
+import { usePermission } from '../hooks/usePermission';
 import {
   STATUS_LABELS,
   buildEquipmentRows,
   formatDateDMY,
   type EquipmentRowStatus,
 } from '../services/customerEquipmentHistory';
+import { issuePortalCode, removePortalCode } from '../services/customerPortalService';
+import { formatPortalCode } from '../utils/portalCode';
 
 const STATUS_BADGE_CLASS: Record<EquipmentRowStatus, string> = {
   overdue: 'bg-red-100 text-red-800',
@@ -27,9 +30,15 @@ export const CustomerDetailPage: React.FC = () => {
   const { success } = useToast();
   const { jobs, loading: jobsLoading } = useJobs();
 
+  const { hasPermission: canEditCustomer } = usePermission('customers.edit');
+
   const [customer, setCustomer] = useState<Customer | null>(null);
   const [customerLoading, setCustomerLoading] = useState(true);
   const [showEditModal, setShowEditModal] = useState(false);
+  // Portal code card. Feedback is inline: this page's useToast() state is
+  // never rendered (App.tsx renders its own instance), so a toast would not show.
+  const [portalBusy, setPortalBusy] = useState(false);
+  const [portalMessage, setPortalMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
 
   const loadCustomer = useCallback(async () => {
     if (!customerCode) {
@@ -51,6 +60,55 @@ export const CustomerDetailPage: React.FC = () => {
     void loadCustomer();
   }, [loadCustomer]);
 
+  const handleCopyPortalCode = async () => {
+    if (!customer?.portalCode) return;
+    try {
+      await navigator.clipboard.writeText(formatPortalCode(customer.portalCode));
+      setPortalMessage({ kind: 'ok', text: 'Code copied.' });
+    } catch {
+      setPortalMessage({ kind: 'error', text: 'Could not copy. Select the code and copy it manually.' });
+    }
+  };
+
+  const handleIssuePortalCode = async () => {
+    if (!customer) return;
+    if (
+      customer.portalCode &&
+      !window.confirm('The current code will stop working immediately. Continue?')
+    ) {
+      return;
+    }
+    setPortalBusy(true);
+    setPortalMessage(null);
+    try {
+      await issuePortalCode(customer.id);
+      setPortalMessage({ kind: 'ok', text: 'New code issued.' });
+    } catch (err) {
+      console.error('Error issuing portal code:', err);
+      setPortalMessage({ kind: 'error', text: 'Could not issue a code. Please try again.' });
+    } finally {
+      await loadCustomer();
+      setPortalBusy(false);
+    }
+  };
+
+  const handleRemovePortalCode = async () => {
+    if (!customer?.portalCode) return;
+    if (!window.confirm('The current code will stop working immediately. Remove it?')) return;
+    setPortalBusy(true);
+    setPortalMessage(null);
+    try {
+      await removePortalCode(customer.id);
+      setPortalMessage({ kind: 'ok', text: 'Code removed.' });
+    } catch (err) {
+      console.error('Error removing portal code:', err);
+      setPortalMessage({ kind: 'error', text: 'Could not remove the code. Please try again.' });
+    } finally {
+      await loadCustomer();
+      setPortalBusy(false);
+    }
+  };
+
   const rows = useMemo(
     () =>
       buildEquipmentRows(jobs, new Date())
@@ -106,6 +164,53 @@ export const CustomerDetailPage: React.FC = () => {
           </div>
         </div>
 
+        <div className="card p-6 mb-6">
+          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
+            <div>
+              <h2 className="text-sm font-medium text-gray-900">Customer portal code</h2>
+              {customer.portalCode ? (
+                <div className="mt-1 flex flex-wrap items-center gap-3">
+                  <span className="font-mono text-lg tracking-wider text-gray-900">
+                    {formatPortalCode(customer.portalCode)}
+                  </span>
+                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleCopyPortalCode()}>
+                    Copy
+                  </button>
+                </div>
+              ) : (
+                <div className="mt-1 text-sm text-gray-500">No code issued</div>
+              )}
+            </div>
+            {canEditCustomer && (
+              <div className="flex flex-wrap gap-2">
+                <button
+                  type="button"
+                  className="btn btn-secondary whitespace-nowrap"
+                  disabled={portalBusy}
+                  onClick={() => void handleIssuePortalCode()}
+                >
+                  Issue new code
+                </button>
+                {customer.portalCode && (
+                  <button
+                    type="button"
+                    className="btn btn-ghost whitespace-nowrap"
+                    disabled={portalBusy}
+                    onClick={() => void handleRemovePortalCode()}
+                  >
+                    Remove code
+                  </button>
+                )}
+              </div>
+            )}
+          </div>
+          {portalMessage && (
+            <p className={`mt-3 text-sm ${portalMessage.kind === 'error' ? 'text-red-600' : 'text-green-700'}`}>
+              {portalMessage.text}
+            </p>
+          )}
+        </div>
+
         {rows.length === 0 ? (
           <div className="card p-12 text-center">
             <p className="text-gray-500">No calibrated equipment recorded for this customer yet.</p>
diff --git a/src/types/index.ts b/src/types/index.ts
index c17022c..abcdb59 100644
--- a/src/types/index.ts
+++ b/src/types/index.ts
@@ -143,6 +143,14 @@ export interface Customer {
   email?: string;
   phone?: string;
   isActive?: boolean;
+  /** Normalised customer portal code (src/utils/portalCode.ts); absent when none is issued. */
+  portalCode?: string;
+  /**
+   * When the current portal code was issued. customerService spreads the raw
+   * document, so this arrives as a Firestore Timestamp, not a Date — read it
+   * through firestoreToDate().
+   */
+  portalCodeIssuedAt?: Date;
   createdAt: Date;
   updatedAt: Date;
 }
diff --git a/src/utils/portalCode.ts b/src/utils/portalCode.ts
new file mode 100644
index 0000000..a78de97
--- /dev/null
+++ b/src/utils/portalCode.ts
@@ -0,0 +1,81 @@
+/**
+ * Customer portal codes (Phase 46B-1) — pure: no Firebase, no clock, no global
+ * randomness (the byte source is a parameter, so generation is testable).
+ *
+ * One code per company. Staff send it to the customer, who types it into the
+ * public service-request form to see their own company details and instruments.
+ * Shown as 'XXXXX-XXXXX'; stored normalised (no dash, upper case) as
+ * `customers/{id}.portalCode`.
+ *
+ * 32^10 ≈ 1.1 × 10^15 possible codes, so guessing one is not practical.
+ *
+ * ⚠️ TWIN IMPLEMENTATION — DO NOT EDIT ONE WITHOUT THE OTHER ⚠️
+ * Twin: `PORTAL_CODE_ALPHABET`, `PORTAL_CODE_LENGTH` and `normalizePortalCode`
+ * in `functions/src/portalCode.ts`. The lookup function normalises what the
+ * customer typed with its copy; if the two drift, a code that staff were shown
+ * can stop opening the customer. `src/utils/__tests__/portalCode.test.ts`
+ * checks the two agree.
+ */
+
+/** No 0/O or 1/I, so a code read aloud or copied by hand is unambiguous. */
+export const PORTAL_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
+export const PORTAL_CODE_LENGTH = 10;
+
+/**
+ * Bytes at or above this are redrawn. 224 = 7 × 32, so the bytes 0-223 map
+ * onto the 32 characters exactly 7 times each and every character is equally
+ * likely. Taking `byte % 32` over all 256 values would also be even here, but
+ * only because 256 happens to be a multiple of 32 — the rejection keeps the
+ * evenness independent of the alphabet size.
+ */
+const BYTE_LIMIT = 224;
+
+/** A healthy source rejects 1 byte in 8; this many empty rounds means it is broken. */
+const MAX_DRAWS = 100;
+
+/** Whitespace (including non-breaking), ASCII '-', and the Unicode dashes a phone or mail client may substitute. */
+const SEPARATORS = /[\s\-‐-―−]/g;
+
+/**
+ * Case-insensitive, and tested BEFORE upper-casing, so only ASCII letters are
+ * ever upper-cased: 'ſ'.toUpperCase() is 'S', and must not become one.
+ */
+const VALID_CODE = new RegExp(`^[${PORTAL_CODE_ALPHABET}]{${PORTAL_CODE_LENGTH}}$`, 'i');
+
+/**
+ * A new normalised code. `randomBytes(n)` must return n cryptographically
+ * random bytes, e.g. `(n) => crypto.getRandomValues(new Uint8Array(n))`.
+ */
+export function generatePortalCode(randomBytes: (n: number) => Uint8Array): string {
+  let code = '';
+  for (let draw = 0; draw < MAX_DRAWS && code.length < PORTAL_CODE_LENGTH; draw++) {
+    for (const byte of randomBytes(PORTAL_CODE_LENGTH - code.length)) {
+      if (byte >= BYTE_LIMIT) continue;
+      code += PORTAL_CODE_ALPHABET[byte % PORTAL_CODE_ALPHABET.length];
+      if (code.length === PORTAL_CODE_LENGTH) break;
+    }
+  }
+  if (code.length < PORTAL_CODE_LENGTH) {
+    throw new Error('The random source kept returning unusable bytes; no portal code was generated.');
+  }
+  return code;
+}
+
+/**
+ * What the customer typed -> the stored form, or null if it cannot be a code.
+ * Removes spaces and dashes and upper-cases; anything other than exactly 10
+ * characters from the alphabet is null.
+ */
+export function normalizePortalCode(input: string): string | null {
+  if (typeof input !== 'string') return null;
+  const stripped = input.replace(SEPARATORS, '');
+  return VALID_CODE.test(stripped) ? stripped.toUpperCase() : null;
+}
+
+/** 'ABCDEFGHJK' -> 'ABCDE-FGHJK'. A value that is not a valid code is returned unchanged. */
+export function formatPortalCode(code: string): string {
+  const normalized = normalizePortalCode(code);
+  if (!normalized) return code;
+  const half = PORTAL_CODE_LENGTH / 2;
+  return `${normalized.slice(0, half)}-${normalized.slice(half)}`;
+}
diff --git a/functions/src/portalCode.ts b/functions/src/portalCode.ts
new file mode 100644
index 0000000..b5fb946
--- /dev/null
+++ b/functions/src/portalCode.ts
@@ -0,0 +1,43 @@
+/**
+ * Customer portal code normalisation — pure, and therefore testable.
+ *
+ * ⚠️ TWIN IMPLEMENTATION — DO NOT EDIT ONE WITHOUT THE OTHER ⚠️
+ * Twin: `PORTAL_CODE_ALPHABET`, `PORTAL_CODE_LENGTH` and `normalizePortalCode`
+ * in `src/utils/portalCode.ts`.
+ *
+ * The browser bundle and the Cloud Functions bundle share no code — `src/` and
+ * `functions/` are separate packages, and application code must not import
+ * across them. So this logic is deliberately duplicated. The app generates and
+ * stores codes with its copy; `lookupCustomerByPortalCode` normalises what the
+ * customer typed with this one. If they drift, a code staff were shown can stop
+ * opening the customer.
+ *
+ * RULES FOR THIS FILE (same as certificateNumberMath.ts):
+ *   - No `firebase-admin`, no `firebase-functions`, no I/O of any kind.
+ * `src/utils/__tests__/portalCode.test.ts` imports this file directly and checks
+ * it agrees with the app's copy; a Firebase import here would break that test.
+ */
+
+/** No 0/O or 1/I, so a code read aloud or copied by hand is unambiguous. */
+export const PORTAL_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
+export const PORTAL_CODE_LENGTH = 10;
+
+/** Whitespace (including non-breaking), ASCII '-', and the Unicode dashes a phone or mail client may substitute. */
+const SEPARATORS = /[\s\-‐-―−]/g;
+
+/**
+ * Case-insensitive, and tested BEFORE upper-casing, so only ASCII letters are
+ * ever upper-cased: 'ſ'.toUpperCase() is 'S', and must not become one.
+ */
+const VALID_CODE = new RegExp(`^[${PORTAL_CODE_ALPHABET}]{${PORTAL_CODE_LENGTH}}$`, 'i');
+
+/**
+ * What the customer typed -> the stored form, or null if it cannot be a code.
+ * Removes spaces and dashes and upper-cases; anything other than exactly 10
+ * characters from the alphabet is null.
+ */
+export function normalizePortalCode(input: string): string | null {
+  if (typeof input !== 'string') return null;
+  const stripped = input.replace(SEPARATORS, '');
+  return VALID_CODE.test(stripped) ? stripped.toUpperCase() : null;
+}
diff --git a/functions/src/customerPortal.ts b/functions/src/customerPortal.ts
new file mode 100644
index 0000000..5f1244b
--- /dev/null
+++ b/functions/src/customerPortal.ts
@@ -0,0 +1,236 @@
+/**
+ * lookupCustomerByPortalCode Cloud Function (Phase 46B-1)
+ *
+ * The public service-request form is moving off reading the whole `customers`
+ * collection (Phase 46B-2 then locks that rule). Instead a customer types their
+ * company's portal code, and this function returns that ONE customer's contact
+ * details and a trimmed list of their jobs. The browser builds the instrument
+ * list from the jobs with the existing `buildEquipmentRows`
+ * (src/services/customerEquipmentHistory.ts), so the due-date logic stays in
+ * one place.
+ *
+ * PUBLIC BY DESIGN: there is deliberately NO auth check. The caller is a
+ * customer on the unauthenticated form. The only gate is an exact match on an
+ * active customer's code, so this function must never return data on anything
+ * less:
+ *   - Every miss is the SAME `not-found` error with the same message — a
+ *     malformed code, no match, two customers sharing a code, or an inactive
+ *     customer. The caller can never tell which.
+ *   - The response is built field by field from an allow-list. Never spread a
+ *     document here: a job carries prices, notes, signatures, attachments and
+ *     staff names that a customer must not receive.
+ *   - The code itself is never logged.
+ *
+ * Called from `src/services/customerPortalService.ts`.
+ */
+
+import { onCall, HttpsError } from 'firebase-functions/v2/https';
+import * as logger from 'firebase-functions/logger';
+import { getApps, initializeApp } from 'firebase-admin/app';
+import { getFirestore } from 'firebase-admin/firestore';
+import { normalizePortalCode } from './portalCode';
+
+const CUSTOMERS_COLLECTION = 'customers';
+const JOBS_COLLECTION = 'jobs';
+
+/** Longest input looked at. A formatted code is 11 characters; anything far longer cannot be one. */
+const MAX_INPUT_LENGTH = 64;
+
+/** The one answer for every code that does not open exactly one active customer. */
+const notFound = () => new HttpsError('not-found', 'Company code not recognised.');
+
+// -------------------------------------------------------------------
+// Types — the exact response shape. Twin: the types in
+// src/services/customerPortalService.ts.
+// -------------------------------------------------------------------
+
+export interface LookupCustomerByPortalCodeRequest {
+  code: string;
+}
+
+export interface PortalCustomer {
+  customerCode: string;
+  name: string;
+  address: string;
+  contact: string;
+  email: string;
+  phone: string;
+}
+
+export interface PortalEquipmentItem {
+  name: string;
+  manufacturer: string;
+  model: string;
+  serialNumber: string;
+  /** 'YYYY-MM-DD' as stored on the job item; '' when missing. */
+  calibrationDate: string;
+  certificateNumber: string;
+}
+
+export interface PortalJob {
+  /** Firestore document id of the job. */
+  id: string;
+  jobId: string;
+  status: string;
+  customerCode: string;
+  customerName: string;
+  certificateNumber: string;
+  /** Job `createdAt` in epoch ms; null where the app would fall back to "now". */
+  createdAtMs: number | null;
+  equipment: PortalEquipmentItem[];
+}
+
+export interface LookupCustomerByPortalCodeResult {
+  customer: PortalCustomer;
+  jobs: PortalJob[];
+}
+
+// -------------------------------------------------------------------
+// Field readers
+// -------------------------------------------------------------------
+
+/** A string field, or '' for anything else — what buildEquipmentRows' own `str()` does with it. */
+const str = (value: unknown): string => (typeof value === 'string' ? value : '');
+
+/**
+ * Epoch ms for a job's `createdAt`, mirroring `firestoreToDate`
+ * (src/utils/dateUtils.ts) branch for branch. null is every case where
+ * `firestoreToDate` returns its fallback; the client applies the same
+ * fallback, so the instrument list orders exactly as on the staff page.
+ */
+function toMillis(value: unknown): number | null {
+  if (!value) return null;
+  if (typeof (value as { toDate?: unknown }).toDate === 'function') {
+    const ms = (value as { toDate: () => Date }).toDate().getTime();
+    return Number.isNaN(ms) ? null : ms;
+  }
+  if (value instanceof Date) {
+    const ms = value.getTime();
+    return Number.isNaN(ms) ? null : ms;
+  }
+  const ms = new Date(value as string | number).getTime();
+  return Number.isNaN(ms) ? null : ms;
+}
+
+function toEquipmentItem(item: unknown): PortalEquipmentItem {
+  const i = item !== null && typeof item === 'object' ? (item as Record<string, unknown>) : {};
+  return {
+    name: str(i.name),
+    manufacturer: str(i.manufacturer),
+    model: str(i.model),
+    serialNumber: str(i.serialNumber),
+    calibrationDate: str(i.calibrationDate),
+    certificateNumber: str(i.certificateNumber),
+  };
+}
+
+function toPortalJob(id: string, data: Record<string, unknown>): PortalJob {
+  return {
+    id,
+    jobId: str(data.jobId),
+    status: str(data.status),
+    customerCode: str(data.customerCode),
+    customerName: str(data.customerName),
+    certificateNumber: str(data.certificateNumber),
+    createdAtMs: toMillis(data.createdAt),
+    equipment: Array.isArray(data.equipment) ? data.equipment.map(toEquipmentItem) : [],
+  };
+}
+
+/** Error text for the log with the code cut out, in case a driver message ever echoes a query value. */
+function redact(message: string, code: string): string {
+  return message.split(code).join('[code]');
+}
+
+// -------------------------------------------------------------------
+// Cloud Function
+// -------------------------------------------------------------------
+
+export const lookupCustomerByPortalCode = onCall(
+  {
+    region: 'asia-southeast1',
+    invoker: 'public', // Public by design — see the header. No request.auth check.
+  },
+  async (request): Promise<LookupCustomerByPortalCodeResult> => {
+    // ── Normalise ─────────────────────────────────────────────────
+    const raw = (request.data as Partial<LookupCustomerByPortalCodeRequest> | null | undefined)?.code;
+    const code =
+      typeof raw === 'string' && raw.length <= MAX_INPUT_LENGTH ? normalizePortalCode(raw) : null;
+    if (!code) {
+      logger.info('Portal code lookup', { outcome: 'not-found', reason: 'malformed' });
+      throw notFound();
+    }
+
+    if (!getApps().length) initializeApp();
+    const db = getFirestore();
+
+    try {
+      // ── The customer: exactly one, and active ─────────────────────
+      // limit(2), not 1: two customers holding the same code is a data error,
+      // and answering with either one could hand a customer someone else's data.
+      const customerSnap = await db
+        .collection(CUSTOMERS_COLLECTION)
+        .where('portalCode', '==', code)
+        .limit(2)
+        .get();
+
+      if (customerSnap.size !== 1) {
+        if (customerSnap.size > 1) {
+          // Staff must fix this: issue a new code for either customer.
+          logger.warn('Portal code lookup: the same code is held by more than one customer', {
+            outcome: 'not-found',
+            reason: 'duplicate',
+            customerCodes: customerSnap.docs.map((d) => d.id),
+          });
+        } else {
+          logger.info('Portal code lookup', { outcome: 'not-found', reason: 'no-match' });
+        }
+        throw notFound();
+      }
+
+      const customerDoc = customerSnap.docs[0];
+      const c = customerDoc.data();
+      // Re-check the match itself rather than trusting the query alone.
+      if (c.portalCode !== code || c.isActive === false) {
+        logger.info('Portal code lookup', {
+          outcome: 'not-found',
+          reason: c.isActive === false ? 'inactive' : 'mismatch',
+        });
+        throw notFound();
+      }
+
+      // The document id IS the customer code: customer documents do not store
+      // a `customerCode` field (customerService.ts:47, CustomerModal.tsx:112-115).
+      const customerCode = customerDoc.id;
+
+      // ── That customer's jobs ──────────────────────────────────────
+      const jobsSnap = await db.collection(JOBS_COLLECTION).where('customerCode', '==', customerCode).get();
+      const jobs = jobsSnap.docs
+        .filter((d) => {
+          const j = d.data();
+          return !j.isDeleted && j.status !== 'Void' && j.status !== 'Superseded';
+        })
+        .map((d) => toPortalJob(d.id, d.data()));
+
+      logger.info('Portal code lookup', { outcome: 'found', customerCode, jobs: jobs.length });
+
+      return {
+        customer: {
+          customerCode,
+          name: str(c.name),
+          address: str(c.address),
+          contact: str(c.contact),
+          email: str(c.email),
+          phone: str(c.phone),
+        },
+        jobs,
+      };
+    } catch (error) {
+      if (error instanceof HttpsError) throw error;
+      logger.error('Portal code lookup failed', {
+        error: redact(error instanceof Error ? error.message : String(error), code),
+      });
+      throw new HttpsError('internal', 'The lookup failed. Please try again later.');
+    }
+  }
+);
diff --git a/src/services/customerPortalService.ts b/src/services/customerPortalService.ts
new file mode 100644
index 0000000..5735be8
--- /dev/null
+++ b/src/services/customerPortalService.ts
@@ -0,0 +1,138 @@
+/**
+ * Customer portal codes (Phase 46B-1).
+ *
+ * Staff issue one code per company from the customer page and send it to the
+ * customer themselves. The customer types it into the public service-request
+ * form (Phase 46B-2), which calls `lookupCustomerByPortalCode` — a public Cloud
+ * Function that returns that one customer and a trimmed list of their jobs.
+ * The instrument list is then built here with the same `buildEquipmentRows`
+ * the staff customer page uses, so the due-date logic stays in one place.
+ */
+
+import type { Job } from '../types';
+import {
+  db,
+  collection,
+  doc,
+  query,
+  where,
+  getDocs,
+  updateDoc,
+  deleteField,
+  serverTimestamp,
+  functions,
+  httpsCallable,
+} from './firebase';
+import { buildEquipmentRows, type CustomerEquipmentRow } from './customerEquipmentHistory';
+import { generatePortalCode } from '../utils/portalCode';
+
+const CUSTOMERS_COLLECTION = 'customers';
+
+/** A clash needs two identical 10-character codes out of ~10^15; a few attempts is already generous. */
+const MAX_ISSUE_ATTEMPTS = 5;
+
+// Twin: the response types in functions/src/customerPortal.ts.
+
+export interface PortalCustomer {
+  customerCode: string;
+  name: string;
+  address: string;
+  contact: string;
+  email: string;
+  phone: string;
+}
+
+interface PortalEquipmentItem {
+  name: string;
+  manufacturer: string;
+  model: string;
+  serialNumber: string;
+  calibrationDate: string;
+  certificateNumber: string;
+}
+
+interface PortalJob {
+  id: string;
+  jobId: string;
+  status: string;
+  customerCode: string;
+  customerName: string;
+  certificateNumber: string;
+  createdAtMs: number | null;
+  equipment: PortalEquipmentItem[];
+}
+
+interface LookupResponse {
+  customer: PortalCustomer;
+  jobs: PortalJob[];
+}
+
+export interface PortalLookupResult {
+  customer: PortalCustomer;
+  /** The customer's instruments: latest calibration per instrument only. */
+  rows: CustomerEquipmentRow[];
+}
+
+/**
+ * Only the fields buildEquipmentRows reads (customerEquipmentHistory.ts:149-198).
+ * The function never sends the rest of a job, so the cast is to that subset.
+ */
+function toJob(job: PortalJob): Job {
+  return {
+    id: job.id,
+    jobId: job.jobId,
+    status: job.status,
+    customerCode: job.customerCode,
+    customerName: job.customerName,
+    certificateNumber: job.certificateNumber,
+    // Same fallback as firestoreToDate(), which the staff page's jobs go through.
+    createdAt: job.createdAtMs === null ? new Date() : new Date(job.createdAtMs),
+    equipment: job.equipment,
+  } as unknown as Job;
+}
+
+/**
+ * Look a customer up by the code they typed (any case, with or without the
+ * dash — the function normalises it). Rejects with the callable's
+ * `functions/not-found` error when the code does not open a customer.
+ */
+export async function lookupCustomerByPortalCode(input: string): Promise<PortalLookupResult> {
+  const lookup = httpsCallable<{ code: string }, LookupResponse>(functions, 'lookupCustomerByPortalCode');
+  const { data } = await lookup({ code: input });
+  const { customer } = data;
+  const rows = buildEquipmentRows(data.jobs.map(toJob), new Date()).filter(
+    (r) => r.isLatest && r.customerCode === customer.customerCode
+  );
+  return { customer, rows };
+}
+
+/**
+ * Give the customer a new code. Any previous code stops working at once,
+ * because the field is overwritten. Returns the new (normalised) code.
+ */
+export async function issuePortalCode(customerDocId: string): Promise<string> {
+  for (let attempt = 0; attempt < MAX_ISSUE_ATTEMPTS; attempt++) {
+    const code = generatePortalCode((n) => crypto.getRandomValues(new Uint8Array(n)));
+    // Taken by ANY customer, this one included, means draw again — so a reissue
+    // always changes the code, and the lookup never sees two holders.
+    const holders = await getDocs(
+      query(collection(db, CUSTOMERS_COLLECTION), where('portalCode', '==', code))
+    );
+    if (!holders.empty) continue;
+
+    await updateDoc(doc(db, CUSTOMERS_COLLECTION, customerDocId), {
+      portalCode: code,
+      portalCodeIssuedAt: serverTimestamp(),
+    });
+    return code;
+  }
+  throw new Error('Could not issue a unique portal code. Please try again.');
+}
+
+/** Remove the customer's code; it stops working at once. */
+export async function removePortalCode(customerDocId: string): Promise<void> {
+  await updateDoc(doc(db, CUSTOMERS_COLLECTION, customerDocId), {
+    portalCode: deleteField(),
+    portalCodeIssuedAt: deleteField(),
+  });
+}
diff --git a/src/utils/__tests__/portalCode.test.ts b/src/utils/__tests__/portalCode.test.ts
new file mode 100644
index 0000000..2691577
--- /dev/null
+++ b/src/utils/__tests__/portalCode.test.ts
@@ -0,0 +1,178 @@
+/**
+ * Customer portal codes (Phase 46B-1): generation, normalisation, formatting,
+ * and agreement with the Cloud Function's twin.
+ *
+ * The cross-package import below is deliberate and is allowed ONLY in tests
+ * (the convention set by certificateNumberGeneratorService.test.ts). The app
+ * and the function each carry their own normalizePortalCode; the last block
+ * of this file is the only executable check that the two still agree.
+ */
+
+import { describe, it, expect } from 'vitest';
+import { randomBytes as nodeRandomBytes } from 'node:crypto';
+import {
+  PORTAL_CODE_ALPHABET,
+  PORTAL_CODE_LENGTH,
+  generatePortalCode,
+  normalizePortalCode,
+  formatPortalCode,
+} from '../portalCode';
+import {
+  PORTAL_CODE_ALPHABET as FN_ALPHABET,
+  PORTAL_CODE_LENGTH as FN_LENGTH,
+  normalizePortalCode as fnNormalize,
+} from '../../../functions/src/portalCode';
+
+const realBytes = (n: number) => new Uint8Array(nodeRandomBytes(n));
+
+/** A byte source that hands out a fixed script, recording each request size. */
+function scripted(bytes: number[]) {
+  let pos = 0;
+  const requests: number[] = [];
+  const source = (n: number) => {
+    requests.push(n);
+    const out = bytes.slice(pos, pos + n);
+    pos += n;
+    return new Uint8Array(out);
+  };
+  return { source, requests };
+}
+
+describe('generatePortalCode', () => {
+  it('produces 10 characters, all from the alphabet', () => {
+    for (let i = 0; i < 500; i++) {
+      const code = generatePortalCode(realBytes);
+      expect(code).toHaveLength(PORTAL_CODE_LENGTH);
+      for (const ch of code) expect(PORTAL_CODE_ALPHABET).toContain(ch);
+    }
+  });
+
+  it('never produces 0, O, 1 or I', () => {
+    const all = Array.from({ length: 2000 }, () => generatePortalCode(realBytes)).join('');
+    expect(all).not.toMatch(/[0O1I]/);
+  });
+
+  it('the alphabet itself is 32 distinct characters without 0/O/1/I', () => {
+    expect(PORTAL_CODE_ALPHABET).toHaveLength(32);
+    expect(new Set(PORTAL_CODE_ALPHABET).size).toBe(32);
+    expect(PORTAL_CODE_ALPHABET).not.toMatch(/[0O1I]/);
+  });
+
+  it('maps bytes 0-223 onto the alphabet by byte % 32', () => {
+    const { source } = scripted([0, 1, 31, 32, 63, 64, 100, 191, 192, 223]);
+    const a = PORTAL_CODE_ALPHABET;
+    expect(generatePortalCode(source)).toBe(
+      a[0] + a[1] + a[31] + a[0] + a[31] + a[0] + a[100 % 32] + a[31] + a[0] + a[31]
+    );
+  });
+
+  it('redraws bytes >= 224 (224 = 7 × 32) instead of using them', () => {
+    // First round: 4 usable bytes among 6 rejected ones. Second round asks for
+    // the 6 still missing.
+    const { source, requests } = scripted([
+      224, 0, 255, 1, 230, 2, 240, 3, 250, 225,
+      4, 5, 6, 7, 8, 9,
+    ]);
+    const code = generatePortalCode(source);
+    expect(code).toBe(
+      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => PORTAL_CODE_ALPHABET[i]).join('')
+    );
+    expect(requests).toEqual([10, 6]);
+  });
+
+  it('accepts 223 and rejects 224 — the exact boundary', () => {
+    const { source } = scripted([224, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223]);
+    expect(generatePortalCode(source)).toBe(PORTAL_CODE_ALPHABET[31].repeat(10));
+  });
+
+  it('throws instead of looping forever when the source only returns unusable bytes', () => {
+    expect(() => generatePortalCode((n) => new Uint8Array(n).fill(255))).toThrow(/unusable bytes/);
+  });
+
+  it('its output is already normalised', () => {
+    for (let i = 0; i < 200; i++) {
+      const code = generatePortalCode(realBytes);
+      expect(normalizePortalCode(code)).toBe(code);
+    }
+  });
+});
+
+describe('normalizePortalCode', () => {
+  it('upper-cases and removes the dash', () => {
+    expect(normalizePortalCode('abcde-fghjk')).toBe('ABCDEFGHJK');
+  });
+
+  it('removes spaces, including leading and trailing ones', () => {
+    expect(normalizePortalCode(' ABCDE FGHJK ')).toBe('ABCDEFGHJK');
+  });
+
+  it('removes a non-breaking space and Unicode dashes a phone or mail client may substitute', () => {
+    expect(normalizePortalCode('ABCDE FGHJK')).toBe('ABCDEFGHJK');
+    expect(normalizePortalCode('ABCDE–FGHJK')).toBe('ABCDEFGHJK'); // en dash
+    expect(normalizePortalCode('ABCDE—FGHJK')).toBe('ABCDEFGHJK'); // em dash
+  });
+
+  it('rejects 9 and 11 characters', () => {
+    expect(normalizePortalCode('ABCDE-FGHJ')).toBeNull();
+    expect(normalizePortalCode('ABCDE-FGHJKL')).toBeNull();
+  });
+
+  it.each(['O', '0', '1', 'I'])("rejects a code containing '%s'", (ch) => {
+    expect(normalizePortalCode(`ABCDE-FGHJ${ch}`)).toBeNull();
+    expect(normalizePortalCode(`ABCDE-FGHJ${ch.toLowerCase()}`)).toBeNull();
+  });
+
+  it('rejects empty, punctuation and non-string input', () => {
+    expect(normalizePortalCode('')).toBeNull();
+    expect(normalizePortalCode('-----------')).toBeNull();
+    expect(normalizePortalCode('ABCDE_FGHJK')).toBeNull();
+    expect(normalizePortalCode('ABCDE.FGHJK')).toBeNull();
+    expect(normalizePortalCode(undefined as unknown as string)).toBeNull();
+    expect(normalizePortalCode(1234567890 as unknown as string)).toBeNull();
+  });
+
+  it('never upper-cases a non-ASCII look-alike into a valid character', () => {
+    // 'ſ'.toUpperCase() === 'S' and 'ß'.toUpperCase() === 'SS'.
+    expect(normalizePortalCode('ABCDEFGHJſ')).toBeNull();
+    expect(normalizePortalCode('ABCDEFGHß')).toBeNull();
+  });
+});
+
+describe('formatPortalCode', () => {
+  it("shows a stored code as 'XXXXX-XXXXX'", () => {
+    expect(formatPortalCode('ABCDEFGHJK')).toBe('ABCDE-FGHJK');
+  });
+
+  it('round-trips with normalizePortalCode', () => {
+    for (let i = 0; i < 200; i++) {
+      const code = generatePortalCode(realBytes);
+      const shown = formatPortalCode(code);
+      expect(shown).toMatch(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
+      expect(normalizePortalCode(shown)).toBe(code);
+      expect(formatPortalCode(shown)).toBe(shown);
+    }
+  });
+
+  it('returns a value that is not a valid code unchanged', () => {
+    expect(formatPortalCode('not a code')).toBe('not a code');
+  });
+});
+
+describe('twin agreement with functions/src/portalCode.ts', () => {
+  it('has the same alphabet and length', () => {
+    expect(FN_ALPHABET).toBe(PORTAL_CODE_ALPHABET);
+    expect(FN_LENGTH).toBe(PORTAL_CODE_LENGTH);
+  });
+
+  it('normalises every input exactly as the app does', () => {
+    const inputs = [
+      'abcde-fghjk', ' ABCDE FGHJK ', 'ABCDE FGHJK', 'ABCDE–FGHJK', 'ABCDE—FGHJK',
+      'ABCDE-FGHJ', 'ABCDE-FGHJKL', 'ABCDE-FGHJO', 'ABCDE-FGHJ0', 'ABCDE-FGHJ1', 'ABCDE-FGHJI',
+      '', '-----------', 'ABCDE_FGHJK', 'ABCDEFGHJſ', 'ABCDEFGHß', 'zzzzz zzzzz', '22222-99999',
+      ...Array.from({ length: 200 }, () => formatPortalCode(generatePortalCode(realBytes)).toLowerCase()),
+    ];
+    for (const input of inputs) {
+      expect(fnNormalize(input)).toBe(normalizePortalCode(input));
+    }
+  });
+});
diff --git a/src/services/__tests__/customerPortalService.test.ts b/src/services/__tests__/customerPortalService.test.ts
new file mode 100644
index 0000000..e93bd2a
--- /dev/null
+++ b/src/services/__tests__/customerPortalService.test.ts
@@ -0,0 +1,262 @@
+import { describe, it, expect, beforeEach, vi } from 'vitest';
+
+// Hoisted so the vi.mock factory below can reference them and each test can
+// inspect or override them.
+const mocks = vi.hoisted(() => ({
+  callable: vi.fn(),
+  httpsCallable: vi.fn(),
+  DELETE_FIELD: { __deleteField: true },
+}));
+
+vi.mock('../firebase', async () => {
+  const { createFakeFirestore } = await import('./fakeFirestore');
+  const fake = createFakeFirestore();
+  return {
+    ...fake,
+    // The shared fake has no deleteField(). Real Firestore removes a field
+    // whose update value is the deleteField() sentinel; do the same here.
+    deleteField: () => mocks.DELETE_FIELD,
+    updateDoc: async (ref: { path: string }, data: Record<string, unknown>) => {
+      await fake.updateDoc(ref as any, data as any);
+      const entry = fake.store.get(ref.path)!;
+      for (const [key, value] of Object.entries(data)) {
+        if (value === mocks.DELETE_FIELD) delete entry.data[key];
+      }
+    },
+    functions: {},
+    httpsCallable: mocks.httpsCallable,
+  };
+});
+
+import * as firebaseMock from '../firebase';
+import {
+  issuePortalCode,
+  removePortalCode,
+  lookupCustomerByPortalCode,
+} from '../customerPortalService';
+import { normalizePortalCode } from '../../utils/portalCode';
+
+type Store = Map<string, { data: any; version: number }>;
+const store = () => (firebaseMock as any).store as Store;
+
+function seedCustomer(id: string, extra: Record<string, unknown> = {}) {
+  store().set(`customers/${id}`, {
+    data: { name: `Customer ${id}`, contact: 'K. Somchai', address: 'Bangkok', ...extra },
+    version: 0,
+  });
+}
+
+/** A byte source for crypto.getRandomValues that replays fixed bytes, round by round. */
+function scriptRandomBytes(rounds: number[][]) {
+  let call = 0;
+  return vi.spyOn(crypto, 'getRandomValues').mockImplementation(((array: Uint8Array) => {
+    const bytes = rounds[Math.min(call, rounds.length - 1)];
+    call += 1;
+    array.set(bytes.slice(0, array.length));
+    return array;
+  }) as typeof crypto.getRandomValues);
+}
+
+const BYTES_A = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; // -> 'ABCDEFGHJK'
+const BYTES_B = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]; // -> 'LMNPQRSTUV'
+
+beforeEach(() => {
+  store().clear();
+  vi.restoreAllMocks();
+  mocks.callable.mockReset();
+  mocks.httpsCallable.mockReset();
+  mocks.httpsCallable.mockReturnValue(mocks.callable);
+});
+
+describe('issuePortalCode', () => {
+  it('writes a valid normalised code and an issue time, and returns the code', async () => {
+    seedCustomer('CM-25001');
+
+    const code = await issuePortalCode('CM-25001');
+
+    expect(normalizePortalCode(code)).toBe(code);
+    const data = store().get('customers/CM-25001')!.data;
+    expect(data.portalCode).toBe(code);
+    expect(typeof data.portalCodeIssuedAt?.toDate).toBe('function'); // serverTimestamp resolved
+    // Nothing else on the customer moved.
+    expect(data.name).toBe('Customer CM-25001');
+    expect(data.contact).toBe('K. Somchai');
+  });
+
+  it('regenerates when another customer already holds the generated code', async () => {
+    seedCustomer('CM-25001');
+    seedCustomer('CM-25002', { portalCode: 'ABCDEFGHJK' });
+    const spy = scriptRandomBytes([BYTES_A, BYTES_B]);
+
+    const code = await issuePortalCode('CM-25001');
+
+    expect(code).toBe('LMNPQRSTUV');
+    expect(spy).toHaveBeenCalledTimes(2);
+    expect(store().get('customers/CM-25001')!.data.portalCode).toBe('LMNPQRSTUV');
+    // The other customer's code is untouched.
+    expect(store().get('customers/CM-25002')!.data.portalCode).toBe('ABCDEFGHJK');
+  });
+
+  it('a reissue always changes the code, even if the draw repeats the current one', async () => {
+    seedCustomer('CM-25001', { portalCode: 'ABCDEFGHJK' });
+    scriptRandomBytes([BYTES_A, BYTES_B]);
+
+    expect(await issuePortalCode('CM-25001')).toBe('LMNPQRSTUV');
+    expect(store().get('customers/CM-25001')!.data.portalCode).toBe('LMNPQRSTUV');
+  });
+
+  it('gives up with an error, writing nothing, if every draw is taken', async () => {
+    seedCustomer('CM-25001');
+    seedCustomer('CM-25002', { portalCode: 'ABCDEFGHJK' });
+    scriptRandomBytes([BYTES_A]);
+
+    await expect(issuePortalCode('CM-25001')).rejects.toThrow('Could not issue a unique portal code');
+    expect(store().get('customers/CM-25001')!.data.portalCode).toBeUndefined();
+  });
+
+  it('fails for a customer that does not exist (does not create one)', async () => {
+    await expect(issuePortalCode('CM-99999')).rejects.toThrow();
+    expect(store().has('customers/CM-99999')).toBe(false);
+  });
+});
+
+describe('removePortalCode', () => {
+  it('clears both the code and the issue time, and nothing else', async () => {
+    seedCustomer('CM-25001', { portalCode: 'ABCDEFGHJK', portalCodeIssuedAt: { toDate: () => new Date() } });
+
+    await removePortalCode('CM-25001');
+
+    const data = store().get('customers/CM-25001')!.data;
+    expect('portalCode' in data).toBe(false);
+    expect('portalCodeIssuedAt' in data).toBe(false);
+    expect(data.name).toBe('Customer CM-25001');
+  });
+});
+
+describe('lookupCustomerByPortalCode', () => {
+  const customer = {
+    customerCode: 'CM-25001',
+    name: 'Acme Testing Co.',
+    address: 'Bangkok',
+    contact: 'K. Somchai',
+    email: 'qa@acme.example',
+    phone: '02-000-0000',
+  };
+
+  const item = (serialNumber: string, calibrationDate: string, extra: Record<string, unknown> = {}) => ({
+    name: 'Force',
+    manufacturer: 'Instron',
+    model: '5982',
+    serialNumber,
+    calibrationDate,
+    certificateNumber: '',
+    ...extra,
+  });
+
+  it('calls the function by name with the typed code', async () => {
+    mocks.callable.mockResolvedValue({ data: { customer, jobs: [] } });
+
+    await lookupCustomerByPortalCode('abcde-fghjk');
+
+    expect(mocks.httpsCallable).toHaveBeenCalledWith({}, 'lookupCustomerByPortalCode');
+    expect(mocks.callable).toHaveBeenCalledWith({ code: 'abcde-fghjk' });
+  });
+
+  it('maps createdAtMs to a Date: it breaks a same-date tie exactly as on the staff page', async () => {
+    // Two jobs calibrate the same instrument on the same day. Only createdAt can
+    // decide which is latest, so the result proves createdAtMs became a Date
+    // (buildEquipmentRows treats anything else as 0 and would keep the first).
+    mocks.callable.mockResolvedValue({
+      data: {
+        customer,
+        jobs: [
+          {
+            id: 'job-old', jobId: 'J-001', status: 'Completed', customerCode: 'CM-25001',
+            customerName: 'Acme Testing Co.', certificateNumber: '',
+            createdAtMs: Date.UTC(2026, 0, 1),
+            equipment: [item('SN-1', '2026-03-01', { certificateNumber: 'CERT-OLD' })],
+          },
+          {
+            id: 'job-new', jobId: 'J-002', status: 'Completed', customerCode: 'CM-25001',
+            customerName: 'Acme Testing Co.', certificateNumber: '',
+            createdAtMs: Date.UTC(2026, 1, 1),
+            equipment: [item('SN-1', '2026-03-01', { certificateNumber: 'CERT-NEW' })],
+          },
+        ],
+      },
+    });
+
+    const { rows } = await lookupCustomerByPortalCode('ABCDE-FGHJK');
+
+    expect(rows).toHaveLength(1);
+    expect(rows[0].certificateNumber).toBe('CERT-NEW');
+    expect(rows[0].jobDocId).toBe('job-new');
+  });
+
+  it('returns the customer as sent, and only this customer\'s latest rows', async () => {
+    mocks.callable.mockResolvedValue({
+      data: {
+        customer,
+        jobs: [
+          {
+            id: 'job-1', jobId: 'J-001', status: 'Completed', customerCode: 'CM-25001',
+            customerName: 'Acme Testing Co.', certificateNumber: '',
+            createdAtMs: Date.UTC(2025, 0, 10),
+            equipment: [item('SN-1', '2025-01-10'), item('SN-2', '2025-01-10')],
+          },
+          {
+            id: 'job-2', jobId: 'J-002', status: 'Completed', customerCode: 'CM-25001',
+            customerName: 'Acme Testing Co.', certificateNumber: '',
+            createdAtMs: Date.UTC(2026, 0, 10),
+            equipment: [item('SN-1', '2026-01-10')], // recalibrates SN-1
+          },
+          {
+            // Defence in depth: a job for another customer must never surface.
+            id: 'job-x', jobId: 'J-999', status: 'Completed', customerCode: 'CM-25002',
+            customerName: 'Someone Else', certificateNumber: '',
+            createdAtMs: Date.UTC(2026, 0, 10),
+            equipment: [item('SN-X', '2026-01-10')],
+          },
+        ],
+      },
+    });
+
+    const result = await lookupCustomerByPortalCode('ABCDE-FGHJK');
+
+    expect(result.customer).toEqual(customer);
+    const bySerial = Object.fromEntries(result.rows.map((r) => [r.serialNumber, r]));
+    expect(Object.keys(bySerial).sort()).toEqual(['SN-1', 'SN-2']);
+    expect(bySerial['SN-1'].calibrationDate).toBe('2026-01-10'); // latest only
+    expect(bySerial['SN-1'].dueDate).toBe('2027-01-10');
+    expect(bySerial['SN-2'].calibrationDate).toBe('2025-01-10');
+    expect(result.rows.every((r) => r.isLatest && r.customerCode === 'CM-25001')).toBe(true);
+  });
+
+  it('a null createdAtMs still produces a row (same fallback as firestoreToDate)', async () => {
+    mocks.callable.mockResolvedValue({
+      data: {
+        customer,
+        jobs: [
+          {
+            id: 'job-1', jobId: 'J-001', status: 'Completed', customerCode: 'CM-25001',
+            customerName: 'Acme Testing Co.', certificateNumber: '',
+            createdAtMs: null,
+            equipment: [item('SN-1', '2026-01-10')],
+          },
+        ],
+      },
+    });
+
+    const { rows } = await lookupCustomerByPortalCode('ABCDE-FGHJK');
+
+    expect(rows).toHaveLength(1);
+    expect(rows[0].serialNumber).toBe('SN-1');
+  });
+
+  it('passes the function\'s not-found error through', async () => {
+    const notFound = Object.assign(new Error('Company code not recognised.'), { code: 'functions/not-found' });
+    mocks.callable.mockRejectedValue(notFound);
+
+    await expect(lookupCustomerByPortalCode('ZZZZZ-ZZZZZ')).rejects.toBe(notFound);
+  });
+});
```
