# Phase 47A — Result: public request form, equipment as a table

Date: 2026-10-06 · Claude Code on the owner's PC · not committed, not deployed.

## Pre-work
- Working directory: `C:\Users\seela\Desktop\LIMS-New`
- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
  recovery/20251128-115142)
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  39a7f66 [feature/trace-ui]`
- `git status`: clean except untracked `docs/PHASE_47A_PROMPT_PUBLIC_FORM_EQUIPMENT_TABLE.md`
- `git log --oneline -3`: 39a7f66, 3158461, f7ea8af
- `docs/completed/PHASE_46H_RESULT.md`: present
- Dev server: vite PID 19652,
  `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` on `[::1]:5173`.
  Same folder as the edits.
- Baseline: 104 files / 2160 tests passed; `tsc --noEmit` clean; build clean (usual chunk-size warning).

## What in the prompt proved wrong (reported, then owner said "proceed with corrections")
1. **Fact 3:** JobModal's items **table** view (`JobModal.tsx:3216`) has no suggestion lists at
   all. Manufacturer, model and methods are plain inputs there. JobModal's portal lists are the Work
   Authorization "Received by" / "Technical reviewer" combos (rect sync ~:949-1000, `createPortal`
   ~:3821-3900). Those were used as the pattern.
2. **Marker reason and owner check (d):** rows added with "Add to request" never have a hidden field
   filled. `equipmentFromPortalRow` (`src/utils/portalForm.ts`) sets every field except type,
   manufacturer, model and serial number to `''`. The serial-number lookup cannot fill one either:
   it reads the `equipment` collection, which `firestore.rules:494-496` allows only when signed in,
   so it returns nothing for a public customer. Even when it succeeds, on the public form it fills
   only row fields and clears `note`. The marker is still built. It shows when a customer types or
   duplicates details. Check (d) is corrected below.

Line numbers in fact 1/2 were accurate (Equipment Information :928, `handleAddEquipment` :370,
map :989-1342, `showEquipmentSuggestions` :120 used :1065-1112, `checkEquipmentBySerialNumber` :310).

## What changed (only `src/components/ServiceRequestModal.tsx`)
- **Layout choice:** public form at `lg` (1024 px) and wider shows a table. Below `lg`, and always on
  the staff form, the cards render. Only one layout is rendered (`useMediaQuery`), not both hidden by
  CSS, because a hidden copy of a `required` input blocks the browser's submit.
- **Table:** # | Equipment type* | Manufacturer* | Model* | Serial number* | Capacity |
  Calibration point / Unit | actions. Actions are "More details" (per row, `aria-expanded`),
  duplicate, and remove (hidden when one row, as before). The four required inputs keep `required`
  and the red asterisk in the header.
- **More details:** a full-width row under the item, with the seven fields and their current labels
  and help texts. Each row opens and closes on its own, and open state moves with its row on
  duplicate/remove. A red dot on the toggle (plus screen-reader text and title) shows when any of
  the seven has a value.
- **Help texts:** column help texts moved into one hint line above the table (required marker,
  equipment-type hint, serial-number hint, unit examples, what "More details" holds). Placeholders:
  "Type to search...", "As on nameplate", "Point", "Unit".
- **Suggestions:**
  - Manufacturer and model lists now belong to one row on the public form, in both layouts. New
    state `equipmentSuggestRows`; focusing a field re-filters for that row's own value.
  - In the table, manufacturer, model and calibration-method lists render through
    `FloatingSuggestionList` (portal into `document.body`, `fixed`, follows scroll/resize), so the
    table scroll box and the page's `overflow-hidden` card cannot clip them.
  - Cards keep their absolute lists.
- **Shared code, no copied logic:** both layouts use the same handlers. Card JSX that both need was
  moved, unchanged, into render functions: `renderEquipmentTypeControl`,
  `renderEquipmentAutocomplete`, `renderEquipmentDetailField`, and the duplicate/remove buttons. The
  manufacturer/model filter in `handleEquipmentChange` moved into `filterEquipmentSuggestions`
  (same filter, same results).
- **Not changed:** form state shape, what is submitted, validation, services, rules.
- **Staff form:** same markup and same suggestion behaviour (shared `showEquipmentSuggestions` as
  before). A script compared the six detail-field blocks and both action buttons against the
  original card text (whitespace-normalised): all identical. The type control, autocompletes and
  calibration-method field were checked by reading the diff.

## Tests and build (after the change)
- `npm test`: **104 files / 2160 tests passed** (same as baseline). No test added or modified. A
  render test of ServiceRequestModal would need mocks for useAuth, useToast and seven services
  (the one existing page test mocks this component out), so it was skipped as not cheap.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: built, exit 0 (usual chunk-size warning only).
- `git status`: only `src/components/ServiceRequestModal.tsx` modified (plus this file and the
  prompt, untracked).

## Browser check (dev server, `/request-service`, not signed in, nothing submitted)
- **1280 px:** the table shows. With 2 rows the table is 797 px in a 797 px box, no horizontal
  scroll.
- **(c):** typed "o" in row 2 manufacturer. Exactly one list (Instron, Toni/Technik, Zwick/Roell)
  opened directly under row 2's input, not clipped. Picking Zwick/Roell filled row 2 only; row 1
  stayed empty.
- **More details:** opened row 1 and saw all seven fields with their labels/help texts. Typed an
  accessory and closed it: the marker showed on row 1 only. Opened row 2, duplicated row 1: the copy
  (row 2) had the marker and was closed, and the old row 2 moved to row 3 still open. Removed row 2:
  the open row moved back to row 2.
- **390 px (reloaded at that width):** cards as before ("Equipment #1", all labels and help texts),
  no table, no horizontal scroll. Added card 2 and typed "o" in its manufacturer: one list, under
  card 2 only.
- **Browser-pane limitation:** resizing this pane's emulated viewport fires neither `resize` nor
  media-query `change` events (checked with a plain listener), so the live table↔cards switch could
  not be shown there. Each width was checked by reloading. Real browsers fire these events; owner
  check (a)/(b) covers it.
- **Not checked in the browser:**
  - the staff form (needs sign-in);
  - the calibration-method list in the table. Logged-out visitors cannot read
    `calibrationMethodList`, so that list never appears on the public form today.

## Noticed, not changed (pre-existing)
- On the public form, logged out: `calibrationMethodList` and the certificate equipment-type
  subscription fail with "Missing or insufficient permissions" (console). So "Equipment type" is
  always a free-text input and preferred-method suggestions never appear for customers. The
  serial-number lookup also never fills anything for them (`equipment` is auth-only).
- Staff form: the manufacturer/model list still opens under every card at once, because staff mode
  was kept unchanged on purpose. Fixing it there is a one-line change in `equipmentSuggestionsOpen`
  if wanted.

## Owner deploy
1. **Hosting only** (the usual way; no rules, no functions). Hosting predeploy already runs the
   tests and the build.
2. Then reload the public form tab.

## Owner checks
- (a) Public form on a computer: items show as a table. "More details" opens the extra fields for
  that row only.
- (b) On a phone: the cards look as before.
- (c) Type a manufacturer in row 2: the suggestion list opens under row 2 only and is fully visible.
- (d) *(corrected)* Enter a company code and "Add to request" an instrument: it appears as a table
  row with equipment type, manufacturer, model and serial number filled, and no details marker.
- (e) Staff form (Pending Jobs → New request): unchanged.
- (f) *(added)* Type an accessory under "More details", close it: a red dot shows on that row's
  "More details" button.

## Full diff
```diff
diff --git a/src/components/ServiceRequestModal.tsx b/src/components/ServiceRequestModal.tsx
index 82dcbf4..64fe9f4 100644
--- a/src/components/ServiceRequestModal.tsx
+++ b/src/components/ServiceRequestModal.tsx
@@ -1,4 +1,5 @@
-import React, { useState, useEffect, useRef } from 'react';
+import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
+import { createPortal } from 'react-dom';
 import type { ServiceRequestInput, ServiceRequestEquipment, Customer, ServiceInformation } from '../types';
 import { DuplicateIcon } from './common';
 import { serviceRequestService } from '../services/serviceRequestService';
