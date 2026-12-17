/**
 * PDF Template Builder Types
 * Data models for the PDF template builder (replaces old PDF settings)
 */

import type { User } from '../../types';

/**
 * PDF element types
 */
export type PdfElementType =
  | 'text'
  | 'line'
  | 'rectangle'
  | 'image'
  | 'checkbox'
  | 'chart'
  | 'equipment-table'
  | 'documents-table'
  | 'training-table'
  | 'treb-table'
  | 'record-table'
  | 'standards-table'
  | 'lab-equipment-table';

/** How an element participates in template-page overflow / continuation pages. Default: tables behave as dynamic when omitted (see renderer). */
export type PdfElementOverflowRole = 'static' | 'dynamic';
export type PdfElementPaginationMode = 'static' | 'dynamic';

/**
 * Data source for PDF elements
 */
export interface PdfElementDataSource {
  type: string; // e.g., 'certificate.title', 'equipment.name', 'static'
  key: string; // Data source key
  [key: string]: any; // Additional properties
}

/**
 * Base PDF element
 */
export interface PdfElement {
  id: string;
  type: PdfElementType;
  x: number;
  y: number;
  width?: number; // For rectangle and image
  height?: number; // For rectangle and image
  /** When set, controls overflow pagination (continuation pages for the same template page). */
  overflowRole?: PdfElementOverflowRole;
  /** New overflow control. Backward-compatible with overflowRole. */
  paginationMode?: PdfElementPaginationMode;
  /** Repaint full element on continuation pages when this element itself has no remaining slice. */
  repeatOnOverflowPages?: boolean;
  /** Optional ordering hint when multiple dynamic elements share a page. Lower draws/plans first. */
  overflowPriority?: number;
  dataSource?: PdfElementDataSource;
  /** When true, changing width or height in the Properties Panel proportionally adjusts the other dimension. */
  lockAspectRatio?: boolean;
  /** Editor-only name shown in the Layers list. Never read by the renderer. */
  layerName?: string;
  /** Editor-only group (groups.ts): every member has the same id. Never read by the renderer. */
  groupId?: string;
  /** Editor-only group name shown in Layers. Same on every member. Never read by the renderer. */
  groupName?: string;
  /**
   * Phase 50D1. Print this element only when the record's direction was (or
   * was NOT) performed. Absent = always. Evaluated by directionRule.ts.
   */
  directionRule?: PdfDirectionRule;
  [key: string]: any; // Type-specific properties
}

/**
 * Phase 50D1. "Performed" = the record's `directions` holds `directionId`
 * (commit and the draft preview never store an unticked direction).
 */
export type PdfDirectionRule = { directionId: string; when: 'performed' | 'notPerformed' };

/**
 * Text element
 */
export interface TextElement extends PdfElement {
  type: 'text';
  font?: string;
  fontSize?: number;
  fontWeight?: number | string; // 100-900 or 'normal', 'bold'
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  color?: string;
  letterSpacing?: number;
  lineHeight?: number;
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  staticText?: string; // For static text without datasource
  dataSource?: {
    type: string;
    key: string;
    staticText?: string; // For static text
  };
  // Conditional rendering
  condition?: ConditionalRule;
  // Formatting
  dateFormat?: string;
  numberFormat?: string;
  /**
   * Phase 50D2B. Print a certificate sentence (a kind 'text' report block)
   * frozen on the record at commit (`reportText`), read by
   * certificateTextSource.ts. `directionId` absent = every performed
   * direction, joined with "; " in template order. An element with this set
   * has no `dataSource` and no `staticText`.
   */
  certificateText?: { blockId: string; directionId?: string };
  /**
   * Phase 54C1. The words a true / false value prints (e.g. "Normal" /
   * "Abnormal" for a record's tick box), in a box of any size — never the
   * drawn checkbox. Absent = today: a box of 18 pt or less draws a checkbox,
   * otherwise "Yes" / "No". Set by a template script, not the builder.
   */
  booleanText?: { true: string; false: string };
}

/**
 * Line element
 */
export interface LineElement extends PdfElement {
  type: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  width?: number;
}

/**
 * Rectangle element
 */
export interface RectangleElement extends PdfElement {
  type: 'rectangle';
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
}

/**
 * Image element
 */
export interface ImageElement extends PdfElement {
  type: 'image';
  imageUrl?: string; // Direct image URL for standalone images
  imagePath?: string; // Direct image path for standalone images
  dataSource?: {
    type: string;
    key: string; // e.g., 'logo', 'signature'
    path?: string;
    url?: string;
  };
  maintainAspect?: boolean;
  fitMode?: 'contain' | 'cover' | 'fill';
  condition?: ConditionalRule;
}

/**
 * Checkbox element.
 * Renders a square checkbox with an optional label and optional dynamic checked state.
 */
