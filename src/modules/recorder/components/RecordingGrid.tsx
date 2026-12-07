/**
 * RecordingGrid.tsx
 *
 * Mounts a TREB spreadsheet (ADR-007: extend TREB, do not build a new grid)
 * as the recording surface for a CalibrationRecord's rows, laid out per
 * `recordingGridDocument.ts`. Built against TREB's PUBLIC API only
 * (CreateSpreadsheet/SetRange/GetRange/ApplyStyle/Subscribe/
 * SetColumnWidth/Freeze/Resize/Batch/SetValidation/DeleteRows/DeleteColumns/
 * SerializeDocument, the active_sheet / scale getters) — no reaching into TREB internals the way
 * `SpreadsheetGrid.tsx` does.
 *
 * Contract with the parent (deliberately simple — remount on identity change
 * rather than diff/patch):
 * - Mount once per (template, record) pair. Pass a `key` from the parent
 *   (e.g. `${template.id}_${template.version}_${record.id}`) so React remounts
 *   this component — and TREB is recreated from scratch — whenever the
 *   template shape or the record being edited changes. `rows` is read only
 *   at mount time to seed the grid; after that, TREB itself is the source of
 *   truth for cell content.
 * - User edits flow OUT via `onRowsChange`, called with freshly-typed INPUT
 *   values only (formula columns are never read back as input — see
 *   `extractInputRows`).
 * - Freshly computed formula-column values flow IN via the imperative
 *   `updateComputedValues` handle (Task 3 wires this to the recalculation
 *   engine) — this writes only formula columns, never touching whatever the
 *   technician is currently typing into an input column.
 * - `addRow` appends one blank input row (used when `allowRowAdd` is true).
 *
 * Updatable-in-place vs remount-required (Phase 23 Task 1 — keep this list
 * current; it is the actual contract, not a suggestion):
 * - `columnUnits` — updatable in place via the imperative `updateHeaders`
 *   handle. ADR-015 D1: conversion is display-only, so a unit change needs
 *   no re-read of raw data — only the header row's text and converted
 *   formula-column DISPLAY values change; no input cell is touched.
 * - `standardOptions`/`standardLabels` and `conversionRules` STILL require a
 *   remount (still in the parent's `key`) — both are read once at mount to
 *   seed the picker/label maps and the rule library respectively, and
 *   nothing updates them in place; a 0 -> N transition after their async
 *   load needs the remount to be picked up at all.
 * - `record.status` STILL requires a remount — it drives `isReadOnly`, which
 *   sets `in_cell_editor` at `CreateSpreadsheet` time (TREB has no public API
 *   to toggle that post-mount) and gates whether the change subscription is
 *   attached at all.
 *
 * Read-only enforcement (ADR-007 scoping decision): `isReadOnly` disables
 * the in-cell editor via TREB's documented `in_cell_editor` option and skips
 * the change subscription entirely — this is a real option, not a hack.
 * Formula-column "locked" styling is applied for visual affordance only;
 * the actual guarantee that formula-column content is never persisted as
 * input comes from `extractInputRows` (Task 1a), which unconditionally
 * skips formula-type columns regardless of what the grid displays there.
 * TREB's per-cell `locked` style does not by itself block typing (confirmed
 * by `SpreadsheetGrid.tsx`, which has to intercept Delete/Backspace via
 * undocumented internals to enforce it) — we deliberately do not replicate
 * that internals-reaching pattern here.
 *
 * ── The `standard` column picker (ADR-014 Phase 13) ─────────────────────────
 *
 * TREB has a genuine PUBLIC data-validation API — `SetValidation(target,
 * list: CellValue[], error: boolean)` — verified against its own source (not
 * just its .d.ts) to be real, wired machinery: it dispatches a command,
 * renders an actual dropdown caret + list on selection, and with `error:
 * true` blocks committing any typed value outside the list. This is used
 * here instead of a custom popover: no free text is ever accepted into a
 * `standard` cell through ordinary typing.
 *
 * The one thing native validation cannot do is separate "what's displayed"
 * from "what's stored" — the list IS the literal cell value. Since the
 * record's stored value must stay the opaque composite key
 * (`equipmentId::equationId`, ADR-014 D3) while the technician sees a
 * readable "equipment — range" label, this component runs its OWN
 * translation layer at the two boundaries: `standardOptions` seeds the grid
 * with LABELS (`buildGridDocument`'s `standardLabels` map) and the
 * validation list IS that same label set; reading back
 * (`extractInputRows`'s `standardKeyByLabel`) reverses label -> key before
 * anything reaches `onRowsChange`. A `standard` cell's value in `RecordRow`
 * is therefore always either a real composite key or `null` — never
 * arbitrary text, even if some write path (e.g. paste) put unrecognised text
 * in the cell, because that text simply fails the reverse lookup.
 */

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { TREB } from '@trebco/treb';
import { GridKeyMonitor } from './GridKeyMonitor';
import type { EmbeddedSpreadsheet, EmbeddedSheetEvent, CellValue, CellStyle, IArea } from '@trebco/treb';
import {
  buildGridLayout,
  buildGridDocument,
  extractInputRows,
  invertStandardLabels,
  findStandardColumn,
  resolveColumnUnitMap,
  joinLabelAndUnit,
  FIRST_DATA_ROW,
  columnRoleFor,
  type ColumnRole,
  type GridLayout,
  type StandardLabelMap,
} from '../../../services/recordingGridDocument';
import { convertColumnDisplayValue } from '../../../services/columnConversion';
import { getColumnIndex } from '../../../utils/formulaHelpers';
import type { MockupCellResult } from '../../../services/recorderTemplateMockup';
import type { StandardOption } from '../../../services/referenceStandardOptions';
import type { ConversionCellSnapshot, ConversionRule, RecordRow, RecorderTemplate } from '../../../types';

/**
 * Task 4 (ADR-010): `awaiting-input` is the expected state for most of a
 * recording session (a formula waiting on a cell nobody has typed into yet)
 * and must stay QUIET — styled identically to a normal computed cell, with
 * no error text, so it never trains people to tune out error styling.
 * `invalid-computation` is a real fault (div-by-zero, domain error) and must
 * be visually PROMINENT — a red fill plus the error text right in the cell.
 */
/**
 * Phase 22 Task 1 — column role tints (`buildGridDocument`'s `columnRoles`
 * decides WHICH cells; the actual colours, a TREB-facing concern, live
 * here). `COMPUTED_CELL_STYLE` below deliberately carries the SAME fill as
 * `FORMULA_ROLE_STYLE`: `updateComputedValues` re-applies it with
 * `delta:false` (replace, not merge) on every recalculation, which would
 * otherwise wipe the mount-time role tint the instant a formula cell first
 * gets a value. Giving the "no error" formula state the identical fill
 * makes that replace visually a no-op, so a formula column stays
 * consistently grey whether idle or freshly computed.
 *
 * Precedence (stated, not just implemented): role tint is the BASE layer,
 * applied once at mount. `CONVERSION_FAILURE_STYLE` (mount AND
 * `updateComputedValues`) and `INVALID_COMPUTATION_STYLE`
 * (`updateComputedValues` only) both set `fill` explicitly and are always
 * applied AFTER the role tint in `applyLayout`'s write order, or on a
 * later `updateComputedValues` call — either way the later write wins, so
 * an error can never be hidden underneath a role tint.
 */
const INPUT_ROLE_STYLE: CellStyle = { fill: { text: '#fef9c3' } }; // pale yellow — the lab's own worksheet convention for technician entry
const FORMULA_ROLE_FILL = { text: '#f3f4f6' }; // same grey as HEADER_FILL below — "not directly editable" reads consistently
const FORMULA_ROLE_STYLE: CellStyle = { fill: FORMULA_ROLE_FILL };
const STANDARD_ROLE_STYLE: CellStyle = { fill: { text: '#e0e7ff' } }; // distinct light indigo — CHOSEN via the native dropdown, not typed
const ROLE_STYLE: Record<ColumnRole, CellStyle> = {
  input: INPUT_ROLE_STYLE,
  formula: FORMULA_ROLE_STYLE,
  standard: STANDARD_ROLE_STYLE,
};

const COMPUTED_CELL_STYLE: CellStyle = { locked: true, fill: FORMULA_ROLE_FILL };
const INVALID_COMPUTATION_STYLE: CellStyle = { locked: true, fill: { text: '#fee2e2' }, text: { text: '#991b1b' }, bold: true };
/**
 * ADR-015 D6: conversion was needed but could not be applied (no rule,
 * expression error, divide-by-zero, non-finite result). The RAW value is
 * still shown underneath — this is only a visual marker, amber rather than
 * the red `INVALID_COMPUTATION_STYLE` since it is not a formula fault, just
 * a missing/broken conversion rule.
 */
const CONVERSION_FAILURE_STYLE: CellStyle = { locked: true, fill: { text: '#fef3c7' }, text: { text: '#92400e' } };
/**
 * Phase 22 Task 2 — section header tints, cycling so adjacent sections
 * differ; all light enough to keep the header's existing dark bold text
 * readable on top (contrast checked against the header's default black
 * text, not decorative — a metrologist reads this).
 */
const SECTION_HEADER_PALETTE: string[] = ['#dbeafe', '#dcfce7', '#fce7f3', '#ffedd5', '#ede9fe'];
const SECTION_BOUNDARY_BORDER_FILL = { text: '#4b5563' };
const SECTION_DIVIDER_STYLE: CellStyle = { border_left: 2, border_left_fill: SECTION_BOUNDARY_BORDER_FILL };

/**
 * Phase 33 Task 3: the currently selected FORMULA cell, reported on every
 * TREB `selection` event (a real, documented public event — see the type's
 * own doc comment in treb-embed/src/types.ts: "sent when the spreadsheet
 * selection changes. Use GetSelection to get the address."). `null` when
 * nothing traceable is selected — an input cell, a header, a multi-cell
 * selection, or nothing at all.
 *
 * Selection events fire regardless of `isReadOnly` (navigation, not editing),
 * which is what makes a trace reachable on a committed-or-later record —
 * Phase 33 Task 3 requirement 1.
 */
export type SelectedTraceableCell =
  | { kind: 'row'; sectionId: string; columnId: string; columnKey: string; rowIndex: number }
  | { kind: 'summary'; fieldId: string };

