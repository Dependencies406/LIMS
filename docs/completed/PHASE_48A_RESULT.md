# Phase 48A — Result: PDF template builder edits are never lost or overwritten

Run 2026-10-07 in Claude Code on the owner's PC (`C:\Users\seela\Desktop\LIMS-New`). Nothing deployed, committed or pushed.

## Stop gate
- Working directory: `C:\Users\seela\Desktop\LIMS-New` ✔
- `git log --oneline -1` → `53d04b2 Phases 47A-47B: public form equipment table and equipment type list` ✔
- `docs/completed/PHASE_47B_RESULT.md` exists ✔

## Pre-work (CLAUDE.md RULE 3/4/8)
- `git branch` → active branch **`feature/trace-ui`** (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142). CLAUDE.md's "expected healthy state" names `master`. HEAD is the commit this prompt requires, so the work went ahead.
- `git worktree list` → one worktree only: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`
- `git status` → clean except the untracked `docs/PHASE_48A_PROMPT_TEMPLATE_BUILDER_EDIT_SAFETY.md`. 5 commits ahead of `origin/feature/trace-ui`.
- `git log --oneline -3` → 53d04b2, 39a7f66, 3158461.
- Dev server: PID 19652 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent PID 22692 `npm run dev`), listening on `[::1]:5173`. It serves this directory, so these edits are what it shows. The other node processes are `@modelcontextprotocol/server-pdf`, not the app.

## Files changed (only the allowed ones)
| File | Change |
|---|---|
| `src/modules/pdf-template-builder/hooks/useUndoRedo.ts` | Rewritten: refs for template, history and index; functional `updateTemplate`; `resetHistory`; grouping (`beginGroup`/`endGroup`, `mergeKey` with a 500 ms window); `getCurrentTemplate` |
| `src/modules/pdf-template-builder/hooks/useClipboard.ts` | `offsetClone` also offsets a line's x1/y1/x2/y2 on copy (+10) and duplicate (+20) |
| `src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx` | One combined resize call; Delete key calls `onSelectedElementsDelete`; `onInteractionStart`/`onInteractionEnd`; exported `isTypingInField` |
| `src/components/PdfTemplateBuilderModal.tsx` | Load state and cover; history reset on load and save; save-once id; unsaved-changes confirm; shortcuts skip any field; functional page/element updates; combined resize handler |
| NEW `src/modules/pdf-template-builder/hooks/__tests__/useUndoRedo.test.ts` | 8 tests |
| NEW `src/modules/pdf-template-builder/hooks/__tests__/useClipboard.test.ts` | 4 tests |
| NEW `src/modules/pdf-template-builder/components/__tests__/PdfTemplateBuilderCanvas.test.tsx` | 6 tests |
| NEW `src/components/__tests__/PdfTemplateBuilderModal.test.tsx` | 12 tests |

`git diff --stat`: 4 files changed, 396 insertions(+), 160 deletions(-). No existing test was modified and no dependency was added.

SEAM FREEZE respected. None of these changed: the renderer, `pdfDataResolver`, `RecordTableElement`, `pdfTemplateService`, `TemplateBasedRecordPdfGenerator`, `renderRecordTable.ts`, `recordTemplatePrintService.ts`, `templateIdRename.ts`, `ElementPropertiesPanel`, the element types or their saved fields. A saved template has the same content as before; only the editor's behaviour changed.

## What each task did (actual lines after the change)
**Task 2: history that cannot erase a template**
- `useUndoRedo.ts:105` `resetHistory(t)`: `t` becomes the only history entry, and redo is cleared.
- Load effect, `startFrom` (`PdfTemplateBuilderModal.tsx:140`): the loaded template (or a new blank one with its scope) goes through `withPages` (`:33`). That is the existing page migration moved into a helper; its output is identical. Then `resetHistory` runs, and the result becomes the "unsaved changes" baseline. Undo can no longer reach the blank starter.
- After a successful save (`handleSave`, `:292`), the stored template becomes the history floor and the baseline. If something was edited while the save was in flight, that edit is kept and still counts as unsaved.
- Stale closures: history, index and the current template live in refs (`useUndoRedo.ts:31-39`). `updateTemplate` accepts `prev => next` (`:48`). `updatePages`, `updateActivePage` and `updateActiveElements` (`:245-290`) now rebuild from the latest template, so several updates in one event all apply.
- Grouping:
  - Drags and resizes: `beginGroup`/`endGroup` (`useUndoRedo.ts:117`, `:123`) wrap the whole gesture. The canvas calls them on mouse-down and mouse-up, and the modal also ends a group on any window mouse-up (`:748`).
  - Typing: the Properties fields, the name field and the page settings pass a merge key (`mergeKeyFor`: same target and same field names). Changes with the same key less than 500 ms apart (`GROUP_WINDOW_MS`, `:28`) are one step.
  - Discrete actions (add, delete, paste…) carry no key, so each one is always its own step.
- `updateTemplate(t, false)` still adds no step. It now also updates the current history entry, so a later undo or redo returns what was on screen. Only the page-migration effect uses it.
- Load state: `loadState` (`:80`).
  - While loading, a cover says "Loading template…" (`:1273`) and the builder underneath is `inert` (`:818`): no clicks and no keyboard focus. Shortcuts do nothing until the load finishes.
  - On a failed load, the cover shows "This template could not be loaded." with the error and only a Close button. The same happens when `getTemplate` returns `null` (template not found), which before also left a blank, editable page without saying anything.
  - Save stays disabled (`disabled={saving || !isReady || …}`), and `handleSave` returns early when the template is not loaded.

**Task 3: Save creates once, then updates.**
- `savedTemplateIdRef` (`:84`) holds the prop. It is set again when the builder opens (`:136`), and set to the id from the first `createTemplate` (`:326`).
- `handleSave` branches on it (`:313`), so the second Save calls `updateTemplate(newId, …)` instead of creating another copy.

**Task 4: unsaved-changes warning.**
- `hasUnsavedChanges` (`:354`) compares the current template with the last loaded or saved one: a reference check first, then JSON.
- `handleClose` (`:361`) asks *"You have unsaved changes to this template. Close without saving?"* with `window.confirm`, the same pattern the rest of the app uses. Cancel keeps the builder open.
- A clean close asks nothing, including after an edit that was undone back to the saved state. The × button uses `handleClose` (`:933`).

**Task 5: shortcuts never act while typing.**
- `isInputFocusedRef` is removed. The keydown handler now returns when `isTypingInField()` is true (`:707`).
- `isTypingInField` is the canvas Delete-key test, moved into one exported helper (`PdfTemplateBuilderCanvas.tsx:41`) with `SELECT` added (see "proved wrong" below).
- It checks `document.activeElement`, so it covers every input anywhere in the builder. In those fields the browser's own undo, copy, paste and select-all run, because nothing calls `preventDefault`.

**Task 6: resize and multi-delete.**
- When a resize changes the position, the canvas makes ONE call, `onElementResize(id, w, h, x, y)` (`PdfTemplateBuilderCanvas.tsx:369`). The modal's `handleElementResize` (`:560`) applies size and position to the same element in one update.
- The Delete key calls `onSelectedElementsDelete` (`:418-420`), which is wired to `handleSelectedElementsDelete` (`PdfTemplateBuilderModal.tsx:1174`).

**Task 7: copied lines.**
- `offsetClone` (`useClipboard.ts:13`) offsets x1/y1/x2/y2 by the same amount as x/y.
- It only touches end points that are numbers, so no new fields are added to a line that lacks them.

## Tests, tsc, build
| | Before | After |
|---|---|---|
| `npm test` | 105 files / 2167 tests, all pass | **109 files / 2197 tests, all pass** (+30 new; full suite run 3 times in a row, stable) |
| `npx tsc --noEmit` | exit 0 | exit 0 |
| `npm run build` | ✓ built (exit 0) | ✓ built (exit 0); only the existing >500 kB chunk warning |

**Proof that the new tests test something**
- The four source files were temporarily set back to their HEAD versions. My versions were backed up first, restored afterwards, and checked identical by SHA-1.
- On the old code, **24 of the 30 new tests fail**.
- The 6 that pass on old code are guard tests for behaviour that already worked:
  - a clean close asks nothing;
  - Ctrl+Z in the name input (the old focus flag covered that one input);
  - right-edge resize;
  - a line without end points gains none;
  - a non-line duplicate;
  - Delete with a select focused.

**One test-only timing fix**
- After a template loads, a follow-up effect switches to the loaded page, and that clears the selection.
- Under full-suite load, a test could select before that effect ran.
- The modal test helper now flushes effects after the load (`await act(async () => {})`). Real use is unaffected, because a person cannot click within the same frame.

**New tests**
- useUndoRedo:
  - undo after load and one edit → the loaded template, never the blank, and a second undo stays there;
  - a grouped drag of 70 moves is one step;
  - `endGroup` starts a new step;
  - typing merges, a pause or another field starts a new step;
  - no key → no merge;
  - reset clears redo;
  - two functional updates in one event both apply;
  - `(t, false)` adds no step.
- useClipboard:
  - a pasted line is offset (x1..y2);
  - a duplicated line moves +20;
  - other elements are unchanged and gain no line fields;
  - a line without end points gets none added.
- Canvas:
  - left-edge resize → one call with the new width AND x, no move call;
  - top-left corner → size and x/y;
  - right edge → size only;
  - a resize is wrapped in interaction start/end;
  - Delete with two selected → one `onSelectedElementsDelete` call;
  - Delete with a select focused → nothing.
- Builder modal:
  - open existing → edit → undo → loaded content, and Undo is then disabled;
  - new template, Save twice → `createTemplate` once, then `updateTemplate('new1', …)`; a close after that asks nothing;
  - after a save, undo cannot go past it;
  - dirty close → confirm with the exact text; Cancel keeps it open, OK closes;
  - clean close (also edit + undo) asks nothing;
  - Ctrl+Z / Ctrl+A in a panel input don't touch the template; Ctrl+Z outside a field does undo;
  - Ctrl+Z in the name input doesn't touch the template;
  - failed load → error shown, Save disabled even with a name typed, and clicking Save calls nothing;
  - not found → same;
  - while loading → "Loading template…" and Save disabled, then the loaded template appears;
  - Delete with two selected removes both, and one undo restores both;
  - left-edge resize over 3 mouse moves → left 70px / width 230px, and ONE undo returns to 100px / 200px.

## Browser check
**Not done.** The dev server at `http://localhost:5173` opened in Claude's browser pane on the LIMS **login page**. Claude does not enter passwords, so it could not sign in. Nothing was created, saved or deleted in the app. The owner checks a–g below cover the same ground. Once the owner signs in to the browser pane, Claude can run the check with a throwaway template.

