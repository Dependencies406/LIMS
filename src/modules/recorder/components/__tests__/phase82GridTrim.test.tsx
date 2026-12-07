/** @vitest-environment jsdom */
/**
 * phase82GridTrim.test.tsx
 *
 * Phase 82 (owner rulings M1-M5): the record grid shows only the record's rows
 * and the template's columns, the Summary tab only its own rows and two
 * columns, and the grid box is as tall as its rows, up to 10 data rows (Phase 88C4; was 500 px).
 *
 * TREB cannot run in jsdom, so this is a fake that follows TREB 38.6.2's own
 * rules, each read from its source (docs/PHASE_82_RESULT.md §2b, C2, F2):
 *   - a new sheet is 30 x 20 (treb-data-model sheet.ts:323 Sheet.Blank; grid_base.ts:2090);
 *   - SetRange past the last row / column grows the sheet to that cell, expand
 *     or not (grid_base.ts:1647-1660 SetRangeInternal -> cells.ts:340-350 EnsureCell);
 *   - DeleteRows / DeleteColumns name no sheet and act on the ACTIVE sheet,
 *     lowering its row / column count (embedded-spreadsheet.ts:3410, :3430;
 *     grid_base.ts:2135-2139; cells.ts:249-258);
 *   - AddSheet (add_tab on) appends a sheet and makes it active; ActivateSheet switches;
 *   - SerializeDocument().sheet_data[i].rows / .columns, in sheet order (sheet.ts:2843-2844;
 *     embedded-spreadsheet.ts:5382), is the sheet's real size ONLY with `{ shrink: false }`
 *     (sheet.ts:2759-2762). Without it shrink defaults to true (embedded-spreadsheet.ts:4404-4408)
 *     and the size is the used area padded (sheet.ts:2767-2768 rows += 2, columns += 1) on top of
 *     the nested toJSON extent (sheet.ts:2746 nested: true; treb-base-types cells.ts:787/807
 *     rows: last_row, columns: last_col + 1; empty sheet cells.ts:813 -> 0 x 0). "Used" = a cell
 *     holding a non-empty value (cells.ts:671, :687-694; styles do not count, decorated_cells off);
 *     each serialized sheet also carries default_row_height 25, default_column_width 100,
 *     row_height and the non-default column_width (sheet.ts:2857-2861, :2517-2525, :122-125);
 *   - LAYOUT (Correction 2): when the `.treb-grid` node's client size is larger than the
 *     ACTIVE sheet's rows / columns plus its header, TREB adds rows / columns to fill it
 *     (base_layout.ts:2316-2334), and drawing them creates the cells, so the sheet grows
 *     (tile_renderer.ts:692 CellData -> sheet.ts:1514 -> cells.ts:345/:350). The header is
 *     1 x 1 on Sheet 1 (headers: false, grid_base.ts:4355) and 60 x 25 on a new sheet
 *     (sheet.ts:56/:306, :214), written into `.treb-grid`'s grid template (grid_layout.ts:150-151);
 *   - layout TIMING: DeleteRows, ActivateSheet, AddSheet, Resize() lay out inside the call
 *     (grid.ts:7939-7945, :2928-2945, embedded-spreadsheet.ts:3726-3730); DeleteColumns and
 *     SetRange in the next microtask (grid.ts:8027-8029, :3381-3386, :8349-8364); events reach
 *     Subscribe in a later microtask (treb-utils event_source.ts:93); a tab switch sends
 *     `{ type: 'selection', reason: 'sheet-change' }` (grid.ts:7005-7009, embedded :6591-6596).
 * Every call is recorded with the sheet it lands on; every layout as 'layout' with
 * [rows added, columns added].
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, waitFor, act } from '@testing-library/react';
import type { RecorderTemplate, RecordRow } from '../../../../types';
import { FIRST_DATA_ROW } from '../../../../services/recordingGridDocument';

/** lastRow / lastCol: 0-based index of the last row / column holding a value (-1 = none), as TREB's toJSON tracks it. */
interface FakeSheet {
  id: number; name: string; rows: number; columns: number; lastRow: number; lastCol: number;
  header: { width: number; height: number };
  rowHeight: Record<number, number>;
  columnWidth: Record<number, number>;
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
}

/** Fake page: 40 px of chrome under/over the grid (tab bar + horizontal scrollbar), 15 px beside it (vertical scrollbar). */
const CHROME_H = 40;
const CHROME_W = 15;
const PAGE_WIDTH = 1200;
const DEFAULT_ROW_HEIGHT = 25;
const DEFAULT_COLUMN_WIDTH = 100;
const MAIN_HEADER = { width: 1, height: 1 };
const BLANK_HEADER = { width: 60, height: 25 };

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

