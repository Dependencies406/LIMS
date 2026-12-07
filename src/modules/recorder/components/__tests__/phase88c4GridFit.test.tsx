/** @vitest-environment jsdom */
/**
 * phase88c4GridFit.test.tsx
 *
 * Phase 88C4: the grid box is at most 10 data rows + the header rows tall
 * (Summary: 10 rows; owner rulings G2/G3), more rows scroll inside it, the sheet
 * is still cut to exactly its own rows, and TREB's hidden table sort button no
 * longer makes a box that fits its rows scrollable (F1). The 88C3 size monitor
 * is gone.
 *
 * The TREB fake is phase82GridTrim.test.tsx's (each rule read from TREB 38.6.2's
 * source; see that file's header), copied, plus three Phase 88C4 parts:
 *   - the `.treb-sort-button` TREB appends to `.treb-grid` (base_layout.ts:1489-1490);
 *   - a MODEL of `.treb-grid`'s scrollHeight: the lowest of the active sheet's rows
 *     under its header track and the sort button's bottom, 114 px (table.scss:27-38),
 *     while the button is laid out. jsdom has no layout, so this is the model of
 *     Task 1's chain, not a measurement; the owner's dev-server check is the proof;
 *   - a zoom: TREB lays out, then sends 'view-change'.
 *
 * Phase 88C4 correction (owner ruling A, 2026-12-01; docs/PHASE_88C4_CORRECTION_RESULT.md):
 * an OPT-IN text model, OFF for 88C4's 13 tests (they run exactly as before). With
 * `textModel` on, the fake also keeps each cell's value and, right after every layout,
 * draws: a string wider than its cell runs on to the right and each cell it checks is
 * created, up to index `last_column` = the laid-out count (tile_renderer.ts:1821-1927,
 * base_layout.ts:2324, cells.ts:350). SetColumnWidth takes TREB's arguments (a column list,
 * no width = auto-size: widest text + 14 px, grid.ts:2767-2791) and lays out or redraws
 * (grid.ts:8109-8122). A browser zoom is a layout with no event (grid.ts:7347-7352). Text
 * width is a MODEL (7 px per character); jsdom has no fonts and no layout.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, waitFor, act } from '@testing-library/react';
import type { RecorderTemplate, RecordRow } from '../../../../types';
import type { MockupCellResult } from '../../../../services/recorderTemplateMockup';
import { FIRST_DATA_ROW } from '../../../../services/recordingGridDocument';

/** lastRow / lastCol: 0-based index of the last row / column holding a value (-1 = none), as TREB's toJSON tracks it. */
interface FakeSheet {
  id: number; name: string; rows: number; columns: number; lastRow: number; lastCol: number;
  header: { width: number; height: number };
  rowHeight: Record<number, number>;
  columnWidth: Record<number, number>;
  /** Phase 88C4 correction text model only: cell values by "row,column", and the column count the last layout laid out. */
  values?: Record<string, unknown>;
  laidOut?: number;
}
interface Recorded { method: string; sheetId: number; args: unknown[] }

interface FakeTreb {
  options: any;
  sheets: FakeSheet[];
  active: number;
  calls: Recorded[];
  selection: { qualified: string; plain: string };
  /** A user's click on a sheet tab: TREB activates and lays out at once, then sends the event. */
  clickTab: (index: number) => void;
  /** Phase 88C4: a zoom — TREB lays out at the new scale, then sends 'view-change' (embedded-spreadsheet.ts:1033-1035). */
  zoom: () => void;
  /** Phase 88C4 correction: a BROWSER zoom — TREB lays out on a window resize that changed the pixel ratio, and sends no event (grid.ts:7347-7352). */
  browserZoom: () => void;
  /** Phase 88C4: TREB's table sort button inside `.treb-grid` (base_layout.ts:1489-1490). */
  sortButton: HTMLElement;
  /** Phase 88C4: the `.treb-grid` node. */
  grid: HTMLElement;
}

/** Fake page: 40 px of chrome under/over the grid (tab bar + horizontal scrollbar), 15 px beside it (vertical scrollbar). */
const CHROME_H = 40;
const CHROME_W = 15;
const PAGE_WIDTH = 1200;
const DEFAULT_ROW_HEIGHT = 25;
const DEFAULT_COLUMN_WIDTH = 100;
const MAIN_HEADER = { width: 1, height: 1 };
const BLANK_HEADER = { width: 60, height: 25 };
/** TREB's sort button: top 100px + height 1em at font-size 14px, border-box (table.scss:27-38, layout.scss). */
const SORT_BUTTON_BOTTOM = 114;

/** Phase 88C4 correction: the opt-in text model (see the header). Off unless a test turns it on. */
let textModel = false;
/** Phase 88C4 correction: false = the model's auto-size measures nothing (a column keeps the width it has). */
let autoSizeMeasures = true;
/** Model text width per character (jsdom has no fonts). */
const CHAR_PX = 7;
/** tile_renderer.ts:87 `cell_edge_buffer`. */
const EDGE = 4;
/** grid.ts:2775, the auto-size padding. */
const AUTO_PAD = 14;
const measure = (text: string) => text.length * CHAR_PX;

let fake: FakeTreb;

const sheetById = (id: number) => fake.sheets.find((s) => s.id === id)!;
const mainSheet = () => fake.sheets[0];
const summarySheet = () => fake.sheets.find((s) => s.name === 'Summary');
const rowHeightOf = (s: FakeSheet, i: number) => s.rowHeight[i] ?? DEFAULT_ROW_HEIGHT;
const columnWidthOf = (s: FakeSheet, i: number) => s.columnWidth[i] ?? DEFAULT_COLUMN_WIDTH;
const sum = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i)).reduce((a, b) => a + b, 0);

