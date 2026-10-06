# Phase 47B — Result: public form picks the equipment type from the lab's list

Date: 2026-10-06 · Claude Code on the owner's PC · not committed, not deployed.

## Pre-work
- Working directory: `C:\Users\seela\Desktop\LIMS-New`
- Stop gate: `git log --oneline -1` = `39a7f66 Phases 45B-46H: …`; `docs/completed/PHASE_47A_RESULT.md`
  present.
- `git branch`: `* feature/trace-ui` (others unchanged from 47A).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  39a7f66 [feature/trace-ui]`.
- `git status` before work:
  - modified: `src/components/ServiceRequestModal.tsx` (the expected uncommitted 47A change);
  - untracked: the 47B prompt, `docs/completed/PHASE_47A_PROMPT_…`, `docs/completed/PHASE_47A_RESULT.md`,
    and `docs/validation-reports/platform-validation-local-2026-10-06T04-19-19-789Z-39a7f663f773.md`
    (written by the hosting predeploy script; not touched).
- Before editing, the current `ServiceRequestModal.tsx` was compared with HEAD + the diff saved in
  the 47A report: identical, so nobody else had edited it.
- Dev server: vite PID 19652, `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`.
  Same folder as the edits.
- Baseline: 104 files / 2160 tests passed; `tsc --noEmit` clean; `npm --prefix functions run build`
  clean; `npm run build` clean.

## Facts checked (actual lines)
1. `ServiceRequestModal.tsx` (47A version):
   - load effect `subscribeToEquipmentNames` :250-254, in both modes;
   - `renderEquipmentTypeControl` :732;
   - `equipmentTypeSelectOptions` :20.
   - Signed out the subscription fails: `firestore.rules:208-209` (`allow read: if request.auth != null`),
     and the console showed "Error subscribing to equipment names: Missing or insufficient permissions".
2. `certificateNumberConfigService.subscribeToEquipmentNames` :316-351: `certificate_number_configs`,
   `where('isActive','==',true)`, truthy `name`, `localeCompare` sort. Correct.
3. `functions/src/customerPortal.ts` uses `onCall({ region: 'asia-southeast1', invoker: 'public' })`;
   exports in `functions/src/index.ts`; project `scs-lims` (`.firebaserc`). Correct.
4. `equipmentFromPortalRow` sets `name: row.equipmentName`; the serial lookup sets `name: equipment.name`.
   Correct in code. See note 3 below.

## What in the prompt proved wrong or incomplete (none blocked the work)
1. **`typeChoice` alone cannot run the control.** It reads only `eq.name`, so:
   - "Other" with an empty box is `{ '', '' }` (the box would vanish the moment Other is chosen);
   - typing a listed name in the Other box (e.g. "Force Gauge" on the way to "Force Gauge 500N")
     would flip the row back to the dropdown mid-typing.

   Added UI-only state `otherTypeRows` (rows where the customer chose Other), the same kind as 47A's
   `openDetailRows`. It moves with its row on remove/duplicate and resets on close. Nothing new is
   stored; `typeChoice` is used as specified for every row not in that set.
2. **"Same as fact 2" vs "trimmed, de-duplicated".** The staff list does not trim or de-duplicate,
   so the two lists differ only for a config name with surrounding spaces, or two configs with the
   same name. This does not create a new failure. `allocateCertificateNumber.ts:146-158` trims the
   incoming name but compares the stored name as-is, so a config stored with surrounding spaces
   cannot be allocated from either form. De-duplication also avoids duplicate React keys.
3. **Fact 4 / serial lookup.** For a signed-out customer the serial-number lookup never fills
   anything (`equipment` is auth-only, see 47A). The real sources of an unlisted name on the public
   form are "Add to request" and text typed before the list arrives. Both are handled (verified below).

## What changed
- **NEW `functions/src/equipmentTypes.ts`:** `listEquipmentTypeNames`,
  `onCall({ region: 'asia-southeast1', invoker: 'public' })`.
  - No auth, no input.
  - Reads `certificate_number_configs` where `isActive == true`, takes `d.get('name')` only, keeps
    non-empty trimmed strings, de-duplicates with a Set, sorts with `localeCompare`.
  - Returns `{ names }`. Logs one line: `Equipment type names listed {count}`.
  - On error, logs the error message (no document data) and throws `internal`.
- **`functions/src/index.ts`:** one export line.
- **NEW `src/services/equipmentTypeService.ts`:** `listPublicEquipmentTypeNames()` creates the
  callable inside the function and returns `[]` on any error (logged).
- **NEW `src/utils/equipmentTypeChoice.ts`:** `OTHER = '__other__'` and
  `typeChoice(name, names)`. Matching ignores surrounding spaces; on Other the text box keeps
  exactly what is stored.
- **NEW `src/utils/__tests__/equipmentTypeChoice.test.ts`:** 7 tests covering empty, listed, not
  listed, trimming (plus case-sensitivity), spaces-only, Other text kept as typed, and an empty list.
- **`src/components/ServiceRequestModal.tsx`, public form only:**
  - Load effect: public form calls `listPublicEquipmentTypeNames()` once (with a cancelled guard).
    The staff branch is the same `subscribeToEquipmentNames` call as before.
  - `renderEquipmentTypeControl`, so card and table both get it: when standalone and the list is
    non-empty, a required select of the names plus "Other (type it)" last. Choosing Other clears the
    name and shows a required text box; its text is `eq.name`. Choosing a listed name stores it. A
    row whose name is not listed opens as Other with the text filled. No "(not in manager)" option.
  - When the list is empty, the existing required text input renders, unchanged.
  - The staff branch is the original code, untouched.
  - Public help texts (card and table hint) now add: "or “Other (type it)” if it is not listed".
    Staff wording unchanged.
- **Unchanged:** submitted data (still one `eq.name` string), form state shape, validation, rules,
  `certificateNumberConfigService`, staff form.

## Tests and builds (after)
- `npm test`: **105 files / 2167 tests passed**, i.e. baseline + the new file's 7 tests. No
  existing test modified.
- `npx tsc --noEmit`: exit 0.
- `npm --prefix functions run build`: exit 0.
- `npm run build`: built, exit 0 (usual chunk-size warning only).

## What the function returns
Not deployed yet, and `certificate_number_configs` cannot be read signed out, so the real names are
not known here. Over HTTP the callable protocol wraps the return value in `result`:

```json
{"result":{"names":["<active config name 1>","<active config name 2>", "..."]}}
```

There are no other keys, at either level. Owner step 3 below shows the real list. In PowerShell,
`Invoke-RestMethod` prints it as `result` → `@{names=System.Object[]}`; add
`| ConvertTo-Json -Depth 3` to see the names.

## Browser check (`/request-service`, signed out, nothing submitted)
- **Function not deployed (the real state):** the service call fails with `functions/internal`
  in 42 ms, logs "Error loading equipment type names", and returns `[]`. Equipment type is the
  plain required text input in the table (1280 px), as before 47B. The table hint says "enter the
  name of your equipment type."
- **Dropdown before deploy:** I stubbed `window.fetch` in that browser tab only, so the callable
  returned `["Force Gauge","Pressure Gauge","Thermometer"]`, and remounted the page by client-side
  navigation. No code change was involved. Results:
  - 1280 px table: options are "Select equipment type…", the three names, then
    "Other (type it)". The select is required, the hint is updated, and there is no
    "(not in manager)" option.
  - Choose Other: the select stays on Other, and an empty, required "Type the equipment type" box
    appears under it in the same cell.
  - Typed "Force Gauge 500N", passing through the listed "Force Gauge": the row stayed on Other,
    focus stayed in the box, and the box held the full text.
  - Chose "Thermometer": the box disappeared and the select showed Thermometer.
  - Simulated check (c): the stub answered after 15 s. "Torque Wrench" was typed in the fallback
    text input, then the list arrived. The row showed Other with "Torque Wrench" in the box.
  - 390 px cards (reloaded at that width): the same dropdown with the new help text. Choosing Other
    shows the box under the select.
- **Not checked in the browser:** the staff form (needs sign-in). Its code path is unchanged.

## Owner deploy — in this order
1. Functions:
   ```powershell
   $env:FUNCTIONS_DISCOVERY_TIMEOUT=90
   firebase deploy --only functions:listEquipmentTypeNames
   ```
2. Invoker check:
   ```powershell
   gcloud run services get-iam-policy listequipmenttypenames --region=asia-southeast1
   ```
   If there is no `allUsers` → `roles/run.invoker` binding:
   ```powershell
   gcloud run services add-iam-policy-binding listequipmenttypenames --region=asia-southeast1 --member=allUsers --role=roles/run.invoker
   ```
3. PowerShell check, signed out. Expect the names only:
   ```powershell
   Invoke-RestMethod -Uri "https://asia-southeast1-scs-lims.cloudfunctions.net/listEquipmentTypeNames" -Method Post -ContentType "application/json" -Body '{"data":{}}' | ConvertTo-Json -Depth 3
   ```
4. Hosting (the usual way; predeploy runs tests and build). This also ships the undeployed 47A
   table, if hosting has not gone out since 47A.

## Owner checks
- (a) Public form, signed out: Equipment type is a dropdown of the lab's types, with
  "Other (type it)" last.
- (b) Choose Other, type a name, submit: the request shows that name in Pending Jobs.
- (c) "Add to request" an instrument whose type is not in the list: it shows as Other with the
  name filled.
- (d) Staff form: unchanged. Equipment type still lists the Certificate Number Manager types, with
  "(not in manager)" for an unlisted current name.

## Full diff (47B only)
`ServiceRequestModal.tsx` is shown against its 47A version (HEAD + the 47A diff), so only the 47B
change appears. New files are shown whole.

```diff
--- a/src/components/ServiceRequestModal.tsx
+++ b/src/components/ServiceRequestModal.tsx
@@ -12,6 +12,8 @@
 import { lookupCustomerByPortalCode, type PortalCustomer } from '../services/customerPortalService';
 import { formatDateDMY, type CustomerEquipmentRow } from '../services/customerEquipmentHistory';
 import { applyPortalCustomer, addPortalRow } from '../utils/portalForm';