@@ -37,6 +38,98 @@ function stripStaffOnlyEquipmentFields(eq: ServiceRequestEquipment): ServiceRequ
   };
 }
 
+/** Public form, table layout: the fields under each row's "More details" (Phase 47A), in display order. */
+const EQUIPMENT_DETAIL_FIELDS = [
+  'accessories',
+  'calibrationMethods',
+  'machineLocation',
+  'calibrationDate',
+  'resolution',
+  'assetTag',
+  'note',
+] as const;
+type EquipmentDetailField = (typeof EQUIPMENT_DETAIL_FIELDS)[number];
+
+const hasEquipmentDetails = (eq: ServiceRequestEquipment): boolean =>
+  EQUIPMENT_DETAIL_FIELDS.some((field) => (eq[field] ?? '').trim() !== '');
+
+/** Move per-row state with its row when a row is removed (-1) or a duplicate is inserted after `index` (+1). */
+function shiftRowSet(rows: Set<number>, index: number, change: 1 | -1): Set<number> {
+  const next = new Set<number>();
+  rows.forEach((row) => {
+    if (change === -1 && row === index) return;
+    next.add(row > index ? row + change : row);
+  });
+  return next;
+}
+
+/** Tailwind `lg` (default screens). The public form shows equipment as a table at this width and wider. */
+const LG_MEDIA_QUERY = '(min-width: 1024px)';
+
+function useMediaQuery(query: string): boolean {
+  const [matches, setMatches] = useState(
+    () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches
+  );
+  useEffect(() => {
+    if (typeof window.matchMedia !== 'function') return;
+    const mql = window.matchMedia(query);
+    const onChange = () => setMatches(mql.matches);
+    onChange();
+    mql.addEventListener('change', onChange);
+    return () => mql.removeEventListener('change', onChange);
+  }, [query]);
+  return matches;
+}
+
+/**
+ * A suggestion list drawn in document.body, fixed under its input (Phase 47A).
+ * In the public equipment table an absolute list would be clipped by the
+ * table's horizontal scroll and the page's overflow-hidden form card. Same
+ * pattern as JobModal's "Received by" list: measure the anchor and follow
+ * scroll and resize. The anchor is the element this list is rendered in.
+ */
+function FloatingSuggestionList({ className, children }: { className: string; children: React.ReactNode }) {
+  const markerRef = useRef<HTMLSpanElement>(null);
+  const [rect, setRect] = useState<{ top: number; left: number; minWidth: number } | null>(null);
+
+  useLayoutEffect(() => {
+    const sync = () => {
+      const anchor = markerRef.current?.parentElement;
+      if (!anchor) {
+        setRect(null);
+        return;
+      }
+      const r = anchor.getBoundingClientRect();
+      setRect({ top: r.bottom + 4, left: r.left, minWidth: r.width });
+    };
+    sync();
+    window.addEventListener('resize', sync);
+    window.addEventListener('scroll', sync, true);
+    const vv = window.visualViewport;
+    vv?.addEventListener('resize', sync);
+    vv?.addEventListener('scroll', sync);
+    return () => {
+      window.removeEventListener('resize', sync);
+      window.removeEventListener('scroll', sync, true);
+      vv?.removeEventListener('resize', sync);
+      vv?.removeEventListener('scroll', sync);
+    };
+  }, []);
+
+  return (
+    <>
+      <span ref={markerRef} className="hidden" />
+      {rect &&
+        createPortal(
+          <div className={`fixed z-[10000] max-w-xs ${className}`} style={rect}>
+            {children}
+          </div>,
+          document.body
+        )}
+    </>
+  );
+}
+
 interface ServiceRequestModalProps {
   isOpen: boolean;
   onClose: () => void;
@@ -121,6 +214,12 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
     manufacturer: boolean;
     model: boolean;
   }>({ manufacturer: false, model: false });
