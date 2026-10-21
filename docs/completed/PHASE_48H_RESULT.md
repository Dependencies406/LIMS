# Phase 48H — Result: Layers order, Job dates, document index date, hide Chart

Date: 2026-10-08 · Model: Claude Opus 5.5 · Not committed, not deployed.

## Summary

| Task | Result |
|---|---|
| 1 Baseline | 134 files / 2467 tests, all passing |
| 2 Layers (D1) | Done. Top row = element on top; ↑ brings forward (later in saved order), ↓ sends backward; number counts from the top |
| 3 Dates (D2) | Done. `isEmpty`: a valid Date is present, an invalid Date is empty |
| 4 Document index date (D3) | Done. Effective Date prints DD/MM/YYYY (Gregorian) |
| 5 Hide Chart (D4) | Done. One catalogue line removed; no chart code touched |
| 6 New tests | 2 new files, 18 new tests |
| 7 Proof | `npm test` 136 files / 2485 tests pass · `npx tsc --noEmit` exit 0 · `npm run build` OK |

Nothing was deleted (D5). The seam freeze held. The only frozen-file change is the one
`isEmpty` line that Task 3 allows.

## One point for the owner: check (c) has no Browse label to pick

The prompt asks me to "name the exact data-source labels to pick" for the Job's created and
last-updated dates. **No such labels exist.** I checked `dataSourceDiscoveryService.ts` and every
section definition under `src/modules/pdf-template-builder/components/sections/`, and no data
source points at `createdAt` or `updatedAt`. (`Job Date (Received)` is `job.date`, the received
date, which is a different field.)

The date still prints when the key is typed in. The renderer spreads the whole Job into the PDF
data (`pdfTemplateRenderer.ts` `prepareJobData`, `...job`), and the text element's **Data Source**
box (`ElementPropertiesPanel.tsx` ~:715) accepts a typed key. So for check (c):

- created date: select a text element → Data Source → type **`createdAt`**
- last-updated date: type **`updatedAt`**

The new tests prove this path (`pdfTemplateRenderer.phase48h.test.ts`). Adding Browse labels
would mean editing `dataSourceDiscoveryService.ts`, which this phase does not allow. I did not
work around it. That is an owner decision for a later phase.

## Stop gate

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` |
| `git merge-base --is-ancestor 53d04b2 HEAD` | exit 0 (OK) |
| `docs/completed/PHASE_48G_RESULT.md` | present |

## Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

git worktree list
C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]

git status   (before any edit)
On branch feature/trace-ui
Your branch is ahead of 'origin/feature/trace-ui' by 5 commits.
Changes not staged: firestore.rules, src/components/JobModal.tsx,
  src/components/PdfTemplateBuilderModal.tsx, src/components/PdfTemplateManagerModal.tsx,
  src/components/StatementOfConformityPdfUpload.tsx, src/components/TemplateBasedPdfPreviewModal.tsx,
  src/components/TemplateSelectorModal.tsx,
  src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx,
  src/modules/pdf-template-builder/hooks/useClipboard.ts, src/modules/pdf-template-builder/hooks/useUndoRedo.ts,
  src/modules/pdf-template-builder/types.ts, src/pages/SettingsPage.tsx,
  src/services/pdf-renderers/renderDocumentsTable.ts, src/services/pdf-renderers/renderEquipmentTable.ts,
  src/services/pdf-renderers/renderTrainingTable.ts, src/services/pdfFontManager.ts,
  src/services/pdfTemplateRenderer.ts, src/services/pdfTemplateService.ts, src/services/thaiPdfFontService.ts
Untracked: the 48A–48G docs, tests and modules (addPanelCatalog.ts, AddElementPanel.tsx, groups.ts,
  layerNames.ts, templateModules.ts, public/fonts/, …) and docs/PHASE_48H_PROMPT_LAYERS_DATES_CHART.md

node.exe processes
  25748  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js"   (dev server)
  28072  "C:\Program Files\nodejs\node.exe" "…\npm-cli.js" run dev
  27444, 14356, 31836, 32968, 2664, 27060   @modelcontextprotocol/server-pdf (PDF viewer plugin, not the app)
```

One worktree, on `feature/trace-ui`. The dev server runs from `C:\Users\seela\Desktop\LIMS-New`,
the same folder these edits went to.

Note on the baseline: the baseline `npm test` started before any edit, but my first Layers edits
were saved while it was still running. It still reported exactly 134 / 2467, all passing.

## What changed and why

**Layers (`PdfTemplateBuilderModal.tsx`):**
- `handleElementReorder`: `'up'` now moves to index + 1 (later in saved order = drawn on top), and `'down'` to index − 1.
- ↑ is disabled at the last saved index (the top row), and ↓ at index 0.
- Row number = `activeElements.length − index`.
- Rows are built from `topDown`, which is the saved list with indexes, reversed. A group folder appears at its top-most member, and its members are listed top-most first.
- The saved order is never rewritten for display. Only ↑/↓ change it.
- Not changed: `handleLayerClick` (shift range still uses saved indexes, so it selects the same set), the filter, rename, collapse/expand, double-click, and the folder row (still no arrows).

Note on the row number: it is the stacking position counted from the top, not the row's position
on screen. In the 48E fixture, `a` (saved first) shows inside the folder above `d` but is numbered
5, and `d` is numbered 4. That is the `length − index` rule from Task 2e, and it matches how 48E
already numbered rows by full-list position.

**Dates (`pdfDataResolver.ts`, `isEmpty` only):** `if (value instanceof Date) return isNaN(value.getTime());`
is placed before the generic object check. `validateTemplate` calls `isEmpty`, so it now also
counts a valid Date as present. That is intended.