function sheetOf(address: any): number {
  if (address && typeof address === 'object') {
    if (typeof address.sheet_id === 'number') return address.sheet_id;
    if (address.start && typeof address.start.sheet_id === 'number') return address.start.sheet_id;
  }
  return fake.active;
}

function defineSize(node: HTMLElement, prop: 'clientHeight' | 'offsetHeight' | 'clientWidth' | 'offsetWidth' | 'scrollHeight', get: () => number) {
  Object.defineProperty(node, prop, { configurable: true, get });
}

const resizeCallbacks = new Set<() => void>();

function createFake(options: any): any {
  const state = {
    options,
    sheets: [{ id: 1, name: 'Sheet1', rows: 30, columns: 20, lastRow: -1, lastCol: -1, header: { ...MAIN_HEADER }, rowHeight: {}, columnWidth: {} }],
    active: 1,
    calls: [],
    selection: { qualified: '', plain: '' },
    clickTab: () => {},
    zoom: () => {},
    browserZoom: () => {},
    sortButton: document.createElement('button'),
    grid: document.createElement('div'),
  } as FakeTreb;
  fake = state;

  // TREB's own layout nodes inside the container (grid.ts:1664, grid_layout.ts:44, :51).
  const container: HTMLElement = options.container;
  const grid = state.grid;
  grid.className = 'treb-grid';
  const header = document.createElement('div');
  header.className = 'treb-top-header';
  const contents = document.createElement('div');
  contents.className = 'treb-contents';
  grid.appendChild(header);
  grid.appendChild(contents);
  container.appendChild(grid);
  // Phase 88C4: TREB appends its table sort button to `.treb-grid` while CreateSpreadsheet runs
  // (embedded-spreadsheet.ts:993 -> grid.ts:1697 -> base_layout.ts:1489-1490); its CSS puts it at
  // top 100 px, 1em = 14 px tall, hidden only by opacity (table.scss:27-38).
  const sortButton = state.sortButton;
  sortButton.className = 'treb-sort-button';
  grid.appendChild(sortButton);
  // The box: its inline height; its inline width (or the page's), capped by the page when max-width is 100%.
  const boxHeight = () => parseFloat(container.style.height) || 0;
  const boxWidth = () => {
    const set = parseFloat(container.style.width);
    const width = Number.isFinite(set) ? set : PAGE_WIDTH;
    return container.style.maxWidth === '100%' ? Math.min(width, PAGE_WIDTH) : width;
  };
  defineSize(container, 'clientHeight', boxHeight);
  defineSize(container, 'offsetHeight', boxHeight);
  defineSize(container, 'clientWidth', boxWidth);
  defineSize(container, 'offsetWidth', boxWidth);
  defineSize(grid, 'clientHeight', () => Math.max(0, boxHeight() - CHROME_H));
  defineSize(grid, 'clientWidth', () => Math.max(0, boxWidth() - CHROME_W));
  // Phase 88C4 MODEL (jsdom has no layout): the scroll content is the lowest of the active sheet's
  // rows under its header track and the sort button's bottom (100 + 14) while it is laid out;
  // never less than the client height (a browser's scrollHeight is at least clientHeight).
  defineSize(grid, 'scrollHeight', () => {
    const s = sheetById(state.active);
    const rowsBottom = s.header.height + sum(s.rows, (i) => rowHeightOf(s, i));
    const buttonBottom = sortButton.style.display === 'none' ? 0 : SORT_BUTTON_BOTTOM;
    return Math.max(grid.clientHeight, rowsBottom, buttonBottom);
  });

  const record = (method: string, sheetId: number, args: unknown[]) => state.calls.push({ method, sheetId, args });

  // base_layout.ts:2316-2334 + drawing creates the cells (cells.ts:345/:350).
  const layout = () => {
    const s = sheetById(state.active);
    grid.style.gridTemplateColumns = `${s.header.width}px auto`;
    grid.style.gridTemplateRows = `${s.header.height}px auto`;
    const totalHeight = sum(s.rows, (i) => rowHeightOf(s, i));
    const totalWidth = sum(s.columns, (i) => columnWidthOf(s, i));
    let addColumns = 0;
    let addRows = 0;
    if (grid.clientWidth > totalWidth + s.header.width) {
      addColumns = Math.ceil((grid.clientWidth - totalWidth) / DEFAULT_COLUMN_WIDTH);
      s.columns += addColumns;
    }
    if (grid.clientHeight > totalHeight + s.header.height) {
      addRows = Math.ceil((grid.clientHeight - totalHeight) / DEFAULT_ROW_HEIGHT);
      s.rows += addRows;
    }
    record('layout', s.id, [addRows, addColumns]);
    // Phase 88C4 correction model (off unless turned on): TREB draws right after it lays out (grid.ts:3395-3397, :3464-3470).
    if (textModel) {
      s.laidOut = s.columns;
      drawOverflow(s);
    }
  };
  const layoutLater = () => queueMicrotask(layout);

  const handlers: Array<(event: unknown) => void> = [];
  const emitLater = (event: unknown) => queueMicrotask(() => handlers.forEach((h) => h(event)));
  const activate = (id: number) => {
    state.active = id;
    layout();
    emitLater({ type: 'selection', reason: 'sheet-change' });
  };
  state.zoom = () => {
    record('Zoom', state.active, []);
    layout();
    emitLater({ type: 'view-change' });
  };
  state.clickTab = (index: number) => {
    record('ClickTab', state.active, [index]);
    activate(state.sheets[index].id);
  };
  state.browserZoom = () => {
    record('BrowserZoom', state.active, []);
    layout();
  };

  const grow = (address: any) => {
    const target = sheetById(sheetOf(address));
    const end = address?.end ?? address;
    if (end && typeof end.row === 'number') target.rows = Math.max(target.rows, end.row + 1);
    if (end && typeof end.column === 'number') target.columns = Math.max(target.columns, end.column + 1);
  };
  // The used area TREB's shrink sees: cells given a non-empty value (cells.ts:671, :687-694).
  const isValue = (v: unknown) => v !== undefined && v !== null && v !== '';
  const markUsed = (address: any, value: unknown) => {
    const target = sheetById(sheetOf(address));
    const start = address?.start ?? address;
    const end = address?.end ?? address;
    if (!start || typeof start.row !== 'number' || typeof start.column !== 'number') return;
    const use = (row: number, column: number) => {
      target.lastRow = Math.max(target.lastRow, row);
      target.lastCol = Math.max(target.lastCol, column);
    };
    if (Array.isArray(value)) {
      const rows = Array.isArray(value[0]) ? (value as unknown[][]) : [value as unknown[]];
      rows.forEach((line, i) => line.forEach((v, j) => { if (isValue(v)) use(start.row + i, start.column + j); }));
    } else if (isValue(value)) {
      use(end.row ?? start.row, end.column ?? start.column);
    }
  };
  // Deleting rows / columns pulls the used extent in with them.
  const shiftUsed = (key: 'lastRow' | 'lastCol', start: number, count: number) => {
    const target = sheetById(state.active);
    if (target[key] >= start) target[key] = Math.max(start - 1, target[key] - count);
  };
  const flatten = (map: Record<number, number>, fallback: number) => {
    const out: Record<number, number> = {};
    for (const [k, v] of Object.entries(map)) if (v !== fallback) out[Number(k)] = v;
    return Object.keys(out).length ? out : undefined;
  };
  // ── Phase 88C4 correction text model (used only while `textModel` is on) ──
  const storeValues = (address: any, value: unknown) => {
    const target = sheetById(sheetOf(address));
    if (!target.values) target.values = {};
    const values = target.values;
    const start = address?.start ?? address;
    if (!start || typeof start.row !== 'number' || typeof start.column !== 'number') return;
    const put = (row: number, column: number, v: unknown) => {
      if (isValue(v)) values[`${row},${column}`] = v;
      else delete values[`${row},${column}`];
    };
    if (Array.isArray(value)) {
      const rows = Array.isArray(value[0]) ? (value as unknown[][]) : [value as unknown[]];
      rows.forEach((line, i) => line.forEach((v, j) => put(start.row + i, start.column + j, v)));
    } else {
      put(start.row, start.column, value);
    }
  };
  // Deleted rows / columns take their values with them; later ones move up / left.
  const shiftValues = (axis: 'row' | 'column', start: number, count: number) => {
    const s = sheetById(state.active);
    if (!s.values) return;
    const next: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(s.values)) {
      const [row, column] = key.split(',').map(Number);
      const index = axis === 'row' ? row : column;
      if (index >= start && index < start + count) continue;
      const moved = index >= start + count ? index - count : index;
      next[axis === 'row' ? `${moved},${column}` : `${row},${moved}`] = v;
    }
    s.values = next;
  };
  // tile_renderer.ts:1821-1927: only a string overflows (:1855-1856); wider than its cell minus the edges
  // (:1821) it runs on to the right, and each cell it checks is created (CellData -> EnsureCell, :1893,
  // cells.ts:350) up to index last_column = the laid-out COUNT (:1889, base_layout.ts:2324); a cell with
  // a value stops it (:1917-1925).
  const drawOverflow = (s: FakeSheet) => {
    const last = s.laidOut ?? s.columns;
    for (const [key, v] of Object.entries(s.values ?? {})) {
      if (typeof v !== 'string') continue;
      const [row, column] = key.split(',').map(Number);
      if (row >= s.rows || column >= last) continue;
      const width = columnWidthOf(s, column);
      if (!(measure(v) > width - 2 * EDGE)) continue;
      let pixels = measure(v) - width + EDGE;
      let at = column;
      while (pixels > 0 && at < last) {
        at += 1;
        s.columns = Math.max(s.columns, at + 1);
        pixels -= columnWidthOf(s, at);
        if (isValue(s.values?.[`${row},${at}`])) break;
      }
    }
  };

  const api = {
    get active_sheet() {
      const name = sheetById(state.active).name;
      return /\s/.test(name) ? `'${name}'` : name; // embedded-spreadsheet.ts:521-524
    },
    get scale() { return 1; },
    GetSheetID: (sheet: string | number) =>
      typeof sheet === 'number'
        ? state.sheets[sheet]?.id
        : state.sheets.find((s) => s.name.toLowerCase() === sheet.toLowerCase())?.id,
    AddSheet: (name?: string) => {
      record('AddSheet', state.active, [name]);
      if (!state.options.add_tab) return state.sheets[state.sheets.length - 1].id;
      const id = Math.max(...state.sheets.map((s) => s.id)) + 1;
      state.sheets.push({ id, name: name ?? `Sheet${id}`, rows: 30, columns: 20, lastRow: -1, lastCol: -1, header: { ...BLANK_HEADER }, rowHeight: {}, columnWidth: {} });
      activate(id);
      return id;
    },
    ActivateSheet: (index: number) => {
      record('ActivateSheet', state.active, [index]);
      activate(state.sheets[index].id);
    },
    RenameSheet: (index: number, name: string) => {
      state.sheets[index].name = name;
    },
    Batch: (fn: () => void) => fn(),
    SetRange: (address: any, value?: unknown) => {
      record('SetRange', sheetOf(address), [address, value]);
      grow(address);
      markUsed(address, value);
      if (textModel) storeValues(address, value);
      layoutLater();
    },
    ApplyStyle: (address: any, style?: unknown) => record('ApplyStyle', sheetOf(address), [address, style]),
    ApplyBorders: () => {},
    MergeCells: () => {},
    SetValidation: (address: any) => record('SetValidation', sheetOf(address), [address]),
    GetRange: () => undefined,
    SetColumnWidth: (column: unknown, width?: unknown, allowShrinking?: unknown) => {
      record('SetColumnWidth', state.active, [column, width]);
      if (textModel) {
        // grid.ts:8074-8122 (model): a list of columns (none = all), a width or TREB's auto-size
        // (AutoSizeColumn, grid.ts:2767-2791), then the active sheet is laid out again when the
        // `.treb-grid` node (layout.container; here the box's width) is wider than all its
        // columns (total_width, base_layout.ts:1668-1681), else redrawn at the last layout.
        const s = sheetById(state.active);
        const list = column === undefined
          ? Array.from({ length: s.columns }, (_, i) => i)
          : (Array.isArray(column) ? column : [column]) as number[];
        for (const c of list) {
          if (typeof width === 'number') {
            s.columnWidth[c] = width; // scale 1 (grid.ts:8092)
            continue;
          }
          let max = 0;
          for (let r = 0; r < s.rows; r++) {
            const v = s.values?.[`${r},${c}`];
            max = Math.max(max, (isValue(v) && autoSizeMeasures ? measure(String(v)) : 0) + AUTO_PAD);
          }
          if (allowShrinking === false) max = Math.max(columnWidthOf(s, c), max);
          if (max > AUTO_PAD + 2) s.columnWidth[c] = max;
        }
        if (boxWidth() > sum(s.columns, (i) => columnWidthOf(s, i))) layout();
        else drawOverflow(s);
        return;
      }
      if (typeof column === 'number' && typeof width === 'number') sheetById(state.active).columnWidth[column] = width;
    },
    Freeze: (...args: unknown[]) => record('Freeze', state.active, args),
    DeleteRows: (start: number, count = 1) => {
      record('DeleteRows', state.active, [start, count, boxHeight()]);
      const s = sheetById(state.active);
      s.rows -= count;
      const heights: Record<number, number> = {};
      for (const [k, v] of Object.entries(s.rowHeight)) {
        const row = Number(k);
        if (row < start) heights[row] = v;
        else if (row >= start + count) heights[row - count] = v;
      }
      s.rowHeight = heights;
      shiftUsed('lastRow', start, count);
      if (textModel) shiftValues('row', start, count);
      layout();
    },
    DeleteColumns: (start: number, count = 1) => {
      record('DeleteColumns', state.active, [start, count, boxWidth()]);
      const s = sheetById(state.active);
      s.columns -= count;
      const widths: Record<number, number> = {};
      for (const [k, v] of Object.entries(s.columnWidth)) {
        const column = Number(k);
        if (column < start) widths[column] = v;
        else if (column >= start + count) widths[column - count] = v;
      }
      s.columnWidth = widths;
      shiftUsed('lastCol', start, count);
      if (textModel) shiftValues('column', start, count);
      layoutLater();
    },
    SerializeDocument: (serializeOptions: { shrink?: boolean } = {}) => {
      record('SerializeDocument', state.active, [serializeOptions]);
      // embedded-spreadsheet.ts:4404-4408: shrink is true unless passed as an explicit false.
      const shrink = { shrink: true, ...serializeOptions }.shrink;
      return {
        sheet_data: state.sheets.map((s) => {
          const sizes = {
            default_row_height: DEFAULT_ROW_HEIGHT,
            default_column_width: DEFAULT_COLUMN_WIDTH,
            row_height: { ...s.rowHeight },
            column_width: flatten(s.columnWidth, DEFAULT_COLUMN_WIDTH),
          };
          if (!shrink) return { id: s.id, name: s.name, rows: s.rows, columns: s.columns, ...sizes };
          // Nested toJSON: rows = last_row (index), columns = last_col + 1; empty sheet 0 x 0.
          const used = s.lastRow < 0 ? { rows: 0, columns: 0 } : { rows: s.lastRow, columns: s.lastCol + 1 };
          return { id: s.id, name: s.name, rows: used.rows + 2, columns: used.columns + 1, ...sizes };
        }),
      };
    },
    ScrollTo: () => {},
    GetSelection: (qualified?: boolean) => (qualified ? state.selection.qualified : state.selection.plain),
    Subscribe: (handler: (event: unknown) => void) => {
      record('Subscribe', state.active, []);
      handlers.push(handler);
      return 1;
    },
    Cancel: () => {},
    Resize: () => {
      record('Resize', state.active, []);
      layout();
    },
  };
  // CreateSpreadsheet lays out Sheet 1 at once, in the box as it is then.
  layout();
  return api;
}