+  // Public form: the row each list belongs to, so it opens under that row only
+  // (Phase 47A). The staff form still uses showEquipmentSuggestions alone.
+  const [equipmentSuggestRows, setEquipmentSuggestRows] = useState<{
+    manufacturer: number | null;
+    model: number | null;
+  }>({ manufacturer: null, model: null });
   const [calibrationMethodNames, setCalibrationMethodNames] = useState<string[]>([]);
   const [calibrationMethodSuggestRow, setCalibrationMethodSuggestRow] = useState<number | null>(null);
 
@@ -137,6 +236,13 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
   const lockCompanyName = !!portalCustomer?.name.trim();
   const lockAddress = !!portalCustomer?.address.trim();
 
+  // Public form on large screens shows equipment as a table (Phase 47A). Only
+  // one layout is rendered: a hidden copy of a required input would block the
+  // browser's form submit.
+  const isLargeScreen = useMediaQuery(LG_MEDIA_QUERY);
+  const showEquipmentTable = standalone && isLargeScreen;
+  const [openDetailRows, setOpenDetailRows] = useState<Set<number>>(() => new Set());
+
   const customerInputRef = useRef<HTMLInputElement>(null);
 
   // Single effect: stable deps [isOpen, standalone] (same length every render) for HMR / Fast Refresh.
@@ -282,22 +388,9 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
       return { ...prev, equipment: newEquipment };
     });
 
-    // Auto-complete for manufacturer
-    if (field === 'manufacturer' && value.trim().length > 0) {
-      const filtered = manufacturers.filter(m =>
-        m.toLowerCase().includes(value.toLowerCase())
-      );
-      setEquipmentSuggestions(prev => ({ ...prev, manufacturer: filtered }));
-      setShowEquipmentSuggestions(prev => ({ ...prev, manufacturer: filtered.length > 0 }));
-    }
-
-    // Auto-complete for model
-    if (field === 'model' && value.trim().length > 0) {
-      const filtered = models.filter(m =>
-        m.toLowerCase().includes(value.toLowerCase())
-      );
-      setEquipmentSuggestions(prev => ({ ...prev, model: filtered }));
-      setShowEquipmentSuggestions(prev => ({ ...prev, model: filtered.length > 0 }));
+    // Auto-complete for manufacturer and model
+    if ((field === 'manufacturer' || field === 'model') && value.trim().length > 0) {
+      filterEquipmentSuggestions(index, field, value);
     }
 
     // Check equipment by serial number
@@ -336,6 +429,33 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
     }
   };
 
+  const filterEquipmentSuggestions = (
+    index: number,
+    field: 'manufacturer' | 'model',
+    value: string
+  ) => {
+    const source = field === 'manufacturer' ? manufacturers : models;
+    const filtered = source.filter(m =>
+      m.toLowerCase().includes(value.toLowerCase())
+    );
+    setEquipmentSuggestions(prev => ({ ...prev, [field]: filtered }));
+    setShowEquipmentSuggestions(prev => ({ ...prev, [field]: filtered.length > 0 }));
+    setEquipmentSuggestRows(prev => ({ ...prev, [field]: filtered.length > 0 ? index : null }));
+  };
+
+  const equipmentSuggestionsOpen = (field: 'manufacturer' | 'model', index: number) =>
+    equipmentSuggestions[field].length > 0 &&
+    (standalone ? equipmentSuggestRows[field] === index : showEquipmentSuggestions[field]);
+
+  const toggleDetailRow = (index: number) => {
+    setOpenDetailRows((prev) => {
+      const next = new Set(prev);
+      if (next.has(index)) next.delete(index);
+      else next.add(index);
+      return next;
+    });
+  };
+
   // Select suggestion
   const handleSelectSuggestion = (
     index: number,
@@ -400,6 +520,7 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
         ...prev,
         equipment: prev.equipment.filter((_, i) => i !== index),
       }));
+      setOpenDetailRows((prev) => shiftRowSet(prev, index, -1));
     }
   };
 
@@ -428,6 +549,7 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
       newEquipment.splice(index + 1, 0, duplicate);
       return { ...prev, equipment: newEquipment };
     });
+    setOpenDetailRows((prev) => shiftRowSet(prev, index, 1));
   };
 
   // Handle form submission
@@ -592,6 +714,8 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
     setError('');
     setShowCustomerSuggestions(false);
     setShowEquipmentSuggestions({ manufacturer: false, model: false });
+    setEquipmentSuggestRows({ manufacturer: null, model: null });
+    setOpenDetailRows(new Set());
     setCalibrationMethodSuggestRow(null);
     setPortalCodeInput('');
     setPortalMessage('');
@@ -603,6 +727,452 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
 
   if (!isOpen) return null;
 