export interface CheckboxElement extends PdfElement {
  type: 'checkbox';
  /** Box size in pt. Default: 10 */
  size?: number;
  /** Static checked state (used when dataSource is absent). Default: false */
  checked?: boolean;
  /** What to draw inside the box when checked. Default: 'checkmark' */
  checkStyle?: 'checkmark' | 'x' | 'filled';
  /** Border colour. Default: #000000 */
  strokeColor?: string;
  /** Border thickness in pt. Default: 0.75 */
  strokeWidth?: number;
  /** Colour of the check mark / fill. Default: #000000 */
  checkColor?: string;
  /** Optional text rendered beside the box */
  label?: string;
  /** Which side the label appears on. Default: 'right' */
  labelPosition?: 'right' | 'left';
  /** Font size for the label text. Default: 9 */
  labelFontSize?: number;
  /** Bold label text. Default: false */
  labelBold?: boolean;
  /** Optional conditional rendering */
  condition?: ConditionalRule;
  /** Optional data source — resolves to a truthy/falsy value to set checked state */
  dataSource?: {
    type: string;
    key: string;
  };
}

/**
 * Chart element (e.g. scatter, line, bar from spreadsheet or table data).
 * Rendered as an image in the PDF (data source can reference spreadsheet range or table key).
 */
export interface ChartElement extends PdfElement {
  type: 'chart';
  chartType?: 'scatter' | 'line' | 'bar' | 'column';
  title?: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  dataSource?: {
    type: 'chart';
    key: string; // e.g. 'equipment.measurements', 'spreadsheet.range'
    range?: string; // Optional range ref for spreadsheet (e.g. 'A1:B10')
  };
  condition?: ConditionalRule;
  /** Phase 66A. Authoring only, like RecordTableElement's; never read by the renderer. */
  recorderTemplateId?: string;
  /** Phase 66A. PRESENT (even []) = a record chart; ABSENT = the old placeholder, unchanged. */
  series?: RecordChartSeries[];
  /** Phase 66A. Record chart text font; default 'Helvetica'. */
  font?: string;
  /** Phase 66A. Record chart text size (pt); default 9. */
  fontSize?: number;
}

/** Phase 66A. One line of a record chart. */
export interface RecordChartSeries {
  /** TemplateDirection.id; used only when the record's pinned template has directions (as RecordTableElement). */
  directionId?: string;
  /** `${sectionId}_${columnId}`, as RecordTableElement.columns. */
  xColumn: string;
  yColumn: string;
  /** Legend text. Blank/absent = the pinned template's direction label, else the Y column's label. */
  label?: string;
}

/**
 * Column definition for equipment table (PDF template).
 * Data source is always job.equipment; user configures visibility, order, alignment, width.
 */
export interface EquipmentTableColumnDef {
  id: string;           // Field key on Equipment (e.g. 'name', 'serialNumber')
  label: string;        // Fixed header label (e.g. 'Name', 'Serial Number')
  visible: boolean;
  width: number;        // Fixed width in pt
  align: 'left' | 'center' | 'right';
  order: number;        // Display order (0-based)
}

/**
 * Equipment table element.
 * Displays job.equipment as a table (one row per equipment). Columns are configurable.
 */
export interface EquipmentTableElement extends PdfElement {
  type: 'equipment-table';
  width?: number;
  height?: number;
  columns: EquipmentTableColumnDef[];
  headerStyle?: CellStyle;
  cellStyle?: CellStyle;
  borderColor?: string;
  borderWidth?: number;
  fontSize?: number;
  headerFontSize?: number;
}

/** Column definition for documents index table (PDF). Same shape as equipment columns for builder UX. */
export interface DocumentsTableColumnDef {
  id: string;
  label: string;
  visible: boolean;
  width: number;
  align: 'left' | 'center' | 'right';
  order: number;
}

/**
 * Renders full document_index list (documentIndexService.list order) in a bounded table.
 */
export interface DocumentsTableElement extends PdfElement {
  type: 'documents-table';
  width?: number;
  height?: number;
  columns: DocumentsTableColumnDef[];
  headerStyle?: CellStyle;
  cellStyle?: CellStyle;
  borderColor?: string;
  borderWidth?: number;
  fontSize?: number;
  headerFontSize?: number;
  dataSource?: { type: string; key: string };
}

/** Training records table column definition */
export interface TrainingTableColumnDef {
  id: string;
  label: string;
  visible?: boolean;
  width?: number;
  align?: 'left' | 'center' | 'right';
  order?: number;
}

/** Training records table element — renders staff training records */
export interface TrainingTableElement extends PdfElement {
  type: 'training-table';
  width?: number;
  height?: number;
  columns: TrainingTableColumnDef[];
  headerStyle?: CellStyle;
  cellStyle?: CellStyle;
  borderColor?: string;
  borderWidth?: number;
  fontSize?: number;
  headerFontSize?: number;
  dataSource?: { type: string; key: string };
  staffUid?: string;
}