+import { listPublicEquipmentTypeNames } from '../services/equipmentTypeService';
+import { OTHER, typeChoice } from '../utils/equipmentTypeChoice';
 import { formatPortalCode } from '../utils/portalCode';
 import { useToast } from '../hooks/useToast';
 import { useAuth } from '../contexts/AuthContext';
@@ -242,6 +244,10 @@
   const isLargeScreen = useMediaQuery(LG_MEDIA_QUERY);
   const showEquipmentTable = standalone && isLargeScreen;
   const [openDetailRows, setOpenDetailRows] = useState<Set<number>>(() => new Set());
+  // Public form: rows where the customer chose "Other (type it)" (Phase 47B).
+  // The name alone cannot say so while the box is empty, or while the typed
+  // text happens to equal a listed name.
+  const [otherTypeRows, setOtherTypeRows] = useState<Set<number>>(() => new Set());
 
   const customerInputRef = useRef<HTMLInputElement>(null);
 
@@ -250,8 +256,19 @@
   useEffect(() => {
     if (!isOpen) return;
 
-    const unsubscribeEquipmentNames =
-      certificateNumberConfigService.subscribeToEquipmentNames(setCertificateEquipmentTypeNames);
+    // Equipment type names. A signed-out customer cannot read the certificate
+    // configurations, so the public form asks the listEquipmentTypeNames
+    // function once (Phase 47B); the staff form keeps its live subscription.
+    let cancelled = false;
+    let unsubscribeEquipmentNames = () => {};
+    if (standalone) {
+      void listPublicEquipmentTypeNames().then((names) => {
+        if (!cancelled) setCertificateEquipmentTypeNames(names);
+      });
+    } else {
+      unsubscribeEquipmentNames =
+        certificateNumberConfigService.subscribeToEquipmentNames(setCertificateEquipmentTypeNames);
+    }
 
     const loadData = async () => {
       // Staff form only. `customers` is readable only when signed in (Phase
@@ -283,6 +300,7 @@
     void loadData();
 
     return () => {
+      cancelled = true;
       unsubscribeEquipmentNames();
     };
   }, [isOpen, standalone]);
@@ -447,6 +465,28 @@
     equipmentSuggestions[field].length > 0 &&
     (standalone ? equipmentSuggestRows[field] === index : showEquipmentSuggestions[field]);
 
+  // Public form equipment type (Phase 47B). "Other" empties the name for the
+  // customer to type; a listed name is stored as it is.
+  const handleEquipmentTypeSelect = (index: number, value: string) => {
+    if (value === OTHER) {
+      setOtherTypeRows((prev) => new Set(prev).add(index));
+      handleEquipmentChange(index, 'name', '');
+      return;
+    }
+    setOtherTypeRows((prev) => {
+      const next = new Set(prev);
+      next.delete(index);
+      return next;
+    });
+    handleEquipmentChange(index, 'name', value);
+  };
+
+  // Typing in the "Other" box keeps the row on Other, even when emptied to retype.
+  const handleOtherEquipmentTypeChange = (index: number, value: string) => {
+    setOtherTypeRows((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
+    handleEquipmentChange(index, 'name', value);
+  };
+
   const toggleDetailRow = (index: number) => {
     setOpenDetailRows((prev) => {
       const next = new Set(prev);
@@ -521,6 +561,7 @@
         equipment: prev.equipment.filter((_, i) => i !== index),
       }));
       setOpenDetailRows((prev) => shiftRowSet(prev, index, -1));
+      setOtherTypeRows((prev) => shiftRowSet(prev, index, -1));
     }
   };
 
@@ -550,6 +591,11 @@
       return { ...prev, equipment: newEquipment };
     });
     setOpenDetailRows((prev) => shiftRowSet(prev, index, 1));