export interface RecordingGridHandle {
  /**
   * Writes freshly computed formula-column results, and re-syncs the
   * `standard` column's DISPLAYED label from the row's current stored key —
   * never touches other input columns. `awaiting-input` cells are rendered
   * blank (quiet); `invalid-computation` cells show the error message with
   * prominent styling. See the Task 4 comment above.
   *
   * The standard-column resync happens here (the existing write-back path,
   * called by the parent after recalculation) rather than inside this
   * component's own `document-change` handler, deliberately: writing into
   * the grid from inside its own change subscription risks feeding back into
   * that same subscription. `currentRows` is the freshly-extracted row data
   * the parent already has after this same edit — passing it back is cheap
   * and keeps the single "app writes results into the grid" call site intact.
   */
  updateComputedValues: (
    rowResults: Array<Record<string, MockupCellResult>>,
    currentRows?: RecordRow[],
  ) => void;
  /** Appends one blank input row at the end of the grid. */
  addRow: () => void;
  /**
   * Deletes the currently-selected data row, after confirming with the
   * user (naming the row number and whether it holds data — Phase 21 Task
   * 3). A no-op, with no confirmation prompt, when: the grid is read-only,
   * nothing is selected, the selection is a header row, or only one data
   * row remains. Re-emits the current rows via `onRowsChange` after the
   * delete so the parent's record state and the grid stay in step without
   * depending solely on the later async `document-change` (Phase 19).
   */
  deleteSelectedRow: () => void;
  /**
   * Writes freshly computed summary-field values into the Summary tab
   * (Phase 21 Task 4a) — a no-op when the template has no summary fields
   * (no tab was ever created). Mirrors `updateComputedValues`'s
   * quiet-awaiting-input / prominent-invalid-computation split.
   */
  updateSummaryValues: (summary: Record<string, MockupCellResult>) => void;
  /**
   * Phase 22 Task 2: scrolls so the given section's first column comes into
   * view. Horizontal-only (`y: false`) — this only ever needs to move the
   * viewport sideways, and leaving the vertical axis alone means it can
   * never scroll the frozen header rows out of view (freeze panes stay
   * fixed regardless of scroll position; not touching the y-axis at all
   * removes any way for this to interact with them). A no-op if the
   * section doesn't exist in this template's current layout.
   */
  scrollToSection: (sectionId: string) => void;
  /**
   * Phase 23 Task 1 — rewrites the column-header row's text with the new
   * effective units, and re-renders every conversion-enabled formula
   * column's DISPLAY value against the new target unit (ADR-015 D8's
   * pipeline, same code path `updateComputedValues` uses for role-tint and
   * error-style consistency). Touches NO raw value and no input cell — a
   * unit change is a display concern only (ADR-015 D1). `rowResults` is
   * the same shape `updateComputedValues` takes; the caller's own
   * `useLiveRecalculation` result already holds it, so this recomputes
   * conversion from the SAME raw values already on screen rather than
   * reading anything back from the grid (which would already be
   * OLD-unit-converted, not raw).
   */
  updateHeaders: (columnUnits: Record<string, string>, rowResults: Array<Record<string, MockupCellResult>>) => void;
}

export interface RecordingGridProps {
  template: RecorderTemplate;
  /** Initial row data — read once, at mount, to seed the grid. */
  rows: RecordRow[];
  isReadOnly?: boolean;
  /** Called with raw INPUT values (formula columns excluded) after a user edit. */
  onRowsChange?: (rows: RecordRow[]) => void;
  /**
   * The reference standards selectable in this record (ADR-014 D3), loaded
   * ONCE per record session by the parent — never re-fetched per keystroke.
   * Drives the `standard` column's native dropdown (`SetValidation`) AND its
   * displayed label. DRAFT ONLY: a committed record must never call
   * `loadStandardOptions()` (ADR-014 D6 — it replays from its snapshot), so
   * pass `standardLabels` instead for a read-only grid.
   */
  standardOptions?: StandardOption[];
  /**
   * Plain key -> label lookup for DISPLAY ONLY, no picker. Use this for a
   * read-only record, sourced from its own frozen `standardSnapshots`
   * (`snapshot.displayName`) — never from `loadStandardOptions()`. Ignored
   * when `standardOptions` is also provided.
   */
  standardLabels?: StandardLabelMap;
  /**
   * The record's chosen unit for each 'selectable' column, keyed by the
   * column's `${sectionId}_${columnId}` key (Phase 15 Task 1 supersession).
   * Read once at mount, same as `rows` — the header re-reads it only on
   * remount, so a caller whose columnUnits can change while the record is
   * open (RecordEntryPage's unit-picker strip) must include it in this
   * component's `key` prop to force a remount, the same way `standardOptions`
   * already does for its own 0 -> N transition.
   */
  columnUnits?: Record<string, string>;
  /**
   * The full unit-conversion rule library (ADR-015 D2) — active and inactive
   * alike, same as `standardOptions`/`columnUnits` this is read once at
   * mount to seed the grid's initial render; a caller whose rule set can
   * change while the record is open must include it in this component's
   * `key` prop to force a remount. Defaults to `[]`, meaning every
   * `conversionEnabled` column shows its D6 "no rule" fallback until rules
   * are actually passed in.
   */
  conversionRules?: ConversionRule[];
  /**
   * ADR-015 D7 — the record's frozen-at-commit conversion snapshots, keyed
   * `${rowIndex}:${columnKey}`. A committed-or-later record's caller passes
   * `record.conversionSnapshots` here; a draft passes nothing (it has none
   * yet). When a cell has one, it overrides `conversionRules` for that cell
   * — see `buildGridDocument`'s own doc comment.
   */
  conversionSnapshots?: Record<string, ConversionCellSnapshot>;
  /**
   * Phase 33 Task 3: reports the currently selected formula/summary cell (or
   * `null`), on every selection change — draft or read-only alike. The
   * caller uses this to enable a "view calculation" affordance; this
   * component performs no navigation or lookup of its own beyond reporting
   * which cell is selected.
   */
  onCellSelect?: (cell: SelectedTraceableCell | null) => void;
  className?: string;
}

const HEADER_FILL = { text: '#f3f4f6' };

/**
 * The tab name of the main sheet (the data rows). TREB names its first sheet
 * 'Sheet1' (treb-data-model sheet.ts `default_sheet_name`); it is renamed at
 * mount. Code never finds this sheet by name — it uses the id captured from
 * `GetSheetID(0)` — so the name is display only.
 */
const MAIN_SHEET_NAME = 'Data Record';

/*
 * Phase 82 (owner rulings M1-M4): the grid holds ONLY the record's rows and
 * the template's columns, the Summary tab only one row per summary field and
 * two columns, and the box is as tall as its rows, up to 10 data rows under the
 * header rows (Summary: up to 10 rows; Phase 88C4 rulings G2/G3). TREB facts
 * used (TREB 38.6.2 source in node_modules/@trebco/treb; docs/PHASE_82_RESULT.md §2b):
 * - A new sheet is 30 x 20 (treb-data-model sheet.ts:323 `Sheet.Blank`,
 *   treb-grid grid_base.ts:2090), and `expand` defaults to true
 *   (treb-embed options.ts:390): a cursor moved past the edge grows the sheet
 *   (grid.ts:6471-6475 `EnsureAddress`). With `expand: false` an arrow / Enter /
 *   Tab move is clamped to the last row / column (grid.ts:6747-6756).
 * - SetRange past the last row / column still grows the sheet, expand or not
 *   (grid_base.ts:1647-1660 -> cells.ts:340-350 `EnsureCell`, row + 1), and
 *   queues a layout update (grid.ts:8362-8364). So a record larger than 30 x 20
 *   is still seeded whole, and addRow's first SetRange adds exactly one row.
 * - DeleteRows / DeleteColumns name no sheet (embedded-spreadsheet.ts:3410,
 *   :3430; grid_base.ts:461-467, :558-563) and act on the ACTIVE sheet
 *   (grid_base.ts:2135-2139), lowering its count (cells.ts:249-258); the
 *   layout is rebuilt only for the active sheet (grid.ts:7905-7945, :8027-8029).
 *   So each sheet is trimmed while it is the active one.
 * - A sheet's size: `SerializeDocument({ shrink: false }).sheet_data[i].rows / .columns`,
 *   in sheet order (sheet.ts:2759-2762, :2843-2844; embedded-spreadsheet.ts:5382). shrink
 *   defaults to true (embedded-spreadsheet.ts:4404-4408), which reports only the used area
 *   padded, so the explicit false is required to get the real size. Sheet 1 is
 *   index 0; AddSheet appends (grid_base.ts:2092-2097), so Summary is index 1.
 * - Never 0 rows: TREB draws 100 rows for an empty sheet (base_layout.ts:2291).
 * - Undo: snapshots are taken in microtasks (embedded-spreadsheet.ts:6415-6458),
 *   i.e. after the whole synchronous mount, so no snapshot holds the untrimmed
 *   grid. There is no public way to clear the undo stack (`FlushUndo` is protected).
 * Correction 2 — the box (docs/PHASE_82_RESULT.md F2):
 * - TREB PADS: when the `.treb-grid` node (the layout's container, grid.ts:1663-1664,
 *   :1697) is wider / taller than the active sheet's columns / rows plus its header,
 *   UpdateTiles adds columns / rows to fill it (base_layout.ts:2316-2334), and drawing
 *   them creates the cells, which grows the sheet again (tile_renderer.ts:692 CellData
 *   -> sheet.ts:1514 EnsureCell -> cells.ts:345, :350). So a trim only lasts while the
 *   box is never larger than the sheet when TREB lays out.
 * - When TREB lays out: DeleteRows, ActivateSheet / AddSheet / a click on a tab, and
 *   Resize() inside the call (grid.ts:7939-7945, :2928-2945, :1462-1466); DeleteColumns
 *   and SetRange in the next microtask (grid.ts:8027-8029, :3381-3386, :8349-8364).
 *   Events reach Subscribe a microtask later still (treb-utils event_source.ts:93).
 * - The sizing rule: box = chrome + header + the sheet's own row heights / column
 *   widths, from `SerializeDocument({ shrink: false })` (default_row_height,
 *   row_height, default_column_width, column_width: sheet.ts:2857-2861), each
 *   rounded x `scale` as TREB does (base_layout.ts:401-407). chrome = container
 *   size - `.treb-grid` client size (tab bar, scrollbars). header = the 1 x 1 px
 *   TREB keeps with headers off (grid_base.ts:4355; Sheet 1) or 60 x 25 (a new
 *   sheet's defaults, sheet.ts:56/:214; Summary), read from the grid template TREB
 *   writes on `.treb-grid` (grid_layout.ts:150-151). Width capped by the parent
 *   (max-width: 100%). Then TREB's own test is re-run on the real client size and
 *   any excess taken off.
 * Phase 88C4 — the row cap (owner rulings G2, G3): the HEIGHT is computed from rows
 *   [0, min(target rows, FIRST_DATA_ROW + 10)) on Sheet 1 and [0, min(target rows, 10))
 *   on Summary (GRID_MAX_VISIBLE_DATA_ROWS); more rows scroll inside the box. The
 *   sheet itself is still cut to its full target. A capped box is SHORTER than its
 *   sheet, so TREB adds no rows (it pads only when the node is taller,
 *   base_layout.ts:2328). The width is fitted again after the height. TREB's
 *   `.treb-grid` has `overflow: scroll` (grid.scss:85), so both scrollbars' space is
 *   reserved anyway and the second width fit normally changes nothing.
 * Phase 88C4 — F1, why a box that fits every row could still scroll: TREB appends
 *   its table sort button to `.treb-grid` (base_layout.ts:373-375, :1489-1490), at
 *   `top: 100px`, `height: 1em` = 14 px (table.scss:27-38; font-size 14px,
 *   border-box: layout.scss), hidden only by `opacity: 0`. So the scroll content
 *   is at least 114 px tall: 1 + 2 x 25 + 1 x 25 = 76 px of rows (1 data row) left
 *   38 px to scroll. A Tab moves the selection and calls ScrollIntoView
 *   (grid.ts:6770), which asks for scrollTop = row bottom - (clientHeight - frozen
 *   header) = 75 - (76 - 51) = 50 (base_layout.ts:1931-1933); the browser clamps it
 *   to 114 - 76 = 38, and the data row sits under the frozen header rows. This
 *   grid has no tables, so the button is never shown: it gets `display: none`
 *   right after CreateSpreadsheet (TREB writes only its opacity, pointer-events,
 *   top, left and tabindex, base_layout.ts:474-477, :794-817).
 * - The box is set BEFORE TREB lays out: before each mount trim, after addRow's
 *   writes, before deleteSelectedRow's DeleteRows. A tab switch lays out before any
 *   event arrives (it sends `selection` with reason 'sheet-change', grid.ts:7005-7009,
 *   embedded-spreadsheet.ts:6591-6596), so then the box is fitted and the sheet
 *   trimmed AGAIN. 'view-change' is TREB's own scale change ('scale',
 *   embedded-spreadsheet.ts:1033-1035), same. A BROWSER zoom sends no event: TREB lays
 *   out on a window resize that changed the pixel ratio (grid.ts:7347-7352).
 * Phase 88C4 correction — Summary columns (owner ruling A, 2026-12-01;
 *   docs/PHASE_88C4_CORRECTION_RESULT.md §4): DRAWING grows a sheet too. A left-aligned,
 *   unwrapped, unmerged string wider than its cell runs on into the empty cells to its
 *   right, and TREB creates each cell it checks, up to index `last_column`, which is the
 *   laid-out column COUNT, one past the last column (tile_renderer.ts:1853-1858,
 *   :1889-1893; base_layout.ts:2324; cells.ts:347-350). So each layout pass + draw adds a
 *   column while such a text still reaches past the last column: a message in Summary's B
 *   made the trimmed 2-column Summary 4 wide after a tab switch (the trim's own pass, then
 *   TREB's ResizeObserver and ours). Fix: on the Summary tab, columns A and B are as wide
 *   as their widest text (TREB's auto-size, never below the default width), so no text
 *   runs past B and no cell is created; done before the box fit and the trim, on a switch
 *   to Summary, on 'view-change', and after new values while Summary is on screen. Summary
 *   has no merged cells, so Phase 20's reason not to auto-size Sheet 1 (see
 *   computeColumnWidths) does not apply.
 */