## Anything in this prompt that proved wrong
All six "verified facts" match the code. Line numbers were approximately as stated; for example `handleSave` was :223-263 and the keyboard effect :587-628. There was one inconsistency, plus four notes:
1. **Task 5 vs fact 3:** Task 5 says "Use the same test the canvas Delete key already uses", but that test did NOT cover `select`. It checked INPUT, TEXTAREA and contenteditable only, while Task 5 requires select too. I resolved this by moving the test into one shared helper with `SELECT` added. Side effect: the canvas Delete/Backspace key now also does nothing while a `<select>` has focus. Before, Backspace on a focused select deleted the selected elements.
2. Fact 2 says a load *error* leaves a blank, saveable page. A template that is **not found** (`getTemplate` → `null`) did the same, without any message. Both cases are now handled the same way.
3. For a **new** template, undo can still return to the blank starter until the first Save. This is by design: nothing is stored yet. After the first Save, the saved state is the floor.
4. Three callers close the builder from `onSave`, not `onClose`: TemplateBasedPdfPreviewModal, TemplateBasedRecordPdfGenerator and TemplateBasedDocumentsPdfGenerator. That close follows a successful save, so no warning is needed there. `onSave` still receives the template exactly as it was saved.
5. Paste adds no offset of its own beyond copy's +10, so pasting twice stacks the copies on the same spot. This is the existing behaviour for all elements, so I left it unchanged.

## Owner deploy
Hosting only, then reload every open LIMS tab:
```
npm run build
firebase deploy --only hosting
```
There are no rules, functions or data changes.

## Owner checks (after the hosting deploy)
- (a) Open a saved template, move something, press Ctrl+Z, then Ctrl+Z again → back to the saved layout, never a blank page.
- (b) New template: Save, change something, Save → one template in the list.
- (c) Change something and press × → a warning appears, and Cancel keeps the builder open.
- (d) Type in a property field and press Ctrl+Z / Ctrl+A → they act on the text only.
- (e) Resize from the left and top edges → the size changes.
- (f) Select 3 elements and press Delete → all 3 go.
- (g) Copy and paste a line → the copy is offset.