/**
 * Phase 99A. Which Equipment Control rows a lab-equipment-table prints:
 *  - register           → equipmentRegister.list  (Equipment Register)
 *  - calibrationHistory → labEquipment.calibrationEvents (Equipment Control Record)
 *  - usageLogs          → usageLogs.list (Equipment Usage Log)
 * The rows come from equipmentTemplatePrintService's context, not from a job.
 */
export type LabEquipmentTableSource = 'register' | 'calibrationHistory' | 'usageLogs';

/** Lab equipment table column definition (same shape as TrainingTableColumnDef). */
export interface LabEquipmentTableColumnDef {
  id: string;
  label: string;
  visible?: boolean;
  width?: number;
  align?: 'left' | 'center' | 'right';
  order?: number;
}

/** Phase 99A. A table of the lab's own equipment (Equipment Control module). */
export interface LabEquipmentTableElement extends PdfElement {
  type: 'lab-equipment-table';
  source: LabEquipmentTableSource;
  width?: number;
  height?: number;
  columns: LabEquipmentTableColumnDef[];
  headerStyle?: CellStyle;
  cellStyle?: CellStyle;
  borderColor?: string;
  borderWidth?: number;
  fontSize?: number;
  headerFontSize?: number;
  /** Format of the date columns. Absent = 'DD/MM/YYYY' (owner ruling R3). */
  dateFormat?: string;
}

/**
 * TREB table element.
 * Renders data from a @trebco/treb spreadsheet tab; data is supplied via jobData.trebDataRegistry[sourceTabId].
 */
export interface TrebTableElement extends PdfElement {
  type: 'treb-table';
  spreadsheetTemplateId: string;
  sourceTabId: string;
  renderRange?: string; // Optional range like 'A1:F15' to limit what gets rendered
  width?: number;
  height?: number;
  fontSize?: number;
  borderColor?: string;
  borderWidth?: number;
}

/**
 * How a record-table cell/header handles text that still overflows its
 * column after proportional widths, the 36pt minimum, and font-shrink to
 * the 6pt floor have all already been applied (Phase 27 steps 1-3, which
 * run identically regardless of this setting — see `RecordTableElement`'s
 * own doc comment for the full ladder). Phase 28.
 *
 *   - `'ellipsis'`    — one line, truncated with `…` if it still doesn't
 *                       fit. This was Phase 27's ONLY behaviour and remains
 *                       the default, so an element saved before this field
 *                       existed renders unchanged.
 *   - `'wrap'`        — wraps across up to `maxWrapLines` lines (via the
 *                       existing, untouched word-wrap); the last line is
 *                       ellipsis-truncated if there was more text than that.
 *   - `'shrink-only'` — nothing further after font-shrink: the full text is
 *                       drawn on one line at its natural width, which may
 *                       visibly overflow the cell rather than being
 *                       wrapped or truncated.
 */
export type RecordTableOverflowMode = 'ellipsis' | 'wrap' | 'shrink-only';

/**
 * Phase 51. How a record table's column widths are set, one choice per table:
 *
 *   - `'auto'`   — computed from each column's content (the ladder in
 *                  `RecordTableElement`'s doc comment). The default, so an
 *                  element saved before this field existed prints unchanged.
 *   - `'equal'`  — every printed column gets the same share of `width`.
 *   - `'custom'` — each column's `columnWidthPercents` entry, scaled so the
 *                  printed columns fill `width` exactly.
 *
 * `'equal'` and `'custom'` are proportional declarations (ADR-004), never
 * fixed widths, and do not apply the 36pt floor.
 */
export type RecordTableColumnWidthMode = 'auto' | 'equal' | 'custom';

/** Phase 51. A record-table body column's text alignment. */
export type RecordTableColumnAlign = 'left' | 'center' | 'right';

/**
 * Phase 54C1. A record-table column's own printed number format, written like
 * Excel's TEXT: `decimals` places (an integer 0–10), halves away from zero, no
 * thousands comma; `scientific` prints "0.00E+00" with that many decimals.
 */
export interface RecordTableColumnNumberFormat {
  decimals: number;
  scientific?: boolean;
  /**
   * Phase 64B. Set by the 64C certificate script only — the builder shows it
   * but cannot set or change it. When present, `decimals` and `scientific`
   * are ignored (the script writes decimals 0):
   *   - 'uucResolution': as many decimals as the direction's resolution r
   *     has (r 0.01 → "25.00"), the rule the certificate's DECIMALS() uses.
   *   - 'significant2': 2 significant figures, halves away from zero,
   *     trailing zeros kept (0.04 → "0.040").
   * Absent (or any other value) = exactly the Phase 54C1 behaviour.
   */
  mode?: 'uucResolution' | 'significant2';
}

