/** @vitest-environment jsdom */
/**
 * phase58aTabletKeyboard.test.tsx
 *
 * Phase 58A — the grid's in-cell editor (`.treb-overlay-editor`) gets an
 * inputMode that lets a tablet keyboard appear: 'decimal' for number input
 * cells, 'text' for text/selection input cells, 'none' everywhere else and on
 * a read-only grid (TREB 38.6.2 itself always sets 'none').
 *
 * jsdom cannot show a keyboard; the owner's iPad + Android check is the real
 * proof. This file only pins which inputMode the editor node is given.
 * Own minimal fake TREB, following RecordingGridSelection.test.tsx; the fake
 * CreateSpreadsheet also builds the overlay editor node TREB would.
 */

import React from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import { RecordingGrid, type SelectedTraceableCell } from '../RecordingGrid';
import type { RecorderTemplate } from '../../../../types';

afterEach(cleanup);

interface FakeSheet {
  [method: string]: unknown;
  __fireSelection: () => void;
}

let qualifiedLabel = '';
let plainLabel = '';
let nextFakeSheetId = 1;
let lastSheet: FakeSheet | null = null;
let lastContainer: HTMLElement | null = null;
/** When false, the fake builds no `.treb-overlay-editor` (case e). */
let buildEditorNode = true;

beforeEach(() => {
  qualifiedLabel = '';
  plainLabel = '';
  buildEditorNode = true;
  lastSheet = null;
  lastContainer = null;
});

function createFakeSheet(): FakeSheet {
  let subscribed: ((event: { type: string }) => void) | null = null;
  return {
    SetRange: vi.fn(),
    GetRange: vi.fn(() => [[null, null]]),
    ApplyStyle: vi.fn(),
    ApplyBorders: vi.fn(),
    RenameSheet: vi.fn(),
    MergeCells: vi.fn(),
    SetValidation: vi.fn(),
    SetColumnWidth: vi.fn(),
    Freeze: vi.fn(),
    Resize: vi.fn(),
    Batch: vi.fn((func: () => void) => {
      func();
      return [];
    }),
    Cancel: vi.fn(),
    Subscribe: vi.fn((cb: (event: { type: string }) => void) => {
      subscribed = cb;
      return 1;
    }),
    Unsubscribe: vi.fn(),
    GetSelection: vi.fn((qualified?: boolean) => (qualified ? qualifiedLabel : plainLabel)),
    DeleteRows: vi.fn(),
    DeleteColumns: vi.fn(),
    SerializeDocument: vi.fn(() => ({ sheet_data: [{ rows: 30, columns: 20 }, { rows: 30, columns: 20 }] })),
    GetSheetID: vi.fn(() => nextFakeSheetId++),
    AddSheet: vi.fn(() => nextFakeSheetId++),
    ActivateSheet: vi.fn(),
    ScrollTo: vi.fn(),
    __fireSelection: () => subscribed?.({ type: 'selection' }),
  };
}

vi.mock('@trebco/treb', () => ({
  TREB: {
    CreateSpreadsheet: vi.fn((options: { container: HTMLElement }) => {
      lastContainer = options.container;
      if (buildEditorNode) {
        // Same nesting as TREB's own layout: container > inset > editor.
        const overlay = document.createElement('div');
        overlay.className = 'treb-overlay-container';
        const inset = document.createElement('div');
        inset.className = 'treb-overlay-inset';
        const editor = document.createElement('div');
        editor.className = 'treb-overlay-editor';
        editor.inputMode = 'none'; // what TREB 38.6.2's OverlayEditor constructor sets
        inset.appendChild(editor);
        overlay.appendChild(inset);
        options.container.appendChild(overlay);
      }
      lastSheet = createFakeSheet();
      return lastSheet;
    }),
  },
}));

class MockResizeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
  constructor(_cb: ResizeObserverCallback) {}
}
(globalThis as unknown as { ResizeObserver: typeof ResizeObserver }).ResizeObserver =
  MockResizeObserver as unknown as typeof ResizeObserver;

/**
 * Columns: A = CAL_NOM (number), B = CAL_ERR (formula), C = CAL_STD (standard),
 * D = CAL_NOTE (text), E = CAL_PICK (selection). One summary field, so a Summary tab exists.
 */
