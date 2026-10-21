# Phase 49M — Result: the section band no longer turns black to the right

Status: **built and tested, not committed.** All tests pass, tsc reports 0 errors, and the fix was checked
with the app's own `RecordingGrid` in the real TREB (in-app browser). Your own screen check on Test Data
is still to do, because the app needs sign-in (steps at the end).

## Pre-work (2026-10-12)

```
git branch           -> feature/trace-ui  (current)
git worktree list    -> C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (only one)
git status --short   -> 207 lines before this phase (earlier phases' uncommitted work), 208 after
node.exe             -> vite:    "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js"  (PID 14720, port 5173)
                        npm run dev (PID 33652); the other node.exe processes are MCP pdf-server (npm-cache, not the project)
```

Nothing runs from `LIMS-New-Backup`. The dev server serves `C:\Users\seela\Desktop\LIMS-New`, which is where
every edit went. I did not start or stop it.

## Counts

| | Before | After |
|---|---|---|
| `npx vitest run` | 168 files, **3076 passed** | 169 files, **3086 passed** (+10 new, 0 failed) |
| `npx tsc --noEmit` | **0 errors** | **0 errors** |

## Task 1 — the cause, shown in the real TREB

**Setup.** On the sign-in page (no sign-in, no Firestore, nothing added), I loaded the app's own
`RecordingGrid.tsx`, TREB and `FORCE_TEMPLATE` from the running Vite server and mounted the grid in the
in-app browser (viewport 1400×700, device pixel ratio 1.5), rows 2 and 50. I read the pixels of TREB's own
canvases for the band row, per column, after scrolling and after forcing a paint.

### a. Reproduced

Force, 39 columns, with the Summary tab:

| Columns | Band colour |
|---|---|
| 0–17 ("Cal. point" … "ƒ q mean (%)") | light blue |
| **18–38 ("ƒ b repeatability (%)" … "ƒ Reported U (%)")** | **solid black** (pixel 0,0,0,255) |

Row 1 (the headings) is correctly grey (243,244,246) over the same columns, so only the band is wrong.
Screenshot: the grid scrolled to columns "ƒ a resolution (%)" … "ƒ u calibration (%)" shows a black band over a
normal grey heading row.

### b. Each suspect, separately

| Run | What it shows | Band |
|---|---|---|
| A. Force, 39 cols, Summary tab | the bug | B[0–17] **K[18–38]** |
| R1a. 5 columns | one tile | B[0–4] |
| R1b. 17 columns | two tiles | B[0–16] (all blue) |
| R1c. 25 columns | three tiles | B[0–17] **K[18–24]** |
| R2. 39 columns, **no summary fields** (no `AddSheet`, no `ActivateSheet`, no tab bar) | suspect 2 | **K[19–27]** (the only columns read in this run, at scroll 2300); black in the screenshot too |
| R3. 17 columns, then `updateComputedValues`, `updateHeaders`, `updateComputedValues` | suspect 3 | B[0–16], unchanged |

- **Suspect 1 (TREB paints a very wide merged cell badly): confirmed, with a sharper form.** It is not the
  column count, it is how many tiles the merge reaches. Up to two tiles is fine; the third tile onward is black.
- **Suspect 2 (`ActivateSheet(0)` from the 49K correction): refuted.** R2 has no Summary sheet and no
  `ActivateSheet`, and it is just as black.