/**
 * Record table element (ADR-004, ADR-006, ADR-011, Phase 27, Phase 28).
 *
 * Renders a CalibrationRecord's rows against its pinned RecorderTemplate
 * snapshot — the same shape as the on-screen recording grid (one row per
 * calibration point, columns keyed `${sectionId}_${columnId}`, sections as a
 * spanning header row above the column headers). Bound implicitly to
 * `jobData.record` (the CalibrationRecord) and `jobData.recordTemplate` (its
 * pinned RecorderTemplate snapshot) at render time — not via `dataSource`,
 * the same way `equipment-table` binds implicitly to `jobData.equipment`.
 *
 * Column count is NOT authored: the column set varies per template (ADR-006
 * — rounds are ordinary columns) and isn't known until the actual bound
 * record's pinned snapshot is available at render time. Column WIDTHS are
 * computed at render time too, by `computeRecordTableLayout`
 * (`renderRecordTable.ts`). With `columnWidthMode` `'equal'` or `'custom'`
 * (Phase 51) steps 1, 2 and 5 below are replaced by those proportional
 * widths; steps 3 and 4 run on them unchanged. Otherwise the full ladder, in
 * order, run identically for every cell regardless of `overflowMode`:
 *
 *   1. Proportional widths from each column's natural content width
 *   2. A 36pt minimum column width floor, once widths don't fit `width`
 *   3. Font-shrink toward a 6pt floor — ALWAYS, in every `overflowMode`;
 *      shrinking often makes text fit with no loss at all, so an author's
 *      overflow choice governs only what's left AFTER shrink, not whether
 *      shrink happens
 *   4. Whatever still overflows is handled per `overflowMode` (see that
 *      type's own doc comment)
 *   5. If a column would still fall below the 36pt floor, it renders AT
 *      36pt anyway and the table overflows `width` rather than the column
 *      shrinking further — flagged at authoring time in the Properties
 *      Panel, never silently producing character-per-line output
 *
 * Never fixed per-column x positions or widths (ADR-004): widths are either
 * computed from content or declared as a proportion of `width` (Phase 51,
 * `columnWidthMode`).
 */
export interface RecordTableElement extends PdfElement {
  type: 'record-table';
  width?: number;
  height?: number;
  /**
   * Authoring-time only — which RecorderTemplate the Properties Panel used
   * to build the section/column checklists below. NOT used by the renderer
   * (which always reads sections/columns from whatever pinned snapshot is
   * passed in via `jobData.recordTemplate`, per ADR-005) — purely so
   * reopening the panel remembers the picker's selection instead of showing
   * an empty checklist.
   */
  recorderTemplateId?: string;
  /**
   * Phase 50B. The `TemplateDirection.id` this table prints (e.g. 'T' for
   * Tension). Used only when the record's PINNED template has directions: such
   * a record keeps `rows: []` and holds its points in `directions[id]`, so the
   * table reads that direction's rows, unit-converted cells and conversions.
   * Absent there — or naming a direction the record does not hold (one that
   * was not ticked is never committed) — the table draws nothing. Ignored for
   * a template without directions, which prints `record.rows` as before.
   */
  directionId?: string;
  /**
   * Ordered list of section ids this element renders — one element per
   * section is the common authoring pattern, stacked down the page (Phase
   * 27). Semantics (Phase 29: `undefined` and `[]` are NOT the same value —
   * conflating them was the reported bug where deselecting the last section
   * silently re-selected every section):
   *   - `undefined` (the field absent) = every section, in template order
   *     — the only meaning for templates authored before this field
   *     existed, and unchanged behaviour for them.
   *   - `[]` = explicitly NO sections selected. The element renders
   *     nothing. This is a real, intentional state, not a fallback.
   *   - Any other array filters WHICH sections appear, in the ORDER given
   *     here (not necessarily template order) — `columns` below then
   *     narrows WITHIN the surviving sections.
   *   - A section id with no match in the record's pinned snapshot is
   *     skipped silently, not an error: a template can be revised after a
   *     record pins it (ADR-005), and the pinned snapshot is authoritative.
   *     (The Properties Panel separately warns about this at authoring
   *     time against the LIVE template, since an id that's merely absent
   *     from the live template may still be present on older pinned
   *     records — Phase 29 Task 2.)
   *   - If the section+column filter leaves zero columns, the element
   *     renders nothing (no empty grid).
   */
  sections?: string[];
  /**
   * Ordered list of `${sectionId}_${columnId}` keys to include, applied
   * AFTER the `sections` filter above. Same `undefined` (= every column
   * from the surviving sections) vs `[]` (= explicitly none) distinction as
   * `sections` — see that field's doc comment (Phase 29).
   */
  columns?: string[];
  /** Render the section-grouping header row above the column-header row. Default true. */
  showSectionHeaders?: boolean;
  headerStyle?: CellStyle;
  sectionHeaderStyle?: CellStyle;
  cellStyle?: CellStyle;
  borderColor?: string;
  borderWidth?: number;
  fontSize?: number;
  headerFontSize?: number;
  sectionHeaderFontSize?: number;
  /**
   * How text still overflowing after width/font-shrink is handled — see
   * `RecordTableOverflowMode`'s own doc comment for the full ladder.
   * Omitted = `'ellipsis'` (Phase 27's original, only behaviour), so an
   * element saved before Phase 28 renders unchanged.
   */
  overflowMode?: RecordTableOverflowMode;
  /**
   * `'wrap'` mode only. Clamped to a sane range (see
   * `clampRecordTableMaxWrapLines` in `renderRecordTable.ts`) and defaults
   * to 3 when omitted or out of range.
   */
  maxWrapLines?: number;
  /**
   * Phase 51. How the column widths are set — see `RecordTableColumnWidthMode`.
   * Absent = `'auto'`, today's widths.
   */
  columnWidthMode?: RecordTableColumnWidthMode;
  /**
   * Phase 51, `'custom'` mode only. Each column's share of `width` in %,
   * keyed `${sectionId}_${columnId}` as in `columns`. Scaled to fill the table
   * when the printed columns' entries do not add up to 100; a printed column
   * with no entry (or 0) counts as 100 ÷ the number of printed columns. A map,
   * never an array, so a key survives columns being added or reordered.
   */
  columnWidthPercents?: Record<string, number>;
  /**
   * Phase 51. Body-cell alignment per column, keyed like `columns`. A column
   * with no entry keeps the type rule: number and formula columns right, the
   * rest left. Header and section-header cells stay centred.
   */
  columnAlign?: Record<string, RecordTableColumnAlign>;
  /**
   * Phase 54C1. Printed number format per column, keyed like `columns`. A
   * column with no entry (or an invalid one) prints with the recorder
   * template's own `numberFormat`, today's output. Applies to a finite number
   * only, after any unit conversion; text such as "-" prints as it is.
   */
  columnNumberFormat?: Record<string, RecordTableColumnNumberFormat>;
  /**
   * Phase 50H2A. Replaces the section row and the column-name row when non-empty.
   * Laid out like an HTML table over the PRINTED columns (after `sections` /
   * `columns`): each row lists its cells left to right, skipping grid places a
   * rowSpan from above already takes. "{DIR_UNIT}" in a cell prints the
   * reporting unit; "\n" is a line break. Written by the 50H2 script, not the
   * builder. Rows are objects holding `cells` because Firestore cannot store an
   * array directly inside an array (owner ruling, Option A).
   */
  headerRows?: RecordTableHeaderRow[];
}

