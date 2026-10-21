# Phase 48A — PDF template builder: edits are never lost or overwritten

## Model and effort
**Claude Opus 5.5 · Effort: High**
Editor behaviour only. The failure mode is a saved certificate layout overwritten by a
blank or wrong version. STOP if a change would alter what a template looks like when
saved, or how any PDF renders.

## Context for a fresh session
PDF + Recorder audit, 2026-10-06/07. The owner chose this order:
- Stage 1: the PDF parts that do NOT touch the Recorder (this phase is the first);
- Stage 2: the Recorder;
- Stage 3: the certificate-from-record seam.

**SEAM FREEZE (whole of Stage 1).** Do not change any of these:
- `pdfTemplateRenderer.renderTemplateWithContext`, `pdfDataResolver.validateTemplate`;
- `RecordTableElement` (`sections`, `columns`);
- `pdfTemplateService.getAllTemplates` / `updateTemplate` signatures;
- `TemplateBasedRecordPdfGenerator` props;
- `src/services/pdf-renderers/renderRecordTable.ts`;
- `src/services/recordTemplatePrintService.ts`, `src/services/templateIdRename.ts`.

Verified facts (read 2026-10-07 at commit 53d04b2; locate by CONTENT, report actual lines):
1. `src/modules/pdf-template-builder/hooks/useUndoRedo.ts`:
   - History starts with the `initialTemplate` passed at mount (:16-19).
   - `updateTemplate(t, false)` sets the template without adding history (:22-27).
   - `clearHistory` (:85-88) exists, but nothing calls it.
   - `updateTemplate` reads `historyIndex` / `history.length` from its closure (:31, :47-52).
   - MAX_HISTORY 50 (:14).
2. `src/components/PdfTemplateBuilderModal.tsx`:
   - Load effect (~:84-135): loads an existing template with `updateTemplate(loaded, false)`
     (~:105), so the history baseline stays the blank starter. Undo after one edit
     therefore restores a blank, unnamed page, and Save then overwrites the stored
     template with it.
   - A load error is only logged; the canvas stays a blank, editable, saveable page
     (~:107-110).
   - Edits made before the load arrives are overwritten.
   - `updatePages` (~:196-203) rebuilds from the `template` in its closure.
   - `handleSave` (~:236-262) branches on the PROP `templateId`. After a first create it
     only updates local state, so each later Save creates another copy.
     `PdfTemplateManagerModal` keeps the builder open after saving (~:246-252).
   - Keyboard shortcuts (~:587-626) on `window` skip only when `isInputFocusedRef` is set.
     Only the template-name input sets it (~:704-705). Ctrl+Z/Y/C/V/D/A typed in the
     Properties panel, the Data Source browser or any other input act on the template.
   - The close button (~:808) calls `onClose` directly; there is no unsaved-changes check.
     All four callers mount the builder only while it is open:
     PdfTemplateManagerModal :242, TemplateBasedPdfPreviewModal :486,
     TemplateBasedRecordPdfGenerator :129, TemplateBasedDocumentsPdfGenerator :114.
   - Element handlers: move ~:396, resize ~:456, delete ~:508, multi-delete ~:513.
3. `src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx`:
   - Resizing from the left or top edge (handles nw, n, ne, w, sw) calls
     `onElementResize` then `onElementMove` in the same event (~:336-339). Both rebuild
     from the same stale template, so the move overwrites the new size. Only the e, s
     and se handles work.
   - The Delete key calls `onElementDelete(id)` once per selected id (~:397). Each call
     filters the same stale list, so only one element is deleted. The panel's Delete
     button uses `handleSelectedElementsDelete` and works.
4. Every mousemove of a drag or resize, and every keystroke in the panel, adds a history
   step. One drag fills the 50-step history.
5. `hooks/useClipboard.ts` offsets x/y on copy, paste and duplicate (:16-22, :42-47) but
   not a line's x1/y1/x2/y2. The canvas and renderer draw lines from those, so a copied
   line sits exactly on the original.
6. There are no tests for useUndoRedo, useClipboard, the builder modal or the canvas.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_48A_PROMPT_TEMPLATE_BUILDER_EDIT_SAFETY.md — this file
  - src/components/PdfTemplateBuilderModal.tsx (whole)
  - src/modules/pdf-template-builder/hooks/useUndoRedo.ts, useClipboard.ts
  - src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx (resize, drag, Delete key)

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. A cloud/web session or a fresh clone from GitHub is
the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git log --oneline -1` does not start with 53d04b2
  - docs/completed/PHASE_47B_RESULT.md is missing
NEVER suggest, ask for or run: commit, push, pull, clone, stash, checkout/switch of a
branch, `git rm`, or moving the work to a cloud/remote session. The owner commits
himself.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`, `npm run build`. Expected 105 files / 2167 tests, all clean.
Else STOP.