## Full diff (source files)
````diff
diff --git a/src/components/PdfTemplateBuilderModal.tsx b/src/components/PdfTemplateBuilderModal.tsx
index 6e25485..854b1dd 100644
--- a/src/components/PdfTemplateBuilderModal.tsx
+++ b/src/components/PdfTemplateBuilderModal.tsx
@@ -4,7 +4,7 @@
  */
 
 import React, { useState, useCallback, useEffect, useRef } from 'react';
-import { PdfTemplateBuilderCanvas } from '../modules/pdf-template-builder/components/PdfTemplateBuilderCanvas';
+import { PdfTemplateBuilderCanvas, isTypingInField } from '../modules/pdf-template-builder/components/PdfTemplateBuilderCanvas';
 import { ElementPropertiesPanel } from '../modules/pdf-template-builder/components/ElementPropertiesPanel';
 import { AlignmentToolbar } from '../modules/pdf-template-builder/components/AlignmentToolbar';
 import { SectionPanel } from '../modules/pdf-template-builder/components/SectionPanel';
@@ -27,6 +27,31 @@ export interface PdfTemplateBuilderModalProps {
   initialScope?: PdfTemplateScope;
 }
 
+const UNSAVED_CHANGES_MESSAGE = 'You have unsaved changes to this template. Close without saving?';
+
+/** Give a legacy single-page template its `pages` array (multi-page migration). Same object if it has pages. */
+function withPages(t: PdfTemplate): PdfTemplate {
+  if (t.pages && t.pages.length > 0) return t;
+  const initialPage: PdfPage = {
+    id: `page_${Date.now()}`,
+    pageNumber: 1,
+    pageSize: t.pageSize || 'A4',
+    orientation: t.orientation ?? 'portrait',
+    elements: t.elements || [],
+    backgroundPdf: t.backgroundPdf,
+  };
+  return {
+    ...t,
+    pages: [initialPage],
+    elements: t.elements || [],
+  };
+}
+
+/** Undo merge key for a partial update: same target + same fields = same step while typing. */
+function mergeKeyFor(target: string, updates: object): string {
+  return `${target}:${Object.keys(updates).sort().join(',')}`;
+}
+
 export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = ({
   isOpen,
   onClose,
@@ -43,8 +68,22 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
     elements: [],
   };
   
-  const { template, updateTemplate, undo, redo, canUndo, canRedo } = useUndoRedo(initialTemplate);
+  const {
+    template, updateTemplate, undo, redo, canUndo, canRedo,
+    resetHistory, beginGroup, endGroup, getCurrentTemplate,
+  } = useUndoRedo(initialTemplate);
   const { copy, paste, duplicate, hasClipboard } = useClipboard();
+  /**
+   * 'loading' / 'error': an existing template is not (yet) in the editor. Editing and
+   * Save are blocked, so a blank page can never be saved over a stored template.
+   */
+  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(() => (templateId ? 'loading' : 'ready'));
+  const [loadError, setLoadError] = useState<string | null>(null);
+  const isReady = loadState === 'ready';
+  /** The stored template's id: the prop, or the id returned by the first create. */
+  const savedTemplateIdRef = useRef<string | undefined>(templateId);
+  /** The last loaded or saved template — "unsaved changes" are measured against it. */
+  const baselineRef = useRef<PdfTemplate | null>(null);
   
   // Ensure template.name is always a string (never undefined)
   const templateName = template.name || '';
@@ -57,7 +96,6 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
   const [showComponentScanner, setShowComponentScanner] = useState(false);
   const [activePageId, setActivePageId] = useState<string>('');
   const [activeLeftSidebarTab, setActiveLeftSidebarTab] = useState<'pages' | 'sections' | 'layers'>('layers');
-  const isInputFocusedRef = useRef(false);
   const hasInitializedRef = useRef(false);
   const [leftSidebarCollapsed, setLeftSidebarCollapsed] = useState(false);
   const [rightSidebarCollapsed, setRightSidebarCollapsed] = useState(false);
@@ -95,33 +133,52 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
     }
 
     let isMounted = true;
+    savedTemplateIdRef.current = templateId;
+
+    // The loaded (or new) template becomes the only history entry and the
+    // "unsaved changes" baseline: undo can never go back to a blank page.
+    const startFrom = (t: PdfTemplate) => {
+      const ready = withPages(t);
+      baselineRef.current = ready;
+      resetHistory(ready);
+      setSelectedElementIds([]);
+      setLoadError(null);
+      setLoadState('ready');
+    };
 
     const loadTemplateSafe = async () => {
       if (templateId) {
+        setLoadState('loading');
+        setLoadError(null);
         try {
           const loaded = await pdfTemplateService.getTemplate(templateId);
-          if (loaded && isMounted) {
-            hasInitializedRef.current = true;
-            updateTemplate(loaded, false);
+          if (!isMounted) return;
+          if (!loaded) {
+            setLoadError('This template was not found. It may have been deleted.');
+            setLoadState('error');
+            return;
           }
+          hasInitializedRef.current = true;
+          startFrom(loaded);
         } catch (error) {
           if (isMounted) {
             console.error('Failed to load template:', error);
+            setLoadError(error instanceof Error ? error.message : String(error));
+            setLoadState('error');
           }
         }
       } else {
         // Reset to new template only on initial open
         if (isMounted) {
           hasInitializedRef.current = true;
-          updateTemplate({
+          startFrom({
             name: '',
             description: '',
             scope: initialScope ?? 'global',
             pageSize: 'A4',
             orientation: 'portrait',
             elements: [],
-          }, false);
-          setSelectedElementIds([]);
+          });
         }
       }
     };
@@ -131,7 +188,7 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
     return () => {
       isMounted = false;
     };
-    // Only depend on isOpen, templateId, and initialScope - not updateTemplate
+    // Only depend on isOpen, templateId, and initialScope - not resetHistory
     // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [isOpen, templateId, initialScope]);
 
@@ -146,21 +203,9 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
       }
       return;
     }