- **Suspect 3 (`updateHeaders` resets the band's style): refuted.** R3 stays blue after the recalculation and
  the header rewrite. `updateHeaders` writes only row 1.

So **the 49K correction did not cause this.** The merge in `applyLayout` is old (its tint comment says Phase 22
Task 2) and is not touched by 49K.

### c. The cause (TREB), with file:line

All in `node_modules/@trebco/treb/treb-grid/src/render/tile_renderer.ts`:

1. The grid is drawn in **tiles**, separate canvases. In the running app they were 1099, 1060, 1154, 1085 and
   784 CSS pixels wide (1590–1731 device pixels), split at column boundaries. At x = 2160 a tile starts that is
   exactly column 18, "ƒ b repeatability (%)".
2. Every tile is an **opaque canvas**: `tile.getContext('2d', { alpha: false })` (`Render`, :670). A pixel that
   nobody paints stays black.
3. A merged cell is painted **only by its first cell**. Every other cell of the merge returns `{}` without
   painting (`RenderCell`, :1669-1671).
4. That one painting is copied into **only the single adjacent tile**: `Render` calls `CopyToAdjacent(tile,
   scale, 1, 0, …)` (:702-703), which draws into `AdjacentTile(tile, dy, dx)` and nothing further
   (:625-657).

So a merged band reaches its own tile plus one more. A third tile has nothing painted and shows the opaque
canvas's black. That matches R1b (two tiles, blue) and R1c/A (third tile, black), and the black starts exactly at
a tile boundary.

The app's side: `RecordingGrid.tsx` called `sheet.MergeCells(...)` for every multi-column section, and Force
puts all 39 columns in one section, so its band is one merged cell about 5183 px wide.

## Task 2 — the fix (`RecordingGrid.tsx` only)

TREB cannot be edited, so the allowed fallback was used: **no merge for the band.** The band's tint was already
applied to every cell of the section's range (`ApplyStyle` over `merge.area`); only the `MergeCells` call is
removed. The section name was already written only into the band's first cell (`buildGridDocument`'s
`sectionHeaderRow`; the other band cells are empty), and TREB runs that text over the empty cells beside it.
Nothing else changed: headings, input tints, values, the Summary tab, the heavier left border at each section
boundary, and the 49K-correction rule that grid writes after mount name Sheet 1.

```diff
@@ -5,5 +5,5 @@  (file header comment)
- * (CreateSpreadsheet/SetRange/GetRange/ApplyStyle/MergeCells/Subscribe/
+ * (CreateSpreadsheet/SetRange/GetRange/ApplyStyle/Subscribe/
@@ -500,8 +500,13 @@ function applyLayout(
-    for (const merge of layout.sectionMerges) {
-      if (merge.area.start.column === merge.area.end.column) continue; // single-column section: nothing to merge
-      sheet.MergeCells(toRangeArea(merge.area));
-    }
+    // Phase 49M: the section band is NOT merged. TREB paints a merged cell only
+    // from its first cell, and copies that one painting into the single tile
+    // next to it (treb-grid tile_renderer.ts: RenderCell returns `{}` for every
+    // other cell of a merge, :1669; CopyToAdjacent, :625). The tiles are opaque
+    // canvases (`alpha: false`, :670), so a band that reaches a third tile — about
+    // 1600 device pixels in — was black from there on (Force: from column 18,
+    // "b repeatability"). Instead every cell of the band takes the section tint
+    // below, and the section name stays in the band's first cell (buildGridDocument
+    // writes it only there); TREB runs that text over the empty cells beside it.
@@ -513,5 +518,5 @@
-    // that section's own merged cell, leaving bold/locked untouched.
+    // that section's own band cells, leaving bold/locked untouched.
```

### Does the unmerged band look the same?