/** Phase 88C4: only the height TREB first lays out at (the mount effect); no longer a cap on the box. */
const GRID_MAX_HEIGHT_PX = 500;
/** Phase 88C4 (G2/G3): the box shows at most this many data rows (Sheet 1, under its header rows) or rows (Summary). */
const GRID_MAX_VISIBLE_DATA_ROWS = 10;
const SUMMARY_COLUMN_COUNT = 2;

/** Phase 88C4: how many of a sheet's rows the box height is computed from, at most (see the block above). */
function boxRowCap(isSummary: boolean): number {
  return isSummary ? GRID_MAX_VISIBLE_DATA_ROWS : FIRST_DATA_ROW + GRID_MAX_VISIBLE_DATA_ROWS;
}

interface SheetSize { rows: number; columns: number }

/** The size fields of one serialized sheet (dist/treb.d.ts SerializedSheet). */
interface SerializedSheetSizes {
  id?: number;
  rows?: number;
  columns?: number;
  default_row_height?: number;
  default_column_width?: number;
  row_height?: Record<number, number>;
  column_width?: Record<number, number>;
}

/** Phase 82: every sheet's serialized entry at its REAL size, in sheet order (see the block above). */
function serializedSheets(sheet: EmbeddedSpreadsheet): Array<SerializedSheetSizes | undefined> {
  const data = sheet.SerializeDocument({ shrink: false }).sheet_data;
  const list = Array.isArray(data) ? data : data ? [data] : [];
  return list as Array<SerializedSheetSizes | undefined>;
}

function sizeOf(s: SerializedSheetSizes | undefined): SheetSize | undefined {
  return s && typeof s.rows === 'number' && typeof s.columns === 'number' ? { rows: s.rows, columns: s.columns } : undefined;
}

/** Phase 82 correction 2: the active sheet's id (`active_sheet` is its name, quoted when it has a space). */
function activeSheetId(sheet: EmbeddedSpreadsheet): number | undefined {
  const name = (sheet as { active_sheet?: unknown }).active_sheet;
  if (typeof name !== 'string' || !name) return undefined;
  return sheet.GetSheetID(name.replace(/^'(.*)'$/, '$1').replace(/''/g, "'"));
}

/**
 * Phase 82 correction 2: the px TREB lays out for rows [0, rows) and columns
 * [0, columns) of one sheet — each rounded x scale, as base_layout.ts:401-407.
 * `skipRow`: a row about to be deleted; the rows after it move up.
 * Phase 88C4: the height counts only the first `boxRows` of those rows (the row cap).
 */
function sheetExtent(data: SerializedSheetSizes, target: SheetSize, scale: number, boxRows: number, skipRow?: number): { width: number; height: number } {
  const rowHeight = data.default_row_height ?? 25; // sheet.ts:125
  const columnWidth = data.default_column_width ?? 100; // sheet.ts:122
  let height = 0;
  let counted = 0;
  const rowCount = skipRow === undefined ? target.rows : target.rows + 1;
  for (let row = 0; row < rowCount && counted < boxRows; row++) {
    if (row === skipRow) continue;
    height += Math.round((data.row_height?.[row] ?? rowHeight) * scale);
    counted += 1;
  }
  let width = 0;
  for (let column = 0; column < target.columns; column++) {
    width += Math.round((data.column_width?.[column] ?? columnWidth) * scale);
  }
  return { width, height };
}

/** The first track of a `${n}px auto` grid template TREB writes on `.treb-grid` (grid_layout.ts:150-151). */
function headerTrack(template: string): number {
  const px = parseFloat(template);
  return Number.isFinite(px) && px > 0 ? px : 0;
}

/**
 * Phase 82 correction 2: size the box so the `.treb-grid` node is exactly as
 * large as `extent` plus TREB's header — never larger, so TREB adds no rows or
 * columns (see the block above). Does nothing when TREB's node is not there.
 */
function fitBoxToExtent(container: HTMLElement, extent: { width: number; height: number }): void {
  const grid = container.querySelector<HTMLElement>('.treb-grid');
  if (!grid) return;
  const needWidth = extent.width + headerTrack(grid.style.gridTemplateColumns);
  const needHeight = extent.height + headerTrack(grid.style.gridTemplateRows);
  // Width first: the tab bar inside the box can change height with its width.
  container.style.maxWidth = '100%';
  const fitWidth = () => {
    const chromeWidth = container.offsetWidth - grid.clientWidth;
    container.style.width = `${Math.max(0, Math.floor(chromeWidth + needWidth))}px`;
  };
  fitWidth();
  // Phase 88C4: no 500 px cap here any more — `extent` is already cut to the row cap (sheetExtent's boxRows).
  const chromeHeight = container.offsetHeight - grid.clientHeight;
  container.style.height = `${Math.max(0, Math.floor(chromeHeight + needHeight))}px`;
  // Phase 88C4: the width again, on the client width as it is with this height (a capped box scrolls
  // vertically; a browser that only then showed a vertical scrollbar would have narrowed the client width).
  fitWidth();
  // TREB's own test, on the client sizes it reads (base_layout.ts:2316, :2328): take off any excess rounding left.
  const overWidth = grid.clientWidth - needWidth;
  if (overWidth > 0) container.style.width = `${Math.max(0, Math.floor(parseFloat(container.style.width) - overWidth))}px`;
  const overHeight = grid.clientHeight - needHeight;
  if (overHeight > 0) container.style.height = `${Math.max(0, Math.floor(parseFloat(container.style.height) - overHeight))}px`;
}

/**
 * Phase 82 correction 2: fit the box to the ACTIVE sheet's `data` cut to `target` (optionally without `skipRow`).
 * Phase 88C4: the height from at most `rowCap` of those rows (boxRowCap); `target` itself is unchanged.
 */
function fitBoxToSheet(container: HTMLElement, sheet: EmbeddedSpreadsheet, data: SerializedSheetSizes | undefined, target: SheetSize, rowCap: number, skipRow?: number): void {
  if (!data) return;
  const scale = (sheet as { scale?: unknown }).scale;
  const boxRows = Math.min(target.rows, rowCap);
  fitBoxToExtent(container, sheetExtent(data, target, typeof scale === 'number' && scale > 0 ? scale : 1, boxRows, skipRow));
}

/**
 * Phase 82: cut the ACTIVE sheet down to `rows` x `columns` (never below 1 x 1).
 * Nothing is deleted from a sheet that is already that size or smaller.
 */
function trimActiveSheet(sheet: EmbeddedSpreadsheet, size: SheetSize | undefined, rows: number, columns: number): void {
  if (!size) return;
  const targetRows = Math.max(1, rows);
  const targetColumns = Math.max(1, columns);
  if (size.rows > targetRows) sheet.DeleteRows(targetRows, size.rows - targetRows);
  if (size.columns > targetColumns) sheet.DeleteColumns(targetColumns, size.columns - targetColumns);
}

/**
 * Phase 88C4 correction (owner ruling A): the ACTIVE Summary sheet's columns A and B as
 * wide as their widest text, never narrower than the sheet's default width, so no label
 * or value runs on past B (see the block above). SetColumnWidth names no sheet: it acts
 * on the active one (grid_base.ts:620-627 -> grid.ts:8080).
 */
function fitSummaryColumnsToText(sheet: EmbeddedSpreadsheet, data: SerializedSheetSizes): void {
  const columns = Array.from({ length: SUMMARY_COLUMN_COUNT }, (_, column) => column);
  const scale = (sheet as { scale?: unknown }).scale;
  const px = typeof scale === 'number' && scale > 0 ? scale : 1;
  // Back to the default first: an auto-size leaves a column with no text at its old width
  // (grid.ts:2787-2789). A given width is screen px, divided by the scale (grid.ts:8092).
  sheet.SetColumnWidth(columns, Math.round((data.default_column_width ?? 100) * px));
  // TREB's own auto-size, never below the width just set (allow_shrinking false): each cell's
  // text measured as it is drawn, + 14 px (grid.ts:2767-2791; tile_renderer.ts:183-223 and
  // :1800 both use PrepText), against TREB's overflow test, text > width - 8 (:1821).
  sheet.SetColumnWidth(columns, undefined, false);
}

function toRangeArea(area: IArea): IArea {
  return { start: { row: area.start.row, column: area.start.column }, end: { row: area.end.row, column: area.end.column } };
}

