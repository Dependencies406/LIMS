# Phase 93 — Correction RESULT: equipment types by name + unique instruments

**Outcome: BUILT.** Gate passed; only the 5 Phase 93 files changed (+ this RESULT). Final checks in section 8.

Run by Claude Opus 5.5, 2026-12-07, about 21:55–22:20 +07. Nothing committed, stashed, reset or deployed. No Firestore
write; no `equipmentTypeId` written back to any job (display-only fallback). The live check is the planner's Chrome
check (the in-app browser pane is not signed in; Claude does not sign in).

---

## 1. Pre-work

    git branch --show-current  -> feature/trace-ui
    git rev-parse --short HEAD -> f158219
    git worktree list          -> C:/Users/seela/Desktop/LIMS-New                                                    f158219 [feature/trace-ui]
                                  C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)
                                  (as expected; phase-75 worktree not touched)

node.exe processes:

    PID 46628  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
    PID 28064  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"

Dev server (vite, PID 28064) runs from C:\Users\seela\Desktop\LIMS-New. Nothing from LIMS-New-Backup. Not stopped.

git status --short BEFORE:

     D docs/PHASE_84_STATUS.md
     D docs/PHASE_89B_STATUS.md
     D docs/PHASE_91_STATUS.md
     M docs/reference/PROJECT_INSTRUCTION.md
     M src/components/PdfTemplateBuilderPreviewPanel.tsx
     M src/components/__tests__/phase89aBuilderPreview.test.tsx
     M src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx
     M src/pages/JobsPage.tsx
     M src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
     M src/pages/__tests__/phase80i2bPreparerSection.test.tsx
     M src/pages/__tests__/phase80i3bReviewApprove.test.tsx
     M src/pages/__tests__/phase80i3cCorrection.test.tsx
    ?? docs/PHASE_93_CORRECTION_EQUIPMENT_TYPE.md
    ?? docs/PHASE_93_PROMPT_JOB_DASHBOARD.md
    ?? docs/PHASE_93_RESULT.md
    ?? docs/PHASE_93_STATUS.md
    ?? docs/completed/PHASE_84_STATUS.md
    ?? docs/completed/PHASE_89B_STATUS.md
    ?? docs/completed/PHASE_91_STATUS.md
    ?? docs/completed/PHASE_92_PROMPT_FLAKY_TESTS.md
    ?? docs/completed/PHASE_92_RESULT.md
    ?? docs/completed/PHASE_92_STATUS.md
    ?? src/components/__tests__/phase93JobDashboardView.test.tsx
    ?? src/components/jobs/JobDashboardView.tsx
    ?? src/utils/__tests__/phase93JobDashboardStats.test.ts
    ?? src/utils/jobDashboardStats.ts

(The docs D / M / completed entries are the owner's docs housekeeping noted in PHASE_93_RESULT section 10.)

## 2. Baseline — carried, not run

    $since = 12/07/2026 21:02:51   (docs\PHASE_93_RESULT.md LastWriteTime)
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | newer than $since  -> (empty list)

HEAD = f158219 and the list is empty → suite not run. Carried from PHASE_93_RESULT: 339 files / 6217 tests / 0 failed,
tsc exit 0, build exit 0.

## 3. Task 1 — gate (passed)

### 3.1 md5 (Get-FileHash) + LF lines, before editing — all equal to the prompt

| File | md5 | LF | CR |
|---|---|---|---|
| src/utils/jobDashboardStats.ts | d62bcbbb0d155963622e0ee19a85c75d | 283 | 0 |
| src/components/jobs/JobDashboardView.tsx | 136b0db54aea7e548ebcb4b23d66fedf | 130 | 0 |
| src/pages/JobsPage.tsx | d813e85c6529ad6a71b02ac0df097126 | 421 | 0 |
| src/utils/__tests__/phase93JobDashboardStats.test.ts | 57b51ba716a1490d24c1f7fecd25670a | 262 | 0 |
| src/components/__tests__/phase93JobDashboardView.test.tsx | b2dfff62adb1876a2a4f46514aae086a | 116 | 0 |

Copies of these 5 files were taken before any edit to
`C:\Users\seela\AppData\Local\Temp\claude\s\016895568777\scratchpad\p93c_before\` (outside the repo); section 6 is
`diff -u` against them.

### 3.2 Anchors

| Anchor | Found | |
|---|---|---|
| stats :48-59 / :49-53 / :58 | `JobDashboardStats` / `totals` / `byEquipmentType: DashboardRow[]` | ok |
| stats :61-67 / :65 | `JobDashboardInput` / `equipmentTypes: { id: string; name: string }[]` | ok |
| stats :70-80 | `DASHBOARD_LABELS` | ok |
| stats :89 | `TYPE_NOT_SET_KEY = '__type_not_set__'` | ok |
| stats :243-273 | section f (grouped by `equipmentTypeId` only; no id → Type not set) | ok |
| JobsPage :51 | `useState<{ id: string; name: string }[]>([])` | ok |
| JobsPage :74-75 | `.getAllConfigs()` / `.then((configs) => setDashboardTypes(configs.map(({ id, name }) => ({ id, name }))))` | ok |
| view :95-109 | stat cards (:96-106) + excluded note (:107-109) | ok |
| view :124-126 | equipment-type section | ok |
| stats test :30-31 | `item()` with `name: 'free text'`, no serial | ok |
| stats test :221-241 | rule-f test; Type not set 2 at :241 | ok |
| certificateNumberConfigService :109-124 | `getActiveConfigs`: `where('isActive','==',true)`, `orderBy('name','asc')` (:109-123; :124 blank) | ok |
| certificateNumberConfigService :291-297 | `getConfigByEquipmentName`: blank → null; `getActiveConfigs()`; `String(equipmentName).trim()`; `configs.find((c) => c.name === name)` (:291-296) | ok |
| calibrationRecordService :1577-1590 | Phase 49D R5 comment + `if (!equipmentTypeId) { getConfigByEquipmentName(item.name) … }` | ok |
| customerEquipmentHistory :4-8 | "Pure: no Firebase, no React, and never reads the clock" | ok |
| customerEquipmentHistory :138-140 | `serialKeyOf(value) = str(value).trim().toUpperCase()` | ok |
| customerEquipmentHistory :173-174 | owner key at :174 (`customerCode \|\| \`NAME:${customerName.trim().toUpperCase()}\``); :172-173 comment; `customerCode` = `str(job.customerCode).trim()` at :160 | ok |
| customerEquipmentHistory :180-182 | empty serial → own instrument | ok |
| (also checked) JobModal :1230-1240 | `handleEquipmentTypeNameChange` sets name, then `equipmentTypeId` from `getConfigByEquipmentName` | ok |
| (also checked) PendingJobsPage :125-135 | conversion maps `name: eq.name`, no `equipmentTypeId` | ok |