**Document index (`renderDocumentsTable.ts:41`):** passes `'DD/MM/YYYY'`. `pdfTemplateRenderer.formatDate`
builds that from the local `getDate/getMonth/getFullYear`, so the year is Gregorian (ค.ศ.).
`effectiveDate` arrives as a `Date` (`documentIndexService` `toDate`). The unused private copy at
`pdfTemplateRenderer.ts` ~:1413 is untouched (D5).

**Chart (`addPanelCatalog.ts`):** `basic('chart', 'Chart')` is removed. `renderChartElement`, the
canvas, the Layers chart icon, the types and the properties are untouched.

## Changed existing test assertions

Every change below pins behaviour this phase deliberately changes. No other existing test file
changed, and none failed.

| File:line | Before | After | Reason |
|---|---|---|---|
| `PdfTemplateBuilderModal.phase48e.test.tsx:395` (title) | `a folder row where the first member is, …` | `a folder row where the top-most member is, …` | D1: folder sits at its top-most member |
| `PdfTemplateBuilderModal.phase48e.test.tsx:399` | `expect(top).toEqual(['g1', 'd', 'e'])` | `expect(top).toEqual(['e', 'g1', 'd'])` | D1: rows in reverse saved order |
| `PdfTemplateBuilderModal.phase48e.test.tsx:408` (comment) | `Members in their stacking order; …` | `Members top-most first; … (counted from the top)` | D1 |
| `PdfTemplateBuilderModal.phase48e.test.tsx:409` | `….toEqual(['a', 'b', 'c'])` | `….toEqual(['c', 'b', 'a'])` | D1: members top-most first |
| `PdfTemplateBuilderModal.phase48e.test.tsx:410` | `toContain('3')` | unchanged: b is still 3 (5 − 2) | — |
| `PdfTemplateBuilderModal.phase48e.test.tsx:488` (comment) | `Moving member b up swaps it with d …` | `Bringing member b forward swaps it with c, …` | D1 |
| `PdfTemplateBuilderModal.phase48e.test.tsx:491` | `toEqual(['a', 'b', 'd', 'c', 'e'])` | `toEqual(['a', 'd', 'c', 'b', 'e'])` | D1: ↑ = one step later (Task 2g) |
| `pdfTemplateRenderer.phase48c.test.ts:104` | `it.fails('a Date value → DD/MM/YYYY — blocked: the resolver treats a Date as empty'` + BLOCKED comment | `it('a Date value → DD/MM/YYYY'` (comment removed) | D2 / Task 3b |
| `pdfTemplateRenderer.phase48c.test.ts:109-110` | `today a Date value draws nothing: …` with `new Date(2026, 9, 6, 14, 3)` | `an invalid Date draws nothing: …` with `new Date('x')`; same expectations (`[]`, then `['-']` with N/A) | Task 3b |
| `pdfTemplateRenderer.test.ts:353` (title) | `documents-table effectiveDate matches shared web formatter output` | `documents-table effectiveDate prints DD/MM/YYYY` | D3 / Task 4b |
| `pdfTemplateRenderer.test.ts:389-390` | `const expected = formatDateForDisplay(effectiveDate);` | `pad` + `` `${DD}/${MM}/${YYYY}` `` from the date's LOCAL parts | D3; works in any timezone |
| `addPanelCatalog.test.ts:122` | `['Chart', 'chart'],` in the basic list | removed | D4 |
| `AddElementPanel.test.tsx:98` | `… ['Image', 'image'], ['Chart', 'chart'],` | `… ['Image', 'image'],` | D4 |

No count included Chart. The `65` in `AddElementPanel.test.tsx` counts component items only.
`PdfTemplateBuilderModal.phase48d.test.tsx` needed no change. Its `'Add Chart'` title is in a
"must be absent from the toolbar" list, which still passes.

The `formatDateForDisplay` import in `pdfTemplateRenderer.test.ts:9` is now unused. I left it,
because only the single ~:353 test was allowed to change (`noUnusedLocals` is off, so tsc is clean).

## New tests

`src/components/__tests__/PdfTemplateBuilderModal.phase48h.test.tsx` (14 tests):
- grouped fixture: rows e, folder g1 (c, b, a), d; numbers 1, 2, 3, 5, 4 (stacking position from top)
- grouped: ↑ on b → a, d, c, b, e · ↑ on d → a, b, d, c, e · the folder row has no arrows
- plain: rows z, y, x numbered 1, 2, 3 · ↑ disabled on z, ↓ disabled on x
- plain: ↑ on x → y, x, z (the row moves up) · ↓ on z → x, z, y (the row moves down)
- shift-click range selects the same sets as before · the filter still hides the arrows
- opening and saving without reordering keeps the saved order (grouped and plain)
- the Add catalogue and panel have no Chart; searching "chart" shows no category
- a saved chart template opens, shows the chart in Layers (top row), and saves unchanged
- a saved chart can still be duplicated (Ctrl+D)

`src/services/__tests__/pdfTemplateRenderer.phase48h.test.ts` (4 tests, through `renderTemplate`, the Job PDF preview path):
- Job `createdAt` Date → `01/10/2026`; `updatedAt` Date → `06/10/2026`; both together with N/A on draw no `-`
- a saved chart is still drawn: the same two rects and its title

## Counts

| | Files | Tests |
|---|---|---|
| Baseline | 134 | 2467 |
| After | 136 | 2485 (+14 builder, +4 renderer) |

`npx tsc --noEmit`: exit 0, no output. `npm run build`: built in 21.28 s. Only the usual
"chunks larger than 500 kB" warning appeared.

## Files touched

- `src/components/PdfTemplateBuilderModal.tsx` (handleElementReorder + Layers block)
- `src/services/pdfDataResolver.ts` (isEmpty, +1 line)
- `src/services/pdf-renderers/renderDocumentsTable.ts` (line 41)
- `src/modules/pdf-template-builder/addPanelCatalog.ts` (Chart line removed)
- tests: `PdfTemplateBuilderModal.phase48e.test.tsx`, `pdfTemplateRenderer.phase48c.test.ts`,
  `pdfTemplateRenderer.test.ts` (the one test), `addPanelCatalog.test.ts`, `AddElementPanel.test.tsx`