/**
 * Phase 53: a thin border on every cell of `area` — the fills cover TREB's
 * gridlines, so without this a tinted cell shows no edge at all. TREB stores
 * borders as the cell's own border_* style keys (treb-grid grid_base.ts
 * ApplyBordersInternal), and an ApplyStyle with delta:false replaces the whole
 * cell style (treb-base-types style.ts Style.Merge), so every delta:false write
 * in this file is followed by this again. The public ApplyBorders takes no
 * colour; TREB draws the grid's text colour.
 *
 * 'all' also clears the facing side of each cell around `area` (the "mirror"
 * clears in ApplyBordersInternal). That is harmless for a plain edge — this
 * area's own border now draws it — but it erases a section divider, which is
 * a border_left: whoever re-borders a cell next to or on a divider column puts
 * the divider back with `applySectionDivider`.
 */
function applyGridBorders(sheet: EmbeddedSpreadsheet, area: IArea) {
  sheet.ApplyBorders(area, 'all', 1);
}

function applySectionDivider(sheet: EmbeddedSpreadsheet, area: IArea) {
  sheet.ApplyStyle(area, SECTION_DIVIDER_STYLE, true);
}

/** The first column of every section after the first — where a divider sits. */
function sectionDividerColumns(layout: GridLayout): number[] {
  return layout.sectionMerges.slice(1).map((merge) => merge.area.start.column);
}

/** GetRange over a multi-cell area returns CellValue[][]; normalize single-row/column shapes defensively. */
function normalizeRangeValues(
  value: CellValue | CellValue[][] | undefined,
  rowCount: number,
  columnCount: number,
): CellValue[][] {
  if (Array.isArray(value)) {
    if (value.length > 0 && Array.isArray(value[0])) return value as CellValue[][];
    // Defensive: a flat array would mean a single row.
    return [value as unknown as CellValue[]];
  }
  return Array.from({ length: rowCount }, () => Array.from({ length: columnCount }, () => (rowCount === 1 && columnCount === 1 ? value : undefined)));
}

/** Builds the key->label map from loaded options — the single source `applyLayout` and the change handler both read from. */
function buildStandardLabelMap(options: StandardOption[]): StandardLabelMap {
  const map: StandardLabelMap = {};
  for (const option of options) map[option.key] = option.label;
  return map;
}

/**
 * Structural equality for two RecordRow arrays. Phase 19 Task 2b: TREB's
 * `document-change` event fires asynchronously (two stacked microtask
 * deferrals — see docs/PHASE_19_PROMPT_FIX_GRID_FEEDBACK_LOOP.md), so a
 * programmatic write in `updateComputedValues`/`addRow` can trigger a
 * `document-change` that lands well after the re-entrancy flag (Task 2a) has
 * already been cleared by its own `finally`. This equality check is the
 * guard that actually breaks that cycle: a re-triggered event whose
 * extracted INPUT rows are identical to the last ones already reported is
 * dropped instead of re-emitted, so the parent never re-recalculates from a
 * no-op change and the cycle has nothing left to feed it.
 */
function rowsEqual(a: RecordRow[] | null, b: RecordRow[] | null): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const rowA = a[i];
    const rowB = b[i];
    const keysA = Object.keys(rowA);
    const keysB = Object.keys(rowB);
    if (keysA.length !== keysB.length) return false;
    for (const key of keysA) {
      if (rowA[key] !== rowB[key]) return false;
    }
  }
  return true;
}

/**
 * Phase 20 Task 1 — explicit column widths, sized from the column-header row
 * and data only, NEVER from the merged section-header row.
 *
 * Confirmed by reading TREB's own source (treb-grid/src/types/grid.js,
 * `AutoSizeColumn`): its native auto-size (`SetColumnWidth(column)` with
 * `width` undefined) scans every row's `CellData` for that column with no
 * merge-span awareness at all. A merge only joins cells visually — the text
 * itself still lives solely on the merge's anchor cell (see
 * `recordingGridDocument.ts`'s `sectionHeaderRow`, blank everywhere except
 * each merge's start column). So native auto-size against the full sheet
 * would try to fit an entire multi-column label like "Measurement Results
 * (Forward)" into whichever single column anchors that section's merge,
 * ballooning just that one column. Computing widths ourselves from
 * `headerRows[1]` (the real per-column header) and `dataRows` sidesteps this
 * entirely — the section-header row is never measured.
 *
 * Sized once here, at mount (`applyLayout` runs once per component
 * lifetime — see the file header's mount contract). A later
 * `invalid-computation` error message written into a formula cell
 * (`updateComputedValues`) does not trigger a resize — deliberate, so
 * columns don't jump around while someone is mid-entry. The max clamp below
 * still protects a mount-time seed row that happens to contain a long value.
 */
const COLUMN_WIDTH_MIN = 90;
const COLUMN_WIDTH_MAX = 260;
const COLUMN_WIDTH_CHAR_PX = 7;
const COLUMN_WIDTH_PADDING = 24;

function estimateTextWidth(text: string): number {
  return Math.round(text.length * COLUMN_WIDTH_CHAR_PX + COLUMN_WIDTH_PADDING);
}

function computeColumnWidths(doc: { headerRows: [Array<string | undefined>, Array<string | undefined>]; dataRows: Array<Array<string | number | undefined>>; totalColumns: number }): number[] {
  const widths: number[] = [];
  for (let col = 0; col < doc.totalColumns; col++) {
    let max = estimateTextWidth(String(doc.headerRows[1][col] ?? ''));
    for (const row of doc.dataRows) {
      const value = row[col];
      if (value === undefined || value === null) continue;
      max = Math.max(max, estimateTextWidth(String(value)));
    }
    widths.push(Math.min(COLUMN_WIDTH_MAX, Math.max(COLUMN_WIDTH_MIN, max)));
  }
  return widths;
}

/**
 * Phase 20 Task 3 — how many leading columns to freeze alongside the two
 * header rows. The reported template happens to have `Used Standard` as its
 * first column, which is exactly what should stay pinned while scrolling
 * right — but a template need not have a `standard` column at all, or have
 * one first. Freezing column 0 unconditionally would pin an arbitrary input
 * column on any other template, which isn't "worth pinning" — so this only
 * freezes when the FIRST grid column is actually the standard picker.
 */
function deriveFreezeColumnCount(layout: GridLayout): number {
  const standardCol = findStandardColumn(layout);
  return standardCol && standardCol.gridColumnIndex === 0 ? 1 : 0;
}

/**
 * Phase 49K correction: is this qualified selection ("<SheetName>!B2") on the
 * Summary tab? Matched by the tab's sheet id, so a tab the technician renamed
 * (TREB allows it on double-click) still counts, and by the literal name
 * 'Summary' it is created with. False when the template has no Summary tab.
 */
function isSummarySelection(sheet: EmbeddedSpreadsheet, qualified: string, summarySheetId: number | null): boolean {
  if (summarySheetId === null) return false;
  const bang = qualified.lastIndexOf('!');
  if (bang < 0) return false;
  const name = qualified.slice(0, bang).replace(/^'(.*)'$/, '$1').replace(/''/g, "'");
  return name === 'Summary' || sheet.GetSheetID(name) === summarySheetId;
}

/**
 * Phase 33 Task 3: maps the current TREB selection to a traceable cell, or
 * `null` when nothing traceable is selected.
 *
 * `GetSelection(true)` (qualified) returns `"<SheetName>!<range>"` — the
 * PUBLIC, documented way to learn which sheet the selection is on (confirmed
 * from TREB's own source: it resolves `ref.area.start.sheet_id` via
 * `ResolveSheetName`, there is no lighter-weight public accessor). The
 * Summary sheet is created with the literal name `'Summary'` (this file's
 * own mount effect), so this compares against that exact string rather than
 * an id — the only thing GetSelection's qualified form actually exposes.
 */
function resolveSelectedTraceableCell(
  sheet: EmbeddedSpreadsheet,
  layout: GridLayout,
  template: RecorderTemplate,
  summarySheetId: number | null,
): SelectedTraceableCell | null {
  const qualified = sheet.GetSelection(true);
  if (!qualified) return null;
  const plain = sheet.GetSelection(false);
  const match = /^([A-Z]+)(\d+)(?::|$)/.exec(plain);
  if (!match) return null; // empty, or a malformed label
  if (plain.includes(':')) return null; // a multi-cell selection has no single traceable value

  const rowNumber = parseInt(match[2], 10) - 1; // GetSelection's row is 1-based

  if (isSummarySelection(sheet, qualified, summarySheetId)) {
    const fieldIndex = rowNumber; // Summary tab: row i is template.summaryFields[i] (this file's own mount-effect seeding)
    const field = template.summaryFields[fieldIndex];
    return field ? { kind: 'summary', fieldId: field.id } : null;
  }

  if (rowNumber < FIRST_DATA_ROW) return null; // a header row
  const columnIndex = getColumnIndex(match[1]);
  const column = layout.columns.find((c) => c.gridColumnIndex === columnIndex);
  if (!column || column.column.type !== 'formula') return null;

  return {
    kind: 'row',
    sectionId: column.sectionId,
    columnId: column.columnId,
    columnKey: column.key,
    rowIndex: rowNumber - FIRST_DATA_ROW,
  };
}

/**
 * Phase 58A — on-screen keyboard on tablets. TREB 38.6.2 sets
 * `edit_node.inputMode = 'none'` on its in-cell editor (`.treb-overlay-editor`,
 * treb-grid/src/editors/overlay_editor.ts:139, "attempting to cancel 'auto'
 * keyboard on ios"; dist/chunk-SEIMDT3R.mjs line 6 in the installed copy),
 * so tapping a cell never brings up a keyboard. Where that editor gets focus:
 * types/grid.ts:1880-1885 `Focus()` focuses the container when `is_mobile`
 * (util/ua.ts:39-49 — iPad/iPhone/android/samsung in the userAgent; iPadOS
 * Safari usually reports "Macintosh", so an iPad likely takes the desktop
 * path and focuses the editor on a single tap), and grid.ts:4406-4411
 * focuses the editor on a double-tap when `is_mobile`. TREB has no touch
 * handling of its own. TREB is not patched; this sets inputMode back on the
 * editor node from outside.
 *
 * Event order: the `selection` event reaches our Subscribe through two
 * Promise.resolve() deferrals (grid_events, then the embed's own events), so
 * it runs AFTER TREB has already focused the editor for that tap. A browser
 * that reads inputMode only at focus time may therefore show the keyboard
 * chosen for the PREVIOUS selection — the mount-time 'text' covers the
 * first tap. Only a device test shows this.
 *
 * Keyboard per cell (owner rulings 2026-10-22): every input column
 * (`number`, `text`, `selection` — columnRoleFor calls all of them 'input')
 * gets 'text'; formula, standard, header rows, the Summary tab, a multi-cell
 * range and no selection get 'none' so the keyboard does not cover the
 * screen there.
 * Phase 69 R1: number cells use 'text' — the 'decimal' pad has no minus key on iPhone / some Android keyboards.
 */
type EditorInputMode = 'decimal' | 'text' | 'none';

/** Sets inputMode on the grid's in-cell editor; does nothing if TREB has no such node. */
function setEditorInputMode(container: HTMLElement, mode: EditorInputMode): void {
  const editor = container.querySelector<HTMLElement>('.treb-overlay-editor');
  if (editor) editor.inputMode = mode;
}