vi.mock('@trebco/treb', () => ({
  TREB: { CreateSpreadsheet: vi.fn((options: any) => createFake(options)) },
}));

class MockResizeObserver {
  private readonly callback: () => void;
  constructor(callback: () => void) {
    this.callback = () => callback();
  }
  observe = vi.fn(() => { resizeCallbacks.add(this.callback); });
  disconnect = vi.fn(() => { resizeCallbacks.delete(this.callback); });
  unobserve = vi.fn();
}
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = MockResizeObserver;

import { RecordingGrid, type RecordingGridHandle } from '../RecordingGrid';

beforeEach(() => {
  vi.spyOn(window, 'alert').mockImplementation(() => {});
  vi.spyOn(window, 'confirm').mockImplementation(() => true);
});
afterEach(() => {
  cleanup();
  resizeCallbacks.clear();
  vi.restoreAllMocks();
});

/**
 * Let TREB's deferred work run (microtask layouts, events), then the browser's
 * ResizeObserver (-> Resize() -> layout in the box as it is now), twice.
 */
async function settle() {
  for (let round = 0; round < 2; round++) {
    await act(async () => {
      for (let i = 0; i < 5; i++) await Promise.resolve();
    });
    act(() => resizeCallbacks.forEach((cb) => cb()));
  }
  await act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
  });
}