## Task 2 — History that cannot erase a template
useUndoRedo:
  - Add a way to RESET the history to a given template as its only entry. Use it when
    an existing template finishes loading, and after a successful save. Undo can then
    never go back past the loaded or saved state.
  - Make updateTemplate safe against stale closures: functional updates, or refs for
    history and index.
  - Group continuous changes into ONE history step: a whole drag, a whole resize, and
    typing in one panel field (e.g. a step closes 500 ms after the last change, or on
    mouse-up). Undo after a drag returns to where the drag started.
Builder load:
  - Show a "Loading template…" state. Disable editing and Save until the load finishes.
  - If the load fails, show the error and keep Save disabled. A blank page must never
    be saveable over an existing template id.

## Task 3 — Save creates once, then updates
handleSave uses the template's own id (the prop, or the id returned by the first create).
After a first create, later saves update that same template.

## Task 4 — Unsaved-changes warning
Track "dirty" against the last loaded or saved template. Closing with unsaved changes
asks: "You have unsaved changes to this template. Close without saving?" Cancel keeps
the builder open. A clean close asks nothing.

## Task 5 — Shortcuts never act while typing
The window shortcuts (undo, redo, copy, paste, duplicate, select-all) do nothing while
focus is in any input, textarea, select or contenteditable, anywhere in the builder.
Use the same test the canvas Delete key already uses (fact 3); do not rely on per-input
focus flags. In those fields the browser's own undo/copy/paste/select-all work as normal.

## Task 6 — Resize and multi-delete
  - Resizing from any of the 8 handles changes size and position in ONE update. Add a
    combined handler or apply both changes to the same element in one call.
  - The Delete key removes ALL selected elements in one update (reuse
    handleSelectedElementsDelete).

## Task 7 — Copied lines
useClipboard: copy, paste and duplicate also offset x1/y1/x2/y2 of line elements by the
same amount as x/y.

## Task 8 — Proof
NEW tests (no existing test modified):
  - useUndoRedo: undo after load + one edit returns to the loaded template, never the
    blank; a grouped drag is one step; reset clears redo.
  - useClipboard: a pasted line is offset.
  - Builder modal (mock pdfTemplateService and other services the way existing
    component tests do):
    - open an existing template, edit, undo -> loaded content, not blank;
    - Save twice on a new template -> createTemplate once, then updateTemplate;
    - close dirty -> confirm shown, Cancel keeps it open;
    - Ctrl+Z in a panel input does not undo the template;
    - failed load -> Save disabled.
  - Canvas: a left-edge resize gives the new width AND x; Delete with two selected
    removes both.
Run `npm test`, `npx tsc --noEmit`, `npm run build`. All clean.
If the dev server runs, open Settings -> PDF Templates -> edit a template and check
undo, a left-edge resize and multi-delete in the browser. Do NOT save over a real
template: use a new throwaway template, then delete it. Report.

## Task 9 — Report
docs/PHASE_48A_RESULT.md:
  - pre-work;
  - full diff;
  - test counts before/after, and the build;
  - the browser check;
  - anything in this prompt that proved wrong;
  - owner deploy: hosting only, then reload LIMS tabs;
  - owner checks:
    (a) open a saved template, move something, Ctrl+Z, Ctrl+Z again -> back to the
        saved layout, never a blank page;
    (b) new template: Save, change something, Save -> one template in the list;
    (c) change something and press × -> a warning appears;
    (d) type in a property field and press Ctrl+Z / Ctrl+A -> they act on the text only;
    (e) resize from the left and top edges -> the size changes;
    (f) select 3 elements, press Delete -> all 3 go;
    (g) copy and paste a line -> the copy is offset.

## Constraints
  - Touch ONLY: PdfTemplateBuilderModal.tsx, PdfTemplateBuilderCanvas.tsx,
    hooks/useUndoRedo.ts, hooks/useClipboard.ts, new test files,
    docs/PHASE_48A_RESULT.md.
  - SEAM FREEZE above. No change to the renderer, element types or their saved fields,
    ElementPropertiesPanel, pdfTemplateService, rules or data.
  - Do NOT add dependencies. Do NOT modify existing tests.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_48A_RESULT.md` shows tests, tsc and the build clean, and only the listed
   files changed.
2. After the hosting deploy: checks a–g pass.
