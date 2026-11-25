/** @vitest-environment jsdom */
/**
 * phase49mSectionBand.test.tsx
 *
 * Phase 49M: the section band (grid row 0) must show its tint across its FULL
 * width on Sheet 1, whatever the template's width.
 *
 * The cause (shown in the running app's real TREB, and read from TREB's source
 * node_modules/@trebco/treb/treb-grid/src/render/tile_renderer.ts):
 *   - the grid is drawn in tiles (canvases of about 1600 device pixels each),
 *     and every tile is an opaque canvas (`getContext('2d', { alpha: false })`,
 *     :670), so a pixel nobody paints is black;
 *   - a merged cell is painted only by its first cell (RenderCell returns `{}`
 *     for every other cell of the merge, :1669-1671), and that one painting is
 *     copied only into the ONE tile next to it (CopyToAdjacent, :625-657, called
 *     from Render :702-710);
 *   - so a merged band that reaches a third tile is black from that tile on.
 *     Force (one section, 39 columns) is black from "ƒ b repeatability (%)".
 *
 * The fix is in RecordingGrid.applyLayout: no MergeCells for the band. Every
 * cell of the band gets the section tint, the name stays in the band's first
 * cell (recordingGridDocument.sectionHeaderRow), and TREB lets that text run
 * over the empty cells next to it.
 *
 * TREB cannot run in jsdom, so this is a RECORDING fake (the one from the 49K
 * correction): every read and write is recorded with the sheet it lands on, an
 * address without sheet_id goes to the active sheet, AddSheet makes the new sheet
 * active, ActivateSheet(0) goes back to Sheet 1.
 */

import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import type { RecorderTemplate } from '../../../../types';
import { FORCE_TEMPLATE } from '../../../../services/__tests__/fixtures/forceIso7500Template';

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