/** Layouts that added rows or columns to a sheet. */
const paddingLayouts = (sheetId?: number) =>
  fake.calls.filter((c) => c.method === 'layout' && (sheetId === undefined || c.sheetId === sheetId)
    && ((c.args[0] as number) > 0 || (c.args[1] as number) > 0));

// ── Fixtures ─────────────────────────────────────────────────────────────

function template(columnCount: number, summaryFieldCount = 0): RecorderTemplate {
  return {
    id: 'tpl88c4', name: 'T', equipmentTypeId: 'eq1', roundCount: 1, defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [{
      id: 'M', label: 'M', order: 0,
      columns: Array.from({ length: columnCount }, (_, i) => ({ id: `C${i}`, label: `Col ${i}`, order: i, type: 'number' as const })),
    }],
    summaryFields: Array.from({ length: summaryFieldCount }, (_, i) => ({
      id: `S${i}`, label: `Summary ${i}`, type: 'number' as const, expression: '1',
    })),
    customFunctions: [], status: 'active', version: 1,
    createdAt: new Date(), updatedAt: new Date(), createdBy: 'u', updatedBy: 'u',
  } as RecorderTemplate;
}

const rowsOf = (n: number): RecordRow[] => Array.from({ length: n }, (_, i) => ({ M_C0: i + 1 }));