/** The keyboard for the current selection — same selection parsing as `resolveSelectedTraceableCell`. */
function editorInputModeForSelection(
  sheet: EmbeddedSpreadsheet,
  layout: GridLayout,
  summarySheetId: number | null,
): EditorInputMode {
  const qualified = sheet.GetSelection(true);
  if (!qualified) return 'none';
  const plain = sheet.GetSelection(false);
  const match = /^([A-Z]+)(\d+)(?::|$)/.exec(plain);
  if (!match) return 'none';
  if (plain.includes(':')) return 'none'; // multi-cell range
  if (isSummarySelection(sheet, qualified, summarySheetId)) return 'none';

  const rowNumber = parseInt(match[2], 10) - 1; // GetSelection's row is 1-based
  if (rowNumber < FIRST_DATA_ROW) return 'none'; // a header row
  const columnIndex = getColumnIndex(match[1]);
  const column = layout.columns.find((c) => c.gridColumnIndex === columnIndex);
  if (!column || columnRoleFor(column.column) !== 'input') return 'none';
  return 'text';
}

function applyLayout(
  sheet: EmbeddedSpreadsheet,
  layout: GridLayout,
  template: RecorderTemplate,
  rows: RecordRow[],
  standardLabels: StandardLabelMap,
  isReadOnly: boolean,
  columnUnits: Record<string, string>,
  conversionRules: ConversionRule[],
  conversionSnapshots: Record<string, ConversionCellSnapshot>,
) {
  const doc = buildGridDocument(template, rows, standardLabels, columnUnits, conversionRules, conversionSnapshots);

  // Phase 20 Task 5: batch the whole seed — many individual calls below,
  // one repaint at the end. No feedback-loop guard is needed around this
  // batch specifically: `applyLayout` always runs BEFORE `sheet.Subscribe`
  // is attached (see the mount effect), so nothing is listening for
  // document-change yet when these writes fire.
  sheet.Batch(() => {
    sheet.SetRange({ start: { row: 0, column: 0 }, end: { row: 0, column: Math.max(0, doc.totalColumns - 1) } }, [doc.headerRows[0]]);
    sheet.SetRange({ start: { row: 1, column: 0 }, end: { row: 1, column: Math.max(0, doc.totalColumns - 1) } }, [doc.headerRows[1]]);

    // Phase 49M: the section band is NOT merged. TREB paints a merged cell only
    // from its first cell, and copies that one painting into the single tile
    // next to it (treb-grid tile_renderer.ts: RenderCell returns `{}` for every
    // other cell of a merge, :1669; CopyToAdjacent, :625). The tiles are opaque
    // canvases (`alpha: false`, :670), so a band that reaches a third tile — about
    // 1600 device pixels in — was black from there on (Force: from column 18,
    // "b repeatability"). Instead every cell of the band takes the section tint
    // below, and the section name stays in the band's first cell (buildGridDocument
    // writes it only there); TREB runs that text over the empty cells beside it.

    sheet.ApplyStyle(
      { start: { row: 0, column: 0 }, end: { row: 1, column: Math.max(0, doc.totalColumns - 1) } },
      { bold: true, locked: true, fill: HEADER_FILL },
      true,
    );

    // Phase 53: a border on every cell, header rows and data rows alike —
    // BEFORE the section dividers below, whose border_left this would replace.
    applyGridBorders(sheet, {
      start: { row: 0, column: 0 },
      end: { row: doc.totalRows - 1, column: Math.max(0, doc.totalColumns - 1) },
    });

    // Phase 22 Task 2: cycling section-header tint, applied AFTER the
    // uniform header fill above (delta:true merge) so it overwrites just
    // that section's own band cells, leaving bold/locked untouched.
    layout.sectionMerges.forEach((merge, i) => {
      const tint = SECTION_HEADER_PALETTE[i % SECTION_HEADER_PALETTE.length];
      sheet.ApplyStyle(toRangeArea(merge.area), { fill: { text: tint } }, true);
      // A heavier left border at every boundary EXCEPT before the first
      // section (nothing precedes it) — spans the full column height so it
      // reads as a divider while scrolling horizontally, not just a header
      // underline. Only touches border_left/_fill keys, so it coexists with
      // both the section tint above and the role tints below.
      if (i > 0) {
        applySectionDivider(sheet, {
          start: { row: 0, column: merge.area.start.column },
          end: { row: doc.totalRows - 1, column: merge.area.start.column },
        });
      }
    });

    if (doc.dataRows.length > 0) {
      sheet.SetRange(
        { start: { row: FIRST_DATA_ROW, column: 0 }, end: { row: FIRST_DATA_ROW + doc.dataRows.length - 1, column: Math.max(0, doc.totalColumns - 1) } },
        doc.dataRows,
      );
    }

    // Phase 22 Task 1: role tint per column, spanning every seeded row
    // regardless of cell content — the empty-draft case this phase exists
    // for. Applied BEFORE the conversion-failure marking below (delta:true
    // merge for both), so a D6 failure's amber fill always wins for the
    // handful of cells that need it — see the constants' own precedence
    // comment for the full ordering.
    for (const roleRange of doc.columnRoles) {
      sheet.ApplyStyle(toRangeArea(roleRange.area), ROLE_STYLE[roleRange.role], true);
    }

    for (const locked of doc.lockedRanges) {
      sheet.ApplyStyle(toRangeArea(locked), { locked: true }, true);
    }

    for (const fmt of doc.numberFormats) {
      if (doc.dataRows.length === 0) continue;
      sheet.ApplyStyle(
        { start: { row: FIRST_DATA_ROW, column: fmt.columnIndex }, end: { row: FIRST_DATA_ROW + doc.dataRows.length - 1, column: fmt.columnIndex } },
        { number_format: fmt.format },
        true,
      );
    }

    // ADR-015 D6: mark cells where conversion was needed but failed. The raw
    // value is already in `doc.dataRows` (buildGridDocument's own D6 fallback)
    // — this only adds the visual marker on top.
    for (const failure of doc.conversionFailures) {
      const row = FIRST_DATA_ROW + failure.rowIndex;
      sheet.ApplyStyle(
        { start: { row, column: failure.gridColumnIndex }, end: { row, column: failure.gridColumnIndex } },
        CONVERSION_FAILURE_STYLE,
        true,
      );
    }

    // Native list-validation dropdown for the `standard` column (see file
    // header). Only when there's something to choose from, and never on a
    // read-only grid (in_cell_editor is already off there, so this would be
    // inert at best; skipping it also means no dropdown caret is even attempted).
    const standardCol = findStandardColumn(layout);
    const labelList = Object.values(standardLabels);
    if (standardCol && !isReadOnly && labelList.length > 0 && doc.dataRows.length > 0) {
      sheet.SetValidation(
        {
          start: { row: FIRST_DATA_ROW, column: standardCol.gridColumnIndex },
          end: { row: FIRST_DATA_ROW + doc.dataRows.length - 1, column: standardCol.gridColumnIndex },
        },
        labelList,
        true,
      );
    }

    // Phase 20 Task 1: explicit widths, sized from the header/data only (see
    // computeColumnWidths' own comment for why NOT native auto-size).
    const widths = computeColumnWidths(doc);
    widths.forEach((width, columnIndex) => sheet.SetColumnWidth(columnIndex, width, true));

    // Phase 20 Task 3: pin both header rows always; pin column 0 only when
    // it's actually the standard picker (see deriveFreezeColumnCount).
    sheet.Freeze(doc.totalColumns > 0 ? 2 : 0, deriveFreezeColumnCount(layout));
  }, true);

  return doc;
}