function createFake(options: any): any {
  const state: FakeTreb = { options, sheets: [{ id: 1, name: 'Sheet1' }], active: 1, calls: [], api: null };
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
    ApplyStyle: (address: any, style?: unknown) => record('ApplyStyle', address, style),
    ApplyBorders: () => {},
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

const mainId = () => fake.sheets[0].id;

function mount(template: RecorderTemplate) {
  const ref = React.createRef<RecordingGridHandle>();
  render(<RecordingGrid ref={ref} template={template} rows={[{ M_PT: 2 }, { M_PT: 50 }]} onRowsChange={vi.fn()} />);
  return ref;
}

const COLUMN_COUNT = FORCE_TEMPLATE.sections[0].columns.length; // 39

/** The columns of grid row 0 that ApplyStyle gave `fill`, on the given sheet, as a sorted list. */
function bandColumnsWithFill(fill: string, sheetId: number): number[] {
  const columns = new Set<number>();
  for (const call of fake.calls) {
    if (call.method !== 'ApplyStyle' || call.sheetId !== sheetId) continue;
    const style = call.value as { fill?: { text?: string } } | undefined;
    if (style?.fill?.text !== fill) continue;
    const area = call.address;
    if (area.start.row > 0 || area.end.row < 0) continue; // does not cover row 0
    for (let column = area.start.column; column <= area.end.column; column++) columns.add(column);
  }
  return [...columns].sort((a, b) => a - b);
}

/** A copy of the Force template cut into sections of the given column counts. */
function sectioned(sizes: number[]): RecorderTemplate {
  const columns = FORCE_TEMPLATE.sections[0].columns;
  let from = 0;
  return {
    ...FORCE_TEMPLATE,
    sections: sizes.map((size, i) => {
      const section = { id: `S${i + 1}`, label: `Section ${i + 1}`, order: i, columns: columns.slice(from, from + size) };
      from += size;
      return section;
    }),
  };
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe('Phase 49M: the section band is tinted over its full width and never merged', () => {
  it('Force (one 39-column section): no cell is merged', () => {
    mount(FORCE_TEMPLATE);
    expect(fake.calls.filter((c) => c.method === 'MergeCells')).toEqual([]);
  });

  it('Force: the first section tint covers all 39 columns of row 0, on Sheet 1', () => {
    mount(FORCE_TEMPLATE);
    expect(fake.sheets.map((s) => s.name)).toEqual(['Data Record', 'Summary']); // Summary tab present, as on the record page
    expect(bandColumnsWithFill('#dbeafe', mainId())).toEqual(range(0, COLUMN_COUNT - 1));
    expect(bandColumnsWithFill('#dbeafe', fake.sheets[1].id)).toEqual([]);
  });

  it('Force: the section name is written once, in the first band cell; the other 38 band cells stay empty', () => {
    mount(FORCE_TEMPLATE);
    const rowZero = fake.calls.find(
      (c) => c.method === 'SetRange' && c.address.start?.row === 0 && c.address.end?.row === 0,
    );
    expect(rowZero).toBeDefined();
    expect(rowZero!.sheetId).toBe(mainId());
    const cells = (rowZero!.value as unknown[][])[0];
    expect(cells).toHaveLength(COLUMN_COUNT);
    expect(cells[0]).toBe('Measurement');
    expect(cells.slice(1).every((v) => v === undefined || v === '')).toBe(true);
  });

  it('the band keeps the header fill and bold under the tint (rows 0-1, every column)', () => {
    mount(FORCE_TEMPLATE);
    const header = fake.calls.find(
      (c) =>
        c.method === 'ApplyStyle' &&
        c.address.start.row === 0 &&
        c.address.end.row === 1 &&
        (c.value as { bold?: boolean })?.bold === true,
    );
    expect(header).toBeDefined();
    expect(header!.address.end.column).toBe(COLUMN_COUNT - 1);
    expect(header!.value).toMatchObject({ bold: true, locked: true, fill: { text: '#f3f4f6' } });
  });

  it('three sections: each band gets its own palette tint over exactly its own columns, no gaps, no overlap', () => {
    mount(sectioned([12, 15, 12]));
    expect(fake.calls.filter((c) => c.method === 'MergeCells')).toEqual([]);
    expect(bandColumnsWithFill('#dbeafe', mainId())).toEqual(range(0, 11));
    expect(bandColumnsWithFill('#dcfce7', mainId())).toEqual(range(12, 26));
    expect(bandColumnsWithFill('#fce7f3', mainId())).toEqual(range(27, 38));
  });

  it('three sections: each name sits in its section\'s first column only', () => {
    mount(sectioned([12, 15, 12]));
    const rowZero = fake.calls.find(
      (c) => c.method === 'SetRange' && c.address.start?.row === 0 && c.address.end?.row === 0,
    );
    const cells = (rowZero!.value as unknown[][])[0];
    expect(cells[0]).toBe('Section 1');
    expect(cells[12]).toBe('Section 2');
    expect(cells[27]).toBe('Section 3');
    expect(cells.filter((v) => v !== undefined && v !== '')).toHaveLength(3);
  });

  it('three sections: a heavier left border starts every section after the first, as before', () => {
    mount(sectioned([12, 15, 12]));
    const borders = fake.calls.filter(
      (c) => c.method === 'ApplyStyle' && (c.value as { border_left?: number })?.border_left === 2,
    );
    expect(borders.map((c) => c.address.start.column)).toEqual([12, 27]);
    for (const border of borders) expect(border.address.start.row).toBe(0);
  });

  it('a one-column section is tinted and not merged (unchanged)', () => {
    mount(sectioned([1, 38]));
    expect(fake.calls.filter((c) => c.method === 'MergeCells')).toEqual([]);
    expect(bandColumnsWithFill('#dbeafe', mainId())).toEqual([0]);
    expect(bandColumnsWithFill('#dcfce7', mainId())).toEqual(range(1, 38));
  });

  it('a template without summary fields (no Summary tab) is banded the same way', () => {
    mount({ ...FORCE_TEMPLATE, summaryFields: [] });
    expect(fake.sheets.map((s) => s.name)).toEqual(['Data Record']);
    expect(fake.calls.filter((c) => c.method === 'MergeCells')).toEqual([]);
    expect(bandColumnsWithFill('#dbeafe', mainId())).toEqual(range(0, COLUMN_COUNT - 1));
  });

  it('after recalculation, a unit change and Add Row nothing rewrites row 0 or merges anything', () => {
    const ref = mount(FORCE_TEMPLATE);
    const before = fake.calls.length;
    const rowResults = [{ M_F1: { value: 1.9996 } }, { M_F1: { value: 50.1 } }];
    ref.current!.updateComputedValues(rowResults as any, [{ M_PT: 2 }, { M_PT: 50 }]);
    ref.current!.updateHeaders({}, rowResults as any);
    ref.current!.addRow();
    const after = fake.calls.slice(before);
    expect(after.length).toBeGreaterThan(0);
    expect(after.filter((c) => c.method === 'MergeCells')).toEqual([]);
    for (const call of after) {
      if (call.method !== 'SetRange' && call.method !== 'ApplyStyle') continue;
      const start = call.address.start ?? call.address;
      expect(start.row, `${call.method} after mount must not start on the band row`).toBeGreaterThanOrEqual(1);
    }
  });
});