/** Phase 50H2A. One printed header row of a record table. */
export interface RecordTableHeaderRow {
  cells: RecordTableHeaderCell[];
}

/** Phase 50H2A. One printed header cell; colSpan / rowSpan default to 1. */
export interface RecordTableHeaderCell {
  text: string;
  colSpan?: number;
  rowSpan?: number;
}

/**
 * Reference Standards table element (Phase 50E; Excel Report A65:Q71).
 *
 * The devices a certificate declares it was calibrated against: the record's
 * frozen temperature instrument first, then one line per force device
 * (`certificateStandards.certificateStandardsList`). Bound implicitly to
 * `jobData.record`, the same way `record-table` is — never via `dataSource` —
 * so there is nothing to author but position, size and font size.
 *
 * Fixed row height, unlike `record-table`: the element's own height is split
 * into seven rows (a header and the Excel's six lines). Phase 51: only the
 * header and the lines that hold a standard are drawn; the space below them is
 * left blank, with no border. It therefore never splits across pages and is NOT a
 * dynamic (sub-page) element; a record listing more than six standards is
 * refused at render time rather than silently losing a device.
 *
 * Columns are the Excel's, at fixed percentages of the element's width:
 * Standard Name 28%, Calibrated Range 20%, Serial Number 18%, Due Date 16%,
 * Traceability 18%.
 * Phase 61B: `showManufacturer` adds a Manufacturer column after Standard Name (certificate layout only).
 */
export interface StandardsTableElement extends PdfElement {
  type: 'standards-table';
  width?: number;
  height?: number;
  /** Row text size, header included. Default 9. */
  fontSize?: number;
  /** Phase 50H2A. Font family for every cell, header included. Default 'Helvetica'. */
  font?: string;
  /**
   * Phase 54C1. Which columns print. Absent = 'certificate', the five columns
   * above. 'dataRecord' = the data record's five (Excel RawData "Usage
   * Standard Reference"): Standard ID 13%, Name / Serial No. / Capacity 18%,
   * Conversion Equation Coefficient 43%, Unit Conversion Used 13%, Due Date
   * 13%, each cell wrapped to its width. Its "→" needs `font` 'Sarabun'.
   */
  columnsLayout?: 'certificate' | 'dataRecord';
  /**
   * Phase 61B (ASTM E2309 15.1.5). Certificate layout only: adds Manufacturer
   * after Standard Name — Standard Name 22%, Manufacturer 16%, Calibrated
   * Range 18%, Serial Number 16%, Due Date 12%, Traceability 16%. Absent/false
   * = the five columns as before. Ignored by 'dataRecord'.
   */
  showManufacturer?: boolean;
  /**
   * Phase 65A2. The Due Date column's date format, both layouts (e.g.
   * 'MMMM D, YYYY'). Absent = 'DD/MM/YYYY', as before.
   */
  dueDateFormat?: string;
}