function mount(tpl: RecorderTemplate, rows: RecordRow[], isReadOnly = false) {
  const ref = React.createRef<RecordingGridHandle>();
  const onRowsChange = vi.fn();
  render(<RecordingGrid ref={ref} template={tpl} rows={rows} isReadOnly={isReadOnly} onRowsChange={onRowsChange} />);
  const container: HTMLElement = fake.options.container;
  return { ref, onRowsChange, container };
}

/** The box height for Sheet 1 with `sheetRows` rows of 25 px: chrome + the 1 px header + the rows. */
const neededHeight = (sheetRows: number) => CHROME_H + MAIN_HEADER.height + sheetRows * DEFAULT_ROW_HEIGHT;
/** The box width for a sheet's first `columns` columns: chrome + header + their widths. */
const neededWidth = (s: FakeSheet, columns: number) => CHROME_W + s.header.width + sum(columns, (i) => columnWidthOf(s, i));
const cap = () => neededHeight(FIRST_DATA_ROW + 10);
const summaryHeight = (rows: number) => CHROME_H + BLANK_HEADER.height + rows * DEFAULT_ROW_HEIGHT;

// ── Tests ────────────────────────────────────────────────────────────────

describe('Phase 88C4 (G2): the box shows at most 10 data rows under the header rows', () => {
  it.each([
    [3, FIRST_DATA_ROW + 3],
    [10, FIRST_DATA_ROW + 10],
    [11, FIRST_DATA_ROW + 10],
    [30, FIRST_DATA_ROW + 10],
  ])('%i data rows: box height from %i sheet rows; Sheet 1 keeps FIRST_DATA_ROW + n rows; nothing padded', async (n, boxRows) => {
    const { container } = mount(template(3), rowsOf(n));
    await settle();
    expect(container.style.height).toBe(`${neededHeight(boxRows)}px`);
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + n);
    expect(mainSheet().columns).toBe(3);
    expect(container.style.width).toBe(`${neededWidth(mainSheet(), 3)}px`);
    expect(paddingLayouts()).toEqual([]);
  });

  it('the cap is 10 data rows: chrome + 1 px header + 12 rows x 25 px = 341 px in the fake', () => {
    expect(FIRST_DATA_ROW).toBe(2);
    expect(cap()).toBe(40 + 1 + 12 * 25);
  });

  it('addRow 10 -> 11: the box stays at the cap; deleteSelectedRow 11 -> 10: the box shows all 10 again', async () => {
    const { ref, container } = mount(template(3), rowsOf(10));
    await settle();
    expect(container.style.height).toBe(`${cap()}px`);

    act(() => ref.current!.addRow());
    await settle();
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 11);
    expect(container.style.height).toBe(`${cap()}px`);
    expect(container.style.width).toBe(`${neededWidth(mainSheet(), 3)}px`);

    fake.selection = { qualified: 'Data Record!A5', plain: 'A5' }; // data row 3
    act(() => ref.current!.deleteSelectedRow());
    // DeleteRows lays out inside the call: the box is already no taller than the sheet after the delete.
    const deleteCall = fake.calls.filter((c) => c.method === 'DeleteRows').pop()!;
    expect(deleteCall.args.slice(0, 2)).toEqual([4, 1]);
    expect(deleteCall.args[2]).toBeLessThanOrEqual(neededHeight(FIRST_DATA_ROW + 10));
    await settle();
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 10);
    expect(container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 10)}px`);
    expect(paddingLayouts()).toEqual([]);
  });

  it('deleteSelectedRow 12 -> 11: the pre-shrink (skipRow) is capped too; the box stays at the cap', async () => {
    const { ref, container } = mount(template(3), rowsOf(12));
    await settle();
    fake.selection = { qualified: 'Data Record!A3', plain: 'A3' }; // data row 1
    act(() => ref.current!.deleteSelectedRow());
    const deleteCall = fake.calls.filter((c) => c.method === 'DeleteRows').pop()!;
    expect(deleteCall.args.slice(0, 2)).toEqual([2, 1]);
    expect(deleteCall.args[2]).toBe(cap());
    await settle();
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 11);
    expect(container.style.height).toBe(`${cap()}px`);
    expect(paddingLayouts()).toEqual([]);
  });
});

describe('Phase 88C4 (G3): the Summary tab shows at most 10 rows', () => {
  it('12 summary fields: on the Summary tab the box is 10 rows tall and Summary keeps its 12 rows; back on Sheet 1 the box fits Sheet 1', async () => {
    const { container } = mount(template(3, 12), rowsOf(1));
    await settle();
    const summary = summarySheet()!;
    expect(summary.rows).toBe(12);

    act(() => fake.clickTab(1));
    await settle();
    expect(container.style.height).toBe(`${summaryHeight(10)}px`);
    expect(summary.rows).toBe(12);
    expect(summary.columns).toBe(2);
    expect(container.style.width).toBe(`${neededWidth(summary, 2)}px`);

    act(() => fake.clickTab(0));
    await settle();
    expect(container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 1)}px`);
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 1);
    expect(summary.rows).toBe(12);
  });
});

