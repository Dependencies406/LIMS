/** @vitest-environment jsdom */
/**
 * phase49kCorrectionSummarySheet.test.tsx
 *
 * Phase 49K correction, part B: the summary fields sit on their own "Summary"
 * tab, and nothing of theirs is written on Sheet 1.
 *
 * The cause (shown from TREB's source and its shipped bundle, and in the
 * running app's TREB): `AddSheet` adds no sheet unless the `add_tab` option is
 * on ("add tab option not set or false"), and then returns the LAST existing
 * sheet's id — Sheet 1's. RecordingGrid created the spreadsheet with
 * `add_tab: false`, so every "Summary" write went to Sheet 1.
 *
 * TREB cannot run in jsdom, so this is a RECORDING fake that follows TREB's
 * own rules, each read from its source:
 *   - AddSheet adds a sheet only when add_tab is on, else returns the last id
 *     (treb-grid grid_base.ts AddSheetInternal; treb-embed AddSheet);
 *   - AddSheet makes the new sheet active (grid_base.ts, CommandKey.AddSheet, show: true);
 *   - an address without sheet_id goes to the ACTIVE sheet (NormalizeCommands);
 *   - SetColumnWidth / Freeze / DeleteRows / ScrollTo act on the active sheet.
 * Every read and write is recorded with the sheet it lands on.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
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
  warnings: string[];
  selection: { qualified: string; plain: string };
  handlers: Array<(event: { type: string }) => void>;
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
  const state: FakeTreb = {
    options,
    sheets: [{ id: 1, name: 'Sheet1' }],
    active: 1,
    calls: [],
    warnings: [],
    selection: { qualified: '', plain: '' },
    handlers: [],
    api: null,
  };
  fake = state;
  // TREB builds its footer (tab bar, add/delete tab buttons) inside the container.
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
      if (!state.options.add_tab) {
        state.warnings.push('add tab option not set or false');
        return state.sheets[state.sheets.length - 1].id;
      }
      const id = Math.max(...state.sheets.map((s) => s.id)) + 1;
      state.sheets.push({ id, name: name ?? `Sheet${id}` });
      state.active = id;
      return id;
    },
    ActivateSheet: (index: number | string) => {
      const target = typeof index === 'number'
        ? state.sheets[index]
        : state.sheets.find((s) => s.name.toLowerCase() === index.toLowerCase());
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
    GetSelection: (qualified?: boolean) => (qualified ? state.selection.qualified : state.selection.plain),
    Subscribe: (handler: (event: { type: string }) => void) => {
      state.handlers.push(handler);
      return 1;
    },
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

beforeEach(() => {
  vi.spyOn(window, 'alert').mockImplementation(() => {});
  vi.spyOn(window, 'confirm').mockImplementation(() => true);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const SUMMARY_LABELS = FORCE_TEMPLATE.summaryFields.map((f) => f.label || f.id);
const mainId = () => fake.sheets[0].id;
const summaryId = () => fake.sheets.find((s) => s.name === 'Summary')?.id;

function mount(template: RecorderTemplate = FORCE_TEMPLATE) {
  const ref = React.createRef<RecordingGridHandle>();
  const onCellSelect = vi.fn();
  const onRowsChange = vi.fn();
  const view = render(
    <RecordingGrid
      ref={ref}
      template={template}
      rows={[{ M_PT: 2 }, { M_PT: 50 }]}
      onRowsChange={onRowsChange}
      onCellSelect={onCellSelect}
    />,
  );
  return { ref, onCellSelect, onRowsChange, container: view.container };
}

const SUMMARY_RESULT = Object.fromEntries(FORCE_TEMPLATE.summaryFields.map((f, i) => [f.id, { value: i + 0.5 }]));

describe('B. the Summary tab exists and holds the summary', () => {
  it('a template with summary fields: add_tab on, a real "Summary" sheet, no TREB warning', () => {
    mount();
    expect(fake.options.tab_bar).toBe(true);
    expect(fake.options.add_tab).toBe(true);
    expect(fake.sheets.map((s) => s.name)).toEqual(['Data Record', 'Summary']);
    expect(summaryId()).not.toBe(mainId());
    expect(fake.warnings).toEqual([]);
  });

  it('the add-tab and delete-tab buttons are hidden, so nobody can add or delete a tab', () => {
    const { container } = mount();
    const buttons = Array.from(container.querySelectorAll<HTMLElement>('[data-command="add-tab"], [data-command="delete-tab"]'));
    expect(buttons).toHaveLength(2);
    for (const button of buttons) expect(button.style.display).toBe('none');
  });

  it('after mount Sheet 1 is the active sheet (AddSheet had switched to Summary)', () => {
    mount();
    expect(fake.active).toBe(mainId());
  });

  it('every summary label and value lands on the Summary sheet; nothing of the summary lands on Sheet 1', () => {
    const { ref } = mount();
    ref.current!.updateSummaryValues(SUMMARY_RESULT);
    const onSummary = fake.calls.filter((c) => c.sheetId === summaryId());
    // 7 labels + their style at mount, 7 values + their style now.
    expect(onSummary.filter((c) => c.method === 'SetRange')).toHaveLength(14);
    expect(onSummary.filter((c) => c.method === 'ApplyStyle')).toHaveLength(14);
    expect(onSummary.filter((c) => c.method === 'SetRange').map((c) => c.value)).toEqual([
      ...SUMMARY_LABELS,
      ...FORCE_TEMPLATE.summaryFields.map((_, i) => i + 0.5),
    ]);
    const mainWrites = fake.calls.filter((c) => c.sheetId === mainId() && c.method === 'SetRange');
    const writtenOnMain = JSON.stringify(mainWrites.map((c) => c.value));
    for (const label of SUMMARY_LABELS) expect(writtenOnMain).not.toContain(label);
  });

  it('no main-grid write (headers, styles, merges, validation, values, widths, freeze) targets the Summary sheet', () => {
    mount();
    const mountCalls = fake.calls.filter((c) => c.sheetId !== summaryId());
    expect(mountCalls.length).toBeGreaterThan(0);
    for (const method of ['MergeCells', 'SetValidation', 'SetColumnWidth', 'Freeze']) {
      expect(fake.calls.filter((c) => c.method === method && c.sheetId === summaryId()), method).toEqual([]);
    }
  });

  it('while the technician stands on the Summary tab, recalculation, Add Row and a unit change still write Sheet 1 only', () => {
    const { ref } = mount();
    fake.active = summaryId()!; // the technician clicked the Summary tab
    const before = fake.calls.length;
    const rowResults = [{ M_F1: { value: 1.9996 } }, { M_F1: { value: 50.1 } }];
    ref.current!.updateComputedValues(rowResults as any, [{ M_PT: 2 }, { M_PT: 50 }]);
    ref.current!.addRow();
    ref.current!.updateHeaders({}, rowResults as any);
    const after = fake.calls.slice(before);
    expect(after.length).toBeGreaterThan(0);
    expect(after.filter((c) => c.sheetId !== mainId())).toEqual([]);
  });

  it('Delete Selected Row with the selection on the Summary tab deletes nothing', () => {
    const { ref } = mount();
    fake.active = summaryId()!;
    fake.selection = { qualified: 'Summary!A3', plain: 'A3' };
    ref.current!.deleteSelectedRow();
    expect(fake.calls.filter((c) => c.method === 'DeleteRows' && (c.address as number[])[0] < 4)).toEqual([]); // Phase 82: the mount-time trims start past each sheet's last row
    expect(window.alert).toHaveBeenCalledWith('Select a row on Sheet 1 first, then try again.');
  });

  it('View calculation: a Summary cell is a summary field, also after the tab is renamed; a Sheet 1 formula cell is a row cell', () => {
    const { onCellSelect } = mount();
    const select = (qualified: string, plain: string) => {
      fake.selection = { qualified, plain };
      for (const handler of fake.handlers) handler({ type: 'selection' });
      return onCellSelect.mock.calls[onCellSelect.mock.calls.length - 1][0];
    };
    expect(select('Summary!B4', 'B4')).toEqual({ kind: 'summary', fieldId: FORCE_TEMPLATE.summaryFields[3].id });
    fake.sheets[1].name = 'Totals'; // renamed by double-click
    expect(select('Totals!B2', 'B2')).toEqual({ kind: 'summary', fieldId: FORCE_TEMPLATE.summaryFields[1].id });
    const f1Column = FORCE_TEMPLATE.sections[0].columns.findIndex((c) => c.id === 'F1');
    const letter = String.fromCharCode('A'.charCodeAt(0) + f1Column);
    expect(select(`Sheet1!${letter}3`, `${letter}3`)).toMatchObject({ kind: 'row', columnKey: 'M_F1', rowIndex: 0 });
  });
});

describe('B. a template without summary fields keeps its exact prior setup', () => {
  it('no tab bar, add_tab off, no sheet added, no activation', () => {
    mount({ ...FORCE_TEMPLATE, summaryFields: [] });
    expect(fake.options.tab_bar).toBe(false);
    expect(fake.options.add_tab).toBe(false);
    expect(fake.sheets.map((s) => s.name)).toEqual(['Data Record']);
    expect(fake.active).toBe(mainId());
  });
});