/**
 * Cell style for charts (and legacy table references in saved templates)
 */
export interface CellStyle {
  font?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  backgroundColor?: string;
  align?: 'left' | 'center' | 'right';
  decimalPlaces?: number; // Number of decimal places for numeric values
}


/**
 * Conditional rendering rule
 */
export interface ConditionalRule {
  field: string; // Data source key to check
  operator: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'contains' | 'empty' | 'notEmpty';
  value?: any; // Value to compare against
  logic?: 'AND' | 'OR'; // For multiple conditions
  conditions?: ConditionalRule[]; // Nested conditions
}

/** Page orientation for PDF templates */
export type PageOrientation = 'portrait' | 'landscape';

/**
 * Which module a template belongs to.
 * Templates in the selector are filtered to the calling module's scope.
 * 'global' means the template appears in all selectors (backward-compatible default).
 */
export type PdfTemplateScope =
  | 'jobs'
  | 'customers'
  | 'documents'
  | 'global'
  | 'staff'
  | 'equipment'
  | 'calibrationRecords'
  /** Phase 54B: the data record PDF (raw data + calculation tables), signed by the Reviewer. */
  | 'calibrationDataRecords'
  /** Phase 99B: the three Equipment Control forms (equipmentTemplatePrintService). */
  | 'equipmentRegister'
  | 'equipmentControlRecord'
  | 'equipmentUsageLog';

/**
 * PDF template structure
 */
export interface PdfTemplate {
  id?: string;
  name: string;
  description?: string;
  /** Which module this template belongs to. Defaults to 'global' for backward compatibility. */
  scope?: PdfTemplateScope;
  pageSize: 'A4' | 'Letter' | 'A3' | 'A5';
  /** Page orientation (portrait or landscape). Default: portrait */
  orientation?: PageOrientation;
  pagePattern?: 'number' | 'page-number' | 'page-of-total'; // Page numbering pattern: X, Page X, or Page X of Y
  backgroundPdf?: string; // Path or URL to background PDF
  elements: PdfElement[];
  pages?: PdfPage[]; // Multi-page support
  metadata?: {
    author?: string;
    createdAt?: string;
    updatedAt?: string;
    version?: number;
  };
  // Grid settings
  gridEnabled?: boolean;
  gridSize?: number; // Grid spacing in pixels
  snapToGrid?: boolean;
  /** Archived (Phase 50G1): hidden from print pickers. Filled by getAllTemplates only. */
  archived?: boolean;
}

/** The template fields a saved version keeps (Phase 50G1). */
export type PdfTemplateVersionContent = Partial<
  Pick<
    PdfTemplate,
    'name' | 'description' | 'scope' | 'pageSize' | 'orientation' | 'pagePattern' | 'backgroundPdf' | 'elements' | 'pages'
  >
>;

/**
 * One saved version of a PDF template (Phase 50G1). Written once, never changed (an Admin's
 * version reset, Phase 50G3, removes all but Version 1 and rewrites it):
 * collection `pdfTemplateVersions`, id `<templateId>_v<version>`.
 */
export interface PdfTemplateVersion {
  id: string;
  templateId: string;
  version: number;
  content: PdfTemplateVersionContent;
  savedByUid: string;
  /** '' when the version was saved before version history existed. */
  savedByName: string;
  /** ISO time. */
  savedAt: string;
  /** True for a version 1 written at the first versioned save, from the content stored before it. */
  recordedLater?: boolean;
  /** True for a version 1 written by an Admin's version reset (Phase 50G3), from the content at that moment. */
  reset?: boolean;
}

/**
 * The layout a calibration certificate is locked to (Phase 50G2): collection
 * `certificateLayouts`, one document per record, id = recordId. Written at the first
 * final print of an Approved or Superseded record; only an Admin changes it.
 *
 * Phase 54B: the same shape describes the data record's lock, in its own collection
 * `dataRecordLayouts`, written at the first final print of a Reviewed, Approved or
 * Superseded record. A record may hold both locks, each naming its own template.
 */
export interface CertificateLayout {
  recordId: string;
  templateId: string;
  templateName: string;
  version: number;
  /** ISO time. */
  setAt: string;
  setByUid: string;
  setByName: string;
}

/**
 * One line of a certificate's layout history (Phase 50G2). Written once, never changed:
 * collection `certificateLayoutEvents`, id `<recordId>_<ms>_<action>`.
 *
 * Phase 54B: the same shape describes a line of the data record's layout history, in
 * `dataRecordLayoutEvents`.
 */
