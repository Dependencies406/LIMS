/** @vitest-environment jsdom */
/**
 * phase83aKeyMonitor.test.tsx
 *
 * Phase 83A — temporary key monitor on the Record grid (diagnosis only).
 * RecordingGrid shows GridKeyMonitor only with `keylog=1` in the URL; the
 * monitor only listens (document, capture phase) and never cancels an event.
 *
 * jsdom cannot reproduce the phone/tablet Enter/Tab fault; the owner's device
 * check is the real test. Own minimal fake TREB, copied from
 * phase58aTabletKeyboard.test.tsx; the fake builds the editor inside a
 * `.treb-grid` div inside the container, as TREB's layout.html does.
 */

import React from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup, act, screen } from '@testing-library/react';
import { RecordingGrid } from '../RecordingGrid';
import { MONITORED_EVENTS } from '../GridKeyMonitor';
import type { RecorderTemplate } from '../../../../types';

let selectionLabel = '';
let lastContainer: HTMLElement | null = null;
let nextFakeSheetId = 1;

beforeEach(() => {
  selectionLabel = '';
  lastContainer = null;
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.history.replaceState({}, '', '/');
});

function createFakeSheet() {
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
    Subscribe: vi.fn(() => 1),
    Unsubscribe: vi.fn(),
    GetSelection: vi.fn(() => selectionLabel),
    DeleteRows: vi.fn(),
    DeleteColumns: vi.fn(),
    SerializeDocument: vi.fn(() => ({ sheet_data: [{ rows: 30, columns: 20 }] })),
    GetSheetID: vi.fn(() => nextFakeSheetId++),
    AddSheet: vi.fn(() => nextFakeSheetId++),
    ActivateSheet: vi.fn(),
    ScrollTo: vi.fn(),
  };
}