### 3.3 Import check

`customerEquipmentHistory.ts` imports: `:1 import type { Job } from '../types'` (type only) and
`:2 import { parseDateStringAsLocal, toDateOnlyString } from '../utils/dateUtils'`. `src/utils/dateUtils.ts` has **no
import statements at all**. So no Firebase → `serialKeyOf` is **imported**, not copied.

## 4. Resolution rule as implemented (`src/utils/jobDashboardStats.ts`, rule f)

Input type: `equipmentTypes: { id: string; name: string; isActive: boolean }[]`. Only items of COUNTED jobs (rule a
unchanged). Each item goes to ONE group:

1. `equipmentTypeId` is a string that is non-empty after trim → group = that id; label = that type's name (active or
   not), else **"Unknown type (<id>)"** (unchanged).
2. else `name = String(item.name ?? '').trim()`; if non-empty and the FIRST type in input order with
   `isActive === true` and `type.name === name` (exact, case-sensitive, type name not trimmed) exists → group = that
   type's id — the same row as items carrying the id.
3. else `name` non-empty → key `name:<name>`, label **"<name> (name only)"** (`DASHBOARD_LABELS.nameOnly`), grouped by
   the trimmed name exactly (case-sensitive).
4. else → **"Type not set"** (unchanged label).

Each row: `count` = items, `instruments` = number of distinct instrument keys in the row
(`EquipmentTypeDashboardRow extends DashboardRow { instruments: number }`). Instrument key =
`<owner>\u0000<serialKeyOf(item.serialNumber)>`, owner = `customerCode` trimmed (non-string → ''), else
`NAME:` + `customerName` trimmed and upper-cased (non-string → ''). Empty serial key → `<owner>\u0000\u0001<n>` with a
running counter, so it is never merged.

Order: rows from steps 1-2 (count desc, then label), then name-only rows (count desc, then label), then "Type not set".
`totals.totalItems` unchanged. NEW `totals.totalInstruments` = distinct instrument keys over all items of counted jobs
(no type in the key, so one unit calibrated as two types counts once). Header comment for rule f/g updated. Rules a-e,
the other labels and the other sections are unchanged.

View wording: third stat card **"Unique instruments"**; equipment-type rows print **"<count> items · <instruments>
instruments"** (literal, no singular form, as the prompt wrote it — "1 items · 1 instruments"); note under the heading:
*Items = calibrations in jobs. Instruments = unique customer + serial number (an item without a serial number counts as
its own instrument). "(name only)" = the item's equipment name matches no active type in Certificate Number Manager.*
The bar width still comes from items. The stat cards grid became `grid-cols-2 sm:grid-cols-3` (three cards).

JobsPage: exactly the two lines — `:51` state type gains `isActive: boolean`; `:75` maps `({ id, name, isActive })`.

## 5. Changed lines in the existing Phase 93 tests (with reasons)

`src/utils/__tests__/phase93JobDashboardStats.test.ts` (old line → new):

| Old line | Change | Reason |
|---|---|---|
| :31 `item()` fixture | `name: 'free text'` → `name: ''` | The fixture's items model "no type" cases (`item(undefined)`, `item('')`) in the rule-f test; with the new step 3 a name 'free text' would land in "free text (name only)". A blank name keeps the test's intent (blank name + no id → Type not set). No other test uses the fixture's name. |
| :51 rule-a types | `{ id: 't-utm', name: 'UTM' }` → `+ isActive: true` | Input type now needs `isActive`. |
| :60 rule-a totals | `+ totalInstruments: 1` | New totals field (`toEqual` is exact). 1 item, no serial → 1 instrument. |
| :68 rule-a equipment row | `+ instruments: 1` | New row field. |
| :223-225 rule-f types | `+ isActive: true` on all three | Input type. |
| :238-241 rule-f expected rows | `+ instruments: 2 / 2 / 1 / 2` | New row field; fixture items have no serial, so each item is its own instrument (instruments = count). Counts and order unchanged, "Type not set" still 2. |
| :249 "without equipment types" row | `+ instruments: 1` | New row field. |
| :254 empty-input totals | `+ totalInstruments: 0` | New totals field. |

`src/components/__tests__/phase93JobDashboardView.test.tsx`:

| Old line | Change | Reason |
|---|---|---|
| :22 `makeStats` totals | `+ totalInstruments: 9` | Type needs it (used by the new card assertion). `byEquipmentType` default stays `[]` (still `EquipmentTypeDashboardRow[]`-compatible), so the existing "No data" test is unchanged. |