export interface CertificateLayoutEvent {
  id: string;
  recordId: string;
  action: 'locked' | 'changed';
  templateId: string;
  templateName: string;
  version: number;
  /** 'changed' only: the layout before the change. */
  fromTemplateId?: string;
  fromTemplateName?: string;
  fromVersion?: number;
  /** ISO time. */
  at: string;
  byUid: string;
  byName: string;
}

/**
 * The layout-lock collections (Phase 50G2 certificate, Phase 54B data record). Named here,
 * not in certificateLayoutService, because that service imports pdfTemplateService, which
 * reads the events collections for its version reset (Phase 50G3): no import cycle.
 */
export const CERTIFICATE_LAYOUTS_COLLECTION = 'certificateLayouts';
export const CERTIFICATE_LAYOUT_EVENTS_COLLECTION = 'certificateLayoutEvents';
export const DATA_RECORD_LAYOUTS_COLLECTION = 'dataRecordLayouts';
export const DATA_RECORD_LAYOUT_EVENTS_COLLECTION = 'dataRecordLayoutEvents';

/** Who saved a version, or archived / restored a template (Phase 50G1). */
export interface PdfTemplateActor {
  uid: string;
  name: string;
}

/**
 * The actor for the signed-in app user. Name order as VoidedRecordsPage:62; a missing
 * first/last name is skipped rather than printed as "undefined".
 * Lives here, not in pdfTemplateService, because screen tests mock that service whole.
 */