-    const pageId = `page_${Date.now()}`;
-    const initialPage: PdfPage = {
-      id: pageId,
-      pageNumber: 1,
-      pageSize: template.pageSize || 'A4',
-      orientation: template.orientation ?? 'portrait',
-      elements: template.elements || [],
-      backgroundPdf: template.backgroundPdf,
-    };
-    updateTemplate({
-      ...template,
-      pages: [initialPage],
-      elements: template.elements || [],
-    }, false);
-    setActivePageId(pageId);
+    const migrated = withPages(template);
+    updateTemplate(migrated, false);
+    setActivePageId(migrated.pages![0].id);
   }, [isOpen, template, activePageId, updateTemplate]);
 
   useEffect(() => {
@@ -193,32 +238,56 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
     }));
   }, []);
 
-  const updatePages = useCallback((updatedPages: PdfPage[]) => {
-    const normalizedPages = renumberPages(updatedPages);
-    updateTemplate({
-      ...template,
-      pages: normalizedPages,
-      elements: normalizedPages[0]?.elements || [],
-    });
-  }, [template, updateTemplate, renumberPages]);
-
-  const updateActivePage = useCallback((updates: Partial<PdfPage>) => {
-    if (!activePage) return;
-    const updatedPages = pages.map(page => page.id === activePage.id ? { ...page, ...updates } : page);
-    updatePages(updatedPages);
-  }, [activePage, pages, updatePages]);
-
-  const updateActiveElements = useCallback((updateFn: (elements: PdfElement[]) => PdfElement[]) => {
-    if (!activePage) return;
-    const updatedPages = pages.map(page => {
-      if (page.id !== activePage.id) return page;
+  /**
+   * Rebuilds from the LATEST template (functional update), so several updates in
+   * one event all apply. A function returning its input unchanged is a no-op.
+   */
+  const updatePages = useCallback((
+    update: PdfPage[] | ((prevPages: PdfPage[]) => PdfPage[]),
+    mergeKey?: string,
+  ) => {
+    updateTemplate((prev) => {
+      const prevPages = prev.pages || [];
+      const updatedPages = typeof update === 'function' ? update(prevPages) : update;
+      if (updatedPages === prevPages) return prev;
+      const normalizedPages = renumberPages(updatedPages);
       return {
-        ...page,
-        elements: updateFn(page.elements || []),
+        ...prev,
+        pages: normalizedPages,
+        elements: normalizedPages[0]?.elements || [],
       };
-    });
-    updatePages(updatedPages);
-  }, [activePage, pages, updatePages]);
+    }, true, mergeKey);
+  }, [updateTemplate, renumberPages]);
+
+  /** The page being edited, looked up in the given (latest) page list. */
+  const findActivePage = useCallback((list: PdfPage[]) => (
+    list.find(page => page.id === activePageId) || list[0]
+  ), [activePageId]);
+
+  const updateActivePage = useCallback((updates: Partial<PdfPage>) => {
+    updatePages((prevPages) => {
+      const target = findActivePage(prevPages);
+      if (!target) return prevPages;
+      return prevPages.map(page => page.id === target.id ? { ...page, ...updates } : page);
+    }, mergeKeyFor(`page:${activePageId}`, updates));
+  }, [updatePages, findActivePage, activePageId]);
+
+  const updateActiveElements = useCallback((
+    updateFn: (elements: PdfElement[]) => PdfElement[],
+    mergeKey?: string,
+  ) => {
+    updatePages((prevPages) => {
+      const target = findActivePage(prevPages);
+      if (!target) return prevPages;
+      return prevPages.map(page => {
+        if (page.id !== target.id) return page;
+        return {
+          ...page,
+          elements: updateFn(page.elements || []),
+        };
+      });
+    }, mergeKey);
+  }, [updatePages, findActivePage]);
 
   const handleSave = async () => {
     // Prevent multiple simultaneous saves
@@ -226,34 +295,53 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
       return;
     }
 
+    // Never save while the stored template is not in the editor (loading or failed)
+    if (!isReady) {
+      return;
+    }
+
     if (!templateName.trim()) {
       alert('Please enter a template name');
       return;
     }
 
     setSaving(true);
+    const snapshot = getCurrentTemplate();
     try {
-      if (templateId) {
-        await pdfTemplateService.updateTemplate(templateId, template);
+      // The template's own id: the prop, or the id from this builder's first create —
+      // so a second Save updates that template instead of creating another copy.
+      const existingId = savedTemplateIdRef.current;
+      let stored = snapshot;
+      if (existingId) {
+        await pdfTemplateService.updateTemplate(existingId, snapshot);
       } else {
         const id = await pdfTemplateService.createTemplate({
-          ...template,
+          ...snapshot,
           metadata: {
             author: currentUser?.uid || 'unknown',
             createdAt: new Date().toISOString(),
             updatedAt: new Date().toISOString(),
           },
         });
+        savedTemplateIdRef.current = id;
         const saved = await pdfTemplateService.getTemplate(id);
         if (saved) {
-          updateTemplate(saved, false);
+          stored = withPages(saved);
         }
       }
+      // The saved state is the new floor for undo and the new "no unsaved changes"
+      // point. If something was edited while saving, keep that edit (still unsaved).
+      if (getCurrentTemplate() === snapshot) {
+        baselineRef.current = stored;
+        resetHistory(stored);
+      } else {
+        baselineRef.current = snapshot;
+      }
       // Show success modal instead of closing
       console.log('[PdfTemplateBuilder] Save successful, showing success modal');
       setShowSaveSuccess(true);
       // Call onSave callback but don't let it close the modal
-      onSave?.(template);
+      onSave?.(snapshot);
     } catch (error) {
       console.error('Failed to save template:', error);
       alert('Failed to save template');
@@ -262,6 +350,21 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
     }
   };
 
+  /** True when the template differs from the last loaded or saved one. */
+  const hasUnsavedChanges = useCallback(() => {
+    const current = getCurrentTemplate();
+    const baseline = baselineRef.current;
+    if (!baseline || current === baseline) return false;
+    return JSON.stringify(current) !== JSON.stringify(baseline);
+  }, [getCurrentTemplate]);
+
+  const handleClose = useCallback(() => {
+    if (isReady && hasUnsavedChanges() && !window.confirm(UNSAVED_CHANGES_MESSAGE)) {
+      return;
+    }
+    onClose();
+  }, [isReady, hasUnsavedChanges, onClose]);
+
   const clonePageElements = useCallback((elements: PdfElement[]) => {
     return elements.map((el) => ({
       ...el,
@@ -453,10 +556,14 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
     }));
   }, [updateActiveElements]);
 
