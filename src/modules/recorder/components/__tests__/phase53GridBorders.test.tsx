/** @vitest-environment jsdom */
/**
 * phase53GridBorders.test.tsx
 *
 * Phase 53: every cell of the recording grid (and of the Summary tab) has a
 * border, coloured cells included, and it is still there after a
 * recalculation and after Add Row. The section divider survives too.
 *
 * TREB cannot run in jsdom, so this is the recording fake from the 49K/49M
 * tests with a small STYLE MODEL added, following TREB's own source:
 *   - ApplyStyle(area, style, delta): delta merges into the cell's style,
 *     delta:false replaces it (treb-base-types style.ts Style.Merge);
 *   - ApplyBorders(area, 'all', width): sets all four border keys on every cell
 *     of the area, and clears the facing side of every cell around it
 *     (treb-grid grid_base.ts ApplyBordersInternal, the "mirror" clears).
 * An edge counts as drawn when either cell on it carries a border on that side
 * (tile_renderer.ts RenderCellBorders paints its own and its neighbours').
 */

import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import type { CellStyle } from '@trebco/treb';
import type { RecorderTemplate } from '../../../../types';

interface Recorded {
  method: string;
  sheetId: number;
  address: any;
  value?: unknown;
}

interface FakeTreb {
  options: any;
  sheets: Array<{ id: number; name: string }>;
  active: number;
  calls: Recorded[];
  styles: Map<string, CellStyle>;
  api: any;
}

let fake: FakeTreb;

function sheetOf(address: any): number {
  if (address && typeof address === 'object') {
    if (typeof address.sheet_id === 'number') return address.sheet_id;
    if (address.start && typeof address.start.sheet_id === 'number') return address.start.sheet_id;
  }
  return fake.active;
}

function cellsOf(address: any): Array<{ row: number; column: number }> {
  const start = address.start ?? address;
  const end = address.end ?? address;
  const out: Array<{ row: number; column: number }> = [];
  for (let row = start.row; row <= end.row; row++) {
    for (let column = start.column; column <= end.column; column++) out.push({ row, column });
  }
  return out;
}

const key = (sheetId: number, row: number, column: number) => `${sheetId}:${row}:${column}`;

function styleAt(sheetId: number, row: number, column: number): CellStyle {
  return fake.styles.get(key(sheetId, row, column)) ?? {};
}

function updateStyle(sheetId: number, row: number, column: number, style: CellStyle, delta: boolean) {
  if (row < 0 || column < 0) return;
  const current = styleAt(sheetId, row, column);
  fake.styles.set(key(sheetId, row, column), delta ? { ...current, ...style } : { ...style });
}

function applyBordersModel(address: any, borders: string, width: number) {
  expect(borders).toBe('all'); // the only kind RecordingGrid uses
  const sheetId = sheetOf(address);
  const start = address.start;
  const end = address.end;
  for (const { row, column } of cellsOf(address)) {
    updateStyle(sheetId, row, column, {
      border_top: width, border_bottom: width, border_left: width, border_right: width,
      border_top_fill: {}, border_bottom_fill: {}, border_left_fill: {}, border_right_fill: {},
    }, true);
  }
  for (let column = start.column; column <= end.column; column++) {
    updateStyle(sheetId, start.row - 1, column, { border_bottom: 0, border_bottom_fill: {} }, true);
    updateStyle(sheetId, end.row + 1, column, { border_top: 0, border_top_fill: {} }, true);
  }
  for (let row = start.row; row <= end.row; row++) {
    updateStyle(sheetId, row, start.column - 1, { border_right: 0, border_right_fill: {} }, true);
    updateStyle(sheetId, row, end.column + 1, { border_left: 0, border_left_fill: {} }, true);
  }
}