function defineSize(node: HTMLElement, prop: 'clientHeight' | 'offsetHeight' | 'clientWidth' | 'offsetWidth', get: () => number) {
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
  } as FakeTreb;
  fake = state;

  // TREB's own layout nodes inside the container (grid.ts:1664, grid_layout.ts:44, :51).
  const container: HTMLElement = options.container;
  const grid = document.createElement('div');
  grid.className = 'treb-grid';
  const header = document.createElement('div');
  header.className = 'treb-top-header';
  const contents = document.createElement('div');
  contents.className = 'treb-contents';
  grid.appendChild(header);
  grid.appendChild(contents);
  container.appendChild(grid);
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
  };
  const layoutLater = () => queueMicrotask(layout);

  const handlers: Array<(event: unknown) => void> = [];
  const emitLater = (event: unknown) => queueMicrotask(() => handlers.forEach((h) => h(event)));
  const activate = (id: number) => {
    state.active = id;
    layout();
    emitLater({ type: 'selection', reason: 'sheet-change' });
  };
  state.clickTab = (index: number) => {
    record('ClickTab', state.active, [index]);
    activate(state.sheets[index].id);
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
      layoutLater();
    },
    ApplyStyle: (address: any, style?: unknown) => record('ApplyStyle', sheetOf(address), [address, style]),
    ApplyBorders: () => {},
    MergeCells: () => {},
    SetValidation: (address: any) => record('SetValidation', sheetOf(address), [address]),
    GetRange: () => undefined,
    SetColumnWidth: (column: unknown, width?: unknown) => {
      record('SetColumnWidth', state.active, [column, width]);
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
    id: 'tpl82', name: 'T', equipmentTypeId: 'eq1', roundCount: 1, defaultRowCount: 1,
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

// ── Tests ────────────────────────────────────────────────────────────────

describe('Phase 82: the grid holds only the record\'s rows and the template\'s columns', () => {
  it('a. 5 rows, 3 template columns: Sheet 1 ends with FIRST_DATA_ROW + 5 rows and 3 columns; expand: false', () => {
    mount(template(3), rowsOf(5));
    expect(fake.options.expand).toBe(false);
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 5);
    expect(mainSheet().columns).toBe(3);
  });

  it('a2. a grid larger than 30 x 20 (40 rows, 25 columns) is still seeded whole and kept whole', () => {
    mount(template(25), rowsOf(40));
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 40);
    expect(mainSheet().columns).toBe(25);
    // Nothing was cut from a sheet that is already the right size.
    expect(fake.calls.filter((c) => c.method === 'DeleteRows' || c.method === 'DeleteColumns')).toEqual([]);
  });

  it('b. rows = []: one data row', () => {
    mount(template(3), []);
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 1);
    expect(mainSheet().columns).toBe(3);
  });

  it('c. Summary: summaryFields.length rows and 2 columns; each sheet trimmed while active; Sheet 1 active at the end', () => {
    mount(template(3, 4), rowsOf(5));
    const summary = summarySheet()!;
    expect(summary).toBeDefined();
    expect(summary.rows).toBe(4);
    expect(summary.columns).toBe(2);
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 5);
    expect(mainSheet().columns).toBe(3);

    const trims = fake.calls.filter((c) => c.method === 'DeleteRows' || c.method === 'DeleteColumns');
    // The fake's DeleteRows/DeleteColumns act on the active sheet (as TREB's do), so each sheet's own trim
    // is recorded with that sheet's id — the Summary sheet's while Summary was active, Sheet 1's after ActivateSheet(0).
    expect(trims.filter((c) => c.sheetId === summary.id).map((c) => c.method).sort()).toEqual(['DeleteColumns', 'DeleteRows']);
    expect(trims.filter((c) => c.sheetId === mainSheet().id).map((c) => c.method).sort()).toEqual(['DeleteColumns', 'DeleteRows']);
    const activateAt = fake.calls.findIndex((c) => c.method === 'ActivateSheet');
    const summaryTrimAt = fake.calls.findIndex((c) => c.method === 'DeleteRows' && c.sheetId === summary.id);
    const mainTrimAt = fake.calls.findIndex((c) => c.method === 'DeleteRows' && c.sheetId === mainSheet().id);
    expect(summaryTrimAt).toBeLessThan(activateAt);
    expect(mainTrimAt).toBeGreaterThan(activateAt);
    expect(fake.active).toBe(mainSheet().id);
    // Every trim before Subscribe.
    const subscribeAt = fake.calls.findIndex((c) => c.method === 'Subscribe');
    for (const trim of trims) expect(fake.calls.indexOf(trim)).toBeLessThan(subscribeAt);
  });

  it('d. no summary fields: no AddSheet, no Summary trim', () => {
    mount(template(3), rowsOf(5));
    expect(fake.calls.filter((c) => c.method === 'AddSheet')).toEqual([]);
    expect(fake.sheets).toHaveLength(1);
    expect(fake.calls.filter((c) => (c.method === 'DeleteRows' || c.method === 'DeleteColumns') && c.sheetId !== mainSheet().id)).toEqual([]);
  });

  it('e. addRow: Sheet 1 has one row more; deleteSelectedRow: one row fewer, through DeleteRows(rowIndex, 1)', () => {
    const { ref } = mount(template(3), rowsOf(5));
    act(() => ref.current!.addRow());
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 6);
    expect(mainSheet().columns).toBe(3);

    const before = fake.calls.length;
    fake.selection = { qualified: 'Data Record!A4', plain: 'A4' }; // data row 2 (0-based grid row 3)
    act(() => ref.current!.deleteSelectedRow());
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 5);
    expect(fake.calls.slice(before).filter((c) => c.method === 'DeleteRows').map((c) => c.args.slice(0, 2))).toEqual([[3, 1]]);
  });

  it('f. a read-only grid is trimmed the same way', () => {
    mount(template(3, 2), rowsOf(5), true);
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 5);
    expect(mainSheet().columns).toBe(3);
    expect(summarySheet()!.rows).toBe(2);
    expect(summarySheet()!.columns).toBe(2);
  });

  it('g. mounting does not call onRowsChange', async () => {
    const { onRowsChange, container } = mount(template(3, 2), rowsOf(5));
    await settle();
    await waitFor(() => expect(container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 5)}px`));
    expect(onRowsChange).not.toHaveBeenCalled();
  });

  it('h. box height: as tall as the rows up to 10 data rows, capped above; recalculated after addRow and deleteSelectedRow', async () => {
    const small = mount(template(3), rowsOf(5));
    const fiveRows = neededHeight(FIRST_DATA_ROW + 5);
    expect(fiveRows).toBeLessThanOrEqual(500);
    await settle();
    expect(small.container.style.height).toBe(`${fiveRows}px`);

    act(() => small.ref.current!.addRow());
    await settle();
    expect(small.container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 6)}px`);

    fake.selection = { qualified: 'Data Record!A3', plain: 'A3' };
    act(() => small.ref.current!.deleteSelectedRow());
    await settle();
    expect(small.container.style.height).toBe(`${fiveRows}px`);
    cleanup();

    const large = mount(template(3), rowsOf(40));
    expect(neededHeight(FIRST_DATA_ROW + 40)).toBeGreaterThan(500);
    await settle();
    expect(large.container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 10)}px`);
  });

  it('h2. the fallback className keeps only w-full (no fixed or minimum height class)', () => {
    const { container } = mount(template(3), rowsOf(5));
    expect(container.className).toBe('w-full');
  });

  it('i. a template with no columns: no throw, and no sheet is cut to zero rows or zero columns', () => {
    expect(() => mount(template(0, 0), [])).not.toThrow();
    expect(mainSheet().rows).toBeGreaterThanOrEqual(1);
    expect(mainSheet().columns).toBeGreaterThanOrEqual(1);
    for (const sheet of fake.sheets) {
      expect(sheet.rows).toBeGreaterThan(0);
      expect(sheet.columns).toBeGreaterThan(0);
    }
  });

  it('j. shrink: a fresh 30 x 20 sheet holding a 5-row record is cut by its REAL size, not the shrunk used area', () => {
    mount(template(4), rowsOf(5));
    const target = FIRST_DATA_ROW + 5;
    expect(mainSheet().rows).toBe(target);
    expect(mainSheet().columns).toBe(4);
    const trims = fake.calls.filter((c) => (c.method === 'DeleteRows' || c.method === 'DeleteColumns') && c.sheetId === mainSheet().id);
    expect(trims.find((c) => c.method === 'DeleteRows')!.args.slice(0, 2)).toEqual([target, 30 - target]);
    expect(trims.find((c) => c.method === 'DeleteColumns')!.args.slice(0, 2)).toEqual([4, 20 - 4]);
  });
});

describe('Phase 82 correction 2: the box is never larger than the sheet (TREB pads a larger box)', () => {
  it('k. 5-row record, 4 columns: after mount + layout Sheet 1 is FIRST_DATA_ROW + 5 x 4; the box fits it exactly', async () => {
    const { container } = mount(template(4), rowsOf(5));
    await settle();
    const sheet = mainSheet();
    expect(sheet.rows).toBe(FIRST_DATA_ROW + 5);
    expect(sheet.columns).toBe(4);
    // The 4 widths the grid set itself (applyLayout's SetColumnWidth), not TREB's default.
    expect(Object.keys(sheet.columnWidth).map(Number).filter((c) => c < 4)).toEqual([0, 1, 2, 3]);
    expect(container.style.height).toBe(`${CHROME_H + MAIN_HEADER.height + 7 * DEFAULT_ROW_HEIGHT}px`);
    expect(container.style.width).toBe(`${neededWidth(sheet, 4)}px`);
    expect(container.style.maxWidth).toBe('100%');
    expect(paddingLayouts(sheet.id)).toEqual([]);
  });

  it('l. 30-row record: box 10 data rows tall; the rows stay FIRST_DATA_ROW + 30', async () => {
    const { container } = mount(template(3), rowsOf(30));
    await settle();
    expect(container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 10)}px`);
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 30);
    expect(mainSheet().columns).toBe(3);
    expect(paddingLayouts()).toEqual([]);
  });

  it('l2. more columns than the page is wide: the box is capped by the page and no column is added', async () => {
    const { container } = mount(template(30), rowsOf(5));
    await settle();
    const sheet = mainSheet();
    expect(neededWidth(sheet, 30)).toBeGreaterThan(PAGE_WIDTH);
    expect(container.style.maxWidth).toBe('100%');
    expect(container.clientWidth).toBe(PAGE_WIDTH);
    expect(sheet.columns).toBe(30);
    expect(paddingLayouts()).toEqual([]);
  });

  it('m. addRow then deleteSelectedRow: rows +1 then back; the box follows; no extra row after the delete', async () => {
    const { ref, container } = mount(template(4), rowsOf(5));
    await settle();

    act(() => ref.current!.addRow());
    await settle();
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 6);
    expect(container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 6)}px`);

    fake.selection = { qualified: 'Data Record!A4', plain: 'A4' };
    act(() => ref.current!.deleteSelectedRow());
    // DeleteRows lays out inside the call: the box was already down to the sheet without that row.
    const deleteCall = fake.calls.filter((c) => c.method === 'DeleteRows').pop()!;
    expect(deleteCall.args.slice(0, 2)).toEqual([3, 1]);
    expect(deleteCall.args[2]).toBeLessThanOrEqual(neededHeight(FIRST_DATA_ROW + 5));
    await settle();
    expect(mainSheet().rows).toBe(FIRST_DATA_ROW + 5);
    expect(container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 5)}px`);
    expect(paddingLayouts()).toEqual([]);
  });

  it('n. tab switch to Summary and back: Summary is n x 2 and the box fits it; back on Sheet 1 the box fits Sheet 1', async () => {
    // 1 data row (3 sheet rows) and 6 summary fields: Summary is the taller sheet, Sheet 1 the wider one,
    // so each switch lays out a box larger than the new sheet in one direction (TREB pads it at once).
    const { container } = mount(template(4, 6), rowsOf(1));
    await settle();
    const main = mainSheet();
    const summary = summarySheet()!;
    expect(container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 1)}px`);

    act(() => fake.clickTab(1));
    expect(paddingLayouts(summary.id).length).toBeGreaterThan(0); // the hazard is real in the fake
    await settle();
    expect(summary.rows).toBe(6);
    expect(summary.columns).toBe(2);
    expect(container.style.height).toBe(`${CHROME_H + BLANK_HEADER.height + 6 * DEFAULT_ROW_HEIGHT}px`);
    expect(container.style.width).toBe(`${neededWidth(summary, 2)}px`);

    act(() => fake.clickTab(0));
    expect(paddingLayouts(main.id).length).toBeGreaterThan(0);
    await settle();
    expect(main.rows).toBe(FIRST_DATA_ROW + 1);
    expect(main.columns).toBe(4);
    expect(container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 1)}px`);
    expect(container.style.width).toBe(`${neededWidth(main, 4)}px`);
  });
});