-  const handleElementResize = useCallback((elementId: string, width: number, height: number) => {
-    updateActiveElements((elements) => elements.map(el =>
-      el.id === elementId ? { ...el, width, height } : el
-    ));
+  // Size and (for left/top handles) position in ONE update
+  const handleElementResize = useCallback((elementId: string, width: number, height: number, x?: number, y?: number) => {
+    updateActiveElements((elements) => elements.map(el => {
+      if (el.id !== elementId) return el;
+      return x !== undefined && y !== undefined
+        ? { ...el, width, height, x, y }
+        : { ...el, width, height };
+    }));
   }, [updateActiveElements]);
 
   const handleElementAdd = useCallback((type: PdfElementType | PdfElement | ComponentDefinition) => {
@@ -555,9 +662,14 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
       return;
     }
 
-    updateActiveElements(() => updatedElements);
+    // Typing in one Properties field is one undo step
+    updateActiveElements(() => updatedElements, mergeKeyFor(`elements:${selectedElementIds.join(',')}`, updates));
   }, [selectedElementIds, activeElements, updateActiveElements]);
 
+  const handleTemplateFieldsUpdate = useCallback((updates: Partial<PdfTemplate>) => {
+    updateTemplate((prev) => ({ ...prev, ...updates }), true, mergeKeyFor('template', updates));
+  }, [updateTemplate]);
+
   // Copy/Paste/Duplicate handlers
   const handleCopy = useCallback(() => {
     const selectedElements = activeElements.filter(el => selectedElementIds.includes(el.id));
@@ -588,8 +700,11 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
     if (!isOpen) return;
 
     const handleKeyDown = (e: KeyboardEvent) => {
-      // Don't trigger shortcuts when typing in inputs
-      if (isInputFocusedRef.current) return;
+      // Nothing to edit until the template has loaded
+      if (!isReady) return;
+      // Don't trigger shortcuts when typing in ANY field (name, Properties panel,
+      // Data Source browser, ...): the field's own undo/copy/paste/select-all work.
+      if (isTypingInField()) return;
 
       const isCtrl = e.ctrlKey || e.metaKey;
 
@@ -625,7 +740,14 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
 
     window.addEventListener('keydown', handleKeyDown);
     return () => window.removeEventListener('keydown', handleKeyDown);
-  }, [isOpen, undo, redo, handleCopy, handlePaste, handleDuplicate, activeElements]);
+  }, [isOpen, isReady, undo, redo, handleCopy, handlePaste, handleDuplicate, activeElements]);
+
+  // A mouse-up always closes the current undo step (backs up the canvas's own drag/resize end).
+  useEffect(() => {
+    if (!isOpen) return;
+    window.addEventListener('mouseup', endGroup);
+    return () => window.removeEventListener('mouseup', endGroup);
+  }, [isOpen, endGroup]);
 
   const handleCounterDragStart = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
     if (e.button !== 0) return;
@@ -689,7 +811,12 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
       className="fixed inset-0 z-50 overflow-hidden"
       style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Roboto", sans-serif', backgroundColor: '#1a1a1a' }}
     >
-      <div className="w-full h-full flex flex-col overflow-hidden" style={{ backgroundColor: '#1a1a1a' }}>
+      <div
+        className="w-full h-full flex flex-col overflow-hidden"
+        style={{ backgroundColor: '#1a1a1a' }}
+        // Not editable (no clicks, no keyboard focus) until the template has loaded
+        {...(!isReady ? { inert: '', 'aria-hidden': true } : {})}
+      >
         {/* ── Top Toolbar ── */}
         <div
           className="flex items-center flex-shrink-0 px-3 gap-1"
@@ -700,9 +827,7 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
             type="text"
             placeholder="Untitled Template"
             value={templateName}
-            onChange={(e) => updateTemplate({ ...template, name: e.target.value || '' })}
-            onFocus={() => isInputFocusedRef.current = true}
-            onBlur={() => isInputFocusedRef.current = false}
+            onChange={(e) => handleTemplateFieldsUpdate({ name: e.target.value || '' })}
             className="text-sm font-semibold bg-transparent border-none outline-none px-2 py-1 rounded flex-shrink-0 min-w-0 max-w-[180px] hover:bg-gray-100 focus:bg-gray-50 transition-colors"
             style={{ color: '#111827', fontFamily: 'inherit' }}
           />
@@ -802,10 +927,10 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
               <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
               <span>Scan</span>
             </button>
-            <Button variant="primary" size="sm" loading={saving} disabled={saving || !templateName.trim()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleSave(); }}>
+            <Button variant="primary" size="sm" loading={saving} disabled={saving || !isReady || !templateName.trim()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleSave(); }}>
               Save
             </Button>
-            <button type="button" onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded text-xl leading-none hover:bg-gray-100 transition-colors" style={{ color: '#6b7280' }} title="Close">
+            <button type="button" onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded text-xl leading-none hover:bg-gray-100 transition-colors" style={{ color: '#6b7280' }} title="Close">
               ×
             </button>
           </div>
@@ -1046,6 +1171,9 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
               onElementsMove={handleElementsMove}
               onElementResize={handleElementResize}
               onElementDelete={handleElementDelete}
+              onSelectedElementsDelete={handleSelectedElementsDelete}
+              onInteractionStart={beginGroup}
+              onInteractionEnd={endGroup}
               onZoomChange={(newZoom) => setZoom(Math.min(3, Math.max(0.25, newZoom)))}
             />
 
@@ -1124,7 +1252,7 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
                   template={template}
                   page={activePage}
                   onUpdate={handleElementUpdate}
-                  onTemplateUpdate={(updates) => updateTemplate({ ...template, ...updates })}
+                  onTemplateUpdate={handleTemplateFieldsUpdate}
                   onPageUpdate={(updates) => updateActivePage(updates)}
                   onDelete={handleSelectedElementsDelete}
                 />
@@ -1133,6 +1261,29 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
           </div>
         </div>
       </div>
+
+      {/* Loading / load-failed cover: nothing can be edited or saved underneath */}
+      {!isReady && (
+        <div
+          className="absolute inset-0 flex items-center justify-center"
+          style={{ zIndex: 60, backgroundColor: 'rgba(26,26,26,0.85)' }}
+        >
+          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 px-6 py-6 text-center">
+            {loadState === 'loading' ? (
+              <p role="status" className="text-sm font-medium text-gray-700">Loading template…</p>
+            ) : (
+              <div role="alert">
+                <p className="text-base font-semibold text-red-700 mb-2">This template could not be loaded.</p>
+                <p className="text-sm text-gray-700 mb-2 break-words">{loadError}</p>
+                <p className="text-sm text-gray-600">Nothing can be edited or saved. Close and try again.</p>
+              </div>
+            )}
+            <div className="mt-5 flex justify-center">
+              <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
+            </div>
+          </div>
+        </div>
+      )}
     </div>
 
     {/* Save Success Modal */}