export const RecordingGrid = forwardRef<RecordingGridHandle, RecordingGridProps>(
  ({ template, rows, isReadOnly = false, onRowsChange, standardOptions = [], standardLabels, columnUnits, conversionRules, conversionSnapshots, onCellSelect, className }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const sheetRef = useRef<EmbeddedSpreadsheet | null>(null);
    // Phase 83A (temporary, removed in 83B): key monitor only with `keylog=1` in the URL, read once at mount.
    const [showMonitor] = useState(
      () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('keylog') === '1',
    );
    const layoutRef = useRef<GridLayout>(buildGridLayout(template));
    // Phase 21 Task 2: `defaultRowCount` is no longer a display-time floor —
    // it only bounds a NEW draft's starting seed (calibrationRecordService's
    // own DRAFT_STARTING_ROW_CAP). Here the grid always shows exactly the
    // rows it was given, min 1 so there is always at least one row to
    // click into.
    const rowCountRef = useRef<number>(Math.max(rows.length, 1));
    // `standardOptions` (draft, live, also drives the picker) takes priority
    // over `standardLabels` (read-only, frozen, display only) — a caller
    // should only ever provide one of the two, per the props doc above.
    // Loaded/built once per record session (ADR-014 Phase 13 Task 3) and this
    // component itself mounts once per record (file header) — captured once
    // here, at mount, for the same reason. Native validation (applyLayout,
    // addRow) is additionally gated on `!isReadOnly`, so a read-only grid
    // never gets a picker even though this map is still populated for display.
    const standardLabelsRef = useRef<StandardLabelMap>(
      standardOptions.length > 0 ? buildStandardLabelMap(standardOptions) : (standardLabels ?? {}),
    );
    const standardKeyByLabelRef = useRef<Record<string, string>>(invertStandardLabels(standardLabelsRef.current));
    // Captured once at mount, same as rows/standardLabels above — see the
    // columnUnits prop doc for why the caller must key on it to see updates.
    const columnUnitsRef = useRef<Record<string, string>>(columnUnits ?? {});
    const conversionRulesRef = useRef<ConversionRule[]>(conversionRules ?? []);
    const conversionSnapshotsRef = useRef<Record<string, ConversionCellSnapshot>>(conversionSnapshots ?? {});
    // The header's resolved EFFECTIVE unit per column (ADR-015 D8 step 3) —
    // same resolution `buildGridDocument` uses for header text, computed
    // once here so `updateComputedValues` (which bypasses buildGridDocument
    // entirely) can look up each formula column's target unit without
    // re-resolving a 'sameAs' chain per cell.
    const unitByKeyRef = useRef<Record<string, string | undefined>>(resolveColumnUnitMap(template, columnUnitsRef.current));
    // Phase 21 Task 4a: the main sheet's own ID and the (optional) Summary
    // sheet's ID — see the mount effect's own comment for why every
    // cross-tab-safe address needs this once a second sheet can exist.
    const mainSheetIdRef = useRef<number | null>(null);
    const summarySheetIdRef = useRef<number | null>(null);

    const onRowsChangeRef = useRef(onRowsChange);
    useEffect(() => {
      onRowsChangeRef.current = onRowsChange;
    }, [onRowsChange]);

    const onCellSelectRef = useRef(onCellSelect);
    useEffect(() => {
      onCellSelectRef.current = onCellSelect;
    }, [onCellSelect]);

    // Phase 19 — the write/event feedback-loop guards. See
    // docs/PHASE_19_PROMPT_FIX_GRID_FEEDBACK_LOOP.md for the full analysis;
    // both are required, each catches a different timing:
    // - isProgrammaticWriteRef (Task 2a): set around every programmatic
    //   write below, checked first in the subscription handler. Catches
    //   SYNCHRONOUS re-entry — if TREB's document-change timing ever became
    //   synchronous, this alone would stop the cycle.
    // - lastEmittedRowsRef + rowsEqual (Task 2b): TREB's actual timing is
    //   asynchronous (confirmed from source — two stacked microtask
    //   deferrals), so by the time a write-triggered document-change fires,
    //   isProgrammaticWriteRef has already been cleared by its own
    //   `finally`. This is the guard that actually breaks THIS cycle: a
    //   re-triggered event whose extracted rows match what was last
    //   reported is dropped rather than re-emitted.
    const isProgrammaticWriteRef = useRef(false);
    const lastEmittedRowsRef = useRef<RecordRow[] | null>(null);

    /**
     * Phase 82 correction 2: the size each sheet is cut to and its box fitted
     * to — Summary: one row per summary field x 2 columns; Sheet 1: the header
     * rows + the record's rows x the template's columns. Never below 1 x 1.
     */
    function targetSizeFor(isSummary: boolean): SheetSize {
      return isSummary
        ? { rows: Math.max(1, template.summaryFields.length), columns: SUMMARY_COLUMN_COUNT }
        : { rows: Math.max(1, FIRST_DATA_ROW + rowCountRef.current), columns: Math.max(1, layoutRef.current.columns.length) };
    }

    /**
     * Phase 82 correction 2 (M3): fit the box to the ACTIVE sheet at its target
     * size; with `trim`, then cut that sheet back to it. `trim` is for a tab
     * switch / zoom, where TREB has already laid the sheet out in the old box
     * and may have created cells past its end (see the block at the top).
     */
    function refitActiveSheet(trim: boolean) {
      const sheet = sheetRef.current;
      const container = containerRef.current;
      if (!sheet || !container) return;
      const id = activeSheetId(sheet);
      if (id === undefined) return;
      let data = serializedSheets(sheet).find((s) => s?.id === id);
      if (!data) return;
      const isSummary = summarySheetIdRef.current !== null && id === summarySheetIdRef.current;
      if (trim && isSummary) {
        // Phase 88C4 correction (owner ruling A): the columns fit their text BEFORE the box
        // is fitted and the sheet trimmed. Read the sheet again: its widths changed, and a
        // width change can lay out and draw at once (grid.ts:8109-8122), creating cells the
        // trim below then cuts.
        isProgrammaticWriteRef.current = true;
        try {
          fitSummaryColumnsToText(sheet, data);
        } finally {
          isProgrammaticWriteRef.current = false;
        }
        data = serializedSheets(sheet).find((s) => s?.id === id);
        if (!data) return;
      }
      const target = targetSizeFor(isSummary);
      fitBoxToSheet(container, sheet, data, target, boxRowCap(isSummary));
      if (!trim) return;
      isProgrammaticWriteRef.current = true;
      try {
        trimActiveSheet(sheet, sizeOf(data), target.rows, target.columns);
      } finally {
        isProgrammaticWriteRef.current = false;
      }
    }

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const layout = buildGridLayout(template);
      layoutRef.current = layout;

      const seedRowCount = Math.max(rows.length, 1);
      const seedRows: RecordRow[] = Array.from({ length: seedRowCount }, (_, i) => rows[i] ?? {});
      rowCountRef.current = seedRowCount;

      // Phase 21 Task 4a: a Summary tab needs `tab_bar` on to be reachable at
      // all — only turned on when there's something to show there, so a
      // template with no summary fields keeps the exact prior appearance.
      const hasSummaryFields = template.summaryFields.length > 0;
      // Phase 82: TREB first lays out at today's full height (the new sheets
      // are 30 rows, taller than this); the box is fitted before each trim.
      container.style.height = `${GRID_MAX_HEIGHT_PX}px`;
      const sheet: EmbeddedSpreadsheet = TREB.CreateSpreadsheet({
        container,
        // Phase 82 (M1/M2): the sheet never grows when the cursor moves past
        // its last row or column — see the TREB facts block at the top.
        expand: false,
        toolbar: false,
        formula_bar: false,
        headers: false,
        tab_bar: hasSummaryFields,
        undo: true,
        in_cell_editor: !isReadOnly,
        // Phase 49K correction: TREB's AddSheet adds NO sheet unless add_tab
        // is on (treb-grid grid_base.ts AddSheetInternal: "add tab option not
        // set or false") and then returns the LAST existing sheet's id — Sheet
        // 1's — so the Summary labels and values were written over Sheet 1.
        // On only when there is a Summary tab to add; its add/delete buttons
        // are hidden just below, so nobody can add or delete a tab.
        add_tab: hasSummaryFields,
        file_menu: false,
        export: false,
        chart_menu: false,
      });
      sheetRef.current = sheet;
      // Phase 88C4 (F1): TREB's table sort button sits inside `.treb-grid` at 100-114 px, hidden only
      // by opacity, so it made the scroll content at least 114 px tall (see the block at the top).
      // This grid has no tables; take the button out of layout so a box that fits its rows cannot scroll.
      const sortButton = container.querySelector<HTMLElement>('.treb-sort-button');
      if (sortButton) sortButton.style.display = 'none';
      if (hasSummaryFields) {
        container
          .querySelectorAll<HTMLElement>('[data-command="add-tab"], [data-command="delete-tab"]')
          .forEach((button) => {
            button.style.display = 'none';
          });
      }

      // Phase 21 Task 4a: this document's own (main) sheet ID — captured
      // once so every read/write below can address it EXPLICITLY rather
      // than implicitly targeting "whichever sheet happens to be active".
      // That distinction only matters once a second sheet exists (below):
      // without it, a technician who switches to the Summary tab while a
      // background recalculation writes computed values, or while the
      // document-change subscription re-reads row data, would silently hit
      // the wrong sheet. `GetSheetID` is public (ADR-007).
      const mainSheetId = sheet.GetSheetID(0);
      mainSheetIdRef.current = mainSheetId ?? null;
      // Renamed before Subscribe is attached, like every other mount-time write.
      sheet.RenameSheet(0, MAIN_SHEET_NAME);

      applyLayout(sheet, layout, template, seedRows, standardLabelsRef.current, isReadOnly, columnUnitsRef.current, conversionRulesRef.current, conversionSnapshotsRef.current);

      // Phase 21 Task 4a: Summary Fields as their own tab. Summary values
      // are per-record, not per-row (ADR-010) — unlike a per-SECTION tab
      // (Task 4b), there is no row-alignment question here at all: this
      // sheet has no rows to keep in lockstep with anything. Labels are
      // seeded once, here; VALUES are written by `updateSummaryValues`
      // (called by the parent whenever its live recalculation produces a
      // new `summary` — see useLiveRecalculation.ts), the same "seed once,
      // then an imperative write-back handle" split `updateComputedValues`
      // already uses for formula columns.
      // Scope note: only the document-change subscription's read (above) is
      // qualified with `mainSheetId` — that is the one call whose result
      // reaches `onRowsChange` and therefore the persisted record. The
      // OTHER writes below (`updateComputedValues`, `addRow`,
      // `deleteSelectedRow`) still target "whichever sheet is active" if a
      // technician switches to the Summary tab mid-session; the worst case
      // is a stale/misdirected write to a tab whose own content is fully
      // recomputed on the next `updateSummaryValues` call, not a corrupted
      // record — UNVERIFIED beyond that reasoning; not exercised by a real
      // browser session in this phase.
      if (hasSummaryFields) {
        const summarySheetId = sheet.AddSheet('Summary');
        summarySheetIdRef.current = summarySheetId;
        sheet.Batch(() => {
          template.summaryFields.forEach((field, i) => {
            sheet.SetRange({ row: i, column: 0, sheet_id: summarySheetId }, field.label || field.id);
            sheet.ApplyStyle(
              { start: { row: i, column: 0, sheet_id: summarySheetId }, end: { row: i, column: 0, sheet_id: summarySheetId } },
              { bold: true, locked: true },
              true,
            );
          });
          // Phase 53: both columns (label, value) bordered, every row.
          applyGridBorders(sheet, {
            start: { row: 0, column: 0, sheet_id: summarySheetId },
            end: { row: template.summaryFields.length - 1, column: 1, sheet_id: summarySheetId },
          });
        }, true);
      }

      // Phase 82: cut each sheet to its own rows and columns, while it is the
      // ACTIVE sheet (DeleteRows/DeleteColumns name no sheet). Before Subscribe,
      // like every other mount-time write. Correction 2: the box is fitted to
      // the sheet's target size BEFORE its trim — DeleteRows lays out inside the
      // call, and a box larger than the sheet would be padded with new rows.
      if (hasSummaryFields) {
        // Summary is still active here (AddSheet made it so).
        const summaryData = serializedSheets(sheet)[1];
        const summaryTarget = targetSizeFor(true);
        fitBoxToSheet(container, sheet, summaryData, summaryTarget, boxRowCap(true));
        trimActiveSheet(sheet, sizeOf(summaryData), summaryTarget.rows, summaryTarget.columns);
        // Phase 49K correction: AddSheet also makes the new sheet the active
        // one, so the technician would land on Summary and every write that
        // names no sheet would go there. Back to Sheet 1, which is still index 0.
        // (The Summary-sized box is smaller than the untrimmed Sheet 1, >= 30 rows.)
        sheet.ActivateSheet(0);
      }
      // Read after ActivateSheet(0): its layout ran in the box as it was then.
      const mainData = serializedSheets(sheet)[0];
      const mainTarget = targetSizeFor(false);
      fitBoxToSheet(container, sheet, mainData, mainTarget, boxRowCap(false));
      trimActiveSheet(sheet, sizeOf(mainData), mainTarget.rows, mainTarget.columns);

      // Phase 58A: let the tablet keyboard appear (see setEditorInputMode's
      // comment). A read-only grid keeps TREB's 'none'.
      if (!isReadOnly) setEditorInputMode(container, 'text');

      // Phase 20 Task 4: TREB's own doc says Resize() "should be called
      // automatically by a resize observer set in the containing tag class"
      // — but CreateSpreadsheet is handed a plain div here, so nothing does
      // it. This also covers the mount-time case: banners above the grid
      // (unit-mismatch warning, recovery banner) can still be settling their
      // own height when TREB first measures its container.
      const resizeObserver = new ResizeObserver(() => {
        sheet.Resize();
      });
      resizeObserver.observe(container);

      // Phase 33 Task 3: subscribed UNCONDITIONALLY now (was `!isReadOnly`
      // only) — a `selection` event is navigation, not editing, and a trace
      // must be reachable on a read-only (committed-or-later) record too.
      // The document-change branch below keeps its exact prior isReadOnly
      // gate; nothing about the write-path behavior changes.
      const token: number = sheet.Subscribe((event: EmbeddedSheetEvent) => {
        // Phase 82 correction 2: a tab switch (or a zoom) has already laid the
        // new sheet out in the old box — fit the box to it and trim it again.
        if (event.type === 'view-change') {
          refitActiveSheet(true);
          return;
        }
        if (event.type === 'selection') {
          if (event.reason === 'sheet-change') refitActiveSheet(true);
          onCellSelectRef.current?.(resolveSelectedTraceableCell(sheet, layoutRef.current, template, summarySheetIdRef.current));
          if (!isReadOnly) {
            setEditorInputMode(container, editorInputModeForSelection(sheet, layoutRef.current, summarySheetIdRef.current));
          }
          return;
        }
        if (event.type !== 'document-change' || isReadOnly) return;
        // Task 2a: drop any event that fires WHILE we are mid-write —
        // catches synchronous re-entry (see the ref's own comment above).
        if (isProgrammaticWriteRef.current) return;
        const currentLayout = layoutRef.current;
        const totalColumns = currentLayout.columns.length;
        const rowCount = rowCountRef.current;
        if (totalColumns === 0 || rowCount === 0) return;
        // Phase 21 Task 4a: explicitly the MAIN sheet, regardless of which
        // tab is currently active — see mainSheetIdRef's own comment.
        const raw = sheet.GetRange({
          start: { row: FIRST_DATA_ROW, column: 0, sheet_id: mainSheetId },
          end: { row: FIRST_DATA_ROW + rowCount - 1, column: totalColumns - 1, sheet_id: mainSheetId },
        });
        const values = normalizeRangeValues(raw, rowCount, totalColumns);
        const nextRows = extractInputRows(
          currentLayout,
          values as Array<Array<string | number | boolean | undefined>>,
          standardKeyByLabelRef.current,
        );
        // Task 2b: drop a re-triggered event that carries the SAME input
        // values as what we already reported — this is what actually
        // ends the async cycle (see the ref's own comment above).
        if (rowsEqual(nextRows, lastEmittedRowsRef.current)) return;
        lastEmittedRowsRef.current = nextRows;
        onRowsChangeRef.current?.(nextRows);
      });

      return () => {
        resizeObserver.disconnect();
        if (token !== null) {
          try {
            sheet.Cancel(token);
          } catch {
            // ignore
          }
        }
        sheetRef.current = null;
      };
      // Intentionally mount once: identity changes are handled by the parent
      // remounting via `key` (see file header comment).
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /**
     * Shared by `updateComputedValues` and Phase 23 Task 1's `updateHeaders`
     * — writes every formula column's DISPLAY value for `rowCount` rows,
     * applying ADR-015 D8's conversion pipeline and the matching
     * quiet/prominent/failure style. Extracted so both callers use the
     * IDENTICAL per-cell style logic: `updateHeaders` re-rendering a
     * converted column after a unit change re-applies `COMPUTED_CELL_STYLE`
     * (which carries the formula role tint) or the error/failure styles
     * exactly as a normal recalculation would, with no second definition
     * that could drift and no separate "reapply the role tint" step needed.
     * Caller is responsible for the isProgrammaticWriteRef guard and Batch.
     */
    /**
     * Phase 49K correction: `area` pinned to Sheet 1. Once a real Summary tab
     * exists, the technician can be standing on it; a write naming no sheet
     * goes to the ACTIVE one, so every main-grid read/write after mount names
     * Sheet 1 explicitly (TREB keeps a given `sheet_id`: grid_base.ts
     * NormalizeCommands fills it in only when absent).
     */
    function onMainSheet(area: IArea): IArea {
      const sheet_id = mainSheetIdRef.current ?? undefined;
      return { start: { ...area.start, sheet_id }, end: { ...area.end } };
    }

    /** The same, for one cell. */
    function cellOnMainSheet(address: { row: number; column: number }): { row: number; column: number; sheet_id?: number } {
      return { ...address, sheet_id: mainSheetIdRef.current ?? undefined };
    }

    function writeFormulaColumnValues(
      sheet: EmbeddedSpreadsheet,
      layout: GridLayout,
      rowResults: Array<Record<string, MockupCellResult>>,
      rowCount: number,
    ) {
      const dividerColumns = sectionDividerColumns(layout);
      for (const col of layout.columns) {
        if (col.column.type !== 'formula') continue;
        const columnValues: CellValue[][] = [];
        for (let i = 0; i < rowCount; i++) {
          const cell = rowResults[i]?.[col.key];
          const row = FIRST_DATA_ROW + i;
          const isInvalid = cell?.error?.kind === 'invalid-computation';
          let style: CellStyle = isInvalid ? INVALID_COMPUTATION_STYLE : COMPUTED_CELL_STYLE;
          let outValue: CellValue | undefined;

          if (isInvalid) {
            outValue = cell!.error!.message;
          } else if (cell?.error) {
            // awaiting-input: quiet — no value, no decoration.
            outValue = undefined;
          } else {
            const value = cell?.value;
            // ADR-015 D9/D8: only a formula column that opted in, and
            // only a genuinely numeric raw value — a string/null cell
            // value passes through untouched, same as before this phase.
            if (col.column.conversionEnabled && typeof value === 'number') {
              const result = convertColumnDisplayValue({
                rawValue: value,
                column: col.column,
                targetUnit: unitByKeyRef.current[col.key],
                rules: conversionRulesRef.current,
              });
              outValue = result.displayValue;
              if (result.failure) style = CONVERSION_FAILURE_STYLE;
            } else {
              outValue = value === null || value === undefined ? undefined : (value as CellValue);
            }
          }
          sheet.ApplyStyle(
            onMainSheet({ start: { row, column: col.gridColumnIndex }, end: { row, column: col.gridColumnIndex } }),
            style,
            false,
          );
          // Phase 53: the delta:false write above dropped this cell's border
          // (and a divider, if this is a divider column); put them back. The
          // re-border also clears the next column's divider on this row.
          applyGridBorders(sheet, onMainSheet({ start: { row, column: col.gridColumnIndex }, end: { row, column: col.gridColumnIndex } }));
          for (const column of dividerColumns) {
            if (column === col.gridColumnIndex || column === col.gridColumnIndex + 1) {
              applySectionDivider(sheet, onMainSheet({ start: { row, column }, end: { row, column } }));
            }
          }
          columnValues.push([outValue]);
        }
        sheet.SetRange(
          onMainSheet({ start: { row: FIRST_DATA_ROW, column: col.gridColumnIndex }, end: { row: FIRST_DATA_ROW + rowCount - 1, column: col.gridColumnIndex } }),
          columnValues,
        );
      }
    }

    useImperativeHandle(
      ref,
      () => ({
        updateComputedValues(rowResults: Array<Record<string, MockupCellResult>>, currentRows?: RecordRow[]) {
          const sheet = sheetRef.current;
          if (!sheet) return;
          const layout = layoutRef.current;
          const rowCount = Math.min(rowCountRef.current, rowResults.length);
          if (rowCount === 0) return;

          // Task 2a: every write below is programmatic — guard it, and
          // ALWAYS clear the flag even if a write throws (Test 4), so the
          // subscription isn't left permanently deaf to real user edits.
          isProgrammaticWriteRef.current = true;
          try {
            // Phase 20 Task 5: Batch goes INSIDE this try/finally, never
            // around it — the re-entrancy flag must span every write below
            // exactly as it did before batching. `Batch`'s callback runs
            // SYNCHRONOUSLY (confirmed from source: treb-grid/src/types/
            // grid.js's `Batch` calls `func()` directly, no deferral), so
            // this changes nothing about when the flag is set/cleared —
            // it only coalesces the resulting document-change publish from
            // many events into one, which the async guard (Task 2b,
            // rowsEqual) is unaffected by either way.
            sheet.Batch(() => {
            writeFormulaColumnValues(sheet, layout, rowResults, rowCount);

            // Re-sync the `standard` column's DISPLAYED label from the row's
            // current stored key (see file header). This is the ONE write-back
            // path for that column — never written from inside the
            // document-change subscription itself, to avoid feeding a
            // programmatic write back into that same subscription.
            if (currentRows) {
              const standardCol = findStandardColumn(layout);
              if (standardCol) {
                const labels = standardLabelsRef.current;
                const columnValues: CellValue[][] = [];
                for (let i = 0; i < rowCount; i++) {
                  const key = currentRows[i]?.[standardCol.key];
                  columnValues.push([typeof key === 'string' && key ? (labels[key] ?? key) : undefined]);
                }
                sheet.SetRange(
                  onMainSheet({ start: { row: FIRST_DATA_ROW, column: standardCol.gridColumnIndex }, end: { row: FIRST_DATA_ROW + rowCount - 1, column: standardCol.gridColumnIndex } }),
                  columnValues,
                );
              }
            }
            }, true);
          } finally {
            isProgrammaticWriteRef.current = false;
          }
        },
        addRow() {
          const sheet = sheetRef.current;
          if (!sheet) return;
          const layout = layoutRef.current;
          const totalColumns = layout.columns.length;
          if (totalColumns === 0) return;
          const newRowIndex = FIRST_DATA_ROW + rowCountRef.current;

          // Task 2a/5: addRow shares the same guard — its writes (a blank
          // row, the inherited standard-column label, native validation)
          // are just as capable of triggering a document-change as
          // updateComputedValues' are. Batch is inside the try/finally for
          // the same reason as above — it runs synchronously, so it doesn't
          // change when the flag is set or cleared.
          isProgrammaticWriteRef.current = true;
          try {
            sheet.Batch(() => {
            sheet.SetRange(
              onMainSheet({ start: { row: newRowIndex, column: 0 }, end: { row: newRowIndex, column: totalColumns - 1 } }),
              [Array.from({ length: totalColumns }, () => undefined)],
            );

            // Phase 22 Task 1 fix: `applyLayout`'s role tint only ever
            // covered the rows present AT MOUNT (buildGridDocument's
            // columnRoles) — a row added afterward via this method never
            // went through that seeding again, so it rendered white/blank
            // with no tint at all until this. Same role definition
            // (`columnRoleFor`) buildGridDocument itself uses, so the two
            // can never drift apart.
            for (const col of layout.columns) {
              sheet.ApplyStyle(
                onMainSheet({ start: { row: newRowIndex, column: col.gridColumnIndex }, end: { row: newRowIndex, column: col.gridColumnIndex } }),
                ROLE_STYLE[columnRoleFor(col.column)],
                true,
              );
            }

            // Phase 53: the new row's borders, then its section dividers —
            // 'all' just set each divider column's border_left back to thin.
            applyGridBorders(sheet, onMainSheet({ start: { row: newRowIndex, column: 0 }, end: { row: newRowIndex, column: totalColumns - 1 } }));
            for (const column of sectionDividerColumns(layout)) {
              applySectionDivider(sheet, onMainSheet({ start: { row: newRowIndex, column }, end: { row: newRowIndex, column } }));
            }

            // ADR-013 D3: a new row inherits the previous row's reference
            // standard. A run usually works through a range on one standard
            // before switching, so this is right far more often than not — and
            // it is the ADR's stated mitigation for the per-row picker costing
            // more clicks than the workbook's one-selection-per-sheet. Copying
            // cell-to-cell (rather than through RecordRow) carries the LABEL
            // text directly, so no key translation is needed here.
            const standardColumn = findStandardColumn(layout);
            if (standardColumn && rowCountRef.current > 0) {
              const previousRowIndex = newRowIndex - 1;
              const previous = sheet.GetRange(cellOnMainSheet({ row: previousRowIndex, column: standardColumn.gridColumnIndex }));
              if (typeof previous === 'string' && previous) {
                sheet.SetRange(cellOnMainSheet({ row: newRowIndex, column: standardColumn.gridColumnIndex }), previous);
              }
            }

            // `applyLayout`'s SetValidation only covers the rows present at
            // mount — a row added afterward needs its own cell added to the
            // native list-validation target, or it would accept free text.
            const labelList = Object.values(standardLabelsRef.current);
            if (standardColumn && labelList.length > 0) {
              sheet.SetValidation(
                onMainSheet({ start: { row: newRowIndex, column: standardColumn.gridColumnIndex }, end: { row: newRowIndex, column: standardColumn.gridColumnIndex } }),
                labelList,
                true,
              );
            }
            }, true);
          } finally {
            isProgrammaticWriteRef.current = false;
          }

          rowCountRef.current += 1;
          // Phase 82 correction 2: the box grows only now, after the sheet has
          // (its layout runs a microtask later; see the block at the top).
          refitActiveSheet(false);
        },
        deleteSelectedRow() {
          const sheet = sheetRef.current;
          if (!sheet || isReadOnly) return;
          const layout = layoutRef.current;
          const totalColumns = layout.columns.length;
          if (totalColumns === 0) return;

          // `GetSelection` is TREB's public API for this (`GetSelectionReference`
          // is marked @internal in its own .d.ts — not used, per ADR-007).
          // `qualified: false` keeps the label a plain "A3" / "A3:C5" with no
          // sheet-name prefix; only the anchor row (the first number in the
          // label) matters here.
          const label = sheet.GetSelection(false);
          const match = /^[A-Z]+(\d+)/.exec(label);
          if (!match) {
            window.alert('Select a row first, then try again.');
            return;
          }
          // Phase 49K correction: DeleteRows acts on the ACTIVE sheet, so a
          // selection on the Summary tab must never delete a Sheet 1 row.
          if (isSummarySelection(sheet, sheet.GetSelection(true), summarySheetIdRef.current)) {
            window.alert('Select a row on Sheet 1 first, then try again.');
            return;
          }
          const rowIndex = parseInt(match[1], 10) - 1; // GetSelection's row is 1-based

          if (rowIndex < FIRST_DATA_ROW) {
            window.alert('Cannot delete a header row.');
            return;
          }
          const dataRowIndex = rowIndex - FIRST_DATA_ROW;
          if (dataRowIndex >= rowCountRef.current) {
            window.alert('Select a data row first, then try again.');
            return;
          }
          if (rowCountRef.current <= 1) {
            window.alert('Cannot delete the last remaining row.');
            return;
          }

          // Does the selected row currently hold data? Read it back the same
          // way the document-change subscription does, so the confirmation
          // names it accurately rather than guessing from stale parent state.
          const raw = sheet.GetRange(onMainSheet({
            start: { row: rowIndex, column: 0 },
            end: { row: rowIndex, column: totalColumns - 1 },
          }));
          const values = normalizeRangeValues(raw, 1, totalColumns);
          const [selectedRow] = extractInputRows(
            layout,
            values as Array<Array<string | number | boolean | undefined>>,
            standardKeyByLabelRef.current,
          );
          const hasData = Object.values(selectedRow).some((v) => v !== null && v !== undefined && v !== '');
          const displayRowNumber = dataRowIndex + 1;

          const confirmed = window.confirm(
            hasData
              ? `Delete row ${displayRowNumber}? It holds data — this cannot be undone.`
              : `Delete row ${displayRowNumber}? It is empty.`,
          );
          if (!confirmed) return;

          // Task 2a: the delete write goes through the SAME guard as every
          // other programmatic write — a delete that bypassed it would
          // reopen Phase 19's loop exactly as an unguarded SetRange would.
          // Phase 82 correction 2: DeleteRows lays out inside the call, so the
          // box shrinks FIRST, to Sheet 1 without this row (Sheet 1 is active:
          // a Summary selection was refused above).
          const container = containerRef.current;
          if (container) {
            const mainData = serializedSheets(sheet).find((s) => s?.id === mainSheetIdRef.current);
            const target = targetSizeFor(false);
            fitBoxToSheet(container, sheet, mainData, { rows: Math.max(1, target.rows - 1), columns: target.columns }, boxRowCap(false), rowIndex);
          }
          isProgrammaticWriteRef.current = true;
          try {
            sheet.DeleteRows(rowIndex, 1);
          } finally {
            isProgrammaticWriteRef.current = false;
          }
          rowCountRef.current -= 1;
          refitActiveSheet(false);

          // Re-emit the current rows explicitly, rather than relying solely
          // on the later async document-change (Phase 19) to eventually
          // pick up the shrunk range — matches lastEmittedRowsRef so that
          // deferred event is recognized as a duplicate and dropped, not
          // fired a second time.
          const remainingRowCount = rowCountRef.current;
          let nextRows: RecordRow[] = [];
          if (remainingRowCount > 0) {
            const rawAfter = sheet.GetRange(onMainSheet({
              start: { row: FIRST_DATA_ROW, column: 0 },
              end: { row: FIRST_DATA_ROW + remainingRowCount - 1, column: totalColumns - 1 },
            }));
            const valuesAfter = normalizeRangeValues(rawAfter, remainingRowCount, totalColumns);
            nextRows = extractInputRows(
              layout,
              valuesAfter as Array<Array<string | number | boolean | undefined>>,
              standardKeyByLabelRef.current,
            );
          }
          lastEmittedRowsRef.current = nextRows;
          onRowsChangeRef.current?.(nextRows);
        },
        updateSummaryValues(summary: Record<string, MockupCellResult>) {
          const sheet = sheetRef.current;
          const summarySheetId = summarySheetIdRef.current;
          if (!sheet || summarySheetId === null) return;

          // Task 2a: same guard as every other programmatic write — this
          // still fires document-change (it's the same embedded document),
          // so it must not bypass the loop guard just because it targets a
          // different sheet.
          isProgrammaticWriteRef.current = true;
          try {
            sheet.Batch(() => {
              template.summaryFields.forEach((field, i) => {
                const cell = summary[field.id];
                const isInvalid = cell?.error?.kind === 'invalid-computation';
                const style: CellStyle = isInvalid ? INVALID_COMPUTATION_STYLE : COMPUTED_CELL_STYLE;
                let outValue: CellValue | undefined;

                if (isInvalid) {
                  outValue = cell!.error!.message;
                } else if (cell?.error) {
                  outValue = undefined; // awaiting-input: quiet, same as a formula column
                } else {
                  const value = cell?.value;
                  outValue = value === null || value === undefined ? undefined : (value as CellValue);
                }

                sheet.ApplyStyle(
                  { start: { row: i, column: 1, sheet_id: summarySheetId }, end: { row: i, column: 1, sheet_id: summarySheetId } },
                  style,
                  false,
                );
                // Phase 53: the delta:false write above dropped the border.
                applyGridBorders(sheet, {
                  start: { row: i, column: 1, sheet_id: summarySheetId },
                  end: { row: i, column: 1, sheet_id: summarySheetId },
                });
                sheet.SetRange({ row: i, column: 1, sheet_id: summarySheetId }, outValue);
              });
            }, true);
          } finally {
            isProgrammaticWriteRef.current = false;
          }
          // Phase 88C4 correction (owner ruling A): with the Summary tab on screen, the new
          // values may be wider (or narrower) than column B. Fit the columns again, then the
          // box, then cut back to 2 columns.
          if (activeSheetId(sheet) === summarySheetId) refitActiveSheet(true);
        },
        scrollToSection(sectionId: string) {
          const sheet = sheetRef.current;
          if (!sheet) return;
          const firstColumn = layoutRef.current.columns.find((c) => c.sectionId === sectionId);
          if (!firstColumn) return;
          // A pure viewport move, not a document write — ScrollTo doesn't
          // mutate cell data or structure, so this deliberately does NOT go
          // through isProgrammaticWriteRef (nothing here can trigger
          // document-change; the Subscribe handler ignores every event type
          // other than 'document-change' regardless).
          sheet.ScrollTo({ row: FIRST_DATA_ROW, column: firstColumn.gridColumnIndex }, { x: true, y: false });
        },
        updateHeaders(columnUnits: Record<string, string>, rowResults: Array<Record<string, MockupCellResult>>) {
          const sheet = sheetRef.current;
          if (!sheet) return;
          const layout = layoutRef.current;

          // Phase 23 Task 1: `columnUnits` is read once at mount by every
          // OTHER path (buildGridDocument's header text, updateComputedValues'
          // conversion target) — this is the ONE place it changes after
          // mount without a remount, so both refs derived from it must be
          // refreshed here before anything below reads them.
          columnUnitsRef.current = columnUnits;
          unitByKeyRef.current = resolveColumnUnitMap(template, columnUnits);

          isProgrammaticWriteRef.current = true;
          try {
            sheet.Batch(() => {
              // Column-header row (row 1) only — row 0 (section labels)
              // never carries a unit. Same "ƒ " marker + joinLabelAndUnit
              // buildGridDocument uses, so header text can never read
              // differently here than it would at a fresh mount.
              const columnHeaderRow = layout.columns.map((c) => {
                const base = joinLabelAndUnit(c.column, unitByKeyRef.current[c.key]);
                return c.column.type === 'formula' ? `ƒ ${base}` : base;
              });
              sheet.SetRange(
                onMainSheet({ start: { row: 1, column: 0 }, end: { row: 1, column: Math.max(0, layout.columns.length - 1) } }),
                [columnHeaderRow],
              );

              // ADR-015 D8: re-render every conversion-enabled formula
              // column's DISPLAY value against the NEW target unit, from
              // the SAME raw rowResults the caller's live recalculation
              // already holds — never re-read from the grid (which would
              // already be old-unit-converted, not raw) and never an input
              // cell (D1: conversion is display-only).
              const rowCount = Math.min(rowCountRef.current, rowResults.length);
              if (rowCount > 0) {
                writeFormulaColumnValues(sheet, layout, rowResults, rowCount);
              }
            }, true);
          } finally {
            isProgrammaticWriteRef.current = false;
          }
        },
      }),
      [],
    );

    // Phase 82: the height is no longer a class — the mount effect sets it
    // inline (500 px while TREB first lays out, then fitted to the active
    // sheet: height up to 10 data rows (Phase 88C4), width up to the
    // parent's; see refitActiveSheet). The callers pass "w-full" too.
    return (
      <>
        <div ref={containerRef} className={className || 'w-full'} />
        {showMonitor && (
          <GridKeyMonitor getContainer={() => containerRef.current} getSheet={() => sheetRef.current} />
        )}
      </>
    );
  },
);

RecordingGrid.displayName = 'RecordingGrid';

export default RecordingGrid;