- new: `PdfTemplateBuilderModal.phase48h.test.tsx`, `pdfTemplateRenderer.phase48h.test.ts`, this file

## Owner steps

1. Try it on `npm run dev` first. The dev server is already running from this folder.
2. Then run `npm run build` and `firebase deploy --only hosting`. This phase has no rules change.

## Owner checks

- (a) Open a template with overlapping pieces. The top row in Layers is the piece you see on top. ↑ on a lower row brings it above the others on the canvas AND in the preview PDF. ↓ does the opposite. Groups still show as folders.
- (b) Open an existing template WITHOUT changing anything. Its preview PDF looks the same as before. (Only the Layers list is shown in reverse. The saved order is untouched.)
- (c) Job PDF: add a text element and set its Data Source to **`createdAt`**. Add another one and set it to **`updatedAt`**. Type the keys into the Data Source box; they are not in the Browse list (see the owner point above). Both print DD/MM/YYYY.
- (d) Document index PDF: Effective Date prints DD/MM/YYYY (ค.ศ.).
- (e) The Add panel has no Chart. An old template that already has a Chart still opens, shows it in Layers, and prints as before.

## Full diff (this phase only)

The touched files already held uncommitted 48A–48G work, so `git diff` would mix phases. The diff
below compares each file with a copy rebuilt by undoing exactly this phase's edits. Every undo
matched exactly once.