diff --git a/src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx b/src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx
index a361202..dffe0d5 100644
--- a/src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx
+++ b/src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx
@@ -19,14 +19,36 @@ export interface PdfTemplateBuilderCanvasProps {
   onElementMove?: (elementId: string, x: number, y: number) => void;
   /** Batched move for multi-element drag — called instead of onElementMove when >1 element is selected */
   onElementsMove?: (updates: Array<{ elementId: string; x: number; y: number }>) => void;
-  onElementResize?: (elementId: string, width: number, height: number) => void;
+  /** x/y are passed when the resize also moves the element (left or top handles) — one call, one update. */
+  onElementResize?: (elementId: string, width: number, height: number, x?: number, y?: number) => void;
   onElementAdd?: (element: PdfElement) => void;
   onElementDelete?: (elementId: string) => void;
+  /** Delete key: removes every selected element in one update. Falls back to onElementDelete per id. */
+  onSelectedElementsDelete?: () => void;
+  /** A drag or resize starts / ends — the parent groups the changes in between into one undo step. */
+  onInteractionStart?: () => void;
+  onInteractionEnd?: () => void;
   onBackgroundPdfChange?: (pdfUrl: string | null) => void;
   /** Called when the user Ctrl+Scrolls over the canvas so the parent can update zoom state */
   onZoomChange?: (zoom: number) => void;
 }
 
+/**
+ * True while focus is in a field the user types in (input, textarea, select,
+ * contenteditable). Builder keyboard shortcuts do nothing then, so the field's
+ * own undo / copy / paste / select-all / delete work as normal.
+ */
+export function isTypingInField(): boolean {
+  const activeElement = document.activeElement;
+  return !!activeElement && (
+    activeElement.tagName === 'INPUT' ||
+    activeElement.tagName === 'TEXTAREA' ||
+    activeElement.tagName === 'SELECT' ||
+    activeElement.getAttribute('contenteditable') === 'true' ||
+    activeElement.closest('input, textarea, select, [contenteditable="true"]') !== null
+  );
+}
+
 /**
  * Get page dimensions in pixels (at 72 DPI). For landscape, width and height are swapped.
  */
@@ -60,6 +82,9 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
   onElementResize,
   onElementAdd,
   onElementDelete,
+  onSelectedElementsDelete,
+  onInteractionStart,
+  onInteractionEnd,
   onBackgroundPdfChange,
   onZoomChange,
 }) => {
@@ -68,6 +93,7 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
   const onElementMoveRef = useRef(onElementMove);
   const onElementsMoveRef = useRef(onElementsMove);
   const onElementResizeRef = useRef(onElementResize);
+  const onInteractionEndRef = useRef(onInteractionEnd);
   // Keep zoom and onZoomChange in refs so the wheel handler is never stale
   const zoomRef = useRef(zoom);
   const onZoomChangeRef = useRef(onZoomChange);
@@ -77,7 +103,8 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
     onElementMoveRef.current = onElementMove;
     onElementsMoveRef.current = onElementsMove;
     onElementResizeRef.current = onElementResize;
-  }, [onElementMove, onElementsMove, onElementResize]);
+    onInteractionEndRef.current = onInteractionEnd;
+  }, [onElementMove, onElementsMove, onElementResize, onInteractionEnd]);
 
   useEffect(() => { zoomRef.current = zoom; }, [zoom]);
   useEffect(() => { onZoomChangeRef.current = onZoomChange; }, [onZoomChange]);
@@ -162,6 +189,7 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
     }
 
     // Store offset from mouse to element position (in canvas coordinates)
+    onInteractionStart?.();
     setIsDragging(true);
     setDragStart({ x: mouseXCanvas - elementX, y: mouseYCanvas - elementY });
     setDraggedElement(elementId);
@@ -188,7 +216,7 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
     } else {
       setMultiDragData(null);
     }
-  }, [elements, zoom, selectedElementIds]);
+  }, [elements, zoom, selectedElementIds, onInteractionStart]);
 
   // Handle mouse move for dragging (single or multi-element)
   useEffect(() => {
@@ -265,6 +293,7 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
       setDragStart(null);
       setDraggedElement(null);
       setMultiDragData(null);
+      onInteractionEndRef.current?.();
     };
 
     window.addEventListener('mousemove', handleMouseMove);
@@ -286,6 +315,7 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
     const currentWidth = element.width || (element.type === 'text' ? 150 : 200);
     const currentHeight = element.height || (element.type === 'text' ? 30 : 100);
 
+    onInteractionStart?.();
     setIsResizing(true);
     setResizeStart({ 
       x: e.clientX, 
@@ -297,7 +327,7 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
       handle: handle
     });
     setResizedElement(elementId);
-  }, [elements]);
+  }, [elements, onInteractionStart]);
 
   useEffect(() => {
     if (!isResizing || !resizeStart || !resizedElement) return;
@@ -333,11 +363,10 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
       }
 
       // Update element position and size
-      // When resizing from left/top, we need to update both position and size
+      // When resizing from left/top, size AND position change in ONE call: two separate
+      // calls would each rebuild from the same template and the second would undo the first.
       if (newX !== resizeStart.elementX || newY !== resizeStart.elementY) {
-        // Position changed - resize first, then move (React will batch these)
-        onElementResizeRef.current?.(resizedElement, newWidth, newHeight);
-        onElementMoveRef.current?.(resizedElement, newX, newY);
+        onElementResizeRef.current?.(resizedElement, newWidth, newHeight, newX, newY);
       } else {
         // Only resize (position unchanged - resizing from right/bottom)
         onElementResizeRef.current?.(resizedElement, newWidth, newHeight);
@@ -348,6 +377,7 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
       setIsResizing(false);
       setResizeStart(null);
       setResizedElement(null);
+      onInteractionEndRef.current?.();
     };
 
     window.addEventListener('mousemove', handleMouseMove);
@@ -382,26 +412,22 @@ export const PdfTemplateBuilderCanvas: React.FC<PdfTemplateBuilderCanvasProps> =
   useEffect(() => {
     const handleKeyDown = (e: KeyboardEvent) => {
       if (e.key === 'Delete' || e.key === 'Backspace') {
-        // Check if user is typing in an input field, textarea, or contenteditable element
-        const activeElement = document.activeElement;
-        const isInputFocused = activeElement && (
-          activeElement.tagName === 'INPUT' ||
-          activeElement.tagName === 'TEXTAREA' ||
-          activeElement.getAttribute('contenteditable') === 'true' ||
-          activeElement.closest('input, textarea, [contenteditable="true"]') !== null
-        );
-
         // Only delete element if NOT typing in an input field
-        if (!isInputFocused && selectedElementIds.length > 0 && !isDragging && !isResizing) {
+        if (!isTypingInField() && selectedElementIds.length > 0 && !isDragging && !isResizing) {
           e.preventDefault();
-          selectedElementIds.forEach(id => onElementDelete?.(id));
+          if (onSelectedElementsDelete) {
+            // One update for all selected elements
+            onSelectedElementsDelete();
+          } else {
+            selectedElementIds.forEach(id => onElementDelete?.(id));
+          }
         }
       }
     };
 
     window.addEventListener('keydown', handleKeyDown);
     return () => window.removeEventListener('keydown', handleKeyDown);
-  }, [selectedElementIds, isDragging, isResizing, onElementDelete]);
+  }, [selectedElementIds, isDragging, isResizing, onElementDelete, onSelectedElementsDelete]);
 
   const CANVAS_PADDING = 48;
   const scaledW = pageDimensions.width * zoom;