No assertion removed or weakened; no test removed; no other test file touched.

**Added tests** (hand-counted):
- stats: "id wins; exact active name joins the id row; inactive / case / untrimmed type name → name-only; blank →
  Type not set; row order" (12 items: UTM 4/4, Extensometer by id 1/1, Force Gauge 1/1, "Extensometer (name only)" 2/2,
  "Spaced (name only)" 1/1 — the type is named `'Spaced '` with a trailing space, "universal testing machine (name only)"
  1/1, Type not set 2/2; blank id `'  '` falls back to the name; rows sum to 12); "two types with the same name: first in
  input order; an inactive first one is skipped"; "same customer + same serial in 3 jobs → 3 items, 1 instrument";
  "serial case / spaces, two customers, empty serials, unlinked customers by name, one unit typed twice" (UTM 9 items /
  6 instruments, Extensometer 1/1, totalItems 10, totalInstruments 6).
- view: "Unique instruments card, '<n> items · <m> instruments' rows, a (name only) row, the note" (+ bar width
  2 / 8 = 25% still from items).

Alone: stats 16 passed (12 old + 4 new); view 7 passed (6 old + 1 new); tsc 0.

## 6. Unified diff of the 5 files (against the copies in 3.1)

```diff
--- a/src/utils/jobDashboardStats.ts
+++ b/src/utils/jobDashboardStats.ts
@@ -15,13 +15,22 @@
  *  d. byMonth: received date (stored in `startDate`), the 12 months ending with today's
  *     month, plus Earlier / Later / No received date. All of these sum to the counted total.
  *  e. byCustomer: top 10 by count, then one "Others (n customers)" row.
- *  f. byEquipmentType: counts items (job.equipment entries) by equipmentTypeId; the list
- *     comes from the data only. "Type not set" last.
- *  g. totals: counted jobs, excluded jobs, items.
+ *  f. byEquipmentType (Phase 93 correction): each item (job.equipment entry) goes to ONE group:
+ *     1. equipmentTypeId (trimmed) → that type (its name, active or not; else "Unknown type (<id>)");
+ *     2. else the item name, trimmed, equal to the name of the first ACTIVE type in input order
+ *        (exact, case-sensitive, type name not trimmed — the same rule as record creation's
+ *        getConfigByEquipmentName) → that type's row;
+ *     3. else a non-blank name → its own "<name> (name only)" row (so misspellings show);
+ *     4. else "Type not set".
+ *     Rows: count = items, instruments = distinct customer + serial (an empty serial is its own
+ *     instrument). Order: typed rows, then name-only rows (each count desc, label), then "Type
+ *     not set". The list comes from the data only.
+ *  g. totals: counted jobs, excluded jobs, items, unique instruments (over all items).
  */
 
 import type { Job, User } from '../types';
 import { matchUserFromAssignedStaffValue } from '../services/userService';
+import { serialKeyOf } from '../services/customerEquipmentHistory';
 
 export interface DashboardRow {
   key: string;
@@ -45,24 +54,31 @@
   noReceivedDate: number;
 }
 
+export interface EquipmentTypeDashboardRow extends DashboardRow {
+  /** Distinct instruments (customer + serial number) among this row's items. `count` is items. */
+  instruments: number;
+}
+
 export interface JobDashboardStats {
   totals: {
     countedJobs: number;
     excludedCount: number;
     totalItems: number;
+    /** Distinct instruments (customer + serial number) over all items of counted jobs. */
+    totalInstruments: number;
   };
   byStatus: DashboardRow[];
   byStaff: StaffDashboardRow[];
   byMonth: MonthDashboard;
   byCustomer: DashboardRow[];
-  byEquipmentType: DashboardRow[];
+  byEquipmentType: EquipmentTypeDashboardRow[];
 }
 
 export interface JobDashboardInput {
   jobs: Job[];
   customers: { customerCode: string; name?: string }[];
   users: User[];
-  equipmentTypes: { id: string; name: string }[];
+  equipmentTypes: { id: string; name: string; isActive: boolean }[];
   today: Date;
 }
 
@@ -75,6 +91,7 @@
   noReceivedDate: 'No received date',
   typeNotSet: 'Type not set',
   unknownType: (id: string) => `Unknown type (${id})`,
+  nameOnly: (name: string) => `${name} (name only)`,
   othersCustomers: (n: number) => `Others (${n} ${n === 1 ? 'customer' : 'customers'})`,
   noCustomerCode: 'No customer code',
 } as const;
@@ -240,40 +257,95 @@
     });
   }
 
-  // f. byEquipmentType (items, not jobs)
+  // f. byEquipmentType (items, not jobs) + unique instruments
   const typeName = new Map<string, string>();
   for (const t of equipmentTypes) {
     if (t && typeof t.id === 'string') typeName.set(t.id, t.name);
   }
-  const typeRows = new Map<string, DashboardRow>();
-  let typeNotSet = 0;
+  /** Name → id of the FIRST active type with exactly that name (input order), like getConfigByEquipmentName. */
+  const activeTypeIdByName = new Map<string, string>();
+  for (const t of equipmentTypes) {
+    if (t && t.isActive === true && typeof t.id === 'string' && typeof t.name === 'string') {
+      if (!activeTypeIdByName.has(t.name)) activeTypeIdByName.set(t.name, t.id);
+    }
+  }
+  interface TypeGroup {
+    row: EquipmentTypeDashboardRow;
+    keys: Set<string>;
+  }
+  const typedGroups = new Map<string, TypeGroup>();
+  const nameOnlyGroups = new Map<string, TypeGroup>();
+  const typeNotSet: TypeGroup = {
+    row: { key: TYPE_NOT_SET_KEY, label: DASHBOARD_LABELS.typeNotSet, count: 0, instruments: 0 },
+    keys: new Set<string>(),
+  };
+  const allInstrumentKeys = new Set<string>();
   let totalItems = 0;
+  let serialless = 0;
   for (const job of counted) {
     if (!Array.isArray(job.equipment)) continue;
+    const customerCode = typeof job.customerCode === 'string' ? job.customerCode.trim() : '';
+    const customerName = typeof job.customerName === 'string' ? job.customerName : '';
+    const ownerKey = customerCode || `NAME:${customerName.trim().toUpperCase()}`;
     for (const item of job.equipment) {
       totalItems += 1;
-      const rawId = item && typeof item === 'object' ? item.equipmentTypeId : undefined;
+      const obj = item && typeof item === 'object' ? item : undefined;
+
+      // Instrument identity: owner + serial; an empty serial is its own instrument (never merged).
+      const serialKey = serialKeyOf(obj?.serialNumber);
+      const instrumentKey = serialKey
+        ? `${ownerKey}\u0000${serialKey}`
+        : `${ownerKey}\u0000\u0001${(serialless += 1)}`;
+      allInstrumentKeys.add(instrumentKey);
+
+      // Resolve the item to ONE group (steps 1-4).
+      const rawId = obj?.equipmentTypeId;
       const id = typeof rawId === 'string' ? rawId.trim() : '';
-      if (!id) {
-        typeNotSet += 1;
-        continue;
-      }
-      let row = typeRows.get(id);
-      if (!row) {
-        const name = typeName.get(id);
-        row = { key: id, label: name || DASHBOARD_LABELS.unknownType(id), count: 0 };
-        typeRows.set(id, row);
+      const name = String(obj?.name ?? '').trim();
+      let group: TypeGroup;
+      const matchedId = id || (name ? activeTypeIdByName.get(name) : undefined);
+      if (matchedId) {
+        let g = typedGroups.get(matchedId);
+        if (!g) {
+          const typeLabel = typeName.get(matchedId);
+          g = {
+            row: { key: matchedId, label: typeLabel || DASHBOARD_LABELS.unknownType(matchedId), count: 0, instruments: 0 },
+            keys: new Set<string>(),
+          };
+          typedGroups.set(matchedId, g);
+        }
+        group = g;
+      } else if (name) {
+        let g = nameOnlyGroups.get(name);
+        if (!g) {
+          g = {
+            row: { key: `name:${name}`, label: DASHBOARD_LABELS.nameOnly(name), count: 0, instruments: 0 },
+            keys: new Set<string>(),
+          };
+          nameOnlyGroups.set(name, g);
+        }
+        group = g;
+      } else {
+        group = typeNotSet;
       }
-      row.count += 1;
+      group.row.count += 1;
+      group.keys.add(instrumentKey);
     }
   }
-  const byEquipmentType: DashboardRow[] = [...typeRows.values()].sort(byCountDescThenLabel);
-  if (typeNotSet > 0) {
-    byEquipmentType.push({ key: TYPE_NOT_SET_KEY, label: DASHBOARD_LABELS.typeNotSet, count: typeNotSet });
+  const finishRows = (groups: Iterable<TypeGroup>): EquipmentTypeDashboardRow[] =>
+    [...groups]
+      .map((g) => ({ ...g.row, instruments: g.keys.size }))
+      .sort(byCountDescThenLabel);
+  const byEquipmentType: EquipmentTypeDashboardRow[] = [
+    ...finishRows(typedGroups.values()),
+    ...finishRows(nameOnlyGroups.values()),
+  ];
+  if (typeNotSet.row.count > 0) {
+    byEquipmentType.push({ ...typeNotSet.row, instruments: typeNotSet.keys.size });
   }
 
   return {
-    totals: { countedJobs: counted.length, excludedCount, totalItems },
+    totals: { countedJobs: counted.length, excludedCount, totalItems, totalInstruments: allInstrumentKeys.size },
     byStatus,
     byStaff,
     byMonth,
--- a/src/components/jobs/JobDashboardView.tsx
+++ b/src/components/jobs/JobDashboardView.tsx
@@ -15,10 +15,17 @@
 interface BarRow extends DashboardRow {
   /** Extra text after the count (staff: open jobs). */
   note?: string;
+  /** Replaces the printed count (equipment types: "<n> items · <m> instruments"); the bar still uses count. */
+  countText?: string;
   /** Lines below the main rows (month: Earlier / Later / No received date). */
   muted?: boolean;
 }
 
+export const EQUIPMENT_TYPE_NOTE =
+  'Items = calibrations in jobs. Instruments = unique customer + serial number (an item without a serial number ' +
+  'counts as its own instrument). "(name only)" = the item\'s equipment name matches no active type in ' +
+  'Certificate Number Manager.';
+
 const percent = (count: number, max: number): number => (max > 0 ? (count / max) * 100 : 0);
 
 const BarList: React.FC<{ rows: BarRow[] }> = ({ rows }) => {
@@ -44,7 +51,7 @@
             />
           </span>
           <span className="flex-shrink-0 text-right tabular-nums">
-            <span className="font-medium">{row.count}</span>
+            <span className="font-medium">{row.countText ?? row.count}</span>
             {row.note && <span className="ml-1 text-xs text-gray-500">{row.note}</span>}
           </span>
         </li>
@@ -53,13 +60,15 @@
   );
 };
 
-const Section: React.FC<{ title: string; testId: string; children: React.ReactNode }> = ({
+const Section: React.FC<{ title: string; testId: string; note?: string; children: React.ReactNode }> = ({
   title,
   testId,
+  note,
   children,
 }) => (
   <section data-testid={testId} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
-    <h2 className="text-sm font-semibold text-gray-800 mb-3">{title}</h2>
+    <h2 className={`text-sm font-semibold text-gray-800 ${note ? 'mb-1' : 'mb-3'}`}>{title}</h2>
+    {note && <p className="text-xs text-gray-500 mb-3">{note}</p>}
     {children}
   </section>
 );
@@ -77,6 +86,11 @@
 
   const staffRows: BarRow[] = byStaff.map((r) => ({ ...r, note: `(${r.open} open)` }));
 
+  const equipmentTypeRows: BarRow[] = byEquipmentType.map((r) => ({
+    ...r,
+    countText: `${r.count} items · ${r.instruments} instruments`,
+  }));
+
   const monthRows: BarRow[] = [
     ...byMonth.rows,
     { key: '__earlier__', label: DASHBOARD_LABELS.earlier, count: byMonth.earlier, muted: true },
@@ -93,10 +107,11 @@
 
   return (
     <div className="space-y-4" data-testid="job-dashboard">
-      <div className="grid grid-cols-2 gap-3">
+      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
         {[
           { label: 'Jobs counted', value: totals.countedJobs, color: 'text-gray-800', bg: 'bg-white' },
           { label: 'Instrument items', value: totals.totalItems, color: 'text-gray-800', bg: 'bg-white' },
+          { label: 'Unique instruments', value: totals.totalInstruments, color: 'text-gray-800', bg: 'bg-white' },
         ].map((card) => (
           <div key={card.label} className={`${card.bg} rounded-xl border border-gray-200 p-4 shadow-sm`}>
             <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
@@ -121,8 +136,8 @@
         <Section title="Jobs per customer" testId="job-dashboard-customer">
           <BarList rows={byCustomer} />
         </Section>
-        <Section title="Items per equipment type" testId="job-dashboard-equipment-type">
-          <BarList rows={byEquipmentType} />
+        <Section title="Items per equipment type" testId="job-dashboard-equipment-type" note={EQUIPMENT_TYPE_NOTE}>
+          <BarList rows={equipmentTypeRows} />
         </Section>
       </div>
     </div>
--- a/src/pages/JobsPage.tsx
+++ b/src/pages/JobsPage.tsx
@@ -48,7 +48,7 @@
   // Phase 93: tab switch + Overview data (users / equipment types loaded once, on first Overview open)
   const [activeTab, setActiveTab] = useState<JobsTab>(readStoredJobsTab);
   const [dashboardUsers, setDashboardUsers] = useState<User[]>([]);
-  const [dashboardTypes, setDashboardTypes] = useState<{ id: string; name: string }[]>([]);
+  const [dashboardTypes, setDashboardTypes] = useState<{ id: string; name: string; isActive: boolean }[]>([]);
   const dashboardLoadStarted = useRef(false);
 
   const selectTab = (tab: JobsTab) => {
@@ -72,7 +72,7 @@
       });
     certificateNumberConfigService
       .getAllConfigs()
-      .then((configs) => setDashboardTypes(configs.map(({ id, name }) => ({ id, name }))))
+      .then((configs) => setDashboardTypes(configs.map(({ id, name, isActive }) => ({ id, name, isActive }))))
       .catch((err) => {
         console.error('Error loading equipment types for the Overview:', err);
         showError('Failed to load equipment types for the Overview');
--- a/src/utils/__tests__/phase93JobDashboardStats.test.ts
+++ b/src/utils/__tests__/phase93JobDashboardStats.test.ts
@@ -28,7 +28,7 @@
 };
 
 const item = (equipmentTypeId?: string): Equipment =>
-  ({ id: `item-${(seq += 1)}`, name: 'free text', equipmentTypeId }) as Equipment;
+  ({ id: `item-${(seq += 1)}`, name: '', equipmentTypeId }) as Equipment;
 
 const makeUser = (over: Partial<User>): User =>
   ({ uid: 'x', email: '', firstName: '', lastName: '', displayName: '', role: 'staff', ...over }) as User;
@@ -48,7 +48,7 @@
 describe('Phase 93 computeJobDashboardStats', () => {
   it('a/g: Void and Superseded are excluded from every section', () => {
     const users = [makeUser({ uid: 'uid-1', firstName: 'Anan', lastName: 'Dee' })];
-    const types = [{ id: 't-utm', name: 'UTM' }];
+    const types = [{ id: 't-utm', name: 'UTM', isActive: true }];
     const customers = [{ customerCode: 'C01', name: 'Alpha Co' }, { customerCode: 'C02', name: 'Beta Co' }];
     const jobs = [
       makeJob({ status: 'Void', assignedStaff: 'uid-1', customerCode: 'C02', startDate: '2026-01-02', equipment: [item('t-utm'), item('t-utm')] }),
@@ -57,7 +57,7 @@
     ];
     const s = run({ jobs, users, equipmentTypes: types, customers });
 
-    expect(s.totals).toEqual({ countedJobs: 1, excludedCount: 2, totalItems: 1 });
+    expect(s.totals).toEqual({ countedJobs: 1, excludedCount: 2, totalItems: 1, totalInstruments: 1 });
     expect(s.byStatus.map((r) => [r.label, r.count])).toEqual([
       ['Pending', 1], ['Proceeding', 0], ['In Progress', 0], ['Completed', 0], ['Halt', 0],
     ]);
@@ -65,7 +65,7 @@
     expect(s.byMonth.rows.find((r) => r.key === '2026-01')?.count).toBe(1);
     expect(s.byMonth.earlier + s.byMonth.later + s.byMonth.noReceivedDate).toBe(0);
     expect(s.byCustomer).toEqual([{ key: 'C01', label: 'Alpha Co', count: 1 }]);
-    expect(s.byEquipmentType).toEqual([{ key: 't-utm', label: 'UTM', count: 1 }]);
+    expect(s.byEquipmentType).toEqual([{ key: 't-utm', label: 'UTM', count: 1, instruments: 1 }]);
   });
 
   it('b: fixed status order, zeros kept, unexpected status -> Other, rows sum to the counted total', () => {
@@ -220,9 +220,9 @@
 
   it('f: items per equipment type from the data only; unknown id; no type; no equipment array; Type not set last', () => {
     const types = [
-      { id: 't-utm', name: 'UTM' },
-      { id: 't-force', name: 'Force Gauge' },
-      { id: 't-unused', name: 'Unused Type' },
+      { id: 't-utm', name: 'UTM', isActive: true },
+      { id: 't-force', name: 'Force Gauge', isActive: true },
+      { id: 't-unused', name: 'Unused Type', isActive: true },
     ];
     const noArray = makeJob();
     (noArray as unknown as { equipment: unknown }).equipment = undefined;
@@ -235,10 +235,10 @@
     ];
     const s = run({ jobs, equipmentTypes: types });
     expect(s.byEquipmentType).toEqual([
-      { key: 't-force', label: 'Force Gauge', count: 2 },
-      { key: 't-utm', label: 'UTM', count: 2 },
-      { key: 't-gone', label: 'Unknown type (t-gone)', count: 1 },
-      { key: '__type_not_set__', label: 'Type not set', count: 2 },
+      { key: 't-force', label: 'Force Gauge', count: 2, instruments: 2 },
+      { key: 't-utm', label: 'UTM', count: 2, instruments: 2 },
+      { key: 't-gone', label: 'Unknown type (t-gone)', count: 1, instruments: 1 },
+      { key: '__type_not_set__', label: 'Type not set', count: 2, instruments: 2 },
     ]);
     expect(s.totals.totalItems).toBe(7);
     expect(s.totals.countedJobs).toBe(4);
@@ -246,12 +246,12 @@
 
   it('f: without equipment types every typed item shows as Unknown type', () => {
     const s = run({ jobs: [makeJob({ equipment: [item('t-utm')] })] });
-    expect(s.byEquipmentType).toEqual([{ key: 't-utm', label: 'Unknown type (t-utm)', count: 1 }]);
+    expect(s.byEquipmentType).toEqual([{ key: 't-utm', label: 'Unknown type (t-utm)', count: 1, instruments: 1 }]);
   });
 
   it('no jobs: zero totals, five zero status rows, 12 zero months, empty lists', () => {
     const s = run({});
-    expect(s.totals).toEqual({ countedJobs: 0, excludedCount: 0, totalItems: 0 });
+    expect(s.totals).toEqual({ countedJobs: 0, excludedCount: 0, totalItems: 0, totalInstruments: 0 });
     expect(s.byStatus).toHaveLength(5);
     expect(s.byStatus.every((r) => r.count === 0)).toBe(true);
     expect(s.byMonth.rows).toHaveLength(12);
@@ -260,3 +260,116 @@
     expect(s.byEquipmentType).toEqual([]);
   });
 });
+
+// ─── Phase 93 correction: name fallback (like record creation) + unique instruments ───
+
+const eq = (over: Partial<Equipment>): Equipment =>
+  ({ id: `item-${(seq += 1)}`, name: '', ...over }) as Equipment;
+
+describe('Phase 93 correction — equipment type by id, then by exact active name', () => {
+  it('id wins; exact active name joins the id row; inactive / case / untrimmed type name -> name-only; blank -> Type not set; row order', () => {
+    const types = [
+      { id: 't-utm', name: 'Universal Testing Machine', isActive: true },
+      { id: 't-force', name: 'Force Gauge', isActive: true },
+      { id: 't-ext', name: 'Extensometer', isActive: false },
+      { id: 't-sp', name: 'Spaced ', isActive: true }, // type name ends with a space: not trimmed
+    ];
+    const jobs = [
+      makeJob({
+        customerCode: 'C01',
+        equipment: [
+          eq({ equipmentTypeId: 't-utm', serialNumber: 'S1' }), // 1 id
+          eq({ name: 'Universal Testing Machine', serialNumber: 'S2' }), // 2 exact active name -> t-utm
+          eq({ name: '  Universal Testing Machine ', serialNumber: 'S3' }), // 3 item name trimmed -> t-utm
+          eq({ equipmentTypeId: 't-force', name: 'Universal Testing Machine', serialNumber: 'S4' }), // 4 id wins -> t-force
+          eq({ name: 'Extensometer', serialNumber: 'S5' }), // 5 inactive type -> name only
+          eq({ equipmentTypeId: 't-ext', serialNumber: 'S6' }), // 6 id of an inactive type -> its name
+          eq({ name: 'universal testing machine', serialNumber: 'S7' }), // 7 case differs -> name only
+          eq({ name: 'Spaced', serialNumber: 'S8' }), // 8 'Spaced' !== 'Spaced ' -> name only
+          eq({ name: '   ', serialNumber: 'S9' }), // 9 blank name, no id -> Type not set
+          eq({ serialNumber: 'S10' }), // 10 no name, no id -> Type not set
+          eq({ name: 'Extensometer', serialNumber: 'S11' }), // 11 name only (2nd)
+          eq({ equipmentTypeId: '  ', name: 'Universal Testing Machine', serialNumber: 'S12' }), // 12 blank id -> by name -> t-utm
+        ],
+      }),
+    ];
+    const s = run({ jobs, equipmentTypes: types });
+    expect(s.byEquipmentType).toEqual([
+      { key: 't-utm', label: 'Universal Testing Machine', count: 4, instruments: 4 }, // items 1, 2, 3, 12
+      { key: 't-ext', label: 'Extensometer', count: 1, instruments: 1 }, // item 6
+      { key: 't-force', label: 'Force Gauge', count: 1, instruments: 1 }, // item 4
+      { key: 'name:Extensometer', label: 'Extensometer (name only)', count: 2, instruments: 2 }, // items 5, 11
+      { key: 'name:Spaced', label: 'Spaced (name only)', count: 1, instruments: 1 }, // item 8
+      { key: 'name:universal testing machine', label: 'universal testing machine (name only)', count: 1, instruments: 1 }, // item 7
+      { key: '__type_not_set__', label: 'Type not set', count: 2, instruments: 2 }, // items 9, 10
+    ]);
+    expect(s.totals.totalItems).toBe(12);
+    expect(s.totals.totalInstruments).toBe(12);
+    // rows add up to the items card: 4 + 1 + 1 + 2 + 1 + 1 + 2
+    expect(s.byEquipmentType.reduce((acc, r) => acc + r.count, 0)).toBe(12);
+  });
+
+  it('two types with the same name: the first one in input order; an inactive first one is skipped', () => {
+    const types = [
+      { id: 't-z', name: 'Dup', isActive: true },
+      { id: 't-a', name: 'Dup', isActive: true },
+      { id: 't-in', name: 'Dup2', isActive: false },
+      { id: 't-act', name: 'Dup2', isActive: true },
+    ];
+    const jobs = [makeJob({ equipment: [eq({ name: 'Dup', serialNumber: 'A' }), eq({ name: 'Dup2', serialNumber: 'B' })] })];
+    const s = run({ jobs, equipmentTypes: types });
+    expect(s.byEquipmentType).toEqual([
+      { key: 't-z', label: 'Dup', count: 1, instruments: 1 },
+      { key: 't-act', label: 'Dup2', count: 1, instruments: 1 },
+    ]);
+  });
+});
+
+describe('Phase 93 correction — unique instruments (customer + serial number)', () => {
+  const types = [
+    { id: 't-utm', name: 'UTM', isActive: true },
+    { id: 't-ext', name: 'Extensometer', isActive: true },
+  ];
+
+  it('same customer + same serial in 3 jobs -> 3 items, 1 instrument', () => {
+    const jobs = [1, 2, 3].map(() =>
+      makeJob({ customerCode: 'C01', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'SN-1' })] }),
+    );
+    const s = run({ jobs, equipmentTypes: types });
+    expect(s.byEquipmentType).toEqual([{ key: 't-utm', label: 'UTM', count: 3, instruments: 1 }]);
+    expect(s.totals).toMatchObject({ totalItems: 3, totalInstruments: 1 });
+  });
+
+  it('serial case / spaces, two customers, empty serials, unlinked customers by name, one unit typed twice', () => {
+    const jobs = [
+      makeJob({ customerCode: 'C01', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'SN-1' })] }), // A
+      makeJob({ customerCode: 'C01', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: ' sn-1 ' })] }), // A (case/spaces)
+      makeJob({
+        customerCode: 'C01',
+        equipment: [
+          eq({ equipmentTypeId: 't-utm', serialNumber: 'SN-1' }), // A
+          eq({ equipmentTypeId: 't-ext', serialNumber: 'SN-1' }), // A again, typed as Extensometer
+        ],
+      }),
+      makeJob({ customerCode: 'C02', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'SN-1' })] }), // B (other customer)
+      makeJob({
+        customerCode: 'C01',
+        equipment: [
+          eq({ equipmentTypeId: 't-utm', serialNumber: '' }), // C (empty serial: its own)
+          eq({ equipmentTypeId: 't-utm' }), // D (no serial: its own)
+        ],
+      }),
+      makeJob({ customerCode: '', customerName: 'Walk-in Shop ', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'X9' })] }), // E
+      makeJob({ customerCode: '  ', customerName: 'walk-in shop', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'x9' })] }), // E (same name)
+      makeJob({ customerCode: '', customerName: 'Other Shop', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'X9' })] }), // F
+      makeJob({ customerCode: 'C03', status: 'Void', equipment: [eq({ equipmentTypeId: 't-utm', serialNumber: 'Z' })] }), // not counted
+    ];
+    const s = run({ jobs, equipmentTypes: types });
+    expect(s.byEquipmentType).toEqual([
+      { key: 't-utm', label: 'UTM', count: 9, instruments: 6 }, // A B C D E F
+      { key: 't-ext', label: 'Extensometer', count: 1, instruments: 1 }, // A
+    ]);
+    expect(s.totals.totalItems).toBe(10);
+    expect(s.totals.totalInstruments).toBe(6); // A (UTM + Extensometer) counted once
+  });
+});
--- a/src/components/__tests__/phase93JobDashboardView.test.tsx
+++ b/src/components/__tests__/phase93JobDashboardView.test.tsx
@@ -19,7 +19,7 @@
 const monthNames = ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan'];
 
 const makeStats = (over: Partial<JobDashboardStats> = {}): JobDashboardStats => ({
-  totals: { countedJobs: 7, excludedCount: 3, totalItems: 12 },
+  totals: { countedJobs: 7, excludedCount: 3, totalItems: 12, totalInstruments: 9 },
   byStatus: [
     { key: 'Pending', label: 'Pending', count: 2 },
     { key: 'Proceeding', label: 'Proceeding', count: 0 },
@@ -108,6 +108,31 @@
     expect(within(screen.getByTestId('job-dashboard-customer')).queryByText('No data')).toBeNull();
   });
 
+  it('correction: Unique instruments card, "<n> items · <m> instruments" rows, a (name only) row, the note', () => {
+    const stats = makeStats({
+      byEquipmentType: [
+        { key: 't-utm', label: 'Universal Testing Machine', count: 8, instruments: 5 },
+        { key: 'name:UTM Machine', label: 'UTM Machine (name only)', count: 2, instruments: 2 },
+        { key: '__type_not_set__', label: 'Type not set', count: 2, instruments: 1 },
+      ],
+    });
+    render(<JobDashboardView stats={stats} loading={false} />);
+    expect(screen.getByText('Unique instruments').previousSibling?.textContent).toBe('9');
+
+    const types = screen.getByTestId('job-dashboard-equipment-type');
+    expect(rowText(types, 'Universal Testing Machine')).toBe('Universal Testing Machine8 items · 5 instruments');
+    expect(rowText(types, 'UTM Machine (name only)')).toBe('UTM Machine (name only)2 items · 2 instruments');
+    expect(rowText(types, 'Type not set')).toBe('Type not set2 items · 1 instruments');
+    expect(
+      within(types).getByText(
+        'Items = calibrations in jobs. Instruments = unique customer + serial number (an item without a serial number counts as its own instrument). "(name only)" = the item\'s equipment name matches no active type in Certificate Number Manager.',
+      ),
+    ).toBeTruthy();
+    // bar width still from items: 2 / 8
+    const row = within(types).getByText('Type not set').closest('[data-testid="job-dashboard-row"]') as HTMLElement;
+    expect((row.querySelector('[aria-hidden="true"] > span') as HTMLElement).style.width).toBe('25%');
+  });
+
   it('loading shows the loading line and no sections', () => {
     render(<JobDashboardView stats={makeStats()} loading={true} />);
     expect(screen.getByText('Loading jobs...')).toBeTruthy();
```