describe("Phase 88C4 (F1): TREB's hidden sort button no longer makes a fitted box scroll (model)", () => {
  it("1 data row: 76 px inside the box and 76 px of content; with the button laid out the model gives the planner's 114 / 76", async () => {
    mount(template(3), rowsOf(1));
    await settle();
    expect(fake.sortButton.style.display).toBe('none');
    expect(fake.grid.clientHeight).toBe(76);
    expect(fake.grid.scrollHeight).toBe(76);
    // As before this phase (button laid out): 114 vs 76, 38 px to scroll.
    fake.sortButton.style.display = '';
    expect(fake.grid.scrollHeight).toBe(114);
    expect(fake.grid.scrollHeight - fake.grid.clientHeight).toBe(38);
    fake.sortButton.style.display = 'none';
  });

  it('4 data rows: 151 / 151 with or without the button (the rows end below 114 px)', async () => {
    mount(template(3), rowsOf(4));
    await settle();
    expect(fake.grid.clientHeight).toBe(151);
    expect(fake.grid.scrollHeight).toBe(151);
    fake.sortButton.style.display = '';
    expect(fake.grid.scrollHeight).toBe(151);
    fake.sortButton.style.display = 'none';
  });

  it('the button stays out of layout and the content never exceeds a box that fits all rows: after addRow, deleteSelectedRow, a tab switch and a zoom', async () => {
    const { ref } = mount(template(3, 2), rowsOf(1));
    await settle();
    const fits = () => {
      expect(fake.sortButton.style.display).toBe('none');
      expect(fake.grid.scrollHeight).toBeLessThanOrEqual(fake.grid.clientHeight);
    };
    fits();

    act(() => ref.current!.addRow());
    await settle();
    fits();

    fake.selection = { qualified: 'Data Record!A4', plain: 'A4' };
    act(() => ref.current!.deleteSelectedRow());
    await settle();
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 1);
    fits();

    act(() => fake.clickTab(1));
    await settle();
    fits();
    act(() => fake.clickTab(0));
    await settle();
    fits();

    act(() => fake.zoom());
    await settle();
    expect(fake.calls.some((c) => c.method === 'Zoom')).toBe(true);
    fits();
  });

  it('a capped box (30 rows) scrolls by design: its scroll content is the rows, not the button', async () => {
    mount(template(3), rowsOf(30));
    await settle();
    expect(fake.grid.clientHeight).toBe(cap() - CHROME_H);
    expect(fake.grid.scrollHeight).toBe(MAIN_HEADER.height + (FIRST_DATA_ROW + 30) * DEFAULT_ROW_HEIGHT);
  });
});

describe('Phase 88C4: the 88C3 size monitor is gone', () => {
  const originalUrl = window.location.href;
  afterEach(() => window.history.replaceState(null, '', originalUrl));

  it('?gridlog=1 renders no grid-size-monitor box and logs no [gridlog] line', async () => {
    window.history.replaceState(null, '', '/?gridlog=1');
    expect(window.location.search).toBe('?gridlog=1');
    const info = vi.spyOn(console, 'info');
    const log = vi.spyOn(console, 'log');
    const { ref } = mount(template(3, 2), rowsOf(2));
    await settle();
    act(() => ref.current!.addRow());
    fake.selection = { qualified: 'Data Record!A3', plain: 'A3' };
    act(() => ref.current!.deleteSelectedRow());
    await settle();
    expect(document.querySelector('[data-testid="grid-size-monitor"]')).toBeNull();
    const lines = [...info.mock.calls, ...log.mock.calls].map((call) => call.map(String).join(' '));
    expect(lines.filter((line) => line.includes('[gridlog]'))).toEqual([]);
  });
});

// ── Phase 88C4 correction (owner ruling A): the Summary columns fit their text ──

/** The Extensometer template's 7 Summary labels (fixtures/extensometerIso9513Template.ts:341-375). */
const EXT_LABELS = ['Range class (code)', 'Range class', 'Fewer than 5 points', 'More than 20 points', 'Point spacing', 'Range ratio', 'Temperature'];
/** B7 in the planner's check: WT's invalid-computation message, 67 characters (RESULT §4). */
const WT_MESSAGE = 'SUMMARY_WT has no value because M_TW has no value in every row yet.';
/** The longest Summary label found (Crosshead E2309), 32 characters (RESULT §4 2d). */
const LONG_LABEL = 'Lower Limit of Verification (mm)';
const WT_INVALID: MockupCellResult = { value: null, error: { kind: 'invalid-computation', message: WT_MESSAGE } };
const WT_NUMBER: MockupCellResult = { value: 23.4 };
/** Model widths: A = the widest label ('Fewer than 5 points', 19 characters) + 14; B = WT's message (67) + 14. */
const EXT_A = 19 * CHAR_PX + AUTO_PAD;
const WT_B = 67 * CHAR_PX + AUTO_PAD;

/** `columnCount` Sheet 1 columns, and one Summary field per label (ids S0, S1, ...). */
function summaryTemplate(columnCount: number, labels: string[]): RecorderTemplate {
  const tpl = template(columnCount, labels.length);
  return { ...tpl, summaryFields: tpl.summaryFields.map((field, i) => ({ ...field, label: labels[i] })) };
}