function createFake(options: any): any {
  const state: FakeTreb = { options, sheets: [{ id: 1, name: 'Sheet1' }], active: 1, calls: [], styles: new Map(), api: null };
  fake = state;
  for (const command of ['add-tab', 'delete-tab']) {
    const button = document.createElement('div');
    button.dataset.command = command;
    options.container.appendChild(button);
  }
  const record = (method: string, address: any, value?: unknown) =>
    state.calls.push({ method, sheetId: sheetOf(address), address, value });
  const onActive = (method: string, ...args: unknown[]) =>
    state.calls.push({ method, sheetId: state.active, address: args });
  state.api = {
    GetSheetID: (sheet: string | number) =>
      typeof sheet === 'number'
        ? state.sheets[sheet]?.id
        : state.sheets.find((s) => s.name.toLowerCase() === sheet.toLowerCase())?.id,
    AddSheet: (name?: string) => {
      if (!state.options.add_tab) return state.sheets[state.sheets.length - 1].id;
      const id = Math.max(...state.sheets.map((s) => s.id)) + 1;
      state.sheets.push({ id, name: name ?? `Sheet${id}` });
      state.active = id;
      return id;
    },
    ActivateSheet: (index: number) => {
      const target = state.sheets[index];
      if (target) state.active = target.id;
    },
    Batch: (fn: () => void) => fn(),
    SetRange: (address: any, value?: unknown) => record('SetRange', address, value),
    ApplyStyle: (address: any, style: CellStyle = {}, delta = true) => {
      record('ApplyStyle', address, style);
      const sheetId = sheetOf(address);
      for (const { row, column } of cellsOf(address)) updateStyle(sheetId, row, column, style, delta);
    },
    ApplyBorders: (address: any, borders: string, width = 1) => {
      record('ApplyBorders', address, { borders, width });
      applyBordersModel(address, borders, width);
    },
    RenameSheet: (index: number, name: string) => {
      state.sheets[index].name = name;
    },
    MergeCells: (address: any) => record('MergeCells', address),
    SetValidation: (address: any, list?: unknown) => record('SetValidation', address, list),
    GetRange: (address: any) => {
      record('GetRange', address);
      return undefined;
    },
    SetColumnWidth: (...args: unknown[]) => onActive('SetColumnWidth', ...args),
    Freeze: (...args: unknown[]) => onActive('Freeze', ...args),
    DeleteRows: (...args: unknown[]) => onActive('DeleteRows', ...args),
    DeleteColumns: (...args: unknown[]) => onActive('DeleteColumns', ...args),
    SerializeDocument: () => ({ sheet_data: state.sheets.map(() => ({ rows: 30, columns: 20 })) }),
    ScrollTo: (...args: unknown[]) => onActive('ScrollTo', ...args),
    GetSelection: () => '',
    Subscribe: () => 1,
    Cancel: () => {},
    Resize: () => {},
  };
  return state.api;
}

vi.mock('@trebco/treb', () => ({
  TREB: { CreateSpreadsheet: vi.fn((options: any) => createFake(options)) },
}));

class MockResizeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = MockResizeObserver;

import { RecordingGrid, type RecordingGridHandle } from '../RecordingGrid';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/**
 * Grid columns: 0 A_IN (input), 1 A_F (formula), 2 B_G (formula, first column
 * of section B — the divider column), 3 B_X (input). Rows 0-1 are headers.
 */
function template(): RecorderTemplate {
  return {
    id: 'tpl53', name: 'T', equipmentTypeId: 'eq1', roundCount: 1, defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'A', label: 'Section A', order: 0,
        columns: [
          { id: 'IN', label: 'In', order: 0, type: 'number' },
          { id: 'F', label: 'F', order: 1, type: 'formula', expression: 'A_IN * 2' },
        ],
      },
      {
        id: 'B', label: 'Section B', order: 1,
        columns: [
          { id: 'G', label: 'G', order: 0, type: 'formula', expression: 'A_IN + 1' },
          { id: 'X', label: 'X', order: 1, type: 'number' },
        ],
      },
    ],
    summaryFields: [
      { id: 'S1', label: 'Max', type: 'number', expression: 'col_max(A_F)' },
      { id: 'S2', label: 'Min', type: 'number', expression: 'col_min(A_F)' },
    ],
    customFunctions: [], status: 'active', version: 1,
    createdAt: new Date(), updatedAt: new Date(), createdBy: 'u', updatedBy: 'u',
  } as RecorderTemplate;
}

const COLUMNS = 4;
const DIVIDER_COLUMN = 2;
const mainId = () => fake.sheets[0].id;
const summaryId = () => fake.sheets.find((s) => s.name === 'Summary')!.id;

function mount() {
  const ref = React.createRef<RecordingGridHandle>();
  render(<RecordingGrid ref={ref} template={template()} rows={[{ A_IN: 1 }, { A_IN: 2 }]} onRowsChange={vi.fn()} />);
  return ref;
}

/** Every edge of every cell in rows x columns is drawn by one of the two cells on it. */
function missingEdges(sheetId: number, rows: number, columns: number): string[] {
  const missing: string[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const s = styleAt(sheetId, row, column);
      const up = styleAt(sheetId, row - 1, column);
      const down = styleAt(sheetId, row + 1, column);
      const left = styleAt(sheetId, row, column - 1);
      const right = styleAt(sheetId, row, column + 1);
      if (!s.border_top && !up.border_bottom) missing.push(`${row},${column} top`);
      if (!s.border_bottom && !down.border_top) missing.push(`${row},${column} bottom`);
      if (!s.border_left && !left.border_right) missing.push(`${row},${column} left`);
      if (!s.border_right && !right.border_left) missing.push(`${row},${column} right`);
    }
  }
  return missing;
}

/** Rows (of `rows`) whose divider-column cell lost the section divider. */
function rowsWithoutDivider(rows: number): number[] {
  const out: number[] = [];
  for (let row = 0; row < rows; row++) {
    const s = styleAt(mainId(), row, DIVIDER_COLUMN);
    if (s.border_left !== 2 || (s.border_left_fill as { text?: string } | undefined)?.text !== '#4b5563') out.push(row);
  }
  return out;
}

const ROW_RESULTS = [
  { A_F: { value: 2 }, B_G: { value: 2 } },
  { A_F: { value: 4 }, B_G: { error: { kind: 'invalid-computation', message: 'Division by zero' } } },
] as any;