```diff
diff --git a/src/components/PdfTemplateBuilderModal.tsx b/src/components/PdfTemplateBuilderModal.tsx
index 34befe2..f55cb0a 100644
--- a/src/components/PdfTemplateBuilderModal.tsx
+++ b/src/components/PdfTemplateBuilderModal.tsx
@@ -722,8 +722,8 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
     
     if (currentIndex === -1) return;
     
-    // Calculate new index
-    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
+    // Later in saved order is drawn on top: 'up' (bring forward) moves one step later
+    const newIndex = direction === 'up' ? currentIndex + 1 : currentIndex - 1;
     
     // Check bounds
     if (newIndex < 0 || newIndex >= currentElements.length) return;
@@ -1151,11 +1151,11 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
                               >
                                 {/* Reorder (hidden while a filter is set) */}
                                 {!filter && <div className="flex flex-col gap-0.5 px-0.5 py-0.5 flex-shrink-0">
-                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleElementReorder(element.id, 'up'); }} disabled={index === 0} className="w-4 h-4 flex items-center justify-center rounded text-[10px] hover:bg-gray-100 transition-colors disabled:opacity-20 disabled:cursor-not-allowed" style={{ color: '#6b7280' }} title="Bring forward">↑</button>
-                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleElementReorder(element.id, 'down'); }} disabled={index === activeElements.length - 1} className="w-4 h-4 flex items-center justify-center rounded text-[10px] hover:bg-gray-100 transition-colors disabled:opacity-20 disabled:cursor-not-allowed" style={{ color: '#6b7280' }} title="Send backward">↓</button>
+                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleElementReorder(element.id, 'up'); }} disabled={index === activeElements.length - 1} className="w-4 h-4 flex items-center justify-center rounded text-[10px] hover:bg-gray-100 transition-colors disabled:opacity-20 disabled:cursor-not-allowed" style={{ color: '#6b7280' }} title="Bring forward">↑</button>
+                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleElementReorder(element.id, 'down'); }} disabled={index === 0} className="w-4 h-4 flex items-center justify-center rounded text-[10px] hover:bg-gray-100 transition-colors disabled:opacity-20 disabled:cursor-not-allowed" style={{ color: '#6b7280' }} title="Send backward">↓</button>
                                 </div>}
-                                {/* Index */}
-                                <span className="text-[10px] font-medium min-w-[14px] text-center flex-shrink-0" style={{ color: '#9ca3af' }}>{index + 1}</span>
+                                {/* Index, counted from the top: the top-most element is 1 */}
+                                <span className="text-[10px] font-medium min-w-[14px] text-center flex-shrink-0" style={{ color: '#9ca3af' }}>{activeElements.length - index}</span>
                                 {/* Rename (double-click the name): Enter or blur saves, Escape cancels */}
                                 {isRenaming ? (
                                   <input
@@ -1220,16 +1220,16 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
                             );
                           };
 
-                          // A group shows once, as a folder where its first member is, members under it
+                          // Rows run top-most first (reverse saved order; later is drawn on top).
+                          // A group shows once, as a folder where its top-most member is, members under it top-most first.
                           const shownGroups = new Set<string>();
-                          return activeElements.map((element, index) => {
+                          const topDown = activeElements.map((el, i) => ({ el, i })).reverse();
+                          return topDown.map(({ el: element, i: index }) => {
                             const groupId = element.groupId;
                             if (!groupId) return matches(layerDisplayName(element)) ? renderRow(element, index, false) : null;
                             if (shownGroups.has(groupId)) return null;
                             shownGroups.add(groupId);
-                            const members = activeElements
-                              .map((el, i) => ({ el, i }))
-                              .filter(({ el }) => el.groupId === groupId);
+                            const members = topDown.filter(({ el }) => el.groupId === groupId);
                             const groupName = element.groupName || 'Group';
                             // A group whose name matches shows with all its members
                             const shown = matches(groupName) ? members : members.filter(({ el }) => matches(layerDisplayName(el)));
diff --git a/src/services/pdfDataResolver.ts b/src/services/pdfDataResolver.ts
index 79a5c23..0a4c875 100644
--- a/src/services/pdfDataResolver.ts
+++ b/src/services/pdfDataResolver.ts
@@ -500,6 +500,7 @@ export class PdfDataResolver {
     if (value === null || value === undefined) return true;
     if (typeof value === 'string') return value.trim().length === 0;
     if (Array.isArray(value)) return value.length === 0;
+    if (value instanceof Date) return isNaN(value.getTime());
     if (typeof value === 'object') return Object.keys(value).length === 0;
     return false;
   }
diff --git a/src/services/pdf-renderers/renderDocumentsTable.ts b/src/services/pdf-renderers/renderDocumentsTable.ts
index b9e531d..82c28d9 100644
--- a/src/services/pdf-renderers/renderDocumentsTable.ts
+++ b/src/services/pdf-renderers/renderDocumentsTable.ts
@@ -38,7 +38,7 @@ function getCellText(item: DocumentIndexItem, colId: string, helpers: RendererHe
     case 'documentName':
       return item.documentName || '-';
     case 'effectiveDate':
-      return item.effectiveDate ? helpers.formatDate(item.effectiveDate) : '-';
+      return item.effectiveDate ? helpers.formatDate(item.effectiveDate, 'DD/MM/YYYY') : '-';
     case 'darNumber':
       return item.darNumber || '—';
     case 'source':
diff --git a/src/modules/pdf-template-builder/addPanelCatalog.ts b/src/modules/pdf-template-builder/addPanelCatalog.ts
index ee00d28..f242f99 100644
--- a/src/modules/pdf-template-builder/addPanelCatalog.ts
+++ b/src/modules/pdf-template-builder/addPanelCatalog.ts
@@ -57,7 +57,6 @@ export const ADD_PANEL_CATEGORIES: AddPanelCategory[] = [
       basic('line', 'Line'),
       basic('rectangle', 'Rectangle'),
       basic('image', 'Image'),
-      basic('chart', 'Chart'),
     ],
   },
   {
diff --git a/src/components/__tests__/PdfTemplateBuilderModal.phase48e.test.tsx b/src/components/__tests__/PdfTemplateBuilderModal.phase48e.test.tsx
index 22ffe59..b21eb9e 100644
--- a/src/components/__tests__/PdfTemplateBuilderModal.phase48e.test.tsx
+++ b/src/components/__tests__/PdfTemplateBuilderModal.phase48e.test.tsx
@@ -392,11 +392,11 @@ describe('Phase 48E — delete and copies', () => {
 });
 
 describe('Phase 48E — groups in Layers', () => {
-  it('a folder row where the first member is, with the members indented under it', async () => {
+  it('a folder row where the top-most member is, with the members indented under it', async () => {
     const { container } = await open();
     const list = container.querySelector('[data-group-id="g1"]')!.parentElement!;
     const top = [...list.children].map((n) => (n as HTMLElement).dataset.groupId ?? (n as HTMLElement).dataset.elementId);
-    expect(top).toEqual(['g1', 'd', 'e']);
+    expect(top).toEqual(['e', 'g1', 'd']);
     const folder = folders(container)[0];
     expect(folder.textContent).toContain('📁');
     expect(folder.textContent).toContain('Group 1');
@@ -405,8 +405,8 @@ describe('Phase 48E — groups in Layers', () => {
       expect(row(container, id)!.style.marginLeft).toBe('14px');
     }
     expect(row(container, 'd')!.style.marginLeft).toBe('');
-    // Members in their stacking order; the index numbers stay those of the full list
-    expect([...folder.querySelectorAll<HTMLElement>('[data-element-id]')].map((r) => r.dataset.elementId)).toEqual(['a', 'b', 'c']);
+    // Members top-most first; the index numbers stay those of the full list (counted from the top)
+    expect([...folder.querySelectorAll<HTMLElement>('[data-element-id]')].map((r) => r.dataset.elementId)).toEqual(['c', 'b', 'a']);
     expect(row(container, 'b')!.textContent).toContain('3');
     expect(screen.getByText('Layers (5)')).toBeTruthy();
   });
@@ -485,9 +485,9 @@ describe('Phase 48E — groups in Layers', () => {
     // The folder's own row is its first child; the member rows follow
     expect(folders(container)[0].firstElementChild!.querySelector('[title="Bring forward"]')).toBeNull();
     expect(screen.getAllByTitle('Bring forward')).toHaveLength(5);
-    // Moving member b up swaps it with d in the stacking order
+    // Bringing member b forward swaps it with c, the next element in the stacking order
     fireEvent.click(row(container, 'b')!.querySelector('[title="Bring forward"]') as HTMLElement);
     const elements = await savedElements();
-    expect(elements.map((e) => e.id)).toEqual(['a', 'b', 'd', 'c', 'e']);
+    expect(elements.map((e) => e.id)).toEqual(['a', 'd', 'c', 'b', 'e']);
   });
 });
diff --git a/src/services/__tests__/pdfTemplateRenderer.phase48c.test.ts b/src/services/__tests__/pdfTemplateRenderer.phase48c.test.ts
index db14c4e..367f6a8 100644
--- a/src/services/__tests__/pdfTemplateRenderer.phase48c.test.ts
+++ b/src/services/__tests__/pdfTemplateRenderer.phase48c.test.ts
@@ -101,17 +101,13 @@ describe('Phase 48C — PDF dates default to DD/MM/YYYY', () => {
     ]);
   });
 
-  // BLOCKED (Phase 48C report): pdfDataResolver.isEmpty() counts an object with no own keys as
-  // empty, and a Date has none — so a Date resolves as MISSING and nothing is drawn. The fix
-  // belongs in pdfDataResolver.ts, which is seam-frozen. `it.fails` passes while the gap stays;
-  // once the resolver accepts Dates it fails, and this should become a plain `it`.
-  it.fails('a Date value → DD/MM/YYYY — blocked: the resolver treats a Date as empty', async () => {
+  it('a Date value → DD/MM/YYYY', async () => {
     const eq = { id: 'eq-1', name: 'Gauge', calibrationDate: new Date(2026, 9, 6, 14, 3) };
     expect(await drawn(textElement('equipment.calibrationDate', 'text'), { equipment: [eq] })).toEqual(['06/10/2026']);
   });
 
-  it('today a Date value draws nothing: the resolver reports it missing (the gap above)', async () => {
-    const eq = { id: 'eq-1', name: 'Gauge', calibrationDate: new Date(2026, 9, 6, 14, 3) };
+  it('an invalid Date draws nothing: the resolver reports it missing', async () => {
+    const eq = { id: 'eq-1', name: 'Gauge', calibrationDate: new Date('x') };
     const element = textElement('equipment.calibrationDate', 'text');
     expect(await drawn(element, { equipment: [eq] })).toEqual([]);
     hoisted.texts = [];
diff --git a/src/services/__tests__/pdfTemplateRenderer.test.ts b/src/services/__tests__/pdfTemplateRenderer.test.ts
index 0b7a94a..54690c9 100644
--- a/src/services/__tests__/pdfTemplateRenderer.test.ts
+++ b/src/services/__tests__/pdfTemplateRenderer.test.ts
@@ -350,7 +350,7 @@ describe('PdfTemplateRenderer', () => {
       expect(flat).toContain('CTX-01');
     });
 
-    it('documents-table effectiveDate matches shared web formatter output', async () => {
+    it('documents-table effectiveDate prints DD/MM/YYYY', async () => {
       const effectiveDate = new Date('2024-01-01T00:30:00+07:00');
       hoisted.documentList.mockResolvedValue([
         {
@@ -386,7 +386,8 @@ describe('PdfTemplateRenderer', () => {
         ],
       };
       await pdfTemplateRenderer.renderTemplate(template, mockJob);
-      const expected = formatDateForDisplay(effectiveDate);
+      const pad = (n: number) => String(n).padStart(2, '0');
+      const expected = `${pad(effectiveDate.getDate())}/${pad(effectiveDate.getMonth() + 1)}/${effectiveDate.getFullYear()}`;
       const flat = hoisted.textCalls.map((c) => c[0]).join('|');
       expect(flat).toContain(expected);
     });
diff --git a/src/modules/pdf-template-builder/__tests__/addPanelCatalog.test.ts b/src/modules/pdf-template-builder/__tests__/addPanelCatalog.test.ts
index e1e38da..4f6b3c1 100644
--- a/src/modules/pdf-template-builder/__tests__/addPanelCatalog.test.ts
+++ b/src/modules/pdf-template-builder/__tests__/addPanelCatalog.test.ts
@@ -119,7 +119,6 @@ describe('Add panel catalogue — same element as before', () => {
       ['Line', 'line'],
       ['Rectangle', 'rectangle'],
       ['Image', 'image'],
-      ['Chart', 'chart'],
       ['Equipment Table', 'equipment-table'],
       ['Record Table', 'record-table'],
     ]);
diff --git a/src/modules/pdf-template-builder/components/__tests__/AddElementPanel.test.tsx b/src/modules/pdf-template-builder/components/__tests__/AddElementPanel.test.tsx
index 7fa7d0b..83a79d9 100644
--- a/src/modules/pdf-template-builder/components/__tests__/AddElementPanel.test.tsx
+++ b/src/modules/pdf-template-builder/components/__tests__/AddElementPanel.test.tsx
@@ -95,7 +95,7 @@ describe('AddElementPanel', () => {
     const { container } = render(<AddElementPanel onAdd={onAdd} />);
     expandAll(container);
     const expected: Array<[string, string]> = [
-      ['Text', 'text'], ['Line', 'line'], ['Rectangle', 'rectangle'], ['Image', 'image'], ['Chart', 'chart'],
+      ['Text', 'text'], ['Line', 'line'], ['Rectangle', 'rectangle'], ['Image', 'image'],
       ['Equipment Table', 'equipment-table'], ['Record Table', 'record-table'],
     ];
     for (const [name, type] of expected) {
diff --git a/src/components/__tests__/PdfTemplateBuilderModal.phase48h.test.tsx b/src/components/__tests__/PdfTemplateBuilderModal.phase48h.test.tsx
new file mode 100644
index 0000000..558f0a5
--- /dev/null
+++ b/src/components/__tests__/PdfTemplateBuilderModal.phase48h.test.tsx
@@ -0,0 +1,252 @@
+/** @vitest-environment jsdom */
+/**
+ * Phase 48H — Layers: the top row is the element on top (owner decision D1); Chart is hidden
+ * from the Add panel only (D4).
+ * - rows run in reverse saved order; a group folder sits where its top-most member is, its
+ *   members top-most first; the row number counts from the top;
+ * - ↑ "Bring forward" moves an element one step later in saved order (drawn on top), ↓ "Send
+ *   backward" one step earlier; the ends are disabled;
+ * - opening and saving without reordering keeps the saved order;
+ * - the Add panel has no Chart; a saved template with a chart still opens, shows it in Layers
+ *   and can be copied.
+ *
+ * pdfTemplateService and AuthContext are mocked; the Properties panel is a stub.
+ */
+import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
+import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
+import type { PdfTemplate } from '../../modules/pdf-template-builder/types';
+import { ADD_PANEL_CATEGORIES } from '../../modules/pdf-template-builder/addPanelCatalog';
+import { AddElementPanel } from '../../modules/pdf-template-builder/components/AddElementPanel';
+
+const mocks = vi.hoisted(() => ({
+  getTemplate: vi.fn(),
+  createTemplate: vi.fn(),
+  updateTemplate: vi.fn(),
+}));
+
+vi.mock('../../contexts/AuthContext', () => ({
+  useAuth: () => ({ currentUser: { uid: 'u1', role: 'admin' } }),
+}));
+
+vi.mock('../../services/pdfTemplateService', () => ({
+  pdfTemplateService: {
+    getTemplate: (...args: unknown[]) => mocks.getTemplate(...args),
+    createTemplate: (...args: unknown[]) => mocks.createTemplate(...args),
+    updateTemplate: (...args: unknown[]) => mocks.updateTemplate(...args),
+  },
+}));
+
+vi.mock('../../modules/pdf-template-builder/components/ElementPropertiesPanel', () => ({
+  ElementPropertiesPanel: () => <div />,
+}));
+
+vi.mock('../PdfComponentScannerModal', () => ({
+  PdfComponentScannerModal: () => null,
+}));
+
+import { PdfTemplateBuilderModal } from '../PdfTemplateBuilderModal';
+
+const g1 = { groupId: 'g1', groupName: 'Group 1' };
+
+function withElements(elements: PdfTemplate['elements']): PdfTemplate {
+  return {
+    id: 'tpl1', name: 'Saved layout', description: '', scope: 'global', pageSize: 'A4', orientation: 'portrait',
+    elements,
+    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
+  };
+}
+
+/** The 48E fixture: a, b, c are "Group 1"; d and e are not grouped. Saved order a, d, b, c, e. */
+const groupedTemplate = () => withElements([
+  { id: 'a', type: 'rectangle', x: 100, y: 100, width: 50, height: 50, ...g1 },
+  { id: 'd', type: 'rectangle', x: 100, y: 400, width: 50, height: 50 },
+  { id: 'b', type: 'rectangle', x: 200, y: 100, width: 50, height: 50, ...g1 },
+  { id: 'c', type: 'text', x: 300, y: 100, width: 100, height: 20, staticText: 'Gamma', ...g1 },
+  { id: 'e', type: 'rectangle', x: 300, y: 400, width: 50, height: 50 },
+] as PdfTemplate['elements']);
+
+/** Three ungrouped elements, saved order x, y, z. */
+const plainTemplate = () => withElements([
+  { id: 'x', type: 'rectangle', x: 100, y: 100, width: 50, height: 50 },
+  { id: 'y', type: 'rectangle', x: 200, y: 100, width: 50, height: 50 },
+  { id: 'z', type: 'rectangle', x: 300, y: 100, width: 50, height: 50 },
+] as PdfTemplate['elements']);
+
+/** A rectangle and a chart saved before Chart left the Add panel. */
+const chartTemplate = () => withElements([
+  { id: 'r1', type: 'rectangle', x: 40, y: 40, width: 50, height: 50 },
+  { id: 'ch1', type: 'chart', x: 100, y: 200, width: 300, height: 200, title: 'Monthly results' },
+] as PdfTemplate['elements']);
+
+const saveButton = () => screen.getByText('Save').closest('button') as HTMLButtonElement;
+const row = (container: HTMLElement, id: string) => container.querySelector(`[data-element-id="${id}"]`) as HTMLElement | null;
+const rowName = (container: HTMLElement, id: string) => {
+  const buttons = row(container, id)!.querySelectorAll('button');
+  return buttons[buttons.length - 1] as HTMLButtonElement;
+};
+const rowNumber = (container: HTMLElement, id: string) => row(container, id)!.children[1].textContent;
+const forward = (container: HTMLElement, id: string) => row(container, id)!.querySelector('[title="Bring forward"]') as HTMLButtonElement;
+const backward = (container: HTMLElement, id: string) => row(container, id)!.querySelector('[title="Send backward"]') as HTMLButtonElement;
+/** Element rows top-down, as shown (folders contribute their member rows). */
+const rowIds = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('[data-element-id]')].map((r) => r.dataset.elementId);
+/** Ids whose Layers row is highlighted as selected, sorted. */
+const selected = (container: HTMLElement) =>
+  [...container.querySelectorAll<HTMLElement>('[data-element-id]')]
+    .filter((r) => r.style.backgroundColor === 'rgb(27, 79, 138)')
+    .map((r) => r.dataset.elementId)
+    .sort();
+
+async function open(t: PdfTemplate) {
+  mocks.getTemplate.mockResolvedValue(t);
+  const utils = render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} templateId="tpl1" />);
+  await screen.findByDisplayValue('Saved layout');
+  await act(async () => {});
+  return utils;
+}
+
+async function savedElements(): Promise<any[]> {
+  mocks.updateTemplate.mockReset();
+  mocks.updateTemplate.mockResolvedValue(undefined);
+  fireEvent.click(saveButton());
+  await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledTimes(1));
+  return (mocks.updateTemplate.mock.calls[0][1] as PdfTemplate).pages![0].elements as any[];
+}
+const savedIds = async () => (await savedElements()).map((e) => e.id);
+
+beforeEach(() => {
+  mocks.getTemplate.mockReset();
+  mocks.createTemplate.mockReset();
+  mocks.updateTemplate.mockReset();
+  vi.spyOn(console, 'log').mockImplementation(() => {});
+  vi.spyOn(console, 'error').mockImplementation(() => {});
+  // jsdom has no scrollIntoView; the builder's select effect calls it one frame later
+  (Element.prototype as any).scrollIntoView = vi.fn();
+});
+
+afterEach(() => {
+  cleanup();
+  vi.restoreAllMocks();
+});
+
+describe('Phase 48H — Layers: the top row is the element on top', () => {
+  it('grouped fixture: rows top-down are e, folder g1 (c, b, a), d', async () => {
+    const { container } = await open(groupedTemplate());
+    const list = container.querySelector('[data-group-id="g1"]')!.parentElement!;
+    const top = [...list.children].map((n) => (n as HTMLElement).dataset.groupId ?? (n as HTMLElement).dataset.elementId);
+    expect(top).toEqual(['e', 'g1', 'd']);
+    const folder = container.querySelector('div[data-group-id="g1"]') as HTMLElement;
+    expect([...folder.querySelectorAll<HTMLElement>('[data-element-id]')].map((r) => r.dataset.elementId)).toEqual(['c', 'b', 'a']);
+    expect(rowIds(container)).toEqual(['e', 'c', 'b', 'a', 'd']);
+    // Numbers are the stacking position counted from the top (length − saved index), not the row
+    // position: a (saved first) is 5 and d is 4, though the folder shows a above d
+    expect(['e', 'c', 'b', 'a', 'd'].map((id) => rowNumber(container, id))).toEqual(['1', '2', '3', '5', '4']);
+  });
+
+  it('grouped fixture: ↑ on b → saved order a, d, c, b, e', async () => {
+    const { container } = await open(groupedTemplate());
+    fireEvent.click(forward(container, 'b'));
+    expect(await savedIds()).toEqual(['a', 'd', 'c', 'b', 'e']);
+  });
+
+  it('grouped fixture: ↑ on d → saved order a, b, d, c, e', async () => {
+    const { container } = await open(groupedTemplate());
+    fireEvent.click(forward(container, 'd'));
+    expect(await savedIds()).toEqual(['a', 'b', 'd', 'c', 'e']);
+  });
+
+  it('grouped fixture: the folder row still has no arrows', async () => {
+    const { container } = await open(groupedTemplate());
+    const folder = container.querySelector('div[data-group-id="g1"]') as HTMLElement;
+    expect(folder.firstElementChild!.querySelector('[title="Bring forward"]')).toBeNull();
+    expect(folder.firstElementChild!.querySelector('[title="Send backward"]')).toBeNull();
+    expect(screen.getAllByTitle('Bring forward')).toHaveLength(5);
+  });
+
+  it('plain x, y, z: rows z, y, x numbered 1, 2, 3', async () => {
+    const { container } = await open(plainTemplate());
+    expect(rowIds(container)).toEqual(['z', 'y', 'x']);
+    expect(['z', 'y', 'x'].map((id) => rowNumber(container, id))).toEqual(['1', '2', '3']);
+  });
+
+  it('plain x, y, z: ↑ disabled on z, ↓ disabled on x; the others enabled', async () => {
+    const { container } = await open(plainTemplate());
+    expect(forward(container, 'z').disabled).toBe(true);
+    expect(backward(container, 'z').disabled).toBe(false);
+    expect(forward(container, 'y').disabled).toBe(false);
+    expect(backward(container, 'y').disabled).toBe(false);
+    expect(forward(container, 'x').disabled).toBe(false);
+    expect(backward(container, 'x').disabled).toBe(true);
+  });
+
+  it('plain x, y, z: ↑ on x → saved order y, x, z, and its row moves up the list', async () => {
+    const { container } = await open(plainTemplate());
+    fireEvent.click(forward(container, 'x'));
+    expect(rowIds(container)).toEqual(['z', 'x', 'y']);
+    expect(await savedIds()).toEqual(['y', 'x', 'z']);
+  });
+
+  it('plain x, y, z: ↓ on z → saved order x, z, y, and its row moves down the list', async () => {
+    const { container } = await open(plainTemplate());
+    fireEvent.click(backward(container, 'z'));
+    expect(rowIds(container)).toEqual(['y', 'z', 'x']);
+    expect(await savedIds()).toEqual(['x', 'z', 'y']);
+  });
+
+  it('shift-click range select picks the same elements as before (x to z → all three)', async () => {
+    const { container } = await open(plainTemplate());
+    fireEvent.click(rowName(container, 'x'));
+    fireEvent.click(rowName(container, 'z'), { shiftKey: true });
+    expect(selected(container)).toEqual(['x', 'y', 'z']);
+    fireEvent.click(rowName(container, 'y'));
+    fireEvent.click(rowName(container, 'x'), { shiftKey: true });
+    expect(selected(container)).toEqual(['x', 'y']);
+  });
+
+  it('a filter still hides the arrows', async () => {
+    const { container } = await open(plainTemplate());
+    fireEvent.change(screen.getByLabelText('Search layers'), { target: { value: 'rect' } });
+    expect(row(container, 'x')).toBeTruthy();
+    expect(screen.queryAllByTitle('Bring forward')).toHaveLength(0);
+    expect(screen.queryAllByTitle('Send backward')).toHaveLength(0);
+  });
+
+  it('opening and saving without reordering keeps the saved order', async () => {
+    await open(groupedTemplate());
+    expect(await savedIds()).toEqual(['a', 'd', 'b', 'c', 'e']);
+    cleanup();
+    await open(plainTemplate());
+    expect(await savedIds()).toEqual(['x', 'y', 'z']);
+  });
+});
+
+describe('Phase 48H — Chart hidden from the Add panel only', () => {
+  it('the catalogue and the Add panel have no Chart item; searching "chart" finds nothing', () => {
+    const all = ADD_PANEL_CATEGORIES.flatMap((c) => c.items);
+    expect(all.some((i) => i.kind === 'basic' && i.type === 'chart')).toBe(false);
+    expect(all.some((i) => i.name.toLowerCase().includes('chart'))).toBe(false);
+
+    const { container } = render(<AddElementPanel onAdd={vi.fn()} />);
+    fireEvent.change(screen.getByLabelText('Search elements'), { target: { value: 'chart' } });
+    expect(container.querySelectorAll('[data-category-id]')).toHaveLength(0);
+    expect(screen.queryByTitle('Add Chart')).toBeNull();
+  });
+
+  it('a saved template with a chart opens, shows the chart in Layers, and saves it unchanged', async () => {
+    const { container } = await open(chartTemplate());
+    expect(row(container, 'ch1')).toBeTruthy();
+    expect(rowIds(container)).toEqual(['ch1', 'r1']);
+    expect(screen.getByText('Layers (2)')).toBeTruthy();
+    expect(await savedElements()).toEqual(chartTemplate().pages![0].elements);
+  });
+
+  it('a saved chart can still be copied (duplicate)', async () => {
+    const { container } = await open(chartTemplate());
+    fireEvent.click(rowName(container, 'ch1'));
+    fireEvent.keyDown(window, { key: 'd', ctrlKey: true });
+    const elements = await savedElements();
+    const charts = elements.filter((e) => e.type === 'chart');
+    expect(charts).toHaveLength(2);
+    expect(charts[1].id).not.toBe('ch1');
+    expect(charts[1].title).toBe('Monthly results');
+  });
+});
diff --git a/src/services/__tests__/pdfTemplateRenderer.phase48h.test.ts b/src/services/__tests__/pdfTemplateRenderer.phase48h.test.ts
new file mode 100644
index 0000000..27cd20c
--- /dev/null
+++ b/src/services/__tests__/pdfTemplateRenderer.phase48h.test.ts
@@ -0,0 +1,122 @@
+/**
+ * Phase 48H — through renderTemplate, the path the Job PDF preview uses:
+ * - a Job's createdAt / updatedAt (Dates) print DD/MM/YYYY (owner decision D2: the resolver no
+ *   longer treats a Date as empty);
+ * - a saved chart element is still drawn exactly as before (D4: Chart is only hidden from the
+ *   Add panel).
+ * The mock jsPDF records every string drawn and every rect.
+ */
+import { describe, it, expect, vi, beforeEach } from 'vitest';
+import type { Job } from '../../types';
+import type { PdfTemplate } from '../../modules/pdf-template-builder/types';
+
+const hoisted = vi.hoisted(() => ({
+  texts: [] as string[],
+  rects: [] as unknown[][],
+}));
+
+vi.mock('jspdf', () => ({
+  default: vi.fn().mockImplementation(() => ({
+    setFontSize: vi.fn(),
+    setFont: vi.fn(),
+    setTextColor: vi.fn(),
+    setDrawColor: vi.fn(),
+    setLineWidth: vi.fn(),
+    setFillColor: vi.fn(),
+    text: vi.fn((s: unknown) => {
+      if (typeof s === 'string') hoisted.texts.push(s);
+    }),
+    addPage: vi.fn(),
+    rect: vi.fn((...args: unknown[]) => {
+      hoisted.rects.push(args);
+    }),
+    line: vi.fn(),
+    addFileToVFS: vi.fn(),
+    addFont: vi.fn(),
+    output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
+    getTextWidth: (s: string) => Math.max(4, String(s).length * 4.5),
+    internal: { pageSize: { width: 595, height: 842 } },
+  })),
+}));
+
+vi.mock('../companyInfoService', () => ({
+  getCompanyInfo: vi.fn().mockResolvedValue({ companyName: 'Test Co' }),
+  formatCompanyAddress: vi.fn(() => ''),
+}));
+vi.mock('../customerService', () => ({
+  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
+}));
+vi.mock('../userService', () => ({
+  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
+}));
+vi.mock('../documentIndexService', () => ({
+  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
+}));
+
+import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
+
+function textElement(key: string) {
+  return { id: `el-${key}`, type: 'text', x: 10, y: 10, width: 400, fontSize: 10, dataSource: { type: 'text', key } };
+}
+
+function template(elements: unknown[]): PdfTemplate {
+  return {
+    name: 'Phase 48H',
+    pageSize: 'A4',
+    elements: [],
+    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
+  } as unknown as PdfTemplate;
+}
+
+function job(overrides: Record<string, unknown> = {}): Job {
+  return {
+    id: 'job-1',
+    jobId: 'JOB-001',
+    title: 'Test Job',
+    status: 'In Progress',
+    customerCode: '',
+    customerName: 'Acme',
+    equipment: [],
+    // Local times, so the expected day does not depend on the test machine's timezone
+    createdAt: new Date(2026, 9, 1, 8, 0),
+    updatedAt: new Date(2026, 9, 6, 23, 30),
+    createdBy: 'u1',
+    ...overrides,
+  } as unknown as Job;
+}
+
+beforeEach(() => {
+  hoisted.texts = [];
+  hoisted.rects = [];
+  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
+});
+
+describe('Phase 48H — Job created / last-updated dates print', () => {
+  it('createdAt (a Date) → DD/MM/YYYY', async () => {
+    await pdfTemplateRenderer.renderTemplate(template([textElement('createdAt')]), job());
+    expect(hoisted.texts).toEqual(['01/10/2026']);
+  });
+
+  it('updatedAt (a Date) → DD/MM/YYYY', async () => {
+    await pdfTemplateRenderer.renderTemplate(template([textElement('updatedAt')]), job());
+    expect(hoisted.texts).toEqual(['06/10/2026']);
+  });
+
+  it('both on one page, and the template is not flagged as missing data', async () => {
+    const t = template([textElement('createdAt'), { ...textElement('updatedAt'), id: 'el-u', y: 40 }]);
+    await pdfTemplateRenderer.renderTemplate(t, job(), { showMissingDataAsNA: true, missingDataLabel: '-' });
+    expect(hoisted.texts).toEqual(['01/10/2026', '06/10/2026']);
+  });
+});
+
+describe('Phase 48H — a saved chart is still drawn', () => {
+  it('renderTemplate draws the chart box and its title', async () => {
+    const chart = { id: 'ch1', type: 'chart', x: 100, y: 200, width: 300, height: 200, title: 'Monthly results' };
+    await pdfTemplateRenderer.renderTemplate(template([chart]), job());
+    expect(hoisted.texts).toEqual(['Monthly results']);
+    expect(hoisted.rects).toEqual([
+      [100, 200, 300, 200],
+      [100, 200, 300, 200, 'FD'],
+    ]);
+  });
+});
```