/** Numbers in rows 1-6 (a number never runs on, tile_renderer.ts:1855-1856), row 7 as given. */
function extSummary(row7: MockupCellResult): Record<string, MockupCellResult> {
  return { S0: { value: 1 }, S1: { value: 2 }, S2: { value: 0 }, S3: { value: 0 }, S4: { value: 0.5 }, S5: { value: 10 }, S6: row7 };
}

/**
 * Mount, then the parent's first recalculation writes the Summary values while Sheet 1 is on
 * screen, as in the app (RESULT §4: the planner typed 50 + Tab on the Data Record tab).
 * Sheet 1 with 7 columns: a box about as wide as the planner's (client 631 here, 699 there).
 */
async function mountSummary(tpl: RecorderTemplate, values: Record<string, MockupCellResult>, isReadOnly = false) {
  const mounted = mount(tpl, rowsOf(1), isReadOnly);
  await settle();
  act(() => mounted.ref.current!.updateSummaryValues(values));
  await settle();
  return mounted;
}

/** Summary's column count in the sheet and in TREB's last layout (`last_column`). */
const summaryColumns = () => [summarySheet()!.columns, summarySheet()!.laidOut];
/** The width TREB lays out for a sheet's first `columns` columns (base_layout.ts:1668-1681). */
const laidOutWidth = (s: FakeSheet, columns: number) => sum(columns, (i) => columnWidthOf(s, i));
/**
 * The cells whose string is wider than the cell minus TREB's edges (the overflow test, tile_renderer.ts:1821).
 * Such a text runs on into the empty cells to its right, or is cut where the next cell holds a value (:1917-1925).
 */
const tooWide = (s: FakeSheet) => Object.entries(s.values ?? {})
  .filter(([key, v]) => typeof v === 'string' && measure(v) > columnWidthOf(s, Number(key.split(',')[1])) - 2 * EDGE)
  .map(([key]) => key);
/** The layouts of a sheet after its last DeleteColumns (the trim). */
const layoutsAfterLastTrim = (sheetId: number) => {
  const last = fake.calls.map((c) => c.method === 'DeleteColumns' && c.sheetId === sheetId).lastIndexOf(true);
  return fake.calls.slice(last + 1).filter((c) => c.method === 'layout' && c.sheetId === sheetId);
};