+  // ── Equipment pieces shared by the cards and the public table (Phase 47A) ──
+
+  const renderEquipmentTypeControl = (
+    eq: ServiceRequestEquipment,
+    index: number,
+    className: string,
+    ariaLabel?: string
+  ) =>
+    certificateEquipmentTypeNames.length > 0 ? (
+      <select
+        value={eq.name || ''}
+        onChange={(e) => handleEquipmentChange(index, 'name', e.target.value)}
+        className={className}
+        required
+        aria-label={ariaLabel}
+      >
+        <option value="">Select equipment type…</option>
+        {equipmentTypeSelectOptions(certificateEquipmentTypeNames, eq.name).map((opt) => (
+          <option key={opt} value={opt}>
+            {opt}
+            {certificateEquipmentTypeNames.includes(opt) ? '' : ' (not in manager)'}
+          </option>
+        ))}
+      </select>
+    ) : (
+      <input
+        type="text"
+        value={eq.name || ''}
+        onChange={(e) => handleEquipmentChange(index, 'name', e.target.value)}
+        className={className}
+        required
+        placeholder="Equipment name or type"
+        aria-label={ariaLabel}
+      />
+    );
+
+  /** Manufacturer or model input with its suggestion list. Render inside a `relative` element. */
+  const renderEquipmentAutocomplete = (
+    eq: ServiceRequestEquipment,
+    index: number,
+    field: 'manufacturer' | 'model',
+    className: string,
+    floatingList: boolean,
+    ariaLabel?: string
+  ) => {
+    const items = equipmentSuggestions[field].map((m, i) => (
+      <button
+        key={i}
+        type="button"
+        onMouseDown={(e) => {
+          e.preventDefault(); // Prevent input blur
+          handleSelectSuggestion(index, field, m);
+        }}
+        className="w-full text-left px-4 py-2 hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
+      >
+        {m}
+      </button>
+    ));
+    return (
+      <>
+        <input
+          type="text"
+          value={eq[field] || ''}
+          onChange={(e) => handleEquipmentChange(index, field, e.target.value)}
+          onBlur={() => setTimeout(() => {
+            if (standalone) {
+              setEquipmentSuggestRows(prev => (prev[field] === index ? { ...prev, [field]: null } : prev));
+            } else {
+              setShowEquipmentSuggestions(prev => ({ ...prev, [field]: false }));
+            }
+          }, 200)}
+          onFocus={() => {
+            if (standalone) {
+              // Public form: filter for this row's own value (the list may hold another row's matches).
+              if (eq[field]) filterEquipmentSuggestions(index, field, eq[field]);
+              return;
+            }
+            if (eq[field] && equipmentSuggestions[field].length > 0) {
+              setShowEquipmentSuggestions(prev => ({ ...prev, [field]: true }));
+            }
+          }}
+          className={className}
+          required
+          placeholder="Type to search..."
+          aria-label={ariaLabel}
+        />
+        {equipmentSuggestionsOpen(field, index) && (
+          floatingList ? (
+            <FloatingSuggestionList className="bg-white border border-gray-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
+              {items}
+            </FloatingSuggestionList>
+          ) : (
+            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
+              {items}
+            </div>
+          )
+        )}
+      </>
+    );
+  };
+
+  /** One "More details" field with its label and help text, as in the card grid. */
+  const renderEquipmentDetailField = (
+    eq: ServiceRequestEquipment,
+    index: number,
+    field: EquipmentDetailField,
+    floatingList: boolean
+  ) => {
+    switch (field) {
+      case 'accessories':
+        return (
+                  <div className="md:col-span-2">
+                    <label className="block text-sm font-medium text-gray-700 mb-1">Accessories</label>
+                    <p className="text-xs text-gray-500 mb-1">
+                      {standalone ? 'List any accessories, cables, or adapters included with the equipment.' : 'Included accessories or parts (maps to job equipment)'}
+                    </p>
+                    <textarea
+                      value={eq.accessories || ''}
+                      onChange={(e) => handleEquipmentChange(index, 'accessories', e.target.value)}
+                      className="input w-full resize-y"
+                      rows={2}
+                      placeholder="Optional"
+                    />
+                  </div>
+        );
+      case 'calibrationMethods': {
+        const calibrationMethodMatches = filterMasterListByQuery(
+          calibrationMethodNames,
+          eq.calibrationMethods || ''
+        );
+        const items = calibrationMethodMatches.map((m) => (
+          <li key={`calm-${index}-${m}`} role="option">
+            <button
+              type="button"
+              className="w-full px-3 py-2 text-left text-sm hover:bg-primary-50 focus:bg-primary-50 focus:outline-none"
+              onMouseDown={(e) => {
+                e.preventDefault();
+                applyCalibrationMethodsFromMaster(index, m);
+              }}
+            >
+              {m}
+            </button>
+          </li>
+        ));
+        return (
+                  <div className="md:col-span-2">
+                    <label className="block text-sm font-medium text-gray-700 mb-1">
+                      {standalone ? 'Preferred calibration method' : 'Calibration methods'}
+                    </label>
+                    <p className="text-xs text-gray-500 mb-1">
+                      {standalone
+                        ? 'If you have a preferred calibration method or standard, enter it here.'
+                        : 'Type to match the calibration method list in Settings, or enter any text (same behavior as the job form).'}
+                    </p>
+                    <div className="relative">
+                      <input
+                        type="text"
+                        value={eq.calibrationMethods || ''}
+                        onChange={(e) => handleCalibrationMethodsFieldChange(index, e.target.value)}
+                        onFocus={() => {
+                          if ((eq.calibrationMethods || '').trim().length > 0) {
+                            setCalibrationMethodSuggestRow(index);
+                          }
+                        }}
+                        onBlur={() => {
+                          setTimeout(() => {
+                            setCalibrationMethodSuggestRow((cur) => (cur === index ? null : cur));
+                          }, 200);
+                        }}
+                        autoComplete="off"
+                        className="input w-full"
+                        placeholder={standalone ? 'e.g. ISO/IEC 17025, direct comparison (optional)' : 'Calibration methods'}
+                      />
+                      {calibrationMethodSuggestRow === index &&
+                      calibrationMethodMatches.length > 0 &&
+                      (eq.calibrationMethods || '').trim().length > 0 ? (
+                        floatingList ? (
+                          <FloatingSuggestionList className="max-h-52 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
+                            <ul className="m-0 list-none p-0" role="listbox">
+                              {items}
+                            </ul>
+                          </FloatingSuggestionList>
+                        ) : (
+                          <ul
+                            className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
+                            role="listbox"
+                          >
+                            {items}
+                          </ul>
+                        )
+                      ) : null}
+                    </div>
+                  </div>
+        );
+      }
+      case 'machineLocation':
+        return (
+                  <div>
+                    <label className="block text-sm font-medium text-gray-700 mb-1">
+                      {standalone ? 'Equipment location / site' : 'Location'}
+                    </label>
+                    <p className="text-xs text-gray-500 mb-1">
+                      {standalone ? 'Where is this equipment located or used?' : 'Machine or site location'}
+                    </p>
+                    <input
+                      type="text"
+                      value={eq.machineLocation || ''}
+                      onChange={(e) => handleEquipmentChange(index, 'machineLocation', e.target.value)}
+                      className="input w-full"
+                      placeholder="Optional"
+                    />
+                  </div>
+        );
+      case 'calibrationDate':
+        return (
+                  <div>
+                    <label className="block text-sm font-medium text-gray-700 mb-1">
+                      {standalone ? 'Previous calibration date' : 'Calibration date'}
+                    </label>
+                    <p className="text-xs text-gray-500 mb-1">
+                      {standalone ? 'Date of last calibration, if known.' : 'If known (optional)'}
+                    </p>
+                    <input
+                      type="date"
+                      value={eq.calibrationDate || ''}
+                      onChange={(e) => handleEquipmentChange(index, 'calibrationDate', e.target.value)}
+                      className="input w-full"
+                    />
+                  </div>
+        );
+      case 'resolution':
+        return (
+                  <div>
+                    <label className="block text-sm font-medium text-gray-700 mb-1">Resolution</label>
+                    <input
+                      type="text"
+                      value={eq.resolution || ''}
+                      onChange={(e) => handleEquipmentChange(index, 'resolution', e.target.value)}
+                      className="input w-full"
+                      placeholder="Optional"
+                    />
+                  </div>
+        );
+      case 'assetTag':
+        return (
+                  <div>
+                    <label className="block text-sm font-medium text-gray-700 mb-1">
+                      Asset / ID tag no.
+                    </label>
+                    <input
+                      type="text"
+                      value={eq.assetTag || ''}
+                      onChange={(e) => handleEquipmentChange(index, 'assetTag', e.target.value)}
+                      className="input w-full"
+                      placeholder="Optional"
+                    />
+                  </div>
+        );
+      case 'note':
+        return (
+                  <div className="md:col-span-2">
+                    <label className="block text-sm font-medium text-gray-700 mb-1">
+                      {standalone ? 'Special instructions / remarks' : 'Note'}
+                    </label>
+                    {standalone && (
+                      <p className="text-xs text-gray-500 mb-1">
+                        Any special handling requirements, known issues, or additional details for this item.
+                      </p>
+                    )}
+                    <textarea
+                      value={eq.note || ''}
+                      onChange={(e) => handleEquipmentChange(index, 'note', e.target.value)}
+                      className="input w-full"
+                      rows={2}
+                      placeholder={standalone ? 'Optional' : ''}
+                    />
+                  </div>
+        );
+    }
+  };
+
+  const renderDuplicateEquipmentButton = (index: number) => (
+                    <button
+                      type="button"
+                      onClick={() => handleDuplicateEquipment(index)}
+                      title="Duplicate this item"
+                      className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-200 transition-colors"
+                    >
+                      <DuplicateIcon className="w-4 h-4" />
+                    </button>
+  );
+
+  const renderRemoveEquipmentButton = (index: number) =>
+    form.equipment.length > 1 && (
+                      <button
+                        type="button"
+                        onClick={() => handleRemoveEquipment(index)}
+                        title="Remove this item"
+                        className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
+                      >
+                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
+                      </button>
+    );
+
+  // Public form, large screens (Phase 47A): main fields in the row; the rest
+  // under a per-row "More details". Below `lg`, and on the staff form, the cards.
+  const tableInputClass =
+    'w-full min-w-0 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600';
+  const thClass = 'px-1.5 py-2 text-left text-xs font-medium text-gray-600 align-bottom';
+
+  const renderEquipmentTable = () => (
+    <div className="space-y-2">
+      <p className="text-xs text-gray-500">
+        Fields marked <span className="text-red-500">*</span> are required.{' '}
+        Equipment type: {certificateEquipmentTypeNames.length > 0
+          ? 'select the type of equipment to be calibrated.'
+          : 'enter the name of your equipment type.'}{' '}
+        Serial number: the unique identifier on the equipment nameplate or label.{' '}
+        Unit: e.g. V, °C, bar.{' '}
+        Use “More details” for accessories, preferred calibration method, location, previous
+        calibration date, resolution, asset tag and remarks.
+      </p>
+      <div className="overflow-x-auto rounded-lg border border-gray-200">
+        <table className="w-full text-sm">
+          <thead className="bg-gray-50">
+            <tr>
+              <th className={`${thClass} w-8`}>#</th>
+              <th className={thClass} style={{ minWidth: '7rem' }}>Equipment type <span className="text-red-500">*</span></th>
+              <th className={thClass} style={{ minWidth: '5.5rem' }}>Manufacturer <span className="text-red-500">*</span></th>
+              <th className={thClass} style={{ minWidth: '5rem' }}>Model <span className="text-red-500">*</span></th>
+              <th className={thClass} style={{ minWidth: '5.5rem' }}>Serial number <span className="text-red-500">*</span></th>
+              <th className={thClass} style={{ minWidth: '4rem' }}>Capacity</th>
+              <th className={thClass} style={{ minWidth: '7.5rem' }}>Calibration point / Unit</th>
+              <th className={thClass}><span className="sr-only">Actions</span></th>
+            </tr>
+          </thead>
+          {form.equipment.map((eq, index) => {
+            const detailsOpen = openDetailRows.has(index);
+            const detailsFilled = hasEquipmentDetails(eq);
+            return (
+              <tbody key={index} className="border-t border-gray-200">
+                <tr className="align-top">
+                  <td className="px-1.5 py-2 pt-3.5 text-xs font-medium text-gray-500 tabular-nums">{index + 1}</td>
+                  <td className="px-1.5 py-2">
+                    {renderEquipmentTypeControl(eq, index, tableInputClass, `Equipment type, item ${index + 1}`)}
+                  </td>
+                  <td className="px-1.5 py-2">
+                    <div className="relative">
+                      {renderEquipmentAutocomplete(eq, index, 'manufacturer', tableInputClass, true, `Manufacturer, item ${index + 1}`)}
+                    </div>
+                  </td>
+                  <td className="px-1.5 py-2">
+                    <div className="relative">
+                      {renderEquipmentAutocomplete(eq, index, 'model', tableInputClass, true, `Model, item ${index + 1}`)}
+                    </div>
+                  </td>
+                  <td className="px-1.5 py-2">
+                    <input
+                      type="text"
+                      value={eq.serialNumber || ''}
+                      onChange={(e) => handleEquipmentChange(index, 'serialNumber', e.target.value)}
+                      className={tableInputClass}
+                      required
+                      placeholder="As on nameplate"
+                      aria-label={`Serial number, item ${index + 1}`}
+                    />
+                  </td>
+                  <td className="px-1.5 py-2">
+                    <input
+                      type="text"
+                      value={eq.capacity || ''}
+                      onChange={(e) => handleEquipmentChange(index, 'capacity', e.target.value)}
+                      className={tableInputClass}
+                      aria-label={`Capacity, item ${index + 1}`}
+                    />
+                  </td>
+                  <td className="px-1.5 py-2">
+                    <div className="flex gap-1">
+                      <input
+                        type="text"
+                        value={eq.calibrationPoint || ''}
+                        onChange={(e) => handleEquipmentChange(index, 'calibrationPoint', e.target.value)}
+                        className={tableInputClass}
+                        placeholder="Point"
+                        aria-label={`Calibration point, item ${index + 1}`}
+                      />
+                      <input
+                        type="text"
+                        value={eq.unit || ''}
+                        onChange={(e) => handleEquipmentChange(index, 'unit', e.target.value)}
+                        className={`${tableInputClass} !w-14 shrink-0`}
+                        placeholder="Unit"
+                        aria-label={`Unit, item ${index + 1}`}
+                      />
+                    </div>
+                  </td>
+                  <td className="px-1.5 py-2">
+                    <div className="flex items-center justify-end gap-1.5">
+                      <button
+                        type="button"
+                        onClick={() => toggleDetailRow(index)}
+                        aria-expanded={detailsOpen}
+                        title={detailsFilled ? 'More details (some details are filled in)' : 'More details'}
+                        className={`relative inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
+                          detailsOpen
+                            ? 'border-primary-200 bg-primary-50 text-primary-700'
+                            : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
+                        }`}
+                      >
+                        More details
+                        <svg className={`h-3.5 w-3.5 transition-transform ${detailsOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
+                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
+                        </svg>
+                        {detailsFilled && (
+                          <>
+                            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-primary-600 ring-2 ring-white" aria-hidden="true" />
+                            <span className="sr-only">(details filled in)</span>
+                          </>
+                        )}
+                      </button>
+                      {renderDuplicateEquipmentButton(index)}
+                      {renderRemoveEquipmentButton(index)}
+                    </div>
+                  </td>
+                </tr>
+                {detailsOpen && (
+                  <tr>
+                    <td colSpan={8} className="bg-gray-50 px-4 py-4">
+                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
+                        {EQUIPMENT_DETAIL_FIELDS.map((field) => (
+                          <React.Fragment key={field}>
+                            {renderEquipmentDetailField(eq, index, field, true)}
+                          </React.Fragment>
+                        ))}
+                      </div>
+                    </td>
+                  </tr>
+                )}
+              </tbody>
+            );
+          })}
+        </table>
+      </div>
+    </div>
+  );
+
   // Render form content (shared between modal and standalone modes)
   const renderFormContent = () => (
     <>
@@ -986,34 +1556,14 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
               </div>
             )}
 
-            {form.equipment.map((eq, index) => {
-              const calibrationMethodMatches = filterMasterListByQuery(
-                calibrationMethodNames,
-                eq.calibrationMethods || ''
-              );
+            {showEquipmentTable ? renderEquipmentTable() : form.equipment.map((eq, index) => {
               return (
               <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-4">
                 <div className="flex items-center justify-between mb-2">
                   <h4 className="font-medium text-gray-700">Equipment #{index + 1}</h4>
                   <div className="flex items-center gap-2">
-                    <button
-                      type="button"
-                      onClick={() => handleDuplicateEquipment(index)}
-                      title="Duplicate this item"
-                      className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-200 transition-colors"
-                    >
-                      <DuplicateIcon className="w-4 h-4" />
-                    </button>
-                    {form.equipment.length > 1 && (
-                      <button
-                        type="button"
-                        onClick={() => handleRemoveEquipment(index)}
-                        title="Remove this item"
-                        className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
-                      >
-                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
-                      </button>
-                    )}
+                    {renderDuplicateEquipmentButton(index)}
+                    {renderRemoveEquipmentButton(index)}
                   </div>
                 </div>
 
@@ -1027,105 +1577,21 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
                         ? (standalone ? 'Select the type of equipment to be calibrated.' : 'Same types as Certificate Number Manager (matches the job form).')
                         : (standalone ? 'Enter the name of your equipment type.' : 'No types in Certificate Number Manager yet—enter a name, or add types under Settings.')}
                     </p>
-                    {certificateEquipmentTypeNames.length > 0 ? (
-                      <select
-                        value={eq.name || ''}
-                        onChange={(e) => handleEquipmentChange(index, 'name', e.target.value)}
-                        className="input w-full"
-                        required
-                      >
-                        <option value="">Select equipment type…</option>
-                        {equipmentTypeSelectOptions(certificateEquipmentTypeNames, eq.name).map((opt) => (
-                          <option key={opt} value={opt}>
-                            {opt}
-                            {certificateEquipmentTypeNames.includes(opt) ? '' : ' (not in manager)'}
-                          </option>
-                        ))}
-                      </select>
-                    ) : (
-                      <input
-                        type="text"
-                        value={eq.name || ''}
-                        onChange={(e) => handleEquipmentChange(index, 'name', e.target.value)}
-                        className="input w-full"
-                        required
-                        placeholder="Equipment name or type"
-                      />
-                    )}
+                    {renderEquipmentTypeControl(eq, index, 'input w-full')}
                   </div>
 
                   <div className="relative">
                     <label className="block text-sm font-medium text-gray-700 mb-1">
                       Manufacturer <span className="text-red-500">*</span>
                     </label>
-                    <input
-                      type="text"
-                      value={eq.manufacturer || ''}
-                      onChange={(e) => handleEquipmentChange(index, 'manufacturer', e.target.value)}
-                      onBlur={() => setTimeout(() => setShowEquipmentSuggestions(prev => ({ ...prev, manufacturer: false })), 200)}
-                      onFocus={() => {
-                        if (eq.manufacturer && equipmentSuggestions.manufacturer.length > 0) {
-                          setShowEquipmentSuggestions(prev => ({ ...prev, manufacturer: true }));
-                        }
-                      }}
-                      className="input w-full"
-                      required
-                      placeholder="Type to search..."
-                    />
-                    {showEquipmentSuggestions.manufacturer && equipmentSuggestions.manufacturer.length > 0 && (
-                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
-                        {equipmentSuggestions.manufacturer.map((m, i) => (
-                          <button
-                            key={i}
-                            type="button"
-                            onMouseDown={(e) => {
-                              e.preventDefault(); // Prevent input blur
-                              handleSelectSuggestion(index, 'manufacturer', m);
-                            }}
-                            className="w-full text-left px-4 py-2 hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
-                          >
-                            {m}
-                          </button>
-                        ))}
-                      </div>
-                    )}
+                    {renderEquipmentAutocomplete(eq, index, 'manufacturer', 'input w-full', false)}
                   </div>
 
                   <div className="relative">
                     <label className="block text-sm font-medium text-gray-700 mb-1">
                       Model <span className="text-red-500">*</span>
                     </label>
-                    <input
-                      type="text"
-                      value={eq.model || ''}
-                      onChange={(e) => handleEquipmentChange(index, 'model', e.target.value)}
-                      onBlur={() => setTimeout(() => setShowEquipmentSuggestions(prev => ({ ...prev, model: false })), 200)}
-                      onFocus={() => {
-                        if (eq.model && equipmentSuggestions.model.length > 0) {
-                          setShowEquipmentSuggestions(prev => ({ ...prev, model: true }));
-                        }
-                      }}
-                      className="input w-full"
-                      required
-                      placeholder="Type to search..."
-                    />
-                    {showEquipmentSuggestions.model && equipmentSuggestions.model.length > 0 && (
-                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
-                        {equipmentSuggestions.model.map((m, i) => (
-                          <button
-                            key={i}
-                            type="button"
-                            onMouseDown={(e) => {
-                              e.preventDefault(); // Prevent input blur
-                              handleSelectSuggestion(index, 'model', m);
-                            }}
-                            className="w-full text-left px-4 py-2 hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
-                          >
-                            {m}
-                          </button>
-                        ))}
-                      </div>
-                    )}
+                    {renderEquipmentAutocomplete(eq, index, 'model', 'input w-full', false)}
                   </div>
 
                   <div>
@@ -1157,19 +1623,7 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
                     />
                   </div>
 
-                  <div className="md:col-span-2">
-                    <label className="block text-sm font-medium text-gray-700 mb-1">Accessories</label>
-                    <p className="text-xs text-gray-500 mb-1">
-                      {standalone ? 'List any accessories, cables, or adapters included with the equipment.' : 'Included accessories or parts (maps to job equipment)'}
-                    </p>
-                    <textarea
-                      value={eq.accessories || ''}
-                      onChange={(e) => handleEquipmentChange(index, 'accessories', e.target.value)}
-                      className="input w-full resize-y"
-                      rows={2}
-                      placeholder="Optional"
-                    />
-                  </div>
+                  {renderEquipmentDetailField(eq, index, 'accessories', false)}
 
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">
@@ -1195,90 +1649,11 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
                     />
                   </div>
 
-                  <div className="md:col-span-2">
-                    <label className="block text-sm font-medium text-gray-700 mb-1">
-                      {standalone ? 'Preferred calibration method' : 'Calibration methods'}
-                    </label>
-                    <p className="text-xs text-gray-500 mb-1">
-                      {standalone
-                        ? 'If you have a preferred calibration method or standard, enter it here.'
-                        : 'Type to match the calibration method list in Settings, or enter any text (same behavior as the job form).'}
-                    </p>
-                    <div className="relative">
-                      <input
-                        type="text"
-                        value={eq.calibrationMethods || ''}
-                        onChange={(e) => handleCalibrationMethodsFieldChange(index, e.target.value)}
-                        onFocus={() => {
-                          if ((eq.calibrationMethods || '').trim().length > 0) {
-                            setCalibrationMethodSuggestRow(index);
-                          }
-                        }}
-                        onBlur={() => {
-                          setTimeout(() => {
-                            setCalibrationMethodSuggestRow((cur) => (cur === index ? null : cur));
-                          }, 200);
-                        }}
-                        autoComplete="off"
-                        className="input w-full"
-                        placeholder={standalone ? 'e.g. ISO/IEC 17025, direct comparison (optional)' : 'Calibration methods'}
-                      />
-                      {calibrationMethodSuggestRow === index &&
-                      calibrationMethodMatches.length > 0 &&
-                      (eq.calibrationMethods || '').trim().length > 0 ? (
-                        <ul
-                          className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
-                          role="listbox"
-                        >
-                          {calibrationMethodMatches.map((m) => (
-                            <li key={`calm-${index}-${m}`} role="option">
-                              <button
-                                type="button"
-                                className="w-full px-3 py-2 text-left text-sm hover:bg-primary-50 focus:bg-primary-50 focus:outline-none"
-                                onMouseDown={(e) => {
-                                  e.preventDefault();
-                                  applyCalibrationMethodsFromMaster(index, m);
-                                }}
-                              >
-                                {m}
-                              </button>
-                            </li>
-                          ))}
-                        </ul>
-                      ) : null}
-                    </div>
-                  </div>
+                  {renderEquipmentDetailField(eq, index, 'calibrationMethods', false)}
 
-                  <div>
-                    <label className="block text-sm font-medium text-gray-700 mb-1">
-                      {standalone ? 'Equipment location / site' : 'Location'}
-                    </label>
-                    <p className="text-xs text-gray-500 mb-1">
-                      {standalone ? 'Where is this equipment located or used?' : 'Machine or site location'}
-                    </p>
-                    <input
-                      type="text"
-                      value={eq.machineLocation || ''}
-                      onChange={(e) => handleEquipmentChange(index, 'machineLocation', e.target.value)}
-                      className="input w-full"
-                      placeholder="Optional"
-                    />
-                  </div>
+                  {renderEquipmentDetailField(eq, index, 'machineLocation', false)}
 
-                  <div>
-                    <label className="block text-sm font-medium text-gray-700 mb-1">
-                      {standalone ? 'Previous calibration date' : 'Calibration date'}
-                    </label>
-                    <p className="text-xs text-gray-500 mb-1">
-                      {standalone ? 'Date of last calibration, if known.' : 'If known (optional)'}
-                    </p>
-                    <input
-                      type="date"
-                      value={eq.calibrationDate || ''}
-                      onChange={(e) => handleEquipmentChange(index, 'calibrationDate', e.target.value)}
-                      className="input w-full"
-                    />
-                  </div>
+                  {renderEquipmentDetailField(eq, index, 'calibrationDate', false)}
 
                   {!standalone && (
                     <div>
@@ -1295,47 +1670,11 @@ export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
                     </div>
                   )}
 
-                  <div>
-                    <label className="block text-sm font-medium text-gray-700 mb-1">Resolution</label>
-                    <input
-                      type="text"
-                      value={eq.resolution || ''}
-                      onChange={(e) => handleEquipmentChange(index, 'resolution', e.target.value)}
-                      className="input w-full"
-                      placeholder="Optional"
-                    />
-                  </div>
+                  {renderEquipmentDetailField(eq, index, 'resolution', false)}
 
-                  <div>
-                    <label className="block text-sm font-medium text-gray-700 mb-1">
-                      Asset / ID tag no.
-                    </label>
-                    <input
-                      type="text"
-                      value={eq.assetTag || ''}
-                      onChange={(e) => handleEquipmentChange(index, 'assetTag', e.target.value)}
-                      className="input w-full"
-                      placeholder="Optional"
-                    />
-                  </div>
+                  {renderEquipmentDetailField(eq, index, 'assetTag', false)}
 
-                  <div className="md:col-span-2">
-                    <label className="block text-sm font-medium text-gray-700 mb-1">
-                      {standalone ? 'Special instructions / remarks' : 'Note'}
-                    </label>
-                    {standalone && (
-                      <p className="text-xs text-gray-500 mb-1">
-                        Any special handling requirements, known issues, or additional details for this item.
-                      </p>
-                    )}
-                    <textarea
-                      value={eq.note || ''}
-                      onChange={(e) => handleEquipmentChange(index, 'note', e.target.value)}
-                      className="input w-full"
-                      rows={2}
-                      placeholder={standalone ? 'Optional' : ''}
-                    />
-                  </div>
+                  {renderEquipmentDetailField(eq, index, 'note', false)}
                 </div>
               </div>
             );
```