+    setOtherTypeRows((prev) => {
+      const next = shiftRowSet(prev, index, 1);
+      if (prev.has(index)) next.add(index + 1);
+      return next;
+    });
   };
 
   // Handle form submission
@@ -716,6 +762,7 @@
     setShowEquipmentSuggestions({ manufacturer: false, model: false });
     setEquipmentSuggestRows({ manufacturer: null, model: null });
     setOpenDetailRows(new Set());
+    setOtherTypeRows(new Set());
     setCalibrationMethodSuggestRow(null);
     setPortalCodeInput('');
     setPortalMessage('');
@@ -734,8 +781,46 @@
     index: number,
     className: string,
     ariaLabel?: string
-  ) =>
-    certificateEquipmentTypeNames.length > 0 ? (
+  ) => {
+    // Public form with the lab's list (Phase 47B): the listed names, then
+    // "Other (type it)" with a text box. No "(not in manager)" option here.
+    if (standalone && certificateEquipmentTypeNames.length > 0) {
+      const selected = otherTypeRows.has(index)
+        ? OTHER
+        : typeChoice(eq.name || '', certificateEquipmentTypeNames).selected;
+      return (
+        <div className="space-y-1.5">
+          <select
+            value={selected}
+            onChange={(e) => handleEquipmentTypeSelect(index, e.target.value)}
+            className={className}
+            required
+            aria-label={ariaLabel}
+          >
+            <option value="">Select equipment type…</option>
+            {certificateEquipmentTypeNames.map((opt) => (
+              <option key={opt} value={opt}>
+                {opt}
+              </option>
+            ))}
+            <option value={OTHER}>Other (type it)</option>
+          </select>
+          {selected === OTHER && (
+            // On Other the stored name IS the typed text.
+            <input
+              type="text"
+              value={eq.name || ''}
+              onChange={(e) => handleOtherEquipmentTypeChange(index, e.target.value)}
+              className={className}
+              required
+              placeholder="Type the equipment type"
+              aria-label={ariaLabel ? `${ariaLabel} (other)` : 'Equipment type (other)'}
+            />
+          )}
+        </div>
+      );
+    }
+    return certificateEquipmentTypeNames.length > 0 ? (
       <select
         value={eq.name || ''}
         onChange={(e) => handleEquipmentChange(index, 'name', e.target.value)}
@@ -762,6 +847,7 @@
         aria-label={ariaLabel}
       />
     );
+  };
 
   /** Manufacturer or model input with its suggestion list. Render inside a `relative` element. */
   const renderEquipmentAutocomplete = (
@@ -1042,7 +1128,7 @@
       <p className="text-xs text-gray-500">
         Fields marked <span className="text-red-500">*</span> are required.{' '}
         Equipment type: {certificateEquipmentTypeNames.length > 0
-          ? 'select the type of equipment to be calibrated.'
+          ? 'select the type of equipment to be calibrated, or “Other (type it)” if it is not listed.'
           : 'enter the name of your equipment type.'}{' '}
         Serial number: the unique identifier on the equipment nameplate or label.{' '}
         Unit: e.g. V, °C, bar.{' '}
@@ -1574,7 +1660,7 @@
                     </label>
                     <p className="text-xs text-gray-500 mb-1">
                       {certificateEquipmentTypeNames.length > 0
-                        ? (standalone ? 'Select the type of equipment to be calibrated.' : 'Same types as Certificate Number Manager (matches the job form).')
+                        ? (standalone ? 'Select the type of equipment to be calibrated, or “Other (type it)” if it is not listed.' : 'Same types as Certificate Number Manager (matches the job form).')
                         : (standalone ? 'Enter the name of your equipment type.' : 'No types in Certificate Number Manager yet—enter a name, or add types under Settings.')}
                     </p>
                     {renderEquipmentTypeControl(eq, index, 'input w-full')}
diff --git a/functions/src/index.ts b/functions/src/index.ts
index 218f30d..ce185a0 100644
--- a/functions/src/index.ts
+++ b/functions/src/index.ts
@@ -16,3 +16,4 @@ export { pingFunctions } from './ping';
 export { allocateCertificateNumber } from './allocateCertificateNumber';
 export { lookupCustomerByPortalCode } from './customerPortal';
 export { allocateJobNumber } from './allocateJobNumber';
+export { listEquipmentTypeNames } from './equipmentTypes';
diff --git a/functions/src/equipmentTypes.ts b/functions/src/equipmentTypes.ts
new file mode 100644
index 0000000..0774b5c
--- /dev/null
+++ b/functions/src/equipmentTypes.ts
@@ -0,0 +1,65 @@
+/**
+ * listEquipmentTypeNames Cloud Function (Phase 47B)
+ *
+ * The public service-request form lets a customer pick the equipment type from
+ * the lab's list, so the name matches a certificate-number configuration when
+ * the request becomes a job. A signed-out customer cannot read
+ * `certificate_number_configs` (firestore.rules), and the rule must stay closed:
+ * rules cannot hide fields, and each configuration holds prefixes and running
+ * counters. This function returns the active configurations' names and nothing
+ * else.
+ *
+ * PUBLIC BY DESIGN: no auth check and no input. The response is built from the
+ * `name` field ONLY — never spread or log a configuration document here.
+ *
+ * Same list as the staff form's
+ * certificateNumberConfigService.subscribeToEquipmentNames (active configs,
+ * `name`, sorted with localeCompare), plus trimming and de-duplication.
+ *
+ * Called from `src/services/equipmentTypeService.ts`.
+ */
+
+import { onCall, HttpsError } from 'firebase-functions/v2/https';
+import * as logger from 'firebase-functions/logger';
+import { getApps, initializeApp } from 'firebase-admin/app';
+import { getFirestore } from 'firebase-admin/firestore';
+
+const CERTIFICATE_NUMBER_CONFIGS_COLLECTION = 'certificate_number_configs';
+
+/** The exact response shape. Twin: src/services/equipmentTypeService.ts. */
+export interface ListEquipmentTypeNamesResult {
+  names: string[];
+}
+
+export const listEquipmentTypeNames = onCall(
+  {
+    region: 'asia-southeast1',
+    invoker: 'public', // Public by design — see the header. No request.auth check.
+  },
+  async (): Promise<ListEquipmentTypeNamesResult> => {
+    if (!getApps().length) initializeApp();
+    const db = getFirestore();
+
+    try {
+      const snap = await db
+        .collection(CERTIFICATE_NUMBER_CONFIGS_COLLECTION)
+        .where('isActive', '==', true)
+        .get();
+
+      const unique = new Set<string>();
+      snap.docs.forEach((d) => {
+        const name = d.get('name');
+        if (typeof name === 'string' && name.trim() !== '') unique.add(name.trim());
+      });
+      const names = Array.from(unique).sort((a, b) => a.localeCompare(b));
+
+      logger.info('Equipment type names listed', { count: names.length });
+      return { names };
+    } catch (error) {
+      logger.error('Listing equipment type names failed', {
+        error: error instanceof Error ? error.message : String(error),
+      });
+      throw new HttpsError('internal', 'The equipment types could not be loaded.');
+    }
+  }
+);
diff --git a/src/services/equipmentTypeService.ts b/src/services/equipmentTypeService.ts
new file mode 100644
index 0000000..cac0fd2
--- /dev/null
+++ b/src/services/equipmentTypeService.ts
@@ -0,0 +1,33 @@
+/**
+ * Equipment type names for the public service-request form (Phase 47B).
+ *
+ * A signed-out customer cannot read `certificate_number_configs`; the
+ * `listEquipmentTypeNames` Cloud Function returns the active configurations'
+ * names only. The staff form keeps
+ * certificateNumberConfigService.subscribeToEquipmentNames.
+ */
+
+import { functions, httpsCallable } from './firebase';
+
+// Twin: ListEquipmentTypeNamesResult in functions/src/equipmentTypes.ts.
+interface ListEquipmentTypeNamesResult {
+  names: string[];
+}
+
+/**
+ * The lab's equipment type names, sorted. [] on any error (logged) — the
+ * public form then falls back to a free-text equipment type.
+ */
+export async function listPublicEquipmentTypeNames(): Promise<string[]> {
+  try {
+    const list = httpsCallable<Record<string, never>, ListEquipmentTypeNamesResult>(
+      functions,
+      'listEquipmentTypeNames'
+    );
+    const { data } = await list({});
+    return Array.isArray(data?.names) ? data.names.filter((n): n is string => typeof n === 'string') : [];
+  } catch (error) {
+    console.error('Error loading equipment type names:', error);
+    return [];
+  }
+}
diff --git a/src/utils/equipmentTypeChoice.ts b/src/utils/equipmentTypeChoice.ts
new file mode 100644
index 0000000..ce3af51
--- /dev/null
+++ b/src/utils/equipmentTypeChoice.ts
@@ -0,0 +1,29 @@
+/**
+ * Public service-request form (Phase 47B): the equipment type is picked from
+ * the lab's list, or typed after choosing "Other (type it)". The form stores
+ * only the name (`eq.name`); these helpers derive the control's state from it.
+ * No Firebase, no React.
+ */
+
+/** The select's value for "Other (type it)". Never stored in `eq.name`. */
+export const OTHER = '__other__';
+
+export interface TypeChoice {
+  /** The select's value: '' (nothing chosen), a listed name, or OTHER. */
+  selected: string;
+  /** The "Other" text box; '' unless `selected` is OTHER. */
+  otherText: string;
+}
+
+/**
+ * The control's state for a stored name. A name that is not in the list —
+ * e.g. from "Add to request" or a request typed before the list loaded —
+ * shows as Other with the name in the text box. Matching ignores surrounding
+ * spaces.
+ */
+export function typeChoice(name: string, names: readonly string[]): TypeChoice {
+  const trimmed = (name ?? '').trim();
+  if (trimmed === '') return { selected: '', otherText: '' };
+  if (names.includes(trimmed)) return { selected: trimmed, otherText: '' };
+  return { selected: OTHER, otherText: name };
+}
diff --git a/src/utils/__tests__/equipmentTypeChoice.test.ts b/src/utils/__tests__/equipmentTypeChoice.test.ts
new file mode 100644
index 0000000..3af58fc
--- /dev/null
+++ b/src/utils/__tests__/equipmentTypeChoice.test.ts
@@ -0,0 +1,40 @@
+/**
+ * Public form equipment type (Phase 47B): the select/"Other" state derived
+ * from the stored name.
+ */
+
+import { describe, it, expect } from 'vitest';
+import { OTHER, typeChoice } from '../equipmentTypeChoice';
+
+const NAMES = ['Force Gauge', 'Pressure Gauge', 'Thermometer'];
+
+describe('typeChoice', () => {
+  it('nothing stored: nothing chosen', () => {
+    expect(typeChoice('', NAMES)).toEqual({ selected: '', otherText: '' });
+  });
+
+  it('a listed name: that name is chosen', () => {
+    expect(typeChoice('Pressure Gauge', NAMES)).toEqual({ selected: 'Pressure Gauge', otherText: '' });
+  });
+
+  it('a name not in the list: Other, with the name in the text box', () => {
+    expect(typeChoice('Torque Wrench', NAMES)).toEqual({ selected: OTHER, otherText: 'Torque Wrench' });
+  });
+
+  it('matching is exact apart from surrounding spaces', () => {
+    expect(typeChoice('  Thermometer ', NAMES)).toEqual({ selected: 'Thermometer', otherText: '' });
+    expect(typeChoice('thermometer', NAMES)).toEqual({ selected: OTHER, otherText: 'thermometer' });
+  });
+
+  it('only spaces counts as nothing stored', () => {
+    expect(typeChoice('   ', NAMES)).toEqual({ selected: '', otherText: '' });
+  });
+
+  it('the Other text keeps what was typed, spaces included', () => {
+    expect(typeChoice('Torque ', NAMES)).toEqual({ selected: OTHER, otherText: 'Torque ' });
+  });
+
+  it('an empty list puts any name under Other', () => {
+    expect(typeChoice('Thermometer', [])).toEqual({ selected: OTHER, otherText: 'Thermometer' });
+  });
+});
```
