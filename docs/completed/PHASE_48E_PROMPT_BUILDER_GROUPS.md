# Phase 48E — Template builder: group elements

## Model and effort
**Claude Opus 5.5 · Effort: High**
The work is editor behaviour over settled code with tests: selection, drag, the clipboard
and the Layers list. The silent failure is a group that looks right on screen but saves or
copies wrong. Then a template loses elements, or a pasted copy stays tied to the original.
STOP if any change would alter how a PDF renders, or what a saved template contains
beyond the two new optional fields.

## Context for a fresh session
Previous: `docs/completed/PHASE_48D_RESULT.md` (Add panel, readable Layers, `layerName`).
48A–48D are closed and passed the owner's browser checks. They are uncommitted in the
tree.

**SEAM FREEZE (whole of Stage 1).** Do not change any of these:
- `pdfTemplateRenderer.renderTemplateWithContext`, `pdfDataResolver.validateTemplate`;
- `RecordTableElement`;
- `pdfTemplateService.getAllTemplates` / `updateTemplate` signatures;
- `TemplateBasedRecordPdfGenerator` props;
- `renderRecordTable.ts`, `recordTemplatePrintService.ts`, `templateIdRename.ts`.

**Owner decisions (2026-10-07):**
- G1. Several elements can be joined into one group, which moves, copies and deletes as
  one.
- G2. A single click on any member selects the whole group. A double-click on a member
  enters the group and selects only that member, so it can be edited alone. Clicking
  outside the group leaves it.
- G3. Groups show in Layers as a folder with the members under it. The group can be
  renamed by double-clicking the folder row, the same way as a layer (48D).

Verified facts (read 2026-10-07 at the 48D state; locate by CONTENT, report actual lines):
1. `src/components/PdfTemplateBuilderModal.tsx`
   - `handleElementSelect` (:429-445): plain click → `[id]`; multi (Ctrl/Shift) toggles
     the id.
   - `handleLayerClick` (:454-…): plain click, Ctrl toggle, Shift range over
     `activeElements`.
   - `handleSelectedElementsDelete` (:657-661) deletes the selected ids in one update.
   - `handleCopy` / `handlePaste` / `handleDuplicate` (:711-733) go through
     `useClipboard`.
   - Window shortcuts (~:740-776): Ctrl+Z/Y/C/V/D/A. They skip when `isTypingInField()`
     (48A).
   - The 48D Layers block renders rows by `layerDisplayName`, with double-click rename
     (`handleLayerRename`), a filter box, and the header "Layers (N)".
   - `clonePageElements` (~:370) clones elements for "Duplicate page".
2. `src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx`
   - Every element has `onClick` → `handleElementClick` (:132-138), which selects on
     CLICK, i.e. after mouse-up. It also has `onMouseDown` → `handleElementDragStart`
     (:155-216).
   - A drag moves all selected elements only when the pressed element is ALREADY in a
     multi-selection (:196-215). Otherwise it moves just the pressed element.
   - So today, pressing an unselected element and dragging moves it alone.
3. `hooks/useClipboard.ts`: copy, paste and duplicate clone with `{ ...el }` plus new
   ids and offsets (48A `offsetClone`). Any group field would be copied unchanged, so
   copies would join the ORIGINAL group.
4. `types.ts`: `PdfElement` (:38-58) has `layerName?` (48D) and an index signature.
   Neither the renderer nor pdfDataResolver reads element fields generically (48D
   grep), so they ignore new optional fields.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_48E_PROMPT_BUILDER_GROUPS.md — this file
  - docs/completed/PHASE_48D_RESULT.md — what 48D changed in the builder
  - src/components/PdfTemplateBuilderModal.tsx: selection, delete, clipboard and
    shortcut handlers, clonePageElements, and the Layers block (anchors in fact 1)
  - src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx: :120-300
    and the element wrappers (onClick/onMouseDown) in the render
  - src/modules/pdf-template-builder/hooks/useClipboard.ts (whole)
  - src/modules/pdf-template-builder/types.ts :38-60

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. A cloud/web session or a fresh clone from GitHub is
the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails (HEAD may be 53d04b2 or a later
    commit by the owner; either is fine)
  - docs/completed/PHASE_48D_RESULT.md is missing
  - src/modules/pdf-template-builder/layerNames.ts is missing
