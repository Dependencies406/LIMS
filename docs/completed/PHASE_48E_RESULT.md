# Phase 48E — Result: group elements in the template builder

**Status:** built 2026-10-07. All tests, tsc and the build are clean. **Not deployed, not committed.**
Owner browser checks (a)–(g) below are still open. The dev server stops at the login page, and
Claude cannot sign in with the owner's account.

## Stop gate and pre-work

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` ✔ |
| `git merge-base --is-ancestor 53d04b2 HEAD` | passes (HEAD **is** 53d04b2) ✔ |
| `docs/completed/PHASE_48D_RESULT.md` | present ✔ |
| `src/modules/pdf-template-builder/layerNames.ts` | present ✔ |
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | ONE: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git log --oneline -3` | 53d04b2 Phases 47A-47B… / 39a7f66 Phases 45B-46H… / 3158461 Phase 45A… |
| `git status` | 48A–48D uncommitted work present, as expected; left alone |
| Dev server | PID 23792 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent PID 35000 `npm run dev`). Nothing runs from LIMS-New-Backup. The other node processes are the PDF-viewer MCP server (npx cache), not the app. |

As in earlier phases, the working branch is `feature/trace-ui`, not `master`. Nothing was switched.

## Tests, tsc, build

| | Before (baseline) | After |
|---|---|---|
| `npm test` | 120 files / 2356 tests, all pass | **124 files / 2414 tests, all pass** |
| `npx tsc --noEmit` | exit 0 | exit 0 |
| `npm run build` | ✓ (chunk-size warning only) | ✓ (same warning) |

**No existing test was modified.** The 48A and 48D builder tests (`PdfTemplateBuilderModal.test.tsx`,
`PdfTemplateBuilderModal.phase48d.test.tsx`, `PdfTemplateBuilderCanvas.test.tsx`, `useClipboard.test.ts`)
pass unchanged.