## 7. md5 + lines after (LF only, CR 0)

| File | md5 | Lines | before |
|---|---|---|---|
| src/utils/jobDashboardStats.ts | c632c6b60afa5abb643520bb4811fbad | 355 | 283 |
| src/components/jobs/JobDashboardView.tsx | fe656a6d220ab6f6d76cb3a42dda69ef | 145 | 130 |
| src/pages/JobsPage.tsx | 0068d0600d82ea1f7f31d1cccf972373 | 421 | 421 (2 lines changed in place) |
| src/utils/__tests__/phase93JobDashboardStats.test.ts | 440184de80219877381b3432b85616fb | 375 | 262 |
| src/components/__tests__/phase93JobDashboardView.test.tsx | f3540ad54e7abee6d231b2136fbbc64c | 141 | 116 |

The 7 Phase 92 files: md5 unchanged (b28e1885…, 4cfc3143…, 4067d3b5…, e27d89ee…, 7d359dc3…, a094b789…, b7a2e355…).

## 8. Final checks

npx vitest run --reporter=dot  -> Test Files 339 passed (339) | Tests 6222 passed (6222) | 0 failed | exit 0
                                      (start 22:03:45, 330.8 s; = 6217 + 5 new tests, same 339 files)
    npx tsc --noEmit               -> exit 0, no output
    npm run build                  -> "built in 1m 2s", exit 0