diff --git a/src/modules/pdf-template-builder/hooks/useClipboard.ts b/src/modules/pdf-template-builder/hooks/useClipboard.ts
index d53ad59..a10750a 100644
--- a/src/modules/pdf-template-builder/hooks/useClipboard.ts
+++ b/src/modules/pdf-template-builder/hooks/useClipboard.ts
@@ -4,7 +4,29 @@
  */
 
 import { useState, useCallback } from 'react';
-import type { PdfElement } from '../types';
+import type { PdfElement, LineElement } from '../types';
+
+/**
+ * Clone with a new id, shifted by `offset`. A line is drawn from x1/y1/x2/y2,
+ * so those move by the same amount as x/y (only where they are set).
+ */
+function offsetClone(el: PdfElement, offset: number): PdfElement {
+  const clone = {
+    ...el,
+    id: `${el.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
+    x: el.x + offset,
+    y: el.y + offset,
+  };
+  if (el.type !== 'line') return clone;
+  const line = el as LineElement;
+  return {
+    ...clone,
+    ...(typeof line.x1 === 'number' ? { x1: line.x1 + offset } : {}),
+    ...(typeof line.y1 === 'number' ? { y1: line.y1 + offset } : {}),
+    ...(typeof line.x2 === 'number' ? { x2: line.x2 + offset } : {}),
+    ...(typeof line.y2 === 'number' ? { y2: line.y2 + offset } : {}),
+  } as PdfElement;
+}
 
 export function useClipboard() {
   const [clipboard, setClipboard] = useState<PdfElement[]>([]);
@@ -12,14 +34,8 @@ export function useClipboard() {
   const copy = useCallback((elements: PdfElement[]) => {
     if (elements.length === 0) return false;
     
-    // Deep clone elements with new IDs
-    const copied = elements.map((el) => ({
-      ...el,
-      id: `${el.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
-      // Offset position slightly for paste
-      x: el.x + 10,
-      y: el.y + 10,
-    }));
+    // Clone elements with new IDs, offset slightly for paste
+    const copied = elements.map((el) => offsetClone(el, 10));
     
     setClipboard(copied);
     return true;