describe('Phase 88C4 correction (owner ruling A): on the Summary tab A and B are as wide as their text, so Summary keeps exactly 2 columns (text model)', () => {
  beforeEach(() => {
    textModel = true;
    autoSizeMeasures = true;
  });
  afterEach(() => {
    textModel = false;
    autoSizeMeasures = true;
  });

  it("control: if the columns stayed 100 px (auto-size measuring nothing), the model gives the planner's numbers — client 260, layout 4 x 100 = 400, scrollWidth 460, sheet 5 — and a browser zoom adds one more", async () => {
    autoSizeMeasures = false;
    await mountSummary(summaryTemplate(7, EXT_LABELS), extSummary(WT_INVALID));
    act(() => fake.clickTab(1));
    // settle() runs the observer twice: TREB's own and RecordingGrid's (RESULT §4 step 3).
    await settle();
    const summary = summarySheet()!;
    // A1, A3, A4 (18-19 characters) are cut at A's edge, B holds a value beside them; B7's message runs on into C, D, ...
    expect(tooWide(summary)).toEqual(['0,0', '2,0', '3,0', '6,1']);
    expect(fake.grid.clientWidth).toBe(260);
    expect(summary.laidOut).toBe(4);
    expect(laidOutWidth(summary, summary.laidOut!)).toBe(400);
    expect(BLANK_HEADER.width + laidOutWidth(summary, summary.laidOut!)).toBe(460);
    expect(summary.columns).toBe(5);
    // A browser zoom lays out and draws once more, with no event to RecordingGrid (grid.ts:7347-7352).
    act(() => fake.browserZoom());
    expect(summaryColumns()).toEqual([6, 5]);
  });

  it.each([false, true])('on the Summary tab (read-only: %s): A = the widest label + 14, B = the message + 14; the box is chrome + header + A + B; Summary is 2 columns laid out and in the sheet, with nothing padded after the trim', async (isReadOnly) => {
    const { container } = await mountSummary(summaryTemplate(7, EXT_LABELS), extSummary(WT_INVALID), isReadOnly);
    act(() => fake.clickTab(1));
    await settle();
    const summary = summarySheet()!;
    expect(columnWidthOf(summary, 0)).toBe(EXT_A);
    expect(columnWidthOf(summary, 1)).toBe(WT_B);
    expect([EXT_A, WT_B]).toEqual([147, 483]);
    // The broken link: no string runs on past its cell, so the overflow loop never runs.
    expect(tooWide(summary)).toEqual([]);
    expect(summaryColumns()).toEqual([2, 2]);
    expect(container.style.width).toBe(`${CHROME_W + BLANK_HEADER.width + EXT_A + WT_B}px`);
    expect(container.style.height).toBe(`${summaryHeight(7)}px`);
    // No sideways scroll onto empty columns: the client is exactly the header + the laid-out columns.
    expect(fake.grid.clientWidth).toBe(BLANK_HEADER.width + laidOutWidth(summary, summary.laidOut!));
    // Phase 82 holds: after the trim TREB lays Summary out again, and none of those passes pads.
    const after = layoutsAfterLastTrim(summary.id);
    expect(after.length).toBeGreaterThan(0);
    expect(after.filter((c) => c.args[0] !== 0 || c.args[1] !== 0)).toEqual([]);
    // The order: the widths (back to 100, then auto-size, no shrinking) come before the trim.
    const methods = fake.calls.filter((c) => c.sheetId === summary.id && ['SetColumnWidth', 'DeleteColumns'].includes(c.method));
    expect(methods.slice(-3).map((c) => [c.method, c.args[0]])).toEqual([
      ['SetColumnWidth', [0, 1]],
      ['SetColumnWidth', [0, 1]],
      ['DeleteColumns', 2],
    ]);
    expect(methods.slice(-3, -1).map((c) => c.args[1])).toEqual([DEFAULT_COLUMN_WIDTH, undefined]);
  });

  it('after mount (Sheet 1 on screen, values written): Summary is 2 columns and no width was set on it', async () => {
    await mountSummary(summaryTemplate(7, EXT_LABELS), extSummary(WT_INVALID));
    const summary = summarySheet()!;
    expect(summary.columns).toBe(2);
    expect(fake.calls.filter((c) => c.method === 'SetColumnWidth' && c.sheetId === summary.id)).toEqual([]);
    expect(summary.columnWidth).toEqual({});
  });

  it("a tab switch either way: Sheet 1 is fitted as before, with no width call of its own after mount; back on Summary it is 2 columns again", async () => {
    const { container } = await mountSummary(summaryTemplate(7, EXT_LABELS), extSummary(WT_INVALID));
    const main = mainSheet();
    const mainWidthCalls = () => fake.calls.filter((c) => c.method === 'SetColumnWidth' && c.sheetId === main.id);
    const atMount = mainWidthCalls().length;
    expect(atMount).toBeGreaterThan(0); // applyLayout's Phase 20 widths
    expect(mainWidthCalls().every((c) => typeof c.args[1] === 'number')).toBe(true); // never TREB's auto-size

    act(() => fake.clickTab(1));
    await settle();
    expect(summaryColumns()).toEqual([2, 2]);

    act(() => fake.clickTab(0));
    await settle();
    expect(container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 1)}px`);
    expect(container.style.width).toBe(`${neededWidth(main, 7)}px`);
    expect([main.rows, main.columns]).toEqual([FIRST_DATA_ROW + 1, 7]);
    expect(mainWidthCalls()).toHaveLength(atMount);

    act(() => fake.clickTab(1));
    await settle();
    const summary = summarySheet()!;
    expect(summaryColumns()).toEqual([2, 2]);
    expect([columnWidthOf(summary, 0), columnWidthOf(summary, 1)]).toEqual([EXT_A, WT_B]);
    expect(container.style.width).toBe(`${CHROME_W + BLANK_HEADER.width + EXT_A + WT_B}px`);
    expect(tooWide(summary)).toEqual([]);
  });

  it("a TREB scale change ('view-change') and a browser zoom (no event) on the Summary tab: still 2 columns", async () => {
    const { container } = await mountSummary(summaryTemplate(7, EXT_LABELS), extSummary(WT_INVALID));
    act(() => fake.clickTab(1));
    await settle();

    act(() => fake.zoom());
    await settle();
    expect(fake.calls.some((c) => c.method === 'Zoom')).toBe(true);
    expect(summaryColumns()).toEqual([2, 2]);
    expect(container.style.width).toBe(`${CHROME_W + BLANK_HEADER.width + EXT_A + WT_B}px`);

    act(() => fake.browserZoom());
    expect(fake.calls.some((c) => c.method === 'BrowserZoom')).toBe(true);
    expect(summaryColumns()).toEqual([2, 2]);
    await settle();
    expect(summaryColumns()).toEqual([2, 2]);
    expect(fake.grid.clientWidth).toBe(BLANK_HEADER.width + EXT_A + WT_B);
  });

  it('new values while the Summary tab is on screen: B widens to the message, then back to 100 px when only numbers show; 2 columns throughout', async () => {
    const { ref, container } = await mountSummary(summaryTemplate(7, EXT_LABELS), extSummary(WT_NUMBER));
    act(() => fake.clickTab(1));
    await settle();
    const summary = summarySheet()!;
    expect([columnWidthOf(summary, 0), columnWidthOf(summary, 1)]).toEqual([EXT_A, DEFAULT_COLUMN_WIDTH]);
    expect(container.style.width).toBe(`${CHROME_W + BLANK_HEADER.width + EXT_A + DEFAULT_COLUMN_WIDTH}px`);
    expect(summaryColumns()).toEqual([2, 2]);

    act(() => ref.current!.updateSummaryValues(extSummary(WT_INVALID)));
    await settle();
    expect(columnWidthOf(summary, 1)).toBe(WT_B);
    expect(container.style.width).toBe(`${CHROME_W + BLANK_HEADER.width + EXT_A + WT_B}px`);
    expect(summaryColumns()).toEqual([2, 2]);
    expect(tooWide(summary)).toEqual([]);

    act(() => ref.current!.updateSummaryValues(extSummary(WT_NUMBER)));
    await settle();
    expect(columnWidthOf(summary, 1)).toBe(DEFAULT_COLUMN_WIDTH);
    expect(container.style.width).toBe(`${CHROME_W + BLANK_HEADER.width + EXT_A + DEFAULT_COLUMN_WIDTH}px`);
    expect(summaryColumns()).toEqual([2, 2]);
  });

  it('a long label beside a blank value (a field awaiting input): A is as wide as the label, B keeps 100 px, 2 columns', async () => {
    const { container } = await mountSummary(
      summaryTemplate(3, [LONG_LABEL, 'Points']),
      { S0: { value: null, error: { kind: 'awaiting-input', message: 'waiting' } }, S1: { value: 3 } },
    );
    act(() => fake.clickTab(1));
    await settle();
    const summary = summarySheet()!;
    expect(columnWidthOf(summary, 0)).toBe(32 * CHAR_PX + AUTO_PAD);
    expect(columnWidthOf(summary, 1)).toBe(DEFAULT_COLUMN_WIDTH);
    expect(tooWide(summary)).toEqual([]);
    expect(summaryColumns()).toEqual([2, 2]);
    expect(container.style.width).toBe(`${CHROME_W + BLANK_HEADER.width + 238 + DEFAULT_COLUMN_WIDTH}px`);
    expect(container.style.height).toBe(`${summaryHeight(2)}px`);
  });
});