export const pdfTemplateActorOf = (user: User): PdfTemplateActor => ({
  uid: user.uid,
  name:
    user.displayName ||
    [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
    user.email ||
    user.uid,
});

/**
 * PDF page (for multi-page support)
 */
export interface PdfPage {
  id: string;
  pageNumber: number;
  pageSize: 'A4' | 'Letter' | 'A3' | 'A5';
  /** Page orientation (portrait or landscape). Default: portrait */
  orientation?: PageOrientation;
  elements: PdfElement[];
  backgroundPdf?: string;
  /**
   * Phase 50D1. Print this page only when the record's direction was
   * performed. Absent = always. A page that does not print is not counted in
   * "Page x of y". Evaluated by directionRule.ts.
   */
  directionRule?: PdfDirectionRule;
}

/**
 * Data source discovery result
 */
export interface DataSourceItem {
  key: string;
  label: string;
  description?: string;
  category: string;
  type: 'text' | 'number' | 'date' | 'image' | 'boolean';
}

/** Default column definitions for equipment table (id, label, default width in pt). Order defines initial display order. */
export const EQUIPMENT_TABLE_DEFAULT_COLUMNS: ReadonlyArray<{ id: string; label: string; defaultWidth: number }> = [
  { id: 'no', label: 'No.', defaultWidth: 28 },
  { id: 'name', label: 'Name', defaultWidth: 80 },
  { id: 'manufacturer', label: 'Manufacturer', defaultWidth: 70 },
  { id: 'model', label: 'Model', defaultWidth: 70 },
  { id: 'serialNumber', label: 'Serial Number', defaultWidth: 75 },
  { id: 'calibrationPoint', label: 'Calibration Point', defaultWidth: 80 },
  { id: 'calibrationMethods', label: 'Calibration Methods', defaultWidth: 85 },
  { id: 'accessories', label: 'Accessories', defaultWidth: 70 },
  { id: 'machineLocation', label: 'Machine Location', defaultWidth: 75 },
  { id: 'remark', label: 'Remark', defaultWidth: 70 },
  { id: 'certificateNumber', label: 'Certificate Number', defaultWidth: 90 },
];

/**
 * Exhaustiveness helper.
 * Use as the `default` branch of a switch over PdfElementType:
 *
 *   default: assertNever(element.type);
 *
 * TypeScript will emit a compile error if any element type is not handled,
 * so adding a new type to PdfElementType forces every switch to be updated.
 */
export function assertNever(x: never): never {
  throw new Error(`Unhandled element type: ${String(x)}`);
}

/** Default columns for documents-table (tags excluded per product spec). */
export const DOCUMENTS_TABLE_DEFAULT_COLUMNS: ReadonlyArray<{ id: string; label: string; defaultWidth: number }> = [
  { id: 'documentCode', label: 'Document Code', defaultWidth: 72 },
  { id: 'type', label: 'Type', defaultWidth: 80 },
  { id: 'revisionNumber', label: 'Rev', defaultWidth: 28 },
  { id: 'documentName', label: 'Document Name', defaultWidth: 120 },
  { id: 'effectiveDate', label: 'Effective Date', defaultWidth: 72 },
  { id: 'darNumber', label: 'DAR Number', defaultWidth: 52 },
  { id: 'source', label: 'Source', defaultWidth: 90 },
  { id: 'darSource', label: 'DAR Source', defaultWidth: 90 },
];

export const TRAINING_TABLE_DEFAULT_COLUMNS: ReadonlyArray<{ id: string; label: string; defaultWidth: number }> = [
  { id: 'staffName', label: 'Staff Name', defaultWidth: 90 },
  { id: 'courseName', label: 'Course / Training Topic', defaultWidth: 140 },
  { id: 'trainingFormat', label: 'Format', defaultWidth: 70 },
  { id: 'organizer', label: 'Organizer', defaultWidth: 90 },
  { id: 'duration', label: 'Duration', defaultWidth: 50 },
  { id: 'completionDate', label: 'Completion Date', defaultWidth: 70 },
  { id: 'status', label: 'Status', defaultWidth: 55 },
];

/**
 * Phase 99A. Default columns of a lab-equipment-table, per source, in display
 * order. Labels of the visible columns are the heads equipmentExportService
 * prints today, word for word. Widths (pt) = today's mm widths × 2.835,
 * rounded; a column that is 'auto' today gets the rest of that form's content
 * width (Control Record: portrait, 182 mm; Register and Usage Log: landscape,
 * 269 mm). Alignment = today's. visible: false = off by default (no width
 * today; 62 pt for a date, otherwise 70-90 pt).
 */
export const LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS: Record<
  LabEquipmentTableSource,
  ReadonlyArray<{ id: string; label: string; defaultWidth: number; align: 'left' | 'center' | 'right'; visible: boolean }>
> = {
  register: [
    { id: 'no', label: 'No.', defaultWidth: 23, align: 'center', visible: true },
    { id: 'id', label: 'Equipment ID', defaultWidth: 74, align: 'left', visible: true },
    { id: 'name', label: 'Name', defaultWidth: 136, align: 'left', visible: true },
    { id: 'capacity', label: 'Capacity', defaultWidth: 68, align: 'left', visible: true },
    { id: 'category', label: 'Category', defaultWidth: 45, align: 'left', visible: true },
    { id: 'serialNumber', label: 'Serial No.', defaultWidth: 79, align: 'left', visible: true },
    { id: 'status', label: 'Status', defaultWidth: 68, align: 'left', visible: true },
    { id: 'custodian', label: 'Custodian', defaultWidth: 102, align: 'left', visible: true },
    { id: 'lastCalibrationDate', label: 'Last Cal.', defaultWidth: 62, align: 'left', visible: true },
    { id: 'nextCalibrationDate', label: 'Next Cal.', defaultWidth: 62, align: 'left', visible: true },
    { id: 'manufacturer', label: 'Manufacturer', defaultWidth: 70, align: 'left', visible: false },
    { id: 'model', label: 'Model', defaultWidth: 70, align: 'left', visible: false },
    { id: 'location', label: 'Location', defaultWidth: 70, align: 'left', visible: false },
  ],
  calibrationHistory: [
    { id: 'sentDate', label: 'Sent Date', defaultWidth: 62, align: 'left', visible: true },
    { id: 'receivedDate', label: 'Received', defaultWidth: 62, align: 'left', visible: true },
    { id: 'calibrationLab', label: 'Lab / Provider', defaultWidth: 113, align: 'left', visible: true },
    { id: 'certificateNumber', label: 'Certificate No.', defaultWidth: 91, align: 'left', visible: true },
    { id: 'result', label: 'Result', defaultWidth: 51, align: 'left', visible: true },
    { id: 'notes', label: 'Notes', defaultWidth: 136, align: 'left', visible: true },
    { id: 'calibrationDate', label: 'Calibration Date', defaultWidth: 62, align: 'left', visible: false },
    { id: 'conditionBeforeSend', label: 'Condition Before Send', defaultWidth: 90, align: 'left', visible: false },
    { id: 'conditionAfterReceive', label: 'Condition After Receive', defaultWidth: 90, align: 'left', visible: false },
  ],
  usageLogs: [
    { id: 'date', label: 'Date', defaultWidth: 57, align: 'center', visible: true },
    { id: 'operator', label: 'Operator', defaultWidth: 79, align: 'left', visible: true },
    { id: 'linkedJob', label: 'Linked Job', defaultWidth: 62, align: 'center', visible: true },
    { id: 'visual', label: 'Visual', defaultWidth: 48, align: 'center', visible: true },
    { id: 'functional', label: 'Functional', defaultWidth: 57, align: 'center', visible: true },
    { id: 'calDocs', label: 'Cal. Docs', defaultWidth: 48, align: 'center', visible: true },
    { id: 'refValues', label: 'Ref. Values', defaultWidth: 51, align: 'center', visible: true },
    { id: 'condition', label: 'Condition', defaultWidth: 57, align: 'center', visible: true },
    { id: 'overall', label: 'Overall', defaultWidth: 48, align: 'center', visible: true },
    { id: 'abnormal', label: 'Abnormal Details / Action', defaultWidth: 181, align: 'left', visible: true },
    { id: 'notes', label: 'Notes', defaultWidth: 74, align: 'left', visible: true },
  ],
};