describe('Phase 53 — grid borders', () => {
  it('mount: one thin "all" border over the whole table on Sheet 1, before the section divider', () => {
    mount();
    const borders = fake.calls.filter((c) => c.method === 'ApplyBorders' && c.sheetId === mainId());
    expect(borders).toHaveLength(1);
    expect(borders[0].value).toEqual({ borders: 'all', width: 1 });
    expect(borders[0].address.start).toMatchObject({ row: 0, column: 0 });
    expect(borders[0].address.end).toMatchObject({ row: 3, column: COLUMNS - 1 }); // 2 header rows + 2 data rows

    const bordersAt = fake.calls.indexOf(borders[0]);
    const dividerAt = fake.calls.findIndex(
      (c) => c.method === 'ApplyStyle' && (c.value as CellStyle).border_left === 2,
    );
    expect(dividerAt).toBeGreaterThan(bordersAt);
  });

  it('mount: every cell has all four edges, and the divider is on every row of its column', () => {
    mount();
    expect(missingEdges(mainId(), 4, COLUMNS)).toEqual([]);
    expect(rowsWithoutDivider(4)).toEqual([]);
  });

  it('mount: fills are unchanged by the borders', () => {
    mount();
    expect(styleAt(mainId(), 2, 0).fill).toEqual({ text: '#fef9c3' }); // input
    expect(styleAt(mainId(), 2, 1).fill).toEqual({ text: '#f3f4f6' }); // formula
    expect(styleAt(mainId(), 0, 0).bold).toBe(true); // header
  });

  it('recalculation: borders and the divider survive the delta:false rewrites; error fill still wins', () => {
    const ref = mount();
    act(() => ref.current!.updateComputedValues(ROW_RESULTS));

    expect(missingEdges(mainId(), 4, COLUMNS)).toEqual([]);
    expect(rowsWithoutDivider(4)).toEqual([]);
    expect(styleAt(mainId(), 2, 1).fill).toEqual({ text: '#f3f4f6' });
    expect(styleAt(mainId(), 3, 2).fill).toEqual({ text: '#fee2e2' }); // invalid-computation, on the divider column

    // A second pass, with the error cleared: the red is gone (delta:false), the border is not.
    act(() => ref.current!.updateComputedValues([ROW_RESULTS[0], { A_F: { value: 4 }, B_G: { value: 3 } }] as any));
    expect(styleAt(mainId(), 3, 2).fill).toEqual({ text: '#f3f4f6' });
    expect(missingEdges(mainId(), 4, COLUMNS)).toEqual([]);
    expect(rowsWithoutDivider(4)).toEqual([]);
  });

  it('every border write after mount names Sheet 1', () => {
    const ref = mount();
    const before = fake.calls.length;
    act(() => ref.current!.updateComputedValues(ROW_RESULTS));
    act(() => ref.current!.addRow());
    const after = fake.calls.slice(before).filter((c) => c.method === 'ApplyBorders');
    expect(after.length).toBeGreaterThan(0);
    for (const call of after) expect(call.address.start.sheet_id).toBe(mainId());
  });

  it('Add Row: the new row is bordered and carries the divider', () => {
    const ref = mount();
    act(() => ref.current!.addRow());
    expect(missingEdges(mainId(), 5, COLUMNS)).toEqual([]);
    expect(rowsWithoutDivider(5)).toEqual([]);
    expect(styleAt(mainId(), 4, 0).fill).toEqual({ text: '#fef9c3' }); // role tint unchanged
  });

  it('Add Row then recalculation: still bordered everywhere', () => {
    const ref = mount();
    act(() => ref.current!.addRow());
    act(() => ref.current!.updateComputedValues([...ROW_RESULTS, { A_F: { value: 6 }, B_G: { value: 4 } }]));
    expect(missingEdges(mainId(), 5, COLUMNS)).toEqual([]);
    expect(rowsWithoutDivider(5)).toEqual([]);
  });

  it('Summary tab: both columns bordered at mount, and still after updateSummaryValues', () => {
    const ref = mount();
    const atMount = fake.calls.filter((c) => c.method === 'ApplyBorders' && c.sheetId === summaryId());
    expect(atMount).toHaveLength(1);
    expect(atMount[0].address.start).toMatchObject({ row: 0, column: 0 });
    expect(atMount[0].address.end).toMatchObject({ row: 1, column: 1 });
    expect(missingEdges(summaryId(), 2, 2)).toEqual([]);

    act(() =>
      ref.current!.updateSummaryValues({
        S1: { value: 4 },
        S2: { error: { kind: 'invalid-computation', message: 'bad' } },
      } as any),
    );
    expect(missingEdges(summaryId(), 2, 2)).toEqual([]);
    expect(styleAt(summaryId(), 1, 1).fill).toEqual({ text: '#fee2e2' });
    expect(styleAt(summaryId(), 0, 0).bold).toBe(true); // the label column keeps its style
  });
});