The dev server (the owner's Vite on :5173) serves the changed modules without errors. In the
browser, `groups.ts` loads and `expandToGroups` returns the right ids. The login page has no
console errors. The builder itself needs a sign-in, so it was not opened.

### New tests (58)
- `src/modules/pdf-template-builder/__tests__/groups.test.ts` (24): group 2+ → same new id and
  "Group 1"; next group → "Group 2"; the lowest free number (a renamed group frees its number);
  fewer than 2 → no change; already exactly one group → no change; regrouping moves elements
  out of an old group and dissolves a one-member leftover (keys removed, not `undefined`); an
  old group that keeps 2+ stays; other fields (incl. `layerName`) and list order kept;
  ungroup clears both fields on all members of every touched group; expandToGroups; renameGroup
  incl. blank and unchanged names; regroupCopies (new id per copied group, " copy", a lone copy
  cleared, two groups → two new ids); dissolveSmallGroups; selectionOnPress (plain, entered,
  Ctrl toggle in/out, a member selected alone from Layers); **no input is mutated**.
- `src/components/__tests__/PdfTemplateBuilderModal.phase48e.test.tsx` (25):
  - canvas: mouse-down on a member + drag → all three members move by the same amount, **one
    undo step**; a plain click selects all members and draws the outline (bounding box checked);
    double-click → only that member, then another member → only it, then outside → normal, then a
    member → whole group again; empty canvas clears and leaves the group; inside the entered
    group a drag moves one member; Ctrl+click toggles the whole group in and out; ungrouped
    element: click selects, press+drag of another selects it at mouse-down and moves it alone
    (one undo step).
  - Ctrl+G with 3 selected → "Group 1" folder, one undo → ungrouped, and the saved elements equal
    the original exactly; the Group button saves the same groupId + "Group 1" on each member,
    nothing else changed; Group/Ungroup buttons enable correctly; Ctrl+Shift+G ungroups (both keys
    gone in the save); Ctrl+G while typing in an input does nothing (no undo step).
  - Delete with a group selected removes all members (undo brings them back); deleting members
    down to one dissolves the group; copy+paste → a NEW group "Group 1 copy", the original
    unchanged, and dragging the copy does not move the original; duplicate → same; a copied single
    member is not grouped; duplicate page → its group has a new id, the original page unchanged.
  - Layers: a folder row placed where its first member is, members indented under it in stacking
    order, index numbers of the full list; folder click selects all, member row click selects
    one; rename the folder → all members saved with the new name, one undo restores; blank name
    keeps the name, Escape cancels; the filter matches a group name (group shown with all
    members) and a member name; collapse/expand; "Layers (5)" unchanged; the folder row has no
    reorder arrows, and a member's arrow still moves that one element.
- `src/modules/pdf-template-builder/components/__tests__/PdfTemplateBuilderCanvas.phase48e.test.tsx` (8):
  the press reports the whole group and the **same press** moves both members even though the
  parent has not re-rendered yet; ungrouped press selects and moves one; entered group drags
  one; double-click enters (ungrouped: nothing); a Ctrl press that toggles the group out starts
  no drag and the following click changes nothing; without `onSelectionChange` the canvas still
  selects on click through `onElementSelect`, as before; outline only for a whole selected group.
- `src/services/__tests__/pdfTemplateRenderer.phase48e.test.ts` (1): two texts, a rectangle and a
  line with and without `groupId`/`groupName` → **identical** jsPDF `text`, `rect` and `line`
  calls (all arguments).

I checked that the tests can fail by breaking the code on purpose, then restoring it byte for
byte. When a press selected only the pressed element, 8 tests failed. When paste skipped
`regroupCopies`, the paste test failed.

## Files changed

Only the files the prompt allows:

| File | Change |
|---|---|
| `src/modules/pdf-template-builder/types.ts` | `groupId?`, `groupName?` on `PdfElement` (+4 lines, diff below) |
| `src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx` | press/click/double-click selection, group outline (743 → 850 lines) |
| `src/components/PdfTemplateBuilderModal.tsx` | entered-group state, group/ungroup, delete, clipboard, shortcuts, duplicate page, Edit-actions buttons, Layers block (1,300 → 1,461 lines) |
| NEW `src/modules/pdf-template-builder/groups.ts` | the pure functions (175 lines) |
| NEW tests (4 files above), NEW `docs/PHASE_48E_RESULT.md` | |

**Not touched:** `useClipboard.ts` (regroupCopies is applied in the modal, on what paste/duplicate
return), the renderer, pdfDataResolver, pdfTemplateService, PdfElement.ts, ElementPropertiesPanel,
AlignmentToolbar, AddElementPanel, the catalogue, rules, data, and the SEAM FREEZE list. Nothing
deleted. No dependency added.

### `types.ts`
`git diff` shows 48D's `layerName` lines too (still uncommitted). The 48E lines are the last four:
```diff
   lockAspectRatio?: boolean;
   /** Editor-only name shown in the Layers list. Never read by the renderer. */
   layerName?: string;
+  /** Editor-only group (groups.ts): every member has the same id. Never read by the renderer. */
+  groupId?: string;
+  /** Editor-only group name shown in Layers. Same on every member. Never read by the renderer. */
+  groupName?: string;
   [key: string]: any; // Type-specific properties
```

### `groups.ts` (new)
`groupElements`, `ungroupElements`, `expandToGroups`, `renameGroup`, `regroupCopies` as specified,
plus small helpers used by the canvas and the modal: `groupMemberIds`, `dissolveSmallGroups`,
`canGroup`, `canUngroup`, `pressUnit`, `selectionOnPress`. When nothing applies, a function returns
**the input array itself**, so callers can skip an empty undo step. Every change returns a new
array of new element objects. Group fields are removed by deleting the keys, never by setting
them to `undefined`. New group ids look like `group-<time>-<random>`.

### `PdfTemplateBuilderCanvas.tsx`
`git diff` mixes this with 48A. The 48E changes, by location (current lines):
- **:9** imports `selectionOnPress`, `pressUnit`.
- **:20-26** new optional props `enteredGroupId` and `onSelectionChange(ids, enteredGroupId, anchorId)`.
- **:81-98** `canvasBounds`: the box each element is drawn in, with the same defaults as the
  render, used for the outline.
- **:161-166** `emitSelection`: reports a selection only when it differs.
- **:169-185** click: without `onSelectionChange`, exactly as before. With it, Ctrl/Shift clicks do
  nothing (they already toggled at mouse-down). A plain click selects the element, or its whole
  group unless that group is entered. As before, a plain click on one element of a
  multi-selection narrows the selection to it.
- **:188-193** double-click on a group member → `[member]`, entered = its group.
- **:210-227** mouse-down: computes `selectionOnPress` and reports it, then drags **that** set
  (`dragIds`), not the old `selectedElementIds` prop. A Ctrl/Shift press that toggles the
  element out starts no drag.
- **:314** the multi-drag moves the ids snapshotted at mouse-down (`Object.keys(multiDragData)`).
  It used to re-check the `selectedElementIds` prop, which is stale during the same press.
- **:592, :653, :730** `onDoubleClick` on the three element wrappers (line, TREB, others).
- **:808-842** the outline is a `pointer-events: none` div around the members' bounding box,
  4 px padding. It is solid for a fully selected group and dashed for the entered group.
- Resize handles and the Delete key are unchanged.

### `PdfTemplateBuilderModal.tsx`
`git diff` mixes this with 48A and 48D. The 48E changes, by location (current lines):
- **:13-16** imports from `groups.ts`.
- **:111-115** state: `enteredGroupId`, `renamingGroupId`, `collapsedGroupIds`. These are editor
  state only and never saved.
- **:230** a page change also leaves the entered group. **:443** an empty-canvas click too.
- **:386-392** `clonePageElements` (Duplicate page) passes the clones through `regroupCopies`.
- **:460-464** `handleCanvasSelectionChange`, wired to the canvas at **:1309-1310** (props `enteredGroupId`, `onSelectionChange`).
- **:672-675** `handleGroupRename`, **:678-689** `handleGroup` / `handleUngroup`: each is one
  `updateActiveElements` call, so one undo step. If nothing would change, no call is made, so
  there is no empty undo step.
- **:692-704** `handleGroupRowClick`: a plain click on a folder selects the whole group. Ctrl/Cmd
  toggles it.
- **:707-716** both delete handlers run `dissolveSmallGroups` in the same update (see "Prompt
  findings" 3).
- **:774-792** paste and duplicate pass their copies through `regroupCopies`.
- **:806-811** Ctrl+G groups and Ctrl+Shift+G ungroups, after the existing `isTypingInField()`
  check. **:839** Ctrl+A also leaves the entered group.
- **:951-956** "Group" and "Ungroup" buttons in Edit actions (titles "Group (Ctrl+G)" and
  "Ungroup (Ctrl+Shift+G)"), disabled when they cannot apply.
- **:1113-1296** Layers block. Element rows are drawn by `renderRow`, the same markup as 48D;
  the select/rename button is still the row's last button, which the 48A/48D tests rely on.
  Members get `marginLeft: 14px`. A group shows once, as a folder (`data-group-id`) at its first
  member's place, with a ▾/▸ collapse button ("Collapse group" / "Expand group"), 📁 and the
  name. Double-click the name to rename it (input "Group name"; Enter or blur saves, Escape
  cancels, blank keeps the name). The folder row has no arrows. The filter matches the group
  name (all members shown) or member names (only those members). The header is still
  `Layers ({activeElements.length})`.

## groupId / groupName grep (Task 6)

```
$ grep -rn "groupId\|groupName" src/services/pdfTemplateRenderer.ts src/services/pdfDataResolver.ts \
    src/services/pdf-renderers/ src/services/recordTemplatePrintService.ts src/services/pdfTemplateService.ts
(no matches, exit 1)

$ grep -rn "groupId\|groupName" src --include=*.ts --include=*.tsx | grep -v __tests__
src/modules/pdf-template-builder/groups.ts           (the functions)
src/modules/pdf-template-builder/types.ts:59, :61    (the two fields)
src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx:183, :191-192, :812-828
src/components/PdfTemplateBuilderModal.tsx:672-702, :1204-1278   (handlers, Layers)
```
Neither the renderer nor the resolver iterates element fields generically: a grep for
`Object.keys/entries/values(el|element)` and `...el` / `...element` in both found nothing. The
renderer test shows identical jsPDF calls. Save and load keep the fields the same way 48D found
for `layerName`: `removeUndefined` only on save, `withPaginationDefaults` spreads the element on
load, and the `pdf_templates` rule does not validate element fields.

A template with no groups loads, edits and saves as in 48D. All 48A/48D builder tests pass
unchanged, and the Ctrl+G undo test shows the saved elements equal the originals exactly.

## Prompt findings: what proved wrong or needs a decision

1. **Fact 3 (clipboard):** paste does **not** offset. Only copy offsets (by 10, at copy time), and
   paste just gives new ids. So pasting twice puts both copies at the same spot (+10). This is
   existing behaviour and was not changed.
2. **Line ranges:** `clonePageElements` was at :376 (prompt ~:370), `handleElementDragStart` at
   :155-219 (prompt :155-216), `PdfElement` at :38-59 (prompt :38-58). Everything else matched.
3. **Task 4b (Delete):** "already true through expandToGroups selection" holds for canvas
   selection. But a Layers member row, and a click inside an entered group, select **one**
   member, so a Delete could leave a group with one member. The prompt's rules dissolve such
   leftovers only in `groupElements`. To keep the rule "a group has 2+ members" everywhere,
   **both delete handlers also dissolve a one-member leftover, in the same undo step**. Tested.
   If the owner prefers single-member groups to stay, remove the `dissolveSmallGroups(...)` wrap
   at :708 and :714.
4. **Task 3c ("ungrouped elements behave exactly as now, apart from selecting at mouse-down"):**
   two more small changes come with selecting at mouse-down. Ctrl/Shift now toggle at mouse-down,
   not at click. A Ctrl/Shift press that toggles an element **out** no longer drags it. Kept
   as before: a plain click that ends a drag of a multi-selection of ungrouped elements narrows
   the selection to the element under the mouse, because the browser fires a click after the
   drag. For a group this changes nothing visible: the click re-selects the whole group.
5. **Task 4c, Duplicate page:** "does the same" was followed literally, so groups on the new page
   are named "… copy" (e.g. "Header" → "Header copy") although they are alone on that page. They
   get new ids, as required. If the owner prefers the original names on a duplicated page, it
   is a one-line change in `clonePageElements`.
6. **Not specified, decided:** Ctrl+G on a selection that is already exactly one whole group does
   nothing, and the Group button is disabled then. Without this, it would make a new id and
   rename the group "Group N".
7. **Not changed, but noticed:** in Layers the "↑ Bring forward" arrow moves an element up the
   list, which is **earlier** in the array. On the canvas, later elements are drawn on top (same
   z-index, later in the DOM), so "Bring forward" actually moves an element behind its
   neighbour on the canvas. This was already so before 48E. It needs a separate decision.

Nothing found that changes a PDF or what a saved template contains beyond the two optional fields.

## Owner deploy (after the checks below pass)

```
npm run build
firebase deploy --only hosting
```
Then reload every open LIMS tab. Hosting only; no rules, no functions.

## Owner checks: use a NEW throwaway template and delete it afterwards

- (a) Select a logo and two texts → Ctrl+G (or **Group** in the toolbar) → Layers shows a
  "📁 Group 1" folder with the three under it.
- (b) Click one of them on the page → all three are selected, with a thin blue outline around
  them. Drag → all three move.
- (c) Double-click one → only it is selected, and the outline turns dashed. Change its font size
  → only it changes. Click empty space, then click a member → the whole group again.
- (d) Ctrl+C, Ctrl+V → a new "Group 1 copy" appears. Moving it does not move the original.
- (e) Rename the group by double-clicking the folder → Save, close, reopen → the name and the
  grouping are kept.
- (f) Ungroup (Ctrl+Shift+G or **Ungroup**) → the three are separate again.
- (g) Preview a PDF of the throwaway template with and without the group → identical.