@@ -28,7 +44,7 @@ export function useClipboard() {
   const paste = useCallback(() => {
     if (clipboard.length === 0) return null;
     
-    // Return cloned clipboard items with new IDs
+    // Return cloned clipboard items with new IDs (copy already offset them)
     return clipboard.map((el) => ({
       ...el,
       id: `${el.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
@@ -39,12 +55,7 @@ export function useClipboard() {
     if (elements.length === 0) return null;
     
     // Create duplicates with offset positions
-    return elements.map((el) => ({
-      ...el,
-      id: `${el.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
-      x: el.x + 20,
-      y: el.y + 20,
-    }));
+    return elements.map((el) => offsetClone(el, 20));
   }, []);
 
   const hasClipboard = clipboard.length > 0;
diff --git a/src/modules/pdf-template-builder/hooks/useUndoRedo.ts b/src/modules/pdf-template-builder/hooks/useUndoRedo.ts
index 92d1bdc..4a8f77f 100644
--- a/src/modules/pdf-template-builder/hooks/useUndoRedo.ts
+++ b/src/modules/pdf-template-builder/hooks/useUndoRedo.ts
@@ -1,6 +1,15 @@
 /**
  * Undo/Redo Hook
  * Manages action history for undo/redo functionality
+ *
+ * Phase 48A:
+ * - The current template, the history and the index live in refs, so every call
+ *   reads the latest state — also several calls made in one event.
+ * - `updateTemplate` accepts a function of the previous template.
+ * - `resetHistory(t)` makes `t` the only entry: undo can never go back past it.
+ * - Continuous changes are ONE step: everything between `beginGroup()` and
+ *   `endGroup()` (a drag or a resize), and repeated changes that pass the same
+ *   `mergeKey` less than GROUP_WINDOW_MS apart (typing in one field).
  */
 
 import { useState, useCallback, useRef } from 'react';
@@ -11,81 +20,116 @@ export interface HistoryState {
   timestamp: number;
 }
 
+export type TemplateUpdate = PdfTemplate | ((prev: PdfTemplate) => PdfTemplate);
+
 const MAX_HISTORY = 50; // Maximum number of undo steps
 
+/** Changes with the same merge key closer together than this are one undo step. */
+export const GROUP_WINDOW_MS = 500;
+
 export function useUndoRedo(initialTemplate: PdfTemplate) {
   const [template, setTemplate] = useState<PdfTemplate>(initialTemplate);
-  const [history, setHistory] = useState<HistoryState[]>([{ template: initialTemplate, timestamp: Date.now() }]);
-  const [historyIndex, setHistoryIndex] = useState(0);
-  const isUndoRedoRef = useRef(false);
+  const templateRef = useRef<PdfTemplate>(initialTemplate);
+  const historyRef = useRef<HistoryState[]>([{ template: initialTemplate, timestamp: Date.now() }]);
+  const indexRef = useRef(0);
+  /** The step that further changes merge into; null = the next change starts a new step. */
+  const openStepRef = useRef<{ key: string | null; at: number } | null>(null);
+  /** True between beginGroup() and endGroup(). */
+  const gestureRef = useRef(false);
+  // Re-render when only the history moved (canUndo / canRedo are read from refs).
+  const [, setVersion] = useState(0);
+
+  const show = useCallback((next: PdfTemplate) => {
+    templateRef.current = next;
+    setTemplate(next);
+    setVersion((v) => v + 1);
+  }, []);
+
+  const updateTemplate = useCallback((update: TemplateUpdate, addToHistory = true, mergeKey?: string) => {
+    const next = typeof update === 'function' ? update(templateRef.current) : update;
+    if (next === templateRef.current) return;
 
-  const updateTemplate = useCallback((newTemplate: PdfTemplate, addToHistory = true) => {
-    setTemplate(newTemplate);
+    templateRef.current = next;
+    setTemplate(next);
 
-    if (!addToHistory || isUndoRedoRef.current) {
+    const history = historyRef.current;
+    const index = indexRef.current;
+    const now = Date.now();
+    const entry: HistoryState = { template: next, timestamp: now };
+
+    if (!addToHistory) {
+      // No new step: the current step now holds what is on screen.
+      historyRef.current = [...history.slice(0, index), entry, ...history.slice(index + 1)];
       return;
     }
 
-    setHistory((prev) => {
-      // Remove any history after current index (when undoing and then making new changes)
-      const newHistory = prev.slice(0, historyIndex + 1);
-      
-      // Add new state
-      const updated = [
-        ...newHistory,
-        { template: newTemplate, timestamp: Date.now() }
-      ];
+    const open = openStepRef.current;
+    const merge = open !== null && (
+      gestureRef.current ||
+      (mergeKey !== undefined && open.key === mergeKey && now - open.at < GROUP_WINDOW_MS)
+    );
 
+    if (merge) {
+      // The open step is always the last entry (it was pushed by this group).
+      historyRef.current = [...history.slice(0, index), entry];
+    } else {
+      // Remove any history after current index (when undoing and then making new changes)
+      let updated = [...history.slice(0, index + 1), entry];
       // Limit history size
       if (updated.length > MAX_HISTORY) {
-        return updated.slice(-MAX_HISTORY);
+        updated = updated.slice(-MAX_HISTORY);
       }
-
-      return updated;
-    });
-
-    setHistoryIndex((prev) => {
-      const newIndex = prev + 1;
-      const maxIndex = Math.min(history.length, MAX_HISTORY - 1);
-      return Math.min(newIndex, maxIndex);
-    });
-  }, [historyIndex, history.length]);
+      historyRef.current = updated;
+      indexRef.current = updated.length - 1;
+    }
+    openStepRef.current = { key: mergeKey ?? null, at: now };
+  }, []);
 
   const undo = useCallback(() => {
-    if (historyIndex > 0) {
-      isUndoRedoRef.current = true;
-      const newIndex = historyIndex - 1;
-      setHistoryIndex(newIndex);
-      setTemplate(history[newIndex].template);
-      setTimeout(() => {
-        isUndoRedoRef.current = false;
-      }, 0);
-      return true;
-    }
-    return false;
-  }, [historyIndex, history]);
+    openStepRef.current = null;
+    if (indexRef.current === 0) return false;
+    indexRef.current -= 1;
+    show(historyRef.current[indexRef.current].template);
+    return true;
+  }, [show]);
 
   const redo = useCallback(() => {
-    if (historyIndex < history.length - 1) {
-      isUndoRedoRef.current = true;
-      const newIndex = historyIndex + 1;
-      setHistoryIndex(newIndex);
-      setTemplate(history[newIndex].template);
-      setTimeout(() => {
-        isUndoRedoRef.current = false;
-      }, 0);
-      return true;
-    }
-    return false;
-  }, [historyIndex, history]);
+    openStepRef.current = null;
+    if (indexRef.current >= historyRef.current.length - 1) return false;
+    indexRef.current += 1;
+    show(historyRef.current[indexRef.current].template);
+    return true;
+  }, [show]);
 
-  const canUndo = historyIndex > 0;
-  const canRedo = historyIndex < history.length - 1;
+  /** Make `t` the current template and the ONLY history entry (after a load or a save). */
+  const resetHistory = useCallback((t: PdfTemplate) => {
+    historyRef.current = [{ template: t, timestamp: Date.now() }];
+    indexRef.current = 0;
+    openStepRef.current = null;
+    show(t);
+  }, [show]);
 
   const clearHistory = useCallback(() => {
-    setHistory([{ template, timestamp: Date.now() }]);
-    setHistoryIndex(0);
-  }, [template]);
+    resetHistory(templateRef.current);
+  }, [resetHistory]);
+
+  /** Start a continuous change (drag/resize): every change until endGroup() is one step. */
+  const beginGroup = useCallback(() => {
+    gestureRef.current = true;
+    openStepRef.current = null;
+  }, []);
+
+  /** Close the current step; the next change starts a new one. */
+  const endGroup = useCallback(() => {
+    gestureRef.current = false;
+    openStepRef.current = null;
+  }, []);
+
+  /** The latest template, including changes not yet rendered. */
+  const getCurrentTemplate = useCallback(() => templateRef.current, []);
+
+  const canUndo = indexRef.current > 0;
+  const canRedo = indexRef.current < historyRef.current.length - 1;
 
   return {
     template,
@@ -95,5 +139,9 @@ export function useUndoRedo(initialTemplate: PdfTemplate) {
     canUndo,
     canRedo,
     clearHistory,
+    resetHistory,
+    beginGroup,
+    endGroup,
+    getCurrentTemplate,
   };
 }
````

New test files (untracked; full content is in the tree):
- `src/modules/pdf-template-builder/hooks/__tests__/useUndoRedo.test.ts`
- `src/modules/pdf-template-builder/hooks/__tests__/useClipboard.test.ts`
- `src/modules/pdf-template-builder/components/__tests__/PdfTemplateBuilderCanvas.test.tsx`
- `src/components/__tests__/PdfTemplateBuilderModal.test.tsx`