The build log has one PowerShell `NativeCommandError` wrapper: it is Vite's existing stderr warning
`Module "node:worker_threads" has been externalized for browser compatibility, imported by …@trebco/treb…` (not an
error; exit 0). No failures, so nothing was re-run alone.

## 9. git status --short after

Same list as "before" (section 1) plus one new path:

    ?? docs/PHASE_93_CORRECTION_RESULT.md

The 5 Phase 93 files keep their status (`M src/pages/JobsPage.tsx`, the 4 others `??`) with new content; nothing
else changed (the 7 Phase 92 files' md5 unchanged, see section 7).

## 10. Errors / differences found in the prompt

1. **Instrument identity is not the same as `customerEquipmentHistory`'s.** The Context cites it as "Instrument
   identity already used elsewhere", but that module's group key also contains the equipment type
   (`:179-181`, `…\u0000${serialKey}\u0000${typeKey}`, comment :175-178 "the type is part of the instrument identity").
   The prompt's `totalInstruments` deliberately leaves the type out (Task 2e). Implemented as the prompt says; just
   note that the customer register can count one serial twice (UTM Force + Extensometer) where the Overview's
   "Unique instruments" counts it once — the two numbers are not meant to match.
2. **"Exactly the way record creation does" — one small difference, from the prompt's own rule b1.** Record creation
   uses `if (!equipmentTypeId)` without trimming, so a whitespace-only id is taken as an id there; the prompt's step 1
   trims, so the Overview falls back to the name for such an item (tested with `equipmentTypeId: '  '`). Implemented
   as the prompt says.
3. Anchor offsets (not stops): customerEquipmentHistory owner key is :174 (prompt :173-174); `getActiveConfigs` ends at
   :123 and `getConfigByEquipmentName` at :296.
4. The prompt writes the owner rule as `(customerName ?? '').trim()`; a non-string `customerName` would throw there, so
   the code treats a non-string as ''. Same result for every string.
5. "<n> items · <m> instruments" has no singular form ("1 items"); kept literally.