vi.mock('@trebco/treb', () => ({
  TREB: {
    CreateSpreadsheet: vi.fn((options: { container: HTMLElement }) => {
      lastContainer = options.container;
      // TREB's nesting: container > ... > .treb-grid > overlay container > inset > editor.
      const grid = document.createElement('div');
      grid.className = 'treb-grid';
      grid.tabIndex = -1;
      const overlay = document.createElement('div');
      overlay.className = 'treb-overlay-container';
      const inset = document.createElement('div');
      inset.className = 'treb-overlay-inset';
      const editor = document.createElement('div');
      editor.className = 'treb-overlay-editor';
      editor.tabIndex = -1;
      inset.appendChild(editor);
      overlay.appendChild(inset);
      grid.appendChild(overlay);
      options.container.appendChild(grid);
      return createFakeSheet();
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

function template(): RecorderTemplate {
  return {
    id: 'tpl1', name: 'T', equipmentTypeId: 'eq1', roundCount: 1, defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [{
      id: 'CAL', label: 'Calibration', order: 0,
      columns: [{ id: 'NOM', label: 'Nominal', order: 0, type: 'number' }],
    }],
    summaryFields: [],
    customFunctions: [], status: 'active', version: 1, createdAt: new Date(),
  } as RecorderTemplate;
}

function mountGrid() {
  let result: ReturnType<typeof render> | undefined;
  act(() => {
    result = render(<RecordingGrid template={template()} rows={[{ CAL_NOM: 10 }]} />);
  });
  return result!;
}

function editor(): HTMLElement {
  const node = lastContainer?.querySelector<HTMLElement>('.treb-overlay-editor');
  if (!node) throw new Error('fake TREB built no overlay editor');
  return node;
}

function monitorLines(): string[] {
  return screen.queryAllByTestId('grid-key-monitor-line').map(n => n.textContent ?? '');
}

function keydown(target: HTMLElement, key: string, code = key, keyCode = 13): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, code, keyCode, bubbles: true, cancelable: true });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

describe('Phase 83A — Record grid key monitor', () => {
  it('a. no keylog in the URL -> no monitor rendered', () => {
    mountGrid();
    expect(screen.queryByTestId('grid-key-monitor')).toBeNull();
    // The grid container is still rendered as before.
    expect(lastContainer).not.toBeNull();
  });

  it('a2. keylog with another value -> no monitor', () => {
    window.history.replaceState({}, '', '/jobs/j1/items/i1/record?keylog=0');
    mountGrid();
    expect(screen.queryByTestId('grid-key-monitor')).toBeNull();
  });

  it('b. ?keylog=1 -> monitor rendered; Enter on the editor gives a keydown line and, 150 ms later, an "after Enter" line', () => {
    vi.useFakeTimers();
    window.history.replaceState({}, '', '/jobs/j1/items/i1/record?keylog=1');
    mountGrid();
    expect(screen.getByTestId('grid-key-monitor')).toBeTruthy();
    expect(screen.getByTestId('grid-key-monitor-device').textContent).toMatch(/^UA: .* · maxTouchPoints=.* · TREB mobile=(true|false)$/);

    selectionLabel = 'A3';
    act(() => {
      editor().focus();
    });
    expect(monitorLines().some(l => l.includes('focusin') && l.includes('focus=editor'))).toBe(true);

    keydown(editor(), 'Enter');
    const line = monitorLines().find(l => l.includes('keydown'));
    expect(line).toBeDefined();
    expect(line).toContain('Enter');
    expect(line).toContain('focus');
    expect(line).toContain('focus=editor');
    expect(line).toContain('cell=A3');
    // Printed for the RESULT file: what one monitor line looks like.
    console.log(`[phase83a sample line] ${line}`);

    expect(monitorLines().some(l => l.startsWith('after Enter'))).toBe(false);
    selectionLabel = 'A4';
    act(() => {
      vi.advanceTimersByTime(150);
    });
    const after = monitorLines().find(l => l.startsWith('after Enter'));
    expect(after).toBe('after Enter: cell = A4');
    console.log(`[phase83a sample line] ${after}`);
  });

  it('b2. focus labels: TREB\'s inner .treb-grid -> "treb-grid"; beforeinput carries inputType and data', () => {
    window.history.replaceState({}, '', '/?keylog=1');
    mountGrid();
    const grid = lastContainer!.querySelector<HTMLElement>('.treb-grid')!;
    act(() => {
      grid.focus();
    });
    keydown(grid, 'Tab', 'Tab', 9);
    expect(monitorLines().some(l => l.includes('keydown · key=Tab') && l.includes('focus=treb-grid'))).toBe(true);

    const input = new InputEvent('beforeinput', { inputType: 'insertText', data: '1', bubbles: true, cancelable: true });
    act(() => {
      editor().dispatchEvent(input);
    });
    expect(monitorLines().some(l => l.includes('beforeinput') && l.includes('inputType=insertText') && l.includes('data="1"'))).toBe(true);
  });

  it('c. the monitor neither cancels the event nor stops it reaching the editor\'s own listener', () => {
    window.history.replaceState({}, '', '/?keylog=1');
    mountGrid();
    const own = vi.fn();
    editor().addEventListener('keydown', own);
    const event = keydown(editor(), 'Enter');
    expect(event.defaultPrevented).toBe(false);
    expect(own).toHaveBeenCalledTimes(1);
  });

  it('d. after unmount: every listener is removed, a keydown adds no line and throws nothing, the pending timer is cleared', () => {
    vi.useFakeTimers();
    window.history.replaceState({}, '', '/?keylog=1');
    const added: Array<[string, EventListenerOrEventListenerObject, unknown]> = [];
    const removed: Array<[string, EventListenerOrEventListenerObject, unknown]> = [];
    const realAdd = document.addEventListener.bind(document);
    const realRemove = document.removeEventListener.bind(document);
    vi.spyOn(document, 'addEventListener').mockImplementation((type, fn, opts) => {
      added.push([type, fn, opts]);
      realAdd(type, fn, opts);
    });
    vi.spyOn(document, 'removeEventListener').mockImplementation((type, fn, opts) => {
      removed.push([type, fn, opts]);
      realRemove(type, fn, opts);
    });

    const view = mountGrid();
    const monitorAdds = added.filter(([type, , opts]) => (MONITORED_EVENTS as readonly string[]).includes(type) && opts === true);
    expect(monitorAdds.map(([type]) => type).sort()).toEqual([...MONITORED_EVENTS].sort());

    const node = editor();
    keydown(node, 'Enter'); // leaves a 150 ms timer pending
    const box = screen.getByTestId('grid-key-monitor');
    const countBefore = box.querySelectorAll('[data-testid="grid-key-monitor-line"]').length;
    expect(countBefore).toBe(1);

    act(() => {
      view.unmount();
    });
    for (const [type, fn] of monitorAdds) {
      expect(removed.some(([t, f, o]) => t === type && f === fn && o === true)).toBe(true);
    }
    // The "after Enter" timer left pending above was cleared by the unmount.
    expect(vi.getTimerCount()).toBe(0);
    expect(() => keydown(node, 'Enter')).not.toThrow();
    expect(vi.getTimerCount()).toBe(0);
    expect(() => act(() => { vi.advanceTimersByTime(500); })).not.toThrow();
    // The detached box got no new line.
    expect(box.querySelectorAll('[data-testid="grid-key-monitor-line"]').length).toBe(countBefore);
    expect(screen.queryByTestId('grid-key-monitor')).toBeNull();
  });
});