NEVER suggest, ask for or run: commit, push, pull, clone, stash, checkout/switch of a
branch, `git rm`, or moving the work to a cloud/remote session. The owner commits
himself. Uncommitted changes in the tree are expected; leave them alone.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`, `npm run build`. Expected 120 files / 2356 tests, all
clean. Else STOP.

## Task 2 — The data and pure functions (the gate)
  a. Add two optional, editor-only fields to `PdfElement` in types.ts: `groupId?: string`
     and `groupName?: string`. Every member of a group carries the same values. One
     level only: no groups inside groups.
  b. New file `src/modules/pdf-template-builder/groups.ts`, with pure functions over an
     element list and ids:
     - `groupElements(elements, ids)`: needs 2 or more ids. It gives them a new groupId
       and the name "Group N", where N is the lowest number not used on this page.
       Elements already in another group move into the new one. A group left with
       fewer than 2 members is dissolved, and its remaining member loses both fields.
     - `ungroupElements(elements, ids)`: every group touched by `ids` loses both fields
       on all its members.
     - `expandToGroups(elements, ids)`: ids plus every other member of their groups, in
       list order, with no duplicates.
     - `renameGroup(elements, groupId, name)`: sets groupName on all members. A blank
       name keeps the old name.
     - `regroupCopies(copies)`: copies that came from one group get ONE new groupId
       together, and their groupName gets " copy" appended. A copy whose group has only
       one member in the copied set loses both fields.
     These functions return new arrays and never mutate their input.
  c. Unit tests for every rule above (Task 7) pass before anything else starts.

## Task 3 — Selecting a group (G2)
  a. Canvas: pressing (mouse-down, no modifier) on an element that is not selected
     selects it at mouse-down, so the same press can drag at once. If the element
     belongs to a group and that group is not "entered", the whole group is selected,
     and the drag moves every member. Ctrl/Shift-press toggles the whole group in or
     out of the selection. Clicking empty canvas clears the selection, as now.
  b. Double-click a group member on the canvas → that group becomes the "entered" group,
     and only that member is selected.
     - While a group is entered, a plain click on another member of the same group
       selects that single member.
     - Clicking anything outside the group, or empty canvas, leaves the group: back to
       normal selection.
     - The entered group is editor state only; it is never saved.
  c. Ungrouped elements behave exactly as now, apart from selecting at mouse-down.
     Clicking without dragging still selects. A drag of an unselected element now also
     selects it. Resize handles are unchanged.
  d. Draw a light outline around the bounding box of a selected group, so it reads as
     one object. This is canvas-only, not part of the template.

## Task 4 — Group, ungroup and the clipboard (G1)
  a. Ctrl+G groups the selection (2+ elements). Ctrl+Shift+G ungroups. Also add two
     small buttons, "Group" and "Ungroup", to the toolbar's Edit actions, disabled when
     they cannot apply. Each action is ONE undo step through the existing
     `updateActiveElements` path. Shortcuts still skip while typing (isTypingInField).
  b. Delete removes every selected element, so a selected group is removed whole. This
     is already true through expandToGroups selection; confirm it with a test.
  c. Copy, paste and duplicate: the copies pass through `regroupCopies`, so they form
     their own new group and never join the original. "Duplicate page"
     (`clonePageElements`) does the same per page.
  d. Changing a property in the Properties panel while a whole group is selected applies
     to all selected members, as for any multi-selection today. No change.

## Task 5 — Groups in Layers (G3)
  a. A group shows as a folder row ("▾ 📁 <groupName>") placed where its topmost member
     is. Its members are indented under it in their current stacking order. The folder
     can be collapsed and expanded; that state is not saved.
  b. Click the folder row → select the whole group. Click a member row → select that
     member only. The Layers list is the precise tool, so no group expansion here.
     Ctrl/Shift on rows behave as now.
  c. Double-click the folder name → rename it (same inline editor as 48D: Enter or blur
     saves, Escape cancels, blank keeps the old name). One undo step.
  d. The filter box (48D) matches member names AND group names. A matching group shows
     with all its members. The header stays "Layers (N)", where N = all elements.
  e. Reorder arrows on member rows still move that one element in the stacking order.
     The folder row has no arrows.

## Task 6 — No change to PDFs or old templates
  - The renderer, pdfDataResolver and pdfTemplateService are not touched. Prove with a
    grep that none of them reads `groupId` or `groupName`.
  - A template with no groups loads, edits and saves exactly as in 48D.

## Task 7 — Proof
NEW tests (no existing test modified):
  - groups.ts:
    - group 2+ elements → same new id and "Group 1";
    - the next group on the page → "Group 2";
    - grouping fewer than 2 elements → no change;
    - regrouping moves elements out of an old group, and a one-member leftover is
      dissolved;
    - ungroup clears both fields on all members;
    - expandToGroups;
    - renameGroup, including a blank name;
    - regroupCopies: a new id for each copied group, " copy" appended, a lone copy
      cleared;
    - the input is never mutated.
  - Canvas/modal:
    - mouse-down on a member, then drag → every member moves by the same amount, as one
      undo step;
    - a plain click on a member selects all members;
    - double-click a member → only it is selected; a click on another member of the
      same group → only that one; a click outside → back to normal, and the next member
      click selects the whole group again;
    - Ctrl+click toggles the whole group;
    - Ctrl+G with 3 selected → grouped, and one undo restores the ungrouped state;
    - Ctrl+Shift+G ungroups;
    - Ctrl+G while typing in an input does nothing;
    - Delete with a group selected removes all its members;
    - copy+paste and duplicate of a group → a NEW group with " copy" in the name, and
      the original group unchanged;
    - duplicate page → its groups have new ids.
  - Layers:
    - a folder row with indented members;
    - clicking the folder selects all, clicking a member selects one;
    - rename the folder → every member has the new groupName;
    - the filter matches a group name;
    - collapse hides the members;
    - "Layers (N)" is unchanged.
  - Renderer: the same elements with and without groupId/groupName → identical jsPDF
    text calls.
  - An ungrouped element: click selects it, and press+drag moves it alone (no
    regression).
Run `npm test`, `npx tsc --noEmit`, `npm run build`. All clean.
If an existing test fails, STOP and report it. Do not edit the test. This matters
especially for the 48A and 48D builder tests, which drive selection.

## Task 8 — Report
docs/PHASE_48E_RESULT.md:
  - stop gate and pre-work;
  - full diff, and the new files;
  - test counts before/after, tsc and build;
  - the groupId/groupName grep (Task 6);
  - anything in this prompt that proved wrong;
  - owner deploy: hosting only (`npm run build`, `firebase deploy --only hosting`),
    then reload LIMS tabs;
  - owner checks, using a NEW throwaway template, deleted afterwards:
    (a) select a logo and two texts → Ctrl+G (or Group) → Layers shows "Group 1" with
        the three under it;
    (b) click one of them on the page → all three are selected; drag → all three move;
    (c) double-click one → only it is selected; change its font size → only it changes;
        click empty space, then click a member → the whole group again;
    (d) Ctrl+C, Ctrl+V → a new "Group 1 copy" appears; moving it does not move the
        original;
    (e) rename the group by double-clicking the folder → Save, close, reopen → the name
        and grouping are kept;
    (f) Ungroup → the three are separate again;
    (g) preview a PDF of the throwaway template with and without the group → identical.

## Constraints
  - Touch ONLY:
    - src/components/PdfTemplateBuilderModal.tsx (selection, delete, clipboard,
      shortcuts, duplicate page, Edit-actions buttons, Layers block);
    - src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx
      (press/click/double-click selection and the group outline);
    - src/modules/pdf-template-builder/hooks/useClipboard.ts only if regroupCopies is
      best applied there (otherwise in the modal);
    - src/modules/pdf-template-builder/types.ts (only the two optional fields);
    - NEW: groups.ts, test files, docs/PHASE_48E_RESULT.md.
  - Do NOT change: the renderer, pdfDataResolver, pdfTemplateService, PdfElement.ts,
    ElementPropertiesPanel, AlignmentToolbar, AddElementPanel, the catalogue, rules or
    data. SEAM FREEZE above.
  - No nested groups; no groups across pages.
  - Do NOT add dependencies. Do NOT modify existing tests. Do NOT delete files.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_48E_RESULT.md` shows tests, tsc and the build clean, only the listed files
   changed, and the grep showing the renderer never reads the group fields.
2. On the dev server, owner checks (a)–(g) pass.