Checked in the real TREB (zoomed screenshot, three sections of 12 / 15 / 12 columns): the blue and green bands
are continuous, with **no vertical gridline inside a band** (TREB paints each cell's right gridline pixel in the
neighbour's fill, `RenderCellBorders` :1275-1290, so same-tint neighbours blend). The heavier boundary line
between sections is intact over the full height, and "Uncertainty contributors" sits bold in the green band's
first cell.

### Test (`phase49mSectionBand.test.tsx`, new, 10 tests)

It uses the recording fake from the 49K correction (every call recorded with the sheet it lands on; an address
without `sheet_id` goes to the active sheet; `AddSheet` makes the new sheet active; `ActivateSheet(0)` goes
back). It pins:
- Force: **no `MergeCells` call**;
- Force: the tint `#dbeafe` covers **all 39 columns** of row 0 **on Sheet 1**, and nothing on the Summary sheet;
- Force: the name "Measurement" is written once, in the first band cell; the other 38 band cells stay empty;
- the rows 0–1 header fill and bold are still applied across every column;
- three sections: each gets its own palette tint over exactly its own columns, no gaps or overlap; each name sits
  in its section's first column only; the heavier left border still starts at columns 12 and 27;
- a one-column section is tinted and not merged (unchanged);
- a template without summary fields (no Summary tab) is banded the same way;
- after `updateComputedValues`, `updateHeaders` and `addRow`, nothing starts on row 0 and nothing is merged.

**Red, then green.** Against the unchanged `RecordingGrid.tsx` (copy kept, run, then fixed): **4 failed, 6
passed**. The 4 failures are exactly the "no `MergeCells`" assertions (Force, three sections, one-column
section, no-summary template). The 6 that passed describe behaviour that must not change. After the fix: **10
passed**, and the full suite is green.

### After the fix, in the real browser

| Run | Band |
|---|---|
| Force, fresh mount (what a reload does), viewed at scroll 0, 1100, 2300, 3100, 3862 | **B[0–38]**, all 39 columns blue, no black |
| Force, then `updateComputedValues` + `updateHeaders` + Add Row + `updateComputedValues`, scrolled 0 → 2300 → 3862 | blue wherever it was read (columns 0–10, 19–27, 29–38), no black |
| Three sections (12 / 15 / 12) | blue, green, pink bands, continuous (zoomed screenshot) |

Screenshot at the same scroll position as the "before" one (columns "ƒ a resolution (%)" … "ƒ u calibration (%)"):
the band is light blue. At scroll 0 the label "Measurement" shows in bold on the blue band.

The probe grid was unmounted, its host element removed and the patched `CreateSpreadsheet` restored afterwards.

## What the prompt got wrong or left open

1. **"From about the 9th column ('b repeatability')"** names a column that is the **19th** (index 18). The 9th
   column is "UUC Run 3′". The named column is where the black starts in my run (device pixel ratio 1.5,
   viewport 1336 px). The black starts at a tile boundary, and tile widths depend on the screen's pixel ratio, so on
   your screen it may start at another column. I measured only at ratio 1.5 and did not reproduce your exact
   screen.
2. **Suspect 1 was right but not about "39 columns".** It is the number of tiles the merge reaches. A 25-column band
   is also black in its last 7 columns. Suspects 2 and 3 were both wrong (runs R2, R3).
3. **"Not known whether this started with the 49K correction":** it did not. The same black shows with no Summary
   tab at all (R2), and the merge predates 49K.
4. **"Tint over the full band width on Sheet 1's id":** the band's `ApplyStyle` calls carry no `sheet_id`; they run
   at mount, before `AddSheet`, when Sheet 1 is the active sheet. The test pins that they land on Sheet 1 through
   the fake's active-sheet rule, not through an explicit id. I did not add one (the prompt says nothing else may
   change).
5. **Method note.** TREB paints tiles only when the pane actually paints, so pixel reads right after a scroll saw
   unpainted tiles until a screenshot forced a paint. My first probe also called `getContext('2d')` on tiles
   TREB had not painted yet, which changes how TREB later paints them. Those readings were discarded; every result
   above uses `createImageBitmap` (no context change) after a forced paint. The page also reloaded once on its own
   mid-session (the probe was rebuilt; nothing else was affected).

## Still open (not changed here)

- **Any other merged cell more than two tiles wide would show the same black.** In `src` only `RecordingGrid` calls
  `MergeCells`, so nothing else is affected today.
- **A long section name in a one-column section** is clipped as before (it was never merged). In a wider section
  the name now runs over the empty band cells beside it.
- The comment above `computeColumnWidths` still says "never from the merged section-header row". Its reasoning
  (native auto-size would fit the whole label into one column) still holds, but there is no merge any more. I
  left the comment alone to keep this change to the band.

## Files changed

| File | Why |
|---|---|
| `src/modules/recorder/components/RecordingGrid.tsx` | `applyLayout`: the band is not merged (diff above) |
| `src/modules/recorder/components/__tests__/phase49mSectionBand.test.tsx` (new) | 10 tests with the recording fake |
| `docs/PHASE_49M_RESULT.md` (new) | this report |

No existing test was modified, no dependency added, `node_modules` untouched, no sign-in, no Firestore, no
dev-server start or stop, nothing committed.

## Owner check steps

1. Open **Test Data** (Force ISO 7500-1 → Test Data → Show) or a **draft record** of the Force template.
2. Look at the top band: **"Measurement"** in bold at the left, light blue.
3. **Scroll the grid right** with the scroll bar or the wheel, all the way to "ƒ Reported U (%)". The band stays
   **light blue the whole way**. At "ƒ b repeatability (%)" and beyond it is no longer black.
4. Click in a cell, type a value, add a row, change Job item → Unit: the band stays light blue.
5. **Reload the page (F5)** and scroll right again: still light blue.
6. Open a template with **more than one section**: each section has its own tint across its full width, with a
   heavier line between sections, and each section's name at the left of its band.