function template(): RecorderTemplate {
  return {
    id: 'tpl1', name: 'T', equipmentTypeId: 'eq1', roundCount: 1, defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [{
      id: 'CAL', label: 'Calibration', order: 0,
      columns: [
        { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
        { id: 'ERR', label: 'Error', order: 1, type: 'formula', expression: 'CAL_NOM' },
        { id: 'STD', label: 'Standard', order: 2, type: 'standard' },
        { id: 'NOTE', label: 'Note', order: 3, type: 'text' },
        { id: 'PICK', label: 'Pick', order: 4, type: 'selection', choices: ['A', 'B'] },
      ],
    }],
    summaryFields: [{ id: 'MAX', label: 'Max', type: 'number', expression: 'col_max(CAL_ERR)' }],
    customFunctions: [], status: 'active', version: 1, createdAt: new Date(),
  } as RecorderTemplate;
}

function mountGrid(isReadOnly: boolean, onCellSelect: (c: SelectedTraceableCell | null) => void = vi.fn()) {
  act(() => {
    render(<RecordingGrid template={template()} rows={[{ CAL_NOM: 10 }]} isReadOnly={isReadOnly} onCellSelect={onCellSelect} />);
  });
}

function editor(): HTMLElement {
  const node = lastContainer?.querySelector<HTMLElement>('.treb-overlay-editor');
  if (!node) throw new Error('fake TREB built no overlay editor');
  return node;
}

function select(qualified: string, plain: string) {
  qualifiedLabel = qualified;
  plainLabel = plain;
  act(() => {
    lastSheet!.__fireSelection();
  });
}

describe('Phase 58A — tablet keyboard inputMode on the in-cell editor', () => {
  it('a. draft grid: the editor is set to text at mount', () => {
    mountGrid(false);
    expect(editor().inputMode).toBe('text');
  });

  it('b. read-only grid: the editor keeps TREB\'s none, at mount and after a selection', () => {
    mountGrid(true);
    expect(editor().inputMode).toBe('none');
    select("'Data Record'!A3", 'A3'); // a number input cell
    expect(editor().inputMode).toBe('none');
  });

  it('c. number input cell -> text; formula -> none; header row -> none; multi-cell range -> none', () => {
    mountGrid(false);
    select("'Data Record'!B3", 'B3'); // formula
    expect(editor().inputMode).toBe('none');
    select("'Data Record'!A3", 'A3'); // number input, data row
    expect(editor().inputMode).toBe('text');
    select("'Data Record'!A2", 'A2'); // column header row
    expect(editor().inputMode).toBe('none');
    select("'Data Record'!A3", 'A3');
    select("'Data Record'!A3:A4", 'A3:A4'); // multi-cell range
    expect(editor().inputMode).toBe('none');
  });

  it('c2. text and selection input cells -> text (owner ruling: full keyboard, not decimal)', () => {
    mountGrid(false);
    select("'Data Record'!D3", 'D3'); // text
    expect(editor().inputMode).toBe('text');
    select("'Data Record'!B3", 'B3');
    select("'Data Record'!E3", 'E3'); // selection
    expect(editor().inputMode).toBe('text');
  });

  it('c3. Summary tab and empty selection -> none', () => {
    mountGrid(false);
    select("'Data Record'!A3", 'A3');
    select('Summary!B1', 'B1');
    expect(editor().inputMode).toBe('none');
    select("'Data Record'!A3", 'A3');
    select('', '');
    expect(editor().inputMode).toBe('none');
  });

  it('d. standard (dropdown) column -> none', () => {
    mountGrid(false);
    select("'Data Record'!A3", 'A3');
    select("'Data Record'!C3", 'C3');
    expect(editor().inputMode).toBe('none');
  });

  it('e. no .treb-overlay-editor in the container: mount and selection do not throw', () => {
    buildEditorNode = false;
    const onCellSelect = vi.fn();
    expect(() => mountGrid(false, onCellSelect)).not.toThrow();
    expect(lastContainer?.querySelector('.treb-overlay-editor')).toBeNull();
    expect(() => select("'Data Record'!A3", 'A3')).not.toThrow();
    expect(onCellSelect).toHaveBeenCalledWith(null);
  });

  it('f. onCellSelect still receives the same values for a formula cell', () => {
    const onCellSelect = vi.fn();
    mountGrid(false, onCellSelect);
    select("'Data Record'!B3", 'B3');
    expect(onCellSelect).toHaveBeenLastCalledWith({
      kind: 'row', sectionId: 'CAL', columnId: 'ERR', columnKey: 'CAL_ERR', rowIndex: 0,
    });
  });
});
